// A pipeline: one particle icon per stage (a commit graph, a box, a flask, a shield, a rocket), joined by streams
// that flow from each stage to the next, ending in a tick. Stages form one after another as progress goes 0 to 1.
// stages: [name or { name, kind }, ...]. done: the label under the tick. Labels are real text, laid over by the window.
import { disc, pack, ring, scatter, seeded, smooth } from '../shapes';
import { fill, icon } from './draw';

const TICK = 'M4.5 12.5 L10 18 L19.5 6.5';
const KINDS = ['commit', 'build', 'test', 'scan', 'deploy'];

// Each icon is a list of parts: [points, colour slot, dot size, strength]. s is the icon's width in pixels.
const ICONS = {
  // Two commits on the main line, and a branch with a commit of its own.
  commit: (cx, cy, s, k, rand) => [
    [icon('M7.5 8 V16', 30 * k, cx, cy, s), 0, 1.6, 0.95],
    [icon('M16.5 11.5 C16.5 15.5 7.5 12.5 7.5 16', 48 * k, cx, cy, s), 0, 1.6, 0.95],
    ...[[7.5, 5, 0], [7.5, 19, 0], [16.5, 8.5, 1]].flatMap(([x, y, c]) => {
      const [px, py] = [cx + (x / 24 - 0.5) * s, cy + (y / 24 - 0.5) * s];
      return [[ring(px, py, s * 0.125, 34 * k, rand, 0.08), c, 1.8, 1], [disc(px, py, s * 0.06, 14 * k, rand), c, 1.4, 0.8]];
    }),
  ],
  // A sealed box: the thing a build makes.
  build: (cx, cy, s, k, rand) => [
    [icon('M12 2.5 L20.5 7.2 V16.8 L12 21.5 L3.5 16.8 V7.2 Z', 120 * k, cx, cy, s), 0, 1.7, 0.95],
    [icon('M3.5 7.2 L12 12 L20.5 7.2 M12 12 V21.5', 62 * k, cx, cy, s), 0, 1.5, 0.9],
    [fill([[12, 3.6], [19.2, 7.2], [12, 11], [4.8, 7.2]], 54 * k, cx, cy, s, rand), 1, 1.3, 0.6],
  ],
  // A flask, half full, with two bubbles rising.
  test: (cx, cy, s, k, rand) => [
    [icon('M8.6 3 H15.4 M10.3 3 V9.6 L4.9 19 Q4 21.2 6.4 21.2 H17.6 Q20 21.2 19.1 19 L13.7 9.6 V3', 150 * k, cx, cy, s), 0, 1.7, 0.95],
    [fill([[8, 14.4], [16, 14.4], [18.1, 19.2], [17.4, 20.2], [6.6, 20.2], [5.9, 19.2]], 70 * k, cx, cy, s, rand), 1, 1.4, 0.7],
    [ring(cx - s * 0.02, cy - s * 0.02, s * 0.035, 10 * k, rand, 0.1), 1, 1.3, 0.85],
    [ring(cx + s * 0.03, cy - s * 0.17, s * 0.028, 8 * k, rand, 0.1), 1, 1.3, 0.85],
  ],
  // A shield with a keyhole.
  scan: (cx, cy, s, k, rand) => [
    [icon('M12 2.5 L20 5.5 V11.5 C20 16.5 16.5 20 12 21.5 C7.5 20 4 16.5 4 11.5 V5.5 Z', 150 * k, cx, cy, s), 0, 1.7, 0.95],
    [ring(cx, cy - s * 0.07, s * 0.085, 26 * k, rand, 0.1), 1, 1.6, 0.95],
    [icon('M12 12.4 V16.6', 14 * k, cx, cy, s), 1, 1.7, 0.95],
  ],
  // A rocket on its way up, with a warm flame under it.
  deploy: (cx, cy, s, k, rand) => [
    [icon('M12 2 C15.6 5.4 16.2 10.6 15 15.6 H9 C7.8 10.6 8.4 5.4 12 2 Z', 120 * k, cx, cy, s), 0, 1.7, 0.95],
    [icon('M8.6 11.4 L5.2 16.4 L9 15.6 M15.4 11.4 L18.8 16.4 L15 15.6', 46 * k, cx, cy, s), 0, 1.6, 0.9],
    [ring(cx, cy - s * 0.15, s * 0.062, 20 * k, rand, 0.1), 1, 1.5, 0.95],
    [fill([[10, 16.6], [14, 16.6], [12.9, 20], [12, 22.4], [11.1, 20]], 44 * k, cx, cy, s, rand), 4, 1.5, 0.85],
  ],
};

