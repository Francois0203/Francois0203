// Skills as particles: each name is first written out in particles, then thins out into a small node and its link
// to one hub, a cloud. names: [text, ...]. Once the words have gathered, real text labels take over from them.
import { disc, fromText, pack, scatter, seeded, smooth, textWidth, SIZE } from '../shapes';
import { gapFor, glyph } from '../icons';
import { row } from './draw';

const MOST = 12;
// Heavy letters keep their strokes two dots wide at small sizes.
const WEIGHT = 700;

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
  const HUB = MOST;
  // A word has more dots than its node and link need. The spare ones are a group of their own, so they can fade.
  const spare = (i) => MOST + 1 + i;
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
    palette: ['--accent', '--earth'],
    breeze: 0.3,
    aspect: narrow ? `4 / ${Math.max(4, 1.3 + count * 0.42).toFixed(2)}` : `16 / ${Math.max(7.6, 2.6 + left * 1.15).toFixed(2)}`,
    labels: words.map((text, i) => {
      const at = node(i);
      const gap = narrow ? 0.075 : 0.04;
      return {
        text, x: at.x + at.side * gap, y: at.y, align: at.side < 0 ? 'end' : 'start',
        wide: (at.side < 0 ? at.x - gap : 1 - at.x - gap) - 0.03,
        from: 0.76 + stagger(i, 0.12), over: 0.12, floor: 0,
      };
    }),
    build(w, h, { low }) {
      const rand = seeded(23);
      const gap = gapFor(low);
      const centre = [w * hub[0], h * hub[1]];
      const cloud = Math.min(w * (narrow ? 0.14 : 0.085), h * 0.2, 54);
      const dot = Math.min(Math.min(w, h) * 0.055, 20);
      // The written words: the largest font at which every word fits inside the window's safe area, in rows.
      const boxW = w * 0.9, boxH = h * 0.86;
      const fit = (list) => {
        // Each unit's width for a font 1 pixel tall.
        const wides = list.map(unit => textWidth(unit.text, WEIGHT));
        const rowsFor = (f, width = boxW) => wrap(wides.map(v => v * f), f * 0.62, width);
        const fits = (f) => Math.max(...wides) * f <= boxW && rowsFor(f).length * f * 1.4 <= boxH;
        let lo = 5, hi = Math.min(46, h * 0.2);
        for (let step = 0; step < 14; step++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
        return { list, wides, rowsFor, size: lo };
      };
      // A name of several words is broken between them only when that lets every word be clearly larger.
      const whole = fit(words.map((text, i) => ({ i, text })));
      const split = fit(words.flatMap((word, i) => word.split(/\s+/).filter(Boolean).map(text => ({ i, text }))));
      const { list: units, wides: ratio, rowsFor: rowsAt, size: font } = split.size > whole.size * 1.12 ? split : whole;
      // Every word is filled at the same close spacing, so its strokes stay solid enough to read.
      const letters = words.join('').length;
      // Never wider than a tenth of the letter height: past that a word stops reading as a word.
      const pitch = Math.min(font / 10, Math.max(1.9, Math.sqrt((letters * font * font * 0.15) / (low ? 2600 : 5200))));
      const texts = units.map(unit => fromText(unit.text, 0, rand, WEIGHT, pitch / font));
      // The same number of rows in a narrower box evens the rows out, so the last row is not one lonely word.
      const most = rowsAt(font).length;
      let tight = Math.max(...ratio) * font, loose = boxW;
      for (let step = 0; step < 12; step++) { const mid = (tight + loose) / 2; if (rowsAt(font, mid).length <= most) loose = mid; else tight = mid; }
      const rows = rowsAt(font, loose);
      const lineH = font * 1.4;
      // Every name's written dots, gathered from the units that spell it.
      const written = words.map(() => []);
      rows.forEach((line, at) => {
        const wide = line.reduce((sum, u) => sum + ratio[u] * font, 0) + (line.length - 1) * font * 0.62;
        let x = (w - wide) / 2;
        const top = (h - rows.length * lineH) / 2 + at * lineH + (lineH - font * 1.3) / 2;
        line.forEach((u) => {
          const size = ratio[u] * font;
          texts[u].points.forEach(([px, py]) => written[units[u].i].push([x + px * size, top + py * size]));
          x += size + font * 0.62;
        });
      });

      const list = [];
      words.forEach((word, i) => {
        const points = written[i];
        const [nx, ny] = [node(i).x * w, node(i).y * h];
        // Where the word's dots end up: its node, then its link to the hub, which stops short of the cloud.
        const far = Math.hypot(nx - centre[0], ny - centre[1]) || 1;
        const [ux, uy] = [(nx - centre[0]) / far, (ny - centre[1]) / far];
        const link = row(centre[0] + ux * cloud * 0.62, centre[1] + uy * cloud * 0.5, nx - ux * dot * 0.7, ny - uy * dot * 0.7, gap * 1.7);
        const home = [...glyph('node', nx, ny, dot, { gap }).body, ...link];
        const marks = home.length - link.length;
        // The keepers are picked evenly across the word, so the whole word seems to draw together.
        const every = Math.max(1, points.length / home.length);
        let kept = 0;
        points.forEach((at, j) => {
          // Before a word is written its dots hang as loose dust around where it will be, never in one clump.
          const from = scatter(at[0], at[1], font * 2.2, font * 1.6, 1, rand)[0];
          if (kept < home.length && j >= Math.floor(kept * every)) {
            const edge = kept >= marks;
            list.push({ at: [from, at, home[kept]], group: i, colour: i % 2 ? 1 : 0, size: SIZE.base, alpha: edge ? 0.75 : 0.95, sway: 0.12 });
            kept += 1;
          } else {
            list.push({ at: [from, at, disc(nx, ny, dot * 1.4, 1, rand)[0]], group: spare(i), colour: i % 2 ? 1 : 0, size: SIZE.base, alpha: 0.95, sway: 0.12 });
          }
        });
      });
      const hubIcon = glyph('cloud', centre[0], centre[1], cloud, { gap });
      hubIcon.body.forEach((to) => list.push({ at: [to], group: HUB, colour: 0, size: SIZE.base, alpha: 0.95, sway: 0.25 }));
      return pack(list, 3);
    },
    progress(p, set) {
      for (let g = 0; g < count; g++) {
        // The words are all written by a third of the way and stay whole until well past half, so they can be read.
        const written = smooth((p - 0.02 - stagger(g, 0.14)) / 0.18);
        const gathered = smooth((p - 0.6 - stagger(g, 0.12)) / 0.22);
        const lit = 0.12 + 0.88 * written;
        set.phase(g, written + gathered);
        set.lit(g, lit);
        set.phase(spare(g), written + gathered);
        set.lit(spare(g), lit * (1 - smooth(gathered * 1.6)));
      }
      // The hub is hidden under the words and comes up as they gather around it.
      set.lit(HUB, smooth((p - 0.6) / 0.3));
    },
  };
};
