// A pipeline: one ring of particles per stage, joined by lines, ending in a tick. Stages form one after another
// as progress goes from 0 to 1. stages: [name, ...]. Labels are real text, laid over the canvas by the window.
import { disc, fromPath, line, pack, ring, scatter, seeded, smooth } from '../shapes';

const TICK = 'M2 11 L8.5 17.5 L20 4';

export const pipelineScene = (stages, narrow = false) => {
  const count = Math.min(stages.length, 7);
  // Where each stage sits, as shares of the canvas. Narrow screens stack the stages.
  const spot = (i) => (narrow ? [0.2, (i + 0.5) / count] : [(i + 0.5) / count, 0.42]);
  const span = count + 1.4;

  return {
    palette: ['--accent', '--tree-leaf-6', '--ink-3', '--ok'],
    breeze: 0.35,
    aspect: narrow ? '4 / 5.4' : '16 / 6.2',
    labels: stages.slice(0, count).map((text, i) => ({
      text,
      x: narrow ? 0.4 : spot(i)[0],
      y: narrow ? spot(i)[1] : 0.84,
      align: narrow ? 'start' : 'center',
      from: i / span, over: 1.4 / span, floor: 0.4,
    })),
    build(w, h, { low }) {
      const rand = seeded(11);
      const k = low ? 0.5 : 1;
      const r = narrow ? Math.min(w * 0.11, (h / count) * 0.34) : Math.min((w / count) * 0.3, h * 0.28);
      const list = [];
      const add = (points, look) => points.forEach((to) => {
        // Before a stage forms, its particles hang as loose dust around where it will be.
        const [loose] = scatter(to[0], to[1], r * 2.6, r * 2.2, 1, rand);
        list.push({ at: [loose, to], ...look });
      });
      for (let i = 0; i < count; i++) {
        const [cx, cy] = [spot(i)[0] * w, spot(i)[1] * h];
        const last = i === count - 1;
        add(ring(cx, cy, r, Math.round(110 * k), rand, 0.1), { group: i, colour: 0, size: 1.9, alpha: 0.95, sway: 0.25 });
        add(ring(cx, cy, r * 0.8, Math.round(46 * k), rand, 0.16), { group: i, colour: 1, size: 1.3, alpha: 0.6, sway: 0.4 });
        if (!last) add(disc(cx, cy, r * 0.5, Math.round(46 * k), rand), { group: i, colour: 0, size: 1.4, alpha: 0.55, sway: 0.5 });
        if (i > 0) {
          const [bx, by] = [spot(i - 1)[0] * w, spot(i - 1)[1] * h];
          const dx = narrow ? 0 : r * 1.25, dy = narrow ? r * 1.25 : 0;
          add(line(bx + dx, by + dy, cx - dx, cy - dy, Math.round(34 * k), rand, 2), { group: i, colour: 2, size: 1.3, alpha: 0.75, sway: 0.3 });
        }
        // The last stage is closed by a tick, which is its own group so it lands after the ring.
        if (last) add(fromPath(TICK, Math.round(80 * k), [22, 22]).map(([x, y]) => [cx + (x - 0.5) * r * 1.05, cy + (y - 0.5) * r * 1.05]), { group: count, colour: 3, size: 2.3, alpha: 1, sway: 0.15 });
      }
      return { ...pack(list, 2), unit: Math.max(0.85, Math.min(1.2, w / 620)) };
    },
    progress(p, set) {
      for (let g = 0; g <= count; g++) {
        const f = smooth((p * span - g) / 1.4);
        set.phase(g, f);
        set.lit(g, 0.16 + 0.84 * f);
      }
    },
  };
};
