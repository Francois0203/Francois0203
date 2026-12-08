// Ways to turn a shape into points. Every sampler returns a list of [x, y] pairs.
// Paths come back inside a box 1 wide; the rest use the units they are given.

export const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const smooth = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };

export const ring = (cx, cy, r, n, rand, thick = 0.08) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 + rand() * 0.05;
  const d = r * (1 + (rand() - 0.5) * thick);
  return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
});

export const disc = (cx, cy, r, n, rand) => Array.from({ length: n }, () => {
  const a = rand() * Math.PI * 2;
  const d = r * Math.sqrt(rand());
  return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
});

// A loose cloud of points around a middle, for a shape that has not formed yet.
export const scatter = (cx, cy, rx, ry, n, rand) => Array.from({ length: n }, () => {
  const a = rand() * Math.PI * 2;
  const d = Math.sqrt(rand());
  return [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d];
});

// Dot sizes, as shares of the one base dot the field draws. Nothing on the site strays far from these.
export const SIZE = { fine: 0.82, base: 1, bold: 1.2 };

const paths = new Map();
const pathOf = (d) => {
  if (!paths.has(d)) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    paths.set(d, { path, length: path.getTotalLength() });
  }
  return paths.get(d);
};

export const pathLength = (d) => pathOf(d).length;

// Points spread evenly along an SVG path. box is the path's own [width, height], so the result fits 1 wide.
// warp moves each point's place along the path (0 to 1), for bunching the points into dashes.
export const fromPath = (d, n, box = [1, 1], warp = null) => {
  const { path, length } = pathOf(d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    const p = path.getPointAtLength((warp ? warp(t) : t) * length);
    return [p.x / box[0], p.y / box[0]];
  });
};

const fontFamily = () => getComputedStyle(document.documentElement).getPropertyValue('--font-text') || 'sans-serif';

// How wide a word is, in the site's own font, for letters 1 tall.
export const textWidth = (text, weight = 600) => {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${weight} 72px ${fontFamily()}`;
  return Math.max(8, Math.ceil(ctx.measureText(text).width)) / 72;
};

// How far apart the dots of a written word sit, in CSS pixels, for letters `size` tall. It is a whole number of
// screen pixels, and never under four, so every dot is drawn the same and there is always a clear gap between dots.
export const gridPitch = (size, dpr = 1) => {
  const want = Math.min(4.2, Math.max(2.6, size / 20));
  return Math.max(4, Math.round(want * dpr)) / dpr;
};

// How wide a written word's dot is, in CSS pixels: a little over half the space between dots, so the gaps stay clear.
export const gridDot = (pitch, dpr = 1) => Math.max(2, pitch * dpr * 0.58) / dpr;

// How tall a capital letter is, for letters 1 tall.
export const capHeight = (weight = 600) => {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${weight} 100px ${fontFamily()}`;
  return ctx.measureText('H').actualBoundingBoxAscent / 100;
};

// A word drawn at its real size and filled with dots on an even grid, `pitch` pixels apart. The points are in pixels
// from the word's left edge and the line its letters stand on. That line falls between two rows of dots, so the feet
// of the letters end on a full row.
export const gridText = (text, size, weight, pitch) => {
  const font = `${weight} ${size}px ${fontFamily()}`;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.font = font;
  const up = Math.ceil((size * 1.1) / pitch), down = Math.ceil((size * 0.32) / pitch);
  const across = Math.ceil(ctx.measureText(text).width / pitch) + 2;
  canvas.width = Math.ceil(across * pitch); canvas.height = Math.ceil((up + down) * pitch);
  ctx.font = font; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#000';
  ctx.fillText(text, pitch, up * pitch);
  const wide = canvas.width;
  const data = ctx.getImageData(0, 0, wide, canvas.height).data;
  const points = [];
  for (let r = 0; r < up + down; r++) {
    const y0 = Math.round(r * pitch), y1 = Math.round((r + 1) * pitch);
    for (let c = 0; c < across; c++) {
      const x0 = Math.round(c * pitch), x1 = Math.round((c + 1) * pitch);
      let ink = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) ink += data[(y * wide + x) * 4 + 3];
      // A dot stands where the letter covers at least half of its square. The smoothed edge pixels count in part.
      if (ink >= (x1 - x0) * (y1 - y0) * 127) points.push([(c - 0.5) * pitch, (r - up + 0.5) * pitch]);
    }
  }
  return points;
};

// Moves a set of points so its middle sits at (cx, cy), landing every dot squarely on the screen's pixels.
// dot is the dot's width in CSS pixels.
export const centred = (points, cx, cy, dot, dpr = 1) => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of points) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  // An odd-width dot is sharpest centred on a pixel, an even one centred between two.
  const half = Math.round(Math.max(dot * dpr, 2)) % 2 ? 0.5 : 0;
  const snap = (v, first) => (Math.round((v + first) * dpr - half) + half) / dpr - first;
  const dx = snap(cx - (x0 + x1) / 2, points[0]?.[0] ?? 0), dy = snap(cy - (y0 + y1) / 2, points[0]?.[1] ?? 0);
  return points.map(([x, y]) => [x + dx, y + dy]);
};

// Scenes describe each particle as { at: [[x, y] per state], size, colour, alpha, group, sway }.
// This packs that list into the flat arrays the field works on.
export const pack = (list, states) => {
  const n = list.length;
  const out = { n, states: Array.from({ length: states }, () => new Float32Array(n * 2)), look: new Float32Array(n * 4), sway: new Float32Array(n) };
  list.forEach((p, i) => {
    for (let s = 0; s < states; s++) {
      const at = p.at[Math.min(s, p.at.length - 1)];
      out.states[s][i * 2] = at[0]; out.states[s][i * 2 + 1] = at[1];
    }
    out.look[i * 4] = p.size ?? 1; out.look[i * 4 + 1] = p.colour ?? 0; out.look[i * 4 + 2] = p.alpha ?? 0.9; out.look[i * 4 + 3] = p.group ?? 0;
    out.sway[i] = p.sway ?? 0.3;
  });
  return out;
};
