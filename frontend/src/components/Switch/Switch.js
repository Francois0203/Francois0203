import { sound } from '../../audio';
import styles from './Switch.module.css';

// An on/off switch: a glass knob that slides in a well. The label is the children.
const Switch = ({ checked, onChange, children, className = '', ...rest }) => (
  <label className={`${styles.wrap} ${className}`}>
    <input
      type="checkbox"
      role="switch"
      className={styles.input}
      checked={checked}
      onChange={(e) => { sound.play(e.target.checked ? 'on' : 'off'); onChange?.(e.target.checked, e); }}
      {...rest}
    />
    <span className={styles.track} aria-hidden="true"><span className={styles.knob} /></span>
    {children && <span className={styles.text}>{children}</span>}
  </label>
);

export default Switch;
