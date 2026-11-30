import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Monogram from '../Monogram';
import ThemeSwitch from '../ThemeSwitch';
import MotionSwitch from '../MotionSwitch';
import CvButton from '../CvButton';
import Chip from '../Chip';
import useAuth from '../../hooks/useAuth';
import usePortfolioData from '../../hooks/usePortfolioData';
import { useCopy } from '../../content/copy/store';
import styles from './Nav.module.css';

const Nav = ({ links = [] }) => {
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState(null);
  const { pathname } = useLocation();
  const words = useCopy('a11y');
  const site = useCopy('site');
  const { data } = usePortfolioData();
  const { isAdmin } = useAuth();
  const name = data?.personal?.name || site.name;
  const railRef = useRef(null);
  const pages = links.filter(l => l.to !== '/');

  useEffect(() => {
    // Re-render only when the bar crosses the line, not on every scroll event.
    let was = null;
    const onScroll = () => {
      const now = window.scrollY > 24;
      if (now !== was) { was = now; setStuck(now); }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The raised key slides under whichever link is hovered, else the current page.
  const place = useCallback((el) => {
    const rail = railRef.current;
    if (!rail) return;
    // The text colour follows the pill, so it never matches the pill underneath it.
    rail.querySelectorAll('[data-pill]').forEach(n => { if (n !== el) n.removeAttribute('data-pill'); });
    el?.setAttribute('data-pill', '');
    if (!el) { rail.style.setProperty('--io', '0'); return; }
    rail.style.setProperty('--io', '1');
    rail.style.setProperty('--ix', `${el.offsetLeft}px`);
    rail.style.setProperty('--iw', `${el.offsetWidth}px`);
  }, []);

  const current = () => railRef.current?.querySelector('[aria-current="page"]') ?? null;

  useLayoutEffect(() => { place(spot ?? current()); });

  useEffect(() => {
    const onResize = () => place(current());
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [place, pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className={styles.wrap} data-stuck={stuck ? '' : undefined} data-print-hide>
        <div className={`panel stripe ${styles.bar}`}>
          <NavLink to="/" end className={styles.mark} onClick={close} aria-label={words.homeLink}>
            <Monogram size={30} />
            <span className={styles.markName}>{name}</span>
          </NavLink>

          <nav className={styles.routes} aria-label={words.siteNav} ref={railRef} onPointerLeave={() => setSpot(null)}>
            <span className={styles.indicator} aria-hidden="true" />
            {pages.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                className={styles.route}
                onPointerEnter={(e) => setSpot(e.currentTarget)}
                onFocus={(e) => setSpot(e.currentTarget)}
                onBlur={() => setSpot(null)}
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className={styles.controls}>
            {/* Only a signed-in admin ever sees this shortcut. */}
            {isAdmin && (
              <Chip as={Link} to="/admin" dot="ink" className={styles.admin}>{site.adminLink}</Chip>
            )}
            <CvButton className={styles.cv} />
            <ThemeSwitch />
            <MotionSwitch />

            <button
              type="button"
              className={styles.menu}
              onClick={() => setOpen(v => !v)}
              aria-expanded={open}
              aria-label={open ? words.closeMenu : words.openMenu}
            >
              <span className={styles.bars} data-open={open ? '' : undefined} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className={styles.sheet} data-open={open ? '' : undefined} hidden={!open} data-print-hide>
        <nav aria-label={words.siteNav} className={styles.sheetNav}>
          {links.map(({ label, to, blurb, tone }, i) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={close}
              className={`panel ${styles.big}`}
              data-tone={tone}
              style={{ '--i': i }}
            >
              <span className={styles.bigDot} aria-hidden="true" />
              <span className={styles.bigText}>
                {label}
                <span className={styles.bigBlurb}>{blurb}</span>
              </span>
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  );
};

export default Nav;
