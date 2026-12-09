// The tree's own canvas. It takes the same calls as field.js, but is built for many more points: the turn of the
// view, the sway and the push all run on the graphics card. The only thing worked out here is a small grid of
// springs that the pointer stirs; every point of the tree, pot and trunk included, is carried by the springs under it.
//
// A scene for this field is { palette, motes: token name, build(w, h, budget) }. build returns
// { n, home, look, move, crown: { x, y, r }, ground, pivot: { x, y }, dot, dayDot, cover, scale }, in canvas pixels.
import { join, kick, pointer } from './loop';
import { GROUPS } from './painter';
import { makeTreePainter, TREE_COLOURS as COLOURS, PUSH_RANGE } from './treePainter';
import { fitCanvas, readTokens } from './canvas';
import { GROUP, TILT } from './grow';
import { makeMotes, placeMotes, MOTE_PARTS } from './motes';

const SPRING = 44;
const DAMP = 6.2;
const REACH = 92;
const PUSH = 1300;
const CELL = 22;
const MOTES = 18;
const MOTE_TUNE = { blink: 0.6, reach: 2.8, haze: 0.26, bright: 1.35, faint: 0.85 };
const MOTE_GROUP = GROUPS - 1;
const RIPPLE_LIFE = 1.1;
// The view turns this far each way on its own, and this much more toward the pointer. In radians.
const TURN = 0.15;
const TURN_SPEED = 0.23;
const LOOK = [0.1, 0.045];
// With motion off the tree is held at one three-quarter view.
const STILL_TURN = -0.2;

