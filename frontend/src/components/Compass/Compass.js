// A glass survey compass over a contour map. The needle follows the pointer on a spring and wanders when left alone.
// mode: 'about' | 'lost'. A lost compass spins, then settles on the element toward() returns. It is decoration:
// say what it shows in `label`, and keep real facts in text nearby.
import { useEffect, useRef, useState } from 'react';
import { createCompass } from './dial';
import styles from './Compass.module.css';

const Compass = ({ mode = 'about', label, toward, className = '' }) => {
  const canvas = useRef(null);
  const aim = useRef(toward);
  const [off, setOff] = useState(false);

  useEffect(() => { aim.current = toward; }, [toward]);

  useEffect(() => {
    let live = true;
    let dial = null;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.noAnimations === 'true';
    // The letters are set in the site's font, so the dial waits until the font is in.
    document.fonts.ready.then(() => {
      if (!live) return;
      dial = createCompass(canvas.current, { mode, still, toward: () => aim.current?.() });
      if (!dial) setOff(true);
    });
    return () => { live = false; dial?.destroy(); };
  }, [mode]);

  // Without WebGL the slot stays as empty space rather than a broken picture.
  if (off) return <div className={className} aria-hidden="true" />;

  return (
    <div className={`${styles.compass} ${className}`} role="img" aria-label={label} data-print-hide>
      <canvas ref={canvas} className={styles.canvas} />
    </div>
  );
};

export default Compass;
