// One shared watcher that tells elements how far they have scrolled through the screen, as a number from 0 to 1.
// It writes the number to the element as --p and calls an optional draw(p). No React state changes per frame.
// Progress is 0 when the element's top reaches `from` (share of the screen height) and 1 when it reaches `to`.

const SMOOTH = 0.14;
const items = new Map();
let frame = 0;
let seen = null;
let listening = false;

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  || document.documentElement.dataset.noAnimations === 'true';

const paint = (el, item) => {
  el.style.setProperty('--p', item.p.toFixed(4));
  item.draw?.(item.p);
};

const tick = () => {
  frame = 0;
  const vh = window.innerHeight;
  const y = window.scrollY;
  const most = document.documentElement.scrollHeight - vh;
  const live = [];
  // Read every position first, then write, so the browser lays the page out once.
  items.forEach((item, el) => { if (item.visible) { const box = el.getBoundingClientRect(); live.push([el, item, box.top, box.height]); } });
  let moving = false;
  for (const [el, item, top, tall] of live) {
    // Near the top or the bottom of a page the element may never reach its lines, so the lines move to where it can.
    const start = Math.min(vh * item.from, top + y - 8);
    // It has also finished by the time it stands in the middle of the screen, where a reader stops to look.
    const end = Math.max(vh * item.to, (vh - tall) / 2, top - (most - y) + 24);
    item.target = Math.min(1, Math.max(0, (start - top) / Math.max(1, start - end)));
    const gap = item.target - item.p;
    if (Math.abs(gap) < 0.0015) {
      if (item.p !== item.target) { item.p = item.target; paint(el, item); }
      continue;
    }
    item.p += gap * SMOOTH;
    paint(el, item);
    moving = true;
  }
  if (moving) wake();
};

const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

const listen = () => {
  if (listening) return;
  listening = true;
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', wake);
  seen = new IntersectionObserver((entries) => {
    for (const e of entries) { const item = items.get(e.target); if (item) item.visible = e.isIntersecting; }
    wake();
  }, { rootMargin: '15% 0px' });
};

// Returns the function that stops watching.
export const watchProgress = (el, { from = 0.9, to = 0.3, draw } = {}) => {
  if (still()) {
    el.style.setProperty('--p', '1');
    draw?.(1);
    return () => {};
  }
  listen();
  const item = { from, to, draw, p: 0, target: 0, visible: false };
  items.set(el, item);
  paint(el, item);
  seen.observe(el);
  return () => { seen.unobserve(el); items.delete(el); };
};
