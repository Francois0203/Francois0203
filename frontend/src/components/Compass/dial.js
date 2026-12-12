// The compass: a glass dial over a contour map, drawn in one pass on the graphics card.
// It shares the particle loop and pointer, so it costs no extra clock and rests whenever the needle is still.
import { join, kick, pointer } from '../../particles/loop';
import { openGl, makeProgram, locate } from '../../particles/gl';
import { fitCanvas, readTokens } from '../../particles/canvas';

// Read in this order; COLOURS names the uniform each one feeds.
const TOKENS = ['--accent', '--second', '--surface', '--ink-3', '--pop', '--pop-hi', '--ink', '--ink-2'];
const COLOURS = ['uLand', 'uLake', 'uPaper', 'uTick', 'uPop', 'uPopHi', 'uInk', 'uInk2'];

// The dial's radius as a share of the box's shorter side.
const SIZE = 0.38;
// Letters sit this far out on the card, in dial radii.
const LETTER_RING = 0.62;
// The pointer steers the needle while it is this far outside the box, as a share of the box.
const NEAR = 0.3;
// A tap holds the needle on that spot for this many seconds.
const TAP_HOLD = 3;
const BLEND = 0.45;
// The shadow reaches this far from the centre, in dial radii; nothing past it is drawn.
const REACH = 1.35;
// A lost needle coasts on its spin this long before the spring starts to catch it, then takes this long to take over.
const LOST_COAST = 1.2;
const LOST_CATCH = 1.6;

// Only the square around the dial is drawn; the rest of the canvas stays clear and costs nothing.
const VERT = `
attribute vec2 aP;
uniform vec2 uBox;
void main() { gl_Position = vec4(aP * uBox, 0.0, 1.0); }`;

