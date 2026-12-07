// Kubernetes pods scaling out: one row per name. Each row gathers into a single pod, which then splits into more
// pods, one at a time, as progress goes from 0 to 1. names: [text, ...], replicas: how many pods each row ends with.
import { pack, scatter, seeded, smooth, SIZE } from '../shapes';
import { gapFor, glyph } from '../icons';
import { row } from './draw';

export const podsScene = (names, replicas = 3, narrow = false) => {
  const shown = names.slice(0, narrow ? 4 : 5);
  const rows = shown.length;
  const pods = Math.max(2, Math.min(5, replicas));
  const rowY = (i) => (narrow ? 0.03 + ((i + 0.62) / rows) * 0.94 : 0.06 + ((i + 0.5) / rows) * 0.88);
  const podX = (r) => (narrow ? 0.2 + (r / (pods - 1)) * 0.6 : 0.46 + (r / (pods - 1)) * 0.44);
  const steps = pods - 1;

  return {
    palette: ['--accent', '--info', '--ink-3'],
    breeze: 0.3,
    aspect: narrow ? `4 / ${(0.4 + rows * 1.15).toFixed(2)}` : `16 / ${(1.6 + rows * 1.9).toFixed(2)}`,
    labels: shown.map((text, i) => ({
      text,
      x: narrow ? 0.07 : 0.04,
      y: narrow ? rowY(i) - (0.94 / rows) * 0.42 : rowY(i),
      align: 'start',
      from: 0.02 + 0.07 * i, over: 0.18, floor: 0.3,
    })),
    build(w, h, { low }) {
      const rand = seeded(47);
      const gap = gapFor(low);
      const size = Math.min((h / rows) * (narrow ? 0.46 : 0.62), w * (narrow ? 0.18 : 0.09), 48);
      const list = [];
      for (let i = 0; i < rows; i++) {
        const y = rowY(i) * h;
        const x = (pod) => podX(pod) * w;
        const dust = () => scatter(x(0), y, size * 1.6, size * 1.2, 1, rand)[0];
        // A particle that ends in pod 2 rides along in pod 0, then pod 1, so each split pulls a pod in two.
        const path = (to, pod) => [dust(), ...Array.from({ length: pods }, (_, s) => [to[0] - x(pod) + x(Math.min(pod, s)), to[1]])];
        for (let pod = 0; pod < pods; pod++) {
          const icon = glyph('pod', x(pod), y, size, { gap });
          icon.body.forEach(to => list.push({ at: path(to, pod), group: i, colour: 0, size: SIZE.base, alpha: 0.95, sway: 0.2 }));
          icon.detail.forEach(to => list.push({ at: path(to, pod), group: i, colour: 1, size: SIZE.base, alpha: 0.9, sway: 0.2 }));
        }
        // The thread between pods is drawn out as each new pod leaves. Until then its dots wait on that pod's outline.
        const edge = glyph('node', x(0), y, size, { gap }).body;
        row(x(0) + size * 0.6, y, x(pods - 1) - size * 0.6, y, gap * 1.6).forEach((to, j) => {
          // It skips the pods it passes behind.
          for (let pod = 1; pod < pods - 1; pod++) if (Math.abs(to[0] - x(pod)) < size * 0.6) return;
          const wait = edge[(j * 7) % edge.length];
          list.push({ at: [dust(), ...Array.from({ length: pods }, (_, s) => (to[0] < x(s) ? to : [wait[0] - x(0) + x(s), wait[1]]))], group: i, colour: 2, size: SIZE.fine, alpha: 0.65, sway: 0.25 });
        });
      }
      return pack(list, pods + 1);
    },
    progress(p, set) {
      for (let i = 0; i < rows; i++) {
        const formed = smooth((p - 0.02 - 0.07 * i) / 0.18);
        let phase = formed;
        for (let s = 0; s < steps; s++) phase += smooth((p - 0.34 - (0.52 * s) / steps - 0.05 * i) / 0.2);
        set.phase(i, phase);
        set.lit(i, 0.14 + 0.86 * formed);
      }
    },
  };
};
