import { makeDrums } from './percussion.js';

// Harmonics, attack and release in seconds. Picked notes lose their upper
// harmonics after the initial attack. Sustained leads ease into vibrato.
const instruments = {
  bass:    { harmonics: [1, .55, .28, .16, .08, .09], attack: .006, release: .06, decay: .42 },
  guitar:  { harmonics: [1, .64, .25, .04, .19, .16, .07, .03, .09, .06], attack: .004, release: .22, decay: .31 },
  piano:   { harmonics: [1, .27, .16, .24, .12, .06, .04, .08], attack: .008, release: .29, decay: .53 },
  bell:    { harmonics: [1, .07, .05, .35, .01, .02, .18], attack: .003, release: .48, decay: .25 },
  flute:   { harmonics: [1, .23, .14, .055, .024], attack: .04, release: .12, vibrato: 13 },
  strings: { harmonics: [1, .47, .41, .24, .16, .14, .1, .09, .04], attack: .22, release: .41 },
  fiddle:  { harmonics: [1, .65, .49, .12, .13, .18, .08, .06], attack: .026, release: .09, vibrato: 17 },
  drive:   { harmonics: [1, .25, .61, .19, .35, .06, .23, .07, .08, .04, .04], attack: .008, release: .08, vibrato: 10 },
};

// A small stereo hall. Shape the tail with a low-pass so distant reflections
// sound softer than the player and the attacks right in front of them.
function hall(ctx) {
  const rate = ctx.sampleRate;
  const impulse = ctx.createBuffer(2, Math.ceil(rate * 1.18), rate);
  const scale = Math.sqrt(36 / rate);
  let seed = 326;
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let low = 0;
    for (let i = Math.round(.027 * rate); i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      low += .45 * (seed / 0x80000000 - 1 - low);
      data[i] = low * scale * Math.exp(-5.3 * i / rate);
    }
    data[Math.round((channel ? .107 : .066) * rate)] += .34;
  }
  return impulse;
}

export function makeInstruments(ctx) {
  const impulse = hall(ctx);
  const drums = makeDrums(ctx);
  const waves = {};
  for (const [name, { harmonics }] of Object.entries(instruments)) {
    const imaginary = new Float32Array([0, ...harmonics]);
    waves[name] = ctx.createPeriodicWave(new Float32Array(imaginary.length), imaginary);
  }

  return (bus) => {
    const room = ctx.createGain();
    const reverb = ctx.createConvolver();
    const send = ctx.createGain();
    room.connect(bus);
    reverb.normalize = false;
    reverb.buffer = impulse;
    send.gain.value = .31;
    room.connect(reverb).connect(send).connect(bus);

    function drum(name, at, volume, speed = 1) {
      const src = ctx.createBufferSource();
      const amp = ctx.createGain();
      src.buffer = drums[name];
      src.playbackRate.value = speed;
      amp.gain.value = volume;
      src.connect(amp).connect(bus);
      src.start(at);
    }

    function note(name, at, pitch, duration, volume, pan = 0, cents = 0) {
      const { attack, release, decay, vibrato } = instruments[name];
      const src = ctx.createOscillator();
      const amp = ctx.createGain();
      if (name === 'bass' || name === 'strings') volume *= .78;
      const hz = 440 * 2 ** ((pitch - 69) / 12);
      const end = at + duration;
      const peak = at + Math.min(attack, duration * .6);
      src.setPeriodicWave(waves[name]);
      src.frequency.setValueAtTime(hz, at);
      src.detune.setValueAtTime(cents + (vibrato ? -21 : 4), at);
      src.detune.linearRampToValueAtTime(cents, at + .05);
      if (vibrato) {
        for (let t = .21, direction = 1; t < duration; t += .095, direction *= -1) {
          src.detune.linearRampToValueAtTime(cents + direction * vibrato, at + t);
        }
      }
      // Pairs of slightly detuned strings broaden the held chords. A
      // second, much shorter partial gives the keyboard its hammer sound.
      if (name === 'strings' || name === 'piano' || name === 'bell') {
        const string = name === 'strings';
        const twin = ctx.createOscillator();
        const layer = ctx.createGain();
        if (string) twin.setPeriodicWave(waves.strings);
        twin.frequency.setValueAtTime(hz * (string ? 1 : name === 'bell' ? 2.71 : 2.008), at);
        twin.detune.setValueAtTime(-cents, at);
        layer.gain.setValueAtTime(string ? .52 : .32, at);
        if (!string) layer.gain.exponentialRampToValueAtTime(.0001, at + .29);
        twin.connect(layer).connect(amp);
        twin.start(at);
        twin.stop(string ? end + release : at + .3);
      }
      amp.gain.setValueAtTime(0, at);
      amp.gain.linearRampToValueAtTime(volume, peak);
      if (decay) {
        const filter = ctx.createBiquadFilter();
        filter.frequency.setValueAtTime(hz * 10, at);
        filter.frequency.exponentialRampToValueAtTime(hz * 1.55, at + decay);
        src.connect(filter).connect(amp);
        amp.gain.exponentialRampToValueAtTime(volume * Math.exp(-(end - peak) / decay), end);
      } else {
        src.connect(amp);
        if (vibrato && duration > .32) {
          amp.gain.linearRampToValueAtTime(volume * .74, at + .18);
          amp.gain.linearRampToValueAtTime(volume * .94, at + duration * .75);
        }
        amp.gain.linearRampToValueAtTime(volume * .7, end);
      }
      // Let the first part of the release ring out before the final fade.
      if (!decay) amp.gain.linearRampToValueAtTime(volume * .2, end + release * .45);
      amp.gain.exponentialRampToValueAtTime(.00001, end + release);
      if (pan) {
        const place = ctx.createStereoPanner();
        place.pan.value = pan;
        amp.connect(place).connect(room);
      } else amp.connect(bus);
      src.start(at);
      src.stop(end + release + .01);
    }
    return { note, drum };
  };
}
