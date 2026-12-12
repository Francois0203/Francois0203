// Draws the contour map on the graphics card: a mesh of land whose contour lines, shore and shading are worked
// out per pixel, then the routes, travelling lights and beacons as points on top. Needs WebGL 2 for the
// whole-number hash the land shares with contourLand.js.
import { openGl, makeProgram, locate } from './gl';
import { LAND_GLSL, NODES, RADIUS, SIZE, WATER } from './contourLand';

// The scene's colours, in the order the shaders read them. Each comes from a --map-* token.
export const MAP_TOKENS = [
  '--map-water-deep', '--map-water', '--map-low', '--map-mid', '--map-high',
  '--map-index', '--map-shore', '--map-wash', '--map-shade', '--map-route', '--map-light', '--map-ground',
];
// Kinds of point, as the point shader reads them.
export const KIND = { route: 0, trail: 1, beacon: 2, head: 3 };
export const POINT_FLOATS = 6;

const COMMON = `#version 300 es
precision highp float; precision highp int;
${LAND_GLSL}
uniform mat4 uVP; uniform vec2 uOff; uniform float uDpr; uniform float uDark; uniform float uClock;
uniform vec4 uFade; uniform float uFadeFrom; uniform vec2 uRes; uniform vec3 uEye; uniform float uPt;
uniform vec3 uC[${MAP_TOKENS.length}];
vec4 place(vec3 w){vec4 c=uVP*vec4(w,1.);c.xy+=uOff*c.w;return c;}
// Fades every edge of the canvas, so the map has no box. The left edge fades widest, to keep the words clear.
float screenFade(vec4 fc,vec3 w){vec2 s=fc.xy/uRes;
 float a=smoothstep(uFadeFrom,uFadeFrom+uFade.x,s.x)*smoothstep(0.,uFade.z,1.-s.x)*smoothstep(0.,uFade.y,1.-s.y)*smoothstep(0.,uFade.w,s.y);
 float d=distance(w,uEye);
 return a*smoothstep(1.,.7,length(w.xz*(1./${RADIUS.toFixed(1)})))*(1.-smoothstep(19.,25.,d));}
`;

const TERRAIN_VS = `${COMMON}
in vec2 aP; out vec2 vP; out vec3 vN; out vec3 vW; out vec4 vL;
void main(){vec2 p=aP*${SIZE.toFixed(1)};vL=low(p);float h=Hl(vL,p);float e=.08;
 vN=normalize(vec3(h-H(p+vec2(e,0)),e,h-H(p+vec2(0,e))));vP=p;vW=vec3(p.x,h,p.y);gl_Position=place(vW);}`;

const TERRAIN_FS = `${COMMON}
in vec2 vP; in vec3 vN; in vec3 vW; in vec4 vL; out vec4 o;
void main(){
 float m=screenFade(gl_FragCoord,vW);
 // Fully faded pixels skip the noise, which is most of the cost.
 if(m<.002){o=vec4(0);return;}
 float h=Hl(vL,vP);
 float t=clamp(h/2.5,0.,1.);
 float c=h/.075;
 float fw=max(fwidth(c),1e-4);
 float dist=abs(fract(c-.5)-.5)/fw;
 bool major=mod(floor(c+.5),5.)==0.;
 // Lines are drawn a little heavier by day, where pale strokes on a pale page wash out.
 float hw=(major?mix(.95,.7,uDark):mix(.58,.4,uDark))*uDpr;
 float cov=clamp(hw+.5-dist,0.,1.);
 float dens=major?1.-smoothstep(.9,2.2,fw):1.-smoothstep(.16,.42,fw);
 float aLine=cov*dens*(major?.92:mix(.86,.6,uDark))*(h<${WATER}?.5:1.);
 float sd=abs(h-${WATER})/max(fwidth(h),1e-5);
 float shore=clamp(mix(1.,.75,uDark)*uDpr+.5-sd,0.,1.);
 vec3 lc=mix(uC[0],uC[1],smoothstep(.0,.16,t));
 lc=mix(lc,uC[2],smoothstep(.14,.3,t));
 lc=mix(lc,uC[3],smoothstep(.38,.56,t));
 lc=mix(lc,uC[4],smoothstep(.6,.8,t));
 if(major)lc=mix(lc,uC[5],mix(.28,.12,uDark));
 // A soft hillshade on slopes facing away from the light, and a pale wash over the lakes.
 float sh=clamp(dot(vN,normalize(vec3(-.55,.75,-.35))),0.,1.);
 float water=1.-smoothstep(${WATER}-fwidth(h),${WATER}+fwidth(h),h);
 float fillA=(1.-sh)*mix(.16,.42,uDark)*(1.-water);
 // A soft ground under the land hides the page's own faint contour lines, so only one map shows.
 float ga=mix(.62,.55,uDark);
 // Mid swap the ground mixes to a grey haze, so it steps back while the theme changes.
 ga*=1.-3.6*uDark*(1.-uDark);
 vec4 col=vec4(uC[11]*ga,ga);
 col=vec4(uC[8]*fillA,fillA)+col*(1.-fillA);
 float washA=water*mix(.5,.16,uDark);
 col=vec4(uC[7]*washA,washA)+col*(1.-washA);
 float glow=uDark*exp(-dist*dist/(7.*uDpr*uDpr))*dens*(major?.32:.16);
 col=vec4(lc*aLine,aLine)+col*(1.-aLine);
 col.rgb+=lc*glow;col.a=min(1.,col.a+glow);
 float sa=shore*mix(.85,.75,uDark);
 col=vec4(uC[6]*sa,sa)+col*(1.-sa);
 o=col*m;
}`;

