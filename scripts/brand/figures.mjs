// The README's pictures: three diagrams, the toolbox card and the link buttons. Their words must stay true to the code.
import { hex } from './kit.mjs';
import { canvas } from './diagram.mjs';

const W = 840;

// The Aquatico platform: three products, four shared services and one API in front of the database.
const aquatico = (theme) => {
  const p = canvas({ w: W, h: 392, theme, title: 'Aquatico platform: three products call four shared services and one shared API, and only that API talks to PostgreSQL' });

  p.node({ x: 24, y: 24, w: 272, h: 56, icon: 'grid', title: 'React component library', sub: ['published to npm'] });
  p.arrow([[160, 81], [160, 112]], { dashed: true, quiet: true });

  p.panel({ x: 24, y: 112, w: 272, h: 256, label: 'Three products', sub: 'each with its own frontend and backend' });
  [['people', 'Employee management'], ['flask', 'Laboratory management'], ['board', 'Project management']]
    .forEach(([icon, title], i) => p.node({ x: 40, y: 170 + i * 62, w: 240, h: 50, icon, title }));

  p.panel({ x: 480, y: 40, w: 336, h: 168, label: 'Shared services' });
  [['lock', 'Auth'], ['mail', 'Email'], ['tag', 'Label printing'], ['page', 'Quoting']]
    .forEach(([icon, title], i) => p.node({ x: 496 + (i % 2) * 156, y: 78 + Math.floor(i / 2) * 58, w: 148, h: 48, icon, title }));

  p.node({ x: 480, y: 262, w: 150, h: 52, icon: 'code', title: 'Shared API', pop: true });
  p.node({ x: 682, y: 262, w: 134, h: 52, icon: 'database', title: 'PostgreSQL' });
  p.arrow([[630, 288], [682, 288]]);
  p.note('Only the shared API talks to the database', { x: 648, y: 344, fill: p.c.ink3, weight: 400 });

  p.arrow([[296, 160], [480, 160]], { label: { text: 'authenticated calls', x: 388, y: 150 } });
  p.arrow([[296, 288], [480, 288]], { label: { text: 'authenticated calls', x: 388, y: 278 } });
  return p.svg();
};

