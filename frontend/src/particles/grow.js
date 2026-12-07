// Grows one tree as a list of points. The trunk forks again and again; leaves gather on the last few forks.
// Units: the base of the trunk is (0, 0), up is positive y, and the whole tree fits in about 2 wide by 2 tall.
// The same seed always grows the same tree, so it looks designed, not random on every visit.

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Colour slots: 0 to 2 are bark from shade to light, 3 to 8 are leaves from deep shade to sunlit gold, 9 is the ground.
export const BARK = 0;
export const LEAF = 3;
export const GROUND = 9;
export const SLOTS = 10;

// Light comes from the upper right, where the backdrop keeps its sun and its moon.
const LIGHT = [0.62, 0.78];

export const growTree = ({ seed = 7, forks = 9, count = 10000 } = {}) => {
  const rand = rng(seed);
  const span = (a, b) => a + rand() * (b - a);
  const bell = () => (rand() + rand() + rand() - 1.5) / 1.5;

  const wood = [];
  const tips = [];

  const branch = (x, y, angle, length, width, depth, z) => {
    const steps = Math.max(4, Math.round(length / 0.012));
    const bend = span(-0.45, 0.45) * (depth === 0 ? 0.25 : 1);
    let a = angle;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      // Young wood wanders more, and every branch leans back toward the light as it grows.
      a += (bend / steps) + bell() * 0.028 * (1 + depth * 0.3);
      a += (Math.PI / 2 - a) * (depth < 3 ? 0.006 : 0.014);
      x += Math.cos(a) * (length / steps);
      y += Math.sin(a) * (length / steps);
      // The trunk flares where it meets the ground.
      const flare = depth === 0 ? 1 + 1.3 * Math.exp(-y * 18) : 1;
      wood.push({ x, y, a, w: width * (1 - 0.32 * t) * flare, depth, z });
      if (depth >= forks - 5 && i % 2 === 0) tips.push({ x, y, depth, z, weight: 0.1 + 0.14 * (depth - (forks - 5)), puff: 0.85 });
    }
    if (depth >= forks) { tips.push({ x, y, depth, z, weight: 1.5, puff: 1.15 }); return; }

    const kids = depth > 0 && depth < forks - 1 && rand() < 0.32 ? 3 : 2;
    const spread = depth === 0 ? span(0.42, 0.56) : span(0.3, 0.56);
    for (let k = 0; k < kids; k++) {
      const side = kids === 2 ? (k ? 1 : -1) : k - 1;
      const next = a + side * spread * span(0.75, 1.2) + bell() * 0.14;
      const shrink = (depth === 0 ? span(0.8, 0.9) : span(0.7, 0.84)) * (side === 0 ? 1.06 : 1);
      // Each fork may step toward or away from the viewer, which later sets how dark it is drawn.
      branch(x, y, next, length * shrink, width * span(0.62, 0.74), depth + 1, Math.min(1, Math.max(0, z + bell() * 0.3)));
    }
  };

  branch(0, 0, Math.PI / 2 + span(-0.05, 0.05), 0.34, 0.09, 0, 0.5);

  // Share the points out: about a quarter for wood, a little for the ground, the rest for leaves.
  const woodCount = Math.round(count * 0.28);
  const groundCount = Math.round(count * 0.035);
  const leafCount = count - woodCount - groundCount;
  const points = [];

  // Thick wood gets more than its share, so the trunk and limbs read clearly under the leaves.
  const heavy = (p) => p.w ** 1.5;
  const woodWeight = wood.reduce((s, p) => s + heavy(p), 0);
  for (const p of wood) {
    let n = (heavy(p) / woodWeight) * woodCount;
    n = Math.floor(n) + (rand() < n % 1 ? 1 : 0);
    const nx = -Math.sin(p.a);
    const ny = Math.cos(p.a);
    for (let i = 0; i < n; i++) {
      // More points near the two edges than the middle, so the trunk reads as round.
      const u = Math.sin(span(-1, 1) * Math.PI / 2);
      const lit = (u * (nx * LIGHT[0] + ny * LIGHT[1]) + 1) / 2 + bell() * 0.22 - (1 - p.z) * 0.25;
      points.push({
        x: p.x + nx * u * p.w / 2 + bell() * 0.002,
        y: p.y + ny * u * p.w / 2 + bell() * 0.004,
        slot: BARK + Math.min(2, Math.max(0, Math.round(lit * 2))),
        size: 0.7 + Math.min(0.55, p.w * 8) + rand() * 0.3,
        alpha: 0.8 + rand() * 0.2,
        // Thick wood barely moves; twigs go with the leaves.
        sway: Math.min(1, p.depth / 7) ** 2 * 0.8,
        kind: 0,
      });
    }
  }

  // The crown's middle and reach, for shading the whole canopy as one round shape.
  let cx = 0, cy = 0, reach = 0;
  for (const t of tips) { cx += t.x; cy += t.y; }
  cx /= tips.length; cy /= tips.length;
  for (const t of tips) reach = Math.max(reach, Math.hypot(t.x - cx, t.y - cy));

  const tipWeight = tips.reduce((s, t) => s + t.weight, 0);
  for (const t of tips) {
    let n = (t.weight / tipWeight) * leafCount;
    n = Math.floor(n) + (rand() < n % 1 ? 1 : 0);
    const puff = span(0.045, 0.085) * t.puff;
    for (let i = 0; i < n; i++) {
      const ox = bell() * puff * 1.25;
      const oy = bell() * puff;
      const x = t.x + ox;
      const y = t.y + oy;
      // Lit by where the leaf sits in its own cluster and in the whole crown, and darker toward the back.
      const own = (ox * LIGHT[0] + oy * LIGHT[1]) / puff;
      const whole = ((x - cx) * LIGHT[0] + (y - cy) * LIGHT[1]) / reach;
      const lit = 0.46 + own * 0.16 + whole * 0.36 + (t.z - 0.5) * 0.3 + bell() * 0.16;
      let slot = LEAF + Math.min(4, Math.max(0, Math.round(lit * 4)));
      if (rand() < 0.035 + Math.max(0, whole) * 0.07) slot = LEAF + 5;
      points.push({
        x, y, slot,
        size: 0.85 + rand() * 0.75 + (rand() < 0.08 ? 0.3 : 0),
        alpha: 0.5 + rand() * 0.45,
        sway: 0.75 + rand() * 0.5,
        kind: 1,
      });
    }
  }

  for (let i = 0; i < groundCount; i++) {
    const x = bell() * 0.62;
    points.push({
      x, y: -0.012 + bell() * 0.016 * (1 - Math.min(1, Math.abs(x))),
      slot: rand() < 0.75 ? GROUND : LEAF + 5,
      size: 0.7 + rand() * 0.4,
      alpha: 0.25 + rand() * 0.4 * (1 - Math.min(1, Math.abs(x) / 0.7)),
      sway: 0.06,
      kind: 2,
    });
  }

  let top = 0, half = 0;
  for (const p of points) { top = Math.max(top, p.y); half = Math.max(half, Math.abs(p.x)); }
  return { points, top, half, crown: { x: cx, y: cy, r: reach } };
};
