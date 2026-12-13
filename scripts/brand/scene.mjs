// One picture in the site's look: the backdrop, the home page's circuit tree and a glass card with outlined text.
// The share cards and the README banners are both this scene at different sizes.
import { readFileSync } from 'node:fs';
import { ROOT, tone, hex, outline } from './kit.mjs';
import { glyph, GLYPH_BOX } from './mark.mjs';

// The site's own tree, loaded as text because the frontend's .js files are not marked as modules.
const { growCircuitTree, KIND, STRIDE } = await import('data:text/javascript,' + encodeURIComponent(readFileSync(`${ROOT}frontend/src/particles/circuitTree.js`, 'utf8')));
const CONTOURS = /<path d="([^"]+)"/.exec(readFileSync(`${ROOT}frontend/src/assets/backdrop/contours.svg`, 'utf8'))[1];

const n = (v) => String(Math.round(v * 10) / 10);
const paint = (c, attr = 'fill') => `${attr}="${c.hex}"${c.alpha < 1 ? ` ${attr}-opacity="${c.alpha}"` : ''}`;
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

export const markColours = (theme) => theme === 'dark'
  ? { wood: hex('stone-100'), leaf: hex('moss-400') }
  : { wood: hex('night-900'), leaf: hex('moss-600') };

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

// The length of a line of points, and the stretch of it between two distances along it.
const lengthOf = (pts) => pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const stretch = (pts, from, to) => {
  const out = [];
  let at = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay), end = at + len;
    if (end > from && at < to && len > 0) {
      const u0 = Math.max(0, (from - at) / len), u1 = Math.min(1, (to - at) / len);
      if (!out.length) out.push([ax + (bx - ax) * u0, ay + (by - ay) * u0]);
      out.push([ax + (bx - ax) * u1, ay + (by - ay) * u1]);
    }
    at = end;
  }
  return out;
};

