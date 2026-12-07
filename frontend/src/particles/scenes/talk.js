// A short line written in particles. Progress 0 is loose dust, 1 is the written line, 2 is a burst outward and
// 3 is an envelope with a tick, for a message that was sent. The springs carry the particles between them.
// sent: start on the envelope, for when motion is off and the scene cannot play.
import { fromPath, fromText, pack, seeded } from '../shapes';

const ENVELOPE = 'M1 1 H23 V17 H1 Z M1 1 L12 10.5 L23 1';
const TICK = 'M2 11 L8.5 17.5 L20 4';

export const talkScene = (text, { sent = false } = {}) => ({
  palette: ['--accent', '--tree-leaf-6', '--ok', '--earth'],
  breeze: 0.45,
  build(w, h, { low, small }) {
    const rand = seeded(59);
    const words = fromText(String(text).slice(0, 24) || '...', low ? 650 : small ? 1000 : 1500, rand, 650);
    const n = words.points.length;
    const wide = Math.min(w * 0.88, (h * 0.74) / words.height);
    const left = (w - wide) / 2, top = (h - wide * words.height) / 2;

    const eh = Math.min(h * 0.46, w * 0.26), ew = (eh * 24) / 18;
    const ticks = Math.round(n * 0.2);
    const body = fromPath(ENVELOPE, n - ticks, [24, 24]).map(([x, y]) => [w / 2 - ew / 2 + x * ew, h / 2 - eh / 2 + y * ew]);
    const tg = eh * 0.5;
    const tick = fromPath(TICK, ticks, [22, 22]).map(([x, y]) => [w / 2 + ew / 2 - tg * 0.15 + (x - 0.5) * tg, h / 2 + eh / 2 - tg * 0.1 + (y - 0.5) * tg]);

    const list = words.points.map(([x, y], j) => {
      const written = [left + x * wide, top + y * wide];
      const loose = [rand() * w, rand() * h];
      // The burst throws each particle outward along the line from the middle through its own place.
      const dx = written[0] - w / 2 + (rand() - 0.5) * 40, dy = (written[1] - h / 2) * 3 + (rand() - 0.5) * 90;
      const d = Math.hypot(dx, dy) + 0.001, far = 0.25 + rand() * 0.75;
      // Kept inside the canvas, so the cloud never shows the canvas's straight edge.
      const burst = [w / 2 + (dx / d) * far * w * 0.46, h / 2 + (dy / d) * far * h * 0.44];
      // Every fifth particle ends in the tick, so its dots come from all over the line.
      const last = j % 5 === 0 && (j / 5) < ticks ? tick[j / 5] : body[Math.min(body.length - 1, j - Math.min(ticks, Math.ceil(j / 5)))];
      const mark = j % 5 === 0 && (j / 5) < ticks;
      return {
        at: sent ? [loose, last, burst, last] : [loose, written, burst, last],
        group: mark ? 1 : 0, colour: mark ? 2 : (j % 7 === 0 ? 1 : 0), size: mark ? 1.8 : 1.25, alpha: 0.95, sway: 0.3,
      };
    });
    return { ...pack(list, 4), unit: Math.max(0.8, Math.min(1, w / 460)) };
  },
  progress(p, set) {
    set.phase(0, p); set.phase(1, p);
    const lit = 0.3 + 0.7 * Math.min(1, p);
    set.lit(0, lit); set.lit(1, lit);
  },
});
