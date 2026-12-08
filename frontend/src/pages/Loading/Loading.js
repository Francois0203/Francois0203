import { useLayoutEffect, useRef } from 'react';
import { useCopy } from '../../content/copy/store';
import { enter } from './stage';
import styles from './Loading.module.css';

// Shown while a page loads: dust gathers into the logo and its three nodes light in turn, like a small pipeline.
// The box is sized here and the picture is laid over it, so nothing moves when either arrives or leaves.
const Loading = () => {
  const { loading } = useCopy('site');
  const stage = useRef(null);
  useLayoutEffect(() => enter(stage.current), []);
  return (
    <div className={styles.wrap} role="status">
      <div ref={stage} className={styles.stage} aria-hidden="true" />
      <p className={styles.text}>{loading}</p>
    </div>
  );
};

export default Loading;
