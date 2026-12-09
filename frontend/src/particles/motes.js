// The motes that float around a tree: pollen by day, fireflies by night.
// A mote is one bright dot with a few faint ones close around it, so its glow is still made of small points.
export const MOTE_PARTS = 6;

export const makeMotes = (count) => Array.from({ length: count }, (_, i) => ({
  x: 0, y: 0, vx: 0, vy: 0, ux: Math.random() * 2 - 1, uy: Math.random(), seed: Math.random() * 100, firefly: i % 2 === 0,
  halo: Array.from({ length: MOTE_PARTS - 1 }, (_, k) => ({ a: (k / (MOTE_PARTS - 1)) * Math.PI * 2 + Math.random(), d: 0.45 + Math.random() * 0.55 })),
}));

// Writes each mote's dots into pos and look, from dot number `first` on. The halo dots turn slowly around the bright one.
// tune: { blink, reach, haze } for pollen, and the dot sizes { bright, faint }. dark runs 0 by day to 1 by night.
export const placeMotes = (motes, pos, look, first, { now, dark, calm, scale, tune }) => {
  let k = first;
  for (const mote of motes) {
    const show = mote.firefly ? dark : 1 - dark;
    const blink = mote.firefly ? (calm ? 0.8 : Math.max(0, Math.sin(now * 1.1 + mote.seed)) ** 2) : tune.blink;
    const reach = (mote.firefly ? 4.6 : tune.reach) * scale;
    pos[k * 2] = mote.x; pos[k * 2 + 1] = mote.y;
    look[k * 4] = mote.firefly ? tune.bright : 1.1;
    look[k * 4 + 2] = blink * show * 0.95;
    k++;
    for (const part of mote.halo) {
      const a = part.a + (calm ? 0 : now * 0.5);
      pos[k * 2] = mote.x + Math.cos(a) * part.d * reach; pos[k * 2 + 1] = mote.y + Math.sin(a) * part.d * reach;
      look[k * 4] = tune.faint;
      look[k * 4 + 2] = blink * show * (mote.firefly ? 0.42 : tune.haze) * (1.25 - part.d);
      k++;
    }
  }
};
