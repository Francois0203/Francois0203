// A cloud organisation as a tree: one root that branches into units and accounts, each lighting in turn as progress
// goes 0 to 1. root: name. nodes: [{ name, children: [name, ...] }]. Labels are real text, laid over by the window.
import { pack, scatter, seeded, smooth, SIZE } from '../shapes';
import { gapFor, glyph } from '../icons';
import { row } from './draw';

const MOST = 13;

// The icon follows what the name says the account is for. A unit that holds accounts is a folder.
const kindOf = (item) => {
  if (item.depth === 0) return 'building';
  if (item.kids) return 'folder';
  const name = item.name.toLowerCase();
  if (/secur|audit|log|complian/.test(name)) return 'shield';
  if (/shared|network|infra|tool|platform/.test(name)) return 'hub';
  if (/prod|stag|dev|test|sandbox|workload|qa|uat/.test(name)) return 'server';
  return 'cloud';
};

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
    palette: ['--accent', '--second', '--ink-3'],
    breeze: 0.25,
    aspect: narrow ? `4 / ${(0.6 + count * 0.5).toFixed(2)}` : (deep ? '16 / 11.5' : '16 / 8.5'),
    labels: items.map((item, i) => {
      const timing = { from: i / span, over: 1.6 / span, floor: i ? 0.4 : 1 };
      if (narrow) return { text: item.name, x: item.x + 0.075, y: item.y, align: 'start', wide: 0.88 - item.x, ...timing };
      // Leaves carry their name underneath. A node with branches carries it to the side, clear of them.
      if (item.depth && !item.kids) return { text: item.name, x: item.x, y: item.y + 0.115, align: 'center', wide: item.slot * 0.96, ...timing };
      const right = item.depth === 0 || item.x < 0.5;
      return { text: item.name, x: item.x + (right ? 0.055 : -0.055), y: item.y - (item.depth ? 0.035 : 0), align: right ? 'start' : 'end', wide: 0.3, ...timing };
    }),
    build(w, h, { low }) {
      const rand = seeded(53);
      const gap = gapFor(low);
      const s = narrow ? Math.min(w * 0.1, ((h * 0.9) / count) * 0.7, 34) : Math.min(w * 0.075, h * 0.14, 44);
      const half = s * 0.62;
      const list = [];
      items.forEach((item, i) => {
        const [cx, cy] = [item.x * w, item.y * h];
        const parent = items[item.parent] ?? item;
        const start = [parent.x * w, parent.y * h];
        // Every node grows out of its parent. The root has none, so it gathers from loose dust.
        const from = () => (item.depth ? [start[0] + (rand() - 0.5) * s * 0.5, start[1] + (rand() - 0.5) * s * 0.5] : scatter(cx, cy, s * 1.2, s, 1, rand)[0]);
        const icon = glyph(kindOf(item), cx, cy, s, { gap });
        const main = item.depth ? 0 : 1;
        icon.body.forEach(to => list.push({ at: [from(), to], group: i, colour: main, size: SIZE.base, alpha: 0.95, sway: 0.2 }));
        icon.detail.forEach(to => list.push({ at: [from(), to], group: i, colour: 1 - main, size: SIZE.base, alpha: 0.95, sway: 0.2 }));
        if (item.parent < 0) return;
        // The branch is drawn once: each node adds only the stretch that its earlier brothers have not drawn yet.
        const kin = items.filter(other => other.parent === item.parent);
        const first = kin[0] === item;
        const before = kin[kin.indexOf(item) - 1];
        const mid = (start[1] + cy) / 2;
        // Toward the parent, the line stops at the nearest brother standing in between.
        const inner = kin.map(other => other.x * w).filter(x => (cx < start[0] ? x > cx && x <= start[0] : x < cx && x >= start[0]));
        const reach = inner.length ? (cx < start[0] ? Math.min(...inner) : Math.max(...inner)) : start[0];
        const points = narrow
          ? [...row(start[0], first ? start[1] + half : before.y * h, start[0], cy, gap * 1.5), ...row(start[0], cy, cx - half, cy, gap * 1.5)]
          : [...(first ? row(start[0], start[1] + half, start[0], mid, gap * 1.5) : []), ...row(reach, mid, cx, mid, gap * 1.5), ...row(cx, mid, cx, cy - half, gap * 1.5)];
        points.forEach(to => list.push({ at: [start, to], group: i, colour: 2, size: SIZE.fine, alpha: 0.7, sway: 0.15 }));
      });
      return pack(list, 2);
    },
    progress(p, set) {
      for (let g = 0; g < count; g++) {
        // The root is there from the start, so a window at the top of a page never opens empty.
        const f = g ? smooth((p * span - g) / 1.6) : 1;
        set.phase(g, f);
        set.lit(g, f);
      }
    },
  };
};
