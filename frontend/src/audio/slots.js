// Which recording each sound plays. Two families only, so the whole site sounds like one object.
// Clicks: one mechanical key, three takes of its press and three of its release. They stand for touch.
// Notes: one marimba bar, recorded at C, played at other speeds to reach the other notes. They stand for meaning.
// Rising means good, on or day. Falling means bad, off or night. More notes means it matters more.
const urls = import.meta.glob('../assets/sfx/*.mp3', { eager: true, query: '?url', import: 'default' });

export const urlOf = (file) => urls[`../assets/sfx/${file}.mp3`];

const PRESS = ['press-1', 'press-2', 'press-3'];
const RELEASE = ['release-1', 'release-2', 'release-3'];
const NOTE = ['note'];

// The notes in use, in semitones from the recorded C. All sit in C major pentatonic, so any two sound right together.
const G4 = -5, A4 = -3, C5 = 0, G5 = 7;

// files take turns. gain is how loud. rate plays a click deeper (below 1) or lighter. wobble is a small random drift, for clicks only.
// notes is a phrase: [seconds later, note, how loud next to the others]. under names a click played beneath the phrase.
// lowpass dulls the phrase, in Hz.
export const SLOTS = {
  // Button down: the key going down.
  press: { files: PRESS, gain: 0.34, wobble: 0.02 },
  // The one big button on a page: the same key, deeper and a little louder.
  thock: { files: PRESS, gain: 0.4, rate: 0.86, wobble: 0.02 },
  // Button up: the same key coming back, softer.
  release: { files: RELEASE, gain: 0.2, wobble: 0.02 },
  // Switches, ticks, chips, the menu and the sound button: the key, a little higher for on and lower for off.
  on: { files: PRESS, gain: 0.32, rate: 1.1, wobble: 0.02 },
  off: { files: PRESS, gain: 0.32, rate: 0.9, wobble: 0.02 },
  // Picking another option in a row: the light half of the key.
  slide: { files: RELEASE, gain: 0.26, wobble: 0.02 },
  // The click beneath the theme switch. The same one both ways, so it feels like one switch.
  flick: { files: PRESS, gain: 0.36, wobble: 0.02 },

  // Done: up to the home note.
  success: { files: NOTE, gain: 0.3, notes: [[0, G4], [0.1, C5, 1.15]] },
  // Copied: the home note once. A small done.
  copy: { files: NOTE, gain: 0.26 },
  // Failed: down from the home note, and it stays down.
  error: { files: NOTE, gain: 0.3, notes: [[0, C5], [0.11, A4]] },
  // A field needs fixing: the low note of a failure, once and softer.
  invalid: { files: NOTE, gain: 0.27, notes: [[0, A4]] },
  // To day: the switch, then one note jumping up an octave.
  day: { files: NOTE, gain: 0.3, under: 'flick', notes: [[0.06, G4], [0.18, G5, 1.2]] },
  // To night: the same switch and the same two notes going down, softer and duller.
  night: { files: NOTE, gain: 0.26, under: 'flick', lowpass: 1200, notes: [[0.06, G5], [0.2, G4, 0.9]] },
  // Support: the big button, then three notes climbing home. The longest sound on the site.
  thanks: { files: NOTE, gain: 0.3, under: 'thock', notes: [[0.07, G4, 0.9], [0.19, A4, 0.95], [0.31, C5, 1.15]] },
};
