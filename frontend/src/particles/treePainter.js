// Draws the tree on the graphics card as a cloud of points in space. The turn of the view, the sway, the flutter,
// the push from the pointer and the click ripples are all worked out there per point, so a resting tree costs the
// page almost nothing however many points it has.
import { GROUPS } from './painter';
import { openGl, makeProgram, locate } from './gl';

const RIPPLES = 3;
// The tree has more colours than the other scenes: bark, bare wood, leaves, moss, the pot and the motes.
export const TREE_COLOURS = 24;
// The push field holds offsets up to this many pixels either way.
export const PUSH_RANGE = 128;

const VERT = (push) => `
attribute vec3 aHome;
attribute vec4 aLook;
attribute vec4 aMove;
uniform vec2 uRes;
uniform vec4 uDot;
uniform float uArrive;
uniform float uTime;
uniform vec3 uSway;
uniform vec4 uView;
uniform vec4 uEye;
uniform vec4 uRip[${RIPPLES}];
uniform vec3 uColors[${TREE_COLOURS}];
uniform float uLit[${GROUPS}];
uniform sampler2D uPush;
uniform vec2 uGrid;
varying vec4 vColor;
varying float vSize;
// One cell of the push field. Each offset is stored in two bytes.
vec2 cell(vec2 i) {
  vec4 t = texture2D(uPush, (min(i, uGrid - 1.0) + 0.5) / uGrid) * 255.0;
  return (vec2(t.r * 256.0 + t.g, t.b * 256.0 + t.a) / 65535.0 - 0.5) * ${(PUSH_RANGE * 2).toFixed(1)};
}
void main() {
  vec3 q = vec3(aHome.xy - uEye.xy, aHome.z);
  float bend = aMove.x;
  q.x += uSway.x * bend * bend;
  q.xy += vec2(sin(uTime * 0.83 + aMove.y), 0.6 * cos(uTime * 0.67 + aMove.y * 1.3)) * uSway.y * bend;
  // Only loose parts flutter. The pot and the trunk do not.
  q.xy += vec2(sin(uTime * 1.9 + aMove.z), cos(uTime * 1.5 + aMove.z * 1.7)) * uSway.z * max(0.0, aMove.w - 0.35);

  // Turn about the middle of the pot, tip toward the viewer, then let near things grow and far things shrink.
  float x = q.x * uView.y + q.z * uView.x;
  float z = q.z * uView.y - q.x * uView.x;
  float y = q.y * uView.w + z * uView.z;
  float depth = z * uView.w - q.y * uView.z;
  float near = uEye.z / (uEye.z - depth);
  vec2 p = uEye.xy + vec2(x, y) * near;

  ${push ? `// Every point takes the push of the pointer from the field under it. Heavy parts take less of it.
  vec2 g = clamp(p / uRes, 0.0, 1.0) * (uGrid - 1.0);
  vec2 i = floor(g);
  vec2 f = g - i;
  p += mix(mix(cell(i), cell(i + vec2(1.0, 0.0)), f.x), mix(cell(i + vec2(0.0, 1.0)), cell(i + 1.0), f.x), f.y) * aMove.w;` : ''}
  for (int r = 0; r < ${RIPPLES}; r++) {
    vec2 d = p - uRip[r].xy;
    float far = length(d) + 0.001;
    float off = (far - uRip[r].z) / 30.0;
    p += d / far * exp(-off * off) * uRip[r].w * aMove.w;
  }

  // The tree shows from the ground up the first time it is seen.
  float shown = smoothstep(bend * 0.62, bend * 0.62 + 0.38, uArrive);
  // Far points are a little smaller and fade toward whatever is behind the tree.
  float back = clamp(-depth / uEye.w, 0.0, 1.0);
  float alpha = aLook.z * shown * uLit[int(aLook.w + 0.5)] * (1.0 - 0.3 * back);
  vColor = vec4(uColors[int(aLook.y + 0.5)], alpha);

  vec2 c = p / uRes * 2.0 - 1.0;
  float deep = clamp(-depth / (uEye.w * 3.0), -0.98, 0.98);
  if (uDot.z > 0.5) {
    // The first pass draws nothing. It only marks what each solid point hides, gaps included.
    vSize = uDot.y * near;
    gl_Position = aLook.x < 0.0 || alpha < 0.3 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(c.x, -c.y, deep, 1.0);
  } else {
    vSize = max(abs(aLook.x) * uDot.x * near * (1.0 - 0.16 * back), 1.0);
    gl_Position = vec4(c.x, -c.y, deep - uDot.w, 1.0);
  }
  gl_PointSize = vSize + 1.0;
}`;

const FRAG = `
precision mediump float;
uniform float uSolid;
varying vec4 vColor;
varying float vSize;
void main() {
  float d = length(gl_PointCoord - 0.5) * (vSize + 1.0);
  if (uSolid > 0.5 && d > vSize * 0.5) discard;
  float a = vColor.a * clamp(vSize * 0.5 - d + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(vColor.rgb * a, a);
}`;

