// The WebGL setup the painters share.

// Every point is drawn as one round dot with a soft edge.
export const DOT_FRAG = `
precision mediump float;
varying vec4 vColor;
varying float vSize;
void main() {
  float d = length(gl_PointCoord - 0.5) * (vSize + 1.0);
  float a = vColor.a * clamp(vSize * 0.5 - d + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(vColor.rgb * a, a);
}`;

// depth: true for a scene where near points must hide far ones. kind: 'webgl2' for shaders that need whole-number maths.
export const openGl = (canvas, depth = false, kind = 'webgl') => canvas.getContext(kind, { alpha: true, premultipliedAlpha: true, antialias: false, depth, stencil: false, powerPreference: 'low-power' });

// Builds the program and sets up blending for see-through dots. Returns null if the shaders do not link.
export const makeProgram = (gl, vert, frag = DOT_FRAG) => {
  const shader = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vert));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  return program;
};

// Where each named attribute and uniform sits in the program.
export const locate = (gl, program, attributes, uniforms) => {
  const at = {};
  for (const name of attributes) at[name] = gl.getAttribLocation(program, name);
  for (const name of uniforms) at[name] = gl.getUniformLocation(program, name);
  return at;
};
