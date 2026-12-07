// A glass window whose picture is made of particles and plays as it scrolls through the screen, then plays
// backwards when you scroll back. The pointer stirs the particles.
// scene: (narrow) => a particle scene (see particles/field.js). Its `labels` are laid over the picture as real text.
// label: what the picture shows, for screen readers. children: the same facts as visible text, under the picture.
// from / to: where on the screen (share of its height, at the window's top edge) the play starts and ends.
// Motion off shows the finished picture.
import { useEffect, useMemo, useRef, useState } from 'react';
import { watchProgress } from '../../scroll/progress';
import Particles from '../Particles';
import styles from './DiagramWindow.module.css';

const NARROW = 460;

const DiagramWindow = ({ title, label, scene, from = 0.92, to = 0.28, className = '', children }) => {
  const node = useRef(null);
  const stage = useRef(null);
  const field = useRef(null);
  const [narrow, setNarrow] = useState(false);
  const built = useMemo(() => scene(narrow), [scene, narrow]);

  useEffect(() => watchProgress(node.current, { from, to, draw: (p) => field.current?.progress(p) }), [from, to]);

  // Only crossing the one breakpoint changes state, so resizing does not re-render on every pixel.
  useEffect(() => {
    const sized = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < NARROW));
    sized.observe(stage.current);
    return () => sized.disconnect();
  }, []);

  return (
    <figure ref={node} className={`glass-panel ${styles.window} ${className}`}>
      <div className={styles.bar} aria-hidden="true">
        <span className={styles.grip}><i /><i /><i /></span>
        <span className={styles.title}>{title}</span>
        <span className={styles.meter}><span className={styles.fill} /></span>
      </div>
      <div ref={stage} className={styles.stage} style={{ aspectRatio: built.aspect }} role="img" aria-label={label ?? title}>
        <Particles ref={field} scene={built} className={styles.canvas} />
        {built.labels?.map((item, i) => (
          <span
            key={`${item.text}-${i}`}
            className={styles.label}
            data-align={item.align}
            aria-hidden="true"
            style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%`, '--from': item.from, '--over': item.over, '--floor': item.floor }}
          >
            {item.text}
          </span>
        ))}
      </div>
      {children && <figcaption className={styles.facts}>{children}</figcaption>}
    </figure>
  );
};

export default DiagramWindow;
