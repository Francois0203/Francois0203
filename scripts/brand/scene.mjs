// One picture in the site's look: the backdrop, the particle bonsai and a glass card with outlined text.
// The share cards and the README banners are both this scene at different sizes.
import { readFileSync } from 'node:fs';
import { ROOT, tone, hex, outline } from './kit.mjs';
import { glyph, GLYPH_BOX } from './mark.mjs';

// The site's own tree code, loaded as text because the frontend's .js files are not marked as modules.
const { growTree, boxOf, STRIDE, GROUP, TILT } = await import('data:text/javascript,' + encodeURIComponent(readFileSync(`${ROOT}frontend/src/particles/grow.js`, 'utf8')));
const CONTOURS = /<path d="([^"]+)"/.exec(readFileSync(`${ROOT}frontend/src/assets/backdrop/contours.svg`, 'utf8'))[1];
// The same order as PALETTE in frontend/src/particles/scenes/tree.js.
const TREE_SLOTS = [
  'tree-bark-1', 'tree-bark-2', 'tree-bark-3', 'tree-bark-4', 'tree-bone',
  'tree-leaf-1', 'tree-leaf-2', 'tree-leaf-3', 'tree-leaf-4', 'tree-leaf-5', 'tree-leaf-6',
  'tree-tip', 'tree-petal', 'tree-gold', 'tree-moss', 'tree-grass',
  'tree-pot-1', 'tree-pot-2', 'tree-pot-3', 'tree-pot-4', 'tree-soil',
];
// Far to near, the tree is drawn in this many layers, so near leaves sit over the wood behind them.
const BANDS = 8;

const n = (v) => String(Math.round(v * 10) / 10);
const paint = (c, attr = 'fill') => `${attr}="${c.hex}"${c.alpha < 1 ? ` ${attr}-opacity="${c.alpha}"` : ''}`;

export const markColours = (theme) => theme === 'dark'
  ? { wood: hex('stone-100'), leaf: hex('moss-400') }
  : { wood: hex('night-900'), leaf: hex('moss-600') };

