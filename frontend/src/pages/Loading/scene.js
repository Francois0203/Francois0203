// The loading picture as a particle scene: dust drifts in and settles into the logo, a tree that is also a deploy graph.
// Its three nodes then light up one after another, like build, test and deploy, while a soft light circles the ring.
import { SHAPES } from '../../components/Logo/mark';

// The canvas is this much wider than the box the page keeps for it, so the dust has room to come in from outside.
export const ROOM = 1.6;
const BOX = 64;
const NODES = [[11.5, 25.5], [32, 11], [53, 22.5]];
const SEGMENTS = 24;
const WOOD = 0, NODE = 1, GLOW = 4, RING = 7;
const START = 0.9;
const LAP = 2.3;

const ease = (v) => { const t = Math.min(1, Math.max(0, v)); return 1 - (1 - t) ** 3; };
// A node's light: quick on, held, then a slower fade.
const bump = (x) => (x < 0 ? 0 : x < 0.22 ? x / 0.22 : x < 1 ? 1 : x < 1.7 ? 1 - (x - 1) / 0.7 : 0);

// Points on an even lattice inside a logo shape, in the logo's own units.
const fill = (d, gap) => {
  const ctx = document.createElement('canvas').getContext('2d');
  const path = new Path2D(d);
  const out = [];
  let odd = false;
  for (let y = gap / 2; y < BOX; y += gap * 0.87) {
    for (let x = (odd ? gap : gap / 2); x < BOX; x += gap) if (ctx.isPointInPath(path, x, y)) out.push([x, y]);
    odd = !odd;
  }
  return out;
};

const nearest = ([x, y]) => NODES.reduce((best, [nx, ny], i) => (Math.hypot(x - nx, y - ny) < Math.hypot(x - NODES[best][0], y - NODES[best][1]) ? i : best), 0);

// state.out runs 0 to 1 while the picture lets go. still: no motion, so the finished mark is shown as it is.
export const loadingScene = ({ still = false } = {}) => {
  const state = { out: 0 };
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  return {
    state,
    palette: ['--ink', '--accent', '--pop', '--ink-3'],
    motes: '--tree-mote',
    breeze: 0.22,
    build(w, h, { low }) {
      seed = 7;
      const side = Math.min(w, h) / ROOM;
      const cx = w / 2, cy = h / 2;
      const scale = (side * 0.54) / BOX;
      const gap = low ? 1.5 : 1.02;
      const put = ([x, y]) => [cx + (x - BOX / 2) * scale, cy + (y - BOX / 2 - 2) * scale];
      const n = Math.floor(SEGMENTS * (low ? 7 : 12));
      const wood = fill(SHAPES[0].d, gap);
      const leaves = fill(SHAPES[1].d, gap);
      const count = wood.length + leaves.length * 2 + n;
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

      wood.forEach(p => add(put(p), WOOD, 0, 1, 0.95));
      leaves.forEach(p => add(put(p), NODE + nearest(p), 1, 1, 0.95));
      // The same dots again in the pop colour, drawn on top, so a node can light up without changing colour by hand.
      leaves.forEach(p => add(put(p), GLOW + nearest(p), 2, 1.12, 1));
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
        set.lit(GLOW + 2, 1);
        return;
      }
      const out = state.out;
      const u = t < START ? -1 : ((t - START) % LAP) / LAP;
      const gather = (delay) => ease((t - delay) / 0.8) + out;
      set.phase(WOOD, gather(0)); set.lit(WOOD, 1);
      for (let k = 0; k < 3; k++) {
        const light = u < 0 ? 0 : bump(u * 4.1 - k * 0.95);
        set.phase(NODE + k, gather(0.12 + k * 0.1)); set.lit(NODE + k, 1);
        set.phase(GLOW + k, gather(0.12 + k * 0.1)); set.lit(GLOW + k, light * (1 - out));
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
