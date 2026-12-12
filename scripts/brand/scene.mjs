// One picture in the site's look: the backdrop, the home page's contour map and a glass card with outlined text.
// The share cards and the README banners are both this scene at different sizes.
import { readFileSync } from 'node:fs';
import { ROOT, tone, hex, outline } from './kit.mjs';
import { glyph, GLYPH_BOX } from './mark.mjs';

const source = (file) => readFileSync(`${ROOT}frontend/src/particles/${file}`, 'utf8');
// The site's own land, loaded as text because the frontend's .js files are not marked as modules.
const { NODES, EDGES, SIZE, RADIUS, WATER, heightAt, routePoint } = await import('data:text/javascript,' + encodeURIComponent(source('contourLand.js')));
// The hero's camera and line spacing are read from its code too, so the picture cannot drift from it.
const FIELD = source('contourField.js');
const constant = (name) => JSON.parse(new RegExp(`const ${name} = ([^;]+);`).exec(FIELD)[1].replace(/(^|[^\d])\./g, '$10.'));
const [TARGET, DIST, YAW, PITCH] = ['TARGET', 'DIST', 'YAW', 'PITCH'].map(constant);
const STEP = Number(/float c=h\/([\d.]+);/.exec(source('contourPainter.js'))[1]);
const CONTOURS = /<path d="([^"]+)"/.exec(readFileSync(`${ROOT}frontend/src/assets/backdrop/contours.svg`, 'utf8'))[1];

const n = (v) => String(Math.round(v * 10) / 10);
const paint = (c, attr = 'fill') => `${attr}="${c.hex}"${c.alpha < 1 ? ` ${attr}-opacity="${c.alpha}"` : ''}`;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

export const markColours = (theme) => theme === 'dark'
  ? { wood: hex('stone-100'), leaf: hex('moss-400') }
  : { wood: hex('night-900'), leaf: hex('moss-600') };

// The camera, built the same way contourField.js builds it when the map is held still.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return a.map(v => v / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const EYE = [TARGET[0] + Math.sin(YAW) * Math.cos(PITCH) * DIST, TARGET[1] + Math.sin(PITCH) * DIST, TARGET[2] + Math.cos(YAW) * Math.cos(PITCH) * DIST];
const AXIS_Z = unit(sub(EYE, TARGET)), AXIS_X = unit(cross([0, 1, 0], AXIS_Z)), AXIS_Y = cross(AXIS_Z, AXIS_X);

// How much of the land shows at a world point: it sinks into the lake at the rim and fades with distance.
const reach = (x, y, z) => smooth(1, 0.7, Math.hypot(x, z) / RADIUS) * (1 - smooth(19, 25, Math.hypot(...sub([x, y, z], EYE))));

// The land at rest (t = 0), sampled once on a grid and shared by every picture.
const CELLS = 300, CELL = (2 * SIZE) / CELLS, SIDE = CELLS + 1;
const LAND = new Float32Array(SIDE * SIDE);
for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) LAND[j * SIDE + i] = heightAt(-SIZE + i * CELL, -SIZE + j * CELL, 0);
// Light from the same side as the hero's hillshade: 1 is lit, 0 faces away.
const SUN = unit([-0.55, 0.75, -0.35]);
const LIT = new Float32Array(SIDE * SIDE);
for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
  const at = (a, b) => LAND[Math.min(CELLS, Math.max(0, b)) * SIDE + Math.min(CELLS, Math.max(0, a))];
  const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * CELL), dz = (at(i, j + 1) - at(i, j - 1)) / (2 * CELL);
  LIT[j * SIDE + i] = Math.max(0, dot(unit([-dx, 1, -dz]), SUN));
}

