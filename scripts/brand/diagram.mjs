// The drawing kit for the README diagrams: a framed canvas with nodes, panels, arrows and chips in the site's colours.
import { hex, tone, glyphRun } from './kit.mjs';

const n = (v) => String(Math.round(v * 10) / 10);
const paint = (c, attr = 'fill') => `${attr}="${c.hex}"${c.alpha < 1 ? ` ${attr}-opacity="${c.alpha}"` : ''}`;
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Simple line icons on a 24 unit grid.
const ICONS = {
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20a7.5 7.5 0 0 1 15 0',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14a6.5 6.5 0 0 1 3.5 6',
  shield: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3ZM9 12l2.2 2.2L15 10',
  window: 'M3.5 6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2ZM3.5 9.5h17',
  bolt: 'M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z',
  database: 'M5 6.5c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3ZM5 6.5v11c0 1.7 3.1 3 7 3s7-1.3 7-3v-11M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3',
  image: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 16l4.5-4.5 4 4 2.5-2.5 5 5M15 8.5v.01',
  mail: 'M3.5 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2ZM4 7.5l8 6 8-6',
  play: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 8.5v7l6-3.5-6-3.5Z',
  refresh: 'M4.5 12a7.5 7.5 0 0 1 13-5.1L20 9.5M20 4.5v5h-5M19.5 12a7.5 7.5 0 0 1-13 5.1L4 14.5M4 19.5v-5h5',
  key: 'M8 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM11 12l9-9M16.5 6.5l3 3M14 9l2 2',
  box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5l8 4.5 8-4.5M12 12v9',
  check: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 12.5l2.8 2.8L16 9.5',
  stop: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM9 9l6 6M15 9l-6 6',
  cloud: 'M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.5a4 4 0 0 1 0 8H7Z',
  branch: 'M7 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM7 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM17 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM7 8v8M17 10c0 4-10 2-10 6',
  flask: 'M9.5 3.5h5M10.5 3.5v6L5 18.5a1.5 1.5 0 0 0 1.3 2.2h11.4a1.5 1.5 0 0 0 1.3-2.2L13.5 9.5v-6M7.5 15h9',
  board: 'M4 5a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 5v14a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19ZM8 8v8M12 8v5M16 8v3',
  lock: 'M6.5 11h11a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-6A1.5 1.5 0 0 1 6.5 11ZM8 11V8a4 4 0 0 1 8 0v3',
  tag: 'M3.5 12.5V5A1.5 1.5 0 0 1 5 3.5h7.5l8 8a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0ZM8 8v.01',
  page: 'M7 3.5h7l4.5 4.5v11a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5ZM14 3.5V8h4.5M9 13h6M9 16.5h4',
  code: 'M8 6 3.5 12 8 18M16 6l4.5 6L16 18M13.5 4.5l-3 15',
  grid: 'M4 4h6.5v6.5H4ZM13.5 4H20v6.5h-6.5ZM4 13.5h6.5V20H4ZM13.5 13.5H20V20h-6.5Z',
  layers: 'M12 3.5 3.5 8l8.5 4.5L20.5 8 12 3.5ZM3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9S9.4 5.5 12 3Z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
};

// Each theme's colours, taken from the site's roles so the diagrams follow tokens.css.
const look = (theme) => {
  const dark = theme === 'dark';
  return {
    ground: dark ? hex('night-950') : hex('stone-50'),
    frame: dark ? hex('night-800') : hex('stone-200'),
    panel: dark ? hex('night-975') : hex('stone-100'),
    panelEdge: dark ? hex('night-850') : hex('stone-200'),
    node: dark ? hex('night-900') : hex('stone-0'),
    nodeEdge: dark ? hex('night-800') : hex('stone-300'),
    shade: dark ? null : tone('rule', theme),
    ink: hex('ink', theme), ink2: hex('ink-2', theme), ink3: dark ? hex('stone-400') : hex('night-600'),
    line: dark ? hex('moss-400') : hex('moss-600'),
    quiet: dark ? hex('night-500') : hex('stone-500'),
    tile: dark ? hex('moss-900') : hex('moss-100'),
    icon: dark ? hex('moss-300') : hex('moss-700'),
    pop: hex('pop', theme),
    popTile: dark ? hex('marigold-900') : hex('marigold-100'),
    popIcon: dark ? hex('marigold-300') : hex('marigold-650'),
  };
};

