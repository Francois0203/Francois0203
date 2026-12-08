import { useEffect, useId, useRef, useState } from 'react';
import Button from '../Button';
import { sound } from '../../audio';
import styles from './SplitButton.module.css';

const Caret = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5.5 8 4.5 4.5L14.5 8" /></svg>
);

// A main action with a small menu of other choices beside it. items: [{ label, onSelect, icon? }].
const SplitButton = ({ children, onClick, items = [], menuLabel, variant = 'primary', size = 'md', icon, className = '' }) => {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    wrap.current?.querySelector('[role="menuitem"]')?.focus();
    const away = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const close = (refocus) => {
    setOpen(false);
    if (refocus) wrap.current?.querySelector('[aria-haspopup]')?.focus();
  };

  const keys = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(true); return; }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const list = [...wrap.current.querySelectorAll('[role="menuitem"]')];
    list[(list.indexOf(document.activeElement) + step + list.length) % list.length]?.focus();
  };

  return (
    <div ref={wrap} className={`${styles.wrap} ${className}`}>
      <Button variant={variant} size={size} icon={icon} onClick={onClick} className={styles.main}>{children}</Button>
      <Button variant={variant} size={size} className={styles.more} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={menuLabel} onClick={() => setOpen(o => !o)} icon={<Caret />} />
      {open && (
        <div id={id} className={`glass-panel ${styles.menu}`} role="menu" aria-label={menuLabel} onKeyDown={keys}>
          {items.map(item => (
            <button key={item.label} type="button" role="menuitem" className={styles.item} onClick={() => { sound.play('release'); close(true); item.onSelect?.(); }}>
              {item.icon && <span className={styles.itemIcon} aria-hidden="true">{item.icon}</span>}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default SplitButton;
