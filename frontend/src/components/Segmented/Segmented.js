import { useLayoutEffect, useRef } from 'react';
import { sound } from '../../audio';
import styles from './Segmented.module.css';

// A row of choices where one is picked, with a glass thumb that slides to it. options: [{ value, label }].
const Segmented = ({ options, value, onChange, label, className = '' }) => {
  const rail = useRef(null);

  // The thumb is placed from the picked button's own box, so any label width works.
  useLayoutEffect(() => {
    const el = rail.current;
    const picked = el?.querySelector('[aria-checked="true"]');
    if (!picked) return undefined;
    const place = () => {
      el.style.setProperty('--x', `${picked.offsetLeft}px`);
      el.style.setProperty('--w', `${picked.offsetWidth}px`);
    };
    place();
    const sized = new ResizeObserver(place);
    sized.observe(el);
    return () => sized.disconnect();
  }, [value, options]);

  const pick = (v) => { if (v !== value) { sound.play('slide'); onChange?.(v); } };

  const keys = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = options.findIndex(o => o.value === value);
    const next = options[(i + step + options.length) % options.length];
    pick(next.value);
    rail.current?.querySelector(`[data-value="${CSS.escape(String(next.value))}"]`)?.focus();
  };

  return (
    <div ref={rail} className={`glass-well ${styles.rail} ${className}`} role="radiogroup" aria-label={label} onKeyDown={keys}>
      <span className={styles.thumb} aria-hidden="true" />
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          data-value={o.value}
          className={styles.option}
          onClick={() => pick(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
};

export default Segmented;
