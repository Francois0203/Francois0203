// A cloud organisation as a tree: one root that branches into units and accounts, each lighting in turn as progress
// goes 0 to 1. root: name. nodes: [{ name, children: [name, ...] }]. Labels are real text, laid over by the window.
import { disc, line, pack, ring, seeded, smooth } from '../shapes';
import { frame } from './draw';

const MOST = 13;

export const orgScene = (root, nodes, narrow = false) => {
  // One flat list: the root, then every node with its parent's place in the list and how deep it sits.
  const items = [{ name: root, parent: -1, depth: 0, kids: nodes.length }];
  nodes.forEach((node) => {
    if (items.length >= MOST) return;
    const at = items.length;
    const kids = (node.children ?? []).slice(0, Math.max(0, MOST - at - 1));
    items.push({ name: node.name, parent: 0, depth: 1, kids: kids.length });
    kids.forEach(name => items.push({ name, parent: at, depth: 2, kids: 0 }));
  });
  const count = items.length;
  const deep = items.some(item => item.depth === 2);

  if (narrow) {
    // An indented list, like folders: each node on its own row.
    items.forEach((item, i) => { item.x = 0.1 + item.depth * 0.13; item.y = 0.05 + ((i + 0.5) / count) * 0.9; });
  } else {
    // A tidy tree: the leaves share the width evenly and each parent stands over the middle of its children.
    const leaves = items.filter(item => item.depth > 0 && !item.kids);
    leaves.forEach((item, i) => { item.x = 0.05 + ((i + 0.5) / leaves.length) * 0.9; item.slot = 0.9 / leaves.length; });
    items.forEach((item, i) => {
      if (item.depth === 1 && item.kids) { const kids = items.filter(kid => kid.parent === i); item.x = (kids[0].x + kids[kids.length - 1].x) / 2; }
      item.y = deep ? [0.13, 0.45, 0.76][item.depth] : [0.2, 0.62][item.depth];
    });
    items[0].x = 0.5;
  }
  const span = count + 0.6;

  return {
    palette: ['--accent', '--earth', '--ink-3', '--tree-leaf-6'],
    breeze: 0.25,
    aspect: narrow ? `4 / ${(0.6 + count * 0.5).toFixed(2)}` : (deep ? '16 / 11.5' : '16 / 8.5'),
    labels: items.map((item, i) => {
      const timing = { from: i / span, over: 1.6 / span, floor: 0.4 };
      if (narrow) return { text: item.name, x: item.x + 0.075, y: item.y, align: 'start', wide: 0.88 - item.x, ...timing };
      // Leaves carry their name underneath. A node with branches carries it to the side, clear of them.
      if (item.depth && !item.kids) return { text: item.name, x: item.x, y: item.y + 0.115, align: 'center', wide: item.slot * 0.96, ...timing };
      const right = item.depth === 0 || item.x < 0.5;
      return { text: item.name, x: item.x + (right ? 0.055 : -0.055), y: item.y - (item.depth ? 0.035 : 0), align: right ? 'start' : 'end', wide: 0.3, ...timing };
    }),
    build(w, h, { low }) {
      const rand = seeded(53);
      const k = low ? 0.55 : 1;
      const r = Math.min(w * 0.04, h * 0.055, 17);
      const list = [];
      items.forEach((item, i) => {
        const [cx, cy] = [item.x * w, item.y * h];
        const parent = items[item.parent] ?? item;
        const start = [parent.x * w, parent.y * h];
        // Every node grows out of its parent.
        const add = (points, colour, size, alpha, sway = 0.25) => points.forEach(to => list.push({ at: [[start[0] + (rand() - 0.5) * r, start[1] + (rand() - 0.5) * r], to], group: i, colour, size, alpha, sway }));
        if (item.depth === 0) {
          add(ring(cx, cy, r * 1.25, 74 * k, rand, 0.07), 1, 1.9, 0.95);
          add(ring(cx, cy, r * 0.78, 44 * k, rand, 0.1), 1, 1.5, 0.8);
          add(disc(cx, cy, r * 0.4, 26 * k, rand), 1, 1.5, 0.9);
        } else if (item.kids) {
          // A unit that holds accounts is a box.
          add(frame(cx - r, cy - r, r * 2, r * 2, r * 0.45, Math.round(84 * k)), 0, 1.8, 0.95);
          add(disc(cx, cy, r * 0.5, 30 * k, rand), 3, 1.4, 0.7);
        } else {
          add(ring(cx, cy, r * 0.9, 56 * k, rand, 0.08), 0, 1.8, 0.95);
          add(disc(cx, cy, r * 0.55, 34 * k, rand), 3, 1.4, 0.7);
        }
        if (item.parent < 0) return;
        // The branch: straight down the tree when wide, an elbow when stacked.
        const edge = (x1, y1, x2, y2) => { const far = Math.hypot(x2 - x1, y2 - y1); return far > 2 ? line(x1, y1, x2, y2, Math.round((far / 5) * k), rand, 1.2) : []; };
        const points = narrow
          ? [...edge(start[0], start[1] + r * 1.3, start[0], cy), ...edge(start[0], cy, cx - r * 1.2, cy)]
          : [...edge(start[0], start[1] + r * 1.45, start[0], (start[1] + cy) / 2), ...edge(start[0], (start[1] + cy) / 2, cx, (start[1] + cy) / 2), ...edge(cx, (start[1] + cy) / 2, cx, cy - r * 1.3)];
        points.forEach(to => list.push({ at: [start, to], group: i, colour: 2, size: 1.25, alpha: 0.75, sway: 0.15 }));
      });
      return { ...pack(list, 2), unit: Math.max(0.85, Math.min(1.15, w / 520)) };
    },
    progress(p, set) {
      for (let g = 0; g < count; g++) {
        const f = smooth((p * span - g) / 1.6);
        set.phase(g, f);
        set.lit(g, g ? f : 0.25 + 0.75 * f);
      }
    },
  };
};
