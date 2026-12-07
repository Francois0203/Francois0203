// Microservices in a cluster: every service is a small group of pods, each one sends its calls to one shared API in
// the middle, and only the API talks to the stores below. Parts form in turn as progress goes 0 to 1.
// parts: { cluster, services: [name], api, stores: [name] } (the first store is drawn largest). Labels are real text.
import { disc, pack, ring, scatter, seeded, smooth } from '../shapes';
import { frame, icon } from './draw';

const HEX = 'M12 2.6 L20.2 7.3 V16.7 L12 21.4 L3.8 16.7 V7.3 Z';
const DRUM = 'M4.5 6.5 C4.5 3.2 19.5 3.2 19.5 6.5 C19.5 9.8 4.5 9.8 4.5 6.5 V17.5 C4.5 20.8 19.5 20.8 19.5 17.5 V6.5 M4.5 12 C4.5 15.3 19.5 15.3 19.5 12';

export const clusterScene = ({ cluster = '', services = [], api = '', stores = [] }, narrow = false) => {
  const svc = services.slice(0, narrow ? 6 : 5);
  const kept = stores.slice(0, 3);
  // Narrow pictures take four services to a row at most, shared evenly between the rows.
  const rows = narrow ? Math.max(1, Math.ceil(svc.length / 4)) : 1;
  const perRow = Math.max(1, Math.ceil(svc.length / rows));
  // Heights are counted in steps first, then squeezed to fit the picture.
  const apiAt = 2.6 + rows * 2.5 + 0.5;
  const edgeAt = apiAt + 1.5;
  const storeAt = edgeAt + 1.9;
  const total = storeAt + 2.2;
  const y = (steps) => steps / total;
  const svcSpot = (i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, svc.length - row * perRow);
    return [0.08 + ((i % perRow + 0.5) / inRow) * 0.84, y(2.6 + row * 2.5)];
  };
  const storeSpot = (i) => [kept.length === 1 ? 0.5 : 0.5 + ([0, -1, 1][i]) * 0.3, y(storeAt)];
  const FRAME = 0, API = 6, CALLS = 7, STORE = 8, READS = 11;

  return {
    palette: ['--accent', '--earth', '--ink-3', '--tree-leaf-6', '--info'],
    breeze: 0.25,
    aspect: narrow ? `4 / ${(total * 0.37).toFixed(2)}` : `16 / ${(total * 1.12).toFixed(2)}`,
    labels: [
      cluster && { text: cluster, tone: 'quiet', x: 0.05, y: y(0.55), align: 'start', wide: 0.9, from: 0, over: 0.1, floor: 0.45 },
      ...svc.map((text, i) => ({ text, x: svcSpot(i)[0], y: svcSpot(i)[1] - y(1.05), align: 'center', wide: (0.84 / perRow) * 0.96, from: 0.1 + 0.05 * i, over: 0.15, floor: 0.4 })),
      api && { text: api, x: 0.5 + (narrow ? 0.13 : 0.075), y: y(apiAt), align: 'start', wide: 0.34, from: 0.42, over: 0.15, floor: 0.4 },
      ...kept.map((text, i) => ({ text, x: storeSpot(i)[0], y: y(storeAt + 1.45), align: 'center', wide: 0.28, from: 0.7 + 0.06 * i, over: 0.15, floor: 0.4 })),
    ].filter(Boolean),
    build(w, h, { low }) {
      const rand = seeded(67);
      const k = low ? 0.55 : 1;
      const r = Math.min(w * (narrow ? 0.075 : 0.045), h * y(0.62), (w * 0.84) / perRow / 3.3);
      const list = [];
      const add = (points, group, colour, size, alpha, sway = 0.25) => points.forEach((to) => {
        const [loose] = scatter(to[0], to[1], r * 2, r * 1.6, 1, rand);
        list.push({ at: [loose, to], group, colour, size, alpha, sway });
      });
      const flow = (ax, ay, bx, by, group, colour) => {
        const far = Math.hypot(bx - ax, by - ay);
        for (let j = 0; j < Math.round((far / 5.5) * k); j++) {
          const off = () => (rand() - 0.5) * 3.4;
          list.push({ at: [[ax + off(), ay + off()], [bx + off(), by + off()]], group, colour, size: 1.35, alpha: 0.85, sway: 0.1 });
        }
      };
      // The cluster's edge.
      const [fx, fy, fw, fh] = [w * 0.04, h * y(1.1), w * 0.92, h * y(edgeAt - 1.1)];
      add(frame(fx, fy, fw, fh, r * 0.9, Math.round(((fw + fh) / 2.6) * k)), FRAME, 2, 1.3, 0.7, 0.12);

      const [ax, ay] = [w * 0.5, h * y(apiAt)];
      svc.forEach((name, i) => {
        const [cx, cy] = [svcSpot(i)[0] * w, svcSpot(i)[1] * h];
        // Three pods to a service: the same thing running three times.
        [[-0.9, 0.42], [0.9, 0.42], [0, -0.62]].forEach(([dx, dy]) => {
          const [px, py] = [cx + dx * r * 0.82, cy + dy * r * 0.82];
          add(ring(px, py, r * 0.58, 30 * k, rand, 0.08), 1 + i, 0, 1.6, 0.95);
          add(disc(px, py, r * 0.3, 12 * k, rand), 1 + i, 3, 1.4, 0.75, 0.4);
        });
        flow(cx, cy + r * 1.3, ax, ay - r * 1.5, CALLS, 2);
      });
      add(icon(HEX, 110 * k, ax, ay, r * 2.7), API, 1, 1.9, 0.95);
      add(disc(ax, ay, r * 0.6, 50 * k, rand), API, 1, 1.5, 0.75, 0.4);
      kept.forEach((name, i) => {
        const [cx, cy] = [storeSpot(i)[0] * w, storeSpot(i)[1] * h];
        const wide = r * (i ? 2 : 2.7);
        add(icon(DRUM, (i ? 110 : 150) * k, cx, cy, wide), STORE + i, 4, 1.6, 0.95);
        flow(ax, ay + r * 1.5, cx, cy - wide * 0.42, READS, 4);
      });
      return { ...pack(list, 2), unit: Math.max(0.85, Math.min(1.15, w / 520)) };
    },
    progress(p, set) {
      const form = (g, from, over) => { const f = smooth((p - from) / over); set.phase(g, f); set.lit(g, 0.16 + 0.84 * f); return f; };
      form(FRAME, 0, 0.16);
      svc.forEach((name, i) => form(1 + i, 0.08 + 0.05 * i, 0.2));
      form(API, 0.4, 0.2);
      set.flow(CALLS, 0.36);
      set.lit(CALLS, smooth((p - 0.52) / 0.16));
      kept.forEach((name, i) => form(STORE + i, 0.66 + 0.06 * i, 0.2));
      set.flow(READS, 0.36);
      set.lit(READS, smooth((p - 0.8) / 0.18));
    },
  };
};
