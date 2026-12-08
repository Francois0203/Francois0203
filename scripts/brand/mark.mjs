// The logo's geometry: a tree whose three branches end in nodes, like a deploy graph. Every shape is a filled path.
const f = (n) => String(Math.round(n * 100) / 100);

const cubic = ([a, b, c, d], t) => {
  const u = 1 - t;
  return [0, 1].map(i => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]);
};

// A branch: a curve with a tapering width, outlined as one closed shape. `flat` leaves the base cut square.
const limb = (curve, w0, w1, flat = false, steps = 14) => {
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(cubic(curve, i / steps));
  const left = [], right = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(steps, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    const h = (w0 + (w1 - w0) * (i / steps)) / 2;
    left.push([p[0] + nx * h, p[1] + ny * h]);
    right.push([p[0] - nx * h, p[1] - ny * h]);
  });
  const smooth = (line) => {
    let d = '';
    for (let i = 0; i < line.length - 1; i++) {
      const p0 = line[i - 1] || line[i], p1 = line[i], p2 = line[i + 1], p3 = line[i + 2] || p2;
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  };
  const back = [...right].reverse();
  const tip = `A${f(w1 / 2)},${f(w1 / 2)} 0 0 0 ${f(back[0][0])},${f(back[0][1])}`;
  const base = flat ? '' : `A${f(w0 / 2)},${f(w0 / 2)} 0 0 0 ${f(left[0][0])},${f(left[0][1])}`;
  return `M${f(left[0][0])},${f(left[0][1])}${smooth(left)}${tip}${smooth(back)}${base}Z`;
};

const dot = (x, y, r) => `M${f(x - r)},${f(y)}a${f(r)},${f(r)} 0 1 0 ${f(r * 2)},0a${f(r)},${f(r)} 0 1 0 ${f(-r * 2)},0Z`;

const NODES = [
  { x: 11.5, y: 25.5, r: 8.5 },
  { x: 32, y: 11, r: 9.5 },
  { x: 53, y: 22.5, r: 7.5 },
];
const TRUNK = [[32, 63], [32, 46], [32, 30], [32, 14]];
const LEFT = [[32, 52], [32, 40], [11.5, 41], [11.5, 27]];
const RIGHT = [[32, 44], [32, 34], [53, 35], [53, 24]];

// `weight` thins the wood for large sizes, where the boldness that small sizes need would look heavy.
const wood = (weight = 1) =>
  limb(TRUNK, 8.4 * weight, 7 * weight, true) + limb(LEFT, 6.8 * weight, 6.2 * weight) + limb(RIGHT, 6.4 * weight, 5.8 * weight);
const nodes = () => NODES.map(n => dot(n.x, n.y, n.r)).join('');

// The canopy of the large mark: seeds on a sunflower spiral, the way plants really pack them.
const canopy = ({ cx = 32, cy = 23, R = 37, n = 420, squash = 0.88 } = {}) => {
  const seeds = [];
  for (let k = 2; k < n; k++) {
    const far = R * Math.sqrt(k / n), a = k * 2.399963;
    const x = cx + Math.cos(a) * far, y = cy + Math.sin(a) * far * squash;
    const r = 1.25 - 0.6 * (far / R);
    if (NODES.some(nd => Math.hypot(nd.x - x, nd.y - y) < nd.r + r + 1.5)) continue;
    // The trunk gets a wider berth than the branches, so no stray seeds crowd the fork.
    const near = (curve, gap) => Array.from({ length: 25 }, (_, i) => cubic(curve, i / 24)).some(p => Math.hypot(p[0] - x, p[1] - y) < r + gap);
    const onWood = near(TRUNK, 11) || near(LEFT, 5) || near(RIGHT, 5);
    if (!onWood) seeds.push({ x, y, r, k });
  }
  return seeds;
};

// The small mark fills its box, so it stays clear at 16 px.
export const GLYPH_BOX = '0 0 64 64';
export const glyph = ({ wood: w, leaf }) => [
  { d: wood(), fill: w, part: 'wood' },
  { d: nodes(), fill: leaf, part: 'leaf' },
];

// The large mark: the same tree with thinner wood, in front of its canopy. One spiral arm of seeds is gold.
export const FULL_BOX = '-6 -11 76 76';
export const full = ({ wood: w, leaf, gold }) => {
  const seeds = canopy();
  const arm = (s) => s.k % 13 === 4;
  return [
    { d: seeds.filter(s => !arm(s)).map(s => dot(s.x, s.y, s.r)).join(''), fill: leaf, part: 'seed' },
    { d: seeds.filter(arm).map(s => dot(s.x, s.y, s.r)).join(''), fill: gold, part: 'gold' },
    { d: wood(0.68), fill: w, part: 'wood' },
    { d: nodes(), fill: leaf, part: 'leaf' },
  ];
};

export const svg = (shapes, box, { size } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"${size ? ` width="${size}" height="${size}"` : ''}>${shapes.map(s => `<path d="${s.d}" fill="${s.fill}"/>`).join('')}</svg>`;
