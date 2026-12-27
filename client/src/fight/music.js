// Eight eighth-notes per bar. Each voicing is bass, third, fifth, colour.
// The tune is written as [pulse, MIDI note, length in pulses].
const Dm = [38, 53, 57, 64], G = [43, 55, 59, 62], C = [36, 52, 55, 62], F = [41, 53, 57, 60];
const Bb = [34, 50, 53, 57], Am = [33, 52, 57, 60], Em = [40, 55, 59, 62], A = [33, 52, 58, 61];
const lantern = [
  [[1, 69, 2], [3, 72, 1], [4, 76, 3]], [[0, 74, 2], [3, 71, 2], [6, 67, 1]],
  [[0, 69, 3], [4, 65, 2], [7, 64, 1]], [[0, 62, 4]],
  [[1, 64, 1], [2, 67, 2], [5, 74, 2]], [[0, 72, 3], [4, 71, 1], [5, 69, 2]],
  [[0, 65, 2], [3, 62, 1], [4, 69, 3]], [[2, 67, 2], [5, 64, 2]],
];
const ascent = [
  [[0, 62, 4], [6, 69, 1]], [[1, 65, 4]], [[2, 64, 2], [5, 67, 2]], [[0, 60, 5]],
  [[1, 62, 2], [4, 69, 3]], [[1, 70, 3], [6, 74, 1]], [[0, 72, 4]], [[2, 69, 2], [5, 61, 2]],
];
const chase = [
  [[0, 69, 2], [3, 74, 1], [4, 72, 2], [7, 69, 1]], [[0, 65, 3], [4, 62, 2]],
  [[0, 64, 2], [3, 67, 2], [6, 72, 1]], [[0, 69, 3], [4, 67, 1], [6, 64, 2]],
  [[0, 65, 2], [3, 69, 1], [4, 74, 3]], [[0, 76, 2], [3, 72, 1], [6, 67, 2]],
  [[0, 65, 1], [2, 69, 1], [3, 70, 3]], [[0, 69, 3], [4, 64, 2], [7, 61, 1]],
];
const themes = {
  town: { bpm: 84, chords: [Dm, G, F, Dm, C, Am, F, G], tune: lantern, harp: [1, 2, 3, 2, 1, 3, 2, 0] },
  shop: { bpm: 76, chords: [F, G, F, Dm, Em, Am, Dm, C], tune: lantern, harp: [1, 0, 2, 3, 0, 1, 2, 0] },
  tower: { bpm: 72, chords: [Dm, Bb, C, Am, Dm, Bb, F, A], tune: ascent, harp: [1, 0, 0, 3, 0, 2, 0, 0] },
  battle: { bpm: 116, chords: [Dm, Bb, C, Am, Dm, C, Bb, A], tune: chase, harp: [1, 2, 0, 3, 2, 0, 1, 2], drums: [1, 0, 0, .5, .8, 0, .45, 0] },
  boss: { bpm: 136, chords: [Dm, Bb, C, Am, Bb, C, Bb, A], tune: chase, harp: [1, 2, 1, 3, 1, 2, 3, 2], drums: [1, .35, 0, .65, .9, 0, .6, .3] },
};

export function scoreFor(path, stage) {
  if (path.startsWith('/fight/')) {
    if (stage === 'boss') return 'boss';
    if (stage === 'won' || stage === 'lost') return null;
    return stage === 'wave' ? 'battle' : 'tower';
  }
  if (path === '/tower') return 'tower';
  if (path.startsWith('/shop/') || path === '/vault') return 'shop';
  return 'town';
}

const frequency = (pitch) => 440 * 2 ** ((pitch - 69) / 12);

/** One clock and a short lookahead, independent of the render loop. Old rooms fade out. */
export function createScore(ctx, destination) {
  const wave = (partials) => ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
  const strings = wave([0, 1, .32, .24, .12, .07, .08, .04]);
  const harp = wave([0, 1, .44, .17, .21, .025, .04]);
  const flute = wave([0, 1, .11, .17, .02]);
  let scene, timer, bus, next, tick;

  function voice(at, pitch, length, level, timbre, attack, pan, drift = 0) {
    const src = ctx.createOscillator();
    const env = ctx.createGain();
    const place = ctx.createStereoPanner();
    place.pan.value = pan;
    if (timbre) src.setPeriodicWave(timbre);
    const hz = frequency(pitch);
    src.frequency.setValueAtTime(hz, at);
    if (!timbre) src.frequency.exponentialRampToValueAtTime(hz * .35, at + .15);
    if (drift) {
      src.detune.setValueAtTime(-drift, at);
      src.detune.linearRampToValueAtTime(drift, at + length);
    }
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + attack);
    if (timbre === strings || timbre === flute) env.gain.linearRampToValueAtTime(level * .8, at + length * .68);
    env.gain.exponentialRampToValueAtTime(.00001, at + length);
    src.connect(env).connect(place).connect(bus);
    src.start(at);
    src.stop(at + length + .01);
  }

  function schedule() {
    const { chords, tune, bpm, harp: pattern, drums } = themes[scene];
    const step = 30 / bpm;
    const now = ctx.currentTime;
    // Avoid a backlog of notes after a suspended tab or a long frame.
    if (next < now) next = now + .02;
    while (next < now + .42) {
      const i = tick % 8;
      const bar = Math.floor(tick / 8) % 8;
      const turn = Math.floor(tick / 64) % 4;
      const chord = chords[bar];
      if (!i) {
        voice(next, chord[0], step * 9, .17, strings, .13, 0);
        for (const n of [1, 2]) voice(next, chord[n], step * 10, .069, strings, .36, n === 1 ? -.43 : .43, n === 1 ? 6 : -5);
      }
      if (pattern[i]) {
        const note = chord[pattern[i]] + (scene === 'shop' || turn === 2 ? 12 : 0);
        voice(next, note, step * 4, .096, harp, .012, -.32);
        if (!drums) voice(next + step * 1.5, note, step * 4, .027, harp, .03, .48);
      }
      if (turn !== 1 || bar % 2) for (const [beat, note, duration] of tune[bar]) {
        if (beat !== i) continue;
        const plucked = scene === 'shop' || turn === 2;
        voice(next, note, step * (duration + 1.15), .122, plucked ? harp : flute, plucked ? .015 : .085, .18, 5);
        if (scene === 'boss') voice(next, note - 12, step * (duration + .8), .09, strings, .05, -.16);
      }
      if (drums?.[i]) {
        voice(next, i === 4 ? 48 : 43, .34, drums[i] * .33, null, .006, 0);
        voice(next, chord[0] + 12, step * 1.8, .09, strings, .02, .12);
      }
      next += step;
      tick++;
    }
  }

  return (name) => {
    if (scene === name) return;
    const now = ctx.currentTime;
    if (bus) {
      clearInterval(timer);
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0, now, .15);
      const old = bus;
      setTimeout(() => old.disconnect(), 1200);
      bus = null;
    }
    scene = name;
    if (!scene) return;
    bus = ctx.createGain();
    bus.gain.setValueAtTime(0, now);
    bus.gain.linearRampToValueAtTime(1, now + .75);
    bus.connect(destination);
    tick = 0;
    next = now + .04;
    schedule();
    timer = setInterval(schedule, 115);
  };
}
