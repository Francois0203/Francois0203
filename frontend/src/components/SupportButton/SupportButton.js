// The support button: a glossy marigold pill with a heart that fills and beats under the pointer, and lets a few small hearts go when pressed.
// It is always an outside link that opens in a new tab. note is read out by screen readers only.
import { useCallback, useEffect, useRef, useState } from 'react';
import Button from '../Button';
import { sound } from '../../audio';
import styles from './SupportButton.module.css';

const HEART = 'M12 20.3 4.6 13a4.9 4.9 0 0 1 0-7 5 5 0 0 1 7 0l.4.4.4-.4a5 5 0 0 1 7 0 4.9 4.9 0 0 1 0 7L12 20.3Z';
const PIECES = 6;

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.noAnimations === 'true';

// The small solid heart, shared with the footer link.
export const Heart = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={HEART} /></svg>
);

const Out = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg>
);

const SupportButton = ({ href, note, size = 'cta', className = '', children }) => {
  const wrap = useRef(null);
  const [seen, setSeen] = useState(false);
  const [loved, setLoved] = useState(false);
  const [burst, setBurst] = useState(0);
  const back = useRef(null);

  // One sheen as it scrolls into view, so a phone with no hover still sees it shine.
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      watch.disconnect();
    }, { threshold: 0.9 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => () => { if (back.current) document.removeEventListener('visibilitychange', back.current); }, []);

  const thank = useCallback((heard) => {
    setLoved(true);
    if (heard) sound.play('thanks');
    if (!calm()) setBurst(n => n + 1);
  }, []);

  const down = (e) => { if (e.button === 0) thank(true); };

  const click = (e) => {
    // A press from the keyboard has no finger-down, so it is thanked here.
    if (e.detail === 0) thank(true);
    // The new tab covers the hearts, so they are let go once more when the visitor comes back.
    if (back.current) return;
    back.current = () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', back.current);
      back.current = null;
      thank(false);
    };
    document.addEventListener('visibilitychange', back.current);
  };

  return (
    <span ref={wrap} className={`${styles.wrap} ${className}`} data-seen={seen ? '' : undefined} data-loved={loved ? '' : undefined}>
      <Button size={size} pop mute href={href} target="_blank" rel="noopener noreferrer" className={styles.button} onPointerDown={down} onClick={click}>
        <span className={styles.sweep} aria-hidden="true" />
        <span className={styles.heart} aria-hidden="true">
          <svg key={`heart${burst}`} className={burst ? styles.pulse : undefined} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path className={styles.fill} fill="currentColor" stroke="none" d={HEART} />
            <path d={HEART} />
          </svg>
          {burst > 0 && (
            <span key={burst} className={styles.burst} onAnimationEnd={(e) => { if (e.target === e.currentTarget.lastElementChild) setBurst(0); }}>
              {Array.from({ length: PIECES }, (_, i) => <Heart key={i} />)}
            </span>
          )}
        </span>
        <span>{children}</span>
        {note && <span className="sr-only"> ({note})</span>}
        <span className={styles.out} aria-hidden="true"><Out /></span>
      </Button>
    </span>
  );
};

export default SupportButton;
