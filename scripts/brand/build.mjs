// Draws every brand file from the one mark: the favicon, app icons, share cards, and the README banners and diagrams.
// Run `npm install` here once, then `node build.mjs`. Pass a folder to also get a preview sheet in it.
import { writeFileSync } from 'node:fs';
import { ROOT, hex, withBrowser, shoot } from './kit.mjs';
import { glyph, pixel, svg, GLYPH_BOX, PIXEL_BOX } from './mark.mjs';
import { scene, markColours } from './scene.mjs';
import { figures } from './figures.mjs';

// The only facts drawn into pictures. Change them here and run the build again.
const FACTS = {
  name: 'Francois Meiring',
  title: 'Platform Engineer',
  tools: ['AWS', 'Terraform', 'ECS', 'CI/CD'],
  host: 'francois-portfolio.web.app',
};
const PAGES = [
  { file: 'experience', heading: 'Experience', line: 'Roles, qualifications and certifications' },
  { file: 'projects', heading: 'Projects', line: 'Client sites and own projects' },
  { file: 'about', heading: 'About', line: 'Background, skills and interests' },
];

const PUBLIC = `${ROOT}frontend/public/`;
const day = markColours('light'), night = markColours('dark');
const TILE = hex('night-950');
const shots = process.argv[2];

writeFileSync(`${ROOT}frontend/src/components/Logo/mark.js`, `// The logo as plain shapes: three bars stacked on a trunk and a base. Made by scripts/brand/build.mjs, so edit it there.
export const VIEW_BOX = '${GLYPH_BOX}';

export const SHAPES = [
${glyph(day).map(s => `  { part: '${s.part}', fill: '${s.fill}', d: '${s.d}' },`).join('\n')}
];
`);

// An app icon: the mark on a dark tile. `inset` is the share of the tile left empty on each side.
const tile = (size, { shapes, box, inset, radius }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${size * radius}" fill="${TILE}"/>` +
  `<svg x="${size * inset}" y="${size * inset}" width="${size * (1 - inset * 2)}" height="${size * (1 - inset * 2)}" viewBox="${box}">${shapes.map(s => `<path d="${s.d}" fill="${s.fill}"/>`).join('')}</svg></svg>`;

const small = { shapes: glyph(night), box: GLYPH_BOX };
// Tab sizes use the pixel drawing, which carries its own margin.
const tab = { shapes: pixel(night), box: PIXEL_BOX, inset: 0, radius: 0.22 };

// The favicon sits on the tile so it shows on light and dark tab strips. No <style> inside: the site's CSP would block it.
writeFileSync(`${PUBLIC}logo.svg`, `${tile(64, tab)}\n`);

const ICONS = [
  ['favicon-32.png', 32, tab],
  // iOS and Android cut their own corners, so these two are full squares.
  ['apple-touch-icon.png', 180, { ...small, inset: 0.19, radius: 0 }],
  // Android may crop this one to a circle 80% wide. The mark stays inside it.
  ['icon-maskable-512.png', 512, { ...small, inset: 0.24, radius: 0 }],
  ['icon-192.png', 192, { ...small, inset: 0.17, radius: 0.22 }],
  ['logo.png', 512, { ...small, inset: 0.17, radius: 0.22 }],
];

const card = (page) => scene({
  layout: 'card', theme: 'light', label: `${FACTS.name}, ${FACTS.title}`,
  ...(page
    ? { title: `${FACTS.name}, ${FACTS.title}`, heading: page.heading, line: page.line, url: `${FACTS.host}/${page.file}` }
    : { heading: FACTS.name, line: FACTS.title, chips: FACTS.tools, url: FACTS.host }),
});
const banner = (theme) => scene({
  layout: 'banner', theme, label: `${FACTS.name}, ${FACTS.title}`,
  heading: FACTS.name, title: FACTS.title, line: 'Cloud, infrastructure as code and delivery pipelines', chips: FACTS.tools,
});

const banners = { light: banner('light'), dark: banner('dark') };
for (const theme of ['light', 'dark']) writeFileSync(`${ROOT}.github/assets/banner-${theme}.svg`, banners[theme]);

// The README's diagrams, toolbox and link buttons. They are plain text, so writing them again changes nothing in git.
const pictures = figures();
for (const [file, picture] of Object.entries(pictures)) writeFileSync(`${ROOT}.github/assets/${file}`, picture);

await withBrowser(async (browser) => {
  for (const [file, size, look] of ICONS) await shoot(browser, tile(size, look), { width: size, height: size, path: `${PUBLIC}${file}` });
  for (const page of [null, ...PAGES]) {
    await shoot(browser, card(page), { width: 1200, height: 630, path: `${PUBLIC}og/${page?.file ?? 'home'}.jpg`, type: 'jpeg', quality: 88 });
  }

  if (!shots) return;
  // The mark at every size on both grounds, then the tab icon at its two real sizes.
  const row = (c, ground) => `<div style="background:${ground};padding:24px;display:flex;gap:28px;align-items:flex-end">` +
    [16, 24, 32, 48, 64, 96, 128, 256].map(s => svg(glyph(c), GLYPH_BOX, { size: s })).join('') +
    [16, 32].map(s => tile(s, tab)).join('') + '</div>';
  const sheet = await browser.newPage({ viewport: { width: 920, height: 610 } });
  await sheet.setContent(`<body style="margin:0">${row(day, hex('stone-100'))}${row(night, hex('night-950'))}</body>`);
  await sheet.screenshot({ path: `${shots}/mark-sizes.png` });
  await sheet.close();
  for (const theme of ['light', 'dark']) await shoot(browser, banners[theme], { width: 1200, height: 340, path: `${shots}/banner-${theme}.png` });
  for (const [file, picture] of Object.entries(pictures)) {
    const [, width, height] = /width="(\d+)" height="(\d+)"/.exec(picture).map(Number);
    await shoot(browser, picture, { width, height, path: `${shots}/${file.replace('.svg', '.png')}` });
  }
});

console.log('Brand files written.');
