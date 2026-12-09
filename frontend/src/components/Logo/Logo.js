import { VIEW_BOX, SHAPES } from './mark';
import styles from './Logo.module.css';

// The mark, "Strata": three bars stacked on a trunk and a base, layers that add up to a tree. It takes its colours from the theme.
// `size` is its height and width in pixels; give `title` only where the logo stands alone as a label.
const Logo = ({ size = 28, title, className = '' }) => (
  <svg
    className={`${styles.logo} ${className}`}
    viewBox={VIEW_BOX}
    width={size}
    height={size}
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
  >
    {SHAPES.map(shape => <path key={shape.part} className={styles[shape.part]} d={shape.d} />)}
  </svg>
);

export default Logo;
