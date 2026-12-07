// A telescope array and its correlator: a row of dishes each sends a stream of signal down to one node, which joins
// them into a single beam that lands as one picture. Parts form in turn as progress goes 0 to 1.
// words: { dishes, correlator, beam } are the labels, real text laid over by the window.
import { disc, pack, ring, scatter, seeded, smooth } from '../shapes';
import { frame, icon } from './draw';

const BOWL = 'M3.5 6.5 Q12 20 20.5 6.5';
const FEED = 'M7.6 11.4 L12 4.6 L16.4 11.4';
const MOUNT = 'M12 13.4 V20.4 M8 20.6 H16';

export const correlatorScene = ({ dishes = '', correlator = '', beam = '' }, narrow = false) => {
  const count = narrow ? 3 : 4;
  const dishSpot = (i) => [0.1 + ((i + 0.5) / count) * 0.8, 0.2];
  const node = [0.5, 0.6];
  const out = [0.5, 0.88];
  const SIGNAL = count, NODE = count * 2, BEAM = NODE + 1, OUT = NODE + 2;

  return {
    palette: ['--accent', '--earth', '--info', '--tree-leaf-6', '--ink-3'],
    breeze: 0.25,
    aspect: narrow ? '4 / 4.7' : '4 / 3.3',
    labels: [
      dishes && { text: dishes, x: 0.5, y: 0.055, align: 'center', wide: 0.9, from: 0, over: 0.2, floor: 0.45 },
      correlator && { text: correlator, x: node[0] + (narrow ? 0.16 : 0.11), y: node[1], align: 'start', wide: narrow ? 0.3 : 0.36, from: 0.45, over: 0.2, floor: 0.4 },
      beam && { text: beam, x: out[0] + (narrow ? 0.16 : 0.11), y: out[1], align: 'start', wide: narrow ? 0.3 : 0.36, from: 0.78, over: 0.2, floor: 0.4 },
    ].filter(Boolean),
    build(w, h, { low }) {
      const rand = seeded(79);
      const k = low ? 0.55 : 1;
      const size = Math.min((w * 0.8) / count * 0.74, h * 0.24);
      const r = Math.min(w * 0.055, h * 0.06);
      const [nx, ny] = [node[0] * w, node[1] * h];
      const [ox, oy] = [out[0] * w, out[1] * h];
      const list = [];
      const add = (points, group, colour, dot, alpha, sway = 0.25) => points.forEach((to) => {
        const [loose] = scatter(to[0], to[1], size * 0.8, size * 0.6, 1, rand);
        list.push({ at: [loose, to, to], group, colour, size: dot, alpha, sway });
      });
      for (let i = 0; i < count; i++) {
        const [cx, cy] = [dishSpot(i)[0] * w, dishSpot(i)[1] * h];
        // Each dish leans a little its own way, like a real field of them.
        const lean = ((i % 2 ? 1 : -1) * (5 + i * 2) * Math.PI) / 180;
        const turn = ([x, y]) => { const dx = x - cx, dy = y - (cy + size * 0.06); return [cx + dx * Math.cos(lean) - dy * Math.sin(lean), cy + size * 0.06 + dx * Math.sin(lean) + dy * Math.cos(lean)]; };
        add(icon(BOWL, 84 * k, cx, cy, size).map(turn), i, 0, 1.8, 0.95);
        add(icon(FEED, 44 * k, cx, cy, size).map(turn), i, 3, 1.4, 0.85);
        add(disc(...turn([cx, cy - size * 0.31]), size * 0.045, 12 * k, rand), i, 1, 1.6, 1);
        add(icon(MOUNT, 44 * k, cx, cy, size), i, 0, 1.6, 0.9);
        // Its signal runs straight down, then turns in to the node.
        const base = [cx, cy + size * 0.42];
        const bend = [cx, (base[1] + ny) / 2];
        for (let j = 0; j < Math.round(34 * k); j++) {
          const off = () => (rand() - 0.5) * 3.6;
          list.push({ at: [[base[0] + off(), base[1]], [bend[0] + off(), bend[1] + off()], [nx + off(), ny - r * 1.2]], group: SIGNAL + i, colour: 2, size: 1.4, alpha: 0.85, sway: 0.1 });
        }
      }
      // The correlator: a chip with a grid of cells.
      add(frame(nx - r * 1.3, ny - r * 1.3, r * 2.6, r * 2.6, r * 0.5, Math.round(110 * k)), NODE, 1, 1.9, 0.95);
      for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) add(disc(nx + gx * r * 0.62, ny + gy * r * 0.62, r * 0.14, 7 * k, rand), NODE, 1, 1.4, 0.85, 0.35);
      // One beam: every signal in a single thick stream.
      for (let j = 0; j < Math.round(70 * k); j++) {
        const off = () => (rand() - 0.5) * 7;
        list.push({ at: [[nx + off(), ny + r * 1.4], [nx + off(), (ny + oy) / 2], [ox + off(), oy - r * 1.5]], group: BEAM, colour: 1, size: 1.5, alpha: 0.9, sway: 0.1 });
      }
      // What comes out: one sharp source with rings around it.
      add(disc(ox, oy, r * 0.34, 30 * k, rand), OUT, 1, 1.7, 1);
      add(ring(ox, oy, r * 0.85, 46 * k, rand, 0.06), OUT, 2, 1.5, 0.85);
      add(ring(ox, oy, r * 1.4, 70 * k, rand, 0.05), OUT, 2, 1.3, 0.55);
      return { ...pack(list, 3), unit: Math.max(0.85, Math.min(1.15, w / 480)) };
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
