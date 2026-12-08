import { useEffect, useRef } from 'react';
import styles from './Backdrop.module.css';

const MOTES = Array.from({ length: 14 }, (_, i) => i);

// The picture behind every page: soft fields of colour, map contour lines, and a few stars at night.
// A handful of specks drift over it: pollen in the sun by day, fireflies and glints at night.
// They are tiny layers moved by CSS alone, so nothing is redrawn and no script runs per frame.
const Backdrop = () => {
  const node = useRef(null);

  // Nobody sees a hidden tab, so the specks stand still until it is looked at again.
  useEffect(() => {
    const sync = () => node.current?.toggleAttribute('data-paused', document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  return (
    <div ref={node} className={styles.backdrop} aria-hidden="true" data-print-hide>
      <div className={styles.fields} />
      <div className={styles.contours} />
      <div className={styles.stars} />
      <div className={styles.air}>
        {MOTES.map(i => <i key={i} className={styles.mote} />)}
        <i className={styles.streak} />
      </div>
    </div>
  );
};

export default Backdrop;