const FRAG = `#extension GL_OES_standard_derivatives : enable
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uC, uTilt, uSize;
uniform float uR, uDpr, uNight, uA;
uniform vec3 uLand, uLake, uPaper, uTick, uPop, uPopHi, uInk, uInk2;
uniform sampler2D uType;
const float TAU = 6.2831853;
const float REACH = ${REACH.toFixed(2)};

// A hash with no sine in it, which is slow on small graphics chips.
float hs(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + 1.0), f.x), f.y);
}
// The land: soft noise with one hill, so the lines gather somewhere instead of spreading evenly.
float land(vec2 q) {
  vec2 b = q - vec2(-0.7, 0.55);
  return 0.55 * vn(q * 1.25 + 3.0) + 0.27 * vn(q * 2.6 - 1.3) + 0.1 * vn(q * 5.1 + 7.0) + 0.2 * exp(-dot(b, b) * 1.4);
}
float ndot(vec2 a, vec2 b) { return a.x * b.x - a.y * b.y; }
float rhomb(vec2 p, vec2 b) {
  p = abs(p);
  float h = clamp(ndot(b - 2.0 * p, b) / dot(b, b), -1.0, 1.0);
  return length(p - 0.5 * b * vec2(1.0 - h, 1.0 + h)) * sign(p.x * b.y + p.y * b.x - b.x * b.y);
}
void over(inout vec4 c, vec3 k, float a) { c = vec4(k * a, a) + c * (1.0 - a); }

void main() {
  vec2 p = (gl_FragCoord.xy - uC) / uR;
  float r = length(p), px = 1.0 / uR;
  if (r > REACH) { gl_FragColor = vec4(0.0); return; }
  float inG = 1.0 - smoothstep(1.0 - px, 1.0 + px, r);
  vec2 n = p / max(r, 1e-4);
  float rim = smoothstep(0.72, 1.0, r);

  // The glass casts a soft shadow on the page. Outside the glass that is all, so the rest is skipped there.
  vec4 col = vec4(0.0);
  float sd = length(p - vec2(0.05, -0.09) - uTilt * 0.4);
  over(col, vec3(0.0), (1.0 - inG) * (1.0 - smoothstep(0.92, 1.22, sd)) * mix(0.12, 0.45, uNight));
  // The cut sits a few pixels out, so the line widths taken across neighbours stay sound at the glass edge.
  if (r > 1.0 + 4.0 * px) { gl_FragColor = col; return; }

  // The map printed under the glass, with a slight zoom in the middle and a squeeze at the edge.
  vec2 q = p * (0.88 + 0.06 * r * r) + n * 0.16 * rim * rim - uTilt * 0.3;
  float h = land(q * 0.8);
  float c = h * 12.0, fw = max(fwidth(c), 1e-4), d = abs(fract(c - 0.5) - 0.5) / fw;
  float major = 1.0 - step(0.5, mod(floor(c + 0.5), 5.0));
  float line = clamp(mix(0.36, 0.55, major) * uDpr + 0.5 - d, 0.0, 1.0) * (1.0 - smoothstep(0.5, 1.0, fw));
  float lake = 1.0 - smoothstep(0.34, 0.37, h);
  over(col, uLake, lake * mix(0.12, 0.16, uNight) * inG);
  over(col, mix(uLand, uLake, step(h, 0.36)), line * mix(0.36, 0.6, major) * mix(1.0, 0.8, uNight) * inG);
  over(col, uPaper, inG * mix(0.5, 0.42, uNight));
  over(col, mix(uTick, vec3(0.0), uNight), inG * rim * mix(0.05, 0.25, uNight));

  // The card: 72 ticks, longer every 30 degrees and longest at the four points, north in the pop colour.
  float a = atan(p.x, p.y), s = a / TAU * 72.0;
  float tw = abs(fract(s + 0.5) - 0.5) * TAU / 72.0 * r;
  float k = mod(floor(s + 0.5) + 72.0, 72.0);
  float cardinal = 1.0 - step(0.5, mod(k, 18.0)), mid = 1.0 - step(0.5, mod(k, 6.0));
  float tin = mix(mix(0.82, 0.78, mid), 0.74, cardinal);
  float tick = clamp((0.55 * uDpr * px * mix(1.0, 1.35, mid) - tw) / px + 0.5, 0.0, 1.0) * smoothstep(tin - px, tin + px, r) * (1.0 - smoothstep(0.88 - px, 0.88 + px, r));
  float north = 1.0 - step(0.5, k);
  over(col, mix(uTick, uPop, north), tick * mix(mix(0.6, 0.7, uNight), 1.0, north));
  over(col, uTick, clamp(0.5 * uDpr + 0.5 - abs(r - 0.91) / px, 0.0, 1.0) * 0.35);

  // The printed letters, set as text in a texture so they stay sharp: N in red, the rest in green.
  vec4 t = texture2D(uType, gl_FragCoord.xy / uSize);
  over(col, uInk2, t.g * 0.8);
  over(col, uInk, t.r);

  // The needle and its shadow. One half is lit, so it reads as a ridge, not a flat shape.
  vec2 dir = vec2(sin(uA), cos(uA)), side = vec2(dir.y, -dir.x);
  vec2 uv = vec2(dot(p, dir), dot(p, side));
  vec2 ps = p - vec2(0.035, -0.05) - uTilt * 0.3;
  over(col, vec3(0.0), (1.0 - smoothstep(-0.01, 0.06, rhomb(vec2(dot(ps, dir), dot(ps, side)), vec2(0.6, 0.075)))) * mix(0.12, 0.35, uNight));
  float na = clamp(0.5 - rhomb(uv, vec2(0.6, 0.075)) / px, 0.0, 1.0);
  float lit = step(0.0, uv.y);
  vec3 south = mix(uTick * 0.9, mix(uTick, vec3(1.0), 0.45), lit);
  over(col, mix(south, mix(uPop, uPopHi, lit), step(0.0, uv.x)), na);
  over(col, uPaper, clamp(0.5 - (r - 0.055) / px, 0.0, 1.0));
  over(col, uTick, clamp(0.6 * uDpr + 0.5 - abs(r - 0.055) / px, 0.0, 1.0) * 0.9);
  over(col, uInk, clamp(0.5 - (r - 0.016) / px, 0.0, 1.0));

  // Sheen and rim, lit from the top left; both lean away from the pointer.
  vec2 hl = (p - vec2(-0.34, 0.42) + uTilt * 1.6) / vec2(0.62, 0.34);
  over(col, vec3(1.0), inG * (1.0 - smoothstep(0.2, 1.0, length(hl))) * mix(0.26, 0.07, uNight));
  float glint = 0.5 + 0.5 * dot(n, normalize(vec2(-0.6, 0.8) - uTilt * 3.0));
  over(col, uInk, clamp(0.6 * uDpr + 0.5 - abs(r - 1.0) / px, 0.0, 1.0) * mix(0.16, 0.2, uNight));
  over(col, vec3(1.0), clamp(1.2 * uDpr + 0.5 - abs(r - 0.975) / px, 0.0, 1.0) * pow(glint, 6.0) * mix(0.9, 0.4, uNight));
  gl_FragColor = col;
}`;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// Screen angle from one point to another, 0 straight up and growing clockwise, as the shader expects.
const angleTo = (fx, fy, tx, ty) => Math.atan2(tx - fx, fy - ty);

