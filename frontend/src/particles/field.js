// One canvas of particles. Every particle sits on a soft spring to its place in the current shape; the pointer pushes
// particles away, a slow breeze moves them, and a scene can morph between shapes and light up groups.
//
// A scene is { palette: [css token names], build(w, h, budget), progress?(p, set), motes?: token name, breeze?: number,
// labels?: [{ text, x, y, align, from, over, floor }], aspect?: css ratio }. The last two are read by DiagramWindow.
// build returns pack(...) output: { n, states, look, sway } in canvas pixels, plus an optional crown { x, y, r } for motes.
// progress gets set.phase(group, 0..states-1) and set.lit(group, 0..1), and is called with scroll progress 0 to 1.
// set.lit takes a speed as a third value, for light that eases over time.
// set.flow(group, laps per second) makes a group travel through its states in order, again and again, like a stream.
// frame?(dt, set) is called every frame the canvas is on screen, for scenes that change by the clock.
// build may also return unit: a scale for the dots. The budget tells build the screen's pixel ratio as dpr.
import { join, kick, pointer } from './loop';
import { makePainter, GROUPS, COLOURS } from './painter';

const SPRING = 58;
const DAMP = 8.5;
const REACH = 96;
const PUSH = 5200;
const MOTES = 16;
// A mote is one bright dot with a few faint ones close around it, so its glow is still made of small points.
const MOTE_PARTS = 6;
// The width of one dot in CSS pixels. Every scene sizes its dots as a share of this.
const DOT = 1.8;
const MOTE_GROUP = GROUPS - 1;

const rgbOf = (text) => {
  const value = text.trim();
  if (value.startsWith('#')) {
    const full = value.length === 4 ? [...value.slice(1)].map(c => c + c).join('') : value.slice(1);
    return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
  }
  const parts = value.match(/[\d.]+/g) ?? [0, 0, 0];
  return parts.slice(0, 3).map(Number);
};

