// A living contour map: hills drawn as contour lines, with small lights travelling between beacons on the peaks.
// The land rises under the pointer and ripples where it is pressed. The canvas never takes pointer events, so it
// cannot block scrolling or clicks. It is decoration: say what it shows in `label`, and keep real facts in text nearby.
// The page sets how far each edge fades with --map-fade and --map-fade-from (see particles/contourField.js).
import { useEffect, useRef } from 'react';
import { createContourField } from '../../particles/contourField';
import styles from './ContourMap.module.css';

const ContourMap = ({ label, className = '' }) => {
  const canvas = useRef(null);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.noAnimations === 'true';
    const field = createContourField(canvas.current, { still });
    return () => field.destroy();
  }, []);

  return (
    <div className={`${styles.map} ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-map data-print-hide>
      <canvas ref={canvas} className={styles.canvas} />
    </div>
  );
};

export default ContourMap;
