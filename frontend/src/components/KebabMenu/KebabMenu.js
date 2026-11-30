import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './KebabMenu.module.css';

const GAP = 6;
const EDGE = 8;

// Closes whichever menu is open, so only one is ever open at a time.
let closeOpen = null;

// The one "more actions" menu for every admin list item. Danger items (Delete) sit last, after a line.
const KebabMenu = ({ items = [], ariaLabel = 'More actions' }) => {
  const shown = items.filter(Boolean);
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const anchor = useRef(null);
  const id = useId();

  const close = useCallback((refocus = false) => {
    setOpen(false);
    setSpot(null);
    if (refocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const show = () => {
    if (closeOpen && closeOpen !== close) closeOpen();
    closeOpen = close;
    setOpen(true);
  };

  // Pin under the button, flip up when there is no room below, and stay inside the screen.
  useLayoutEffect(() => {
    if (!open) return;
    const r = triggerRef.current?.getBoundingClientRect();
    const menu = menuRef.current;
    if (!r || !menu) return;
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    const up = r.bottom + GAP + h > window.innerHeight - EDGE && r.top - GAP - h >= EDGE;
    anchor.current = r.top;
    setSpot({
      top: up ? r.top - GAP - h : Math.min(r.bottom + GAP, window.innerHeight - h - EDGE),
      left: Math.max(EDGE, Math.min(r.right - w, window.innerWidth - w - EDGE)),
      up,
    });
  }, [open]);

  // Focus the first item once placed, so arrow keys work straight away.
  useEffect(() => {
    if (open && spot) menuRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [open, spot]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!triggerRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) close();
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(true); } };
    // Close once the button has scrolled away, not on a stray pixel of momentum scroll.
    const onScroll = () => {
      const top = triggerRef.current?.getBoundingClientRect().top;
      if (top == null || Math.abs(top - anchor.current) > 4) close();
    };
    const onResize = () => close();
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      if (closeOpen === close) closeOpen = null;
    };
  }, [open, close]);

  const onMenuKey = (e) => {
    const buttons = [...menuRef.current.querySelectorAll('[role="menuitem"]')];
    const i = buttons.indexOf(document.activeElement);
    const go = (n) => { e.preventDefault(); buttons[(n + buttons.length) % buttons.length]?.focus(); };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(buttons.length - 1);
    else if (e.key === 'Tab') { e.preventDefault(); close(true); }
  };

  if (!shown.length) return null;

  const firstDanger = shown.findIndex(item => item.danger);

  return (
    <div className={styles.wrap}>
      <button
        ref={triggerRef}
        type="button"
        id={`${id}-button`}
        className={styles.trigger}
        onClick={(e) => { e.stopPropagation(); if (open) close(); else show(); }}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); show(); } }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        aria-label={ariaLabel}
      >
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="10" cy="4" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="10" cy="16" r="1.5" />
        </svg>
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          id={`${id}-menu`}
          className={styles.menu}
          role="menu"
          aria-labelledby={`${id}-button`}
          data-up={spot?.up ? '' : undefined}
          style={spot ? { top: spot.top, left: spot.left } : { top: 0, left: 0, visibility: 'hidden' }}
          onKeyDown={onMenuKey}
        >
          {shown.map((item, i) => (
            <Fragment key={item.label}>
              {i === firstDanger && i > 0 && <div role="separator" className={styles.sep} />}
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={`${styles.item} ${item.danger ? styles.danger : ''}`}
                onClick={(e) => { e.stopPropagation(); close(true); item.onSelect?.(); }}
              >
                {item.icon && <span className={styles.icon} aria-hidden="true">{item.icon}</span>}
                {item.label}
              </button>
            </Fragment>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
};

export default KebabMenu;
