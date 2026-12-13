// Draws the circuit tree on the graphics card. Each particle is placed once (see circuitTree.js); growth, wind,
// falling leaves, pulses and the pointer's push all happen in the vertex shader, so a frame costs the processor almost nothing.
import { openGl, makeProgram, locate } from './gl';
import { STRIDE } from './circuitTree';

// The tree's colours, in the order the shader reads them. Each comes from a --tree-* token.
export const TREE_TOKENS = [
  '--tree-trunk', '--tree-branch', '--tree-tip', '--tree-leaf-deep', '--tree-leaf', '--tree-leaf-light',
  '--tree-light', '--tree-ground', '--tree-root', '--tree-lichen',
];
// How many points of the hand's path the shader remembers. The shader loop must match.
export const WAKE = 16;
export const SHAKES = 3;

const VERT = `
precision highp float;
attribute vec3 aPos; attribute vec3 aFrom; attribute vec4 aA; attribute vec4 aR;
uniform vec2 uRes; uniform vec3 uStage; uniform vec4 uPtr; uniform vec2 uPtrV;
uniform float uDpr, uTime, uGrow, uDark, uYaw, uSize, uKick, uLife, uAdd;
// How far the tips sway, and the share of leaves that fall and grow back.
const float WIND = 0.007; const float FALL = 0.018;
uniform vec4 uWake[16]; uniform float uWakeT[16]; uniform float uWakeOn; uniform vec3 uShake[3];
uniform vec3 uC[10]; uniform vec4 uOp;
varying vec4 vCol; varying vec4 vShape;
void main() {
  float g = aA.x, flex = aA.y, kind = aA.w;
  float isWood = step(kind, 0.5), isLeaf = step(0.5, kind) * step(kind, 2.5), isBloom = step(1.5, kind) * step(kind, 2.5);
  float isJoint = step(0.2, kind) * isWood, isLichen = step(1.1, kind) * step(kind, 1.4);
  float isFly = step(2.5, kind) * step(kind, 3.5), isGround = step(3.5, kind) * step(kind, 4.5), isRoot = step(4.5, kind);

  // Growth: each particle travels up the branch to its place when the front reaches it.
  float q = clamp((uGrow - g) / mix(0.17, 0.11, isLeaf), 0.0, 1.0);
  float e = 1.0 - pow(1.0 - q, 3.0);
  float spark = 4.0 * q * (1.0 - q);
  vec3 p = mix(aFrom, aPos, e);
  p.xy += (1.0 - e) * 0.022 * vec2(sin(aR.x * 40.0 + uTime * 5.0), cos(aR.y * 40.0 + uTime * 4.0)) * (1.0 - isGround);
  float alpha = smoothstep(0.0, 0.25, q);
  float scale = mix(1.0, q * (1.0 + 0.7 * sin(q * 3.1416)), isLeaf) * (1.0 + 0.5 * spark * (1.0 - isLeaf));

  // A few leaves let go now and then, drift to the ground and fade. A new one opens where each one left.
  float faller = isLeaf * step(aR.y, FALL);
  float period = mix(12.0, 27.0, aR.x);
  float cyc = uLife / period + aR.z, ph = fract(cyc);
  float age = (ph - 0.7) * period;
  float falling = faller * step(0.0, age) * step(age, uLife);
  float span = 0.3 * period;
  float drop = age * mix(0.07, 0.12, aR.x) + age * age * 0.006;
  vec3 pf = vec3(aPos.x + age * 0.035 + sin(age * 2.1 + aR.x * 6.28) * 0.03 * smoothstep(0.0, 1.0, age), max(aPos.y - drop, 0.004 + aR.x * 0.01), aPos.z + sin(age * 1.3 + aR.y * 40.0) * 0.03);
  float landed = 1.0 - step(0.02, pf.y);
  p = mix(p, pf, falling);
  alpha *= mix(1.0, 1.0 - smoothstep(span * 0.72, span, age), falling);
  scale *= mix(1.0, smoothstep(0.0, 0.05, ph), faller * step(1.0, cyc) * (1.0 - falling));
  flex *= 1.0 - falling;

  // Wind: slow gusts that travel across the tree and bend the tips most.
  float gust = sin(uTime * 0.7 + aPos.x * 1.7 + aPos.y * 0.6) * 0.6 + sin(uTime * 1.9 + aPos.x * 4.3 - aPos.y * 2.0) * 0.25 + 0.3;
  float sw = (gust * WIND + uKick) * flex;
  p.x += sw; p.y -= abs(sw) * 0.22; p.z += sw * 0.3 * cos(uTime * 0.5 + aR.x * 6.0);
  p.xy += isLeaf * (1.0 - falling * landed) * WIND * 0.17 * vec2(sin(uTime * (2.0 + aR.x * 3.0) + aR.y * 50.0), cos(uTime * (1.7 + aR.y * 3.0) + aR.x * 50.0));

  // Fireflies wander on their own.
  vec3 wander = aPos + vec3(sin(uTime * (0.21 + aR.x * 0.2) + aR.y * 6.28) * 0.1, sin(uTime * (0.17 + aR.y * 0.2) + aR.x * 6.28) * 0.07, cos(uTime * 0.19 + aR.z * 6.28) * 0.08);
  p = mix(p, wander, isFly);
  float blink = pow(0.5 + 0.5 * sin(uTime * (0.7 + aR.z * 1.1) + aR.x * 30.0), 5.0);
  alpha = mix(alpha, blink * uDark * smoothstep(1.05, 1.3, uGrow), isFly);

  // A slight turn and tilt, so the crown has depth.
  float cy = cos(uYaw), sy = sin(uYaw);
  vec3 v = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  float persp = 1.0 + v.z * 0.22;
  vec2 sp = uStage.xy + vec2(v.x * persp, (v.y - 0.5) * persp + 0.5 - v.z * 0.13) * uStage.z;

  // The hand spreads what is near it like a lens: the push grows from zero at its centre, so no hole or ring opens.
  float react = isLeaf + isWood * (0.2 + 0.8 * flex) + isGround * 0.6 + isRoot * 0.25 + isFly * 1.4;
  float R = uPtr.w;
  vec2 d = sp - uPtr.xy;
  float f = exp(-dot(d, d) / (R * R)) * uPtr.z;
  // Leaves are also carried along with the hand and curl round its sides, as water does.
  vec2 hand = d * f * 0.85 + uPtrV * f * 0.03 + vec2(-d.y, d.x) * (uPtrV.x * d.y - uPtrV.y * d.x) / (R * R) * f * 0.04;
  // The wake: each point on the hand's path is a soft push that swings back past rest and settles, later the further out it is.
  if (uWakeOn > 0.5) {
    for (int i = 0; i < 16; i++) {
      vec2 di = sp - uWake[i].xy; float q = dot(di, di) / (R * R);
      float a = uTime - uWakeT[i] - sqrt(q) * 0.09 - aR.y * 0.06;
      if (a > 0.0 && a < 1.2) hand += uWake[i].zw * exp(-q / 1.6) * exp(-a * 3.4) * sin(a * (8.0 + aR.x * 3.0)) * (1.0 - smoothstep(0.9, 1.2, a));
    }
  }
  // A soft limit, so nothing is ever thrown far however fast the hand moves.
  vec2 off = hand * react * (R * 0.7) / sqrt(R * R * 0.49 + dot(hand, hand));
  // A click shakes the tree: everything jolts, and nearby leaves come loose, tumble and float back.
  for (int i = 0; i < 3; i++) {
    float a = uTime - uShake[i].z - aR.x * 0.22;
    if (a > 0.0 && a < 4.4) {
      vec2 ds = sp - uShake[i].xy; float Rs = R * 1.5;
      float fs = exp(-dot(ds, ds) / (Rs * Rs));
      off += normalize(ds + 0.001) * fs * R * 0.3 * exp(-a * 3.2) * sin(a * 15.0) * react;
      float loose = isLeaf * step(aR.z, 0.38) * smoothstep(0.15, 0.55, fs) * (1.0 - smoothstep(1.9, 4.1, a));
      off += loose * vec2(sin(a * 2.6 + aR.y * 6.28) * R * 0.28 + (aR.x - 0.5) * R * 1.5 * (1.0 - exp(-a * 3.0)), R * 0.5 * (1.0 - exp(-a * 5.0)) * aR.y - min(a * a * R * 0.75, R * (1.4 + aR.x * 1.4)));
    }
  }
  sp += off;
  gl_Position = vec4(sp / uRes * 2.0 - 1.0, 0.0, 1.0);

  // Colour by kind and by how lit the particle is.
  float tone = aR.w;
  vec3 leaf = tone < 0.5 ? mix(uC[3], uC[4], tone * 2.0) : mix(uC[4], uC[5], tone * 2.0 - 1.0);
  vec3 wood = tone < 0.5 ? mix(uC[0], uC[1], tone * 2.0) : mix(uC[1], uC[2], tone * 2.0 - 1.0);
  vec3 c = wood * isWood + mix(leaf, uC[9], isLichen) * isLeaf * (1.0 - isBloom) + uC[6] * isBloom + uC[6] * isFly + uC[7] * isGround + uC[8] * isRoot;
  float op = uOp.x * isWood + uOp.y * isLeaf + isFly + uOp.w * isGround + uOp.z * isRoot * (1.0 - smoothstep(0.0, 0.26, -aPos.y) * 0.75);
  // Sparks ride the growth front, a pulse runs up the traces, and leaves catch the light now and then.
  float pulse = (isWood + isRoot + isBloom) * smoothstep(0.88, 1.0, fract(g * 1.4 - uTime * 0.11 + aR.z)) * step(1.25, uGrow);
  float twinkle = isLeaf * pow(0.5 + 0.5 * sin(uTime * (0.8 + aR.x * 1.6) + aR.y * 60.0), 10.0);
  c = mix(c, uC[6], clamp(spark * 0.7 * (1.0 - isFly) + pulse * 0.9, 0.0, 1.0));
  alpha *= 1.0 - 0.45 * spark * uDark;
  c = mix(c, uC[5], twinkle * 0.45 * (1.0 - isBloom));
  alpha *= op * (1.0 - 0.3 * clamp(-v.z * 2.4, 0.0, 1.0));

  float px = aA.z * uSize * uDpr * persp * scale * (1.0 + pulse * 0.7 + twinkle * 0.15);
  // Fireflies and night blossoms get a wide soft halo round a small core.
  float halo = isFly + uDark * (isBloom * 0.55 + isJoint * 0.6 + pulse * 0.35);
  float wide = 1.0 + isFly * 4.2 + uDark * (isBloom * 2.2 + isJoint * 3.6 + pulse * 1.5);
  float soft = clamp(2.2 / max(px, 1.0), 0.14, 1.0);
  soft = max(soft, uDark * 0.5);
  gl_PointSize = max(px, 1.3) * wide;
  vCol = vec4(c, alpha * min(1.0, px / 1.3));
  vShape = vec4(soft, 1.0 / wide, halo, uAdd);
}`;

