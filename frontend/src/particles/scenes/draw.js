// Small helpers shared by the scenes that draw diagrams.
import { fromPath } from '../shapes';
import { GAP } from '../icons';

// A rounded box outline, in pixels, with its dots the usual space apart. warp can bunch them into dashes.
export const frame = (x, y, w, h, r, gap = GAP, warp = null) => {
  const d = `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
  const around = (w + h) * 2 - r * 1.72;
  return fromPath(d, Math.max(8, Math.round(around / gap)), [1, 1], warp);
};

// A straight row of dots from one point to another, the usual space apart.
export const row = (x1, y1, x2, y2, gap = GAP) => {
  const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / gap);
  return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]; });
};

// Bunches evenly spread points into `count` dashes: each keeps to the middle part of its own stretch.
export const dashed = (count, share = 0.5) => (t) => {
  const cell = Math.min(count - 1, Math.floor(t * count));
  const mid = (cell + 0.5) / count;
  return mid + (t - mid) * share;
};
