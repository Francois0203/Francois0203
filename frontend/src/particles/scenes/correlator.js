// A telescope array and its correlator: a row of dishes each sends a stream of signal down to one node, which joins
// them into a single beam that lands as one picture. Parts form in turn as progress goes 0 to 1.
// words: { dishes, correlator, beam } are the labels, real text laid over by the window.
import { pack, ring, scatter, seeded, smooth, SIZE } from '../shapes';
import { gapFor, glyph } from '../icons';

export const correlatorScene = ({ dishes = '', correlator = '', beam = '' }, narrow = false) => {
  const count = narrow ? 3 : 4;
  const dishSpot = (i) => [0.1 + ((i + 0.5) / count) * 0.8, 0.2];
  const node = [0.5, 0.6];
  const out = [0.5, 0.88];
  const SIGNAL = count, NODE = count * 2, BEAM = NODE + 1, OUT = NODE + 2;

  return {
    palette: ['--accent', '--earth', '--info'],
    breeze: 0.25,
    aspect: narrow ? '4 / 4.7' : '4 / 3.3',
    labels: [
      dishes && { text: dishes, x: 0.5, y: 0.055, align: 'center', wide: 0.9, from: 0, over: 0.2, floor: 0.45 },
      correlator && { text: correlator, x: node[0] + (narrow ? 0.16 : 0.11), y: node[1], align: 'start', wide: narrow ? 0.3 : 0.36, from: 0.45, over: 0.2, floor: 0.4 },
      beam && { text: beam, x: out[0] + (narrow ? 0.16 : 0.11), y: out[1], align: 'start', wide: narrow ? 0.3 : 0.36, from: 0.78, over: 0.2, floor: 0.4 },
    ].filter(Boolean),
    build(w, h, { low }) {
      const rand = seeded(79);
      const gap = gapFor(low);
      const size = Math.min(((w * 0.8) / count) * 0.6, h * 0.2, 60);
      const r = Math.min(w * 0.055, h * 0.06);
      const chip = r * 2.6;
      const [nx, ny] = [node[0] * w, node[1] * h];
      const [ox, oy] = [out[0] * w, out[1] * h];
      const list = [];
      const add = (points, group, colour, dot = SIZE.base, alpha = 0.95, sway = 0.2) => points.forEach((to) => {
        const [loose] = scatter(to[0], to[1], size * 0.8, size * 0.6, 1, rand);
        list.push({ at: [loose, to, to], group, colour, size: dot, alpha, sway });
      });
      const stream = (a, b, c, group, colour, n, wide) => {
        for (let j = 0; j < n; j++) {
          const off = () => (rand() - 0.5) * wide;
          list.push({ at: [[a[0] + off(), a[1]], [b[0] + off(), b[1] + off()], [c[0] + off(), c[1]]], group, colour, size: SIZE.fine, alpha: 0.85, sway: 0.1 });
        }
      };
      for (let i = 0; i < count; i++) {
        const [cx, cy] = [dishSpot(i)[0] * w, dishSpot(i)[1] * h];
        // Each dish leans a little its own way, like a real field of them.
        const dish = glyph('dish', cx, cy, size, { gap, turn: ((i % 2 ? 1 : -1) * (3 + i * 2) * Math.PI) / 180 });
        add(dish.body, i, 0);
        add(dish.detail, i, 1);
        // Its signal runs straight down, then turns in to the node.
        const base = [cx, cy + size * 0.62];
        const far = (ny - base[1]) + Math.abs(nx - cx) * 0.5;
        stream(base, [cx, (base[1] + ny) / 2], [nx, ny - chip * 0.6], SIGNAL + i, 2, Math.round(far / (gap * 2.2)), 3.2);
      }
      const core = glyph('chip', nx, ny, chip, { gap });
      add(core.body, NODE, 1);
      add(core.detail, NODE, 0);
      // One beam: every signal in a single thick stream.
      const star = r * 2.3;
      stream([nx, ny + chip * 0.6], [nx, (ny + oy) / 2], [ox, oy - star * 0.62], BEAM, 1, Math.round((oy - ny - chip * 0.6 - star * 0.62) / (gap * 0.75)), 4);
      // What comes out: one sharp source, with a faint ring of light around it.
      add(glyph('star', ox, oy, star, { gap }).body, OUT, 1);
      add(ring(ox, oy, star * 0.78, Math.round((star * 4.9) / (gap * 1.5)), rand, 0.03), OUT, 2, SIZE.fine, 0.6);
      return pack(list, 3);
    },
    progress(p, set) {
      const form = (g, from, over) => { const f = smooth((p - from) / over); set.phase(g, f); set.lit(g, 0.16 + 0.84 * f); };
      for (let i = 0; i < count; i++) {
        form(i, 0.02 + 0.07 * i, 0.22);
        set.flow(SIGNAL + i, 0.3);
        set.lit(SIGNAL + i, smooth((p - 0.26 - 0.05 * i) / 0.16));
      }
      form(NODE, 0.44, 0.2);
      set.flow(BEAM, 0.45);
      set.lit(BEAM, smooth((p - 0.64) / 0.14));
      form(OUT, 0.76, 0.2);
    },
  };
};