export const createTreeField = (canvas, scene, { still = false } = {}) => {
  const painter = makeTreePainter(canvas);
  // Without WebGL the tree is drawn once and left to rest; this many points are too heavy to move on a 2D canvas.
  const ctx = painter ? null : canvas.getContext('2d');
  const calm = still || !painter;
  const tokens = [...scene.palette, scene.motes].slice(0, COLOURS);
  const moteColour = tokens.length - 1;

  let n = 0, tree = null;
  let cols = 0, rows = 0, cells = null, speed = null, bytes = null, stirred = false;
  let w = 0, h = 0, dpr = 1, k = 1;
  let from = readTokens(tokens), to = from, mixAt = -1;
  let clock = 0, born = -1, visible = false, resting = false;
  let px = -9999, py = -9999, pvx = 0, pvy = 0, pointerOn = false, alive = true;
  let lookX = 0, lookY = 0;

  const colors = new Float32Array(COLOURS * 3);
  const lit = new Float32Array(GROUPS).fill(1);
  const sway = new Float32Array(3);
  const view = new Float32Array(4);
  const eye = new Float32Array(4);
  const rips = new Float32Array(12);
  const ripples = [];
  const moteAt = new Float32Array(MOTES * MOTE_PARTS * 2);
  const moteLook = new Float32Array(MOTES * MOTE_PARTS * 4);
  const motes = makeMotes(MOTES);
  for (let i = 0; i < MOTES * MOTE_PARTS; i++) { moteLook[i * 4 + 1] = moteColour; moteLook[i * 4 + 3] = MOTE_GROUP; }

  const moteHome = (m, axis) => (axis ? tree.crown.y + (m.uy - 0.45) * tree.crown.r * 1.5 : tree.crown.x + m.ux * tree.crown.r * 1.1);

  // Writes the springs into the bytes the painter reads: two bytes for each offset, so a slow settle stays smooth.
  const pack = () => {
    for (let c = 0; c < cols * rows; c++) {
      for (let axis = 0; axis < 2; axis++) {
        const v = Math.round((Math.max(-1, Math.min(1, cells[c * 2 + axis] / PUSH_RANGE)) * 0.5 + 0.5) * 65535);
        bytes[c * 4 + axis * 2] = v >> 8; bytes[c * 4 + axis * 2 + 1] = v & 255;
      }
    }
    painter?.push(bytes, cols, rows);
  };

  const rebuild = () => {
    const low = document.documentElement.dataset.tier === 'low';
    const built = scene.build(w, h, { low, small: w < 420, dpr, later: regrown });
    // Still growing: the tree already on screen, if there is one, stays until the new one is ready.
    if (!built) return;
    tree = built;
    n = built.n; k = built.scale / 330;

    // The springs sit on a grid over the canvas, a few of the pointer's reach across.
    cols = Math.min(64, Math.ceil(w / CELL) + 1); rows = Math.min(64, Math.ceil(h / CELL) + 1);
    cells = new Float32Array(cols * rows * 2); speed = new Float32Array(cols * rows * 2);
    bytes = new Uint8Array(cols * rows * 4);
    stirred = false;
    pack();

    for (const m of motes) { m.x = moteHome(m, 0); m.y = moteHome(m, 1); m.vx = 0; m.vy = 0; }
    painter?.load(tree, MOTES * MOTE_PARTS);
  };

  const wake = () => { resting = false; kick(); };
  const regrown = () => { if (!alive) return; rebuild(); if (n && (born >= 0 || calm)) draw(clock); wake(); };

  const resize = (entries) => {
    const fitted = fitCanvas(canvas, entries);
    if (!fitted) return;
    dpr = fitted;
    w = canvas.width / dpr; h = canvas.height / dpr;
    rebuild();
    if (n && (born >= 0 || calm)) draw(clock);
    wake();
  };

  const draw = (now) => {
    const m = mixAt < 0 ? 1 : Math.min(1, (now - mixAt) / 0.45);
    if (m >= 1 && mixAt >= 0) { from = to; mixAt = -1; }
    for (let s = 0; s < tokens.length; s++) {
      for (let c = 0; c < 3; c++) colors[s * 3 + c] = (from.slots[s][c] + (to.slots[s][c] - from.slots[s][c]) * m) / 255;
    }
    const dark = (from.night ? 1 : 0) + ((to.night ? 1 : 0) - (from.night ? 1 : 0)) * m;

    // Day and night share one tree. These lights fade the parts that belong to only one of them, and let the
    // glowing leaves, the lanterns and the roots breathe a little out of step with each other at night.
    const beat = (rate, shift, low) => (calm ? 0.86 : low + (1 - low) * (0.5 + 0.5 * Math.sin(now * rate + shift)));
    lit[GROUP.day] = 1 - dark; lit[GROUP.night] = dark;
    for (let g = 0; g < GROUP.glows; g++) lit[GROUP.glow + g] = 1 + (beat(0.5 + g * 0.07, g * 2.4, 0.5) - 1) * dark;
    for (let g = 0; g < GROUP.halos; g++) lit[GROUP.halo + g] = dark * beat(0.9 + g * 0.13, g * 1.9, 0.62);
    for (let g = 0; g < GROUP.roots; g++) lit[GROUP.root + g] = dark * beat(0.45, g * 3.1, 0.45);

    // The view turns slowly back and forth, and leans a little toward the pointer.
    const turn = calm ? STILL_TURN : Math.sin(now * TURN_SPEED) * TURN + lookX * LOOK[0];
    const tip = TILT + (calm ? 0 : lookY * LOOK[1]);
    // By day a dot fills more of its space, so less of the pale sky shows through the tree.
    const dot = tree.dot + (tree.dayDot - tree.dot) * (1 - dark);

    if (painter) {
      placeMotes(motes, moteAt, moteLook, 0, { now, dark, calm, scale: Math.max(0.8, k), tune: MOTE_TUNE });
      // A small tree in a pot hardly leans. Each pad bobs on its branch, and every leaf has a faint flutter.
      const lean = calm ? 0 : (Math.sin(now * 0.37) * 0.6 + Math.sin(now * 0.83 + 1.7) * 0.4) * 2.2 * k;
      sway[0] = lean; sway[1] = calm ? 0 : 1.5 * k; sway[2] = calm ? 0 : 0.8 * Math.max(0.8, k);
      view[0] = Math.sin(turn); view[1] = Math.cos(turn); view[2] = Math.sin(tip); view[3] = Math.cos(tip);
      eye[0] = tree.pivot.x; eye[1] = tree.pivot.y; eye[2] = tree.scale * 5.5; eye[3] = tree.scale * 0.5;
      for (let r = 0; r < 3; r++) {
        const rip = ripples[r];
        rips[r * 4] = rip ? rip.x : 0; rips[r * 4 + 1] = rip ? rip.y : 0;
        rips[r * 4 + 2] = rip ? rip.age * 360 : -999;
        rips[r * 4 + 3] = rip ? 13 * (1 - rip.age / RIPPLE_LIFE) ** 2 : 0;
      }
      painter.paint({
        w, h, dot: dot * dpr, cover: tree.cover * dpr, bias: (tree.cover * 3) / (tree.scale * 1.5),
        arrive: born < 0 || calm ? 1 : Math.min(1, (now - born) / 1.3), time: now,
        sway, view, eye, rips, colors, lit, moteAt, moteLook,
      });
      return;
    }

    // No WebGL: the same view worked out here once, drawn from the far points to the near ones.
    const sy = Math.sin(turn), cy = Math.cos(turn), sp = Math.sin(tip), cp = Math.cos(tip), far = tree.scale * 5.5;
    const seen = new Float32Array(n * 3);
    const byDepth = Array.from({ length: n }, (_, i) => i);
    for (let i = 0; i < n; i++) {
      const qx = tree.home[i * 3] - tree.pivot.x, qy = tree.home[i * 3 + 1] - tree.pivot.y, qz = tree.home[i * 3 + 2];
      const z = qz * cy - qx * sy, depth = z * cp - qy * sp, near = far / (far - depth);
      seen[i * 3] = tree.pivot.x + (qx * cy + qz * sy) * near; seen[i * 3 + 1] = tree.pivot.y + (qy * cp + z * sp) * near; seen[i * 3 + 2] = depth;
    }
    byDepth.sort((a, b) => seen[a * 3 + 2] - seen[b * 3 + 2]);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const i of byDepth) {
      const c = tree.look[i * 4 + 1] * 3;
      const s = Math.abs(tree.look[i * 4]) * dot * 0.85;
      ctx.fillStyle = `rgb(${Math.round(colors[c] * 255)} ${Math.round(colors[c + 1] * 255)} ${Math.round(colors[c + 2] * 255)})`;
      ctx.globalAlpha = tree.look[i * 4 + 2] * lit[tree.look[i * 4 + 3]];
      ctx.fillRect(seen[i * 3] - s / 2, seen[i * 3 + 1] - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  };

  const step = (dt) => {
    const reach = REACH * Math.max(0.75, Math.min(1.3, k));

    // The springs only run while the pointer is over the tree or something is still moving.
    if (pointerOn || stirred) {
      let moving = 0;
      for (let j = 0; j < rows; j++) {
        const y = (j / (rows - 1)) * h;
        for (let i = 0; i < cols; i++) {
          const c = (j * cols + i) * 2;
          const x = (i / (cols - 1)) * w;
          let ax = -cells[c] * SPRING - speed[c] * DAMP;
          let ay = -cells[c + 1] * SPRING - speed[c + 1] * DAMP;
          if (pointerOn) {
            const dx = x + cells[c] - px, dy = y + cells[c + 1] - py;
            const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
            if (d < reach) {
              let f = 1 - d / reach;
              f *= f;
              // Points part away from the pointer, and are carried a little the way it is moving.
              ax += (dx / d) * PUSH * f + pvx * f * 1.3;
              ay += (dy / d) * PUSH * f + pvy * f * 1.3;
            }
          }
          speed[c] += ax * dt; speed[c + 1] += ay * dt;
          cells[c] += speed[c] * dt; cells[c + 1] += speed[c + 1] * dt;
          moving = Math.max(moving, Math.abs(cells[c]) + Math.abs(cells[c + 1]), (Math.abs(speed[c]) + Math.abs(speed[c + 1])) * 0.1);
        }
      }
      stirred = pointerOn || moving > 0.05;
      // Once everything is back home the springs are set to rest exactly, and no more work is done here.
      if (!stirred) { cells.fill(0); speed.fill(0); }
      pack();
    }

    for (let r = ripples.length - 1; r >= 0; r--) { ripples[r].age += dt; if (ripples[r].age > RIPPLE_LIFE) ripples.splice(r, 1); }

    const span = reach * 1.7;
    for (const m of motes) {
      // Fireflies wander near the crown. By day the motes are pollen, sinking slowly and starting again at the top.
      m.vx += Math.sin(clock * 0.31 + m.seed) * 9 * dt;
      m.vy += (Math.cos(clock * 0.27 + m.seed * 1.7) * 7 + (m.firefly ? 0 : 5)) * dt;
      if (m.firefly) { m.vx += (moteHome(m, 0) - m.x) * 0.12 * dt; m.vy += (moteHome(m, 1) - m.y) * 0.12 * dt; }
      else {
        m.vx += (moteHome(m, 0) - m.x) * 0.05 * dt;
        if (m.y > tree.ground) { m.y = tree.crown.y - tree.crown.r * (0.3 + 0.6 * m.uy); m.x = moteHome(m, 0); m.vy = 0; }
      }
      if (pointerOn) {
        const dx = m.x - px, dy = m.y - py;
        const d = Math.hypot(dx, dy) + 0.001;
        // Near the pointer a mote is nudged away and sent around it, so the motes swirl instead of scattering.
        if (d < span) { const f = (1 - d / span) * dt; m.vx += ((dx / d) * 150 - (dy / d) * 420) * f; m.vy += ((dy / d) * 150 + (dx / d) * 420) * f; }
      }
      m.vx *= 1 - 0.9 * dt; m.vy *= 1 - 0.9 * dt;
      m.x += m.vx * dt; m.y += m.vy * dt;
    }
  };

  const field = {
    // Called by the shared loop. Returns true while this canvas still needs frames.
    tick(dt) {
      if (!visible || !n || resting) return false;
      clock += dt;
      if (born < 0) born = clock;
      if (!calm) {
        let wantX = 0, wantY = 0;
        if (pointer.on) {
          const rect = canvas.getBoundingClientRect();
          const nx = pointer.x - rect.left, ny = pointer.y - rect.top;
          // The pointer's own speed, measured here so it falls to nothing when the pointer stops.
          const was = pointerOn;
          pointerOn = nx > -REACH && ny > -REACH && nx < w + REACH && ny < h + REACH;
          const ease = Math.min(1, dt * 14);
          pvx += ((was && pointerOn ? Math.max(-600, Math.min(600, (nx - px) / dt)) : 0) - pvx) * ease;
          pvy += ((was && pointerOn ? Math.max(-600, Math.min(600, (ny - py) / dt)) : 0) - pvy) * ease;
          px = nx; py = ny;
          // Where the pointer is on the page, from -1 to 1, is where the view leans.
          wantX = Math.max(-1, Math.min(1, (pointer.x / window.innerWidth) * 2 - 1));
          wantY = Math.max(-1, Math.min(1, (pointer.y / window.innerHeight) * 2 - 1));
        } else pointerOn = false;
        lookX += (wantX - lookX) * Math.min(1, dt * 2.2);
        lookY += (wantY - lookY) * Math.min(1, dt * 2.2);
        step(dt);
      }
      draw(clock);
      // With motion off nothing moves, so the canvas rests as soon as the colours have settled.
      if (calm && mixAt < 0) resting = true;
      return !resting;
    },
    press(cx, cy) {
      const rect = canvas.getBoundingClientRect();
      const rx = cx - rect.left, ry = cy - rect.top;
      if (calm || !visible || rx < 0 || ry < 0 || rx > w || ry > h || ripples.length > 2) return;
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

  // The graphics card can take the canvas away for a moment; when it comes back, its buffers are made again.
  const onLost = (e) => { e.preventDefault(); };
  const onBack = () => { painter?.rebuild(); wake(); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);

  // The theme changed: blend from the colours on screen to the new ones.
  const themed = new MutationObserver(() => {
    requestAnimationFrame(() => { from = to; to = readTokens(tokens); mixAt = clock; wake(); });
  });
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    // The tree has no scroll-driven states; this is here so it can stand wherever a field can.
    progress() {},
    destroy() {
      alive = false;
      leave(); seen.disconnect(); sized.disconnect(); themed.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      painter?.drop();
    },
  };
};
