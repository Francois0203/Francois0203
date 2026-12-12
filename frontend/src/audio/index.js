// The interface's sounds: short recordings, one audio context made on the first press, and a mute switch remembered on the device.
// sound.play(name). Every name is a key of SLOTS in ./slots.
import { SLOTS, urlOf } from './slots';

const KEY = 'uiSound';
const MASTER = 0.55;
// A sound still loading when it is asked for plays only if it is ready this soon, in ms. A late click is worse than none.
const LATE = 160;

const remembered = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };

let on = typeof window === 'undefined' ? false : remembered();
let ctx = null;
let out = null;
const listeners = new Set();

// The least time between two plays of the same sound, in ms, so quick presses never rattle.
const GAP = { press: 60, release: 60, thock: 90, day: 400, night: 400, error: 350, invalid: 350, success: 350, copy: 350, thanks: 900 };
const GAP_DEFAULT = 45;
// Sounds that stand in for each other share one timer.
const FAMILY = { invalid: 'error', night: 'day', thock: 'press', copy: 'success' };
// No more than this many sounds may start within one short window, whatever they are, so one action never plays a chord.
const BURST = { most: 2, within: 150 };
// The let-go only fills silence: it gives way when the press has already set off something that says more.
const FILLER = new Set(['release']);
const TOUCH = new Set(['press', 'thock', 'release']);
let lastSaid = -1e6;
const lastAt = {};
let recent = [];

const allowed = (name) => {
  const now = performance.now();
  const key = FAMILY[name] ?? name;
  if (now - (lastAt[key] ?? -1e6) < (GAP[name] ?? GAP_DEFAULT)) return false;
  if (FILLER.has(name) && now - lastSaid < 180) return false;
  recent = recent.filter(t => now - t < BURST.within);
  if (recent.length >= BURST.most) return false;
  lastAt[key] = now;
  if (!TOUCH.has(name)) lastSaid = now;
  recent.push(now);
  return true;
};

// The files are fetched once and decoded straight away, before any press, so the first click is never the one that waits.
const bytes = new Map();
const samples = new Map();
// Decoded sounds, read without waiting, so a press plays in the same moment it happens.
const decoded = new Map();

const fetchAll = () => {
  for (const slot of Object.values(SLOTS)) {
    for (const file of slot.files) {
      if (!bytes.has(file)) bytes.set(file, fetch(urlOf(file)).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
    }
  }
};

// An mp3 starts with a little silence, which would make a click feel late, so playing starts just after it.
const leadOf = (buffer) => {
  const d = buffer.getChannelData(0);
  let i = 0;
  while (i < d.length && Math.abs(d[i]) < 0.004) i++;
  return Math.max(0, i / buffer.sampleRate - 0.001);
};

// An offline context decodes without needing a tap, and without the browser warning a live one would raise.
let decoder = null;
const decoderOf = () => {
  if (decoder) return decoder;
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  decoder = ctx ?? (Offline ? new Offline(1, 1, 48000) : null);
  return decoder;
};

const decodeAll = () => {
  fetchAll();
  const into = decoderOf();
  if (!into) return;
  for (const [file, loading] of bytes) {
    if (samples.has(file)) continue;
    samples.set(file, loading.then(data => data && new Promise((done) => {
      // The older callback form, which every Safari understands.
      into.decodeAudioData(data, buffer => done({ buffer, lead: leadOf(buffer) }), () => done(null));
    })).then((sample) => { if (sample) decoded.set(file, sample); return sample; }));
  }
};

// Set by the first real press or key, for browsers that cannot tell us themselves.
let touched = false;
if (typeof window !== 'undefined') {
  const mark = () => { touched = true; window.removeEventListener('pointerdown', mark, true); window.removeEventListener('keydown', mark, true); };
  window.addEventListener('pointerdown', mark, true);
  window.addEventListener('keydown', mark, true);

  // The sounds are fetched at the visitor's first move, so they cost the first paint nothing and are ready by the first press.
  const SIGNS = ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'];
  const warm = () => {
    SIGNS.forEach(type => window.removeEventListener(type, warm, true));
    if (on) decodeAll();
  };
  SIGNS.forEach(type => window.addEventListener(type, warm, { capture: true, passive: true }));
}

const build = () => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return false;
  // On iPhones, mix with the visitor's music instead of stopping it, and follow the silent switch like other tap sounds.
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older Safari */ }
  ctx = new Ctx({ latencyHint: 'interactive' });
  out = ctx.createGain();
  out.gain.value = MASTER;
  // A gentle limiter, so quick presses never stack into a loud one.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -18; limiter.ratio.value = 6; limiter.attack.value = 0.003; limiter.release.value = 0.2;
  out.connect(limiter); limiter.connect(ctx.destination);
  dulls.clear();
  return true;
};

