import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCopy } from '../../content/copy/store';
import styles from './Toast.module.css';

const LIFETIME = { info: 4500, success: 3800, warning: 6500, error: 8000, loading: Infinity };
const MAX_VISIBLE = 4;
const EXIT_MS = 220;

const PATHS = {
  success: <path d="M6 12.5 10.2 16.5 18 8" />,
  error: <path d="M8 8l8 8M16 8l-8 8" />,
  warning: <><path d="M12 7.5v6" /><path d="M12 16.8v.2" /></>,
  info: <><path d="M12 11v6" /><path d="M12 7.6v.2" /></>,
};

// Code anywhere can show a message: import { toast } from '../components/Toast'.
const listeners = new Set();
let queued = [];
const emit = (cmd) => {
  if (listeners.size === 0) { queued.push(cmd); return; }
  listeners.forEach(fn => fn(cmd));
};
let counter = 0;

const make = (type) => (message, options = {}) => {
  const id = options.id ?? `t${(counter += 1)}`;
  emit({ op: 'show', item: { ...options, id, type, message } });
  return id;
};

export const toast = {
  info: make('info'),
  success: make('success'),
  warning: make('warning'),
  error: make('error'),
  // A spinner that turns into success or error when the promise settles.
  promise: (promise, { loading = 'Working on it', success = 'Done', error = 'Something went wrong' } = {}) => {
    const id = make('loading')(loading);
    promise.then(
      () => emit({ op: 'update', id, patch: { type: 'success', message: success } }),
      () => emit({ op: 'update', id, patch: { type: 'error', message: error } }),
    );
    return promise;
  },
};

const Item = ({ item, onDone }) => {
  const words = useCopy('a11y');
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const life = item.duration ?? LIFETIME[item.type];

  useEffect(() => {
    if (leaving) {
      const t = setTimeout(() => onDone(item.id), EXIT_MS);
      return () => clearTimeout(t);
    }
    if (paused || !Number.isFinite(life)) return undefined;
    const t = setTimeout(() => setLeaving(true), life);
    return () => clearTimeout(t);
  }, [leaving, paused, life, onDone, item.id, item.type]);

  const urgent = item.type === 'error' || item.type === 'warning';

  return (
    <div
      className={`glass-panel ${styles.toast}`}
      data-type={item.type}
      data-leaving={leaving ? '' : undefined}
      role={urgent ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <span className={styles.glyph}>
        {item.type === 'loading' ? <span className="spinner" /> : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[item.type]}</svg>
        )}
      </span>
      <div className={styles.body}>
        {item.title && <p className={styles.title}>{item.title}</p>}
        <p className={styles.message}>{item.message}</p>
      </div>
      <button type="button" className={styles.close} onClick={() => setLeaving(true)} aria-label={words.dismiss}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" strokeLinecap="round" /></svg>
      </button>
    </div>
  );
};

// Mounted once in App. Shows the messages sent through `toast`.
const Toaster = () => {
  const words = useCopy('a11y');
  const [list, setList] = useState([]);
  const seen = useRef(false);

  useEffect(() => {
    const handle = ({ op, item, id, patch }) => {
      if (op === 'show' && item.message) setList(prev => [...prev.filter(x => x.id !== item.id), item].slice(-MAX_VISIBLE));
      if (op === 'update') setList(prev => prev.map(x => (x.id === id ? { ...x, ...patch } : x)));
    };
    listeners.add(handle);
    if (!seen.current) { seen.current = true; queued.forEach(handle); queued = []; }
    return () => listeners.delete(handle);
  }, []);

  const remove = useCallback((id) => setList(prev => prev.filter(x => x.id !== id)), []);

  return createPortal(
    <section className={styles.dock} aria-live="polite" aria-label={words.notifications}>
      {list.map(t => <Item key={`${t.id}-${t.type}`} item={t} onDone={remove} />)}
    </section>,
    document.body,
  );
};

export default Toaster;
