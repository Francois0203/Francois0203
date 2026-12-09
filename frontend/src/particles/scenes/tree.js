// The site's tree as a particle scene. size: 'tree' | 'sapling'.
import { growTree, boxOf, STRIDE } from '../grow';
import { createTreeField } from '../treeField';

// The order here is the order of the colour slots in grow.js.
const PALETTE = [
  '--tree-bark-1', '--tree-bark-2', '--tree-bark-3', '--tree-bark-4', '--tree-bone',
  '--tree-leaf-1', '--tree-leaf-2', '--tree-leaf-3', '--tree-leaf-4', '--tree-leaf-5', '--tree-leaf-6',
  '--tree-tip', '--tree-petal', '--tree-gold', '--tree-moss', '--tree-grass',
  '--tree-pot-1', '--tree-pot-2', '--tree-pot-3', '--tree-pot-4', '--tree-soil',
];

// The most points each kind may use: on a strong machine, on a phone, and on a weak machine.
const BUDGET = { tree: [60000, 30000, 22000], sapling: [26000, 18000, 11000] };

// How far apart neighbouring points sit, and how much of that a dot fills. The rest is the gap that lets every part,
// the trunk and the pot too, read as separate points. By day a dot fills a little more, so the pale sky behind
// the tree does not wash its colours out.
const GAP = { low: 3, sharp: 1.55, plain: 2 };
const FILL = 0.7;
const FILL_DAY = 0.8;

export const treeScene = (size = 'tree') => {
  let grown = null, grownFor = '', growing = '';
  return {
    palette: PALETTE,
    motes: '--tree-mote',
    field: createTreeField,
    // Returns null while the tree for this size is still growing, and calls `later` once it can be built.
    build(w, h, { low, dpr, later }) {
      const box = boxOf(size);
      const wide = box.x1 - box.x0, tall = box.y1 - box.y0;
      // The view turns and near parts grow a little, so the tree is fitted with some room at the sides.
      const scale = Math.min(w / (wide * 1.1), (h - 6) / (tall * 1.03));
      // Points sit a fixed number of screen pixels apart, so the tree is as crisp small as it is large.
      // A sharp screen can show smaller points, so it gets more of them.
      const gap = low ? GAP.low : dpr >= 1.75 ? GAP.sharp : GAP.plain;
      const small = window.matchMedia('(max-width: 48rem)').matches;
      const budget = BUDGET[size][low ? 2 : small ? 1 : 0];
      // The spacing moves in steps, so dragging the window a little does not grow a new tree every frame.
      const pitch = 2 ** (Math.round(Math.log2(gap / scale) * 8) / 8);
      const key = `${pitch}:${budget}`;
      if (grownFor !== key) {
        if (growing !== key) {
          growing = key;
          growTree({ kind: size, pitch, budget }).then((tree) => {
            if (growing !== key) return;
            grown = tree; grownFor = key; growing = '';
            later?.();
          });
        }
        return null;
      }

      const { points, n } = grown;
      const ox = w / 2 - ((box.x0 + box.x1) / 2) * scale;
      // The tree stands in the middle of its space, a little low, as a pot stands on a shelf.
      const oy = h - Math.max(3, (h - tall * scale) * 0.42) + box.y0 * scale;
      const home = new Float32Array(n * 3), look = new Float32Array(n * 4), move = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const at = i * STRIDE;
        home[i * 3] = ox + points[at] * scale; home[i * 3 + 1] = oy - points[at + 1] * scale; home[i * 3 + 2] = points[at + 2] * scale;
        look.set(points.subarray(at + 3, at + 7), i * 4);
        // How far a point sways: the pot and the trunk stay put, the pads move. A pad shares one phase, so it bobs as one.
        move[i * 4] = points[at + 9];
        move[i * 4 + 1] = points[at + 10];
        move[i * 4 + 2] = points[at + 8];
        // How much a point gives to the pointer: leaves a lot, the trunk and the pot a little.
        move[i * 4 + 3] = points[at + 7];
      }
      const spacing = grown.pitch * scale;
      return {
        n, home, look, move, scale,
        dot: Math.min(4, Math.max(1.15, spacing * FILL)),
        dayDot: Math.min(4.6, Math.max(1.3, spacing * FILL_DAY)),
        // What one point hides: its own dot and the gap around it.
        cover: spacing * 1.08,
        crown: { x: ox + box.cx * scale, y: oy - box.cy * scale, r: box.cr * scale },
        // The view turns about the middle of the pot's base, so the pot stays where it stands.
        pivot: { x: ox + box.px * scale, y: oy - box.py * scale },
        ground: oy,
      };
    },
  };
};
