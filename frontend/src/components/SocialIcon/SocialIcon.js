import { useSyncExternalStore } from 'react';
import styles from './SocialIcon.module.css';

const hostOf = (url) => { try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };

// The key from the record wins. Without one the link's own address decides, and anything unknown gets a globe.
const markFor = ({ MARKS, Mail, Globe }, name, url) => {
  const key = String(name ?? '').trim().toLowerCase();
  if (MARKS[key]) return MARKS[key][0];
  if (/^mailto:/i.test(url ?? '')) return Mail;
  const host = hostOf(url);
  const found = host && Object.values(MARKS).find(([, ...hosts]) => hosts.some(h => host === h || host.endsWith(`.${h}`)));
  return found ? found[0] : Globe;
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

// A small brand mark that takes the colour of the words beside it. The words name the link, so the mark is hidden from screen readers.
// Until the drawings arrive an empty box of the same size holds the place, so nothing shifts.
const SocialIcon = ({ name, url, className = '' }) => {
  const set = useSyncExternalStore(subscribe, current, current);
  if (!set) return <span className={`${styles.icon} ${className}`} aria-hidden="true" />;
  const Mark = markFor(set, name, url);
  return <Mark className={`${styles.icon} ${className}`} aria-hidden="true" focusable="false" />;
};

export default SocialIcon;
