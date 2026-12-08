import { sound } from '../../audio';
import styles from './Chip.module.css';

// A small glass pill. Plain by default; give it onToggle and it becomes a switch you can press on and off.
// tone: accent | second | info | warn | ok | danger | pop colours the dot.
const Chip = ({ tone, dot = false, pressed = false, onToggle, className = '', children, ...rest }) => {
  const classes = ['glass-chip', styles.chip, className].filter(Boolean).join(' ');
  const inside = <>{(dot || tone) && <span className={styles.dot} aria-hidden="true" />}{children}</>;
  if (!onToggle) return <span className={classes} data-tone={tone} {...rest}>{inside}</span>;
  const flip = () => { sound.play(pressed ? 'off' : 'on'); onToggle(!pressed); };
  return (
    <button type="button" className={`${classes} ${styles.toggle}`} data-tone={tone} aria-pressed={pressed} onClick={flip} {...rest}>
      {inside}
    </button>
  );
};

export default Chip;
