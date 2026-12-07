// Small building blocks for sound made in the browser. Nothing ever starts or stops at full level.

export function makeNoise(ctx) {
  const length = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const d = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) d[i] = Math.random() * 2 - 1;
  return buffer;
}

const filterOf = (ctx, f) => { const node = ctx.createBiquadFilter(); node.type = f.type; node.frequency.value = f.from; node.Q.value = f.q ?? 0.7; return node; };

const envelope = (ctx, when, { gain, attack = 0.004, hold = 0, decay = 0.1 }) => {
  const node = ctx.createGain();
  node.gain.setValueAtTime(0, when);
  node.gain.linearRampToValueAtTime(gain, when + attack);
  node.gain.setValueAtTime(gain, when + attack + hold);
  node.gain.exponentialRampToValueAtTime(0.0001, when + attack + hold + decay);
  return node;
};

const lengthOf = (o) => (o.attack ?? 0.004) + (o.hold ?? 0) + (o.decay ?? 0.1);

// A shaped burst of noise: the click in a tick, the air in a whoosh.
export function burst(ctx, out, noise, o) {
  const when = ctx.currentTime + (o.delay ?? 0);
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const filter = filterOf(ctx, o.filter);
  if (o.filter.to) filter.frequency.exponentialRampToValueAtTime(o.filter.to, when + lengthOf(o));
  const env = envelope(ctx, when, o);
  source.connect(filter); filter.connect(env); env.connect(out);
  source.start(when, Math.random() * 0.5);
  source.stop(when + lengthOf(o) + 0.05);
}

// A shaped tone that can glide: taps, thocks and chimes.
export function tone(ctx, out, o) {
  const when = ctx.currentTime + (o.delay ?? 0);
  const osc = ctx.createOscillator();
  osc.type = o.wave ?? 'sine';
  osc.frequency.setValueAtTime(o.from, when);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, when + lengthOf(o));
  let node = osc;
  if (o.filter) { const filter = filterOf(ctx, o.filter); node.connect(filter); node = filter; }
  const env = envelope(ctx, when, o);
  node.connect(env); env.connect(out);
  osc.start(when);
  osc.stop(when + lengthOf(o) + 0.05);
}
