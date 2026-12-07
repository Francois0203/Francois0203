// Ways to turn a shape into points. Every sampler returns a list of [x, y] pairs.
// Paths and text come back inside a box 1 wide (text also tells its height); the rest use the units they are given.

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

export const line = (x1, y1, x2, y2, n, rand, wobble = 0) => Array.from({ length: n }, (_, i) => {
  const t = (i + 0.5) / n;
  return [x1 + (x2 - x1) * t + (rand() - 0.5) * wobble, y1 + (y2 - y1) * t + (rand() - 0.5) * wobble];
});

export const grid = (x, y, w, h, cols, rows) => {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push([x + (cols > 1 ? (c / (cols - 1)) * w : w / 2), y + (rows > 1 ? (r / (rows - 1)) * h : h / 2)]);
  return out;
};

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

// Points that fill the letters of a word, in the site's own font. Returns the points and how tall the word is for 1 wide.
// pitch, when given, sets the space between dots as a share of the letter height, and n is then ignored.
export const fromText = (text, n, rand, weight = 600, pitch = 0) => {
  const family = fontFamily();
  const px = 72;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const font = `${weight} ${px}px ${family}`;
  ctx.font = font;
  const wide = Math.max(8, Math.ceil(ctx.measureText(text).width));
  const tall = Math.ceil(px * 1.3);
  canvas.width = wide; canvas.height = tall;
  ctx.font = font; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
  ctx.fillText(text, 0, tall / 2);
  const data = ctx.getImageData(0, 0, wide, tall).data;
  let filled = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) filled++;
  // An even lattice, barely jittered, keeps the letters crisp where random picks would blotch.
  const gap = pitch ? Math.max(1, pitch * px) : Math.max(1, Math.sqrt(filled / Math.max(1, n)));
  const points = [];
  for (let y = gap / 2; y < tall; y += gap) {
    for (let x = gap / 2; x < wide; x += gap) {
      const sx = Math.min(wide - 1, Math.round(x + (rand() - 0.5) * gap * 0.16));
      const sy = Math.min(tall - 1, Math.round(y + (rand() - 0.5) * gap * 0.16));
      if (data[(sy * wide + sx) * 4 + 3] > 128) points.push([sx / wide, sy / wide]);
    }
  }
  return { points, height: tall / wide };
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
