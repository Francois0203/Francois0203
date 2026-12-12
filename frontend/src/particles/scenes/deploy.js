// Build, then deploy: one block per client site. Each block gathers from dust into a dashed outline with a
// plus on its corner (built), then the outline closes up, its icon fills in and the plus turns into a tick (live).
import { pack, scatter, seeded, smooth, SIZE } from '../shapes';
import { ICONS, dotsFor, gapFor, glyph, stroke } from '../icons';
import { dashed, frame, row } from './draw';

// The Firebase parts the sites are made of (hosting, database, functions, rules), dealt out so neighbours differ.
const KINDS = ['globe', 'database', 'bolt', 'lock', 'cloud'];

export const deployScene = (names, narrow = false) => {
  const shown = names.slice(0, narrow ? 6 : 8);
  const count = shown.length;
  const cols = narrow ? 1 : (count <= 4 ? Math.max(1, count) : Math.ceil(count / 2));
  const rows = Math.max(1, Math.ceil(count / cols));
  // Each block's cell, as shares of the canvas.
  const cell = (i) => {
    const c = i % cols, r = Math.floor(i / cols);
    return { x: c / cols, y: 0.04 + (r / rows) * 0.92, w: 1 / cols, h: 0.92 / rows };
  };
  // Every block is already planned at rest, so a window at the top of a page opens on a finished plan.
  const planned = (p, i) => smooth((p + 0.4 - (0.2 * i) / count) / 0.18);
  const createAt = (i) => 0.22 + (0.42 * i) / count;
  const created = (p, i) => smooth((p - createAt(i)) / 0.2);

  return {
    palette: ['--accent', '--second', '--ink-3', '--ok'],
    breeze: 0.3,
    aspect: narrow ? `4 / ${(0.5 + count * 0.9).toFixed(2)}` : (rows > 1 ? '16 / 9.2' : '16 / 6'),
    labels: shown.map((text, i) => {
      const at = cell(i);
      return {
        text,
        x: narrow ? 0.4 : at.x + at.w / 2,
        y: narrow ? at.y + at.h / 2 : at.y + at.h * 0.86,
        align: narrow ? 'start' : 'center',
        from: createAt(i), over: 0.2, floor: 0.6,
      };
    }),
    build(w, h, { low }) {
      const rand = seeded(31);
      const gap = gapFor(low);
      const list = [];
      for (let i = 0; i < count; i++) {
        const at = cell(i);
        const bh = Math.min(at.h * h * (narrow ? 0.62 : 0.5), 72);
        const bw = narrow ? Math.min(w * 0.24, bh * 1.6) : Math.min(at.w * w * 0.62, bh * 1.7);
        const cx = narrow ? w * 0.2 : (at.x + at.w / 2) * w;
        const cy = narrow ? (at.y + at.h / 2) * h : (at.y + at.h * 0.4) * h;
        const [l, t] = [cx - bw / 2, cy - bh / 2];
        const dust = () => scatter(cx, cy, bw * 1.1, bh * 1.2, 1, rand)[0];

        // The outline: the same dots are bunched into dashes while planned and spread into a full line once created.
        const dashes = Math.max(8, Math.round(((bw + bh) * 2) / 13));
        const solid = frame(l, t, bw, bh, 7, gap);
        const broken = frame(l, t, bw, bh, 7, gap, dashed(dashes, 0.42));
        const g = Math.min(bh * 0.4, 20);
        solid.forEach((to, j) => {
          // The corner is left open for the mark that sits on it.
          if (Math.hypot(to[0] - l, to[1] - t) < g * 0.85) return;
          list.push({ at: [dust(), broken[j], to], group: i, colour: 0, size: SIZE.base, alpha: 0.95, sway: 0.18 });
        });

        // What the block makes: its icon stands as an outline while planned, and gets its detail once created.
        const size = Math.min(bh * 0.64, bw * 0.4);
        const ix = l + bw * 0.31;
        const icon = glyph(KINDS[i % KINDS.length], ix, cy, size, { gap });
        icon.body.forEach(to => list.push({ at: [dust(), to, to], group: i, colour: 0, size: SIZE.base, alpha: 0.95, sway: 0.2 }));
        // Until then the detail's dots wait unlit on the outline, so the planned icon stays clean.
        icon.detail.forEach((to, j) => list.push({ at: [dust(), icon.body[(j * 5) % icon.body.length], to], group: count + i, colour: 1, size: SIZE.base, alpha: 0.95, sway: 0.2 }));

        // Two lines of its code, broken into dashes while planned and written out once created.
        const x1 = l + bw * 0.6, x2 = l + bw * 0.86;
        [[-0.13, 1], [0.13, 0.62]].forEach(([dy, share]) => {
          const full = row(x1, cy + bh * dy, x1 + (x2 - x1) * share, cy + bh * dy, gap);
          const bunch = dashed(share > 0.8 ? 3 : 2, 0.4);
          full.forEach((to, j) => {
            const t = bunch((j + 0.5) / full.length);
            list.push({ at: [dust(), [x1 + (x2 - x1) * share * t, to[1]], to], group: i, colour: 2, size: SIZE.fine, alpha: 0.85, sway: 0.2 });
          });
        });

        // The mark on the corner: a plus for planned, a tick for created, made of the same dots.
        const n = dotsFor(ICONS.tick[0], g * 1.3, gap * 0.8);
        const plus = stroke(ICONS.plus[0], l, t, g * 1.3, { n }), tick = stroke(ICONS.tick[0], l, t, g * 1.3, { n });
        plus.forEach((to, j) => list.push({ at: [dust(), to, tick[j]], group: i, colour: 3, size: SIZE.bold, alpha: 1, sway: 0.1 }));
      }
      return pack(list, 3);
    },
    progress(p, set) {
      for (let i = 0; i < count; i++) {
        const a = planned(p, i), b = created(p, i);
        set.phase(i, a + b);
        set.lit(i, 0.12 + 0.4 * a + 0.48 * b);
        set.phase(count + i, a + b);
        set.lit(count + i, b);
      }
    },
  };
};
