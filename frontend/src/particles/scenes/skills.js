// Skills as particles: each name is first written out in particles, then gathers into a node on a small graph
// around one hub. names: [text, ...]. Once the words have gathered, real text labels take over from them.
import { disc, fromText, line, pack, ring, seeded, smooth } from '../shapes';

const MOST = 12;

// Words placed left to right in rows of at most `width`, like text in a paragraph. Returns the rows of word indexes.
const wrap = (widths, gap, width) => {
  const rows = [[]];
  let used = 0;
  widths.forEach((wide, i) => {
    const row = rows[rows.length - 1];
    if (row.length && used + gap + wide > width) { rows.push([i]); used = wide; return; }
    used += (row.length ? gap : 0) + wide;
    row.push(i);
  });
  return rows;
};

export const skillsScene = (names, narrow = false) => {
  const words = names.slice(0, MOST);
  const count = words.length;
  const EDGES = count;
  const HUB = count + 1;
  const hub = narrow ? [0.1, 0.5] : [0.5, 0.5];
  // Wide: nodes stand in two bowed columns either side of the hub, names on the outside. Narrow: one column, names on the right.
  const left = narrow ? count : Math.ceil(count / 2);
  const node = (i) => {
    const onLeft = i < left;
    const rows = onLeft ? left : count - left;
    const row = onLeft ? i : i - left;
    const off = rows > 1 ? (row / (rows - 1)) * 2 - 1 : 0;
    const bow = Math.cos(off * Math.PI * 0.5);
    const y = 0.5 + off * Math.min(0.42, rows * 0.085);
    if (narrow) return { x: 0.25 + bow * 0.05, y, side: 1 };
    return { x: onLeft ? 0.385 - bow * 0.07 : 0.615 + bow * 0.07, y, side: onLeft ? -1 : 1 };
  };
  const stagger = (i, total) => (count > 1 ? (i / count) * total : 0);

  return {
    palette: ['--accent', '--earth', '--ink-3', '--tree-leaf-6'],
    breeze: 0.3,
    aspect: narrow ? `4 / ${Math.max(4, 1.3 + count * 0.42).toFixed(2)}` : `16 / ${Math.max(7.6, 2.6 + left * 1.15).toFixed(2)}`,
    labels: words.map((text, i) => {
      const at = node(i);
      const gap = narrow ? 0.075 : 0.04;
      return {
        text, x: at.x + at.side * gap, y: at.y, align: at.side < 0 ? 'end' : 'start',
        wide: (at.side < 0 ? at.x - gap : 1 - at.x - gap) - 0.03,
        from: 0.72 + stagger(i, 0.13), over: 0.14, floor: 0,
      };
    }),
    build(w, h, { low }) {
      const rand = seeded(23);
      const k = low ? 0.5 : 1;
      const centre = [w * hub[0], h * hub[1]];
      const r = Math.min(Math.min(w, h) * 0.04, 14);
      const texts = words.map(word => fromText(word, Math.round(Math.min(640, Math.max(170, word.length * 34)) * k), rand));
      // A word's width for a font 1 pixel tall. The sampled box is 1.3 lines tall.
      const ratio = texts.map(t => 1.3 / t.height);

      // The written words: the largest font at which every word fits inside the window's safe area, in rows.
      const boxW = w * 0.88, boxH = h * 0.84;
      const rowsAt = (f, width = boxW) => wrap(ratio.map(v => v * f), f * 0.7, width);
      const fits = (f) => Math.max(...ratio) * f <= boxW && rowsAt(f).length * f * 1.45 <= boxH;
      let lo = 5, hi = Math.min(46, h * 0.2);
      for (let step = 0; step < 14; step++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
      const font = lo;
      // The same number of rows in a narrower box evens the rows out, so the last row is not one lonely word.
      const most = rowsAt(font).length;
      let tight = Math.max(...ratio) * font, loose = boxW;
      for (let step = 0; step < 12; step++) { const mid = (tight + loose) / 2; if (rowsAt(font, mid).length <= most) loose = mid; else tight = mid; }
      const rows = rowsAt(font, loose);
      const lineH = font * 1.45;
      const place = [];
      rows.forEach((row, at) => {
        const wide = row.reduce((sum, i) => sum + ratio[i] * font, 0) + (row.length - 1) * font * 0.7;
        let x = (w - wide) / 2;
        const top = (h - rows.length * lineH) / 2 + at * lineH + (lineH - font * 1.3) / 2;
        row.forEach((i) => { place[i] = [x, top, ratio[i] * font]; x += ratio[i] * font + font * 0.7; });
      });

      const list = [];
      words.forEach((word, i) => {
        const text = texts[i];
        const [left0, top, wide] = place[i];
        const [nx, ny] = [node(i).x * w, node(i).y * h];
        const home = [...ring(nx, ny, r, Math.ceil(text.points.length * 0.5), rand, 0.14), ...disc(nx, ny, r * 0.62, text.points.length, rand)];
        text.points.forEach(([x, y], j) => {
          list.push({ at: [disc(centre[0], centre[1], r * 0.9, 1, rand)[0], [left0 + x * wide, top + y * wide], home[j]], group: i, colour: i % 2 ? 1 : 0, size: 1.5, alpha: 0.92, sway: 0.2 });
        });
        line(centre[0], centre[1], nx, ny, Math.round(Math.hypot(nx - centre[0], ny - centre[1]) / 5.5 * k), rand, 1.6).forEach((to) => {
          list.push({ at: [centre, centre, to], group: EDGES, colour: 2, size: 1.2, alpha: 0.7, sway: 0.25 });
        });
      });
      disc(centre[0], centre[1], r * 1.25, Math.round(150 * k), rand).forEach((to) => list.push({ at: [to], group: HUB, colour: 3, size: 1.7, alpha: 0.85, sway: 0.35 }));
      return { ...pack(list, 3), unit: Math.max(0.85, Math.min(1.2, w / 620)) };
    },
    progress(p, set) {
      for (let g = 0; g < count; g++) {
        const written = smooth((p - 0.02 - stagger(g, 0.2)) / 0.22);
        const gathered = smooth((p - 0.56 - stagger(g, 0.14)) / 0.26);
        set.phase(g, written + gathered);
        set.lit(g, 0.25 + 0.75 * written);
      }
      const joined = smooth((p - 0.62) / 0.3);
      set.phase(EDGES, 1 + joined);
      set.lit(EDGES, joined);
      // The hub stays faint under the words and comes up as they gather around it.
      set.lit(HUB, 0.12 + 0.88 * smooth((p - 0.56) / 0.3));
    },
  };
};
