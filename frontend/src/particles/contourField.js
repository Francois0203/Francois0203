// The contour map's canvas: a living landscape whose land drifts slowly, rises in a soft hill under the pointer
// and ripples where it is pressed. Small lights travel the routes between beacons on the hilltops.
// It runs on the shared loop (loop.js) and rests while off screen. With motion off it draws one still frame and only
// wakes for the theme, a resize or the pointer hill. A weak device (most phones) still moves, at a lower resolution and 30 fps.
//
// How much each edge fades comes from CSS, so the page decides where its words sit:
// --map-fade: left top right bottom, as shares of the canvas; --map-fade-from: where the left fade starts.
import { join, kick, pointer } from './loop';
import { readTokens } from './canvas';
import { EDGES, NODES, RIPPLES, heightAt, routePoint } from './contourLand';
import { makeContourPainter, MAP_TOKENS, KIND, POINT_FLOATS } from './contourPainter';

const TARGET = [0, 0.6, 0];
const DIST = 15;
const YAW = -0.62;
const PITCH = 0.6;
// How far the land reaches across the part of the canvas that is not faded, as a half-angle tangent.
const REACH = 0.27;
const PACKETS = 6;
const TRAIL = 30;
const TRAIL_STEP = 0.0075;
const ROUTE_DOTS = 44;
const HILL = 0.55;
const RIPPLE_LIFE = 7;
const MIX_TIME = 0.6;
// Below this share of fade the pointer is over the words, not the map, so the land does not answer.
const ANSWER = 0.35;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = s => s * s * (3 - 2 * s);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const perspective = (fy, aspect, near, far) => {
  const t = 1 / Math.tan(fy / 2);
  return [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
};
const multiply = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
  return o;
};

