// A pipeline: one particle icon per stage (a commit graph, a box, a flask, a shield, a rocket), joined by streams
// that flow from each stage to the next, ending in a tick. Stages form one after another as progress goes 0 to 1.
// stages: [name or { name, kind }, ...]. done: the label under the tick. Labels are real text, laid over by the window.
import { pack, scatter, seeded, smooth, SIZE } from '../shapes';
import { gapFor, glyph } from '../icons';

const KINDS = ['commit', 'build', 'test', 'scan', 'deploy'];
// The icon each kind of stage is drawn with.
const ICON = { commit: 'commit', build: 'pod', test: 'flask', scan: 'shield', deploy: 'rocket' };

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
    palette: ['--accent', '--tree-leaf-4', '--ink-3', '--ok', '--second'],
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
      const gap = gapFor(low);
      const size = narrow ? Math.min(w * 0.2, (h / spots) * 0.62, 52) : Math.min((w / spots) * 0.56, h * 0.5, 56);
      const list = [];
      const centre = (i) => [spot(i)[0] * w, spot(i)[1] * h];
      const add = (points, group, colour, dot = SIZE.base) => points.forEach((to) => {
        // Before a stage forms, its particles hang as loose dust around where it will be.
        const [loose] = scatter(to[0], to[1], size * 0.75, size * 0.65, 1, rand);
        list.push({ at: [loose, to], group, colour, size: dot, alpha: 0.95, sway: 0.22 });
      });
      steps.forEach((step, i) => {
        const icon = glyph(ICON[step.kind] ?? ICON.build, ...centre(i), size, { gap });
        add(icon.body, i, 0);
        add(icon.detail, i, 4);
      });
      const tick = glyph('done', ...centre(count), size, { gap });
      add(tick.body, TICK_GROUP, 3);
      add(tick.detail, TICK_GROUP, 3, SIZE.bold);
      // The streams between stages: each particle runs from one stage to the next, again and again.
      for (let i = 0; i < count; i++) {
        const [ax, ay] = centre(i), [bx, by] = centre(i + 1);
        const dx = narrow ? 0 : size * 0.62, dy = narrow ? size * 0.62 : 0;
        const far = Math.hypot(bx - ax, by - ay) - size * 1.24;
        for (let j = 0; j < Math.round(far / (gap * 1.1)); j++) {
          const off = (rand() - 0.5) * 3;
          list.push({ at: [[ax + dx + (narrow ? off : 0), ay + dy + (narrow ? 0 : off)], [bx - dx + (narrow ? off : 0), by - dy + (narrow ? 0 : off)]], group: stream(i), colour: 2, size: SIZE.fine, alpha: 0.85, sway: 0.1 });
        }
      }
      return pack(list, 2);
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
