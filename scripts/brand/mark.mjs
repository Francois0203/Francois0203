// The logo's geometry, "Strata": three offset bars stacked on a trunk and a base, so layers add up to a tree.
const f = (n) => String(Math.round(n * 100) / 100);

// A bar with fully round ends. `r` can be smaller, for the square-cut trunk and the pixel favicon.
const bar = ({ x, y, w, h, r = h / 2 }) => {
  if (!r) return `M${f(x)},${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
  const arc = (ex, ey) => `A${f(r)},${f(r)} 0 0 1 ${f(ex)},${f(ey)}`;
  // A fully round end needs no straight side between its two corners.
  const side = (to) => (h > r * 2 ? `V${f(to)}` : '');
  return `M${f(x + r)},${f(y)}H${f(x + w - r)}${arc(x + w, y + r)}${side(y + h - r)}${arc(x + w - r, y + h)}H${f(x + r)}${arc(x, y + h - r)}${side(y + r)}${arc(x + r, y)}Z`;
};

// Top to bottom. The offsets are what make the stack read as a canopy and not a list.
const LAYERS = [
  { x: 21, y: 6, w: 25, h: 9.5 },
  { x: 5, y: 18.5, w: 44, h: 9.5 },
  { x: 23, y: 31, w: 36, h: 9.5 },
];
// The trunk runs a little into the bar above and the base below, so no hairline shows between them.
const TRUNK = { x: 29, y: 39, w: 6, h: 13, r: 0 };
const BASE = { x: 17, y: 50.5, w: 30, h: 8.5 };

export const GLYPH_BOX = '0 0 64 64';
export const glyph = ({ wood, leaf }) => [
  { d: bar(TRUNK) + bar(BASE), fill: wood, part: 'wood' },
  { d: LAYERS.map(bar).join(''), fill: leaf, part: 'leaf' },
];

// The favicon: the same mark redrawn on a 16 pixel grid, every edge on a whole pixel, so it stays sharp in a tab.
export const PIXEL_BOX = '0 0 16 16';
export const pixel = ({ wood, leaf }) => [
  { d: bar({ x: 7, y: 10, w: 2, h: 2, r: 0 }) + bar({ x: 5, y: 12, w: 6, h: 2 }), fill: wood, part: 'wood' },
  { d: [{ x: 6, y: 2, w: 5, h: 2 }, { x: 2, y: 5, w: 10, h: 2 }, { x: 6, y: 8, w: 8, h: 2 }].map(bar).join(''), fill: leaf, part: 'leaf' },
];

export const svg = (shapes, box, { size } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"${size ? ` width="${size}" height="${size}"` : ''}>${shapes.map(s => `<path d="${s.d}" fill="${s.fill}"/>`).join('')}</svg>`;
