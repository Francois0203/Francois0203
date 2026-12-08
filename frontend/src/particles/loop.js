// One clock and one pointer for every particle canvas on the page, so three canvases cost one loop, not three.
const fields = new Set();
let frame = 0;
let last = 0;
let listening = false;

// Where the pointer or finger is on the screen, and how fast it is moving.
export const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, on: false };

const tick = (time) => {
  frame = 0;
  const dt = Math.min(0.034, last ? (time - last) / 1000 : 0.016);
  last = time;
  let busy = false;
  fields.forEach((field) => { if (field.tick(dt)) busy = true; });
  if (busy) frame = requestAnimationFrame(tick);
  else last = 0;
};

export const kick = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(tick); };

const aim = (x, y) => {
  if (pointer.on) {
    pointer.vx = Math.max(-900, Math.min(900, pointer.vx * 0.6 + (x - pointer.x) * 24));
    pointer.vy = Math.max(-900, Math.min(900, pointer.vy * 0.6 + (y - pointer.y) * 24));
  }
  pointer.x = x; pointer.y = y; pointer.on = true;
  kick();
};
const away = () => { pointer.on = false; pointer.vx = 0; pointer.vy = 0; };

const listen = () => {
  if (listening) return;
  listening = true;
  // All passive, and the canvases take no pointer events, so nothing here can block a scroll or a click.
  const quiet = { passive: true };
  window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') aim(e.clientX, e.clientY); }, quiet);
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest?.('a, button, input, select, textarea, label')) return;
    fields.forEach((field) => field.press(e.clientX, e.clientY));
    kick();
  }, quiet);
  document.documentElement.addEventListener('pointerleave', away);
  window.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) aim(t.clientX, t.clientY); }, quiet);
  window.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) aim(t.clientX, t.clientY); }, quiet);
  window.addEventListener('touchend', away, quiet);
  window.addEventListener('touchcancel', away, quiet);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; last = 0; } else kick(); });
};

// A field joins the loop while it is mounted. Returns the function that takes it out again.
export const join = (field) => {
  listen();
  fields.add(field);
  kick();
  return () => fields.delete(field);
};
