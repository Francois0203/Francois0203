import Button from '../Button';
import { useSound } from '../../hooks/useSound';
import { useCopy } from '../../content/copy/store';
import styles from './SoundToggle.module.css';

// A small speaker. Button sounds are on until this is pressed, and the choice is remembered.
const SoundToggle = ({ size = 'md', className = '' }) => {
  const { on, toggle } = useSound();
  const copy = useCopy('a11y');
  const label = on ? copy.soundOff : copy.soundOn;

  const picture = (
    <svg className={styles.picture} data-on={on} viewBox="0 0 24 24" aria-hidden="true">
      <path className={styles.cone} d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z" />
      <path className={styles.wave} d="M15.2 9.2a4 4 0 0 1 0 5.6" />
      <path className={styles.wave} d="M17.9 6.6a7.6 7.6 0 0 1 0 10.8" />
      <path className={styles.slash} d="M15.5 9.5l5 5m0-5l-5 5" />
    </svg>
  );

  // The switch makes its own sound when turned on, so the button's tap is not needed on top of it.
  return <Button variant="quiet" size={size} round icon={picture} aria-label={label} title={label} aria-pressed={on} onClick={toggle} className={className} data-print-hide />;
};

export default SoundToggle;
