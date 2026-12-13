// Shared helpers: the site's colours, text turned into outlines, and a headless Chrome to rasterise with.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
export const ROOT = fileURLToPath(new URL('../../', import.meta.url));

// Read from tokens.css, so the brand assets can never drift from the site.
const css = readFileSync(`${ROOT}frontend/src/styles/tokens.css`, 'utf8');
const vars = (block) => Object.fromEntries([...block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const FAMILIES = vars(css.slice(0, css.indexOf('/* Roles.')));
const ROLES = {
  light: vars(css.slice(css.indexOf("[data-theme='light'] {"), css.indexOf("[data-theme='dark'] {"))),
  dark: vars(css.slice(css.indexOf("[data-theme='dark'] {"))),
};

// A colour as SVG wants it: a hex plus an opacity. `name` is a family step, or a role when a theme is given.
export const tone = (name, theme) => {
  let value = (theme && ROLES[theme][name]) || FAMILIES[name];
  const ref = /^var\(--([a-z0-9-]+)\)$/.exec(value ?? '');
  if (ref) value = FAMILIES[ref[1]];
  const rgb = /^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)$/.exec(value ?? '');
  if (rgb) return { hex: '#' + rgb.slice(1, 4).map(v => Number(v).toString(16).padStart(2, '0')).join(''), alpha: Number(rgb[4] ?? 1) };
  if (!/^#[0-9a-f]{6}$/.test(value ?? '')) throw new Error(`No plain colour named ${name} in tokens.css`);
  return { hex: value, alpha: 1 };
};
export const hex = (name, theme) => tone(name, theme).hex;

const fontkit = require('fontkit');
const FILES = {
  400: '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff',
  500: '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff',
  600: '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff',
  mono: '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff',
};
const fonts = {};
const font = (key) => (fonts[key] ??= fontkit.openSync(require.resolve(FILES[key])));

const n = (v) => String(Math.round(v * 100) / 100);

// GitHub shows SVGs without our fonts, so text is drawn as shapes. Returns the path and its width.
export const outline = (text, { size, weight = 400, x = 0, y = 0, track = 0, anchor = 'start' }) => {
  const face = font(weight);
  const k = size / face.unitsPerEm;
  const run = face.layout(text);
  const width = run.positions.reduce((w, p) => w + p.xAdvance * k + track * size, 0) - track * size;
  let pen = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  let d = '';
  run.glyphs.forEach((g, i) => {
    const X = (v) => n(pen + v * k), Y = (v) => n(y - v * k);
    for (const { command, args: a } of g.path.commands) {
      if (command === 'moveTo') d += `M${X(a[0])},${Y(a[1])}`;
      else if (command === 'lineTo') d += `L${X(a[0])},${Y(a[1])}`;
      else if (command === 'quadraticCurveTo') d += `Q${X(a[0])},${Y(a[1])} ${X(a[2])},${Y(a[3])}`;
      else if (command === 'bezierCurveTo') d += `C${X(a[0])},${Y(a[1])} ${X(a[2])},${Y(a[3])} ${X(a[4])},${Y(a[5])}`;
      else if (command === 'closePath') d += 'Z';
    }
    pen += run.positions[i].xAdvance * k + track * size;
  });
  return { d, width };
};

// The same text as reusable glyphs in font units, for pictures with so much text that repeated outlines would bloat them.
export const glyphRun = (text, weight = 400) => {
  const face = font(weight);
  const run = face.layout(text);
  return {
    em: face.unitsPerEm,
    glyphs: run.glyphs.map((g, i) => ({
      id: g.id,
      advance: run.positions[i].xAdvance,
      // y is flipped here, so a glyph can be placed with a plain scale.
      d: () => g.path.commands.map(({ command, args: a }) => {
        const p = a.map((v, k) => Math.round(k % 2 ? -v : v));
        if (command === 'moveTo') return `M${p[0]} ${p[1]}`;
        if (command === 'lineTo') return `L${p[0]} ${p[1]}`;
        if (command === 'quadraticCurveTo') return `Q${p[0]} ${p[1]} ${p[2]} ${p[3]}`;
        if (command === 'bezierCurveTo') return `C${p[0]} ${p[1]} ${p[2]} ${p[3]} ${p[4]} ${p[5]}`;
        return 'Z';
      }).join(''),
    })),
  };
};

// Uses the Chrome already on the machine, so nothing has to be downloaded.
export const withBrowser = async (work) => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ channel: 'chrome' });
  try { return await work(browser); } finally { await browser.close(); }
};

// What each picture was last drawn from. Chrome's encoder adds noise to the bytes, so redrawing an unchanged picture would show up in git.
const INPUTS = `${ROOT}scripts/brand/inputs.json`;
const drawn = existsSync(INPUTS) ? JSON.parse(readFileSync(INPUTS, 'utf8')) : {};
const slash = (p) => p.replace(/\\/g, '/');
// Only files inside the repo are remembered; preview sheets elsewhere are always drawn.
const keyOf = (path) => (slash(path).startsWith(slash(ROOT)) ? slash(path).slice(slash(ROOT).length) : null);

// Draws one SVG at an exact pixel size, skipping it when nothing that feeds it has changed. PNG keeps see-through corners; JPEG is for share cards.
export const shoot = async (browser, svg, { width, height, path, type = 'png', quality }) => {
  const hash = createHash('sha256').update(JSON.stringify([svg, width, height, type, quality])).digest('hex').slice(0, 16);
  const key = keyOf(path);
  if (key && drawn[key] === hash && existsSync(path)) return;
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
  await page.screenshot({ path, type, quality, omitBackground: type === 'png' });
  await page.close();
  if (!key) return;
  drawn[key] = hash;
  writeFileSync(INPUTS, `${JSON.stringify(Object.fromEntries(Object.keys(drawn).sort().map(k => [k, drawn[k]])), null, 2)}
`);
};
