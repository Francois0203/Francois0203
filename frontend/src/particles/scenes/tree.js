// The site's tree as a particle scene. size: 'tree' | 'sapling'.
import { growTree } from '../grow';

const PALETTE = [
  '--tree-bark-1', '--tree-bark-2', '--tree-bark-3',
  '--tree-leaf-1', '--tree-leaf-2', '--tree-leaf-3', '--tree-leaf-4', '--tree-leaf-5', '--tree-leaf-6',
  '--tree-ground',
];

export const treeScene = (size = 'tree') => {
  let grown = null, grownFor = 0;
  return {
    palette: PALETTE,
    motes: '--tree-mote',
    breeze: 1,
    build(w, h, { low }) {
      // Fewer points on small screens and weak machines; the shape stays the same.
      const small = window.matchMedia('(max-width: 48rem)').matches;
      const count = size === 'sapling' ? (low ? 1400 : 3200) : (low ? 3200 : small ? 6500 : 14000);
      if (!grown || grownFor !== count) {
        grown = growTree({ count, forks: size === 'sapling' ? 6 : 9 });
        // Drawn in this order: wood first, then leaves from shade to light, so the bright ones sit on top.
        grown.points.sort((a, b) => a.slot - b.slot);
        grownFor = count;
      }
      const n = grown.points.length;
      const scale = Math.min(w / (grown.half * 2 * 1.06), h / (grown.top * 1.06 + 0.06));
      const ox = w / 2;
      const oy = h - Math.max(10, h * 0.04);
      const home = new Float32Array(n * 2), look = new Float32Array(n * 4), sway = new Float32Array(n);
      grown.points.forEach((p, i) => {
        home[i * 2] = ox + p.x * scale; home[i * 2 + 1] = oy - p.y * scale;
        look[i * 4] = p.size; look[i * 4 + 1] = p.slot; look[i * 4 + 2] = p.alpha;
        sway[i] = p.sway;
      });
      return {
        n, states: [home], look, sway,
        unit: Math.max(0.85, Math.min(1.25, scale / 330)),
        crown: { x: ox + grown.crown.x * scale, y: oy - grown.crown.y * scale, r: grown.crown.r * scale },
      };
    },
  };
};