const SIZE = { title: 13.5, sub: 11.5, label: 11.5, panel: 12.5 };
// IBM Plex capitals are about 0.7 of the size tall, so this centres a line on a y.
const mid = (size) => size * 0.35;

// One picture. Add pieces with the returned functions, then call svg().
export const canvas = ({ w, h, theme, title, frame = true }) => {
  const c = look(theme);
  const shapes = new Map();
  let body = '';

  const measure = (text, size, weight = 400) => {
    const run = glyphRun(text, weight);
    return run.glyphs.reduce((sum, g) => sum + g.advance, 0) * size / run.em;
  };

  // Every letter is drawn once in <defs> and reused, which keeps the files small.
  const text = (str, { x, y, size, weight = 400, fill = c.ink, anchor = 'start' }) => {
    const run = glyphRun(str, weight);
    const k = size / run.em;
    const width = run.glyphs.reduce((sum, g) => sum + g.advance, 0) * k;
    const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
    let pen = 0, uses = '';
    for (const g of run.glyphs) {
      const d = g.d();
      if (d) {
        const id = `${{ 400: 'r', 500: 'm', 600: 'b' }[weight]}${g.id.toString(36)}`;
        shapes.set(id, d);
        uses += `<use href="#${id}"${pen ? ` x="${Math.round(pen)}"` : ''}/>`;
      }
      pen += g.advance;
    }
    body += `<g transform="translate(${n(left)} ${n(y)}) scale(${k.toFixed(4)})" fill="${fill}">${uses}</g>`;
    return width;
  };

  const icon = (name, { x, y, size = 18, stroke = c.icon }) => {
    body += `<path d="${ICONS[name]}" transform="translate(${n(x)} ${n(y)}) scale(${(size / 24).toFixed(3)})" fill="none" stroke="${stroke}" stroke-width="${n(1.5 * 24 / size)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  };

  // The small tinted square an icon sits in.
  const tile = (name, { x, y, size = 30, pop = false }) => {
    body += `<rect x="${n(x)}" y="${n(y)}" width="${size}" height="${size}" rx="${n(size * 0.28)}" fill="${pop ? c.popTile : c.tile}"/>`;
    icon(name, { x: x + size * 0.2, y: y + size * 0.2, size: size * 0.6, stroke: pop ? c.popIcon : c.icon });
  };

  const box = ({ x, y, w: bw, h: bh, r = 10, fill = c.node, edge = c.nodeEdge, dashed = false, lifted = true }) => {
    // A soft line under the box stands in for a shadow, which would blur when scaled.
    if (lifted && c.shade) body += `<rect x="${n(x)}" y="${n(y + 1.5)}" width="${n(bw)}" height="${n(bh)}" rx="${r}" ${paint(c.shade)}/>`;
    body += `<rect x="${n(x)}" y="${n(y)}" width="${n(bw)}" height="${n(bh)}" rx="${r}" fill="${fill}" stroke="${edge}"${dashed ? ' stroke-dasharray="4 3"' : ''}/>`;
  };

  // A node: an icon, a title and optional small lines. `under` puts the lines below the icon, `stack` the title too; `top` pins the content to the top.
  const node = ({ x, y, w: nw, h: nh, icon: name, title: label, sub = [], pop = false, dashed = false, under = false, stack = false, top = false }) => {
    box({ x, y, w: nw, h: nh, edge: pop ? c.pop : c.nodeEdge, dashed, lifted: !dashed });
    const lead = 15;
    const side = under ? 0 : sub.length * lead;
    const block = under ? 30 + 8 + sub.length * lead - 4 : Math.max(30, SIZE.title + 3 + side);
    const y0 = top ? y + 14 : y + (nh - block) / 2;
    const tx = name ? x + 12 + 30 + 10 : x + 14;
    if (name) tile(name, { x: x + 12, y: under ? y0 : y0 + (block - 30) / 2, pop });
    if (under) {
      const drop = stack ? 24 : 0;
      text(label, stack ? { x: x + 13, y: y0 + 54, size: SIZE.title, weight: 600 } : { x: tx, y: y0 + 15 + mid(SIZE.title), size: SIZE.title, weight: 600 });
      sub.forEach((line, i) => text(line, { x: x + 13, y: y0 + 30 + 8 + drop + i * lead + 9, size: SIZE.sub, fill: c.ink2 }));
    } else {
      const textH = SIZE.title * 0.7 + (sub.length ? 7 + sub.length * lead - 6 : 0);
      const ty = y0 + (block - textH) / 2 + SIZE.title * 0.7;
      text(label, { x: tx, y: ty, size: SIZE.title, weight: 600 });
      sub.forEach((line, i) => text(line, { x: tx, y: ty + 7 + 9 + i * lead, size: SIZE.sub, fill: c.ink2 }));
    }
  };

  // A grouping panel with a heading, an optional second line and an optional note on the right.
  const panel = ({ x, y, w: pw, h: ph, label, sub, note }) => {
    body += `<rect x="${n(x)}" y="${n(y)}" width="${n(pw)}" height="${n(ph)}" rx="14" fill="${c.panel}" stroke="${c.panelEdge}"/>`;
    text(label, { x: x + 16, y: y + 25, size: SIZE.panel, weight: 600, fill: c.ink2 });
    if (sub) text(sub, { x: x + 16, y: y + 42, size: SIZE.sub, fill: c.ink3 });
    if (note) text(note, { x: x + pw - 16, y: y + 25, size: SIZE.sub, fill: c.ink3, anchor: 'end' });
  };

  // A line through the points with rounded corners and an arrowhead. `label` sits at its own x and y.
  const arrow = (pts, { dashed = false, quiet = false, head = true, label } = {}) => {
    const colour = quiet ? c.quiet : c.line;
    const last = pts[pts.length - 1], before = pts[pts.length - 2];
    const len = Math.hypot(last[0] - before[0], last[1] - before[1]);
    const ux = (last[0] - before[0]) / len, uy = (last[1] - before[1]) / len;
    // The line stops short, so its square end does not show past the point of the head.
    const end = head ? [last[0] - ux * 5, last[1] - uy * 5] : last;
    const all = [...pts.slice(0, -1), end];
    let d = `M${n(all[0][0])} ${n(all[0][1])}`;
    for (let i = 1; i < all.length - 1; i++) {
      const [px, py] = all[i - 1], [x, y] = all[i], [qx, qy] = all[i + 1];
      const a = Math.hypot(px - x, py - y), b = Math.hypot(qx - x, qy - y), r = Math.min(8, a / 2, b / 2);
      d += `L${n(x + (px - x) / a * r)} ${n(y + (py - y) / a * r)}Q${n(x)} ${n(y)} ${n(x + (qx - x) / b * r)} ${n(y + (qy - y) / b * r)}`;
    }
    d += `L${n(end[0])} ${n(end[1])}`;
    body += `<path d="${d}" fill="none" stroke="${colour}" stroke-width="1.5" stroke-linecap="round"${dashed ? ' stroke-dasharray="1 5"' : ''}/>`;
    if (head) {
      const bx = last[0] - ux * 8, by = last[1] - uy * 8;
      body += `<path d="M${n(last[0])} ${n(last[1])}L${n(bx - uy * 4)} ${n(by + ux * 4)}L${n(bx + uy * 4)} ${n(by - ux * 4)}Z" fill="${colour}"/>`;
    }
    if (label) note(label.text, label);
  };

  // A small label. `on` names the surface behind it, so it can sit on a line and hide it.
  const note = (str, { x, y, anchor = 'middle', on, fill = c.ink2, weight = 500 }) => {
    if (on) {
      const width = measure(str, SIZE.label, weight) + 12;
      const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width + 6 : x - 6;
      body += `<rect x="${n(left)}" y="${n(y - 12)}" width="${n(width)}" height="17" rx="5" fill="${c[on]}"/>`;
    }
    text(str, { x, y, size: SIZE.label, weight, fill, anchor });
  };

  // A row of rounded chips. Returns where the row ends.
  const chips = (labels, { x, y, size = 13, height = 30, gap = 8 }) => {
    let pen = x;
    for (const label of labels) {
      const width = measure(label, size, 500) + 26;
      box({ x: pen, y, w: width, h: height, r: 9 });
      text(label, { x: pen + 13, y: y + height / 2 + mid(size), size, weight: 500 });
      pen += width + gap;
    }
    return pen - gap;
  };

  const svg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t">
<title id="t">${escape(title)}</title>
<defs>${[...shapes].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('')}</defs>
${frame ? `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="16" fill="${c.ground}" stroke="${c.frame}"/>` : ''}${body}
</svg>
`;

  return { c, text, measure, icon, tile, box, node, panel, arrow, note, chips, svg, raw: (s) => { body += s; } };
};
