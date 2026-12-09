// Grows the site's bonsai as a cloud of points in space: a round, curving trunk with roots that spread over the
// soil, branches that step up in tiers, a dome of leaves at the end of each, and an oval pot with moss inside.
// Units: the foot of the trunk is (0, 0, 0) on the soil, up is positive y and z comes toward the viewer.
// Only the side that faces the viewer is laid out, which is all a view that turns a few degrees can ever see.
// The same seed always grows the same tree.

const TAU = Math.PI * 2;

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (v) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };

// Colour slots. Bark and pot run over 4 steps from shade to lit edge, leaves over 6 from deep shade to light.
const SLOT = { bark: 0, bone: 4, leaf: 5, tip: 11, petal: 12, gold: 13, moss: 14, grass: 15, pot: 16, soil: 20 };

// Light groups. The field fades these with the theme: some points show only by day or only at night, and the
// night ones breathe in small sets so the glow never pulses as one block.
export const GROUP = { all: 0, day: 1, night: 2, glow: 3, glows: 8, halo: 11, halos: 4, root: 15, roots: 2 };

// How many numbers describe one point: x, y, z, size, colour slot, strength, light group, give, own phase, sway,
// sway phase. A size below zero marks a faint point that hides nothing behind it.
export const STRIDE = 11;

// The tree is seen from a little above, so the rim of the pot shows as an oval. The painter uses the same angle.
export const TILT = 0.21;
const VIEW = [0, Math.sin(TILT), Math.cos(TILT)];

// Light comes from the upper right and a little toward the viewer, where the backdrop keeps its sun and its moon.
const LIGHT = (() => { const v = [0.5, 0.62, 0.6]; const m = Math.hypot(...v); return v.map(c => c / m); })();

// A pad is one cloud of leaves: where its flat underside sits, half its width, the size of its bumps, how near it is
// to the viewer (0 far, 1 near) and how far up the trunk its branch leaves.
// A light is [pad, how far along that pad's branch it hangs, how far it drops].
const KINDS = {
  // An informal upright: the trunk leans out, comes back, and ends with its top over its foot.
  tree: {
    seed: 11,
    trunk: { line: [[0, 0], [0.07, 0.1], [0.15, 0.24], [0.03, 0.42], [-0.08, 0.56], [-0.01, 0.72], [0.02, 0.87]], girth: [0.2, 0.034], twist: 9 },
    pads: [
      { x: 0.55, y: 0.31, rx: 0.29, ry: 0.095, z: 0.8, from: 0.36 },
      { x: -0.48, y: 0.46, rx: 0.27, ry: 0.09, z: 0.7, from: 0.53 },
      { x: 0.4, y: 0.57, rx: 0.19, ry: 0.07, z: 0.25, from: 0.66 },
      { x: -0.27, y: 0.69, rx: 0.2, ry: 0.075, z: 0.85, from: 0.78 },
      { x: 0.27, y: 0.77, rx: 0.16, ry: 0.064, z: 0.55, from: 0.88 },
      { x: 0, y: 0.87, rx: 0.23, ry: 0.095, z: 1, from: 1 },
    ],
    jin: { from: 0.3, to: [-0.07, 0.38, 0.06] },
    pot: { x: 0.02, w: 1, h: 0.15, deep: 0.3 },
    roots: 7, blooms: 15,
    lights: [[0, 0.52, 0.034], [1, 0.64, 0.028], [3, 0.5, 0.026], [0, 0.97, 0.03]],
  },
  // A small slanting tree in a rounder pot, for the quiet corners of the site.
  sapling: {
    seed: 5,
    trunk: { line: [[0, 0], [0.05, 0.1], [0.16, 0.22], [0.2, 0.36], [0.13, 0.5], [0.15, 0.61]], girth: [0.12, 0.026], twist: 11 },
    pads: [
      { x: 0.5, y: 0.24, rx: 0.22, ry: 0.08, z: 0.8, from: 0.42 },
      { x: -0.17, y: 0.38, rx: 0.2, ry: 0.074, z: 0.6, from: 0.64 },
      { x: 0.44, y: 0.49, rx: 0.14, ry: 0.058, z: 0.3, from: 0.82 },
      { x: 0.14, y: 0.61, rx: 0.2, ry: 0.086, z: 1, from: 1 },
    ],
    pot: { x: 0.09, w: 0.62, h: 0.13, deep: 0.2 },
    roots: 5, blooms: 7,
    lights: [[0, 0.55, 0.03], [1, 0.7, 0.026]],
  },
};

