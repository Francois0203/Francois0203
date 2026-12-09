import Button from '../Button';
import { useTheme } from '../../hooks/useTheme';
import { useCopy } from '../../content/copy/store';
import { sound } from '../../audio';
import styles from './ThemeToggle.module.css';

// Day and night. The picture shows where a press leads: the moon by day, the sun by night.
const ThemeToggle = ({ size = 'md', className = '' }) => {
  const { theme, toggleTheme } = useTheme();
  const copy = useCopy('a11y');
  const dark = theme === 'dark';
  const label = dark ? copy.toLight : copy.toDark;

  const press = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    // One switch click both ways, then two notes: up into day, down into night.
    sound.play(dark ? 'day' : 'night');
    toggleTheme({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  const picture = (
    <svg className={styles.picture} data-dark={dark} viewBox="0 0 24 24" aria-hidden="true">
      <g className={styles.sun}>
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
      </g>
      <path className={styles.moon} d="M19.2 14.6A7.8 7.8 0 0 1 9.4 4.8a7.8 7.8 0 1 0 9.8 9.8z" />
    </svg>
  );

  return <Button variant="quiet" size={size} round mute icon={picture} aria-label={label} title={label} onClick={press} className={className} data-print-hide />;
};

export default ThemeToggle;
