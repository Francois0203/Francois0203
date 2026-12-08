// One button for the whole site.
// variant: primary | secondary | glass | soft | quiet | danger | save. size: sm | md | lg | cta. round: icon only.
// Async: return a promise from onClick (or pass status) and it folds into a circle with a spinner, then a tick or a cross.
// to / href render a link that looks the same. pressed makes it a toggle. mute: the caller plays its own sound instead. pop: the marigold one.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCopy } from '../../content/copy/store';
import { sound } from '../../audio';
import styles from './Button.module.css';

const MIN_BUSY = 520;
const PULL = 0.2;
const PULL_MAX = 7;

const wait = (ms) => new Promise(r => setTimeout(r, ms));
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.noAnimations === 'true';
const fine = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const Mark = ({ status, ring }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {status === 'loading' && <circle className={styles.track} cx="12" cy="12" r="9" />}
    {status === 'loading' && <circle className={ring ? styles.ring : styles.spin} cx="12" cy="12" r="9" pathLength="100" />}
    {status === 'success' && <path className={styles.draw} pathLength="100" d="M5.5 12.5 10 17 18.5 7.5" />}
    {status === 'error' && <path className={styles.draw} pathLength="100" d="M7 7l10 10M17 7 7 17" />}
  </svg>
);

const Button = ({
  variant = 'glass', size = 'md', round = false, icon, iconEnd, status, ring = false, holdFor = 1500, done = 'success',
  magnetic, pressed, mute = false, pop = false, to, href, disabled = false, onClick, onPointerDown, onPointerEnter, className = '', children, ...rest
}) => {
  const words = useCopy('a11y');
  const [inner, setInner] = useState('idle');
  const alive = useRef(true);
  const node = useRef(null);
  const now = status ?? inner;
  const busy = now !== 'idle';
  const big = size === 'lg' || size === 'cta';
  const pulls = magnetic ?? big;

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  // The result has its own sound, whoever drives the status. A button may name its own sound for a success.
  const last = useRef(now);
  useEffect(() => {
    if (last.current !== now && (now === 'success' || now === 'error')) sound.play(now === 'success' ? done : now);
    last.current = now;
  }, [now, done]);

  const run = useCallback(async (promise) => {
    setInner('loading');
    const started = performance.now();
    let ok = true;
    try { ok = (await promise) !== false; } catch { ok = false; }
    const left = MIN_BUSY - (performance.now() - started);
    if (left > 0) await wait(left);
    if (!alive.current) return;
    setInner(ok ? 'success' : 'error');
    await wait(holdFor);
    if (alive.current) setInner('idle');
  }, [holdFor]);

  // A toggle answers with its own on or off sound, so only a plain button pops under the finger.
  const pops = !mute && pressed === undefined;
  const down = (e) => {
    if (pops && !busy && !disabled) sound.play(size === 'cta' ? 'thock' : 'press');
    onPointerDown?.(e);
  };

  // Only the big buttons answer the pointer arriving, and only just.
  const enter = (e) => {
    if (big && !busy && !disabled && !mute && e.pointerType === 'mouse') sound.play('hover');
    onPointerEnter?.(e);
  };

  const click = (e) => {
    if (busy || disabled) { e.preventDefault(); return; }
    if (!mute && pressed !== undefined) sound.play(pressed ? 'off' : 'on');
    const result = onClick?.(e);
    const waits = result && typeof result.then === 'function';
    if (pops) {
      // A press from the keyboard has no finger-down, so it gets the pop here.
      if (e.detail === 0) sound.play(size === 'cta' ? 'thock' : 'press');
      // One action, one answer: when a result or a new page is about to sound, the let-go stays silent.
      // It waits a moment, so a window or a switch this press opened can speak instead.
      else if (!waits && status === undefined && !to) setTimeout(() => sound.play('release'), 30);
    }
    if (status === undefined && waits) run(result);
  };

  // The light follows the pointer, and big buttons lean toward it. Written straight to the element, never through state.
  const move = (e) => {
    const el = node.current;
    if (!el || e.pointerType !== 'mouse') return;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--sx', `${e.clientX - box.left}px`);
    el.style.setProperty('--sy', `${e.clientY - box.top}px`);
    if (!pulls || busy || calm() || !fine()) return;
    const clamp = (v) => Math.max(-PULL_MAX, Math.min(PULL_MAX, v));
    el.dataset.pull = '';
    el.style.setProperty('--mx', `${clamp((e.clientX - box.left - box.width / 2) * PULL).toFixed(1)}px`);
    el.style.setProperty('--my', `${clamp((e.clientY - box.top - box.height / 2) * PULL).toFixed(1)}px`);
  };

  const leave = () => {
    const el = node.current;
    if (!el) return;
    delete el.dataset.pull;
    el.style.setProperty('--mx', '0px');
    el.style.setProperty('--my', '0px');
  };

  const spoken = { loading: words.working, success: words.done, error: words.failed }[now] ?? '';
  const classes = [styles.button, styles[variant], styles[size], round ? styles.round : '', pop ? styles.pop : '', now === 'error' ? styles.failed : '', className].filter(Boolean).join(' ');
  const shared = {
    ref: node,
    className: classes,
    'data-status': busy ? now : undefined,
    'data-pressed': pressed ? '' : undefined,
    onPointerDown: down,
    onPointerEnter: enter,
    onPointerMove: move,
    onPointerLeave: leave,
    onClick: click,
    ...rest,
  };

  const inside = (
    <>
      <span className={styles.face} aria-hidden="true"><span className={styles.sheen} /></span>
      <span className={styles.label}>
        {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
        {children}
        {iconEnd && <span className={styles.icon} aria-hidden="true">{iconEnd}</span>}
      </span>
      {busy && <span className={styles.mark}><Mark status={now} ring={ring} /></span>}
    </>
  );

  if (to) return <Link to={to} {...shared}>{inside}</Link>;
  if (href) return <a href={href} {...shared}>{inside}</a>;

  return (
    <button
      type="button"
      disabled={disabled}
      aria-busy={now === 'loading' || undefined}
      aria-disabled={busy || undefined}
      aria-pressed={pressed}
      {...shared}
    >
      {inside}
      <span className="sr-only" role="status">{spoken}</span>
    </button>
  );
};

export default Button;
