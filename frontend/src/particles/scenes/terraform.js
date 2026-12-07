// Terraform plan, then apply: one resource block per name. Each block gathers from dust into a faint outline with a
// plus beside it (planned), then its lines fill in and the plus turns into a tick (created). names: [text, ...].
import { fromPath, line, pack, scatter, seeded, smooth } from '../shapes';

const PLUS = 'M11 3 V19 M3 11 H19';
const TICK = 'M2 11 L8.5 17.5 L20 4';
const ROWS = [0.82, 0.5, 0.66];

export const terraformScene = (names, narrow = false) => {
  const shown = names.slice(0, narrow ? 6 : 8);
  const count = shown.length;
  const cols = narrow ? 1 : (count <= 4 ? Math.max(1, count) : Math.ceil(count / 2));
  const rows = Math.max(1, Math.ceil(count / cols));
  // Each block's cell, as shares of the canvas.
  const cell = (i) => {
    const c = i % cols, r = Math.floor(i / cols);
    return { x: c / cols, y: 0.04 + (r / rows) * 0.92, w: 1 / cols, h: 0.92 / rows };
  };
  // The first blocks are already gathering at rest, so a window at the top of a page never opens empty.
  const planned = (p, i) => smooth((p + 0.2 - (0.3 * i) / count) / 0.18);
  const created = (p, i) => smooth((p - 0.5 - (0.3 * i) / count) / 0.18);

  return {
    palette: ['--accent', '--earth', '--ink-3', '--ok'],
    breeze: 0.3,
    aspect: narrow ? `4 / ${(0.5 + count * 0.9).toFixed(2)}` : (rows > 1 ? '16 / 9.2' : '16 / 6'),
    labels: shown.map((text, i) => {
      const at = cell(i);
      return {
        text,
        x: narrow ? 0.4 : at.x + at.w / 2,
        y: narrow ? at.y + at.h / 2 : at.y + at.h * 0.86,
        align: narrow ? 'start' : 'center',
        from: (0.3 * i) / count - 0.2, over: 0.18, floor: 0.3,
      };
    }),
    build(w, h, { low }) {
      const rand = seeded(31);
      const k = low ? 0.5 : 1;
      const list = [];
      for (let i = 0; i < count; i++) {
        const at = cell(i);
        const bh = Math.min(at.h * h * (narrow ? 0.62 : 0.5), 96);
        const bw = narrow ? Math.min(w * 0.22, bh * 1.5) : Math.min(at.w * w * 0.58, bh * 1.75);
        const cx = narrow ? w * 0.2 : (at.x + at.w / 2) * w;
        const cy = narrow ? (at.y + at.h / 2) * h : (at.y + at.h * 0.4) * h;
        const [l, r, t, b] = [cx - bw / 2, cx + bw / 2, cy - bh / 2, cy + bh / 2];
        const dust = () => scatter(cx, cy, bw * 1.1, bh * 1.2, 1, rand)[0];

        const edge = (x1, y1, x2, y2) => line(x1, y1, x2, y2, Math.round(((Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 3.4) * k), rand, 1.2);
        [...edge(l, t, r, t), ...edge(r, t, r, b), ...edge(r, b, l, b), ...edge(l, b, l, t)].forEach((to) => {
          list.push({ at: [dust(), to, to], group: i, colour: 0, size: 1.7, alpha: 0.95, sway: 0.2 });
        });

        // The lines of the block: a loose cloud inside the outline while planned, written out once created.
        ROWS.forEach((share, row) => {
          const y = t + bh * (0.3 + row * 0.22);
          const x1 = l + bw * 0.14;
          line(x1, y, x1 + bw * 0.72 * share, y, Math.round(((bw * 0.72 * share) / 3.2) * k), rand, 1).forEach((to) => {
            list.push({ at: [dust(), scatter(cx, cy, bw * 0.36, bh * 0.3, 1, rand)[0], to], group: i, colour: 1, size: 1.8, alpha: 0.9, sway: 0.4 });
          });
        });

        const g = Math.min(bh * 0.42, 22);
        const mark = (d) => fromPath(d, Math.round(34 * k), [22, 22]).map(([x, y]) => [l + (x - 0.5) * g, t + (y - 0.5) * g]);
        const plus = mark(PLUS), tick = mark(TICK);
        plus.forEach((to, j) => list.push({ at: [dust(), to, tick[j]], group: i, colour: 3, size: 2.2, alpha: 1, sway: 0.12 }));
      }
      return { ...pack(list, 3), unit: Math.max(0.85, Math.min(1.2, w / 620)) };
    },
    progress(p, set) {
      for (let i = 0; i < count; i++) {
        const a = planned(p, i), b = created(p, i);
        set.phase(i, a + b);
        set.lit(i, 0.12 + 0.33 * a + 0.55 * b);
      }
    },
  };
};
