// Kubernetes pods scaling out: one row per name. Each row gathers into a single pod, which then splits into more
// pods, one at a time, as progress goes from 0 to 1. names: [text, ...], replicas: how many pods each row ends with.
import { disc, line, pack, ring, scatter, seeded, smooth } from '../shapes';

export const podsScene = (names, replicas = 3, narrow = false) => {
  const shown = names.slice(0, narrow ? 4 : 5);
  const rows = shown.length;
  const pods = Math.max(2, Math.min(5, replicas));
  const rowY = (i) => (narrow ? 0.03 + ((i + 0.62) / rows) * 0.94 : 0.06 + ((i + 0.5) / rows) * 0.88);
  const podX = (r) => (narrow ? 0.2 + (r / (pods - 1)) * 0.6 : 0.46 + (r / (pods - 1)) * 0.44);
  const steps = pods - 1;

  return {
    palette: ['--accent', '--info', '--ink-3', '--tree-leaf-6'],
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
      const k = low ? 0.5 : 1;
      const r = Math.min((h / rows) * (narrow ? 0.2 : 0.27), w * (narrow ? 0.085 : 0.042));
      const list = [];
      for (let i = 0; i < rows; i++) {
        const y = rowY(i) * h;
        const x = (pod) => podX(pod) * w;
        const dust = () => scatter(x(0), y, r * 3.2, r * 2.4, 1, rand)[0];
        // A particle that ends in pod 2 rides along in pod 0, then pod 1, so each split pulls a pod in two.
        const path = (to, pod) => [dust(), ...Array.from({ length: pods }, (_, s) => [to[0] - x(pod) + x(Math.min(pod, s)), to[1]])];
        for (let pod = 0; pod < pods; pod++) {
          ring(x(pod), y, r, Math.round(64 * k), rand, 0.1).forEach(to => list.push({ at: path(to, pod), group: i, colour: 0, size: 1.8, alpha: 0.95, sway: 0.22 }));
          disc(x(pod), y, r * 0.55, Math.round(34 * k), rand).forEach(to => list.push({ at: path(to, pod), group: i, colour: 1, size: 1.5, alpha: 0.75, sway: 0.4 }));
        }
        // The thread between pods is drawn out as each new pod leaves.
        line(x(0) + r * 1.3, y, x(pods - 1) - r * 1.3, y, Math.round(((x(pods - 1) - x(0)) / 5) * k), rand, 1.5).forEach((to) => {
          list.push({ at: [dust(), ...Array.from({ length: pods }, (_, s) => [Math.min(to[0], x(s)), to[1]])], group: i, colour: 2, size: 1.2, alpha: 0.65, sway: 0.3 });
        });
      }
      return { ...pack(list, pods + 1), unit: Math.max(0.85, Math.min(1.2, w / 620)) };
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
