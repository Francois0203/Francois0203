// Grows the circuit tree: a trunk of straight traces that peel away at 45 degrees, each ending in a pad among leaves.
// The same seed always grows the same tree. Every particle is written once here; the shader moves them after that.

export const STRIDE = 14;
// joint counts as wood and lichen as a leaf: the shader tells them apart by the fraction.
export const KIND = { wood: 0, joint: 0.25, leaf: 1, lichen: 1.25, blossom: 2, fly: 3, ground: 4, root: 5 };
// The space the tree takes, in tree heights: left, right, lowest root, top.
export const BOX = [-0.56, 0.56, -0.19, 1.0];

const TAU = Math.PI * 2;
const SEED = 7;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rng = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = (r) => (r() + r() + r() + r() - 2) * 1.732;

// Fewer, wider-spaced traces on a narrow screen, so the trunk stays a set of lines and not one band.
const NARROW = { flies: 16, traces: 14, pitch: 0.0078, slot: 0.072, cell: 0.0105, pad: 0.014, size: 1.5, leaf: [2.2, 2.9, 3.8], leafShare: 0.3 };
const WIDE = { flies: 34, traces: 26, pitch: 0.0044, slot: 0.039, cell: 0.0098, pad: 0.0115, size: 1.75, leaf: [2.9, 3.9, 5.1], leafShare: 0.31 };

const makeWriter = (N) => {
  const buf = new Float32Array(N * STRIDE); let n = 0;
  return {
    buf, count: () => n,
    put(x, y, z, fx, fy, fz, g, flex, size, kind, r0, r1, r2, tone) {
      if (n >= N) return; const o = n++ * STRIDE;
      buf[o] = x; buf[o + 1] = y; buf[o + 2] = z; buf[o + 3] = fx; buf[o + 4] = fy; buf[o + 5] = fz;
      buf[o + 6] = g; buf[o + 7] = flex; buf[o + 8] = size; buf[o + 9] = kind; buf[o + 10] = r0; buf[o + 11] = r1; buf[o + 12] = r2; buf[o + 13] = tone;
    },
  };
};

// Shuffles everything after the fireflies, so drawing fewer points thins the whole tree evenly.
const shuffle = (w, r, lead) => {
  const b = w.buf, n = w.count(), tmp = new Float32Array(STRIDE);
  for (let i = n - 1; i > lead; i--) {
    const j = lead + Math.floor(r() * (i - lead + 1));
    if (j === i) continue;
    tmp.set(b.subarray(i * STRIDE, i * STRIDE + STRIDE)); b.copyWithin(i * STRIDE, j * STRIDE, j * STRIDE + STRIDE); b.set(tmp, j * STRIDE);
  }
};

const pathLen = (p) => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
// The point a distance along a trace. Before its start the point is under the ground, where growth comes from.
const at = (p, d) => {
  if (d <= 0) return [p[0][0], d * 0.6];
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (d <= l) { const u = d / (l || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u]; }
    d -= l;
  }
  return p[p.length - 1];
};

