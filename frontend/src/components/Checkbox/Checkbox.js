import { sound } from '../../audio';
import styles from './Checkbox.module.css';

// A tick box in a small well. The label is the children.
const Checkbox = ({ checked, onChange, children, className = '', ...rest }) => (
  <label className={`${styles.wrap} ${className}`}>
    <input
      type="checkbox"
      className={styles.input}
      checked={checked}
      onChange={(e) => { sound.play(e.target.checked ? 'on' : 'off'); onChange?.(e.target.checked, e); }}
      {...rest}
    />
    <span className={styles.box} aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path pathLength="100" d="M3.5 8.5 6.5 11.5 12.5 5" /></svg>
    </span>
    <span className={styles.text}>{children}</span>
  </label>
);

export default Checkbox;
