import { useCopy } from '../../content/copy/store';
import styles from './Loading.module.css';

// Shown while a page loads: a glass pill with five steps lighting in turn, like a small pipeline.
const Loading = () => {
  const { loading } = useCopy('site');
  return (
    <div className={styles.wrap} role="status">
      <div className={`glass-card ${styles.pill}`}>
        <span className={styles.steps} aria-hidden="true">
          {[0, 1, 2, 3, 4].map(i => <i key={i} style={{ '--i': i }} />)}
        </span>
        <span className={styles.text}>{loading}</span>
      </div>
    </div>
  );
};

export default Loading;
