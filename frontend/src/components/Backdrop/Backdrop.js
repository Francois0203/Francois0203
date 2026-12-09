import { useEffect, useRef } from 'react';
import styles from './Backdrop.module.css';

const MOTES = Array.from({ length: 14 }, (_, i) => i);
const FLIES = Array.from({ length: 6 }, (_, i) => i);
const TWINKLES = Array.from({ length: 5 }, (_, i) => i);

// The picture behind every page. By day: a sunlit sky with light rays, soft cloud and map contour lines.
// By night: a star field with a faint Milky Way, a soft aurora, the moon and fireflies low down.
// Every big layer is painted once and never moves. Only tiny specks animate, by CSS alone, so the glass above is not redrawn.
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
      <div className={styles.rays} />
      <div className={styles.aurora} />
      <div className={styles.stars} />
      <div className={styles.contours} />
      <div className={styles.moon} />
      <div className={styles.air}>
        {MOTES.map(i => <i key={i} className={styles.mote} />)}
        {FLIES.map(i => <i key={i} className={styles.fly} />)}
        {TWINKLES.map(i => <i key={i} className={styles.twinkle} />)}
        <i className={styles.streak} />
      </div>
    </div>
  );
};

export default Backdrop;
