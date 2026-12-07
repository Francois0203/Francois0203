import styles from './Backdrop.module.css';

// The still picture behind every page: soft fields of colour, map contour lines, and a few stars at night.
// It never moves, so the glass above it only has to blur it once.
const Backdrop = () => (
  <div className={styles.backdrop} aria-hidden="true" data-print-hide>
    <div className={styles.fields} />
    <div className={styles.contours} />
    <div className={styles.stars} />
  </div>
);

export default Backdrop;
