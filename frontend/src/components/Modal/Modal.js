import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useCopy } from '../../content/copy/store';
import { lockScroll } from '../../scroll/smooth';
import { sound } from '../../audio';
import styles from './Modal.module.css';

// A glass dialog. Escape, the scrim and the close button all close it.
const Modal = ({ open, onClose, title, size = 'md', tone, children, className = '' }) => {
  const words = useCopy('a11y');
  const panelRef = useRef(null);
  const returnTo = useRef(null);

  const close = useCallback(() => onClose?.(), [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    returnTo.current = document.activeElement;
    const unlock = lockScroll();

    const onKey = (e) => {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;

      // Keep tabbing inside the panel.
      const focusable = panelRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };

    document.addEventListener('keydown', onKey);
    panelRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
      returnTo.current?.focus?.();
    };
  }, [open, close]);

  // Apart from the effect above, which also re-runs when the parent re-renders.
  useEffect(() => {
    if (!open) return undefined;
    sound.play('open');
    return () => sound.play('close');
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className={styles.layer} data-lenis-prevent onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      {/* The dark veil is a sibling, not a parent: a fading parent would stop the glass from blurring the page. */}
      <div className={styles.scrim} aria-hidden="true" />
      <div
        ref={panelRef}
        className={`glass-panel ${styles.panel} ${styles[size]} ${className}`}
        data-tone={tone}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <header className={styles.head}>
          {title && <h2 className={styles.title}>{title}</h2>}
          <button type="button" className={styles.close} onClick={close} aria-label={words.close}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="m5 5 10 10M15 5 5 15" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className={styles.body}>{children}</div>
      </div>
    </div>,
    document.body,
  );
};

export default Modal;