const POINT_VS = `${COMMON}
in vec2 aXZ; in vec4 aD; out float vA; flat out float vK; out float vPh; out float vF; out vec3 vW; out float vPx;
void main(){float h=H(aXZ);float k=aD.z;vK=k;vA=aD.y;vPh=aD.x;vF=aD.w;
 vW=vec3(aXZ.x,h+(k>1.5&&k<2.5?.18:.06),aXZ.y);gl_Position=place(vW);
 float px=(k<.5?3.4:(k>1.5&&k<2.5?36.:aD.x))*uDpr*uPt;vPx=px;gl_PointSize=px;}`;

const POINT_FS = `${COMMON}
in float vA; flat in float vK; in float vPh; in float vF; in vec3 vW; in float vPx; out vec4 o;
void main(){
 float al=vA*screenFade(gl_FragCoord,vW);
 vec2 q=gl_PointCoord*2.-1.;float r=length(q);
 vec3 gold=uC[10];
 if(vK<.5){float a=(1.-smoothstep(.5,1.,r))*al;o=vec4(uC[9]*a,a);return;}
 if(vK<1.5){float a=(1.-smoothstep(.3,1.,r))*al;o=vec4(gold*a,a);return;}
 float px=vPx*.5;
 if(vK>2.5){
  // A travelling light: a solid core with a soft warm halo, and a fine darker rim by day so it holds on a pale page.
  float core=clamp((.3-r)*px+.5,0.,1.);
  float rim=clamp(1.-abs(r-.34)*px,0.,1.)*(1.-uDark)*.55;
  float halo=exp(-r*r*6.)*mix(.32,.6,uDark);
  vec3 c=mix(gold,uC[5],rim);
  c=mix(c,vec3(1.,.96,.88),core*uDark*.45);
  float a=clamp(core+rim+halo*(1.-core),0.,1.)*al;
  o=vec4(c*a,a);return;}
 // A beacon: a dot in a ring, sending out a slow pulse. It flares when a light arrives.
 float core=clamp((.2-r)*px+.5,0.,1.);
 float ring=clamp(1.-abs(r-.36)*px,0.,1.)*.6;
 float ph=fract(uClock*.22+vPh*.17);
 float pulse=clamp(1.-abs(r-(.36+ph*.6))*px/1.2,0.,1.)*(1.-ph)*.45;
 float flare=vF*exp(-r*r*4.)*.55;
 float halo=exp(-r*r*5.)*mix(.16,.5,uDark);
 float a=clamp(core+ring+pulse+halo+flare,0.,1.)*al;
 vec3 c=mix(gold,uC[5],ring*(1.-uDark)*.35);
 c=mix(c,vec3(1.,.93,.8),core*uDark*.5);
 o=vec4(c*a,a);
}`;

