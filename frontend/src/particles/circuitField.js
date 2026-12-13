// The circuit tree's canvas: it grows when first seen, sways, parts under the pointer and shakes loose a few leaves on a tap.
// It runs on the shared loop (loop.js) and rests while off screen. With motion off it draws the grown tree once and only
// wakes for the theme or a resize. The tree is fitted into `stage`, so the page decides where it stands.
import { join, kick, pointer } from './loop';
import { readTokens } from './canvas';
import { growCircuitTree, BOX } from './circuitTree';
import { makeCircuitPainter, TREE_TOKENS, IMPULSES, SHAKES } from './circuitPainter';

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
  const ptr = { x: -9999, y: -9999, tx: -9999, ty: -9999, vx: 0, vy: 0, press: 0, pv: 0, lastX: 0, lastY: 0, was: false, travel: 0, lastKick: -9 };
  const u = {
    stage: new Float32Array(3), ptr: new Float32Array(4), ptrV: new Float32Array(2), colors: new Float32Array(TREE_TOKENS.length * 3), op: new Float32Array(4),
    imp: new Float32Array(IMPULSES * 4), impT: new Float32Array(IMPULSES).fill(-99), shake: new Float32Array(SHAKES * 3).fill(-99),
    dpr: 1, time: 0, grow: 0, dark: 0, yaw: 0, size: 1, kick: 0, life: 0, add: 0,
  };
  let impAt = 0, shakeAt = 0;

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
    u.ptrV[0] = ptr.vx; u.ptrV[1] = ptr.vy;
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

  // One spring follows the pointer; the shader works out what each particle does about it.
  const follow = (dt) => {
    const rect = canvas.getBoundingClientRect();
    const x = (pointer.x - rect.left) * dpr, y = (rect.bottom - pointer.y) * dpr;
    const on = pointer.on && x >= 0 && y >= 0 && x <= w * dpr && y <= h * dpr;
    if (on) {
      if (!ptr.was) { if (ptr.press < 0.02) { ptr.x = x; ptr.y = y; } ptr.lastX = x; ptr.lastY = y; }
      const dx = x - ptr.lastX, dy = y - ptr.lastY;
      ptr.vx = clamp(ptr.vx * 0.5 + dx / dt * 0.5, -3000, 3000); ptr.vy = clamp(ptr.vy * 0.5 + dy / dt * 0.5, -3000, 3000);
      ptr.travel += Math.hypot(dx, dy); ptr.lastX = x; ptr.lastY = y; ptr.tx = x; ptr.ty = y;
      const speed = Math.hypot(ptr.vx, ptr.vy);
      // A fast move leaves a kick behind that the particles spring back from.
      if (ptr.travel > 26 * dpr && speed > 160 * dpr && clock - ptr.lastKick > 0.12) {
        const cap = Math.min(1, 46 * dpr / (speed * 0.085)), i = impAt = (impAt + 1) % IMPULSES;
        u.imp[i * 4] = x; u.imp[i * 4 + 1] = y; u.imp[i * 4 + 2] = ptr.vx * 0.085 * cap; u.imp[i * 4 + 3] = ptr.vy * 0.085 * cap; u.impT[i] = clock;
        ptr.travel = 0; ptr.lastKick = clock;
      }
    }
    ptr.was = on;
    const ease = 1 - Math.exp(-dt * 16);
    ptr.x += (ptr.tx - ptr.x) * ease; ptr.y += (ptr.ty - ptr.y) * ease;
    ptr.pv += (((on ? 1 : 0) - ptr.press) * 70 - ptr.pv * 10) * dt; ptr.press = clamp(ptr.press + ptr.pv * dt, 0, 1.3);
    const fade = Math.exp(-dt * 5); ptr.vx *= fade; ptr.vy *= fade;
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
  // Passive, and the canvas takes no pointer events, so nothing here can block a scroll or a click.
  if (!still) {
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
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
      window.removeEventListener('pointerdown', onDown); window.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      painter.drop();
    },
  };
};