// narrow picks the layout, count is how many particles the device can afford.
export const growCircuitTree = (narrow, count) => {
  const cfg = narrow ? NARROW : WIDE, N = count, flies = cfg.flies;
  const r = rng(SEED), w = makeWriter(N);
  for (let i = 0; i < flies; i++) { const x = -0.62 + r() * 1.42, y = 0.06 + r() * 0.9, z = (r() - 0.5) * 0.5; w.put(x, y, z, x, y, z, 1.2, 0, 2.6 + r() * 1.6, KIND.fly, r(), r(), r(), r()); }
  const nT = cfg.traces, sp = cfg.pitch, joints = [];

  // Lays out one bundle of traces: it runs straight, then groups peel away to their own columns.
  const route = (lo, hi, sx, y, o, paths, ends, depth) => {
    const n = hi - lo;
    if (n === 1) { const T = o.top(sx, y, r); paths[lo].push([sx, T]); ends[lo] = [sx, T]; return; }
    const yf = y + (depth ? o.run * (0.5 + r()) : o.first);
    let cuts;
    if (n >= 5) { const c = Math.max(1, Math.round(n * (0.26 + r() * 0.14))); const a = Math.round((n - c) * (0.42 + r() * 0.16)); cuts = [lo, lo + a, lo + a + c, hi]; }
    else if (n === 4) cuts = r() < 0.5 ? [lo, lo + 2, hi] : [lo, lo + 1, lo + 3, hi];
    else if (n === 3) cuts = r() < 0.5 ? [lo, lo + 1, lo + 2, hi] : (r() < 0.5 ? [lo, lo + 1, hi] : [lo, lo + 2, hi]);
    else cuts = [lo, lo + 1, hi];
    const mid = (lo + hi - 1) / 2, parts = [];
    if (o.joints) joints.push([sx, yf]);
    // The side groups peel first. The middle group forks only above their shelves, so no trace crosses another.
    let clear = yf;
    for (let k = 0; k < cuts.length - 1; k++) {
      const a = cuts[k], b = cuts[k + 1], gm = (a + b - 1) / 2;
      const startX = sx + (gm - mid) * sp, X = ((a + b) / 2 - nT / 2) * o.slot, dx = X - startX, adx = Math.abs(dx);
      const centre = cuts.length === 4 && k === 1, jog = !centre && adx >= 0.62 * (b - a) * sp + 0.004;
      const c = Math.min(adx / 2, o.c0 + o.c1 * adx), hp = yf + (k === cuts.length - 1 ? o.stagger : 0);
      if (jog) clear = Math.max(clear, hp + c + (b - a) * sp * 1.2 + 0.006);
      parts.push({ a, b, gm, startX, X, dx, adx, c, hp, jog, centre });
    }
    for (const p of parts) {
      if (!p.jog) { route(p.a, p.b, p.startX, p.centre ? clear : p.hp, o, paths, ends, depth + 1); continue; }
      const side = Math.sign(p.dx), c = p.c, hp = p.hp;
      const line = [[p.startX, hp - 1], [p.startX, hp], [p.startX + side * c, hp + c]];
      if (p.adx > 2 * c + 1e-4) line.push([p.X - side * c, hp + c]);
      line.push([p.X, hp + 2 * c], [p.X, hp + 2 * c + 1]);
      // Each trace follows the bundle's centre line at its own offset, with mitred corners so the gaps stay even.
      for (let j = p.a; j < p.b; j++) {
        const off = (j - p.gm) * sp;
        for (let v = 1; v < line.length - 1; v++) {
          const d0x = line[v][0] - line[v - 1][0], d0y = line[v][1] - line[v - 1][1], l0 = Math.hypot(d0x, d0y);
          const d1x = line[v + 1][0] - line[v][0], d1y = line[v + 1][1] - line[v][1], l1 = Math.hypot(d1x, d1y);
          const n0x = d0y / l0, n0y = -d0x / l0, n1x = d1y / l1, n1y = -d1x / l1, k2 = 1 + n0x * n1x + n0y * n1y;
          paths[j].push([line[v][0] + off * (n0x + n1x) / k2, line[v][1] + off * (n0y + n1y) / k2]);
        }
      }
      route(p.a, p.b, p.X, hp + 2 * c, o, paths, ends, depth + 1);
    }
  };
  const start = (j) => [(j - (nT - 1) / 2) * sp, 0];
  const up = Array.from({ length: nT }, (_, j) => [start(j)]), upEnds = [];
  const down = Array.from({ length: nT }, (_, j) => [start(j)]), downEnds = [];
  const dome = (x) => 0.5 + 0.45 * Math.pow(Math.max(0, 1 - (x / 0.56) ** 2), 0.42);
  route(0, nT, 0, 0, { joints: true, first: 0.3, run: 0.045, slot: cfg.slot, stagger: 0.05, c0: 0.02, c1: 0.27, top: (x, y, rr) => Math.max(y + 0.03, rr() < 0.24 ? y + 0.04 + rr() * 0.12 : dome(x) * (0.88 + rr() * 0.12)) }, up, upEnds, 0);
  route(0, nT, 0, 0, { first: 0.022, run: 0.012, slot: cfg.slot * 0.8, stagger: 0.016, c0: 0.01, c1: 0.07, top: (x, y, rr) => y + 0.02 + rr() * 0.06 }, down, downEnds, 0);

  const upLen = up.map(pathLen), downLen = down.map(pathLen), maxUp = Math.max(...upLen), maxDown = Math.max(...downLen);
  // When growth reaches a point: the trunk first, the far pads last.
  const gOf = (d) => 0.1 + 0.9 * Math.pow(d / maxUp, 0.85);

  // Leaves sit on a square grid round the pads, each one in its own cell.
  const cell = cfg.cell, taken = new Set(), spots = [];
  for (let j = 0; j < nT; j++) {
    const e = upEnds[j], last = up[j][up[j].length - 2];
    for (let u = 0; u < 4; u++) {
      const ty = e[1] - (e[1] - last[1]) * u * 0.28 * r(), tx = e[0] + (u ? gauss(r) * cfg.slot * 0.5 : 0);
      const cx = Math.round(tx / cell), cy = Math.round(ty / cell), R = Math.round((u ? 0.06 : 0.09) * (0.8 + r() * 0.6) / cell);
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
        const md = Math.abs(a) + Math.abs(b); if (md > R || (u === 0 && md < 2)) continue;
        const key = (cx + a) * 8192 + (cy + b); if (taken.has(key)) continue; taken.add(key);
        if ((cy + b) * cell > 0.34 && r() < 0.95 - md / R * 0.5) spots.push([(cx + a) * cell, (cy + b) * cell, j, md / R]);
      }
    }
  }
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = spots[i]; spots[i] = spots[j]; spots[j] = t; }

  // Whatever the leaf grid cannot use goes to the traces, so the whole budget is drawn.
  const nLeaf = Math.min(Math.round(N * cfg.leafShare), spots.length), nGround = Math.round(N * 0.014), nRoot = Math.round(N * 0.07), nPads = nT * 22 + joints.length;
  const nWood = N - flies - nGround - nRoot - nLeaf - nPads;
  const dsUp = upLen.reduce((a, b) => a + b, 0) / nWood, dsDown = downLen.reduce((a, b) => a + b, 0) / nRoot;
  const hue = Array.from({ length: nT }, () => r());
  for (let j = 0; j < nT; j++) {
    for (let d = dsUp * r(); d < upLen[j]; d += dsUp) {
      const p = at(up[j], d), f = at(up[j], d - 0.16);
      // The tone runs from the trunk colour to the tip colour, a little different for each trace.
      w.put(p[0], p[1], 0, f[0], f[1], 0, gOf(d), Math.pow(clamp((p[1] - 0.25) / 0.75, 0, 1), 1.6) * 0.6, cfg.size, KIND.wood, r(), r(), hue[j], clamp(Math.pow(d / upLen[j], 1.25) * 0.92 + (hue[j] - 0.5) * 0.16, 0, 1));
    }
    for (let d = dsDown * r(); d < downLen[j]; d += dsDown) {
      const p = at(down[j], d), f = at(down[j], d + 0.06);
      w.put(p[0], -p[1], 0, f[0], -f[1] - 0.02, 0, 0.13 * (1 - d / maxDown), 0, cfg.size * 0.8, KIND.root, r(), r(), hue[j], 0.3 + hue[j] * 0.6);
    }
    // The pad shares its trace's pulse phase, so it lights as the pulse arrives.
    const e = upEnds[j], ge = gOf(upLen[j]), pick = r();
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; w.put(e[0] + Math.cos(a) * cfg.pad, e[1] + Math.sin(a) * cfg.pad, 0, e[0], e[1], 0, ge + 0.02, 0.5, cfg.size, KIND.wood, r(), 0.9, hue[j], 1); }
    w.put(e[0], e[1], 0, e[0], e[1] - 0.05, 0, ge + 0.04, 0.5, pick < 0.3 ? 5.2 : pick < 0.55 ? 4 : 3.2, pick < 0.3 ? KIND.blossom : pick < 0.55 ? KIND.lichen : KIND.wood, r(), 0.9, hue[j], 1);
    const q = downEnds[j];
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; w.put(q[0] + Math.cos(a) * cfg.pad * 0.6, -q[1] + Math.sin(a) * cfg.pad * 0.6, 0, q[0], -q[1], 0, 0.01, 0, cfg.size * 0.75, KIND.root, r(), r(), hue[j], 0.8); }
  }
  for (const jt of joints) w.put(jt[0], jt[1], 0, jt[0], jt[1] - 0.1, 0, gOf(jt[1]) + 0.03, Math.pow(clamp((jt[1] - 0.25) / 0.75, 0, 1), 1.6) * 0.6, 3.4, KIND.joint, r(), r(), r(), 0.75);
  // Four flat greens, lighter toward the top left, with a few lichen and marigold cells among them.
  const greens = [0.02, 0.45, 0.72, 1];
  for (let i = 0; i < nLeaf; i++) {
    const s = spots[i], e = upEnds[s[2]];
    const tone = greens[Math.floor(clamp(0.5 + (s[1] - 0.72) * 1.2 - s[0] * 0.55 + (r() - 0.5) * 0.55, 0, 0.999) * 4)];
    const pick = r(), kind = pick < 0.02 ? KIND.blossom : pick < 0.075 ? KIND.lichen : KIND.leaf;
    w.put(s[0], s[1], (r() - 0.5) * 0.08, e[0], e[1], 0, gOf(upLen[s[2]]) + 0.04 + s[3] * 0.1 + r() * 0.04, 0.55, cfg.leaf[Math.floor(Math.pow(r(), 1.15) * 3)], kind, r(), r(), r(), tone);
  }
  for (let i = 0; i < nGround; i++) { const x = (i / nGround - 0.5) * 1.5; w.put(x, 0, 0, x, 0, 0, 0.03 + Math.abs(x) * 0.5, 0, 1.1, KIND.ground, r(), r(), r(), 0.5); }
  shuffle(w, r, flies);
  // The lines themselves go out too, for the still pictures drawn by scripts/brand/scene.mjs.
  return { buf: w.buf, count: w.count(), traces: up, roots: down, pads: upEnds, joints, padSize: cfg.pad, lineSize: cfg.size };
};