// mode: 'about' wanders when left alone; 'lost' spins, then settles on the element toward() returns.
// still: no spin and no wander, the needle only turns to follow. Returns null when WebGL is not there.
export const createCompass = (canvas, { mode = 'about', still = false, toward } = {}) => {
  const gl = openGl(canvas);
  if (!gl) return null;
  const lost = mode === 'lost';
  const low = document.documentElement.dataset.tier === 'low';
  // Low devices keep the follow but skip the idle wander, so the page can rest.
  const calm = still || low;

  let program = null, at = null, buffer = null, type = null;
  const build = () => {
    if (!gl.getExtension('OES_standard_derivatives')) return false;
    program = makeProgram(gl, VERT, FRAG);
    if (!program) return false;
    at = locate(gl, program, ['aP'], ['uBox', 'uC', 'uR', 'uDpr', 'uNight', 'uA', 'uTilt', 'uSize', 'uType', ...COLOURS]);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(at.aP);
    gl.vertexAttribPointer(at.aP, 2, gl.FLOAT, false, 0, 0);
    type = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, type);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.uniform1i(at.uType, 0);
    return true;
  };
  if (!build()) return null;

  let w = 0, h = 0, dpr = 1, R = 0;
  let visible = false, clock = 0;
  let from = readTokens(TOKENS), to = from, mixAt = -1;
  const ang = { x: lost && !calm ? Math.random() * 6 : 0, v: 0 };
  const tilt = [0, 0], tiltV = [0, 0];
  let spun = lost && !calm ? 0 : 99, spinning = lost && !calm;
  let placed = !(lost && calm), tapX = 0, tapY = 0, tapUntil = -1;

  // The four letters, drawn once per size into a texture the shader lays on the card.
  const letterCanvas = document.createElement('canvas');
  const setLetters = () => {
    letterCanvas.width = canvas.width; letterCanvas.height = canvas.height;
    const ctx = letterCanvas.getContext('2d');
    const family = getComputedStyle(canvas).fontFamily;
    const size = Math.max(13, Math.min(18, R * 0.15)) * dpr;
    const cx = canvas.width / 2, cy = canvas.height / 2, ring = R * LETTER_RING * dpr;
    ctx.textAlign = 'center';
    ['N', 'E', 'S', 'W'].forEach((letter, i) => {
      ctx.font = `${i ? 500 : 650} ${size}px ${family}`;
      ctx.fillStyle = i ? '#00ff00' : '#ff0000';
      const box = ctx.measureText(letter);
      const angle = (i * Math.PI) / 2;
      ctx.fillText(letter, cx + Math.sin(angle) * ring, cy - Math.cos(angle) * ring + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
    });
    gl.bindTexture(gl.TEXTURE_2D, type);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, letterCanvas);
  };

  const draw = () => {
    if (!canvas.width) return;
    const m = mixAt < 0 ? 1 : Math.min(1, (clock - mixAt) / BLEND);
    if (m >= 1 && mixAt >= 0) { from = to; mixAt = -1; }
    const e = m * m * (3 - 2 * m);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    COLOURS.forEach((name, i) => {
      const a = from.slots[i], b = to.slots[i];
      gl.uniform3f(at[name], (a[0] + (b[0] - a[0]) * e) / 255, (a[1] + (b[1] - a[1]) * e) / 255, (a[2] + (b[2] - a[2]) * e) / 255);
    });
    gl.uniform1f(at.uNight, (from.night ? 1 : 0) + ((to.night ? 1 : 0) - (from.night ? 1 : 0)) * e);
    gl.uniform2f(at.uC, canvas.width / 2, canvas.height / 2);
    gl.uniform2f(at.uSize, canvas.width, canvas.height);
    gl.uniform1f(at.uR, R * dpr);
    gl.uniform2f(at.uBox, Math.min(1, (2 * REACH * R * dpr + 4) / canvas.width), Math.min(1, (2 * REACH * R * dpr + 4) / canvas.height));
    gl.uniform1f(at.uDpr, dpr);
    gl.uniform1f(at.uA, ang.x);
    gl.uniform2f(at.uTilt, tilt[0], tilt[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const homeAngle = (cx, cy) => {
    const el = toward?.();
    if (!el) return 0;
    const b = el.getBoundingClientRect();
    return angleTo(cx, cy, b.left + b.width / 2, b.top + b.height / 2);
  };

  const field = {
    tick(dt) {
      if (!visible || !R) return false;
      clock += dt;
      const box = canvas.getBoundingClientRect();
      const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      const tapped = clock < tapUntil;
      const near = pointer.on
        && pointer.x > box.left - box.width * NEAR && pointer.x < box.right + box.width * NEAR
        && pointer.y > box.top - box.height * NEAR && pointer.y < box.bottom + box.height * NEAR;
      const follow = tapped || near;
      const tx = tapped ? tapX : pointer.x, ty = tapped ? tapY : pointer.y;

      let target;
      if (follow) target = angleTo(cx, cy, tx, ty);
      else if (lost) target = homeAngle(cx, cy);
      else if (calm) target = 0;
      else target = Math.sin(clock * 0.23) * 0.55 + Math.sin(clock * 0.61 + 1) * 0.25;

      // With motion off the lost needle starts where it should end, so nothing spins.
      if (!placed) { ang.x = target; placed = true; }
      if (spinning && spun === 0) ang.v = 15;
      spun += dt;
      const caught = spinning ? clamp01((spun - LOST_COAST) / LOST_CATCH) : 1;
      if (caught >= 1) spinning = false;
      // A loose spring, so it swings past and settles like a real needle; with motion off it eases straight in.
      const k = still ? 9 : follow || lost ? 5.5 : 2.2, z = still ? 1 : 0.32;
      const acc = (wrap(target - ang.x) * k * k - 2 * z * k * ang.v) * caught + (-0.7 * ang.v + Math.sin(clock * 9) * 3) * (1 - caught);
      ang.v += acc * dt;
      ang.x = wrap(ang.x + ang.v * dt);

      let busy = spinning || tapped || mixAt >= 0 || (!calm && !lost && !follow)
        || Math.abs(ang.v) > 1e-3 || Math.abs(wrap(target - ang.x)) > 1e-3;
      if (!still) {
        // The glass leans a touch toward the pointer, so the sheen and the map under it shift.
        const lean = [follow ? (tx - cx) / box.width : 0, follow ? (cy - ty) / box.height : 0];
        for (const i of [0, 1]) {
          const goal = Math.max(-1, Math.min(1, lean[i])) * 0.06;
          tiltV[i] += ((goal - tilt[i]) * 36 - 12 * tiltV[i]) * dt;
          tilt[i] += tiltV[i] * dt;
          busy = busy || Math.abs(goal - tilt[i]) > 1e-4 || Math.abs(tiltV[i]) > 1e-4;
        }
      }
      draw();
      return busy;
    },
    // Presses come in through the canvas's own listener, which knows a mouse from a finger.
    press() {},
  };

  const resize = (entries) => {
    let fitted = fitCanvas(canvas, entries);
    if (!fitted) return;
    // Low devices draw at one pixel per point; the soft lines hide it.
    if (low && fitted > 1) {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.round(rect.width); canvas.height = Math.round(rect.height);
      fitted = 1;
    }
    dpr = fitted;
    w = canvas.width / dpr; h = canvas.height / dpr;
    R = Math.min(w, h) * SIZE;
    setLetters();
    draw();
    kick();
  };

  // A mouse click sets the needle spinning; a tap points it at the finger for a moment.
  const onDown = (e) => {
    if (!visible) return;
    if (e.pointerType === 'mouse') {
      if (still) return;
      ang.v += (Math.random() < 0.5 ? -1 : 1) * 14;
      spinning = true; spun = 0.001;
    } else {
      tapX = e.clientX; tapY = e.clientY; tapUntil = clock + TAP_HOLD;
    }
    kick();
  };
  canvas.addEventListener('pointerdown', onDown, { passive: true });

  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) { draw(); kick(); } });
  seen.observe(canvas);
  const sized = new ResizeObserver(resize);
  // Safari cannot report screen pixels and throws when asked to.
  try { sized.observe(canvas, { box: 'device-pixel-content-box' }); } catch { sized.observe(canvas); }
  const leave = join(field);

  // The graphics card can take the canvas away for a moment; when it comes back, everything is made again.
  const onLost = (e) => { e.preventDefault(); };
  const onBack = () => { if (build()) { setLetters(); draw(); kick(); } };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);

  // The theme changed: blend from the colours on screen to the new ones.
  const themed = new MutationObserver(() => {
    requestAnimationFrame(() => { from = to; to = readTokens(TOKENS); mixAt = clock; draw(); kick(); });
  });
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    destroy() {
      leave(); seen.disconnect(); sized.disconnect(); themed.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
    },
  };
};
