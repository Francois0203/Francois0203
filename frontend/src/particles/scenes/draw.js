// Small helpers for scenes that draw icons. Icon paths are written in a 24 by 24 box, like most icon sets.
import { fromPath } from '../shapes';

// Points along an icon path, centred on (cx, cy) and `size` pixels wide.
export const icon = (d, n, cx, cy, size) => fromPath(d, n, [24, 24]).map(([x, y]) => [cx + (x - 0.5) * size, cy + (y - 0.5) * size]);

const within = (poly, x, y) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

// Points spread inside a polygon given in the same 24 by 24 box.
export const fill = (poly, n, cx, cy, size, rand) => {
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const out = [];
  for (let tries = 0; out.length < n && tries < n * 30; tries++) {
    const x = x0 + rand() * (x1 - x0), y = y0 + rand() * (y1 - y0);
    if (within(poly, x, y)) out.push([cx + (x / 24 - 0.5) * size, cy + (y / 24 - 0.5) * size]);
  }
  return out;
};

// A rounded box outline, in pixels.
export const frame = (x, y, w, h, r, n) => {
  const d = `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
  return fromPath(d, n, [1, 1]);
};