// A smooth line through the given points.
const through = (line) => {
  const out = [];
  for (let i = 0; i < line.length - 1; i++) {
    const p0 = line[Math.max(0, i - 1)], p1 = line[i], p2 = line[i + 1], p3 = line[Math.min(line.length - 1, i + 2)];
    for (let t = 0; t < 1; t += 0.04) {
      const t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(c => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  out.push(line[line.length - 1]);
  return out;
};

// A line from a to b that sags toward c on the way. Each is [x, y, z].
const curve = (a, c, b) => {
  const out = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, u = 1 - t;
    out.push([0, 1, 2].map(k => u * u * a[k] + 2 * u * t * c[k] + t * t * b[k]));
  }
  return out;
};

const padBase = (pad, x) => pad.y + pad.ry * 0.4 * ((x - pad.x) / pad.rx) ** 2;

// How deep a spot sits inside a set of bumps: 0 at the edge, 1 at a centre. Also gives which way that bump faces
// and how big it is, so the spot can be pushed out toward the viewer as on a ball.
const hit = { h: 0, bx: 0, by: 0, r: 0 };
const inside = (lobes, x, y) => {
  hit.h = 0;
  for (const l of lobes) {
    const dx = (x - l.x) / l.r, dy = (y - l.y) / l.r;
    const h = 1 - dx * dx - dy * dy;
    if (h > hit.h) { hit.h = h; hit.bx = dx; hit.by = dy; hit.r = l.r; }
  }
  return hit.h;
};
// How far a bump of leaves swells toward the viewer.
const SWELL = 0.9;

// The bones of a tree: its limbs as centre lines with a width, its leaf pads as sets of bumps, and its pot. Made once per kind.
const shapes = new Map();
const shapeOf = (kind) => {
  if (shapes.has(kind)) return shapes.get(kind);
  const k = KINDS[kind];
  const rand = rng(k.seed);
  const span = (a, b) => a + rand() * (b - a);
  const limbs = [];

  const limb = (line, widthAt, o) => {
    const pts = [];
    let s = 0;
    for (let i = 0; i < line.length; i++) {
      if (i) s += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2]);
      const a = line[Math.min(line.length - 1, i + 1)], b = line[Math.max(0, i - 1)];
      const m = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1;
      pts.push({ x: line[i][0], y: line[i][1], z: line[i][2], tx: (a[0] - b[0]) / m, ty: (a[1] - b[1]) / m, tz: (a[2] - b[2]) / m, s });
    }
    for (const q of pts) q.w = widthAt(q.s / s, q.s);
    const made = { pts, length: s, ...o };
    limbs.push(made);
    return made;
  };
  const at = (made, t) => made.pts[Math.round((made.pts.length - 1) * clamp(t, 0, 1))];

  const pot = { ...k.pot, lip: 0.024, foot: 0.022, a: k.pot.w / 2, b: k.pot.deep };

  // The trunk is thickest at the soil, where it spreads into the roots, and thins all the way up.
  // It also winds a little toward and away from the viewer.
  const [thick, thin] = k.trunk.girth;
  const flat = through(k.trunk.line);
  const wound = flat.map(([x, y], i) => { const t = i / (flat.length - 1); return [x, y, 0.06 * Math.sin(t * 4.4) * smooth(t * 3)]; });
  const trunk = limb(wound, (t, s) => (thick + (thin - thick) * t ** 0.8) * (1 + 0.5 * Math.exp(-s / 0.04)), { kind: 'trunk', sway: [0, 0.3], key: 0, give: 0.4, twist: k.trunk.twist });
  const swayAt = (t) => 0.3 * t ** 1.5;

  // Surface roots run out over the soil all the way round and sink into the moss.
  for (let i = 0; i < k.roots; i++) {
    const turn = ((i + 0.5) / k.roots) * TAU + span(-0.3, 0.3);
    const cx = Math.cos(turn), cz = Math.sin(turn);
    let reach = thick * span(1, 1.8);
    // A root stops short of the rim of the pot.
    const rim = Math.hypot((cx * reach - pot.x) / (pot.a - 0.07), (cz * reach) / (pot.b - 0.05));
    if (rim > 1) reach /= rim;
    const start = thick * span(0.3, 0.45), y0 = span(0.035, 0.08) * (thick / 0.15);
    const line = curve([cx * start, y0, cz * start], [cx * (start + (reach - start) * 0.4), y0 * 0.3, cz * (start + (reach - start) * 0.4)], [cx * reach, 0.004, cz * reach]);
    limb(line, (t) => thick * 0.3 * Math.max(0.12, (1 - t) ** 0.8), { kind: 'root', sway: [0, 0], key: 0, give: 0.22, twist: 14 });
  }

  // A short dead stub, stripped to pale wood.
  if (k.jin) {
    const a = at(trunk, k.jin.from);
    const to = k.jin.to;
    limb(curve([a.x, a.y, a.z], [(a.x + to[0]) / 2, a.y + 0.005, (a.z + to[2]) / 2], to), (t) => a.w * 0.3 * Math.max(0.1, 1 - t), { kind: 'jin', sway: [0, 0], key: 0, give: 0.3, twist: 20 });
  }

  const top = trunk.pts[trunk.pts.length - 1];
  const pads = k.pads.map((pad, id) => {
    const side = Math.sign(pad.x - at(trunk, pad.from).x) || 1;
    // The bumps: a row along the flat underside, the middle ones larger, and a second row on top for the dome.
    const lobes = [];
    const n = Math.max(3, Math.round(pad.rx / (pad.ry * 0.78)));
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * 2 - 1;
      const r = pad.ry * (0.74 + 0.36 * (1 - t * t)) * span(0.92, 1.08);
      const x = pad.x + t * (pad.rx - r * 0.9);
      lobes.push({ x, y: padBase(pad, x) + r * span(0.3, 0.45), r });
    }
    const m = Math.max(1, n - 2);
    for (let i = 0; i < m; i++) {
      const t = m > 1 ? ((i / (m - 1)) * 2 - 1) * 0.52 : 0;
      const r = pad.ry * span(0.7, 0.9);
      lobes.push({ x: pad.x + t * pad.rx + span(-0.06, 0.06) * pad.rx, y: pad.y + pad.ry * (0.95 + 0.3 * (1 - t * t)), r });
    }
    // A second, darker layer sits behind and a little above, so a pad is a cloud with a back and not a cut-out.
    const rear = lobes.map(l => ({ x: pad.x + (l.x - pad.x) * 0.8 - side * pad.rx * 0.14, y: pad.y + (l.y - pad.y) * 0.86 + pad.ry * 0.42, r: l.r * 0.86 }));
    let high = 0;
    for (const l of lobes.concat(rear)) high = Math.max(high, l.y + l.r);
    // The crown sits on the tip of the trunk. The other pads stand nearer or further than it.
    const zc = pad.from >= 1 ? top.z + 0.03 : (pad.z - 0.5) * 0.42;
    return { ...pad, id, side, lobes, rear, top: high, zc };
  });

  // Each branch dips as it leaves the trunk and lifts again under its pad, as a wired branch does.
  pads.forEach((pad) => {
    const a = at(trunk, pad.from);
    const base = swayAt(pad.from);
    if (pad.from >= 1) { pad.twigs = [[a.x, a.y, a.z]]; return; }
    const ex = pad.x + pad.side * pad.rx * 0.34;
    const end = [ex, padBase(pad, ex) - 0.008, pad.zc];
    const far = Math.hypot(end[0] - a.x, end[1] - a.y);
    const start = [a.x + pad.side * a.w * 0.3, a.y, a.z];
    const line = curve(start, [a.x + (end[0] - a.x) * 0.45, Math.min(a.y, end[1]) - far * 0.2, a.z + (pad.zc - a.z) * 0.6], end);
    const wide = Math.min(a.w * 0.4, 0.042);
    pad.branch = limb(line, (t) => wide * (1 - t) ** 0.8 + 0.009, { kind: 'branch', sway: [base, 0.78], key: pad.id * 1.7, give: 0.45, twist: 16 });
    pad.twigs = [];
    for (let t = 0.5; t < 1; t += 0.5 / Math.max(2, Math.round(pad.rx / 0.09))) { const q = at(pad.branch, t); pad.twigs.push([q.x, q.y, q.z]); }
  });

  // A few twigs fan up from the branch into the pad, each at its own lean. Only their feet show under the leaves.
  pads.forEach((pad) => {
    const count = pad.from >= 1 ? 5 : pad.twigs.length;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = pad.twigs[i % pad.twigs.length];
      const lean = pad.from >= 1 ? ((i / (count - 1)) * 2 - 1) * 1.1 : ((i / Math.max(1, count - 1)) * 2 - 1) * 0.75 + span(-0.2, 0.2);
      const tall = pad.ry * span(0.7, 1.1) + (pad.from >= 1 ? pad.ry * 0.4 : 0);
      const tip = [x + Math.sin(lean) * tall, y + Math.cos(lean) * tall, pad.zc];
      limb(curve([x, y, z], [x + Math.sin(lean) * tall * 0.2, y + tall * 0.6, (z + pad.zc) / 2], tip), () => 0.008, { kind: 'twig', sway: [0.78, 0.85], key: pad.id * 1.7, give: 0.6, twist: 0 });
    }
  });

  let cx = 0, cy = 0, reach = 0;
  for (const pad of pads) { cx += pad.x; cy += pad.y + pad.ry; }
  cx /= pads.length; cy /= pads.length;
  for (const pad of pads) reach = Math.max(reach, Math.hypot(pad.x - cx, pad.y + pad.ry - cy) + pad.rx * 0.6);

  let x0 = pot.x - pot.w * 0.6, x1 = pot.x + pot.w * 0.6, y1 = 0;
  for (const pad of pads) { x0 = Math.min(x0, pad.x - pad.rx - 0.03); x1 = Math.max(x1, pad.x + pad.rx + 0.03); y1 = Math.max(y1, pad.top + 0.03); }
  // Nearest pads are laid out last, so they are drawn over the ones behind.
  const order = [...pads].sort((a, b) => a.zc - b.zc);
  // Seen from above, the front of the pot hangs a little below its base, so the box leaves room for it.
  const shape = { k, limbs, trunk, pads, order, pot, top: top.y, box: { x0, x1, y0: -pot.h - pot.b * 0.3, y1, cx, cy, cr: reach, px: pot.x, py: -pot.h } };
  shapes.set(kind, shape);
  return shape;
};