export const createField = (canvas, scene, { still = false } = {}) => {
  const painter = makePainter(canvas);
  // Without WebGL the points are plain squares, the cheapest thing a 2D canvas can draw.
  const ctx = painter ? null : canvas.getContext('2d');
  const tokens = [...scene.palette, ...(scene.motes ? [scene.motes] : [])].slice(0, COLOURS);
  const moteColour = scene.palette.length;

  const readPalette = () => {
    const css = getComputedStyle(document.documentElement);
    return { slots: tokens.map(name => rgbOf(css.getPropertyValue(name))), night: document.documentElement.dataset.theme === 'dark' };
  };

  let n = 0, total = 0, states = [], look = null, sway = null, crown = null;
  let x, y, vx, vy, phase, pos;
  const colors = new Float32Array(COLOURS * 3);
  const lit = new Float32Array(GROUPS).fill(1);
  const stage = new Float32Array(GROUPS);
  const flow = new Float32Array(GROUPS);
  const glow = new Float32Array(GROUPS).fill(1);
  const pace = new Float32Array(GROUPS);
  const motes = scene.motes ? Array.from({ length: MOTES }, (_, i) => ({
    x: 0, y: 0, vx: 0, vy: 0, ux: Math.random() * 2 - 1, uy: Math.random(), seed: Math.random() * 100, firefly: i % 2 === 0,
    halo: Array.from({ length: MOTE_PARTS - 1 }, (_, k) => ({ a: (k / (MOTE_PARTS - 1)) * Math.PI * 2 + Math.random(), d: 0.45 + Math.random() * 0.55 })),
  })) : [];

  let w = 0, h = 0, dpr = 1, unit = 1;
  let from = readPalette(), to = from, mixAt = -1;
  let clock = 0, born = -1, lastInput = 0, visible = false, progress = still ? 1 : 0;
  let px = -9999, py = -9999, pointerOn = false;
  const ripples = [];

  const set = {
    phase: (g, v) => { stage[g] = Math.max(0, Math.min(states.length - 1, v)); },
    lit: (g, v, speed = 0) => { glow[g] = v; pace[g] = speed; if (!speed || still) lit[g] = v; },
    flow: (g, v) => { flow[g] = v; },
  };
  const play = () => { scene.progress?.(progress, set); lit[MOTE_GROUP] = 1; };

  const homeOf = (i, axis) => {
    const s = stage[look[i * 4 + 3]];
    const a = Math.floor(s), b = Math.min(states.length - 1, a + 1), f = s - a;
    return states[a][i * 2 + axis] + (states[b][i * 2 + axis] - states[a][i * 2 + axis]) * f;
  };

  let built = null;
  const rebuild = () => {
    const low = document.documentElement.dataset.tier === 'low';
    built = scene.build(w, h, { low, small: w < 420, dpr });
    const same = built.n === n;
    n = built.n; total = n + motes.length * MOTE_PARTS;
    states = built.states; sway = built.sway; crown = built.crown ?? null;
    unit = built.unit ?? 1;
    look = new Float32Array(total * 4);
    look.set(built.look);
    for (let k = n; k < total; k++) { look[k * 4 + 1] = moteColour; look[k * 4 + 3] = MOTE_GROUP; }
    play();
    if (!same) {
      x = new Float32Array(n); y = new Float32Array(n); vx = new Float32Array(n); vy = new Float32Array(n);
      phase = new Float32Array(n); pos = new Float32Array(total * 2);
      for (let i = 0; i < n; i++) {
        x[i] = homeOf(i, 0); y[i] = homeOf(i, 1);
        pos[i * 2] = x[i]; pos[i * 2 + 1] = y[i];
        phase[i] = x[i] * 0.012 + y[i] * 0.009 + Math.random() * 1.4;
      }
    }
    for (const m of motes) { m.x = moteHome(m, 0); m.y = moteHome(m, 1); m.vx = 0; m.vy = 0; }
    painter?.load(look, total);
  };

  const moteHome = (m, axis) => (crown ? (axis ? crown.y + (m.uy - 0.55) * crown.r * 1.5 : crown.x + m.ux * crown.r * 1.15) : (axis ? h / 2 : w / 2));

  const resize = (entries) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const real = window.devicePixelRatio || 1;
    dpr = Math.min(real, 2);
    // Where the browser tells the true size in screen pixels, the canvas matches it exactly, so no dot is smeared by scaling.
    // A browser that reports a size that does not fit its own pixel ratio is not believed.
    const told = real <= 2 ? entries?.[0]?.devicePixelContentBoxSize?.[0] : null;
    const exact = told && Math.abs(told.inlineSize - rect.width * dpr) < 1.5 && Math.abs(told.blockSize - rect.height * dpr) < 1.5 ? told : null;
    canvas.width = exact ? exact.inlineSize : Math.round(rect.width * dpr);
    canvas.height = exact ? exact.blockSize : Math.round(rect.height * dpr);
    w = canvas.width / dpr; h = canvas.height / dpr;
    rebuild();
    if (born >= 0 || still) draw(clock);
    wake();
  };

  const draw = (now) => {
    const m = mixAt < 0 ? 1 : Math.min(1, (now - mixAt) / 0.45);
    if (m >= 1 && mixAt >= 0) { from = to; mixAt = -1; }
    // The shape fades in as it settles, the first time it is seen.
    const arrive = born < 0 || still ? 1 : Math.min(1, (now - born) / 0.9);
    for (let s = 0; s < tokens.length; s++) {
      for (let c = 0; c < 3; c++) colors[s * 3 + c] = (from.slots[s][c] + (to.slots[s][c] - from.slots[s][c]) * m) / 255;
    }

    // Pollen drifts by day and fireflies blink by night. The halo dots turn slowly around the bright one.
    const dark = (from.night ? 1 : 0) + ((to.night ? 1 : 0) - (from.night ? 1 : 0)) * m;
    let k = n;
    for (const mote of motes) {
      const show = mote.firefly ? dark : 1 - dark;
      const blink = mote.firefly ? (still ? 0.8 : Math.max(0, Math.sin(now * 1.1 + mote.seed)) ** 2) : 0.55;
      const reach = (mote.firefly ? 4.6 : 3) * unit;
      pos[k * 2] = mote.x; pos[k * 2 + 1] = mote.y;
      look[k * 4] = mote.firefly ? 1.3 : 1.1;
      look[k * 4 + 2] = blink * show * 0.95;
      k++;
      for (const part of mote.halo) {
        const a = part.a + (still ? 0 : now * 0.5);
        pos[k * 2] = mote.x + Math.cos(a) * part.d * reach; pos[k * 2 + 1] = mote.y + Math.sin(a) * part.d * reach;
        look[k * 4] = 0.8;
        look[k * 4 + 2] = blink * show * (mote.firefly ? 0.42 : 0.3) * (1.25 - part.d);
        k++;
      }
    }

    // A dot is never under two real pixels wide, or plain screens would draw it as a faint smudge.
    if (painter) { painter.paint(pos, colors, lit, w, h, Math.max(DOT * unit * dpr, 2), arrive, motes.length ? n : -1); return; }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < total; i++) {
      const c = look[i * 4 + 1] * 3;
      // Squares cover more than round dots, so the fallback draws them a little smaller.
      const s = look[i * 4] * DOT * unit * 0.85;
      ctx.fillStyle = `rgb(${Math.round(colors[c] * 255)} ${Math.round(colors[c + 1] * 255)} ${Math.round(colors[c + 2] * 255)})`;
      ctx.globalAlpha = look[i * 4 + 2] * arrive * lit[look[i * 4 + 3]];
      ctx.fillRect(pos[i * 2] - s / 2, pos[i * 2 + 1] - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  };

  const step = (dt, now) => {
    const reach = REACH * Math.max(0.7, Math.min(1.4, unit));
    const reach2 = reach * reach;
    const push = PUSH * (still ? 0.3 : 1);
    const breeze = still ? 0 : (scene.breeze ?? 1) * 3.6 * unit;
    const gust = Math.sin(now * 0.55) * 0.6 + Math.sin(now * 1.31 + 1.7) * 0.4;
    const morph = states.length > 1;
    let energy = 0;

    for (let i = 0; i < n; i++) {
      const s = sway[i];
      let tx = morph ? homeOf(i, 0) : states[0][i * 2];
      let ty = morph ? homeOf(i, 1) : states[0][i * 2 + 1];
      const rate = morph ? flow[look[i * 4 + 3]] : 0;
      if (rate) {
        // Each particle keeps its own place in the stream, so the stream stays evenly filled.
        const u = (((still ? 0 : now * rate) + i * 0.618034) % 1) * (states.length - 1);
        const a = Math.min(states.length - 2, Math.floor(u));
        tx = states[a][i * 2] + (states[a + 1][i * 2] - states[a][i * 2]) * (u - a);
        ty = states[a][i * 2 + 1] + (states[a + 1][i * 2 + 1] - states[a][i * 2 + 1]) * (u - a);
        // Back at the start it jumps there, or the spring would drag it back along the stream.
        if (!still && u < dt * rate * (states.length - 1) * 1.5) { x[i] = tx; y[i] = ty; vx[i] = 0; vy[i] = 0; }
      }
      tx += s * breeze * (gust + 0.55 * Math.sin(now * 1.05 + phase[i]));
      ty += s * breeze * 0.3 * Math.sin(now * 1.4 + phase[i] * 1.7);
      let ax = (tx - x[i]) * SPRING - vx[i] * DAMP;
      let ay = (ty - y[i]) * SPRING - vy[i] * DAMP;

      if (pointerOn) {
        const dx = x[i] - px;
        const dy = y[i] - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < reach2) {
          const d = Math.sqrt(d2) + 0.001;
          let f = 1 - d / reach;
          f *= f;
          // Pushed away from the pointer, and carried a little the way it is moving.
          ax += (dx / d) * push * f + pointer.vx * f * 7;
          ay += (dy / d) * push * f + pointer.vy * f * 7;
        }
      }

      for (let r = 0; r < ripples.length; r++) {
        const rip = ripples[r];
        const dx = x[i] - rip.x;
        const dy = y[i] - rip.y;
        const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
        const off = (d - rip.age * 420) / 34;
        if (off > -2.2 && off < 2.2) {
          const f = Math.exp(-off * off) * (1 - rip.age / 0.9) * 2600 * (still ? 0.4 : 1);
          ax += (dx / d) * f;
          ay += (dy / d) * f;
        }
      }

      vx[i] += ax * dt; vy[i] += ay * dt;
      x[i] += vx[i] * dt; y[i] += vy[i] * dt;
      pos[i * 2] = x[i]; pos[i * 2 + 1] = y[i];
      energy += vx[i] * vx[i] + vy[i] * vy[i];
    }

    for (let r = ripples.length - 1; r >= 0; r--) { ripples[r].age += dt; if (ripples[r].age > 0.9) ripples.splice(r, 1); }

    if (!still) {
      for (const m of motes) {
        // A slow wander, a pull back toward the crown, and a soft step away from the pointer.
        m.vx += (Math.sin(now * 0.31 + m.seed) * 9 + (m.firefly ? 0 : 5)) * dt;
        m.vy += (Math.cos(now * 0.27 + m.seed * 1.7) * 7 - (m.firefly ? 0 : 3)) * dt;
        m.vx += (moteHome(m, 0) - m.x) * 0.12 * dt;
        m.vy += (moteHome(m, 1) - m.y) * 0.12 * dt;
        if (pointerOn) {
          const dx = m.x - px;
          const dy = m.y - py;
          const d = Math.hypot(dx, dy) + 0.001;
          if (d < reach * 1.5) { const f = (1 - d / (reach * 1.5)) * 320; m.vx += (dx / d) * f * dt; m.vy += (dy / d) * f * dt; }
        }
        m.vx *= 1 - 0.9 * dt; m.vy *= 1 - 0.9 * dt;
        m.x += m.vx * dt; m.y += m.vy * dt;
      }
    }
    return n ? energy / n : 0;
  };

  let resting = false;
  const wake = () => { resting = false; lastInput = clock; kick(); };

  const field = {
    // Called by the shared loop. Returns true while this canvas still needs frames.
    tick(dt) {
      if (!visible || !n || resting) return false;
      clock += dt;
      if (born < 0) born = clock;
      const rect = canvas.getBoundingClientRect();
      px = pointer.x - rect.left; py = pointer.y - rect.top;
      pointerOn = pointer.on && px > -REACH && py > -REACH && px < w + REACH && py < h + REACH;
      const energy = step(dt, clock);
      if (!still) scene.frame?.(dt, set);
      for (let g = 0; g < GROUPS; g++) if (pace[g]) lit[g] += (glow[g] - lit[g]) * Math.min(1, dt * pace[g]);
      draw(clock);
      // With motion off there is no breeze, so the canvas rests once everything has settled.
      if (still && !pointerOn && !ripples.length && energy < 0.4 && mixAt < 0 && clock - lastInput > 1.2) resting = true;
      return !resting;
    },
    press(cx, cy) {
      const rect = canvas.getBoundingClientRect();
      const rx = cx - rect.left, ry = cy - rect.top;
      if (!visible || rx < 0 || ry < 0 || rx > w || ry > h || ripples.length > 2) return;
      ripples.push({ x: rx, y: ry, age: 0 });
      wake();
    },
  };

  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); });
  seen.observe(canvas);
  const sized = new ResizeObserver(resize);
  // Safari cannot report screen pixels and throws when asked to.
  try { sized.observe(canvas, { box: 'device-pixel-content-box' }); } catch { sized.observe(canvas); }
  const leave = join(field);

  // A resting canvas wakes when the pointer comes near again.
  const onMove = () => { if (resting && visible) wake(); };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('touchstart', onMove, { passive: true });

  // The graphics card can take the canvas away for a moment; when it comes back, its buffers are made again.
  const onLost = (e) => { e.preventDefault(); };
  const onBack = () => { painter?.rebuild(); wake(); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);

  // The theme changed: blend from the colours on screen to the new ones.
  const themed = new MutationObserver(() => {
    requestAnimationFrame(() => { from = to; to = readPalette(); mixAt = clock; wake(); });
  });
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    // Scroll progress from 0 to 1. With motion off the scene stays on its finished shape.
    progress(p) { if (still) return; progress = p; if (n) play(); wake(); },
    destroy() {
      leave(); seen.disconnect(); sized.disconnect(); themed.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('touchstart', onMove);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      painter?.drop();
    },
  };
};
