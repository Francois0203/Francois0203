// Momentum scrolling for mouse wheels and trackpads. Touch screens keep their own native glide.
import Lenis from 'lenis';

// How fast the page catches up with the wheel: low enough that wheel clicks blend into one glide.
const GLIDE = 0.1;

let lenis = null;
let locks = 0;

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  || document.documentElement.dataset.noAnimations === 'true'
  || document.documentElement.dataset.tier === 'low';

export const startSmoothScroll = () => {
  const wheel = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!wheel || calm() || lenis) return () => {};
  lenis = new Lenis({ autoRaf: true, lerp: GLIDE, smoothWheel: true, anchors: true });
  if (locks) lenis.stop();
  return () => { lenis?.destroy(); lenis = null; };
};

// A new page starts at the top, at once.
export const jumpToTop = () => {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo({ top: 0, behavior: 'instant' });
};

export const scrollToElement = (el) => {
  if (!el) return;
  // Lenis already honours the CSS scroll-padding-top, so no extra offset.
  if (lenis) lenis.scrollTo(el);
  else el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
};

// Holds the page still behind a dialog or the phone menu. Returns the function that lets it go.
export const lockScroll = () => {
  locks += 1;
  if (locks === 1) { document.body.style.overflow = 'hidden'; lenis?.stop(); }
  let open = true;
  return () => {
    if (!open) return;
    open = false;
    locks -= 1;
    if (locks === 0) { document.body.style.overflow = ''; lenis?.start(); }
  };
};
