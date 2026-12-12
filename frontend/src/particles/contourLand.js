// The land under the home page's contour map: its peaks, the routes between them, and its height.
// The height is worked out twice, on the graphics card to draw it and here to find where the pointer touches it.
// Both copies use the same whole-number hash, so they agree to the last digit. Change one, change the other.

// Hilltops that carry a beacon: x, z, extra height.
export const NODES = [[1.4, -1.6, 1.5], [-2.2, -0.2, 1.2], [-0.4, 2.6, 1.0], [3.0, 1.6, 1.1], [0.6, -4.4, 0.9], [-3.4, -3.6, 0.8]];
export const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [5, 1], [1, 4]];
// Half the width of the square of land, and the radius where it sinks into the lake.
export const SIZE = 9;
export const RADIUS = 8.6;
export const WATER = 0.3;
export const RIPPLES = 4;

export const LAND_GLSL = `
uniform float uT;
uniform vec3 uHill;
uniform vec4 uRip[${RIPPLES}];
uniform vec3 uNodes[${NODES.length}];
uvec2 pcg(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return v;}
vec2 grd(ivec2 i){uint h=pcg(uvec2(i)).x;float a=float(h>>8u)*(6.2831853/16777216.0);return vec2(cos(a),sin(a));}
float gn(vec2 p){vec2 fl=floor(p);ivec2 i=ivec2(fl);vec2 f=p-fl;vec2 u=f*f*f*(f*(f*6.-15.)+10.);
 float a=dot(grd(i),f),b=dot(grd(i+ivec2(1,0)),f-vec2(1,0)),c=dot(grd(i+ivec2(0,1)),f-vec2(0,1)),d=dot(grd(i+ivec2(1,1)),f-1.);
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*gn(p);p=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y)*2.03+vec2(1.7,9.2);a*=.4;}return s;}
// The broad, slow parts change little between mesh points, so pixels only pay for the fine noise.
vec4 low(vec2 p){
 vec2 q=p*.15+vec2(uT*.010,uT*.006);
 vec2 w=vec2(gn(q*.8+vec2(3.1,1.3)),gn(q*.8+vec2(-1.7,5.9)));
 float m=0.;for(int i=0;i<${NODES.length};i++){vec2 d=p-uNodes[i].xy;m+=uNodes[i].z*exp(-dot(d,d)*.3);}
 vec2 l1=p-vec2(2.9,4.6),l2=p-vec2(-1.6,1.0);m-=1.5*exp(-dot(l1,l1)*.3)+.9*exp(-dot(l2,l2)*.6);
 return vec4(q+w*.9,m,smoothstep(1.05,.55,length(p*(1./${RADIUS.toFixed(1)})))*(1.+.035*sin(uT*.35)));
}
float Hl(vec4 L,vec2 p){
 float h=(.35+2.1*fbm(L.xy)+L.z)*L.w;
 // Lake beds flatten out, so water reads calm instead of a deep funnel.
 h=h<${WATER}?${WATER}-${WATER}*(1.-exp((h-${WATER})/${WATER})):h;
 vec2 d=p-uHill.xy;h+=uHill.z*exp(-dot(d,d)*.9);
 for(int i=0;i<${RIPPLES};i++){vec4 r=uRip[i];if(r.w>0.){float x=length(p-r.xy)-r.z*1.5;h+=r.w*exp(-x*x*1.2)*sin(x*4.5)*exp(-r.z*.5)*smoothstep(0.,.5,r.z);}}
 return h;
}
float H(vec2 p){return Hl(low(p),p);}
`;

const pcg = (x, y) => {
  x = (Math.imul(x, 1664525) + 1013904223) >>> 0; y = (Math.imul(y, 1664525) + 1013904223) >>> 0;
  x = (x + Math.imul(y, 1664525)) >>> 0; y = (y + Math.imul(x, 1664525)) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0; y = (y ^ (y >>> 16)) >>> 0;
  x = (x + Math.imul(y, 1664525)) >>> 0; y = (y + Math.imul(x, 1664525)) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
};
const grd = (ix, iy, fx, fy) => { const a = (pcg(ix, iy) >>> 8) * (6.2831853 / 16777216); return Math.cos(a) * fx + Math.sin(a) * fy; };
const gn = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = grd(ix, iy, fx, fy), b = grd(ix + 1, iy, fx - 1, fy), c = grd(ix, iy + 1, fx, fy - 1), d = grd(ix + 1, iy + 1, fx - 1, fy - 1);
  const ab = a + (b - a) * ux, cd = c + (d - c) * ux;
  return ab + (cd - ab) * uy;
};
const fbm = (x, y) => {
  let s = 0, a = 0.5;
  for (let i = 0; i < 4; i++) { s += a * gn(x, y); const nx = (0.8 * x - 0.6 * y) * 2.03 + 1.7, ny = (0.6 * x + 0.8 * y) * 2.03 + 9.2; x = nx; y = ny; a *= 0.4; }
  return s;
};
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The resting height at x, z: no pointer hill and no ripples, which only lift the land a little.
export const heightAt = (px, pz, t) => {
  const qx = px * 0.15 + t * 0.01, qy = pz * 0.15 + t * 0.006;
  const wx = gn(qx * 0.8 + 3.1, qy * 0.8 + 1.3), wy = gn(qx * 0.8 - 1.7, qy * 0.8 + 5.9);
  const n = fbm(qx + wx * 0.9, qy + wy * 0.9);
  let m = 0;
  for (const [x, z, a] of NODES) { const dx = px - x, dz = pz - z; m += a * Math.exp(-(dx * dx + dz * dz) * 0.3); }
  m -= 1.5 * Math.exp(-((px - 2.9) ** 2 + (pz - 4.6) ** 2) * 0.3) + 0.9 * Math.exp(-((px + 1.6) ** 2 + (pz - 1) ** 2) * 0.6);
  const h = (0.35 + 2.1 * n + m) * smooth(1.05, 0.55, Math.hypot(px, pz) / RADIUS) * (1 + 0.035 * Math.sin(t * 0.35));
  return h < WATER ? WATER - WATER * (1 - Math.exp((h - WATER) / WATER)) : h;
};

// A point s (0 to 1) along a route. Routes bow gently, alternating sides, so the network reads hand drawn.
export const routePoint = (edge, s) => {
  const [a, b] = EDGES[edge], A = NODES[a], B = NODES[b];
  const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, dx = B[0] - A[0], dz = B[1] - A[1];
  const bend = edge % 2 ? 0.22 : -0.22, cx = mx - dz * bend, cz = mz + dx * bend, u = 1 - s;
  return [u * u * A[0] + 2 * u * s * cx + s * s * B[0], u * u * A[1] + 2 * u * s * cz + s * s * B[1]];
};
