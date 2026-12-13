// The story pictures as plain data, so no markup is ever injected. Scene.js turns each node into an SVG element.
// Colours are roles (--sc-*) set in Scene.module.css. `anim` names a motion class from that file.

export const SCENE_BOX = '0 0 240 180';

// Feet stand on this line in most pictures.
const FEET = 158;

const v = (role) => `var(--sc-${role})`;
const n = (tag, props, ...kids) => ({ tag, props, kids: kids.flat(Infinity).filter(Boolean) });
const group = (props, ...kids) => n('g', props, ...kids);
const at = (x, y, ...kids) => group({ transform: `translate(${x} ${y})` }, ...kids);
const rect = (x, y, w, h, rx, fill, more) => n('rect', { x, y, width: w, height: h, ...(rx ? { rx } : {}), fill: v(fill), ...more });
const dot = (cx, cy, r, fill, more) => n('circle', { cx, cy, r, fill: v(fill), ...more });
const oval = (cx, cy, rx, ry, fill, more) => n('ellipse', { cx, cy, rx, ry, fill: v(fill), ...more });
const shape = (d, fill, more) => n('path', { d, fill: v(fill), ...more });
const line = (d, role, width, more) => n('path', { d, fill: 'none', stroke: v(role), strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round', ...more });

// The man, drawn once. His origin is the top of the shoulders on the centre line; his feet are 96 below it.
const head = (tilt = 0) => group({ transform: `translate(0 -14)${tilt ? ` rotate(${tilt} 0 10)` : ''}` },
  oval(-11.2, 1, 2.3, 3.1, 'skin'), oval(11.2, 1, 2.3, 3.1, 'skin'),
  shape('M-11-3C-11-10.5-6.5-14 0-14S11-10.5 11-3C11 5.5 6.5 12.5 0 12.5S-11 5.5-11-3Z', 'skin'),
  shape('M-11.4-3.5C-12-7-11.6-9.5-10.5-11.5L-8.6-10.5C-9.7-8.5-10.1-6.5-10-4.5ZM11.4-3.5C12-7 11.6-9.5 10.5-11.5L8.6-10.5C9.7-8.5 10.1-6.5 10-4.5Z', 'hair-lo'),
  shape('M-10.8-8C-12.5-13-10.5-18.5-6.5-19.5C-5-22.5-.5-24 2.5-22.3C5.5-24.2 10-23 11.3-19.5C13.2-17 13-12 10.6-8C8.5-9.8 6-10.5 3-10C-1-9.3-5-9-7.8-10.4C-9.2-10.2-10.2-9.2-10.8-8Z', 'hair'),
  line('M-5.5-12.8C-4-16.5-1-18.8 2-19M1.5-12.3C3-15.5 5.5-17.6 8.5-17.6', 'hair-lo', 1.1),
  line('M-6.3-4.5Q-4.3-5.5-2.3-4.9M6.3-4.5Q4.3-5.5 2.3-4.9', 'hair', 1.15),
  oval(-4.1, -1.1, 0.95, 1.35, 'eye'), oval(4.1, -1.1, 0.95, 1.35, 'eye'),
  line('M0-.3V1.8', 'skin-lo', 1.1),
  shape('M-5.9 5.3Q-4.6 3.1 0 3.9Q4.6 3.1 5.9 5.3Q3.2 6.7 0 6.1Q-3.2 6.7-5.9 5.3Z', 'hair'),
  line('M-2.3 8.3Q0 9.6 2.3 8.3', 'skin-lo', 1.1));

const neck = shape('M-4.2-8V.5a4.2 3 0 0 0 8.4 0V-8z', 'skin-lo');
const torso = [rect(-12.5, 0, 25, 51, 10, 'cloth'), shape('M5 0q7.5 1 7.5 10v31q0 9-7.5 10z', 'cloth-lo')];
// One leg straight and one set a little wide, so he stands at ease.
const legs = [
  oval(1, 96.5, 20, 2.8, 'shade'),
  shape('M-10.5 44h9.2v47h-9.2zM1.3 44h9.2l3.2 47H4.5z', 'leg'),
  rect(-13, 90.5, 12.5, 5.5, 2.75, 'cloth-lo'), rect(4, 90.5, 13, 5.5, 2.75, 'cloth-lo'),
];
const arm = (d, hx, hy) => [line(d, 'cloth', 7), dot(hx, hy, 3.7, 'skin')];
const restL = arm('M-10.5 7Q-18 20-13 32', -12.6, 35.5);

// Draw order: legs, body, things behind the arms, arms, things in the hands, head.
const stand = (x, { arms = [], mid = [], over = [], tilt = 0, feet = FEET, body = torso } = {}) => at(x, feet - 96,
  legs, group({ transform: 'rotate(-1.5 0 50)' }, body, neck, mid, arms, over, head(tilt)));

const sit = (x, arms) => at(x, 73.5,
  oval(6, 84.5, 26, 2.6, 'shade'),
  shape('M-17 18h4v36h24v4h-10v23h8v3h-20v-3h8v-23h-14z', 'wood'),
  shape('M-8 44H22a4.5 4.5 0 0 1 4.5 4.5V80a4.2 4.2 0 0 1-8.4 0V52.5H-8z', 'leg'),
  rect(17, 79, 13.5, 5.5, 2.75, 'cloth-lo'),
  torso, neck, arms, head());

const ground = oval(120, 163, 104, 11, 'ground');
const cloud = (x, y, s) => shape('M-22 14a13 13 0 0 1 3-25a18 18 0 0 1 35-3a14 14 0 0 1 5 28z', 'cloud', { transform: `translate(${x} ${y}) scale(${s})` });
const server = (x, y) => [
  rect(x, y, 58, 18, 5, 'prop'), shape(`M${x + 48} ${y}h5q5 0 5 5v8q0 5-5 5h-5z`, 'shade'),
  rect(x + 8, y + 6, 24, 6, 3, 'prop-hi'), dot(x + 40, y + 9, 2, 'leaf'),
];

// A squash racket: a teardrop head with strings, a long shaft and a grip.
const racket = (x, y, turn, size) => group({ transform: `translate(${x} ${y}) rotate(${turn}) scale(${size})` },
  rect(-1.7, 10, 3.4, 16, 0, 'prop'),
  shape('M0 13C-4 9-8.2 2-8.2-6A8.2 9.2 0 0 1 8.2-6C8.2 2 4 9 0 13z', 'prop'),
  shape('M0 9C-3 6-5.8 1-5.8-6A5.8 6.8 0 0 1 5.8-6C5.8 1 3 6 0 9z', 'paper'),
  line('M-3-11.5V4M0-12.5V8M3-11.5V4M-5-9H5M-5.6-6H5.6M-5.4-3H5.4M-4.9 0H4.9M-3.8 3H3.8', 'prop-hi', 0.7),
  rect(-2.5, 25, 5, 15, 2.5, 'lichen'));

const dish = (x, y, size) => group({ transform: `translate(${x} ${y}) scale(${size})` },
  oval(0, 0, 13, 2.2, 'shade'), shape('M-5 0L-2.5-30h5L5 0z', 'wall'),
  group({ transform: 'rotate(28 0 -32)' },
    rect(-1, -52, 2, 16, 0, 'paper'), dot(0, -53, 2.6, 'paper'),
    shape('M-20-34a20 20 0 0 0 40 0z', 'paper'), oval(0, -34, 20, 4.5, 'wall-in')));

// A small website window with a status light. The live one gets a halo that pulses.
const site = (x, y, live) => [
  rect(x, y, 54, 40, 5, 'paper'), shape(`M${x} ${y + 10}v-5q0-5 5-5h44q5 0 5 5v5z`, 'prop-hi'),
  rect(x + 7, y + 17, 24, 3, 1.5, 'prop-hi'), rect(x + 7, y + 24, 16, 3, 1.5, 'prop-hi'),
  ...(live ? [dot(x + 43, y + 26, 4, 'leaf', { anim: 'ping' })] : []), dot(x + 43, y + 26, 4, 'leaf'),
];

// The Home page's own pictures. `home` keeps them out of the admin's list, so no record can repeat one.
const HOME_SCENES = {
  'cloud-move': {
    label: 'Carrying a box over a bridge to the cloud',
    fixed: true,
    draw: () => [
      oval(44, 162, 52, 9, 'ground'), oval(40, 157, 32, 2.6, 'shade'),
      rect(84, 150, 4, 30, 0, 'wood'), rect(146, 141, 4, 39, 0, 'wood'),
      line('M60 161Q120 138 176 144', 'shade', 4), line('M60 158Q120 135 176 141', 'wood', 6), server(10, 138),
      dot(72, 124, 1.9, 'prop-hi', { anim: 'twinkle' }), dot(81, 115, 1.9, 'prop-hi', { anim: 'twinkle soon' }), dot(91, 108, 1.9, 'prop-hi', { anim: 'twinkle late' }),
      cloud(186, 134, 1.5),
      stand(114, {
        feet: 143,
        mid: [rect(-14, 18, 28, 20, 3, 'pop'), rect(-14, 18, 28, 5, 0, 'shade'), rect(-6, 27, 12, 6, 1.5, 'paper')],
        arms: [arm('M10.5 7Q22 18 15 28', 15, 30), arm('M-10.5 7Q-22 18-15 28', -15, 30)],
      }),
    ],
  },
  guard: {
    label: 'A locked cloud and a level under its cap',
    fixed: true,
    draw: () => [
      ground, cloud(172, 62, 1.7),
      at(170, 58, line('M-6 0v-6a6 6 0 0 1 12 0v6', 'prop', 3.2), rect(-10, 0, 20, 16, 4, 'prop'), dot(0, 7, 2.2, 'paper')),
      line('M170 88V106', 'prop-hi', 2),
      oval(170, 158, 22, 2.8, 'shade'), rect(156, 104, 28, 54, 7, 'paper'),
      // The level breathes but never reaches the cap line.
      group({ anim: 'level' }, rect(160, 128, 20, 26, 4, 'leaf')),
      rect(150, 116, 40, 3.2, 1.6, 'pop'),
      stand(70, { arms: [arm('M10.5 7Q26 20 12 30', 11, 31), arm('M-10.5 7Q-26 20-12 30', -11, 31)] }),
    ],
  },
  uptime: {
    label: 'A mug beside three live websites',
    fixed: true,
    draw: () => [
      ground, site(110, 24), site(172, 48, true), site(122, 92),
      stand(58, {
        tilt: 3,
        arms: [restL, arm('M10.5 7Q25 33 22 16', 22, 14.5)],
        over: [rect(17, 1, 11, 12.5, 3, 'pop'), line('M28 4.5q4.5 0 4.5 3t-4.5 3', 'pop', 2)],
      }),
    ],
  },
  wave: {
    label: 'Waving beside a mailbox',
    fixed: true,
    draw: () => [
      ground, oval(186, 158, 16, 2.6, 'shade'), rect(183, 106, 6, 52, 3, 'wood'),
      rect(207, 60, 3, 24, 1.5, 'pop'), rect(207, 60, 13, 8, 2, 'pop'),
      rect(158, 80, 54, 28, 10, 'prop'), shape('M200 80h2q10 0 10 10v8q0 10-10 10h-2z', 'shade'), rect(166, 90, 24, 4, 2, 'screen'),
      stand(84, {
        // The forearm turns about the elbow, so the upper arm stays still.
        arms: [restL, line('M10.5 7Q20 10 25 1', 'cloth', 7), at(25, 1, group({ anim: 'wave' }, line('M0 0L6-20', 'cloth', 7), dot(6.5, -23.5, 3.7, 'skin')))],
      }),
    ],
  },
};

// Each picture has one marigold detail and one slow motion. Labels are for the admin's list.
export const SCENES = {
  'school-lab': {
    label: 'School computer',
    draw: () => [
      ground, oval(142, 158, 82, 3, 'shade'),
      rect(70, 100, 154, 5, 2.5, 'wood'), rect(78, 105, 5, 53, 0, 'wood'), rect(211, 105, 5, 53, 0, 'wood'),
      rect(116, 44, 84, 52, 7, 'prop'), rect(121, 49, 74, 42, 3, 'screen'), rect(152, 96, 12, 4, 0, 'prop'),
      rect(128, 56, 20, 3, 1.5, 'leaf'), rect(128, 63, 38, 3, 1.5, 'prop-hi'), rect(135, 70, 28, 3, 1.5, 'prop-hi'),
      rect(135, 77, 16, 3, 1.5, 'prop-hi'), rect(128, 84, 12, 3, 1.5, 'leaf'),
      rect(154, 75.5, 3, 6, 0, 'pop', { anim: 'blink' }),
      rect(80, 96, 28, 4, 2, 'prop-hi'), rect(206, 89, 9, 11, 2.5, 'paper'),
      sit(50, arm('M10 8Q9 25 25 21', 28, 20.5)),
    ],
  },
  'racket-shop': {
    label: 'Racket shop',
    draw: () => [
      ground,
      rect(156, 30, 76, 3, 1.5, 'wood'), racket(176, 56, -16, 1.3), racket(214, 56, 16, 1.3),
      stand(64, { arms: [arm('M10.5 7Q18 24 17 39', 17, 41.5), arm('M-10.5 7Q-18 24-16 39', -16, 41.5)] }),
      oval(88, 158, 74, 3.5, 'shade'), rect(28, 114, 120, 44, 5, 'wood'), rect(28, 114, 120, 5, 0, 'shade'), rect(22, 106, 132, 8, 4, 'paper'),
      oval(126, 105.6, 4, 1.2, 'shade'), dot(126, 101.6, 3.4, 'pop', { anim: 'bounce' }),
    ],
  },
  cafe: {
    label: 'Cafe waiter',
    draw: () => [
      ground,
      at(196, 112, oval(0, 46, 16, 2.6, 'shade'), rect(-26, 0, 52, 5, 2.5, 'wood'), rect(-2, 5, 4, 38, 0, 'wood'), rect(-12, 42, 24, 4, 2, 'wood')),
      rect(192, 98, 8, 14, 3, 'paper'), rect(195.2, 88, 1.6, 10, 0, 'leaf'), dot(196, 86, 4.5, 'pop'),
      stand(92, {
        mid: [rect(-11, 36, 22, 30, 4, 'paper'), rect(-11, 36, 22, 4, 0, 'shade')],
        arms: [restL, arm('M10.5 7Q28 18 39 0', 39, -3)],
        over: [
          rect(20, -9.5, 38, 3.6, 1.8, 'prop'), rect(24, -20, 9, 10.5, 2.5, 'paper'), rect(41, -20, 9, 10.5, 2.5, 'paper'),
          line('M28.5-24q-2-3 0-5t0-5', 'prop-hi', 1.5, { anim: 'steam' }), line('M45.5-24q2-3 0-5t0-5', 'prop-hi', 1.5, { anim: 'steam late' }),
        ],
      }),
    ],
  },
  graduation: {
    label: 'Graduation',
    draw: () => [
      ground, oval(179, 158, 52, 3.2, 'shade'), rect(134, 62, 90, 96, 9, 'wall'),
      shape('M144 158v-46a14 14 0 0 1 28 0v46zM186 158v-46a14 14 0 0 1 28 0v46z', 'wall-in'),
      stand(78, {
        body: [
          shape('M-12.5 10Q-12.5 0-2.5 0H2.5Q12.5 0 12.5 10L19.5 72Q20.5 80 12.5 80H-12.5Q-20.5 80-19.5 72Z', 'cloth'),
          shape('M5 0Q12.5 1 12.5 10L19.5 72Q20.5 80 12.5 80H5Z', 'cloth-lo'), rect(-11, 11, 22, 6, 3, 'leaf'),
        ],
        arms: [arm('M-10.5 7Q-20 19-17 31', -17, 34), arm('M10.5 7Q26 6 29-14', 29.5, -17.5)],
        over: [
          group({ transform: 'rotate(-24 -18 36)' }, rect(-28, 33, 20, 6, 3, 'paper'), rect(-20, 33, 3, 6, 0, 'leaf')),
          rect(23.5, -30, 13, 8, 3, 'cloth-lo'), shape('M13.5-31l16.5-6 16.5 6-16.5 6z', 'cloth'),
          group({ anim: 'sway' }, rect(45.7, -31, 1.6, 9, 0, 'pop'), rect(44.5, -22, 4, 6, 2, 'pop')),
        ],
      }),
    ],
  },
  whiteboard: {
    label: 'Whiteboard sketch',
    draw: () => [
      ground, oval(163, 158, 64, 3, 'shade'),
      rect(112, 118, 4, 40, 0, 'wood'), rect(210, 118, 4, 40, 0, 'wood'),
      rect(100, 34, 126, 86, 7, 'prop-hi'), rect(104, 38, 118, 78, 4, 'paper'), rect(140, 118, 46, 4, 2, 'prop'),
      line('M140 77H158V53H176M158 77H176M158 77V101H176', 'prop', 1.8),
      rect(112, 69, 28, 16, 4, 'leaf'), rect(176, 46, 34, 14, 4, 'prop-hi'), rect(176, 70, 34, 14, 4, 'prop-hi'),
      rect(176, 94, 34, 14, 4, 'pop', { anim: 'popin' }),
      stand(56, { tilt: 4, arms: [restL, arm('M10.5 7Q24 20 37 13', 38.5, 12)], mid: [line('M40 11l6-3', 'cloth-lo', 2.6)] }),
    ],
  },
  'lab-bench': {
    label: 'Lab bench',
    draw: () => [
      ground, oval(163, 158, 72, 3.5, 'shade'),
      rect(100, 108, 126, 50, 5, 'wood'), rect(100, 108, 126, 5, 0, 'shade'), rect(94, 101, 138, 8, 4, 'paper'),
      [110, 123, 136, 149].map(x => rect(x, 67, 8, 28, 4, 'paper')),
      rect(110, 81, 8, 14, 4, 'leaf'), rect(123, 77, 8, 18, 4, 'pop'), rect(136, 84, 8, 11, 4, 'leaf'), rect(149, 79, 8, 16, 4, 'prop-hi'),
      rect(105, 90, 57, 11, 3, 'prop'),
      group({ anim: 'feed' }, rect(190, 61, 24, 22, 2, 'paper'), rect(194, 66, 16, 2.5, 0, 'prop-hi'), rect(194, 71, 10, 2.5, 0, 'prop-hi')),
      rect(177, 77, 50, 24, 7, 'prop'), shape('M217 77h3q7 0 7 7v10q0 7-7 7h-3z', 'shade'), dot(187, 92, 2, 'leaf'),
      stand(54, {
        mid: [rect(25, 3, 8, 20, 4, 'paper'), rect(25, 13, 8, 10, 4, 'leaf')],
        arms: [restL, arm('M10.5 8Q10 26 26 22', 29, 21.5)],
      }),
    ],
  },
  'cloud-lift': {
    label: 'Lifting a server to the cloud',
    draw: () => [
      cloud(178, 40, 1.5), oval(120, 169, 104, 10, 'ground'),
      [[126, 22], [136, 19], [146, 20]].map(([x, y]) => dot(x, y, 1.7, 'prop-hi')),
      oval(189, 164, 36, 3.2, 'shade'), server(160, 126), server(160, 146),
      stand(88, {
        feet: 164,
        // The box and both arms rise together, so the hands never leave it.
        arms: group({ anim: 'lift' },
          rect(-24, -57, 48, 20, 5, 'prop'), shape('M-19-57h38a5 5 0 0 1 5 5v1h-48v-1a5 5 0 0 1 5-5z', 'prop-hi'),
          rect(-18, -47.5, 17, 3, 1.5, 'screen'), rect(-18, -42.5, 17, 3, 1.5, 'screen'),
          dot(8.5, -43.5, 2, 'leaf'), dot(15.5, -43.5, 2, 'pop'),
          arm('M10.5 7Q28-6 19-33', 19, -36.5), arm('M-10.5 7Q-28-6-19-33', -19, -36.5)),
      }),
    ],
  },
  telescope: {
    label: 'Radio telescopes at night',
    draw: () => [
      rect(0, 0, 240, 180, 0, 'sky'), oval(120, 172, 156, 24, 'hill'),
      [[30, 30, 1.4], [98, 42, 1.2], [178, 36, 1.2], [24, 68, 1.1]].map(([x, y, r]) => dot(x, y, r, 'star')),
      dot(66, 18, 1.7, 'star', { anim: 'twinkle' }), dot(144, 20, 1.5, 'star', { anim: 'twinkle late' }), dot(212, 22, 1.7, 'star', { anim: 'twinkle later' }),
      dot(112, 28, 2.6, 'pop', { anim: 'twinkle soon' }),
      dish(214, 153, 0.7), dish(166, 158, 1.15),
      stand(58, {
        tilt: 5,
        mid: [shape('M23 0h22l-4 17H19z', 'paper'), rect(15, 16.5, 28, 3.5, 1.7, 'prop')],
        arms: [restL, arm('M10.5 8Q10 26 25 22', 28, 21.5)],
      }),
    ],
  },
  certificate: {
    label: 'Holding a certificate',
    draw: () => [
      ground, cloud(184, 104, 1.6),
      stand(84, {
        mid: [
          rect(24, -48, 50, 38, 4, 'paper'), rect(31, -40, 30, 3, 1.5, 'prop-hi'), rect(31, -33, 36, 3, 1.5, 'prop-hi'), rect(31, -26, 22, 3, 1.5, 'prop-hi'),
          shape('M59-18h8v10l-4-3-4 3z', 'leaf'), dot(63, -21, 5, 'leaf'),
        ],
        arms: [arm('M-10.5 7Q-24 20-12 30', -11.5, 31), arm('M10.5 7Q25 8 28-8', 28.5, -11)],
      }),
      at(172, 20, shape('M0-9Q1-1 9 0Q1 1 0 9Q-1 1-9 0Q-1-1 0-9z', 'pop', { anim: 'sparkle' })),
    ],
  },
  canoe: {
    label: 'Canoe on a river',
    fixed: true,
    draw: () => [
      shape('M-14 126Q62 50 142 126z', 'hill'), shape('M100 126Q178 78 256 126z', 'hill'),
      rect(0, 122, 240, 58, 0, 'water'),
      rect(20, 150, 24, 2.5, 1.25, 'paper', { anim: 'ripple' }), rect(186, 140, 20, 2.5, 1.25, 'paper', { anim: 'ripple late' }),
      rect(150, 168, 30, 2.5, 1.25, 'paper', { anim: 'ripple later' }),
      at(118, 92, torso, neck, head(3)),
      shape('M50 134Q118 146 186 134Q176 157 118 157Q60 157 50 134z', 'lichen'), shape('M60 146Q118 154 176 146Q164 157 118 157Q72 157 60 146z', 'shade'),
      // The paddle crosses in front of the boat, mid-stroke, with both hands on it.
      at(118, 92,
        line('M-9 8L25 58', 'wood', 3), dot(-9, 8, 2.6, 'wood'),
        oval(29.5, 64.6, 5, 9.5, 'pop', { transform: 'rotate(-34 29.5 64.6)' }),
        arm('M-10.5 7Q-22 16-7 14', -5.5, 13.2), arm('M10.5 7Q24 22 15 37', 13.2, 40)),
    ],
  },
  lost: {
    label: 'Lost with a map',
    fixed: true,
    draw: () => [
      ground, oval(26, 158, 22, 3, 'shade'), oval(26, 147, 20, 12, 'leaf'), shape('M26 135a20 12 0 0 1 0 24z', 'shade'),
      oval(181, 158, 14, 2.6, 'shade'), rect(178, 40, 6, 118, 3, 'wood'),
      shape('M184 48h30l9 9-9 9h-30zM178 74h-32l-9 9 9 9h32zM184 100h24l9 9-9 9h-24z', 'lichen'),
      stand(82, {
        tilt: 6,
        mid: group({ anim: 'flutter' },
          shape('M-26 20l13-3 13 3 13-3 13 3v25l-13-3-13 3-13-3-13 3z', 'paper'),
          shape('M-13 17l13 3v25l-13-3zM13 17l13 3v25l-13-3z', 'shade'), dot(6, 30, 2.6, 'pop')),
        arms: [arm('M10.5 7Q27 20 25 33', 25.5, 35.5), arm('M-10.5 7Q-27 20-25 33', -25.5, 35.5)],
      }),
    ],
  },
  ...HOME_SCENES,
};

// The keys a record may point at, with the plain names shown in the admin.
// Scenes a page already uses are kept out of the record picker, so no picture shows twice.
export const SCENE_OPTIONS = Object.entries(SCENES).filter(([, scene]) => !scene.fixed).map(([value, scene]) => ({ value, label: scene.label }));