export const boxOf = (kind) => shapeOf(kind).box;

// Soft blotches from 0 to 1, for leaves that glow in patches instead of one here and one there.
const blotch = (x, y) => {
  const cell = (ix, iy) => { const s = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453; return s - Math.floor(s); };
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  const a = cell(ix, iy) + (cell(ix + 1, iy) - cell(ix, iy)) * fx;
  const b = cell(ix, iy + 1) + (cell(ix + 1, iy + 1) - cell(ix, iy + 1)) * fx;
  return a + (b - a) * fy;
};

// Remembers where points already stand, so no two are laid closer than `min`. This keeps a gap around every leaf.
const keeper = (min) => {
  const cells = new Map();
  const m2 = min * min;
  const cellOf = (v) => Math.floor(v / min) + 4096;
  return {
    near(x, y) {
      const ix = cellOf(x), iy = cellOf(y);
      for (let j = iy - 1; j <= iy + 1; j++) {
        for (let i = ix - 1; i <= ix + 1; i++) {
          const list = cells.get(j * 8192 + i);
          if (!list) continue;
          for (let q = 0; q < list.length; q += 2) if ((list[q] - x) ** 2 + (list[q + 1] - y) ** 2 < m2) return true;
        }
      }
      return false;
    },
    add(x, y) {
      const key = cellOf(y) * 8192 + cellOf(x);
      const list = cells.get(key);
      if (list) list.push(x, y); else cells.set(key, [x, y]);
    },
  };
};

