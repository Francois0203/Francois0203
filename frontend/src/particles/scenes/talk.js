// A short line written in particles. Progress 0 is loose dust, 1 is the written line, 2 is a burst outward and
// 3 is an envelope with a tick, for a message that was sent. The springs carry the particles between them.
// sent: start on the envelope, for when motion is off and the scene cannot play.
import { centred, gridDot, gridPitch, gridText, pack, seeded, textWidth, SIZE } from '../shapes';
import { ICONS, GAP, dotsFor, stroke } from '../icons';

// Heavy letters give every stroke several dots across.
const WEIGHT = 700;

export const talkScene = (text, { sent = false } = {}) => ({
  palette: ['--accent'],
  breeze: 0.45,
  build(w, h, { dpr = 1 }) {
    const rand = seeded(59);
    const line = String(text).slice(0, 24) || '...';
    // The letters are as large as the canvas allows, filled with a fine, even grid of dots so they read at once.
    const ratio = textWidth(line, WEIGHT);
    const font = Math.min((w * 0.9) / ratio, (h * 0.8) / 1.05);
    const pitch = gridPitch(font, dpr);
    const dot = gridDot(pitch, dpr);
    const points = centred(gridText(line, font, WEIGHT, pitch), w / 2, h / 2, dot, dpr);
    const n = points.length;

    // The envelope and its tick take the dots they need at the usual spacing. The rest fade away with the burst.
    const size = Math.min(h * 0.8, w * 0.3, 104);
    const tickSize = size * 0.42;
    const [tx, ty] = [w / 2 + size * 0.4, h / 2 + size * 0.3];
    // The envelope's lines stop short of the tick, so the two never run together.
    const clear = (p) => Math.hypot(p[0] - tx, p[1] - ty) > tickSize * 0.5;
    const body = [...stroke(ICONS.envelope[0], w / 2, h / 2, size), ...stroke(ICONS.envelope[1], w / 2, h / 2, size)].filter(clear);
    const tick = stroke(ICONS.tick[0], tx, ty, tickSize, { n: dotsFor(ICONS.tick[0], tickSize, GAP * 0.8) });
    const ends = [...tick.map(to => ({ to, mark: true })), ...body.map(to => ({ to, mark: false }))];
    const every = Math.max(1, n / ends.length);

    let used = 0;
    const list = points.map((written, j) => {
      const loose = [rand() * w, rand() * h];
      // The burst throws each particle outward along the line from the middle through its own place.
      const dx = written[0] - w / 2 + (rand() - 0.5) * 40, dy = (written[1] - h / 2) * 3 + (rand() - 0.5) * 90;
      const d = Math.hypot(dx, dy) + 0.001, far = 0.25 + rand() * 0.75;
      // Kept inside the canvas, so the cloud never shows the canvas's straight edge.
      const burst = [w / 2 + (dx / d) * far * w * 0.46, h / 2 + (dy / d) * far * h * 0.44];
      // The envelope's dots are picked evenly from the whole line, so they come from all over it.
      const end = used < ends.length && j >= Math.floor(used * every) ? ends[used++] : null;
      const last = end ? end.to : burst;
      return {
        at: sent ? [loose, last, burst, last] : [loose, written, burst, last],
        group: end ? (end.mark ? 1 : 0) : 2, colour: 0, size: SIZE.base, alpha: 0.95, sway: 0.3,
      };
    });
    return { ...pack(list, 4), unit: dot / 1.8 };
  },
  progress(p, set) {
    set.phase(0, p); set.phase(1, p); set.phase(2, p);
    const lit = 0.3 + 0.7 * Math.min(1, p);
    set.lit(0, lit); set.lit(1, lit);
    // The spare dots go out as the envelope forms, and are never seen when the scene starts on it.
    set.lit(2, sent ? 0 : lit * Math.max(0, Math.min(1, 2.6 - p)));
  },
});