// The home page's bonsai, seen from the front the way treePainter.js shows it at rest.
// Each dot is a zero-length line with round ends, so thousands of them stay a small file.
// x is the middle of the tree, base its lowest point, gap the pixels between neighbouring dots.
const tree = async ({ theme, x, base, scale, gap, motes: moteCount, hide }) => {
  const dark = theme === 'dark';
  const box = boxOf('tree');
  const grown = await growTree({ kind: 'tree', pitch: gap / scale });
  const spacing = grown.pitch * scale;
  const dot = Math.max(1.2, spacing * (dark ? 0.7 : 0.8));
  const ox = x - ((box.x0 + box.x1) / 2) * scale, oy = base + box.y0 * scale;
  const pivot = { x: ox + box.px * scale, y: oy - box.py * scale };
  const sin = Math.sin(TILT), cos = Math.cos(TILT), eye = scale * 5.5;
  // Some points belong to the day only, some to the night only.
  const shown = (g) => (g === GROUP.day ? !dark : g === GROUP.night || g >= GROUP.halo ? dark : true);

  const dots = [];
  for (let i = 0; i < grown.n; i++) {
    const at = i * STRIDE, group = grown.points[at + 6];
    if (!shown(group)) continue;
    const qx = ox + grown.points[at] * scale - pivot.x, qy = oy - grown.points[at + 1] * scale - pivot.y, qz = grown.points[at + 2] * scale;
    const depth = qz * cos - qy * sin;
    const near = eye / (eye - depth);
    const back = Math.max(0, Math.min(1, -depth / (scale * 0.5)));
    const raw = grown.points[at + 3];
    // The night lights breathe on the site. A still picture holds them just under full.
    const alpha = grown.points[at + 5] * (group >= GROUP.glow && dark ? 0.86 : 1) * (1 - 0.3 * back);
    dots.push({ x: pivot.x + qx * near, y: pivot.y + (qy * cos + qz * sin) * near, depth, near, alpha, solid: raw >= 0 && alpha >= 0.3, size: Math.abs(raw) * dot * near * (1 - 0.16 * back), slot: grown.points[at + 4] });
  }

  // What each solid dot hides, gaps included, so far leaves do not show between near ones.
  const cover = spacing * 1.08;
  const x0 = Math.floor(Math.min(...dots.map(d => d.x)) - cover * 2), y0 = Math.floor(Math.min(...dots.map(d => d.y)) - cover * 2);
  const cols = Math.ceil(Math.max(...dots.map(d => d.x)) + cover * 2) - x0, rows = Math.ceil(Math.max(...dots.map(d => d.y)) + cover * 2) - y0;
  const nearest = new Float32Array(cols * rows).fill(-Infinity);
  for (const d of dots) {
    if (!d.solid) continue;
    const r = (cover * d.near) / 2;
    for (let cy = Math.floor(d.y - r); cy <= Math.ceil(d.y + r); cy++) {
      for (let cx = Math.floor(d.x - r); cx <= Math.ceil(d.x + r); cx++) {
        if (Math.hypot(cx + 0.5 - d.x, cy + 0.5 - d.y) > r + 0.5) continue;
        const cell = (cy - y0) * cols + (cx - x0);
        if (d.depth > nearest[cell]) nearest[cell] = d.depth;
      }
    }
  }
  const seen = dots.filter(d => d.depth >= nearest[(Math.floor(d.y) - y0) * cols + (Math.floor(d.x) - x0)] - cover * 3)
    // Leaves showing through the glass read as smudges, so none are drawn behind it.
    .filter(d => !(d.x < hide.x + hide.w + 4 && d.y > hide.y - 4 && d.y < hide.y + hide.h + 4))
    .sort((a, b) => a.depth - b.depth);

  const groups = new Map();
  seen.forEach((d, i) => {
    const size = Math.max(1, Math.round(d.size * 2) / 2);
    const alpha = d.alpha < 0.45 ? 0.35 : d.alpha < 0.75 ? 0.6 : 0.95;
    const key = `${Math.floor((i / seen.length) * BANDS)}|${d.slot}|${size}|${alpha}`;
    groups.set(key, (groups.get(key) ?? '') + `M${n(d.x)},${n(d.y)}h.01`);
  });
  let out = '';
  for (const [key, d] of groups) {
    const [, slot, size, alpha] = key.split('|');
    out += `<path d="${d}" stroke="${hex(TREE_SLOTS[slot], theme)}" stroke-width="${size}" stroke-opacity="${alpha}"/>`;
  }
  // A few drifting lights around the crown: pollen by day, fireflies at night.
  const mote = hex('tree-mote', theme);
  const cx = ox + box.cx * scale, cy = oy - box.cy * scale, r = box.cr * scale * 0.8;
  let motes = '';
  for (let i = 0; i < moteCount; i++) {
    const a = i * 2.399963, far = r * (0.55 + 0.6 * ((i * 7) % 16) / 16);
    const mx = cx + Math.cos(a) * far * 1.1, my = cy + Math.sin(a) * far * 0.8, size = 1.6 + (i % 3) * 0.7;
    if (dark) motes += `<circle cx="${n(mx)}" cy="${n(my)}" r="${size * 4}" fill="url(#glow)"/>`;
    motes += `<circle cx="${n(mx)}" cy="${n(my)}" r="${size}" fill="${mote}" fill-opacity="${dark ? 0.95 : 0.7}"/>`;
  }
  return `<g fill="none" stroke-linecap="round">${out}</g>${motes}`;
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

// layout 'card' is a 1200x630 share card; 'banner' is the 1200x340 README strip with rounded corners.
export const scene = async ({ layout, theme, title, heading, line, chips = [], url, label }) => {
  const banner = layout === 'banner';
  const w = 1200, h = banner ? 340 : 630;
  const bg = backdrop({ w, h, theme });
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

  const grown = banner
    ? await tree({ theme, x: 944, base: h - 16, scale: 222, gap: 2.5, motes: 9, hide: box })
    : await tree({ theme, x: 966, base: h - 100, scale: 268, gap: 2, motes: 14, hide: box });
  const moon = theme === 'dark' ? `<circle cx="${banner ? 742 : 800}" cy="${banner ? 58 : 52}" r="110" fill="url(#moon)"/><circle cx="${banner ? 742 : 800}" cy="${banner ? 58 : 52}" r="${banner ? 13 : 15}" fill="#e8f2f7" fill-opacity="0.82"/>` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">
<defs>${bg.defs}${glass.defs}<radialGradient id="glow"><stop offset="0" stop-color="${hex('tree-mote', theme)}" stop-opacity="0.34"/><stop offset="1" stop-color="${hex('tree-mote', theme)}" stop-opacity="0"/></radialGradient><radialGradient id="moon"><stop offset="0.12" stop-color="#e2f0f8" stop-opacity="0.2"/><stop offset="0.4" stop-color="#e2f0f8" stop-opacity="0.05"/><stop offset="1" stop-color="#e2f0f8" stop-opacity="0"/></radialGradient>${banner ? `<clipPath id="frame"><rect width="${w}" height="${h}" rx="22"/></clipPath>` : ''}</defs>
<g${banner ? ' clip-path="url(#frame)"' : ''}>${bg.body}${moon}${grown}${glass.body}${inside}</g>
</svg>
`;
};