// This site: who reaches what at run time, and what GitHub Actions pushes into it.
const architecture = (theme) => {
  const p = canvas({ w: W, h: 570, theme, title: 'Site architecture: visitors and the admin reach a static React build on Firebase Hosting, which talks to a contact function, Firestore and Storage, while GitHub Actions deploys the site and syncs the project list' });

  p.node({ x: 20, y: 110, w: 128, h: 50, icon: 'user', title: 'Visitor' });
  p.node({ x: 20, y: 196, w: 128, h: 86, icon: 'shield', title: 'Admin', sub: ['Google sign-in,', 'email allowlist'], under: true });

  p.panel({ x: 168, y: 24, w: 204, h: 300, label: 'Firebase Hosting', sub: 'on a CDN' });
  p.node({ x: 182, y: 84, w: 176, h: 224, icon: 'window', title: 'Static React build', top: true });
  ['CSP', 'Trusted Types', 'HSTS'].forEach((label, i) => p.chips([label], { x: 194, y: 142 + i * 34, size: 11.5, height: 26 }));

  // Storage sits first so the three lines from the site stay straight and the mail function can hang off Firestore.
  p.panel({ x: 540, y: 24, w: 280, h: 388, label: 'Firebase backend', sub: 'each function runs as its own service account' });
  p.node({ x: 556, y: 84, w: 224, h: 56, icon: 'image', title: 'Storage', sub: ['rules: images only'] });
  p.node({ x: 556, y: 168, w: 224, h: 56, icon: 'bolt', title: 'sendMessage function', sub: ['App Check, rate limits'] });
  p.node({ x: 556, y: 252, w: 224, h: 56, icon: 'database', title: 'Firestore', sub: ['rules: deny by default'], pop: true });
  p.node({ x: 556, y: 336, w: 224, h: 56, icon: 'mail', title: 'onContactMessage', sub: ['emails my inbox'] });

  p.arrow([[148, 135], [182, 135]]);
  p.arrow([[148, 239], [182, 239]]);
  p.arrow([[358, 112], [556, 112]], { label: { text: 'images, admin uploads', x: 456, y: 103 } });
  p.arrow([[358, 196], [556, 196]], { label: { text: 'contact form', x: 456, y: 187 } });
  p.arrow([[358, 280], [556, 280]], { label: { text: 'public reads, admin writes', x: 456, y: 271 } });
  p.arrow([[592, 224], [592, 252]], { label: { text: 'only writer of messages', x: 604, y: 242, anchor: 'start' } });
  p.arrow([[592, 308], [592, 336]], { label: { text: 'on a new message', x: 604, y: 326, anchor: 'start' } });

  // The key, so the two line styles need no guessing.
  p.arrow([[24, 388], [58, 388]], { head: false });
  p.note('at run time', { x: 68, y: 392, anchor: 'start', fill: p.c.ink3, weight: 400 });
  p.arrow([[24, 412], [58, 412]], { head: false, dashed: true, quiet: true });
  p.note('from GitHub Actions', { x: 68, y: 416, anchor: 'start', fill: p.c.ink3, weight: 400 });

  p.panel({ x: 168, y: 458, w: 652, h: 92, label: 'GitHub Actions' });
  p.node({ x: 304, y: 470, w: 220, h: 64, icon: 'play', title: 'deploy-frontend.yml', sub: ['ships every push to main'] });
  p.node({ x: 556, y: 470, w: 248, h: 64, icon: 'refresh', title: 'refresh.yml', sub: ['reads the GitHub API'] });

  p.arrow([[340, 470], [340, 324]], { dashed: true, quiet: true, label: { text: 'static build', x: 340, y: 395, on: 'ground' } });
  p.arrow([[488, 470], [488, 435], [700, 435], [700, 412]], { dashed: true, quiet: true, label: { text: 'rules and functions', x: 594, y: 439, on: 'ground' } });
  p.arrow([[796, 470], [796, 280], [780, 280]], { dashed: true, quiet: true, label: { text: 'project list', x: 782, y: 439, on: 'ground' } });
  return p.svg();
};

// The delivery pipeline: what a push to main sets off, and where it stops.
const delivery = (theme) => {
  const p = canvas({ w: W, h: 412, theme, title: 'Delivery: a push to main checks the App Check key, builds, runs 17 rules tests, deploys Cloud Functions if they changed, then deploys Hosting and the rules. A second workflow syncs repositories into Firestore' });

  p.node({ x: 24, y: 44, w: 148, h: 46, icon: 'branch', title: 'Push to main' });
  p.arrow([[172, 67], [220, 67]]);
  p.arrow([[98, 91], [98, 136]]);

  p.panel({ x: 220, y: 20, w: 596, h: 94, label: 'refresh.yml', note: 'also runs once a month and on demand' });
  p.node({ x: 236, y: 56, w: 300, h: 44, icon: 'refresh', title: 'Sync repositories into Firestore' });

  p.panel({ x: 24, y: 136, w: 792, h: 256, label: 'deploy-frontend.yml', note: 'signs in as a deploy service account' });
  const steps = [
    { icon: 'key', title: 'App Check key', sub: ['must be set'] },
    { icon: 'box', title: 'Vite build', sub: ['fails if an inline', 'script no longer', 'matches its CSP hash'] },
    { icon: 'check', title: '17 rules tests', sub: ['must all pass on', 'the local emulators'], pop: true },
    { icon: 'bolt', title: 'Cloud Functions', sub: ['deployed only if', 'functions/ changed'], dashed: true },
    { icon: 'cloud', title: 'Hosting and rules', sub: ['Hosting, Firestore', 'rules, Storage rules'] },
  ];
  const sw = 134, gap = 20.5, sy = 176, sh = 124;
  steps.forEach((step, i) => {
    const x = 40 + i * (sw + gap);
    p.node({ x, y: sy, w: sw, h: sh, ...step, under: true, stack: true, top: true });
    p.text(String(i + 1), { x: x + sw - 14, y: sy + 28, size: 12.5, weight: 600, fill: p.c.ink3, anchor: 'end' });
    if (i) p.arrow([[x - gap + 1, sy + 29], [x - 1, sy + 29]]);
    // The first three are checks: failing one drops out of the run.
    if (i < 3) p.arrow([[x + sw / 2, sy + sh + 2], [x + sw / 2, 330]], { quiet: true });
  });
  const stopW = 3 * sw + 2 * gap;
  p.box({ x: 40, y: 330, w: stopW, h: 44, lifted: false });
  p.tile('stop', { x: 50, y: 339, size: 26 });
  p.text('Stop the run', { x: 86, y: 356.5, size: 13.5, weight: 600 });
  p.note('a failed check deploys nothing', { x: 40 + stopW - 14, y: 356, anchor: 'end', fill: p.c.ink3, weight: 400 });
  return p.svg();
};

