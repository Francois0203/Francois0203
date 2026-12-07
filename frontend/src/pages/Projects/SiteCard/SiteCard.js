// One client website: its screenshot in a small browser window, what it is, and a link out.
// On a computer, moving the mouse over the card loads the real site over the screenshot.
import { useEffect, useRef, useState } from 'react';
import Button from '../../../components/Button';
import Chip from '../../../components/Chip';
import { Bone } from '../../../components/Skeleton';
import styles from './SiteCard.module.css';

const FRAME_WIDTH = 1280;
// Must stay inside frame-src in firebase.json, or the browser blocks the frame and leaves a blank box.
const FRAMEABLE = /^https:\/\/[a-z0-9-]+\.(web\.app|firebaseapp\.com)(\/|$)/i;

const linksOf = (site) => (Array.isArray(site?.sites) ? site.sites : [])
  .map(s => (typeof s === 'string' ? { url: s } : s))
  .filter(s => /^https:\/\//.test(s?.url ?? ''));

const hostOf = (url) => { try { return new URL(url).host.replace(/^www\./, ''); } catch { return ''; } };

// Phones, touch screens, data savers and weak machines keep the screenshot.
const liveAllowed = () => window.innerWidth >= 700
  && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  && !navigator.connection?.saveData
  && document.documentElement.dataset.tier !== 'low';

// Only a real mouse move wakes the live site: a card sliding under a still cursor does not, and scrolling puts the screenshot back.
const useLiveHover = (cardRef, allowed) => {
  const [on, setOn] = useState(false);
  const [wanted, setWanted] = useState(false);
  useEffect(() => {
    const card = cardRef.current;
    if (!card || !allowed) return undefined;
    let scrolling = false, timer = 0, lit = false;
    const set = (v) => { if (v !== lit) { lit = v; setOn(v); if (v) setWanted(true); } };
    const move = (e) => { if (!scrolling && e.pointerType === 'mouse') set(true); };
    const leave = () => set(false);
    const scroll = () => {
      scrolling = true;
      set(false);
      clearTimeout(timer);
      timer = setTimeout(() => { scrolling = false; }, 250);
    };
    card.addEventListener('pointermove', move, { passive: true });
    card.addEventListener('pointerleave', leave);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      clearTimeout(timer);
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerleave', leave);
      window.removeEventListener('scroll', scroll);
    };
  }, [cardRef, allowed]);
  return [on, wanted];
};

// The real site, scaled down, with no way to click or focus into it.
const LiveView = ({ url, on }) => {
  const box = useRef(null);
  const [ready, setReady] = useState(false);

  // The scale is written straight to the element, so resizing never re-renders.
  useEffect(() => {
    const el = box.current;
    const sized = new ResizeObserver(([entry]) => el.style.setProperty('--s', (entry.contentRect.width / FRAME_WIDTH).toFixed(4)));
    sized.observe(el);
    return () => sized.disconnect();
  }, []);

  return (
    <div ref={box} className={styles.live} data-show={ready && on ? '' : undefined} aria-hidden="true">
      <iframe
        src={url}
        title=""
        tabIndex={-1}
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin"
        onLoad={() => setTimeout(() => setReady(true), 600)}
      />
    </div>
  );
};

const Out = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg>
);

const SiteCard = ({ site, labels }) => {
  const card = useRef(null);
  const [allowed, setAllowed] = useState(false);
  useEffect(() => { setAllowed(liveAllowed()); }, []);
  const [main, ...more] = linksOf(site);
  const canFrame = allowed && main && main.embeddable !== false && FRAMEABLE.test(main.url);
  const [on, wanted] = useLiveHover(card, canFrame);
  if (!main) return null;

  const name = site.name || hostOf(main.url);
  const tags = Array.isArray(site.tags) ? site.tags.slice(0, 4) : [];
  const stack = Array.isArray(site.stack) ? site.stack.slice(0, 8) : [];
  const code = !site.isPrivate && /^https:\/\/github\.com\//.test(site.githubUrl ?? '') ? site.githubUrl : null;

  return (
    <article ref={card} className={`glass-card ${styles.card}`}>
      <div className={`glass-well ${styles.window}`}>
        <div className={styles.bar} aria-hidden="true">
          <i /><i /><i />
          <span className={styles.address}>{hostOf(main.url)}</span>
        </div>
        <div className={styles.screen}>
          {site.preview
            ? <img className={styles.shot} src={site.preview} alt={`${labels.shotAlt} ${name}`} width="1280" height="800" loading="lazy" decoding="async" />
            : <span className={styles.blank} aria-hidden="true">{name.charAt(0)}</span>}
          {canFrame && wanted && <LiveView url={main.url} on={on} />}
        </div>
      </div>

      <div className={styles.text}>
        <h3 className={styles.name}>{name}</h3>
        {site.tagline && <p className={styles.tagline}>{site.tagline}</p>}
        {site.description && <p className={styles.about}>{site.description}</p>}
        {tags.length > 0 && <ul className={styles.tags}>{tags.map(tag => <li key={tag}><Chip>{tag}</Chip></li>)}</ul>}
        {stack.length > 0 && <p className={styles.stack}><span>{labels.builtWith}</span> {stack.join(', ')}</p>}
      </div>

      <div className={styles.foot}>
        <Button variant="primary" size="sm" href={main.url} target="_blank" rel="noopener noreferrer" iconEnd={<Out />}>{labels.visit}</Button>
        {more.map(m => (
          <a key={m.url} className={styles.link} href={m.url} target="_blank" rel="noopener noreferrer">{m.label || hostOf(m.url)}</a>
        ))}
        {code && <a className={styles.link} href={code} target="_blank" rel="noopener noreferrer">{labels.sourceLink}<span className="sr-only">: {name}</span></a>}
      </div>
    </article>
  );
};

// The same shape as a card, so nothing moves when the real ones arrive.
export const SiteCardSkeleton = () => (
  <div className={`glass-card ${styles.card}`}>
    <div className={`glass-well ${styles.window}`}>
      <div className={styles.bar}><i /><i /><i /></div>
      <div className={styles.screen}><Bone h="100%" r="0" /></div>
    </div>
    <div className={styles.text}>
      <Bone w="55%" h="1.5rem" />
      <Bone w="80%" h="1rem" />
      <Bone h="0.9rem" />
      <Bone h="0.9rem" />
      <Bone w="70%" h="0.9rem" />
      <Bone w="60%" h="1.85rem" r="999px" />
    </div>
    <div className={styles.foot}><Bone w="7rem" h="2.25rem" r="var(--r-field)" /></div>
  </div>
);

export default SiteCard;