// Where a grid of values crosses `level`, as joined runs of points in grid units. `closed` marks loops.
const PAIRS = { 1: ['L', 'T'], 2: ['T', 'R'], 3: ['L', 'R'], 4: ['R', 'B'], 6: ['T', 'B'], 7: ['L', 'B'], 8: ['B', 'L'], 9: ['T', 'B'], 11: ['R', 'B'], 12: ['L', 'R'], 13: ['T', 'R'], 14: ['L', 'T'] };
const trace = (f, cols, rows, level) => {
  const spot = new Map(), links = new Map();
  const edge = (i, j, down) => {
    const id = (j * cols + i) * 2 + (down ? 1 : 0);
    if (!spot.has(id)) {
      const a = f[j * cols + i], b = down ? f[(j + 1) * cols + i] : f[j * cols + i + 1], t = (level - a) / (b - a);
      spot.set(id, down ? [i, j + t] : [i + t, j]);
    }
    return id;
  };
  const join = (a, b) => { (links.get(a) ?? links.set(a, []).get(a)).push(b); (links.get(b) ?? links.set(b, []).get(b)).push(a); };
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const v0 = f[j * cols + i], v1 = f[j * cols + i + 1], v2 = f[(j + 1) * cols + i + 1], v3 = f[(j + 1) * cols + i];
      const code = (v0 > level) | ((v1 > level) << 1) | ((v2 > level) << 2) | ((v3 > level) << 3);
      if (code === 0 || code === 15) continue;
      const side = { T: () => edge(i, j, false), R: () => edge(i + 1, j, true), B: () => edge(i, j + 1, false), L: () => edge(i, j, true) };
      if (code === 5 || code === 10) {
        // A saddle: the cell's middle decides which corners join up.
        const high = (v0 + v1 + v2 + v3) / 4 > level;
        if ((code === 5) === high) { join(side.T(), side.R()); join(side.B(), side.L()); } else { join(side.L(), side.T()); join(side.R(), side.B()); }
      } else join(side[PAIRS[code][0]](), side[PAIRS[code][1]]());
    }
  }
  const runs = [], used = new Set();
  const walk = (start) => {
    const run = [spot.get(start)];
    used.add(start);
    let at = start;
    for (;;) {
      const next = links.get(at).find(id => !used.has(id));
      if (next === undefined) break;
      used.add(next); run.push(spot.get(next)); at = next;
    }
    const closed = run.length > 2 && links.get(at).includes(start);
    if (closed) run.push(run[0]);
    runs.push({ points: run, closed });
  };
  // Open runs first, from an end, so no run starts halfway along.
  for (const [id, to] of links) if (to.length === 1 && !used.has(id)) walk(id);
  for (const id of links.keys()) if (!used.has(id)) walk(id);
  return runs;
};

// Drops points that sit within `tol` pixels of the line through their neighbours, which keeps the file small.
const simplify = (pts, tol) => {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b], len = Math.hypot(bx - ax, by - ay);
    let far = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      // A loop starts and ends on one point, so there the distance is to that point.
      const d = len < 1e-6 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / len;
      if (d > far) { far = d; at = i; }
    }
    if (far > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
};

// A run of screen points as short path data: one move, then relative steps in tenths of a pixel.
const draw = (pts, close = false) => {
  let x = Math.round(pts[0][0] * 10), y = Math.round(pts[0][1] * 10), d = `M${x / 10} ${y / 10}l`, first = true;
  for (let i = 1; i < pts.length; i++) {
    const nx = Math.round(pts[i][0] * 10), ny = Math.round(pts[i][1] * 10);
    if (nx === x && ny === y) continue;
    for (const v of [(nx - x) / 10, (ny - y) / 10]) {
      const s = String(v).replace(/^(-?)0\./, '$1.');
      d += (first || s[0] === '-' ? '' : ' ') + s; first = false;
    }
    x = nx; y = ny;
  }
  return first ? '' : d + (close ? 'z' : '');
};

