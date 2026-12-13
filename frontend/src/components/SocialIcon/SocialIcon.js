import { useSyncExternalStore } from 'react';
import styles from './SocialIcon.module.css';

const hostOf = (url) => { try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };

// The key from the record wins. Without one the link's own address decides, and anything unknown gets a globe.
// Returns the platform key too, so the stylesheet can give each mark its brand colour.
const markFor = ({ MARKS, Mail, Globe }, name, url) => {
  const key = String(name ?? '').trim().toLowerCase();
  if (MARKS[key]) return [key, MARKS[key][0]];
  if (/^mailto:/i.test(url ?? '')) return ['email', Mail];
  const host = hostOf(url);
  const found = host && Object.entries(MARKS).find(([, [, ...hosts]]) => hosts.some(h => host === h || host.endsWith(`.${h}`)));
  return found ? [found[0], found[1][0]] : ['website', Globe];
};

// The drawings are fetched once, the first time any mark is shown.
let marks = null;
let asked = false;
const waiting = new Set();
const subscribe = (wake) => {
  waiting.add(wake);
  if (!asked) {
    asked = true;
    import('./marks').then((m) => { marks = m; waiting.forEach(w => w()); }).catch(() => { asked = false; });
  }
  return () => waiting.delete(wake);
};
const current = () => marks;

// A small brand mark in its platform's colour. The words name the link, so the mark is hidden from screen readers.
// Until the drawings arrive an empty box of the same size holds the place, so nothing shifts.
const SocialIcon = ({ name, url, className = '' }) => {
  const set = useSyncExternalStore(subscribe, current, current);
  if (!set) return <span className={`${styles.icon} ${className}`} aria-hidden="true" />;
  const [key, Mark] = markFor(set, name, url);
  return <Mark className={`${styles.icon} ${className}`} data-mark={key} aria-hidden="true" focusable="false" />;
};

export default SocialIcon;
