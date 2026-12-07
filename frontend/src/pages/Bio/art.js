// Pictures for the plain page, drawn once with the story's own kit. They follow the theme the same way the story does.
import { C, P, S, O, E, G, band, cloud, poplar, tree, grass, SKYC } from '../../components/Worlds/art/kit';
import { wave, tones, sun, moon, nightStars } from '../../components/Worlds/art/scene';
import { themed, moonlit, keep, pick } from '../../components/Worlds/art/theme';
import { ship, planTower } from '../../components/Worlds/art/cityProps';
import { stack } from '../../components/Worlds/art/townProps';
import { dish, fish, branchCoral, fanCoral, brainCoral, kelp } from '../../components/Worlds/art/natureProps';
import { VIEW_BOX, SHAPES } from '../../components/Logo';

export const MAST_BOX = '0 0 1200 400';
export const SPOT_BOX = '0 0 160 110';

const NIGHT = { night: moonlit() };
// Spot art sits on the page itself, so at night it only cools a little and stays easy to see.
const SOFT = { night: moonlit([0.62, 0.7, 0.86], '#06202c', 0.04) };

const far = wave(268, 16, 170, 1), mid = wave(300, 10, 120, 3), front = wave(352, 6, 90, 2);
const balloon = (x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${VIEW_BOX}" overflow="visible">${keep(SHAPES.map((s) => P(s.d, s.fill)).join(''))}</svg>`;

// The wide scene behind the photo: sky, far hills and a few trees. Kept calm so the name stays easy to read.
export const mastBack = themed(() => sun(1132, 84, 30) + moon(1132, 84, 24) + nightStars(7, 90, 1460, 250, { op: 0.3 })
  + cloud(690, 150, 190, tones(SKYC.day), 3, { soft: 1 }) + cloud(1120, 236, 130, tones(SKYC.warm), 6) + cloud(330, 96, 130, tones(SKYC.day), 9)
  + P(band(far, 420), '#f7a871') + P(band(mid, 420), '#e8785f')
  + [70, 150, 610, 700, 1120, 1170].map((x, i) => poplar(x, mid(x) + 4, 44 + (i % 3) * 16, ['#d9546f', '#c2456a'])).join('')
  + P(band(wave(326, 7, 150, 5), 420), '#2f7a78')
  + tree(520, 332, 30, ['#ffb68d', '#f68a48', '#b63a67']) + poplar(930, 334, 92, ['#3f8a80', '#2f7a78']) + poplar(984, 336, 66, ['#2f7a78', '#1f6060']), NIGHT);

// The strip in front of the photo, so the frame stands in the grass instead of floating on the picture.
export const mastFront = themed(() => P(band(front, 420), '#1f6060') + grass(front, -260, 1700, '#124747', 4, 16, 14)
  + P(band(wave(382, 5, 70, 4), 420), '#124747') + [40, 96, 300, 352, 1090].map((x, i) => O(x, 388 - (i % 2) * 6, 26 + (i % 3) * 8, i % 2 ? '#124747' : '#0b3a3a')).join(''), NIGHT);

const base = (col) => E(80, 100, 66, 7, pick(col, '#0f2c3b'), ' opacity="0.5"');
const spot = (art) => themed(art, SOFT);

// One small picture per part of the page, each lifted from the world that tells that part of the story.
export const SPOTS = {
  experience: spot(() => base('#bfe6e0') + G(18, 118, 0.23, ship()) + S('M20,100q8,-4 16,0t16,0t16,0t16,0t16,0t16,0t16,0t16,0', pick('#2f7a78', '#8ad4cc'), 2, ' opacity="0.7"')),
  education: spot(() => base('#f6c9b8') + G(26, 100, 0.32, stack([2, 3, 1, 2], 4)) + G(132, 100, 0.34, dish({ tilt: -32 }))),
  certifications: spot(() => base('#cfe3ea') + G(52, 100, 0.34, planTower(76, 200, 'dome', pick('#2f7a78', '#bfe6e0'))) + G(104, 100, 0.34, planTower(58, 150, 'spire', pick('#2f7a78', '#bfe6e0')))),
  outside: spot(() => base('#bfe6e0') + G(40, 100, 0.5, kelp(120, '#2f7a78', 2)) + G(70, 100, 0.8, branchCoral(60, C.r400, 2)) + G(112, 100, 0.8, fanCoral(34, C.gold300, 3))
    + G(96, 100, 0.5, brainCoral(50, C.e400)) + G(112, 36, 0.6, fish(46, C.e400, { stripe: '#fbefe2' })) + G(44, 28, 0.4, fish(34, C.gold300))),
  contact: spot(() => cloud(8, 96, 80, tones(SKYC.day), 4) + cloud(92, 104, 64, tones(SKYC.warm), 8) + balloon(48, 4, 78)),
};
