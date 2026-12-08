// A glass window whose picture is made of particles and plays as it scrolls through the screen, then plays
// backwards when you scroll back. The pointer stirs the particles.
// scene: (narrow) => a particle scene (see particles/field.js). Its `labels` are laid over the picture as real text.
// A label may also set wide (most width, as a share of the picture), tone: 'quiet', sub (a second, quieter line), align: 'end' and snap (fades by the clock).
// label: what the picture shows, for screen readers. children: the same facts as visible text, under the picture.
// from / to: where on the screen (share of its height, at the window's top edge) the play starts and ends.
// Motion off shows the finished picture.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { watchProgress } from '../../scroll/progress';
import Particles from '../Particles';
import { sound } from '../../audio';
import styles from './DiagramWindow.module.css';

const NARROW = 460;

const DiagramWindow = ({ title, label, scene, from = 0.92, to = 0.28, className = '', children }) => {
  const node = useRef(null);
  const stage = useRef(null);
  const field = useRef(null);
  const rung = useRef(0);
  const [narrow, setNarrow] = useState(false);
  const built = useMemo(() => scene(narrow), [scene, narrow]);

  // The first time the picture plays to its end it rings once. A picture that starts finished stays quiet.
  const draw = (p) => {
    field.current?.progress(p);
    if (p < 0.9 && !rung.current) rung.current = 1;
    else if (p >= 0.995 && rung.current === 1) { rung.current = 2; sound.play('chime'); }
  };

  useEffect(() => watchProgress(node.current, { from, to, draw }), [from, to]);

  // Only crossing the one breakpoint changes state, so resizing does not re-render on every pixel.
  // Measured before the first paint, so a narrow window never shows its wide shape first and then jumps.
  useLayoutEffect(() => {
    setNarrow(stage.current.getBoundingClientRect().width < NARROW);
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
            data-tone={item.tone}
            data-snap={item.snap ? '' : undefined}
            aria-hidden="true"
            style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%`, maxWidth: item.wide ? `${item.wide * 100}%` : undefined, '--from': item.from, '--over': item.over, '--floor': item.floor }}
          >
            {item.text}
            {item.sub && <small className={styles.sub}>{item.sub}</small>}
          </span>
        ))}
      </div>
      {children && <figcaption className={styles.facts}>{children}</figcaption>}
    </figure>
  );
};

export default DiagramWindow;