export const pipelineScene = (stages, narrow = false, done = '') => {
  const steps = stages.slice(0, 6).map((stage, i) => (typeof stage === 'string' ? { name: stage, kind: KINDS[i % KINDS.length] } : stage));
  const count = steps.length;
  // The tick has a place of its own after the last stage.
  const spots = count + 1;
  const TICK_GROUP = count;
  const stream = (i) => spots + i;
  // Where each stage sits, as shares of the canvas. Narrow screens stack the stages.
  const spot = (i) => (narrow ? [0.2, (i + 0.5) / spots] : [(i + 0.5) / spots, 0.42]);
  const span = spots + 0.4;

  return {
    palette: ['--accent', '--tree-leaf-6', '--ink-3', '--ok', '--earth'],
    breeze: 0.3,
    aspect: narrow ? '4 / 6.2' : '16 / 6.4',
    labels: [...steps.map(s => s.name), done].map((text, i) => ({
      text,
      x: narrow ? 0.4 : spot(i)[0],
      y: narrow ? spot(i)[1] : 0.85,
      align: narrow ? 'start' : 'center',
      wide: narrow ? 0.56 : 0.94 / spots,
      from: i / span, over: 1.4 / span, floor: 0.4,
    })).filter(item => item.text),
    build(w, h, { low }) {
      const rand = seeded(11);
      const k = low ? 0.55 : 1;
      const r = narrow ? Math.min(w * 0.12, (h / spots) * 0.36) : Math.min((w / spots) * 0.34, h * 0.3);
      const list = [];
      const centre = (i) => [spot(i)[0] * w, spot(i)[1] * h];
      const add = (points, group, colour, size, alpha, sway = 0.25) => points.forEach((to) => {
        // Before a stage forms, its particles hang as loose dust around where it will be.
        const [loose] = scatter(to[0], to[1], r * 1.5, r * 1.3, 1, rand);
        list.push({ at: [loose, to], group, colour, size, alpha, sway });
      });
      steps.forEach((step, i) => {
        const [cx, cy] = centre(i);
        const parts = (ICONS[step.kind] ?? ICONS.build)(cx, cy, r * 2, k, rand);
        parts.forEach(([points, colour, size, alpha]) => add(points, i, colour, size, alpha));
      });
      const [tx, ty] = centre(count);
      add(ring(tx, ty, r * 0.95, Math.round(120 * k), rand, 0.08), TICK_GROUP, 3, 1.8, 0.95);
      add(icon(TICK, Math.round(90 * k), tx, ty, r * 1.5), TICK_GROUP, 3, 2.2, 1, 0.15);
      // The streams between stages: each particle runs from one stage to the next, again and again.
      for (let i = 0; i < count; i++) {
        const [ax, ay] = centre(i), [bx, by] = centre(i + 1);
        const dx = narrow ? 0 : r * 1.12, dy = narrow ? r * 1.12 : 0;
        for (let j = 0; j < Math.round(30 * k); j++) {
          const off = (rand() - 0.5) * 3.2;
          list.push({ at: [[ax + dx + (narrow ? off : 0), ay + dy + (narrow ? 0 : off)], [bx - dx + (narrow ? off : 0), by - dy + (narrow ? 0 : off)]], group: stream(i), colour: 2, size: 1.35, alpha: 0.85, sway: 0.1 });
        }
      }
      return { ...pack(list, 2), unit: Math.max(0.85, Math.min(1.2, w / 620)) };
    },
    progress(p, set) {
      for (let g = 0; g < spots; g++) {
        const f = smooth((p * span - g) / 1.4);
        set.phase(g, f);
        set.lit(g, 0.16 + 0.84 * f);
        // A stream starts to flow once the stage it leaves has formed.
        if (g < count) { set.flow(stream(g), 0.42); set.lit(stream(g), smooth((p * span - g - 0.9) / 0.8)); }
      }
    },
  };
};
