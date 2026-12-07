// Draws every point of one canvas in a single call on the graphics card.
// Each point is a round, soft-edged dot. Its colour comes from the palette and its strength from its group's light.
export const GROUPS = 32;
export const COLOURS = 16;

const VERT = `
attribute vec2 aPos;
attribute vec4 aLook;
uniform vec2 uRes;
uniform float uDot;
uniform float uArrive;
uniform vec3 uColors[${COLOURS}];
uniform float uLit[${GROUPS}];
varying vec4 vColor;
varying float vSize;
void main() {
  vec2 c = aPos / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
  float lit = uLit[int(aLook.w + 0.5)];
  vSize = clamp(aLook.x * uDot * (0.82 + 0.18 * lit), 1.0, uDot * 2.0);
  gl_PointSize = vSize + 1.0;
  vColor = vec4(uColors[int(aLook.y + 0.5)], aLook.z * uArrive * lit);
}`;
const FRAG = `
precision mediump float;
varying vec4 vColor;
varying float vSize;
void main() {
  float d = length(gl_PointCoord - 0.5) * (vSize + 1.0);
  float a = vColor.a * clamp(vSize * 0.5 - d + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(vColor.rgb * a, a);
}`;

// Returns null where WebGL is missing; the field then draws plain squares on a 2D canvas.
export const makePainter = (canvas) => {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) return null;
  let program, posBuf, lookBuf, at, count = 0, look = null;

  const build = () => {
    const shader = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
    program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    at = {
      pos: gl.getAttribLocation(program, 'aPos'), look: gl.getAttribLocation(program, 'aLook'),
      res: gl.getUniformLocation(program, 'uRes'), dot: gl.getUniformLocation(program, 'uDot'),
      arrive: gl.getUniformLocation(program, 'uArrive'), colors: gl.getUniformLocation(program, 'uColors'),
      lit: gl.getUniformLocation(program, 'uLit'),
    };
    posBuf = gl.createBuffer();
    lookBuf = gl.createBuffer();
    gl.enableVertexAttribArray(at.pos);
    gl.enableVertexAttribArray(at.look);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    if (look) load(look, count);
    return true;
  };

  // The looks (size, colour, strength, group) change only when the shape is rebuilt, or for the few motes.
  const load = (nextLook, n) => {
    look = nextLook; count = n;
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, n * 8, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, lookBuf);
    gl.bufferData(gl.ARRAY_BUFFER, look, gl.DYNAMIC_DRAW);
  };

  if (!build()) return null;

  return {
    rebuild: build,
    load,
    paint(pos, colors, lit, w, h, dot, arrive, lookFrom = -1) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!count) return;
      gl.uniform2f(at.res, w, h);
      gl.uniform1f(at.dot, dot);
      gl.uniform1f(at.arrive, arrive);
      gl.uniform3fv(at.colors, colors);
      gl.uniform1fv(at.lit, lit);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.vertexAttribPointer(at.pos, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, lookBuf);
      if (lookFrom >= 0) gl.bufferSubData(gl.ARRAY_BUFFER, lookFrom * 16, look.subarray(lookFrom * 4));
      gl.vertexAttribPointer(at.look, 4, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    drop() { gl.deleteBuffer(posBuf); gl.deleteBuffer(lookBuf); gl.deleteProgram(program); },
  };
};
