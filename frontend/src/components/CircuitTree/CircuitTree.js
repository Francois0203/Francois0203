// A tree drawn as circuit traces in thousands of small points. It grows when first seen, then small lights run up it
// and the leaves part under the pointer. The canvas never takes pointer events, so it cannot block scrolling or clicks.
// It is decoration: say what it shows in `label`, and keep real facts in text nearby.
// The page sets where the tree stands inside the box with --tree-inset (top right bottom left).
import { useEffect, useRef } from 'react';
import { createCircuitField } from '../../particles/circuitField';
import styles from './CircuitTree.module.css';

const CircuitTree = ({ label, className = '' }) => {
  const canvas = useRef(null);
  const stage = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    // Held still for anyone who asked for less motion, and on weak devices.
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.noAnimations === 'true' || root.dataset.tier === 'low';
    const field = createCircuitField(canvas.current, stage.current, { still });
    return () => field.destroy();
  }, []);

  return (
    <div className={`${styles.tree} ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-print-hide>
      <canvas ref={canvas} className={styles.canvas} />
      <div ref={stage} className={styles.stage} />
    </div>
  );
};

export default CircuitTree;
