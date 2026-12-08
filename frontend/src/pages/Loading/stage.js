// The loading picture lives outside React, so it can dissolve after the page it waited for has already taken its place.
import { createField } from '../../particles/field';
import { loadingScene, ROOM } from './scene';
import styles from './Loading.module.css';

const LEAVE_MS = 340;
// A picture younger than this has barely shown, so it simply goes.
const TOO_YOUNG_MS = 150;

let last = null;

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.noAnimations === 'true';

const place = (it) => {
  const box = it.anchor.getBoundingClientRect();
  if (!box.width) return;
  const frame = it.root.getBoundingClientRect();
  const pad = (box.width * (ROOM - 1)) / 2;
  Object.assign(it.host.style, { left: `${box.left - frame.left - pad}px`, top: `${box.top - frame.top - pad}px`, width: `${box.width + pad * 2}px`, height: `${box.height + pad * 2}px` });
};

const remove = (it) => {
  cancelAnimationFrame(it.frame);
  clearTimeout(it.timer);
  it.field.destroy();
  // Hand the graphics memory back at once; a busy visit can open many of these.
  it.canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  it.host.remove();
  if (last === it) last = null;
};

const watch = (it) => {
  const onSize = () => { if (!it.leaving) place(it); };
  const sized = new ResizeObserver(onSize);
  sized.observe(it.anchor);
  window.addEventListener('resize', onSize);
  it.unwatch = () => { sized.disconnect(); window.removeEventListener('resize', onSize); };
};

const leave = (it) => {
  it.unwatch();
  if (it.still || performance.now() - it.born < TOO_YOUNG_MS) { remove(it); return; }
  it.leaving = true;
  it.leftAt = performance.now();
  it.host.dataset.leaving = '';
  it.timer = setTimeout(() => remove(it), LEAVE_MS);
};

// Shows the picture over `anchor` and returns the function that lets it go.
export const enter = (anchor) => {
  // One loading screen often hands over to another; the picture then carries on instead of starting again.
  if (last?.leaving) {
    const it = last;
    clearTimeout(it.timer);
    it.leaving = false;
    it.scene.state.out = 0;
    delete it.host.dataset.leaving;
    it.anchor = anchor;
    place(it);
    watch(it);
    return () => leave(it);
  }

  const still = calm();
  const root = document.getElementById('root') ?? document.body;
  const host = document.createElement('div');
  const canvas = document.createElement('canvas');
  host.className = styles.host;
  host.setAttribute('aria-hidden', 'true');
  if (still) host.dataset.still = '';
  host.append(canvas);
  const scene = loadingScene({ still });
  const it = { anchor, root, host, canvas, scene, still, born: performance.now(), leaving: false, leftAt: 0, frame: 0, timer: 0 };
  place(it);
  root.append(host);
  it.field = createField(canvas, scene, { still });
  watch(it);
  last = it;

  if (!still) {
    // The scene reads the clock; nothing here touches React.
    const tick = (now) => {
      if (it.leaving) scene.state.out = Math.min(1, (now - it.leftAt) / (LEAVE_MS - 40));
      it.field.progress((now - it.born) / 1000);
      it.frame = requestAnimationFrame(tick);
    };
    it.frame = requestAnimationFrame(tick);
  }
  return () => leave(it);
};
