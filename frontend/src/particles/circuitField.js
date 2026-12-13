// The circuit tree's canvas: it grows when first seen, sways, parts under the pointer and shakes loose a few leaves on a tap.
// It runs on the shared loop (loop.js) and rests while off screen. With motion off it draws the grown tree once and only
// wakes for the theme or a resize. The tree is fitted into `stage`, so the page decides where it stands.
import { join, kick, pointer } from './loop';
import { readTokens } from './canvas';
import { growCircuitTree, BOX } from './circuitTree';
import { makeCircuitPainter, TREE_TOKENS, WAKE, SHAKES } from './circuitPainter';

const GROW_END = 1.32;
const GROW_SECS = 3.1;
const MIX_TIME = 0.6;
// Below this stage width the tree is drawn with fewer, wider-spaced traces.
const NARROW = 520;
const POINTS = 20000;
const POINTS_SMALL = 8500;
const POINTS_LEAST = 4000;
// Opacity of wood, leaf, root and ground, then how additive the blend is: solid ink by day, light by night.
const DAY = [1, 0.96, 0.62, 0.55, 0];
const NIGHT = [0.8, 0.82, 0.42, 0.4, 0.8];
// How quickly the felt hand catches up with the pointer, per second.
const FOLLOW = 24;
// Seconds between samples of the hand's path, and how hard each one pushes.
const WAKE_GAP = 0.09;
const WAKE_PUSH = 0.42;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const createCircuitField = (canvas, stage, { still = false } = {}) => {
  const painter = makeCircuitPainter(canvas);
  // Without WebGL the space stays empty; the words beside it carry the page.
  if (!painter) return { destroy() {} };

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const weak = coarse || document.documentElement.dataset.tier === 'low' || (navigator.hardwareConcurrency ?? 8) <= 4;
  let w = 0, h = 0, dpr = 1, dprCap = 2, scale = 100, narrow = null, total = 0, shown = 0, steps = 0;
  let clock = 0, growAt = -1, settledAt = -1, visible = false, resting = false, dirty = true, alive = true;
  let from = readTokens(TREE_TOKENS), to = from, mixAt = -1;
  const gaps = [];
  const ptr = { x: -9999, y: -9999, tx: -9999, ty: -9999, ax: -9999, ay: -9999, vx: 0, vy: 0, press: 0, pv: 0, was: false, drop: -9, blurX: 0, blurY: 0, gone: false };
  const u = {
    stage: new Float32Array(3), ptr: new Float32Array(4), ptrV: new Float32Array(2), colors: new Float32Array(TREE_TOKENS.length * 3), op: new Float32Array(4),
    wake: new Float32Array(WAKE * 4), wakeT: new Float32Array(WAKE).fill(-99), wakeOn: 0, shake: new Float32Array(SHAKES * 3).fill(-99),
    dpr: 1, time: 0, grow: 0, dark: 0, yaw: 0, size: 1, kick: 0, life: 0, add: 0,
  };
  let wakeAt = 0, shakeAt = 0;

  const grow = (isNarrow) => {
    narrow = isNarrow;
    // A still tree is drawn once, so even a weak device can afford the full one.
    const tree = growCircuitTree(narrow, narrow || (weak && !still) ? POINTS_SMALL : POINTS);
    total = shown = tree.count; steps = 0;
    painter.load(tree.buf, tree.count);
  };

  const paint = () => {
    if (!w || !h) return;
    const m = mixAt < 0 ? 1 : Math.min(1, (clock - mixAt) / MIX_TIME);
    if (m >= 1 && mixAt >= 0) { from = to; mixAt = -1; }
    for (let s = 0; s < TREE_TOKENS.length; s++) for (let c = 0; c < 3; c++) u.colors[s * 3 + c] = (from.slots[s][c] + (to.slots[s][c] - from.slots[s][c]) * m) / 255;
    const dark = (from.night ? 1 : 0) + ((to.night ? 1 : 0) - (from.night ? 1 : 0)) * m;
    for (let i = 0; i < 4; i++) u.op[i] = DAY[i] + (NIGHT[i] - DAY[i]) * dark;
    const life = still || settledAt < 0 ? 0 : clock - settledAt;
    u.dark = dark; u.add = DAY[4] + (NIGHT[4] - DAY[4]) * dark; u.dpr = dpr; u.time = still ? 0 : clock; u.life = life;
    u.grow = still ? GROW_END : growAt < 0 ? 0 : GROW_END * (1 - Math.pow(1 - clamp((clock - growAt) / GROW_SECS, 0, 1), 1.55));
    // Once formed, the tree rocks once and comes to rest.
    u.kick = life > 0 ? 0.03 * Math.exp(-life * 1.5) * Math.sin(life * 4.2) : 0;
    u.yaw = still ? 0 : 0.035 * Math.sin(clock * 0.13) + ptr.press * (ptr.x / (w * dpr) - 0.5) * 0.06;
    // Dots shrink more slowly than the tree, and a thinned tree gets slightly larger ones to stay full.
    u.size = Math.pow(scale / 620, 0.62) * (1 + steps * 0.07) * (total < 10000 ? 1.12 : 1);
    u.ptr[0] = ptr.x; u.ptr[1] = ptr.y; u.ptr[2] = ptr.press; u.ptr[3] = scale * 0.17 * dpr;
    painter.paint(u, shown);
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect(), box = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    w = rect.width; h = rect.height;
    // The canvas matches its box times the pixel ratio (2 at most), so no dot is ever scaled up.
    dpr = Math.min(dprCap, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    scale = Math.min(box.width / (BOX[1] - BOX[0]), box.height / (BOX[3] - BOX[2]));
    const baseX = box.left - rect.left + box.width / 2 - (BOX[0] + BOX[1]) / 2 * scale;
    const baseY = box.top - rect.top + (box.height - (BOX[3] - BOX[2]) * scale) / 2 + BOX[3] * scale;
    u.stage[0] = baseX * dpr; u.stage[1] = (h - baseY) * dpr; u.stage[2] = scale * dpr;
    if ((box.width < NARROW) !== narrow) grow(box.width < NARROW);
    dirty = true;
    paint();
    resting = false; kick();
  };

  const wake = () => { resting = false; kick(); };

  // A spring that settles without overshoot, worked out exactly so it feels the same at any frame rate.
  const glide = (at, to, v, k, dt) => {
    const gap = at - to, push = (v + k * gap) * dt, e = Math.exp(-k * dt);
    return [to + (gap + push) * e, (v - k * push) * e];
  };

  // The hand the tree feels is a smoothed copy of the pointer, so uneven mouse events never show as jitter.
  const follow = (dt) => {
    const rect = canvas.getBoundingClientRect();
    const x = (pointer.x - rect.left) * dpr, y = (rect.bottom - pointer.y) * dpr;
    if (ptr.gone && (pointer.x !== ptr.blurX || pointer.y !== ptr.blurY)) ptr.gone = false;
    const on = pointer.on && !ptr.gone && x >= 0 && y >= 0 && x <= w * dpr && y <= h * dpr;
    if (on) {
      // Arriving while nothing is felt yet, the hand starts where the pointer is instead of sweeping in from its old place.
      if (!ptr.was && ptr.press < 0.02) { ptr.x = ptr.ax = x; ptr.y = ptr.ay = y; ptr.vx = 0; ptr.vy = 0; }
      ptr.tx = x; ptr.ty = y;
    }
    ptr.was = on;
    // Two stages: the aim eases after the pointer and the hand springs after the aim, so even a jump of the pointer picks up speed gently.
    const ease = 1 - Math.exp(-dt * FOLLOW * 1.7);
    ptr.ax += (ptr.tx - ptr.ax) * ease; ptr.ay += (ptr.ty - ptr.ay) * ease;
    [ptr.x, ptr.vx] = glide(ptr.x, ptr.ax, ptr.vx, FOLLOW, dt);
    [ptr.y, ptr.vy] = glide(ptr.y, ptr.ay, ptr.vy, FOLLOW, dt);
    // Its touch fades in and out, so entering, leaving and lifting a finger never pop.
    [ptr.press, ptr.pv] = glide(ptr.press, on ? 1 : 0, ptr.pv, on ? 9 : 5, dt);

    const R = scale * 0.17 * dpr, speed = Math.hypot(ptr.vx, ptr.vy);
    const held = Math.min(1, R * 7 / (speed + 0.001)) * ptr.press;
    // The pull of the hand builds over a few frames, so a sudden start is felt as a swell and not a jerk.
    const swell = 1 - Math.exp(-dt * 11);
    u.ptrV[0] += (ptr.vx * held - u.ptrV[0]) * swell; u.ptrV[1] += (ptr.vy * held - u.ptrV[1]) * swell;
    // The path is sampled at an even pace; each sample starts at zero strength, so adding or reusing one is never seen.
    if (clock - ptr.drop >= WAKE_GAP && speed > R * 0.3 && ptr.press > 0.05) {
      const i = wakeAt = (wakeAt + 1) % WAKE, push = WAKE_GAP * WAKE_PUSH;
      u.wake[i * 4] = ptr.x; u.wake[i * 4 + 1] = ptr.y; u.wake[i * 4 + 2] = u.ptrV[0] * push; u.wake[i * 4 + 3] = u.ptrV[1] * push; u.wakeT[i] = clock;
      ptr.drop = clock;
    }
    u.wakeOn = clock - ptr.drop < WAKE * WAKE_GAP ? 1 : 0;
  };

  // If frames run long, fewer points are drawn first, and only then is some resolution given up.
  const watch = (dt) => {
    gaps.push(dt);
    if (gaps.length < 50) return;
    const typical = gaps.slice().sort((a, b) => a - b)[25]; gaps.length = 0;
    if (typical <= 0.024) return;
    if (shown > POINTS_LEAST) { shown = Math.max(POINTS_LEAST, Math.round(shown * 0.72)); steps++; }
    else if (dprCap > 1.5) { dprCap = 1.5; resize(); }
  };

  const field = {
    // Called by the shared loop. Returns true while the tree still needs frames.
    tick(dt) {
      if (!visible || !w || resting) return false;
      if (still) {
        const mixing = mixAt >= 0;
        if (mixing) clock += dt;
        if (!dirty && !mixing) { resting = true; return false; }
        dirty = false; paint();
        return true;
      }
      clock += dt;
      if (growAt < 0) growAt = clock;
      if (settledAt < 0 && clock - growAt >= GROW_SECS) settledAt = clock;
      if (clock - growAt > 1) watch(dt);
      follow(dt);
      paint();
      return true;
    },
    // Presses are read from pointerup below, so starting a scroll does not shake the tree.
    press() {},
  };

  // A quick tap or click that is not on a control shakes the tree where it landed.
  let downAt = 0, downX = 0, downY = 0;
  const onDown = (e) => { downAt = performance.now(); downX = e.clientX; downY = e.clientY; };
  const onUp = (e) => {
    if (performance.now() - downAt > 350 || Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
    if (e.target.closest?.('a, button, input, select, textarea, label')) return;
    const rect = canvas.getBoundingClientRect();
    if (!visible || e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
    const i = shakeAt = (shakeAt + 1) % SHAKES;
    u.shake[i * 3] = (e.clientX - rect.left) * dpr; u.shake[i * 3 + 1] = (rect.bottom - e.clientY) * dpr; u.shake[i * 3 + 2] = clock;
    wake();
  };
  // When the window loses focus the pointer may be gone without a leave event, so the hand lets go.
  const onBlur = () => { ptr.gone = true; ptr.blurX = pointer.x; ptr.blurY = pointer.y; };
  // Passive, and the canvas takes no pointer events, so nothing here can block a scroll or a click.
  if (!still) {
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('blur', onBlur);
  }

  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) { gaps.length = 0; dirty = true; wake(); }
  });
  seen.observe(canvas);
  const sized = new ResizeObserver(() => { if (alive) resize(); });
  sized.observe(canvas); sized.observe(stage);
  const leave = join(field);

  // The graphics card can take the canvas away for a moment; when it comes back, its buffers are made again.
  const onLost = (e) => { e.preventDefault(); };
  const onBack = () => { painter.rebuild(); dirty = true; wake(); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);

  // The theme changed: blend from the colours on screen to the new ones.
  const themed = new MutationObserver(() => {
    requestAnimationFrame(() => { from = to; to = readTokens(TREE_TOKENS); mixAt = clock; dirty = true; wake(); });
  });
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    destroy() {
      alive = false;
      leave(); seen.disconnect(); sized.disconnect(); themed.disconnect();
      window.removeEventListener('pointerdown', onDown); window.removeEventListener('pointerup', onUp); window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      painter.drop();
    },
  };
};
