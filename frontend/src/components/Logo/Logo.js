import styles from './Logo.module.css';

// The mark: a small tree drawn the way a branching diagram is, a trunk that splits into three nodes.
// `size` is its height and width in pixels; give `title` only where the logo stands alone as a label.
const Logo = ({ size = 28, title, className = '' }) => (
  <svg
    className={`${styles.logo} ${className}`}
    viewBox="0 0 32 32"
    width={size}
    height={size}
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
  >
    <path className={styles.wood} d="M16 29V15.5M16 21.5c0-6.5-8-5-8-11.5M16 19.5c0-6 8-5 8-10.5M16 15.5V8" />
    <circle className={styles.leaf} cx="8" cy="7.6" r="3" />
    <circle className={styles.leaf} cx="16" cy="5" r="3" />
    <circle className={styles.leaf} cx="24" cy="6.6" r="3" />
  </svg>
);

export default Logo;