// The hero's contour map as vector art. `view` places it: f is the focal length in pixels, and (cx, cy)
// is where the camera's aim lands. `fade` gives the edges the land fades out between, in pixels.
const contourMap = ({ theme, w, h, view, fade }) => {
  const dark = theme === 'dark';
  const pt = Math.max(0.72, Math.min(1, view.f / 1150));
  const project = (x, y, z) => {
    const d = sub([x, y, z], EYE), depth = -dot(d, AXIS_Z);
    return [view.cx + (view.f * dot(d, AXIS_X)) / depth, view.cy - (view.f * dot(d, AXIS_Y)) / depth, depth];
  };

  // A depth buffer of the land, so lines on slopes hidden behind nearer hills can be left out.
  const sx = new Float32Array(SIDE * SIDE), sy = new Float32Array(SIDE * SIDE), sd = new Float32Array(SIDE * SIDE);
  const show = new Float32Array(SIDE * SIDE);
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const k = j * SIDE + i, x = -SIZE + i * CELL, z = -SIZE + j * CELL;
    [sx[k], sy[k], sd[k]] = project(x, LAND[k], z);
    show[k] = reach(x, LAND[k], z);
  }
  const depth = new Float32Array(w * h).fill(Infinity), height = new Float32Array(w * h), cover = new Float32Array(w * h), lit = new Float32Array(w * h);
  const triangle = (a, b, c) => {
    const x0 = Math.max(0, Math.floor(Math.min(sx[a], sx[b], sx[c]))), x1 = Math.min(w - 1, Math.ceil(Math.max(sx[a], sx[b], sx[c])));
    const y0 = Math.max(0, Math.floor(Math.min(sy[a], sy[b], sy[c]))), y1 = Math.min(h - 1, Math.ceil(Math.max(sy[a], sy[b], sy[c])));
    const area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a]);
    if (!area) return;
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const qx = px + 0.5, qy = py + 0.5;
      const u = ((sx[b] - qx) * (sy[c] - qy) - (sx[c] - qx) * (sy[b] - qy)) / area;
      const v = ((sx[c] - qx) * (sy[a] - qy) - (sx[a] - qx) * (sy[c] - qy)) / area;
      const s = 1 - u - v;
      if (u < 0 || v < 0 || s < 0) continue;
      const d = u * sd[a] + v * sd[b] + s * sd[c], at = py * w + px;
      if (d >= depth[at]) continue;
      depth[at] = d; height[at] = u * LAND[a] + v * LAND[b] + s * LAND[c];
      cover[at] = u * show[a] + v * show[b] + s * show[c]; lit[at] = u * LIT[a] + v * LIT[b] + s * LIT[c];
    }
  };
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
    const a = j * SIDE + i;
    if (show[a] + show[a + 1] + show[a + SIDE] + show[a + SIDE + 1] === 0) continue;
    triangle(a, a + SIDE, a + 1); triangle(a + 1, a + SIDE, a + SIDE + 1);
  }
  // Nothing is drawn where the edge fade hides it anyway, which keeps the file small.
  const seen = (x, y, d) => {
    if (x < fade.left[0] || y < 0 || x >= w || y >= h) return false;
    return d <= depth[Math.floor(y) * w + Math.floor(x)] + 0.12;
  };
  // How many contour steps one pixel crosses here: where lines crowd together they fade, as in the hero.
  const crowd = (x, y) => {
    const at = Math.floor(y) * w + Math.floor(x), c = height[at] / STEP;
    const dx = depth[at + 1] < Infinity ? Math.abs(height[at + 1] / STEP - c) : 0;
    const dy = depth[at + w] < Infinity ? Math.abs(height[at + w] / STEP - c) : 0;
    return dx + dy;
  };

  // Soft fills under the lines: a pale ground that hides the page's own faint contours, shade, and the lake wash.
  const half = { w: Math.ceil(w / 2) + 2, h: Math.ceil(h / 2) + 2 };
  const ground = new Float32Array(half.w * half.h), shade = new Float32Array(half.w * half.h), wash = new Float32Array(half.w * half.h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const at = y * w + x;
    if (depth[at] === Infinity) continue;
    const k = (Math.floor(y / 2) + 1) * half.w + Math.floor(x / 2) + 1, water = height[at] < WATER ? 1 : 0;
    ground[k] += cover[at] / 4; wash[k] += (water * cover[at]) / 4; shade[k] += ((1 - lit[at]) * (1 - water) * cover[at]) / 4;
  }
  // Each step is a stacked layer, given just enough opacity that all of them together reach `alpha`.
  const layers = (field, steps, colour, alpha) => steps.map(level => {
    const d = trace(field, half.w, half.h, level).map(r => draw(simplify(r.points.map(([x, y]) => [(x - 1) * 2 + 1, (y - 1) * 2 + 1]), 1.2), true)).join('');
    return d ? `<path d="${d}" fill="${colour}" fill-opacity="${n((1 - (1 - alpha) ** (1 / steps.length)) * 1000) / 1000}" fill-rule="evenodd"/>` : '';
  }).join('');
  const fills = layers(ground, [0.12, 0.35, 0.6, 0.85], hex('map-ground', theme), dark ? 0.55 : 0.62) +
    layers(shade, [0.3, 0.45, 0.6, 0.75], hex('map-shade', theme), dark ? 0.42 : 0.16) +
    layers(wash, [0.2, 0.5, 0.8], hex('map-wash', theme), dark ? 0.16 : 0.5);

  // The contour lines, coloured by height like the hero: lake blues low, moss on the slopes, stone at the peaks.
  const C = ['map-water-deep', 'map-water', 'map-low', 'map-mid', 'map-high', 'map-index', 'map-shore'].map(name => hex(name, theme));
  const top = LAND.reduce((a, b) => Math.max(a, b));
  const groups = new Map();
  for (let k = 1; k * STEP < top; k++) {
    const level = k * STEP, major = k % 5 === 0, shore = Math.abs(level - WATER) < STEP / 2;
    const t = Math.min(1, level / 2.5);
    let colour = mix(C[0], C[1], smooth(0, 0.16, t));
    colour = mix(colour, C[2], smooth(0.14, 0.3, t));
    colour = mix(colour, C[3], smooth(0.38, 0.56, t));
    colour = mix(colour, C[4], smooth(0.6, 0.8, t));
    if (major) colour = mix(colour, C[5], dark ? 0.12 : 0.28);
    if (shore) colour = C[6];
    const width = shore ? (dark ? 1.5 : 1.9) : major ? (dark ? 1.5 : 2) : (dark ? 0.95 : 1.25);
    const base = shore ? (dark ? 0.75 : 0.85) : (major ? 0.92 : dark ? 0.6 : 0.86) * (level < WATER ? 0.5 : 1);
    const add = (pts, alpha) => {
      if (pts.length < 2 || alpha <= 0) return;
      const key = `${colour}|${width}|${alpha}`;
      groups.set(key, (groups.get(key) ?? '') + draw(simplify(pts, 0.3)));
    };
    for (const run of trace(LAND, SIDE, SIDE, level)) {
      let part = [], was = -1;
      for (const [gx, gz] of run.points) {
        const x = -SIZE + gx * CELL, z = -SIZE + gz * CELL, [px, py, pd] = project(x, level, z);
        let alpha = 0;
        if (seen(px, py, pd)) {
          const fw = crowd(px, py);
          const dense = shore ? 1 : major ? 1 - smooth(0.9, 2.2, fw) : 1 - smooth(0.16, 0.42, fw);
          alpha = Math.round(base * dense * reach(x, level, z) * 5) / 5;
        }
        // Each run keeps one opacity, so a line is cut where it fades or slips behind a hill.
        if (alpha !== was) { add(alpha > 0 ? [...part, [px, py]] : part, was); part = []; was = alpha; }
        part.push([px, py]);
      }
      add(part, was);
    }
  }
  const lines = [...groups].map(([key, d]) => {
    const [colour, width, alpha] = key.split('|');
    return `<path d="${d}" stroke="${colour}" stroke-width="${width}"${alpha < 1 ? ` stroke-opacity="${alpha}"` : ''}/>`;
  }).join('');

  // The dotted routes between the beacons, with dots spaced as the hero spaces them.
  const onLand = (x, z, lift) => { const p = project(x, heightAt(x, z, 0) + lift, z); return seen(p[0], p[1], p[2] - lift) ? p : null; };
  let routes = '';
  EDGES.forEach((_, e) => {
    for (let i = 1; i < 44; i++) {
      const [x, z] = routePoint(e, i / 44), p = onLand(x, z, 0.06);
      if (p) routes += `M${n(p[0])} ${n(p[1])}h0`;
    }
  });

  // The travelling lights, held where the hero holds them when motion is off.
  const gold = hex('map-light', theme), index = C[5];
  const warm = (t) => (dark ? mix(gold, '#fff5e0', t) : gold);
  let lights = '';
  for (let i = 0; i < 6; i++) {
    const e = (i * 3) % EDGES.length, fwd = i % 2 === 0, s = 0.3 + ((i * 0.37) % 0.6);
    for (let k = 29; k >= 0; k--) {
      const along = s - k * 0.0075, eased = along * along * (3 - 2 * along);
      const [x, z] = routePoint(e, fwd ? eased : 1 - eased), p = onLand(x, z, 0.06);
      if (!p) continue;
      const f = 1 - k / 30;
      if (k) lights += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n((2.6 + 4.4 * f) * pt * 0.34)}" fill="${gold}" fill-opacity="${n(0.75 * f ** 1.6 * 100) / 100}"/>`;
      else {
        lights += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(12 * pt)}" fill="url(#halo-head)"/><circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(3.6 * pt)}" fill="${warm(0.45)}"/>`;
        if (!dark) lights += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(4.1 * pt)}" fill="none" stroke="${mix(gold, index, 0.55)}" stroke-opacity="0.55" stroke-width="1"/>`;
      }
    }
  }

  // A beacon on each peak: a dot in a ring, with its slow pulse caught partway out.
  let beacons = '';
  NODES.forEach(([x, z], i) => {
    const p = onLand(x, z, 0.18);
    if (!p) return;
    const r = 18 * pt, ph = (i * 0.17) % 1, at = `cx="${n(p[0])}" cy="${n(p[1])}"`;
    beacons += `<circle ${at} r="${n(r)}" fill="url(#halo-beacon)"/>` +
      `<circle ${at} r="${n((0.36 + ph * 0.6) * r)}" fill="none" stroke="${gold}" stroke-width="1.6" stroke-opacity="${n((1 - ph) * 45) / 100}"/>` +
      `<circle ${at} r="${n(0.36 * r)}" fill="none" stroke="${dark ? gold : mix(gold, index, 0.35)}" stroke-width="1.6" stroke-opacity="0.7"/>` +
      `<circle ${at} r="${n(0.2 * r)}" fill="${warm(0.5)}"/>`;
  });

  // The edges fade like the hero's canvas, so the land has no box and stays clear of the words.
  const ramp = (id, attrs, a, b, c, d) => {
    const stops = [[a, 0], [a + (b - a) * 0.25, 0.16], [a + (b - a) * 0.5, 0.5], [a + (b - a) * 0.75, 0.84], [b, 1], [c, 1], [c + (d - c) * 0.25, 0.84], [c + (d - c) * 0.5, 0.5], [c + (d - c) * 0.75, 0.16], [d, 0]];
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${attrs}>${stops.map(([at, v]) => `<stop offset="${n(at * 1000) / 1000}" stop-color="#fff" stop-opacity="${v}"/>`).join('')}</linearGradient>`;
  };
  const halo = (id, alpha, falloff) => `<radialGradient id="${id}">${[0, 0.2, 0.4, 0.6, 0.8, 1].map(r => `<stop offset="${r}" stop-color="${gold}" stop-opacity="${n(alpha * Math.exp(-r * r * falloff) * (1 - r) * 1000) / 1000}"/>`).join('')}</radialGradient>`;
  const defs = ramp('fade-x', `x1="0" y1="0" x2="${w}" y2="0"`, fade.left[0] / w, fade.left[1] / w, fade.right[0] / w, fade.right[1] / w) +
    ramp('fade-y', `x1="0" y1="0" x2="0" y2="${h}"`, fade.top[0] / h, fade.top[1] / h, fade.bottom[0] / h, fade.bottom[1] / h) +
    `<mask id="fade-v" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#fade-y)"/></mask>` +
    `<mask id="fade" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#fade-x)" mask="url(#fade-v)"/></mask>` +
    `<filter id="soft" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="4"/></filter>` +
    // At night the lines glow softly, as the hero's do.
    (dark ? `<filter id="glow" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="1.8"/><feComponentTransfer><feFuncA type="linear" slope="0.55"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>` : '') +
    halo('halo-beacon', dark ? 0.5 : 0.16, 5) + halo('halo-head', dark ? 0.6 : 0.32, 6);

  return {
    defs,
    body: `<g mask="url(#fade)"><g filter="url(#soft)">${fills}</g>` +
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round"${dark ? ' filter="url(#glow)"' : ''}>${lines}</g>` +
      `<path d="${routes}" stroke="${hex('map-route', theme)}" stroke-opacity="0.62" stroke-width="${n(2.6 * pt)}" stroke-linecap="round"/>` +
      `${lights}${beacons}</g>`,
  };
};

const backdrop = ({ w, h, theme }) => {
  const vmax = Math.max(w, h) / 100;
  // The four soft patches of the site's Backdrop, with the same places and sizes.
  const fields = [
    ['sky-sun', 0.88, -0.06, 52, 44, 0.68],
    ['sky-leaf', -0.08, 0.28, 46, 40, 0.7],
    ['sky-lake', 1, 0.78, 50, 38, 0.7],
    ['sky-low', 0.18, 1.08, 44, 34, 0.7],
  ];
  const defs = fields.map(([name], i) => {
    const c = tone(name, theme);
    return `<radialGradient id="f${i}"><stop offset="0" stop-color="${c.hex}" stop-opacity="${c.alpha}"/><stop offset="1" stop-color="${c.hex}" stop-opacity="0"/></radialGradient>`;
  }).join('');
  const shapes = fields.map(([, fx, fy, rx, ry, stop], i) =>
    `<ellipse cx="${n(w * fx)}" cy="${n(h * fy)}" rx="${n(rx * vmax * stop)}" ry="${n(ry * vmax * stop)}" fill="url(#f${i})"/>`).join('');
  const k = Math.max(w / 1600, h / 1000);
  const contours = `<path d="${CONTOURS}" transform="translate(${n((w - 1600 * k) / 2)},${n((h - 1000 * k) / 2)}) scale(${k.toFixed(3)})" fill="none" stroke-width="1.1" stroke-linejoin="round" ${paint(tone('contour', theme), 'stroke')}/>`;
  let night = '';
  if (theme === 'dark') {
    const stars = [[0.12, 0.14, 1.1, 0.9], [0.27, 0.31, 1, 0.55], [0.41, 0.09, 1.4, 0.8], [0.58, 0.22, 1, 0.5], [0.69, 0.06, 1.2, 0.8], [0.81, 0.34, 1, 0.6], [0.93, 0.44, 1.3, 0.7], [0.06, 0.47, 1, 0.45], [0.34, 0.55, 1.2, 0.4], [0.52, 0.41, 1, 0.55], [0.88, 0.17, 1, 0.75], [0.47, 0.27, 1, 0.5]];
    night = stars.map(([sx, sy, r, a]) => `<circle cx="${n(w * sx)}" cy="${n(h * sy)}" r="${r}" fill="#e2f0f8" fill-opacity="${a}"/>`).join('');
  }
  return {
    defs: `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hex('sky-top', theme)}"/><stop offset="0.62" stop-color="${hex('ground', theme)}"/></linearGradient>${defs}`,
    body: `<rect width="${w}" height="${h}" fill="url(#sky)"/>${shapes}${contours}${night}`,
  };
};

// A pane of the site's glass: tinted fill, a bright top-left edge and a heavy soft shadow.
const pane = ({ x, y, w, h, r, theme }) => {
  const hi = tone('glass-hi', theme), rim = tone('glass-rim', theme);
  return {
    defs: `<filter id="cast" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="${theme === 'dark' ? '#000604' : '#0e1c16'}" flood-opacity="${theme === 'dark' ? 0.5 : 0.12}"/><feDropShadow dx="0" dy="26" stdDeviation="22" flood-color="${theme === 'dark' ? '#000604' : '#0e1c16'}" flood-opacity="${theme === 'dark' ? 0.6 : 0.2}"/></filter>` +
      `<linearGradient id="edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi.hex}" stop-opacity="${hi.alpha}"/><stop offset="0.3" stop-color="${hi.hex}" stop-opacity="0"/><stop offset="0.72" stop-color="${rim.hex}" stop-opacity="0"/><stop offset="1" stop-color="${rim.hex}" stop-opacity="${rim.alpha}"/></linearGradient>` +
      `<linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi.hex}" stop-opacity="${hi.alpha * 0.5}"/><stop offset="1" stop-color="${hi.hex}" stop-opacity="0"/></linearGradient>`,
    body: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${paint(tone('glass-fill-strong', theme))} filter="url(#cast)"/>` +
      `<rect x="${x}" y="${y}" width="${w}" height="${Math.min(h, 70)}" rx="${r}" fill="url(#sheen)"/>` +
      `<rect x="${x - 0.5}" y="${y - 0.5}" width="${w + 1}" height="${h + 1}" rx="${r + 0.5}" fill="none" ${paint(tone('glass-edge', theme), 'stroke')}/>` +
      `<rect x="${x + 0.75}" y="${y + 0.75}" width="${w - 1.5}" height="${h - 1.5}" rx="${r - 0.75}" fill="none" stroke="url(#edge)" stroke-width="1.5"/>`,
  };
};

const chipRow = ({ labels, x, y, size, theme }) => {
  const padX = size * 0.75, height = size * 1.9;
  let out = '', pen = x;
  for (const label of labels) {
    const text = outline(label, { size, weight: 500, x: pen + padX, y: y + height / 2 + size * 0.35 });
    const width = text.width + padX * 2;
    out += `<rect x="${n(pen)}" y="${n(y)}" width="${n(width)}" height="${n(height)}" rx="${n(height / 2)}" ${paint(tone('glass-well', theme))} ${paint(tone('edge', theme), 'stroke')}/>` +
      `<path d="${text.d}" fill="${hex('ink-2', theme)}"/>`;
    pen += width + size * 0.5;
  }
  return out;
};

const logo = ({ x, y, size, theme }) =>
  `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${GLYPH_BOX}">${glyph(markColours(theme)).map(s => `<path d="${s.d}" fill="${s.fill}"/>`).join('')}</svg>`;

// Where the map sits in each layout, and where its edges fade. The left fade ends under the glass card.
const MAPS = {
  card: { view: { f: 980, cx: 985, cy: 308 }, fade: { left: [640, 780], right: [1170, 1200], top: [0, 40], bottom: [560, 630] } },
  banner: { view: { f: 520, cx: 960, cy: 176 }, fade: { left: [620, 740], right: [1180, 1200], top: [0, 16], bottom: [300, 340] } },
};

// layout 'card' is a 1200x630 share card; 'banner' is the 1200x340 README strip with rounded corners.
export const scene = ({ layout, theme, title, heading, line, chips = [], url, label }) => {
  const banner = layout === 'banner';
  const w = 1200, h = banner ? 340 : 630;
  const bg = backdrop({ w, h, theme });
  const map = contourMap({ theme, w, h, ...MAPS[layout] });
  const ink = hex('ink', theme), ink2 = hex('ink-2', theme), ink3 = hex('ink-3', theme), accent = hex('accent-text', theme);

  const box = banner ? { x: 44, y: 40, w: 640, h: 260, r: 26 } : { x: 56, y: 96, w: 664, h: 438, r: 30 };
  const glass = pane({ ...box, theme });
  const pad = banner ? 36 : 48;
  const left = box.x + pad;
  let inside = '';

  if (banner) {
    inside += logo({ x: left, y: box.y + 34, size: 44, theme });
    inside += `<path d="${outline(heading, { size: 46, weight: 600, x: left + 60, y: box.y + 72, track: -0.022 }).d}" fill="${ink}"/>`;
    inside += `<path d="${outline(title, { size: 23, weight: 500, x: left, y: box.y + 128 }).d}" fill="${accent}"/>`;
    inside += `<path d="${outline(line, { size: 19, weight: 400, x: left, y: box.y + 162 }).d}" fill="${ink2}"/>`;
    inside += chipRow({ labels: chips, x: left, y: box.y + 188, size: 17, theme });
  } else {
    inside += logo({ x: left, y: box.y + pad - 4, size: 54, theme });
    if (title) inside += `<path d="${outline(title, { size: 23, weight: 500, x: left + 70, y: box.y + pad + 31 }).d}" fill="${ink2}"/>`;
    inside += `<path d="${outline(heading, { size: title ? 78 : 70, weight: 600, x: left - 3, y: box.y + 196, track: -0.022 }).d}" fill="${ink}"/>`;
    inside += `<path d="${outline(line, { size: 30, weight: 500, x: left, y: box.y + 250 }).d}" fill="${accent}"/>`;
    inside += chipRow({ labels: chips, x: left, y: box.y + 290, size: 20, theme });
    inside += `<path d="${outline(url, { size: 19, weight: 'mono', x: left, y: box.y + box.h - pad + 4 }).d}" fill="${ink3}"/>`;
  }

  const moon = theme === 'dark' ? `<circle cx="${banner ? 742 : 800}" cy="${banner ? 58 : 52}" r="110" fill="url(#moon)"/><circle cx="${banner ? 742 : 800}" cy="${banner ? 58 : 52}" r="${banner ? 13 : 15}" fill="#e8f2f7" fill-opacity="0.82"/>` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">
<defs>${bg.defs}${glass.defs}${map.defs}<radialGradient id="moon"><stop offset="0.12" stop-color="#e2f0f8" stop-opacity="0.2"/><stop offset="0.4" stop-color="#e2f0f8" stop-opacity="0.05"/><stop offset="1" stop-color="#e2f0f8" stop-opacity="0"/></radialGradient>${banner ? `<clipPath id="frame"><rect width="${w}" height="${h}" rx="22"/></clipPath>` : ''}</defs>
<g${banner ? ' clip-path="url(#frame)"' : ''}>${bg.body}${moon}${map.body}${glass.body}${inside}</g>
</svg>
`;
};