// The hero's circuit tree as vector art, fully grown and held still. `place` says where it stands: x and y are
// the foot of the trunk and scale is the tree's height in pixels. Nothing is drawn left of `from`, under the glass card.
const circuitTree = ({ theme, w, h, place }) => {
  const dark = theme === 'dark';
  const { x: bx, y: by, scale, narrow, from } = place;
  const tree = growCircuitTree(narrow, narrow ? 8500 : 20000);
  // Dots shrink more slowly than the tree, by the same rule as the hero.
  const size = Math.pow(scale / 620, 0.62) * (narrow ? 1.12 : 1);
  const at = ([x, y]) => [bx + x * scale, by - y * scale];
  const C = Object.fromEntries(['trunk', 'branch', 'tip', 'leaf-deep', 'leaf', 'leaf-light', 'light', 'ground', 'root', 'lichen'].map(name => [name, hex(`tree-${name}`, theme)]));
  // The hero's own strengths: solid ink by day, softer light by night.
  const wood = dark ? 0.8 : 1, leafy = dark ? 0.82 : 0.96, rooty = dark ? 0.42 : 0.62, earth = dark ? 0.4 : 0.55;
  const top = by - scale * 0.95;

  // Each trace starts under the ground in the generator; here it starts at the ground.
  const lines = tree.traces.map(p => p.map(at));
  const traces = lines.map(p => draw(p)).join('');
  const width = Math.max(0.9, tree.lineSize * size * 0.72);

  // A few lights caught partway up their traces, where the hero's pulses run.
  let pulses = '';
  lines.forEach((p, j) => {
    if (j % 3 !== 1) return;
    const len = lengthOf(p), start = len * (0.12 + ((j * 0.37) % 0.7)), run = stretch(p, start, start + scale * 0.05);
    if (run.length > 1) pulses += draw(run);
  });

  // A ring at the end of every trace, and a dot where a bundle forks.
  const ring = tree.padSize * scale;
  const pads = tree.pads.map(p => at(p)).map(([x, y]) => `M${n(x - ring)} ${n(y)}a${n(ring)} ${n(ring)} 0 1 0 ${n(ring * 2)} 0a${n(ring)} ${n(ring)} 0 1 0 ${n(-ring * 2)} 0`).join('');
  const dot = ([x, y]) => `M${n(x)} ${n(y)}h0`;
  const vias = tree.joints.map(p => dot(at(p))).join('');

  // Every leaf, lichen fleck, blossom and firefly is one particle of the hero, drawn as a round dot.
  const groups = new Map();
  const add = (colour, across, alpha, p) => {
    const key = `${colour}|${n(across)}|${alpha}`;
    groups.set(key, (groups.get(key) ?? '') + dot(p));
  };
  const greens = [C['leaf-deep'], mix(C['leaf-deep'], C.leaf, 0.9), mix(C.leaf, C['leaf-light'], 0.44), C['leaf-light']];
  let glints = '';
  for (let i = 0; i < tree.count; i++) {
    const o = i * STRIDE, kind = tree.buf[o + 9], p = at([tree.buf[o], tree.buf[o + 1]]), across = Math.max(1.3, tree.buf[o + 8] * size);
    if (p[0] < from || p[0] > w + 8 || p[1] < -8) continue;
    if (kind === KIND.leaf) add(greens[Math.min(3, Math.floor(tree.buf[o + 13] * 3.99))], across, leafy, p);
    else if (Math.abs(kind - KIND.lichen) < 0.01) add(C.lichen, across, leafy, p);
    else if (kind === KIND.blossom) { add(C.light, across, 1, p); if (dark) glints += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(across * 1.6)}" fill="url(#tree-halo)"/>`; }
    else if (kind === KIND.fly && i % 2 === 0 && p[1] < by) { add(C.light, across * 0.8, dark ? 0.9 : 0.6, p); if (dark) glints += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(across * 2.6)}" fill="url(#tree-halo)"/>`; }
  }
  const dots = [...groups].map(([key, d]) => {
    const [colour, across, alpha] = key.split('|');
    return `<path d="${d}" stroke="${colour}" stroke-width="${across}"${alpha < 1 ? ` stroke-opacity="${alpha}"` : ''}/>`;
  }).join('');

  // The roots mirror the trunk under the ground, as faint dotted lines.
  const roots = tree.roots.map(p => draw(p.map(([x, y]) => at([x, -y])))).join('');
  const ground = `M${n(Math.max(from, bx - scale * 0.75))} ${n(by)}H${n(Math.min(w, bx + scale * 0.75))}`;
  const gap = n(Math.max(2.2, width * 2.4));

  const defs = `<linearGradient id="tree-wood" gradientUnits="userSpaceOnUse" x1="0" y1="${n(by)}" x2="0" y2="${n(top)}"><stop offset="0" stop-color="${C.trunk}"/><stop offset="0.45" stop-color="${C.branch}"/><stop offset="1" stop-color="${C.tip}"/></linearGradient>` +
    `<radialGradient id="tree-halo"><stop offset="0" stop-color="${C.light}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.light}" stop-opacity="0"/></radialGradient>` +
    // The roots sink out of sight instead of ending on a hard line.
    `<linearGradient id="tree-sink" gradientUnits="userSpaceOnUse" x1="0" y1="${n(by)}" x2="0" y2="${n(Math.min(h, by + scale * 0.2))}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="tree-roots" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#tree-sink)"/></mask>` +
    // At night the traces glow softly, as the hero's do.
    (dark ? `<filter id="tree-glow" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="${n(Math.max(1.2, scale / 240))}"/><feComponentTransfer><feFuncA type="linear" slope="0.6"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>` : '');

  return {
    defs,
    body: `<g fill="none" stroke-linecap="round" stroke-linejoin="round">` +
      `<g mask="url(#tree-roots)" stroke-dasharray="0 ${gap}"><path d="${roots}" stroke="${C.root}" stroke-opacity="${rooty}" stroke-width="${n(width * 1.15)}"/><path d="${ground}" stroke="${C.ground}" stroke-opacity="${earth}" stroke-width="${n(width * 1.15)}" stroke-dasharray="0 ${n(gap * 2)}"/></g>` +
      `<g${dark ? ' filter="url(#tree-glow)"' : ''}><path d="${traces}" stroke="url(#tree-wood)" stroke-opacity="${wood}" stroke-width="${n(width)}" stroke-linejoin="miter"/>` +
      `<path d="${pads}" stroke="${C.tip}" stroke-opacity="${wood}" stroke-width="${n(width)}"/>` +
      `<path d="${vias}" stroke="${dark ? C.tip : C.branch}" stroke-width="${n(3.4 * size)}"/>` +
      `<path d="${pulses}" stroke="${C.light}" stroke-width="${n(width * 1.35)}"/></g>` +
      `${dots}</g>${glints}`,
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

// Where the tree stands in each layout. It is drawn at the size the hero would use there: the phone layout when small.
const TREES = {
  card: { x: 948, y: 520, scale: 412, narrow: false, from: 640 },
  banner: { x: 944, y: 298, scale: 286, narrow: true, from: 640 },
};

// layout 'card' is a 1200x630 share card; 'banner' is the 1200x340 README strip with rounded corners.
export const scene = ({ layout, theme, title, heading, line, chips = [], url, label }) => {
  const banner = layout === 'banner';
  const w = 1200, h = banner ? 340 : 630;
  const bg = backdrop({ w, h, theme });
  const art = circuitTree({ theme, w, h, place: TREES[layout] });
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
<defs>${bg.defs}${glass.defs}${art.defs}<radialGradient id="moon"><stop offset="0.12" stop-color="#e2f0f8" stop-opacity="0.2"/><stop offset="0.4" stop-color="#e2f0f8" stop-opacity="0.05"/><stop offset="1" stop-color="#e2f0f8" stop-opacity="0"/></radialGradient>${banner ? `<clipPath id="frame"><rect width="${w}" height="${h}" rx="22"/></clipPath>` : ''}</defs>
<g${banner ? ' clip-path="url(#frame)"' : ''}>${bg.body}${moon}${art.body}${glass.body}${inside}</g>
</svg>
`;
};
