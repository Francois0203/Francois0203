// Skills as particles: one name at a time, written large in a fine grid of dots. Every few seconds the same dots
// move into the next name. names: [text, ...]. show(i) is told which name is up (-1 for none), so the page can mark it
// in its own list. A row of small marks under the word shows how many names there are and which one is up.
import { capHeight, centred, gridDot, gridPitch, gridText, pack, scatter, seeded, textWidth, SIZE } from '../shapes';

const MOST = 12;
// Heavy letters give every stroke several dots across.
const WEIGHT = 700;
// Seconds a name stays up before the next one.
const HOLD = 3;
// The space from one line of a two-line name to the next, for letters 1 tall.
const LEAD = 1.08;
const WRITE = 0.2, SLACK = 0.03;

export const skillsScene = (names, narrow = false, show = null) => {
  const words = names.slice(0, MOST);
  const count = words.length;
  const mark = (i) => 1 + i;
  let on = false, at = 0, held = 0, told = -2;

  const light = (set) => {
    // A whole name is always the target, so a stopped scroll never shows half a word.
    set.phase(0, on ? at + 1 : 0);
    set.lit(0, on ? 1 : 0.14, 5);
    for (let i = 0; i < count; i++) set.lit(mark(i), on ? (i === at ? 1 : 0.32) : 0, 6);
    const now = on ? at : -1;
    if (now !== told) { told = now; show?.(now); }
  };

  return {
    palette: ['--accent', '--pop'],
    breeze: 0.25,
    aspect: narrow ? '4 / 2.2' : '16 / 6.4',
    build(w, h, { dpr = 1 }) {
      const rand = seeded(23);
      const cap = capHeight(WEIGHT);
      const boxW = w * 0.88, boxH = h * 0.58;
      // Each name gets the largest letters that fit. A name of several words may stand on two lines if that is larger.
      const fits = words.map((name) => {
        const parts = name.split(/\s+/).filter(Boolean);
        const ways = [[parts.join(' ')]];
        for (let cut = 1; cut < parts.length; cut++) ways.push([parts.slice(0, cut).join(' '), parts.slice(cut).join(' ')]);
        return ways.map((lines) => {
          const wides = lines.map(line => textWidth(line, WEIGHT));
          return { lines, wides, size: Math.min(boxW / Math.max(...wides), boxH / (cap + (lines.length - 1) * LEAD + 0.24)) };
        }).reduce((best, way) => (way.size > best.size * 1.05 ? way : best));
      });
      // One spacing for every name, fine enough for the smallest of them.
      const pitch = gridPitch(Math.min(...fits.map(fit => fit.size)), dpr);
      const dot = gridDot(pitch, dpr);
      const middle = [w / 2, h * 0.44];
      const written = fits.map(({ lines, wides, size: fitted }) => {
        // The capitals are a whole number of rows tall, so their tops are as clean as their feet.
        const size = (Math.floor((cap * fitted) / pitch) * pitch) / cap;
        const widest = Math.max(...wides) * size;
        const drop = Math.round((LEAD * size) / pitch) * pitch;
        const points = lines.flatMap((line, k) => {
          const indent = Math.round((widest - wides[k] * size) / 2 / pitch) * pitch;
          return gridText(line, size, WEIGHT, pitch).map(([x, y]) => [x + indent, y + k * drop]);
        });
        // A name with nothing to draw still needs one place for the dots to wait in.
        if (!points.length) return [middle];
        // Left to right, so each dot's place in the next name is close to its place in this one.
        return centred(points, middle[0], middle[1], dot, dpr).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      });

      const n = Math.max(...written.map(points => points.length));
      const list = [];
      for (let j = 0; j < n; j++) {
        // A shorter name has fewer places than there are dots, so some of its places hold two.
        const places = written.map(points => points[Math.floor((j * points.length) / n)]);
        // Before the first name is written its dots hang as loose dust around where it will be.
        const loose = scatter(places[0][0], places[0][1], w * 0.09, h * 0.16, 1, rand)[0];
        list.push({ at: [loose, ...places], group: 0, colour: 0, size: SIZE.base, alpha: 0.96, sway: 0.1 });
      }

      const step = Math.min(26, (w * 0.8) / count);
      const y = h * 0.88;
      words.forEach((_, i) => {
        const x = w / 2 + (i - (count - 1) / 2) * step;
        const dash = centred([0, 1, 2, 3].map(k => [k * pitch, 0]), x, y, dot, dpr);
        dash.forEach(to => list.push({ at: [to], group: mark(i), colour: 1, size: SIZE.base, alpha: 0.95, sway: 0.1 }));
      });
      return { ...pack(list, count + 1), unit: dot / 1.8 };
    },
    progress(p, set) {
      if (!on && p >= WRITE) { on = true; held = 0; } else if (on && p < WRITE - SLACK) on = false;
      light(set);
    },
    // Called every frame the picture is on screen, with the seconds since the last one.
    frame(dt, set) {
      if (!on || count < 2) return;
      held += dt;
      if (held < HOLD) return;
      held = 0;
      at = (at + 1) % count;
      light(set);
    },
  };
};
