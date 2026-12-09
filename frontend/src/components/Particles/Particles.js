// A canvas of particles that draws one scene (see particles/field.js for what a scene is).
// The ref gives progress(p), for scroll-driven scenes. The canvas never takes pointer events, so it cannot block
// scrolling or clicks. It is decoration: say what it shows in `label`, and keep real facts in text nearby.
import { useEffect, useImperativeHandle, useRef } from 'react';
import { createField } from '../../particles/field';
import styles from './Particles.module.css';

const Particles = ({ scene, label, className = '', ref }) => {
  const canvas = useRef(null);
  const field = useRef(null);
  const last = useRef(0);

  useImperativeHandle(ref, () => ({
    progress: (p) => { last.current = p; field.current?.progress(p); },
  }), []);

  useEffect(() => {
    let live = true;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.noAnimations === 'true';
    // Words are drawn from the site's font, so the scene waits until the font is in.
    document.fonts.ready.then(() => {
      if (!live) return;
      // A scene may bring its own field, as the tree does.
      field.current = (scene.field ?? createField)(canvas.current, scene, { still });
      field.current.progress(last.current);
    });
    return () => { live = false; field.current?.destroy(); field.current = null; };
  }, [scene]);

  return (
    <div className={`${styles.particles} ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-print-hide>
      <canvas ref={canvas} className={styles.canvas} />
    </div>
  );
};

export default Particles;
