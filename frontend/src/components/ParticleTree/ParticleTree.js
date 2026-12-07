// The site's tree, drawn from thousands of small points. It sways, and parts around the pointer or a finger.
// size: 'tree' | 'sapling'.
import { useMemo } from 'react';
import Particles from '../Particles';
import { treeScene } from '../../particles/scenes/tree';

const ParticleTree = ({ size = 'tree', label, className = '' }) => {
  const scene = useMemo(() => treeScene(size), [size]);
  return <Particles scene={scene} label={label} className={className} />;
};

export default ParticleTree;
