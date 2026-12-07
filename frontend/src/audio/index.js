// The interface's sounds: one audio context, made on the first press, and a mute switch remembered on the device.
// sound.play('tick' | 'tock' | 'thock' | 'on' | 'off' | 'success' | 'error' | 'whoosh')
import { makeNoise, burst, tone } from './kit';

const KEY = 'uiSound';
const MASTER = 0.55;

const remembered = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };

let on = typeof window === 'undefined' ? false : remembered();
let ctx = null;
let out = null;
let noise = null;
const listeners = new Set();

// Browsers only allow sound after a tap or a key, so nothing can play on page load.
const ready = () => {
  if (!on || typeof window === 'undefined') return false;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    ctx = new Ctx();
    out = ctx.createGain();
    out.gain.value = MASTER;
    // A gentle limiter, so quick presses never stack into a loud one.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -18; limiter.ratio.value = 6; limiter.attack.value = 0.003; limiter.release.value = 0.2;
    out.connect(limiter); limiter.connect(ctx.destination);
    noise = makeNoise(ctx);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return true;
};

const SOUNDS = {
  // Finger down: a small dry tap.
  tick: () => {
    tone(ctx, out, { wave: 'triangle', from: 1750, to: 1180, gain: 0.05, decay: 0.035 });
    burst(ctx, out, noise, { gain: 0.022, decay: 0.014, filter: { type: 'highpass', from: 3800 } });
  },
  // Finger up: the same tap, lighter and higher.
  tock: () => tone(ctx, out, { wave: 'triangle', from: 2250, to: 1650, gain: 0.03, decay: 0.03 }),
  // The big buttons: a deeper knock with a little body.
  thock: () => {
    tone(ctx, out, { from: 210, to: 96, gain: 0.2, decay: 0.11 });
    tone(ctx, out, { wave: 'triangle', from: 880, to: 520, gain: 0.03, decay: 0.03 });
    burst(ctx, out, noise, { gain: 0.03, decay: 0.02, filter: { type: 'lowpass', from: 1400 } });
  },
  on: () => {
    tone(ctx, out, { wave: 'triangle', from: 980, gain: 0.04, decay: 0.03 });
    tone(ctx, out, { wave: 'triangle', from: 1470, gain: 0.045, decay: 0.05, delay: 0.045 });
  },
  off: () => {
    tone(ctx, out, { wave: 'triangle', from: 1320, gain: 0.04, decay: 0.03 });
    tone(ctx, out, { wave: 'triangle', from: 880, gain: 0.04, decay: 0.05, delay: 0.045 });
  },
  // Two soft notes going up.
  success: () => {
    tone(ctx, out, { from: 659.3, gain: 0.07, decay: 0.26 });
    tone(ctx, out, { wave: 'triangle', from: 1318.5, gain: 0.012, decay: 0.2 });
    tone(ctx, out, { from: 987.8, gain: 0.075, decay: 0.42, delay: 0.095 });
    tone(ctx, out, { wave: 'triangle', from: 1975.5, gain: 0.012, decay: 0.3, delay: 0.095 });
  },
  // Two dull knocks going down, never a harsh buzzer.
  error: () => {
    const filter = { type: 'lowpass', from: 620 };
    tone(ctx, out, { wave: 'sawtooth', from: 196, to: 174, gain: 0.085, decay: 0.11, filter });
    tone(ctx, out, { wave: 'sawtooth', from: 155, to: 132, gain: 0.085, decay: 0.16, delay: 0.12, filter });
  },
  // A page change: a short breath of air.
  whoosh: () => burst(ctx, out, noise, { gain: 0.035, attack: 0.05, decay: 0.16, filter: { type: 'bandpass', from: 500, to: 1900, q: 0.9 } }),
};

const play = (name) => {
  if (!SOUNDS[name] || !ready()) return;
  try { SOUNDS[name](); } catch { /* a sound that fails is simply not heard */ }
};

const setOn = (next) => {
  on = next;
  try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch { /* private mode: the choice lasts for this visit */ }
  listeners.forEach(fn => fn());
};

export const sound = {
  play,
  isOn: () => on,
  toggle: () => { setOn(!on); if (on) play('on'); },
  subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
};
