// Skills as particles: each name is first written out in particles, then gathers into a node on a small graph
// around one hub. names: [text, ...]. Once the words have gathered, real text labels take over from them.
import { disc, fromText, line, pack, ring, seeded, smooth } from '../shapes';

export const skillsScene = (names, narrow = false) => {
  const words = names.slice(0, narrow ? 6 : 8);
  const count = words.length;
  const EDGES = count;
  const HUB = count + 1;
  // Nodes sit on an oval around the hub, starting at the top.
  const node = (i) => {
    const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
    return [0.5 + Math.cos(a) * (narrow ? 0.3 : 0.36), 0.47 + Math.sin(a) * (narrow ? 0.34 : 0.3)];
  };

  return {
    palette: ['--accent', '--earth', '--ink-3', '--tree-leaf-6'],
    breeze: 0.3,
    aspect: narrow ? '4 / 5' : '16 / 8.6',
    labels: words.map((text, i) => ({ text, x: node(i)[0], y: node(i)[1] + (narrow ? 0.06 : 0.085), align: 'center', from: 0.8 + 0.01 * i, over: 0.12, floor: 0 })),
    build(w, h, { low }) {
      const rand = seeded(23);
      const k = low ? 0.5 : 1;
      const hub = [w * 0.5, h * 0.47];
      const cols = narrow ? 1 : 2;
      const rows = Math.ceil(count / cols);
      const r = Math.min(w, h) * (narrow ? 0.045 : 0.05);
      const list = [];
      words.forEach((word, i) => {
        const text = fromText(word, Math.round(Math.min(420, Math.max(190, word.length * 34)) * k), rand);
        // Each word fits its own cell of a simple table.
        const cellW = w / cols, cellH = (h * 0.9) / rows;
        const wide = Math.min(cellW * 0.78, (cellH * 0.62) / text.height, word.length * 24);
        const left = (i % cols) * cellW + (cellW - wide) / 2;
        const top = h * 0.05 + Math.floor(i / cols) * cellH + (cellH - wide * text.height) / 2;
        const [nx, ny] = [node(i)[0] * w, node(i)[1] * h];
        const home = [...ring(nx, ny, r, Math.ceil(text.points.length * 0.55), rand, 0.14), ...disc(nx, ny, r * 0.62, text.points.length, rand)];
        text.points.forEach(([x, y], j) => {
          list.push({ at: [disc(hub[0], hub[1], r * 0.9, 1, rand)[0], [left + x * wide, top + y * wide], home[j]], group: i, colour: i % 2 ? 1 : 0, size: 1.55, alpha: 0.92, sway: 0.22 });
        });
        line(hub[0], hub[1], nx, ny, Math.round(30 * k), rand, 2).forEach((to) => {
          list.push({ at: [hub, hub, to], group: EDGES, colour: 2, size: 1.2, alpha: 0.7, sway: 0.3 });
        });
      });
      disc(hub[0], hub[1], r * 1.15, Math.round(150 * k), rand).forEach((to) => list.push({ at: [to], group: HUB, colour: 3, size: 1.7, alpha: 0.85, sway: 0.35 }));
      return { ...pack(list, 3), unit: Math.max(0.85, Math.min(1.2, w / 620)) };
    },
    progress(p, set) {
      for (let g = 0; g < count; g++) {
        const written = smooth((p - 0.035 * g) / 0.28);
        const gathered = smooth((p - 0.56 - 0.02 * g) / 0.28);
        set.phase(g, written + gathered);
        set.lit(g, 0.25 + 0.75 * written);
      }
      const joined = smooth((p - 0.66) / 0.3);
      set.phase(EDGES, 1 + joined);
      set.lit(EDGES, joined);
      // The hub stays faint under the words and comes up as they gather around it.
      set.lit(HUB, 0.12 + 0.88 * smooth((p - 0.56) / 0.3));
    },
  };
};