const FRAG = `
precision mediump float;
varying vec4 vCol; varying vec4 vShape;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float core = 1.0 - smoothstep(vShape.y * (1.0 - vShape.x), vShape.y, r);
  float halo = vShape.z * exp(-r * r * 5.0) * (1.0 - smoothstep(0.6, 1.0, r)) * 0.55;
  float a = vCol.a * min(1.0, core + halo);
  if (a < 0.004) discard;
  gl_FragColor = vec4(vCol.rgb * a, a * (1.0 - vShape.w));
}`;

const ATTRIBUTES = ['aPos', 'aFrom', 'aA', 'aR'];
const UNIFORMS = ['uRes', 'uStage', 'uPtr', 'uPtrV', 'uDpr', 'uTime', 'uGrow', 'uDark', 'uYaw', 'uSize', 'uKick', 'uLife', 'uAdd', 'uWake[0]', 'uWakeT[0]', 'uWakeOn', 'uShake[0]', 'uC[0]', 'uOp'];
const LAYOUT = [['aPos', 3, 0], ['aFrom', 3, 12], ['aA', 4, 24], ['aR', 4, 40]];

export const makeCircuitPainter = (canvas) => {
  const gl = openGl(canvas, false, 'webgl2') || openGl(canvas, false, 'webgl');
  if (!gl) return null;
  let at = null, program = null, buffer = null, data = null;

  const build = () => {
    program = makeProgram(gl, VERT, FRAG);
    if (!program) return false;
    at = locate(gl, program, ATTRIBUTES, UNIFORMS);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [name, size, offset] of LAYOUT) { gl.enableVertexAttribArray(at[name]); gl.vertexAttribPointer(at[name], size, gl.FLOAT, false, STRIDE * 4, offset); }
    if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return true;
  };
  if (!build()) return null;

  return {
    // The particles are sent once per tree, not per frame.
    load(buf, count) { data = buf.subarray(0, count * STRIDE); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); },
    paint(u, count) {
      if (!program || gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(at.uRes, canvas.width, canvas.height);
      gl.uniform3fv(at.uStage, u.stage); gl.uniform4fv(at.uPtr, u.ptr); gl.uniform2fv(at.uPtrV, u.ptrV);
      gl.uniform1f(at.uDpr, u.dpr); gl.uniform1f(at.uTime, u.time); gl.uniform1f(at.uGrow, u.grow); gl.uniform1f(at.uDark, u.dark);
      gl.uniform1f(at.uYaw, u.yaw); gl.uniform1f(at.uSize, u.size); gl.uniform1f(at.uKick, u.kick); gl.uniform1f(at.uLife, u.life); gl.uniform1f(at.uAdd, u.add);
      gl.uniform4fv(at['uWake[0]'], u.wake); gl.uniform1fv(at['uWakeT[0]'], u.wakeT); gl.uniform1f(at.uWakeOn, u.wakeOn); gl.uniform3fv(at['uShake[0]'], u.shake);
      gl.uniform3fv(at['uC[0]'], u.colors); gl.uniform4fv(at.uOp, u.op);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    // After the graphics card hands the canvas back, the program and buffer are made again.
    rebuild: build,
    drop() { gl.deleteBuffer(buffer); gl.deleteProgram(program); program = null; },
  };
};
