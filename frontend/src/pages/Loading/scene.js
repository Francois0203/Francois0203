// The loading picture as a particle scene: dust drifts in and settles into the logo, bars stacked on a trunk and a base.
// A light then climbs it one level at a time, from the base to the top bar, while a soft light circles the ring.
import { SHAPES } from '../../components/Logo/mark';

// The canvas is this much wider than the box the page keeps for it, so the dust has room to come in from outside.
export const ROOM = 1.6;
const BOX = 64;
// The wood, then each bar from the lowest up.
const LEVELS = 4;
const SEGMENTS = 23;
const BODY = 0, GLOW = LEVELS, RING = LEVELS * 2;
const START = 0.9;
const LAP = 2.3;

const ease = (v) => { const t = Math.min(1, Math.max(0, v)); return 1 - (1 - t) ** 3; };
// A level's light: quick on, held, then a slower fade.
const bump = (x) => (x < 0 ? 0 : x < 0.22 ? x / 0.22 : x < 1 ? 1 : x < 1.7 ? 1 - (x - 1) / 0.7 : 0);

// The logo's separate pieces, each with the box it sits in. The mark only uses straight sides and round corners.
const pieces = () => SHAPES.flatMap(shape => shape.d.split(/(?=M)/).map((d) => {
  const xs = [], ys = [];
  for (const [, cmd, rest] of d.matchAll(/([MLHVA])([^MLHVAZ]*)/g)) {
    const v = rest.split(/[ ,]+/).filter(Boolean).map(Number);
    if (cmd === 'H') xs.push(v[0]);
    else if (cmd === 'V') ys.push(v[0]);
    else { xs.push(v[v.length - 2]); ys.push(v[v.length - 1]); }
  }
  return { part: shape.part, path: new Path2D(d), x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}));

// Points on an even lattice inside one piece, in the logo's own units. The rows are centred in the piece,
// so every bar gets the same clean edge top and bottom.
const fill = (piece, gap, over, ctx) => {
  const rows = Math.max(1, Math.round(piece.h / (gap * 0.87))), cols = Math.max(1, Math.round(piece.w / gap));
  const out = [];
  for (let r = 0; r < rows; r++) {
    const y = piece.y + ((r + 0.5) * piece.h) / rows;
    for (let c = 0; c < cols - (r % 2); c++) {
      const x = piece.x + ((c + 0.5 + (r % 2) * 0.5) * piece.w) / cols;
      // A piece drawn later covers this one, so no dot is laid under it.
      if (ctx.isPointInPath(piece.path, x, y) && !over.some(o => ctx.isPointInPath(o.path, x, y))) out.push([x, y]);
    }
  }
  return out;
};

// state.out runs 0 to 1 while the picture lets go. still: no motion, so the finished mark is shown as it is.
export const loadingScene = ({ still = false } = {}) => {
  const state = { out: 0 };
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  return {
    state,
    palette: ['--ink', '--accent', '--pop', '--ink-3'],
    motes: '--loading-mote',
    breeze: 0.22,
    build(w, h, { low }) {
      seed = 7;
      const side = Math.min(w, h) / ROOM;
      const cx = w / 2, cy = h / 2;
      const scale = (side * 0.6) / BOX;
      const gap = low ? 1.5 : 1.02;
      const put = ([x, y]) => [cx + (x - BOX / 2) * scale, cy + (y - BOX / 2) * scale];
      const n = Math.floor(SEGMENTS * (low ? 7 : 12));

      const ctx = document.createElement('canvas').getContext('2d');
      const all = pieces();
      // Bars are numbered from the lowest up; all the wood is level 0.
      const bars = all.filter(p => p.part === 'leaf').sort((a, b) => b.y - a.y);
      const dots = all.flatMap((piece, i) => {
        const level = piece.part === 'leaf' ? 1 + Math.min(LEVELS - 2, bars.indexOf(piece)) : 0;
        return fill(piece, gap, all.slice(i + 1), ctx).map(p => ({ at: put(p), level, colour: piece.part === 'leaf' ? 1 : 0 }));
      });

      const count = dots.length * 2 + n;
      const states = [0, 1, 2].map(() => new Float32Array(count * 2));
      const look = new Float32Array(count * 4);
      const sway = new Float32Array(count);
      let i = 0;

      const add = (home, group, colour, size, alpha) => {
        const a = Math.atan2(home[1] - cy, home[0] - cx);
        const far = Math.hypot(home[0] - cx, home[1] - cy);
        // It starts beyond the edge, a quarter turn round, so the dust curls in as it gathers.
        const from = a - 1.3 - rand() * 0.9;
        const r0 = side * (0.56 + rand() * 0.22);
        // It leaves straight outward, the outer points furthest.
        const r2 = far * 1.55 + side * (0.1 + rand() * 0.16);
        states[0][i * 2] = cx + Math.cos(from) * r0; states[0][i * 2 + 1] = cy + Math.sin(from) * r0;
        states[1][i * 2] = home[0]; states[1][i * 2 + 1] = home[1];
        states[2][i * 2] = cx + Math.cos(a + 0.25) * r2; states[2][i * 2 + 1] = cy + Math.sin(a + 0.25) * r2;
        look[i * 4] = size; look[i * 4 + 1] = colour; look[i * 4 + 2] = alpha; look[i * 4 + 3] = group;
        sway[i] = 0.16 + rand() * 0.12;
        i++;
      };

      dots.forEach(d => add(d.at, BODY + d.level, d.colour, 1, 0.95));
      // The same dots again in the pop colour, drawn on top, so a level can light up without changing colour by hand.
      dots.forEach(d => add(d.at, GLOW + d.level, 2, 1.12, 1));
      const radius = side * 0.43;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 - Math.PI / 2;
        add([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius], RING + Math.floor((k / n) * SEGMENTS), 2, 0.86, 0.9);
      }
      return { n: count, states, look, sway, crown: { x: cx, y: cy - side * 0.04, r: side * 0.3 } };
    },
    progress(t, set) {
      if (still) {
        for (let g = 0; g < RING + SEGMENTS; g++) { set.phase(g, 1); set.lit(g, g >= RING ? 0.3 : g >= GLOW ? 0 : 1); }
        return;
      }
      const out = state.out;
      const u = t < START ? -1 : ((t - START) % LAP) / LAP;
      const gather = (delay) => ease((t - delay) / 0.8) + out;
      for (let k = 0; k < LEVELS; k++) {
        // The mark is built from the ground up, and lit in the same order.
        const light = u < 0 ? 0 : bump(u * 5.2 - k * 0.95);
        set.phase(BODY + k, gather(k * 0.1)); set.lit(BODY + k, 1);
        set.phase(GLOW + k, gather(k * 0.1)); set.lit(GLOW + k, light * (1 - out));
      }
      for (let s = 0; s < SEGMENTS; s++) {
        // The light's tail trails behind its head as it goes round.
        const behind = u < 0 ? 1 : (u - s / SEGMENTS + 1) % 1;
        const tail = Math.max(0, 1 - behind / 0.42) ** 2;
        set.phase(RING + s, gather(0.05 + (s / SEGMENTS) * 0.3));
        set.lit(RING + s, (0.16 + 0.84 * tail) * (1 - out));
      }
    },
  };
};
