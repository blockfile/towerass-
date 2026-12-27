// Synthesize the short transients once. Every strike reuses a buffer and
// gets its own playback rate so even fast attacks only need one source.
const rate = 32000;
const wave = (cycles) => Math.sin(2 * Math.PI * cycles);
const decay = (t, seconds) => Math.exp(-t / seconds);

function render(ctx, seconds, sample) {
  const buffer = ctx.createBuffer(1, Math.ceil(rate * seconds), rate);
  const data = buffer.getChannelData(0);
  let seed = 1283, low = 0, mid = 0;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 0x80000000 - 1;
    low += .1 * (noise - low);
    mid += .53 * (noise - mid);
    const fade = Math.min(1, i / 8, (data.length - 1 - i) / 240);
    data[i] = fade * sample(i / rate, low, mid - low, noise - mid);
  }
  return buffer;
}

export function makeDrums(ctx) {
  return {
    kick: render(ctx, .34, (t, low, mid) => {
      const phase = 51 * t + 1.85 * (1 - decay(t, .014));
      return (.76 * wave(phase) + .15 * wave(2 * phase)) * decay(t, .078) + mid * .4 * decay(t, .009);
    }),
    snare: render(ctx, .22, (t, low, mid, high) => {
      const skin = .38 * wave(178 * t + .28 * (1 - decay(t, .005))) + .17 * wave(322 * t);
      return skin * decay(t, .031) + (mid * .48 + high * .27) * decay(t, .055);
    }),
    hat: render(ctx, .17, (t, low, mid, high) =>
      (high + .14 * wave(6141 * t) * wave(3570 * t)) * decay(t, .028)),
    brush: render(ctx, .32, (t, low, mid, high) =>
      (mid * .64 + high * .28) * Math.min(1, t * 40) * decay(t, .086)),
  };
}

function strike(ctx, heavy, crit) {
  const body = crit ? 105 : heavy ? 82 : 141;
  const fall = heavy || crit ? .038 : .023;
  return render(ctx, crit ? .26 : heavy ? .18 : .12, (t, low, mid, high) => {
    // Fast downward pitch bend, a woody edge and the rasp of the cut.
    const p = body * t + 1.66 * (1 - decay(t, .006));
    const thump = (.53 * wave(p) + .23 * wave(2.13 * p) + low) * decay(t, fall);
    const edge = (.85 * mid + .26 * high + .3 * wave(857 * t)) * decay(t, .012);
    const cut = mid * .38 * Math.min(1, t * 90) * decay(t, .034);
    let impact = thump + edge + cut;
    if (crit) {
      // A second snap followed by the short, inharmonic ring of steel.
      const u = Math.max(0, t - .024);
      const snap = (1.25 * high + .85 * mid + .48 * wave(340 * u)) * decay(u, .014);
      const ring = .19 * wave(1487 * u) + .14 * wave(2363 * u) + .1 * wave(3691 * u) + .07 * wave(4115 * u);
      impact += Math.min(1, u * 1600) * (snap + ring * decay(u, .06));
    }
    return Math.tanh(1.45 * impact);
  });
}

export function makeImpacts(ctx) {
  return {
    hit: strike(ctx, false, false),
    heavy: strike(ctx, true, false),
    crit: strike(ctx, false, true),
  };
}