export const createContourField = (canvas, { still = false } = {}) => {
  const low = document.documentElement.dataset.tier === 'low';
  const painter = makeContourPainter(canvas, low ? 96 : 150);
  // Without WebGL 2 the space stays empty; the words beside it carry the page.
  if (!painter) return { destroy() {} };
  const calm = still;
  // A weak device paints every other frame, so phones keep the motion without draining the battery.
  const STEP = low ? 1 / 30 : 0;
  let owed = 0;

  let w = 0, h = 0, dpr = 1, quality = low ? 0.7 : 1, slow = 0, quick = 0, warm = 0;
  let aspect = 1, fov = 0.6, pt = 1, fadeFrom = 0;
  const off = new Float32Array(2);
  const fade = new Float32Array(4);
  let cam = null, vp = null;
  let t = 0, clock = 0, visible = false, resting = false, dirty = true, alive = true;
  let from = readTokens(MAP_TOKENS), to = from, mixAt = -1;
  const hill = { x: 0, z: 0, a: 0, tx: 0, tz: 0, ta: 0 };
  const ripples = [];
  const flash = new Float32Array(NODES.length);
  const colors = new Float32Array(MAP_TOKENS.length * 3);
  const rips = new Float32Array(RIPPLES * 4);
  const hillAt = new Float32Array(3);
  const dots = new Float32Array(1024 * POINT_FLOATS);

  // With motion on they start at random; held still they sit spread along their routes.
  const packets = Array.from({ length: PACKETS }, (_, i) => ({
    e: (i * 3) % EDGES.length, fwd: i % 2 === 0, s: calm ? 0.3 + ((i * 0.37) % 0.6) : Math.random(), v: 0.09 + Math.random() * 0.05, wait: 0,
  }));
  const nextEdge = (p) => {
    const at = p.fwd ? EDGES[p.e][1] : EDGES[p.e][0];
    const ways = [];
    EDGES.forEach((edge, i) => { if (i !== p.e && (edge[0] === at || edge[1] === at)) ways.push(i); });
    p.e = ways[Math.floor(Math.random() * ways.length)]; p.fwd = EDGES[p.e][0] === at; p.s = 0; p.wait = 0.4 + Math.random() * 1.6;
  };

  // How visible the map is at a point on the canvas, from 0 to 1, the same sum the shaders do.
  const fadeAt = (x, y) => {
    const sx = x / w, sy = y / h;
    return smooth(fadeFrom, fadeFrom + fade[0], sx) * smooth(0, fade[2], 1 - sx) * smooth(0, fade[1], sy) * smooth(0, fade[3], 1 - sy);
  };

  const camera = () => {
    const yaw = YAW + (calm ? 0 : Math.sin(clock * 0.05) * 0.04);
    const e = [TARGET[0] + Math.sin(yaw) * Math.cos(PITCH) * DIST, TARGET[1] + Math.sin(PITCH) * DIST, TARGET[2] + Math.cos(yaw) * Math.cos(PITCH) * DIST];
    const z = unit(sub(e, TARGET)), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
    cam = { e, x, y, z };
    const view = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
    vp = multiply(perspective(fov, aspect, 0.5, 60), view);
  };

  // Follows the pointer's ray onto the land: big steps until it goes under, then halves the gap.
  const pick = (x, y) => {
    const nx = (x / w) * 2 - 1 - off[0], ny = 1 - (y / h) * 2 - off[1];
    const tan = Math.tan(fov / 2);
    const d = unit([0, 1, 2].map(i => -cam.z[i] + cam.x[i] * nx * tan * aspect + cam.y[i] * ny * tan));
    const e = cam.e;
    let before = 0;
    for (let s = 6; s < 32; s += 0.25) {
      if (e[1] + d[1] * s < heightAt(e[0] + d[0] * s, e[2] + d[2] * s, t)) {
        let lo = before, hi = s;
        for (let i = 0; i < 8; i++) {
          const mid = (lo + hi) / 2;
          if (e[1] + d[1] * mid < heightAt(e[0] + d[0] * mid, e[2] + d[2] * mid, t)) hi = mid; else lo = mid;
        }
        const hx = e[0] + d[0] * hi, hz = e[2] + d[2] * hi;
        return Math.hypot(hx, hz) < 7.5 ? [hx, hz] : null;
      }
      before = s;
    }
    return null;
  };

  // Writes every point for this frame: route dots, then the lights and their trails, then the beacons on top.
  const fill = () => {
    let n = 0;
    const put = (x, z, a, alpha, kind, extra = 0) => {
      const o = n * POINT_FLOATS;
      dots[o] = x; dots[o + 1] = z; dots[o + 2] = a; dots[o + 3] = alpha; dots[o + 4] = kind; dots[o + 5] = extra;
      n++;
    };
    for (let e = 0; e < EDGES.length; e++) {
      for (let i = 1; i < ROUTE_DOTS; i++) { const q = routePoint(e, i / ROUTE_DOTS); put(q[0], q[1], 0, 0.62, KIND.route); }
    }
    for (const p of packets) {
      if (p.wait > 0) continue;
      for (let i = TRAIL - 1; i >= 0; i--) {
        const s = p.s - i * TRAIL_STEP;
        // Past the end the light has arrived; only its trail is still draining into the beacon.
        if (s < 0 || s > 1) continue;
        const q = routePoint(p.e, p.fwd ? ease(s) : 1 - ease(s));
        const f = 1 - i / TRAIL;
        if (i === 0) put(q[0], q[1], 24, 1, KIND.head);
        else put(q[0], q[1], 2.6 + 4.4 * f, 0.75 * f ** 1.6, KIND.trail);
      }
    }
    NODES.forEach((node, i) => put(node[0], node[1], i, 1, KIND.beacon, flash[i]));
    return n;
  };

  const paint = () => {
    if (!w || !h) return;
    camera();
    const m = mixAt < 0 ? 1 : Math.min(1, (clock - mixAt) / MIX_TIME);
    if (m >= 1 && mixAt >= 0) { from = to; mixAt = -1; }
    for (let s = 0; s < MAP_TOKENS.length; s++) {
      for (let c = 0; c < 3; c++) colors[s * 3 + c] = (from.slots[s][c] + (to.slots[s][c] - from.slots[s][c]) * m) / 255;
    }
    const dark = (from.night ? 1 : 0) + ((to.night ? 1 : 0) - (from.night ? 1 : 0)) * m;
    rips.fill(0);
    ripples.forEach((r, i) => rips.set([r.x, r.z, r.age, 0.38], i * 4));
    hillAt[0] = hill.x; hillAt[1] = hill.z; hillAt[2] = hill.a;
    painter.paint({ t, clock, hill: hillAt, rips, vp, off, dpr, dark, pt, fade, fadeFrom, eye: cam.e, colors }, dots, fill());
  };

  const readFade = () => {
    const css = getComputedStyle(canvas);
    const edges = css.getPropertyValue('--map-fade').trim().split(/\s+/).map(Number);
    [0.12, 0.12, 0.12, 0.12].forEach((fallback, i) => { fade[i] = Number.isFinite(edges[i]) && edges[i] > 0 ? edges[i] : fallback; });
    fadeFrom = Number(css.getPropertyValue('--map-fade-from')) || 0;
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    w = rect.width; h = rect.height; aspect = w / h;
    dpr = Math.min(low ? 1 : 2, window.devicePixelRatio || 1) * quality;
    canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    readFade();
    // The land fills the part of the canvas that is not faded, so it sits beside the words, never under them.
    const shown = Math.max(0.4, 1 - fadeFrom - fade[0] * 0.55);
    const wide = REACH / shown;
    fov = 2 * Math.atan(Math.max(wide / aspect, 0.26));
    off[0] = (1 - shown) * 0.5 + 0.06 * Math.min(1, fadeFrom * 8); off[1] = -0.06;
    pt = Math.max(0.72, Math.min(1, w / 820));
    dirty = true;
    paint();
    resting = false; kick();
  };

  const wake = () => { resting = false; kick(); };

  const answer = () => {
    hill.ta = 0;
    if (!pointer.on) return;
    const rect = canvas.getBoundingClientRect();
    const x = pointer.x - rect.left, y = pointer.y - rect.top;
    if (x < 0 || y < 0 || x > w || y > h || fadeAt(x, y) < ANSWER) return;
    const at = pick(x, y);
    if (at) { hill.tx = at[0]; hill.tz = at[1]; hill.ta = HILL; }
  };

  const field = {
    // Called by the shared loop. Returns true while the map still needs frames.
    tick(dt) {
      if (!visible || !w || resting) return false;
      if (STEP) { owed += dt; if (owed < STEP) return true; dt = owed; owed = 0; }
      // Frames that run long for a while drop the resolution a step; a long run of quick ones brings it back.
      if (!calm && ++warm > 30) {
        const aim = STEP || 1 / 60;
        if (dt > aim * 1.45) slow++; else if (dt < aim * 1.08) quick++;
        if (slow > 40 && quality > 0.55) { quality -= 0.15; slow = 0; quick = 0; resize(); }
        else if (quick > 240) { if (quality < 1) { quality = Math.min(1, quality + 0.15); resize(); } slow = 0; quick = 0; }
      }
      if (!calm) { t += dt; clock += dt; } else if (mixAt >= 0) clock += dt;

      camera();
      answer();
      const k1 = 1 - Math.exp(-dt * 5), k2 = 1 - Math.exp(-dt * 2.6);
      const shaping = Math.abs(hill.a - hill.ta) > 0.002 || Math.abs(hill.x - hill.tx) > 0.002 || Math.abs(hill.z - hill.tz) > 0.002;
      // The hill eases after the pointer, so the lines flow instead of snapping.
      if (hill.a < 0.01) { hill.x = hill.tx; hill.z = hill.tz; } else { hill.x += (hill.tx - hill.x) * k1; hill.z += (hill.tz - hill.z) * k1; }
      hill.a += (hill.ta - hill.a) * k2;
      if (!shaping && hill.ta === 0) hill.a = 0;

      for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].age += dt; if (ripples[i].age > RIPPLE_LIFE) ripples.splice(i, 1); }
      if (!calm) {
        for (let i = 0; i < flash.length; i++) flash[i] *= Math.exp(-dt * 1.6);
        for (const p of packets) {
          if (p.wait > 0) { p.wait -= dt; continue; }
          const was = p.s;
          p.s += dt * p.v;
          // A light reaching a beacon makes it flare, so the hand-off reads.
          if (was < 1 && p.s >= 1) flash[p.fwd ? EDGES[p.e][1] : EDGES[p.e][0]] = 1;
          if (p.s >= 1 + TRAIL * TRAIL_STEP) nextEdge(p);
        }
      }

      const mixing = mixAt >= 0;
      if (calm && !dirty && !shaping && !mixing) { resting = true; return false; }
      dirty = false;
      paint();
      return true;
    },
    press(cx, cy) {
      if (calm || !visible || ripples.length >= RIPPLES) return;
      const rect = canvas.getBoundingClientRect();
      const x = cx - rect.left, y = cy - rect.top;
      if (x < 0 || y < 0 || x > w || y > h || fadeAt(x, y) < ANSWER) return;
      const at = pick(x, y);
      if (at) ripples.push({ x: at[0], z: at[1], age: 0 });
    },
  };

  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) { warm = 0; dirty = true; wake(); }
  });
  seen.observe(canvas);
  const sized = new ResizeObserver(() => { if (alive) resize(); });
  sized.observe(canvas);
  const leave = join(field);

  // The graphics card can take the canvas away for a moment; when it comes back, its buffers are made again.
  const onLost = (e) => { e.preventDefault(); };
  const onBack = () => { painter.rebuild(); dirty = true; wake(); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);

  // The theme changed: blend from the colours on screen to the new ones.
  const themed = new MutationObserver(() => {
    requestAnimationFrame(() => { from = to; to = readTokens(MAP_TOKENS); mixAt = clock; readFade(); wake(); });
  });
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    destroy() {
      alive = false;
      leave(); seen.disconnect(); sized.disconnect(); themed.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      painter.drop();
    },
  };
};
