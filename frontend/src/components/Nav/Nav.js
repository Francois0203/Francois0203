import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Logo from '../Logo';
import ThemeToggle from '../ThemeToggle';
import SoundToggle from '../SoundToggle';
import { Bone } from '../Skeleton';
import usePortfolio from '../../hooks/usePortfolio';
import { useCopy } from '../../content/copy/store';
import { lockScroll } from '../../scroll/smooth';
import { sound } from '../../audio';
import styles from './Nav.module.css';

export const NAV_LINKS = [
  { to: '/', key: 'navHome', end: true },
  { to: '/experience', key: 'navExperience' },
  { to: '/projects', key: 'navProjects' },
  { to: '/about', key: 'navAbout' },
  { to: '/contact', key: 'navContact' },
];

// The floating glass bar. A glass pill sits under the current page and slides when the page changes.
const Nav = () => {
  const { pathname } = useLocation();
  const t = useCopy('shell');
  const words = useCopy('a11y');
  const { data } = usePortfolio();
  const name = data?.personal?.name;
  const [open, setOpen] = useState(false);
  const header = useRef(null);
  const rail = useRef(null);
  const here = NAV_LINKS.find(l => (l.end ? pathname === l.to : pathname.startsWith(l.to)));

  // The pill is placed from the current link's own box, once per page change, and CSS eases it there.
  const place = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    const current = el.querySelector('[aria-current="page"]');
    if (!current) { el.style.setProperty('--pill-on', '0'); return; }
    el.style.setProperty('--pill-on', '1');
    el.style.setProperty('--pill-x', `${current.offsetLeft}px`);
    el.style.setProperty('--pill-w', `${current.offsetWidth}px`);
  }, []);

  useLayoutEffect(() => { place(); }, [place, pathname, t]);

  useEffect(() => {
    const el = rail.current;
    // The first placement must not slide in from the corner.
    const ready = requestAnimationFrame(() => { if (el) el.dataset.ready = ''; });
    const sized = new ResizeObserver(place);
    if (el) sized.observe(el);
    document.fonts?.ready.then(place);
    return () => { cancelAnimationFrame(ready); sized.disconnect(); };
  }, [place]);

  useEffect(() => { setOpen(false); }, [pathname]);

  // Every page change, from any link, gets one breath of air.
  const was = useRef(pathname);
  useEffect(() => {
    if (was.current === pathname) return;
    was.current = pathname;
    sound.play('whoosh');
  }, [pathname]);

  const pop = () => sound.play('press');

  // The open phone menu holds the page still, keeps Tab inside the bar and the sheet, and closes on Escape.
  useEffect(() => {
    if (!open) return undefined;
    const unlock = lockScroll();
    const onKey = (e) => {
      if (e.key === 'Escape') { setOpen(false); header.current?.querySelector('[aria-controls="site-menu"]')?.focus(); return; }
      if (e.key !== 'Tab') return;
      const all = [...header.current.querySelectorAll('a[href], button:not([disabled])')].filter(n => n.offsetParent !== null);
      const first = all[0];
      const last = all[all.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const narrow = window.matchMedia('(min-width: 54rem)');
    const onWide = () => { if (narrow.matches) setOpen(false); };
    narrow.addEventListener('change', onWide);
    return () => { unlock(); document.removeEventListener('keydown', onKey); narrow.removeEventListener('change', onWide); };
  }, [open]);

  return (
    <header ref={header} className={styles.wrap} data-open={open ? '' : undefined} data-print-hide>
      {open && <div className={styles.scrim} onClick={() => setOpen(false)} aria-hidden="true" />}
      <div className={`glass-nav ${styles.bar}`}>
        <Link to="/" className={styles.brand} aria-label={name ? `${name}, ${words.homeLink}` : words.homeLink}>
          <Logo size={26} />
          {name ? <span className={styles.name}>{name}</span> : <Bone w="7.5rem" h="0.9rem" />}
        </Link>

        <nav className={styles.nav} aria-label={words.siteNav}>
          <ul ref={rail} className={styles.rail}>
            <li className={styles.pill} aria-hidden="true" />
            {NAV_LINKS.map(l => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.end} className={styles.link} onPointerDown={pop}>{t[l.key]}</NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* On a phone the bar names the current page, since the links are folded away. */}
        <span className={styles.here} aria-hidden="true">{here ? t[here.key] : ''}</span>

        <div className={styles.tools}>
          <SoundToggle size="sm" />
          <ThemeToggle size="sm" />
          <button
            type="button"
            className={styles.menu}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? words.closeMenu : words.openMenu}
            onClick={() => { sound.play(open ? 'off' : 'on'); setOpen(o => !o); }}
          >
            <span className={styles.bars} aria-hidden="true"><i /><i /></span>
          </button>
        </div>
      </div>

      <div id="site-menu" className={`glass-panel ${styles.sheet}`} hidden={!open} data-lenis-prevent>
        <p className={styles.sheetTitle}>{t.menuTitle}</p>
        <ul className={styles.sheetList}>
          {NAV_LINKS.map((l, i) => (
            <li key={l.to} style={{ '--i': i }}>
              <NavLink to={l.to} end={l.end} className={styles.sheetLink} onPointerDown={pop}>
                {t[l.key]}
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10h12M11.5 5.5 16 10l-4.5 4.5" /></svg>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
};

export default Nav;