// Returns null where WebGL is missing; the field then draws the tree once on a 2D canvas.
export const makeTreePainter = (canvas) => {
  const gl = openGl(canvas, true);
  if (!gl) return null;
  // A few old phones cannot read a texture while placing points. There the tree still turns, but takes no push.
  const canPush = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) > 0;
  let program, at, bufs, field, count = 0, kept = null, motes = 0, grid = null;

  const fill = (buf, data, usage) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, usage); };

  const build = () => {
    program = makeProgram(gl, VERT(canPush), FRAG);
    if (!program) return false;
    at = locate(gl, program, ['aHome', 'aLook', 'aMove'], ['uRes', 'uDot', 'uArrive', 'uTime', 'uSway', 'uView', 'uEye', 'uRip', 'uColors', 'uLit', 'uPush', 'uGrid', 'uSolid']);
    bufs = { home: gl.createBuffer(), look: gl.createBuffer(), move: gl.createBuffer(), moteAt: gl.createBuffer(), moteLook: gl.createBuffer() };
    gl.enableVertexAttribArray(at.aHome);
    gl.enableVertexAttribArray(at.aLook);
    field = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, field);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.uniform1i(at.uPush, 0);
    gl.enable(gl.DEPTH_TEST);
    if (kept) load(kept, motes);
    if (grid) push(grid.bytes, grid.cols, grid.rows);
    return true;
  };

  // The shape is sent once. After that only the small push field and the few motes are sent again.
  const load = (tree, moteCount) => {
    kept = tree; count = tree.n; motes = moteCount;
    fill(bufs.home, tree.home, gl.STATIC_DRAW);
    fill(bufs.look, tree.look, gl.STATIC_DRAW);
    fill(bufs.move, tree.move, gl.STATIC_DRAW);
    fill(bufs.moteAt, new Float32Array(moteCount * 2), gl.DYNAMIC_DRAW);
    fill(bufs.moteLook, new Float32Array(moteCount * 4), gl.DYNAMIC_DRAW);
  };

  // bytes: four per cell of the push field, row by row from the top.
  const push = (bytes, cols, rows) => {
    grid = { bytes, cols, rows };
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    gl.uniform2f(at.uGrid, cols, rows);
  };

  const point = (name, buf, size) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(at[name], size, gl.FLOAT, false, 0, 0); };

  if (!build()) return null;

  return {
    rebuild: build,
    load,
    push,
    // frame: { w, h, dot, cover, bias, arrive, time, sway, view, eye, rips, colors, lit, moteAt, moteLook }
    paint(f) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!count) return;
      gl.uniform2f(at.uRes, f.w, f.h);
      gl.uniform1f(at.uArrive, f.arrive);
      gl.uniform1f(at.uTime, f.time);
      gl.uniform3fv(at.uSway, f.sway);
      gl.uniform4fv(at.uView, f.view);
      gl.uniform4fv(at.uEye, f.eye);
      gl.uniform4fv(at.uRip, f.rips);
      gl.uniform3fv(at.uColors, f.colors);
      gl.uniform1fv(at.uLit, f.lit);

      point('aHome', bufs.home, 3);
      point('aLook', bufs.look, 4);
      gl.enableVertexAttribArray(at.aMove);
      point('aMove', bufs.move, 4);

      // First what hides what, then the points themselves. A point only shows where nothing nearer covers it,
      // so the order they are drawn in never matters and nothing flickers as the view turns.
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.colorMask(false, false, false, false);
      gl.uniform1f(at.uSolid, 1);
      gl.uniform4f(at.uDot, f.dot, f.cover, 1, 0);
      gl.drawArrays(gl.POINTS, 0, count);

      gl.colorMask(true, true, true, true);
      gl.depthMask(false);
      gl.depthFunc(gl.LEQUAL);
      gl.uniform1f(at.uSolid, 0);
      gl.uniform4f(at.uDot, f.dot, f.cover, 0, f.bias);
      gl.drawArrays(gl.POINTS, 0, count);

      if (!motes) return;
      // Motes carry their own place and float in front, so they take no sway, no push and no hiding.
      gl.disable(gl.DEPTH_TEST);
      gl.disableVertexAttribArray(at.aMove);
      gl.vertexAttrib4f(at.aMove, 0, 0, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs.moteAt);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.moteAt);
      gl.vertexAttribPointer(at.aHome, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs.moteLook);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.moteLook);
      gl.vertexAttribPointer(at.aLook, 4, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, motes);
    },
    drop() { Object.values(bufs).forEach(b => gl.deleteBuffer(b)); gl.deleteTexture(field); gl.deleteProgram(program); },
  };
};