const SHARED = ['uT', 'uHill', 'uRip', 'uNodes', 'uVP', 'uOff', 'uDpr', 'uDark', 'uClock', 'uFade', 'uFadeFrom', 'uRes', 'uEye', 'uPt', 'uC'];
const NODE_DATA = new Float32Array(NODES.flat());

// segments: how many squares the land mesh has along each side. Returns null without WebGL 2.
export const makeContourPainter = (canvas, segments) => {
  const gl = openGl(canvas, true, 'webgl2');
  if (!gl) return null;
  let terrain, points, tVao, pVao, pBuf, count = 0;
  let made = [];

  const build = () => {
    const land = makeProgram(gl, TERRAIN_VS, TERRAIN_FS);
    const dots = makeProgram(gl, POINT_VS, POINT_FS);
    if (!land || !dots) return false;
    terrain = { p: land, at: locate(gl, land, ['aP'], SHARED) };
    points = { p: dots, at: locate(gl, dots, ['aXZ', 'aD'], SHARED) };

    const n = segments;
    const verts = new Float32Array((n + 1) * (n + 1) * 2);
    for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++) { verts[k++] = (i / n) * 2 - 1; verts[k++] = (j / n) * 2 - 1; }
    // Near rows first, so slopes hidden behind them are skipped by the depth test.
    const idx = new Uint16Array(n * n * 6);
    for (let j = n - 1, k = 0; j >= 0; j--) {
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
        idx.set([a, c, b, b, c, d], k); k += 6;
      }
    }
    count = idx.length;
    const vBuf = gl.createBuffer(), iBuf = gl.createBuffer();
    tVao = gl.createVertexArray(); gl.bindVertexArray(tVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vBuf); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(terrain.at.aP); gl.vertexAttribPointer(terrain.at.aP, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

    pVao = gl.createVertexArray(); gl.bindVertexArray(pVao);
    pBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
    gl.bufferData(gl.ARRAY_BUFFER, 1024 * POINT_FLOATS * 4, gl.DYNAMIC_DRAW);
    const stride = POINT_FLOATS * 4;
    gl.enableVertexAttribArray(points.at.aXZ); gl.vertexAttribPointer(points.at.aXZ, 2, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(points.at.aD); gl.vertexAttribPointer(points.at.aD, 4, gl.FLOAT, false, stride, 8);
    gl.bindVertexArray(null);
    made = [() => gl.deleteProgram(land), () => gl.deleteProgram(dots), () => gl.deleteBuffer(vBuf), () => gl.deleteBuffer(iBuf),
      () => gl.deleteBuffer(pBuf), () => gl.deleteVertexArray(tVao), () => gl.deleteVertexArray(pVao)];
    return true;
  };
  let ready = build();

  const share = (at, s) => {
    gl.uniform1f(at.uT, s.t); gl.uniform1f(at.uClock, s.clock);
    gl.uniform3fv(at.uHill, s.hill); gl.uniform4fv(at.uRip, s.rips); gl.uniform3fv(at.uNodes, NODE_DATA);
    gl.uniformMatrix4fv(at.uVP, false, s.vp); gl.uniform2fv(at.uOff, s.off);
    gl.uniform1f(at.uDpr, s.dpr); gl.uniform1f(at.uDark, s.dark); gl.uniform1f(at.uPt, s.pt);
    gl.uniform4fv(at.uFade, s.fade); gl.uniform1f(at.uFadeFrom, s.fadeFrom);
    gl.uniform2f(at.uRes, canvas.width, canvas.height); gl.uniform3fv(at.uEye, s.eye); gl.uniform3fv(at.uC, s.colors);
  };

  return {
    // s: the frame's state. dots: point data, used points first.
    paint(s, dots, used) {
      if (!ready || gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.depthMask(true);
      gl.useProgram(terrain.p); share(terrain.at, s);
      gl.bindVertexArray(tVao); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      gl.useProgram(points.p); share(points.at, s);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.bindVertexArray(pVao); gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots, 0, used * POINT_FLOATS);
      gl.drawArrays(gl.POINTS, 0, used);
      gl.bindVertexArray(null);
    },
    // After the graphics card gave the canvas back, everything on it is made again.
    rebuild() { made = []; ready = build(); },
    // Frees what it made but keeps the context, which a remount on the same canvas gets back.
    drop() { made.forEach(free => free()); made = []; ready = false; },
  };
};
