// Draws the night star field behind every page: frontend/src/assets/backdrop/stars.svg.
// Needs no install. Run `node stars.mjs` here (or `npm run stars`). The same seed always gives the same sky.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../../frontend/src/assets/backdrop/stars.svg', import.meta.url));

// Change this to deal a new sky with the same settings.
const SEED = 16;

// Backdrop.module.css lays this out at its own scale, so the size here only sets the shape.
const VIEW = { width: 1600, height: 1200 };

// `share` is how often a star gets that colour. `id` names its glow.
const COLOURS = [
  { id: 'c', hex: '#e2f0f8', share: 73 },
  { id: 'w', hex: '#fff4d6', share: 16 },
  { id: 'b', hex: '#b9d9ec', share: 11 },
];

// Stars spread evenly over the whole sky. `sizes` and `brightness` map a value to how often it is picked.
const FIELD = [
  { count: 320, sizes: { 1: 3, 1.2: 1 }, brightness: { 0.1: 10, 0.2: 22, 0.3: 27, 0.4: 24, 0.5: 14, 0.6: 3 } },
  { count: 84, sizes: { 1.6: 2, 2: 3 }, brightness: { 0.1: 8, 0.2: 6, 0.3: 11, 0.4: 20, 0.5: 31, 0.6: 16, 0.7: 8 } },
  { count: 26, sizes: { 2.4: 1, 2.8: 1, 3.2: 2 }, brightness: { 0.9: 85, 1: 15 }, glow: true },
];

// The soft halo on the bright stars. `count` caps how many get one; `reach` is its radius in star widths.
const GLOW = { count: 26, reach: 2.25, stops: [[0, 0.28], [0.4, 0.08], [1, 0]] };

// The Milky Way: a straight band through `centre`. `spread` is how far stars stray from its middle line.
const BAND = {
  angle: -52.7,
  centre: [810, 600],
  length: 1700,
  stars: [
    { count: 266, spread: 60, sizes: { 1: 3, 1.2: 1 }, brightness: { 0.1: 10, 0.2: 22, 0.3: 27, 0.4: 24, 0.5: 14, 0.6: 3 } },
    { count: 303, spread: 80, sizes: { 0.8: 1, 1.4: 1 }, brightness: { 0.1: 5, 0.2: 31, 0.3: 32, 0.4: 21, 0.5: 9, 0.6: 2 } },
  ],
  // Soft clouds along the band. `along` is the distance from the centre; the last one is the wide wash.
  haze: [
    { along: -475, rx: 300, ry: 70, opacity: 0.5 },
    { along: -127, rx: 360, ry: 95, opacity: 0.75 },
    { along: 158, rx: 330, ry: 80, opacity: 0.7 },
    { along: 475, rx: 300, ry: 64, opacity: 0.6 },
    { along: 0, rx: 640, ry: 150, opacity: 0.35 },
  ],
  hazeStops: [[0, '#afd0e3', 0.1], [0.55, '#9dc4c0', 0.04], [1, '#9dc4c0', 0]],
};

// A small seeded random (mulberry32), so the sky does not change between runs.
let state = SEED >>> 0;
const random = () => {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// A bell-shaped random around zero, so band stars thin out toward the edges.
const bell = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

// Picks one entry by weight. Takes [value, weight] pairs.
const pick = (pairs) => {
  let at = random() * pairs.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [value, weight] of pairs) if ((at -= weight) < 0) return value;
  return pairs[pairs.length - 1][0];
};
const weights = (table) => Object.entries(table).map(([value, weight]) => [Number(value), weight]);
const colours = COLOURS.map(c => [c, c.share]);

// Short numbers: two decimals at most and no leading zero.
const n = (v) => String(Math.round(v * 100) / 100).replace(/^(-?)0\./, '$1.');

const turn = (BAND.angle * Math.PI) / 180;
const onBand = (along, across) => [
  BAND.centre[0] + along * Math.cos(turn) - across * Math.sin(turn),
  BAND.centre[1] + along * Math.sin(turn) + across * Math.cos(turn),
];
const inView = ([x, y]) => x >= 0 && x < VIEW.width && y >= 0 && y < VIEW.height;

const stars = [];
const add = (layer, place) => {
  for (let i = 0; i < layer.count; i++) {
    let spot = place();
    while (!inView(spot)) spot = place();
    stars.push({
      x: Math.round(spot[0]), y: Math.round(spot[1]),
      size: pick(weights(layer.sizes)), light: pick(weights(layer.brightness)), colour: pick(colours), glow: layer.glow,
    });
  }
};
for (const layer of FIELD) add(layer, () => [random() * VIEW.width, random() * VIEW.height]);
for (const layer of BAND.stars) add(layer, () => onBand((random() - 0.5) * BAND.length, bell() * layer.spread));

const stop = ([offset, hex, opacity]) => `<stop offset="${n(offset)}" stop-color="${hex}" stop-opacity="${n(opacity)}"/>`;
const defs = COLOURS.map(c => `<radialGradient id="${c.id}">${GLOW.stops.map(([o, a]) => stop([o, c.hex, a])).join('')}</radialGradient>`).join('') +
  `<radialGradient id="h">${BAND.hazeStops.map(stop).join('')}</radialGradient>`;

const haze = BAND.haze.map((h) => {
  const [x, y] = onBand(h.along, 0).map(Math.round);
  return `<ellipse cx="${x}" cy="${y}" rx="${h.rx}" ry="${h.ry}" opacity="${n(h.opacity)}" transform="rotate(${BAND.angle} ${x} ${y})"/>`;
}).join('');

const glows = stars.filter(s => s.glow).slice(0, GLOW.count)
  .map(s => `<circle cx="${s.x}" cy="${s.y}" r="${n(s.size * GLOW.reach)}" fill="url(#${s.colour.id})"/>`).join('');

// Each star is a tiny round-ended line. Stars that look alike share one path, which keeps the file small.
const dots = COLOURS.map((colour) => {
  const groups = new Map();
  for (const s of stars.filter(s => s.colour === colour)) {
    const key = `stroke-width="${n(s.size)}" stroke-opacity="${n(s.light)}"`;
    groups.set(key, `${groups.get(key) ?? ''}M${s.x} ${s.y}h.01`);
  }
  return `<g stroke="${colour.hex}">${[...groups].map(([look, d]) => `<path ${look} d="${d}"/>`).join('')}</g>`;
}).join('');

writeFileSync(OUT, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW.width} ${VIEW.height}" fill="none" stroke-linecap="round">` +
  `<defs>${defs}</defs><g fill="url(#h)">${haze}</g>${glows}${dots}</svg>\n`);

console.log(`stars.svg written: ${stars.length} stars.`);