// The tools, grouped by what they are for. Edit the lists here and run the build again.
const TOOLS = [
  ['cloud', 'Cloud', ['AWS', 'ECS', 'Lambda', 'Google Cloud', 'Firebase', 'Heroku']],
  ['layers', 'Infrastructure', ['Terraform', 'Docker', 'Kubernetes', 'Linux', 'Nginx']],
  ['database', 'Data', ['PostgreSQL', 'Redis', 'MinIO']],
  ['play', 'Delivery', ['GitHub Actions', 'CI/CD', 'Git']],
  ['code', 'Code', ['Python', 'Django', 'Node.js', 'JavaScript', 'React']],
];
export const TOOLBOX_ALT = `Toolbox. ${TOOLS.map(([, area, list]) => `${area}: ${list.join(', ')}.`).join(' ')}`;

const toolbox = (theme) => {
  const row = 46;
  const p = canvas({ w: W, h: 24 + TOOLS.length * row - (row - 30) + 24, theme, title: TOOLBOX_ALT });
  TOOLS.forEach(([icon, area, list], i) => {
    const y = 24 + i * row;
    p.tile(icon, { x: 24, y, size: 30 });
    p.text(area, { x: 66, y: y + 15 + 4.9, size: 14, weight: 600 });
    p.chips(list, { x: 200, y });
  });
  return p.svg();
};

// The three link buttons under the banner. One look for both themes, so they need no <picture>.
const LINKS = [
  ['portfolio', 'Portfolio', 'globe', 'moss-700'],
  ['linkedin', 'LinkedIn', 'link', 'night-800'],
  ['email', 'Email', 'mail', 'night-800'],
];
const link = (label, icon, fill) => {
  const probe = canvas({ w: 1, h: 1, theme: 'dark', title: label, frame: false });
  const w = Math.ceil(16 + 18 + 9 + probe.measure(label, 14.5, 600) + 18), h = 40;
  const p = canvas({ w, h, theme: 'dark', title: label, frame: false });
  p.raw(`<rect width="${w}" height="${h}" rx="11" fill="${hex(fill)}"/>`);
  p.icon(icon, { x: 16, y: 11, size: 18, stroke: hex('stone-0') });
  p.text(label, { x: 43, y: 25.2, size: 14.5, weight: 600, fill: hex('stone-0') });
  return p.svg();
};

// Every file this module makes, by name. Diagrams come in a light and a dark version.
export const figures = () => {
  const files = {};
  for (const [name, draw] of Object.entries({ aquatico, architecture, delivery, toolbox })) {
    for (const theme of ['light', 'dark']) files[`${name}-${theme}.svg`] = draw(theme);
  }
  for (const [name, label, icon, fill] of LINKS) files[`link-${name}.svg`] = link(label, icon, fill);
  return files;
};
