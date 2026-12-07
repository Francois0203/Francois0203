// A career as a river: it runs from the first entry at the top to the latest at the bottom, and every entry is an
// icon on it that forms and lights as progress goes 0 to 1: a briefcase for a role, a cap for a degree.
// entries: [{ title, sub, kind: 'work' | 'study', months, current }], oldest first. Labels are real text.
import { pack, seeded, smooth, SIZE } from '../shapes';
import { gapFor, glyph } from '../icons';

const MOST = 6;

export const riverScene = (all, narrow = false) => {
  const entries = all.slice(-MOST);
  const count = entries.length;
  const open = entries.some(e => e.current);
  const TAIL = count * 2;
  const stream = (i) => count + i;
  const rowY = (i) => 0.07 + ((i + 0.5) / count) * 0.86;
  // The river wanders a little from side to side on its way down.
  const riverX = (y) => 0.17 + Math.sin(y * Math.PI * 2.6 + 0.6) * 0.035;
  const span = count + 0.4;

  return {
    palette: ['--accent', '--earth', '--info'],
    breeze: 0.3,
    aspect: narrow ? `4 / ${(0.9 + count * 0.8).toFixed(2)}` : `4 / ${(0.7 + count * 0.56).toFixed(2)}`,
    labels: entries.map((entry, i) => ({
      text: entry.title, sub: entry.sub,
      x: 0.36, y: rowY(i), align: 'start', wide: 0.6,
      from: i / span, over: 1.4 / span, floor: 0.45,
    })),
    build(w, h, { low }) {
      const rand = seeded(31);
      const gap = gapFor(low);
      const pitch = (h * 0.86) / count;
      const size = Math.min(w * 0.16, pitch * 0.6, 48);
      const at = (y) => [riverX(y) * w, y * h];
      // The river runs up to each icon and starts again under it, so the water never crosses the drawing.
      const lip = (size * 0.62) / h;
      const list = [];
      entries.forEach((entry, i) => {
        const [cx, cy] = at(rowY(i));
        const study = entry.kind === 'study';
        // Before an icon forms, its dots are still strung out along the river.
        const loose = () => { const y = rowY(i) + (rand() - 0.5) * (0.8 / count); return [riverX(y) * w + (rand() - 0.5) * 5, y * h]; };
        const icon = glyph(study ? 'cap' : 'briefcase', cx, cy, size, { gap });
        icon.body.forEach(to => list.push({ at: [loose(), to, to], group: i, colour: study ? 1 : 0, size: SIZE.base, alpha: 0.95, sway: 0.2 }));
        icon.detail.forEach(to => list.push({ at: [loose(), to, to], group: i, colour: study ? 0 : 1, size: SIZE.base, alpha: 0.95, sway: 0.2 }));
        // The stretch of river that runs into this icon, bending through one point on the way.
        const from = i ? rowY(i - 1) + lip : 0.02;
        const to = rowY(i) - lip;
        for (let j = 0; j < Math.round(((to - from) * h) / (gap * 0.5)); j++) {
          const off = () => (rand() - 0.5) * 3.5;
          const [ax, ay] = at(from), [mx, my] = at((from + to) / 2), [bx, by] = at(to);
          list.push({ at: [[ax + off(), ay], [mx + off(), my], [bx + off(), by]], group: stream(i), colour: 2, size: SIZE.fine, alpha: 0.8, sway: 0.1 });
        }
      });
      // A role that is still going keeps flowing off the bottom of the picture.
      if (open) {
        const from = rowY(count - 1) + lip;
        for (let j = 0; j < Math.round(((1.02 - from) * h) / (gap * 0.5)); j++) {
          const off = () => (rand() - 0.5) * 3.5;
          const [ax, ay] = at(from), [mx, my] = at((from + 1) / 2), [bx, by] = at(1.02);
          list.push({ at: [[ax + off(), ay], [mx + off(), my], [bx + off(), by]], group: TAIL, colour: 2, size: SIZE.fine, alpha: 0.8, sway: 0.1 });
        }
      }
      return pack(list, 3);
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
