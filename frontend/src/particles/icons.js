// The site's icons, drawn as rows of small dots. Every icon sits on one 24 by 24 grid, inside 3 to 21, as plain lines.
// Each icon is [body, detail]: the body is the outline, the detail is the quieter mark inside it.
import { fromPath, pathLength } from './shapes';

const circle = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`;
const box = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;

const HEX = 'M12 3 L19.8 7.5 V16.5 L12 21 L4.2 16.5 V7.5 Z';
const SHIELD = 'M12 3 L19.5 6 V11.5 C19.5 16.5 16.3 19.8 12 21 C7.7 19.8 4.5 16.5 4.5 11.5 V6 Z';

export const ICONS = {
  building: ['M5 21 V5 Q5 3 7 3 H13 Q15 3 15 5 V21 M15 10 H17 Q19 10 19 12 V21 M3 21 H21', 'M8.5 7.5 H11.5 M8.5 11.5 H11.5 M8.5 15.5 H11.5'],
  folder: ['M3 7 Q3 5 5 5 H9 L11.5 7.5 H19 Q21 7.5 21 9.5 V17.5 Q21 19.5 19 19.5 H5 Q3 19.5 3 17.5 Z', 'M7 15.5 H13'],
  cloud: ['M7 19 Q3 19 3 15 Q3 11.5 6.5 11 Q7 6 12 6 Q16.5 6 17.5 10.5 Q21 11 21 15 Q21 19 17 19 Z', ''],
  shield: [SHIELD, 'M8.6 12 L11.2 14.6 L15.6 9.6'],
  hub: [`${circle(12, 12, 3.2)} ${circle(5, 5, 2)} ${circle(19, 5, 2)} ${circle(5, 19, 2)} ${circle(19, 19, 2)}`, 'M9.6 9.6 L6.6 6.6 M14.4 9.6 L17.4 6.6 M9.6 14.4 L6.6 17.4 M14.4 14.4 L17.4 17.4'],
  server: [`${box(3, 4, 18, 7, 2)} ${box(3, 13, 18, 7, 2)}`, 'M6.5 7.5 H8.5 M12.5 7.5 H17.5 M6.5 16.5 H8.5 M12.5 16.5 H17.5'],
  pod: [HEX, 'M4.2 7.5 L12 12 L19.8 7.5 M12 12 V21'],
  node: [HEX, ''],
  gateway: [circle(12, 12, 9), 'M7.5 9.8 H16.5 M14 7.3 L16.5 9.8 L14 12.3 M16.5 14.2 H7.5 M10 11.7 L7.5 14.2 L10 16.7'],
  database: ['M4.5 6.5 C4.5 2.8 19.5 2.8 19.5 6.5 C19.5 10.2 4.5 10.2 4.5 6.5 V17.5 C4.5 21.2 19.5 21.2 19.5 17.5 V6.5', 'M4.5 12 C4.5 15.7 19.5 15.7 19.5 12'],
  bolt: ['M13.5 3 L5.5 13.5 H11.5 L10.5 21 L18.5 10.5 H12.5 Z', ''],
  bucket: ['M4 6.5 C4 3.8 20 3.8 20 6.5 C20 9.2 4 9.2 4 6.5 L6.2 19 C6.6 21.6 17.4 21.6 17.8 19 L20 6.5', 'M5 12.2 C6.4 14.6 17.6 14.6 19 12.2'],
  lock: [`${box(4, 11, 16, 10, 2)} M8 11 V8 C8 1.7 16 1.7 16 8 V11`, 'M12 14.5 V17.5'],
  globe: [circle(12, 12, 9), 'M3 12 H21 M12 3 C7.4 7 7.4 17 12 21 C16.6 17 16.6 7 12 3'],
  briefcase: [`${box(3, 8, 18, 12, 2)} M9 8 V6 Q9 4 11 4 H13 Q15 4 15 6 V8`, 'M3 13.5 H21'],
  cap: ['M12 5 L21 9.5 L12 14 L3 9.5 Z M7 11.8 V16 C7 19 17 19 17 16 V11.8', 'M21 9.5 V15'],
  dish: ['M5.5 5 L19 18.5 C13.5 22 2 10.5 5.5 5 Z M8.2 15.6 L5.5 21 M3.5 21 H10.5', `M12.2 11.8 L17 7 ${circle(17.9, 6.1, 1.2)}`],
  chip: [`${box(6, 6, 12, 12, 2)} M9 6 V3 M12 6 V3 M15 6 V3 M9 21 V18 M12 21 V18 M15 21 V18 M3 9 H6 M3 12 H6 M3 15 H6 M18 9 H21 M18 12 H21 M18 15 H21`, 'M10 10 H14 V14 H10 Z'],
  star: ['M12 3 Q12.8 11.2 21 12 Q12.8 12.8 12 21 Q11.2 12.8 3 12 Q11.2 11.2 12 3 Z', ''],
  commit: [`${circle(7.5, 5.6, 2.6)} ${circle(7.5, 18.4, 2.6)} M7.5 8.2 V15.8 M16.5 11.2 C16.5 15 7.5 12.5 7.5 15.8`, circle(16.5, 8.6, 2.6)],
  flask: ['M9 3 H15 M10.2 3 V9.5 L4.8 18.4 Q3.6 21 6.4 21 H17.6 Q20.4 21 19.2 18.4 L13.8 9.5 V3', `M7.3 14.5 H16.7 ${circle(11, 17.6, 1)}`],
  rocket: ['M12 3 C15.8 6 16.4 11 15.2 16 H8.8 C7.6 11 8.2 6 12 3 Z M8.6 11.5 L5 16.5 L8.9 16 M15.4 11.5 L19 16.5 L15.1 16', `${circle(12, 9.2, 1.7)} M10.4 18 L12 21 L13.6 18`],
  envelope: [box(3, 5, 18, 14, 2), 'M3.6 6.6 L12 13 L20.4 6.6'],
  done: [circle(12, 12, 9), 'M7.8 12.3 L10.8 15.3 L16.3 9'],
  tick: ['M5 12.5 L10 17.5 L19 6.5', ''],
  plus: ['M12 5 V19 M5 12 H19', ''],
};

// The space between neighbouring dots on a line, in CSS pixels. Weak machines get fewer, wider apart.
export const GAP = 2.4;
export const gapFor = (low) => (low ? GAP * 1.6 : GAP);

// How many dots a path needs to keep that spacing when the icon is `size` pixels wide.
export const dotsFor = (d, size, gap = GAP) => Math.max(3, Math.round((pathLength(d) * size) / 24 / gap));

// One path of the grid as points, centred on (cx, cy) and `size` pixels wide. turn leans it, in radians.
export const stroke = (d, cx, cy, size, { gap = GAP, n = 0, turn = 0, warp = null } = {}) => {
  if (!d) return [];
  const cos = Math.cos(turn), sin = Math.sin(turn);
  return fromPath(d, n || dotsFor(d, size, gap), [24, 24], warp).map(([x, y]) => {
    const dx = (x - 0.5) * size, dy = (y - 0.5) * size;
    return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
  });
};

// A whole icon: { body, detail } lists of points.
export const glyph = (name, cx, cy, size, options) => {
  const [body, detail] = ICONS[name] ?? ICONS.node;
  return { body: stroke(body, cx, cy, size, options), detail: stroke(detail, cx, cy, size, options) };
};