// Lays the points of a shape out, p tree units apart as the viewer sees them. It pauses after every pad and limb,
// so a big tree can be grown a slice at a time without holding the page up.
const sample = function* (shape, p) {
  const { k, limbs, trunk, pads, order, pot } = shape;
  const rand = rng(k.seed * 31 + 7);
  const span = (a, b) => a + rand() * (b - a);
  const bell = () => (rand() + rand() + rand() - 1.5) / 1.5;

  let out = [];
  const put = (x, y, z, size, slot, alpha, group, give, sway, key) => { out.push(x, y, z, size, slot, alpha, group, give, rand() * TAU, sway, key + x * 2); };

  // True where the leaves of a nearer pad hide what is behind them. `deep` is how far inside the pad counts: the
  // view turns, so a little is always laid under the edge of the pad in front.
  const leafy = (x, y, from, deep) => {
    for (let i = from; i < order.length; i++) {
      const pad = order[i];
      if (Math.abs(x - pad.x) > pad.rx + 0.02 || y < padBase(pad, x) + 0.004 || y > pad.top) continue;
      if (inside(pad.lobes, x, y) > deep) return true;
    }
    return false;
  };

  // Moss lies over the soil in soft pillows, highest around the foot of the trunk, and falls away at the rim.
  const girth = k.trunk.girth[0];
  const ain = pot.a - 0.013, bin = ain * (pot.b / pot.a);
  const pillows = Array.from({ length: 9 }, (_, i) => {
    const turn = (i / 9) * TAU + span(-0.3, 0.3), far = span(0.35, 0.82);
    return { x: pot.x + Math.cos(turn) * ain * far, z: Math.sin(turn) * bin * far, h: span(0.01, 0.024), w: span(0.035, 0.06) * (pot.w + 0.4) };
  });
  const rimAt = (x, z) => Math.hypot((x - pot.x) / ain, z / bin);
  const mossTop = (x, z) => {
    const edge = smooth((1 - rimAt(x, z)) / 0.16);
    let y = 0.014 + 0.036 * (girth / 0.2) * Math.exp(-(x * x + z * z * 1.6) / (pot.w * 0.24) ** 2);
    for (const m of pillows) y += m.h * Math.exp(-((x - m.x) ** 2 + (z - m.z) ** 2) / (m.w * m.w));
    return y * edge;
  };

  // A limb is a round tube. Its points are spread evenly across the width the viewer sees, and each is pushed out
  // to the tube's surface, so the limb keeps its roundness when the view turns.
  const wood = (made) => {
    const dead = made.kind === 'jin';
    const root = made.kind === 'root';
    const low = root || made.kind === 'trunk';
    const start = rand() * TAU;
    let carry = p * 0.46, station = 0;
    for (let i = 1; i < made.pts.length; i++) {
      const a = made.pts[i - 1], b = made.pts[i];
      const seg = b.s - a.s;
      if (seg <= 0) continue;
      // Across the limb as seen, and the way its surface faces the viewer.
      let sx = a.ty * VIEW[2] - a.tz * VIEW[1], sy = a.tz * VIEW[0] - a.tx * VIEW[2], sz = a.tx * VIEW[1] - a.ty * VIEW[0];
      const seen = Math.hypot(sx, sy, sz) || 1;
      sx /= seen; sy /= seen; sz /= seen;
      const along = a.tx * VIEW[0] + a.ty * VIEW[1] + a.tz * VIEW[2];
      let fx = VIEW[0] - along * a.tx, fy = VIEW[1] - along * a.ty, fz = VIEW[2] - along * a.tz;
      const fm = Math.hypot(fx, fy, fz) || 1;
      fx /= fm; fy /= fm; fz /= fm;
      // A limb that points at the viewer looks short, so it needs fewer rows.
      const step = (p * 0.92) / clamp(seen, 0.4, 1);
      let d = carry;
      for (; d < seg; d += step, station++) {
        const f = d / seg, s = a.s + d, t = s / made.length;
        const cx = a.x + (b.x - a.x) * f, cy = a.y + (b.y - a.y) * f, cz = a.z + (b.z - a.z) * f;
        const r = (a.w + (b.w - a.w) * f) / 2;
        const sway = made.sway[0] + (made.sway[1] - made.sway[0]) * (made.kind === 'trunk' ? t ** 1.5 : t);
        // The foot of the trunk hardly gives; its top gives more.
        const give = made.give * (made.kind === 'trunk' ? 0.6 + 0.4 * t : 1);
        // Wood near the top sits in the shade of the leaves.
        const shade = root ? 0.1 : 0.16 * smooth((cy - shape.top * 0.45) / (shape.top * 0.5));
        const dot = (u, edge) => {
          const bulge = Math.sqrt(Math.max(0, 1 - u * u));
          const nx = u * sx + bulge * fx, ny = u * sy + bulge * fy, nz = u * sz + bulge * fz;
          const x = cx + nx * r, y = cy + ny * r, z = cz + nz * r;
          // Wood that dips under the moss is not drawn, so the roots sink into it.
          if (low && y < 0.12 && y < mossTop(x, z) + p * 0.3) return;
          const lam = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
          // The grain winds around the limb, so the bark shows as light and dark threads and the trunk shows its twist.
          const grain = Math.sin(Math.asin(clamp(u, -1, 1)) * 5 + made.twist * s + start);
          const tone = 0.36 + lam * 0.52 - (grain > 0.35 ? 0.2 : grain < -0.6 ? -0.1 : 0) - shade + (rand() - 0.5) * 0.16;
          // A strip of bare pale wood runs up part of the trunk and turns with it. A dark line of bark borders it.
          const width = 0.15 * smooth((t - 0.14) / 0.1) * smooth((0.62 - t) / 0.12);
          const off = made.kind === 'trunk' ? Math.abs(u - (0.1 + 0.42 * Math.sin(s * 7 + 1.2))) : 9;
          if (dead || off < width) {
            put(x, y, z, edge ? 0.84 : 0.8 + rand() * 0.4, dead && edge ? SLOT.bark : tone > 0.3 || rand() < 0.5 ? SLOT.bone : SLOT.bark + 3, 0.86 + 0.14 * clamp(tone + 0.3, 0, 1), GROUP.all, give, sway, made.key);
            return;
          }
          const border = off < width + 0.07 && width > 0.05;
          // The shaded side is drawn with fewer points by night. By day those points stay, so the shade reads dark.
          const thin = !edge && !border && tone < 0.2 && rand() < 0.22;
          const slot = border ? SLOT.bark : SLOT.bark + clamp(Math.round(tone * 3.4), 0, 3);
          put(x, y, z, edge ? 0.86 : 0.78 + rand() * 0.48, slot, edge ? 0.96 : 0.78 + 0.22 * clamp(tone * 1.5, 0, 1), thin ? GROUP.day : GROUP.all, give, sway, made.key);
        };
        const across = Math.round((2 * r) / p);
        if (across < 2) { dot((rand() - 0.5) * 0.3, true); continue; }
        // A firm row down both edges keeps the outline clean. Between them the rows are offset, like bricks.
        dot(-1, true); dot(1, true);
        const half = station % 2 ? 0.5 : 0;
        for (let j = half ? 0 : 1; j < across; j++) dot(-1 + ((j + half + (rand() - 0.5) * 0.3) * 2) / across, false);
      }
      carry = d - seg;
    }
  };

  // One layer of a pad: a row of points right on its outline, then an even honeycomb inside with a small shake.
  // Every point is pushed toward the viewer as far as its bump swells there, so the pad is a dome and not a disc.
  const leaves = (pad, at, rear) => {
    const lobes = rear ? pad.rear : pad.lobes;
    const local = keeper(p * 0.7);
    const group = GROUP.glow + (pad.id % GROUP.glows);
    const key = pad.id * 1.7;
    const tall = pad.top - pad.y;
    const dim = (rear ? -0.26 : 0) + (pad.z - 0.5) * 0.26;
    const back = pad.zc - (rear ? pad.ry * 0.95 : 0);
    // The far layer is hidden by every near layer, its own pad's first. A near layer only by the pads in front of it.
    const covered = (x, y) => (rear ? (y > padBase(pad, x) && inside(pad.lobes, x, y) > 0.3) || leafy(x, y, at + 1, 0.4) : leafy(x, y, at + 1, 0.4));

    for (const l of lobes) {
      const turn = (p * 0.86) / l.r;
      for (let a = -0.5; a < Math.PI + 0.5; a += turn) {
        const x = l.x + Math.cos(a) * l.r, y = l.y + Math.sin(a) * l.r;
        if (y < padBase(pad, x) - p) continue;
        if (lobes.some(o => o !== l && (x - o.x) ** 2 + (y - o.y) ** 2 < o.r * o.r * 0.985)) continue;
        if (covered(x, y) || local.near(x, y)) continue;
        local.add(x, y);
        const lam = Math.cos(a) * LIGHT[0] + Math.sin(a) * LIGHT[1];
        const tone = 0.62 + lam * 0.45 + dim;
        // Sunlit tips along the lit rim by day. At night the same points are the leaves that glow.
        const tip = !rear && lam > 0.3 && rand() < 0.55;
        put(x, y, back, 0.82 + rand() * 0.14, tip ? SLOT.tip : SLOT.leaf + clamp(Math.round(tone * 5), 0, 5), rear ? 0.8 : 0.95, tip ? group : GROUP.all, 0.75 + rand() * 0.25, 0.8 + 0.2 * clamp((y - pad.y) / tall, 0, 1), key);
      }
    }

    const half = Math.ceil((pad.rx + p) / p) + 1, rows = Math.ceil((tall + pad.ry) / (p * 0.866)) + 2;
    for (let j = -3; j <= rows; j++) {
      for (let i = -half; i <= half; i++) {
        const x = pad.x + (i + (j & 1) * 0.5 + (rand() - 0.5) * 0.34) * p;
        const y = pad.y - pad.ry * 0.1 + (j * 0.866 + (rand() - 0.5) * 0.34) * p;
        const h = inside(lobes, x, y);
        if (h <= 0) continue;
        const bx = hit.bx, by = hit.by, swell = hit.r * SWELL * Math.sqrt(h);
        const under = padBase(pad, x) - y;
        // The underside is cut flat, with a few loose leaves hanging below it.
        if (under > 0 && rand() > 0.5 * Math.exp(-((under / (pad.ry * 0.16)) ** 2))) continue;
        if (covered(x, y) || local.near(x, y)) continue;
        local.add(x, y);
        const lift = clamp(-under / tall, 0, 1);
        const lam = bx * LIGHT[0] + by * LIGHT[1] + Math.sqrt(h) * LIGHT[2];
        const tone = 0.62 * lift ** 1.2 + 0.42 * lam + dim - 0.12 + (rand() - 0.5) * 0.2;
        // Deep shade is thinned out by night. By day those points stay, so the underside reads dark, not pale.
        const thin = tone < 0.2 && rand() < 0.3;
        let slot = SLOT.leaf + clamp(Math.round(tone * 5), 0, 5);
        let lit = thin ? GROUP.day : GROUP.all;
        if (!thin && !rear && lift > 0.3 && lam > 0.3 && blotch(x * 14, y * 14) > 0.76 && rand() < 0.4) { slot = SLOT.tip; lit = group; }
        put(x, y, back + swell, 0.76 + rand() * 0.5, slot, (rear ? 0.8 : 0.9) + 0.1 * clamp(tone, 0, 1), lit, 0.7 + rand() * 0.3, 0.8 + 0.2 * lift, key);
      }
    }
  };

  // The pot is an oval bowl: a lip, a body that curves in toward the bottom, and two small feet.
  const potHalf = (y) => {
    if (y > -pot.lip) return pot.a + 0.012;
    const body = pot.h - pot.lip - pot.foot;
    return pot.a - 0.012 - pot.w * 0.075 * Math.min(1, (-pot.lip - y) / body) ** 2.6;
  };
  const squash = pot.b / pot.a;
  // The glaze catches the light in one soft streak, with a fainter one on the shaded side.
  const shineAt = (u) => 0.55 * Math.exp(-(((u - 0.46) / 0.09) ** 2)) + 0.16 * Math.exp(-(((u + 0.6) / 0.05) ** 2));
  // Between two glaze colours the points are mixed, so a highlight fades out and never ends in a step.
  const glaze = (tone) => SLOT.pot + clamp(Math.floor(tone * 3.3 + rand() * 0.9 + 0.05), 0, 3);
  const vessel = () => {
    const row = p * 0.866;
    const rows = Math.round(pot.h / row);
    const body = pot.h - pot.lip - pot.foot;
    for (let j = 0; j <= rows; j++) {
      const y = -j * (pot.h / rows);
      const feet = y < -pot.h + pot.foot - row * 0.3;
      const wide = potHalf(feet ? -pot.h + pot.foot : y);
      const spans = feet ? [-1, 1].map(s => [pot.x + s * pot.w * 0.3 - 0.045, pot.x + s * pot.w * 0.3 + 0.045]) : [[pot.x - wide, pot.x + wide]];
      const t = clamp((-pot.lip - y) / body, 0, 1);
      const lip = y > -pot.lip;
      for (const [from, to] of spans) {
        const count = Math.max(1, Math.round((to - from) / p));
        const edgeRow = j === 0 || j === rows || (!feet && y - pot.h / rows < -pot.h + pot.foot - row * 0.3);
        for (let i = 0; i <= count; i++) {
          const edge = i === 0 || i === count;
          const shift = edge || edgeRow ? 0 : ((j & 1) * 0.5 - 0.25 + (rand() - 0.5) * 0.3) * p;
          const x = from + (i / count) * (to - from) + shift;
          const yy = y + (edge || edgeRow || lip ? 0 : (rand() - 0.5) * 0.25 * p);
          const u = clamp((x - pot.x) / wide, -1, 1);
          const z = wide * squash * Math.sqrt(1 - u * u) * (feet ? 0.94 : 1);
          const lam = u * LIGHT[0] - 0.55 * t * LIGHT[1] + Math.sqrt(1 - u * u) * LIGHT[2];
          const shine = shineAt(u);
          // The lip throws a thin shadow on the body below it.
          const tone = feet ? 0.12 : lip ? 0.36 + lam * 0.36 + shine * 0.5 : 0.22 + lam * 0.5 + shine * (1 - 0.7 * t) - 0.3 * Math.exp(-(((-pot.lip - y) / (row * 1.2)) ** 2)) + (rand() - 0.5) * 0.08;
          // The dark of the glaze is thinned by night and kept whole by day.
          const thin = !edge && !edgeRow && !lip && rand() < 0.16 * smooth((0.34 - tone) / 0.3);
          const slot = feet ? SLOT.pot : glaze(tone);
          put(x, yy, z, edge || edgeRow ? 0.86 : lip ? 0.9 : 0.76 + rand() * 0.46, slot, edge || edgeRow || lip ? 0.96 : 0.82 + 0.18 * clamp(tone * 1.4, 0, 1), thin ? GROUP.day : GROUP.all, feet ? 0.08 : 0.22 * (1 - 0.5 * t), 0, 0);
        }
      }
    }
    // The flat top of the rim, all the way round: this is the oval that shows the pot has depth.
    const rings = Math.max(3, Math.round(0.024 / (p * 0.9)) + 1);
    for (let ring = 0; ring < rings; ring++) {
      const ra = pot.a + 0.012 - ring * (0.024 / (rings - 1)), rb = ra * squash;
      for (let turn = rand() * 0.02; turn < TAU;) {
        const x = pot.x + Math.cos(turn) * ra, z = Math.sin(turn) * rb;
        const u = Math.cos(turn);
        const farSide = z < 0 ? 0.14 : 0;
        const tone = 0.56 + u * 0.2 + shineAt(u) * (z > 0 ? 0.5 : 0.2) - farSide - (ring / rings) * 0.15;
        put(x, 0, z, 0.86, glaze(tone), 0.96, GROUP.all, 0.22, 0, 0);
        // Seen from above the far and near stretches run across the view and the ends run away from it.
        turn += (p * 0.9) / Math.max(0.2 * ra, Math.hypot(Math.sin(turn) * ra, Math.cos(turn) * rb * VIEW[1] * 1.4));
      }
    }
  };

  // The soil and moss inside the rim. Rows run from the back of the pot to the front, closer together where the
  // ground rises to face the viewer.
  const ground = () => {
    for (let col = 0, x = pot.x - ain; x <= pot.x + ain; x += p, col++) {
      const reach = bin * Math.sqrt(Math.max(0, 1 - ((x - pot.x) / ain) ** 2));
      let z = -reach + rand() * p * 0.5;
      while (z < reach) {
        const xx = x + (rand() - 0.5) * 0.5 * p;
        const y = mossTop(xx, z);
        const slope = (mossTop(xx, z + 0.006) - y) / 0.006;
        const facing = clamp(VIEW[1] - slope * VIEW[2], 0.3, 1);
        const rim = rimAt(xx, z);
        if (rim < 1) {
          // Bare soil shows low down toward the rim of the pot.
          const bare = y < 0.02 && rim > 0.72 && rand() < 0.75;
          const sunny = mossTop(xx + 0.008, z) < y - 0.0003;
          const bright = blotch(xx * 40, z * 60) > (sunny ? 0.38 : 0.72);
          put(xx, y, z, 0.78 + rand() * 0.44, bare ? SLOT.soil : bright ? SLOT.grass : SLOT.moss, bare ? 0.92 : 0.84 + 0.16 * clamp(y / 0.05, 0, 1), GROUP.all, 0.3, 0, 0);
        }
        z += (p * 0.95) / facing;
      }
    }
  };

  // What the pot stands on: a shadow of faint points in even rows, darkest under the pot and gone a little way out.
  const table = [];
  out = table;
  const gapX = p * 1.8, gapZ = (gapX * 0.866) / VIEW[1];
  for (let j = 0, z = -pot.b * 1.3; z <= pot.b * 1.3; z += gapZ, j++) {
    for (let x = -pot.a * 1.3 + (j & 1) * gapX * 0.5; x <= pot.a * 1.3; x += gapX) {
      const far = (Math.hypot(x / pot.a, z / pot.b) - 0.8) / 0.5;
      // The part under and behind the pot is never seen.
      if (far < 0 || far >= 1 || (z < pot.b * 0.2 && far < 0.4)) continue;
      put(pot.x + x, -pot.h, z, -0.84, SLOT.pot, 0.6 * (1 - far) ** 1.4, GROUP.all, 0, 0, 0);
    }
  }

  const backs = [], fronts = order.map(() => []);
  for (let i = 0; i < order.length; i++) { out = backs; leaves(order[i], i, true); yield; }
  for (let i = 0; i < order.length; i++) { out = fronts[i]; leaves(order[i], i, false); yield; }

  const timber = [];
  out = timber;
  wood(trunk); yield;
  for (const made of limbs) { if (made !== trunk) wood(made); yield; }
  vessel(); yield;
  ground(); yield;

  const extras = [];
  out = extras;
  const near = pads.filter(pad => pad.z > 0.4);

  // Blossoms: a ring of petals around a gold heart, scattered over the tops of the nearer pads.
  for (let i = 0; i < k.blooms; i++) {
    const pad = near[i % near.length];
    const l = pad.lobes[Math.floor(rand() * pad.lobes.length)];
    const turn = span(0.2, 2.6), far = span(0.15, 0.8);
    const x = l.x + Math.cos(turn) * l.r * far, y = l.y + Math.sin(turn) * l.r * far;
    if (y < padBase(pad, x) + p * 2) continue;
    const z = pad.zc + (inside(pad.lobes, x, y) > 0 ? hit.r * SWELL * Math.sqrt(hit.h) : 0) + p;
    const petals = rand() < 0.6 ? 5 : 4;
    const first = rand() * TAU;
    for (let q = 0; q < petals; q++) put(x + Math.cos(first + (q / petals) * TAU) * p * 0.95, y + Math.sin(first + (q / petals) * TAU) * p * 0.95, z, 0.94, SLOT.petal, 0.96, GROUP.all, 1, 0.9, pad.id * 1.7);
    put(x, y, z, 0.8, SLOT.gold, 1, GROUP.all, 1, 0.9, pad.id * 1.7);
  }
  // A few petals have fallen onto the moss.
  for (let i = 0; i < Math.ceil(k.blooms / 3); i++) {
    const turn = rand() * TAU, far = span(0.35, 0.85);
    const x = pot.x + Math.cos(turn) * ain * far, z = Math.abs(Math.sin(turn)) * bin * far;
    const y = mossTop(x, z) + p * 0.5;
    put(x, y, z, 0.9, SLOT.petal, 0.9, GROUP.all, 0.6, 0, 0);
    if (rand() < 0.5) put(x + p * 0.9, y, z + p, 0.84, SLOT.petal, 0.8, GROUP.all, 0.6, 0, 0);
  }

  // A few lanterns hang from the branches, each at its own height. By day a lantern is a gold bead, like a fruit.
  // At night it glows, and a faint thread of two small points shows what it hangs from.
  k.lights.forEach(([id, t, drop], i) => {
    const branch = pads[id].branch;
    if (!branch) return;
    const q = branch.pts[Math.round((branch.pts.length - 1) * t)];
    const x = q.x, z = q.z + q.w * 0.3, from = q.y - q.w / 2, y = from - drop;
    const key = id * 1.7, sway = branch.sway[0] + (branch.sway[1] - branch.sway[0]) * t;
    for (let n = 1; n <= 2; n++) put(x, from - (drop - p * 2.2) * (n / 2.5), z, -0.6, SLOT.gold, 0.5, GROUP.night, 0.9, sway, key);
    const halo = GROUP.halo + (i % GROUP.halos);
    // Rings of points that thin out and fade with distance, so the glow is round and even.
    for (let ring = 1; ring <= 8; ring++) {
      const d = ring * p * 1.15, count = Math.round((TAU * d) / (p * (1.1 + ring * 0.22)));
      const first = rand() * TAU;
      for (let n = 0; n < count; n++) {
        const a = first + (n / count) * TAU + (rand() - 0.5) * 0.25;
        put(x + Math.cos(a) * d, y + Math.sin(a) * d, z, -(1 - ring * 0.03), SLOT.gold, 0.95 * Math.exp(-((ring / 4.2) ** 2)), halo, 0.9, sway, key);
      }
    }
    // The bead: one bright point with two rings around it, so it reads as a small round fruit.
    for (let n = 0; n < 18; n++) {
      const d = n < 6 ? p : p * 1.9, a = (n / (n < 6 ? 6 : 12)) * TAU;
      put(x + Math.cos(a) * d, y + Math.sin(a) * d, z, n < 6 ? -1 : -0.9, SLOT.gold, n < 6 ? 0.98 : 0.9, GROUP.all, 0.9, sway, key);
    }
    put(x, y, z, -1.2, SLOT.gold, 1, GROUP.all, 0.9, sway, key);
  });

  // The moss gives off a faint light at night.
  for (let i = 0; i < 70 + k.roots * 14; i++) {
    const turn = rand() * TAU, far = Math.sqrt(rand()) * 0.85;
    const x = pot.x + Math.cos(turn) * ain * far, z = Math.sin(turn) * bin * far;
    put(x, mossTop(x, z) + Math.abs(bell()) * 0.03, z, -(0.7 + rand() * 0.3), SLOT.tip, 0.35 + rand() * 0.5, GROUP.root + (i % GROUP.roots), 0.3, 0, 0);
  }

  // Laid out from far to near: the ground, the far layers of leaves, the wood and the pot, the near leaves, the details.
  return [table, backs, timber, ...fronts, extras];
};

// pitch is the space between neighbouring points, in tree units. budget caps how many points come back.
// Returns a promise. The work is done in short slices with the page free to draw in between.
export const growTree = async ({ kind = 'tree', pitch = 0.007, budget = 60000 } = {}) => {
  const shape = shapeOf(kind);
  const size = (parts) => parts.reduce((sum, part) => sum + part.length, 0);
  const run = async (p) => {
    const steps = sample(shape, p);
    let slice = performance.now();
    for (;;) {
      const step = steps.next();
      if (step.done) return step.value;
      if (performance.now() - slice > 5) { await new Promise(next => setTimeout(next)); slice = performance.now(); }
    }
  };
  // A quick coarse pass, once per kind, tells how many points any spacing will take.
  shape.dense ??= (size(await run(0.016)) / STRIDE) * 0.016 ** 2;
  const p = Math.max(pitch, Math.sqrt(shape.dense / budget));
  const parts = await run(p);
  const points = new Float32Array(size(parts));
  let at = 0;
  for (const part of parts) { points.set(part, at); at += part.length; }
  return { points, n: at / STRIDE, pitch: p };
};
