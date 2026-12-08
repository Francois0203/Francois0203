// Which recording each sound plays. To swap one, change its line. The names are the mp3 files in assets/sfx.
// files take turns, so a repeated action never sounds the same twice. gain is how loud. wobble is a small random pitch drift.
// rate plays it higher (above 1) or lower. notes plays it as a short phrase: [seconds later, pitch].
const urls = import.meta.glob('../assets/sfx/*.mp3', { eager: true, query: '?url', import: 'default' });

export const urlOf = (file) => urls[`../assets/sfx/${file}.mp3`];

export const SLOTS = {
  // Button press: light wooden tap.
  press: { files: ['wood-light-1', 'wood-light-3', 'wood-light-5'], gain: 0.48, wobble: 0.04 },
  // Big button press: deeper wooden knock.
  thock: { files: ['wood-mid-1', 'wood-mid-2', 'wood-mid-4'], gain: 0.59, wobble: 0.03 },
  // Button release: the wooden tap, higher and lighter.
  release: { files: ['wood-light-2', 'wood-light-4'], gain: 0.28, rate: 1.4, wobble: 0.04 },
  // Hover: tiny soft tick.
  hover: { files: ['rollover-2'], gain: 0.11, wobble: 0.05 },
  // Success: two glass taps, rising.
  success: { files: ['glass-mid-1'], gain: 0.42, notes: [[0, 1], [0.11, 1.5]] },
  // Failure: two wooden knocks, stepping down.
  error: { files: ['wood-mid-3'], gain: 0.45, notes: [[0, 1], [0.14, 0.75]] },
  // Field needs fixing: one low wooden knock.
  invalid: { files: ['wood-mid-5'], gain: 0.31, rate: 0.8, wobble: 0.02 },
  // Copy: two ceramic chips clicking together.
  copy: { files: ['chips-stack-2', 'chips-stack-5'], gain: 0.39, notes: [[0, 1], [0.08, 1.15]], wobble: 0.02 },
  // Toggle on: small switch, flicked up.
  on: { files: ['switch-10'], gain: 0.42, rate: 1.12, wobble: 0.03 },
  // Toggle off: small switch, flicked down.
  off: { files: ['switch-10'], gain: 0.42, rate: 0.9, wobble: 0.03 },
  // Option slide: small plastic tick.
  slide: { files: ['click-4', 'click-5'], gain: 0.34, wobble: 0.04 },
  // Theme to day: three glass taps, climbing.
  day: { files: ['glass-mid-2'], gain: 0.39, notes: [[0, 1], [0.09, 1.26], [0.18, 1.5]] },
  // Theme to night: two bell notes, sinking.
  night: { files: ['bell-2'], gain: 0.39, notes: [[0, 2], [0.16, 1.5]] },
  // Page change: short paper swish.
  whoosh: { files: ['card-slide-7', 'card-slide-8', 'card-slide-6'], gain: 0.42, wobble: 0.05 },
  // Window open: a card picked up.
  open: { files: ['card-place-2'], gain: 0.36, wobble: 0.02 },
  // Window close: a card laid down.
  close: { files: ['card-place-1'], gain: 0.36, rate: 0.9, wobble: 0.02 },
  // Next photo: quick page flip.
  next: { files: ['book-flip-3'], gain: 0.36, wobble: 0.03 },
  // Previous photo: slower page flip.
  prev: { files: ['book-flip-2'], gain: 0.36, wobble: 0.03 },
  // Support thank you: three warm bell notes, climbing.
  thanks: { files: ['bell-1'], gain: 0.42, notes: [[0, 2], [0.12, 2.52], [0.24, 3]] },
  // Diagram finished: one clear glass ping.
  chime: { files: ['glass-heavy-1'], gain: 0.28, rate: 1.5 },
  // Leaves: grass brushed.
  rustle: { files: ['grass-2', 'grass-3'], gain: 0.2, wobble: 0.08 },
};
