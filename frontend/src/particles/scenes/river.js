// A career as a river: it runs from the first entry at the top to the latest at the bottom, and every entry is a
// pool on it that fills and lights as progress goes 0 to 1. Longer entries make bigger pools.
// entries: [{ title, sub, kind: 'work' | 'study', months, current }], oldest first. Labels are real text.
import { disc, pack, ring, seeded, smooth } from '../shapes';

const MOST = 6;

export const riverScene = (all, narrow = false) => {
  const entries = all.slice(-MOST);
  const count = entries.length;
  const longest = Math.max(1, ...entries.map(e => e.months || 1));
  const open = entries.some(e => e.current);
  const TAIL = count * 2;
  const stream = (i) => count + i;
  const rowY = (i) => 0.07 + ((i + 0.5) / count) * 0.86;
  // The river wanders a little from side to side on its way down.
  const riverX = (y) => 0.17 + Math.sin(y * Math.PI * 2.6 + 0.6) * 0.035;
  const span = count + 0.4;

  return {
    palette: ['--accent', '--earth', '--info', '--tree-leaf-6'],
    breeze: 0.3,
    aspect: narrow ? `4 / ${(0.9 + count * 0.8).toFixed(2)}` : `4 / ${(0.7 + count * 0.56).toFixed(2)}`,
    labels: entries.map((entry, i) => ({
      text: entry.title, sub: entry.sub,
      x: 0.36, y: rowY(i), align: 'start', wide: 0.6,
      from: i / span, over: 1.4 / span, floor: 0.45,
    })),
    build(w, h, { low }) {
      const rand = seeded(31);
      const k = low ? 0.55 : 1;
      const pitch = (h * 0.86) / count;
      const big = Math.min(w * 0.11, pitch * 0.4);
      const at = (y) => [riverX(y) * w, y * h];
      const list = [];
      entries.forEach((entry, i) => {
        const [cx, cy] = at(rowY(i));
        const r = big * (0.55 + 0.45 * Math.sqrt((entry.months || 1) / longest));
        const colour = entry.kind === 'study' ? 1 : 0;
        // Before a pool fills, its water is still strung out along the river.
        const loose = () => { const y = rowY(i) + (rand() - 0.5) * (0.8 / count); return [riverX(y) * w + (rand() - 0.5) * 5, y * h]; };
        ring(cx, cy, r, Math.round(r * 4.2 * k), rand, 0.07).forEach(to => list.push({ at: [loose(), to, to], group: i, colour, size: 1.8, alpha: 0.95, sway: 0.2 }));
        disc(cx, cy, r * 0.82, Math.round(r * r * 0.34 * k), rand).forEach(to => list.push({ at: [loose(), to, to], group: i, colour, size: 1.45, alpha: 0.6, sway: 0.4 }));
        // The stretch of river that runs into this pool, bending through one point on the way.
        const from = i ? rowY(i - 1) : 0.02;
        const mid = (from + rowY(i)) / 2;
        for (let j = 0; j < Math.round(pitch * 0.42 * k); j++) {
          const off = () => (rand() - 0.5) * 6;
          const [ax, ay] = at(from), [mx, my] = at(mid);
          list.push({ at: [[ax + off(), ay], [mx + off(), my], [cx + off(), cy]], group: stream(i), colour: 2, size: 1.4, alpha: 0.8, sway: 0.1 });
        }
      });
      // A role that is still going keeps flowing off the bottom of the picture.
      if (open) {
        const from = rowY(count - 1);
        for (let j = 0; j < Math.round(pitch * 0.3 * k); j++) {
          const off = () => (rand() - 0.5) * 6;
          const [ax, ay] = at(from), [mx, my] = at((from + 1) / 2), [bx, by] = at(1.02);
          list.push({ at: [[ax + off(), ay], [mx + off(), my], [bx + off(), by]], group: TAIL, colour: 2, size: 1.4, alpha: 0.8, sway: 0.1 });
        }
      }
      return { ...pack(list, 3), unit: Math.max(0.85, Math.min(1.15, w / 460)) };
    },
    progress(p, set) {
      for (let g = 0; g < count; g++) {
        const f = smooth((p * span - g) / 1.4);
        set.phase(g, f);
        set.lit(g, 0.18 + 0.82 * f);
        set.flow(stream(g), 0.3);
        set.lit(stream(g), 0.12 + 0.88 * smooth((p * span - g + 0.5) / 1.2));
      }
      set.flow(TAIL, 0.3);
      set.lit(TAIL, smooth((p - 0.86) / 0.14));
    },
  };
};