// Phones pause audio when the screen locks, a call comes in or the tab goes to the back. Any later tap wakes it again.
const wake = () => {
  if (!on || typeof window === 'undefined') return;
  if (!ctx || ctx.state === 'closed') { if (!build()) return; }
  if (ctx.state !== 'running') {
    ctx.resume().catch(() => {});
    // iPhones only open the speaker once something has played inside a tap, so play a moment of silence.
    const hush = ctx.createBufferSource();
    hush.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    hush.connect(ctx.destination);
    hush.start(0);
  }
  decodeAll();
};

if (typeof window !== 'undefined') {
  // touchend and click are the moments an iPhone counts as a real tap; pointerdown is enough elsewhere.
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(type => window.addEventListener(type, () => {
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    if (!ctx || ctx.state !== 'running') wake();
  }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
  });
}

// Browsers only allow sound after a tap or a key, so nothing can play on page load.
const ready = () => {
  if (!on || typeof window === 'undefined') return false;
  if (navigator.userActivation ? !navigator.userActivation.hasBeenActive : !touched) return false;
  if (!ctx || ctx.state !== 'running') wake();
  return Boolean(ctx);
};

// The file a slot plays next: never the one it played last.
const lastFile = {};
const turn = (name, files) => {
  let file = files[Math.floor(Math.random() * files.length)];
  if (files.length > 1 && file === lastFile[name]) file = files[(files.indexOf(file) + 1) % files.length];
  lastFile[name] = file;
  return file;
};

// One filter per dullness, made once and kept.
const dulls = new Map();
const dullAt = (hz) => {
  if (!dulls.has(hz)) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = hz;
    filter.connect(out);
    dulls.set(hz, filter);
  }
  return dulls.get(hz);
};

// One slot's sound, starting at the given moment.
const sing = (slot, sample, at) => {
  // A small drift in pitch keeps a repeated click from feeling like a machine. Notes never drift: they must stay in tune.
  const rate = (slot.rate ?? 1) * (1 + (Math.random() * 2 - 1) * (slot.wobble ?? 0));
  const end = slot.lowpass ? dullAt(slot.lowpass) : out;
  for (const [later, note, share = 1] of slot.notes ?? [[0, 0]]) {
    const source = ctx.createBufferSource();
    source.buffer = sample.buffer;
    // A note is a number of semitones from the recording.
    source.playbackRate.value = rate * 2 ** (note / 12);
    const level = ctx.createGain();
    level.gain.value = slot.gain * share;
    source.connect(level); level.connect(end);
    source.start(at + later, sample.lead);
  }
};

const voice = async (name) => {
  // A phrase may sit on a click. Both count as one sound and start from the same moment.
  const names = SLOTS[name].under ? [SLOTS[name].under, name] : [name];
  const files = names.map(n => turn(n, SLOTS[n].files));
  const asked = performance.now();
  // Usually everything is decoded and awake, so it plays now, with no waiting at all.
  let loaded = files.map(file => decoded.get(file));
  if (loaded.some(sample => !sample)) loaded = await Promise.all(files.map(file => samples.get(file)));
  // A context still waking up (the first tap, or after the phone slept) is waited for, but only briefly.
  if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, LATE))]).catch(() => {});
  if (loaded.some(sample => !sample) || ctx.state !== 'running' || performance.now() - asked > LATE) return;
  const now = ctx.currentTime;
  names.forEach((n, i) => sing(SLOTS[n], loaded[i], now));
};

const play = (name) => {
  if (!SLOTS[name] || !ready() || !allowed(name)) return;
  voice(name).catch(() => { /* a sound that fails is simply not heard */ });
};

const setOn = (next) => {
  on = next;
  try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch { /* private mode: the choice lasts for this visit */ }
  listeners.forEach(fn => fn());
};

export const sound = {
  play,
  isOn: () => on,
  // Turning sound off is heard too: the last sound before the quiet.
  toggle: () => { if (on) { play('off'); setOn(false); } else { setOn(true); play('on'); } },
  subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
};
