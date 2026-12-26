/** Sound effects, synthesised so there is nothing to download. The flash cue matters: hearing it is faster than seeing it. */
let ctx = null;
let out = null;
let noiseBuffer = null;
const KEY = 'ascension.sound';
const read = () => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
};
let on = read();

/** Browsers only allow sound after a press, so this runs on the first one. */
export function unlockSound() {
  if (ctx) return void (ctx.state === 'suspended' && ctx.resume());
  if (!window.AudioContext) return;
  ctx = new AudioContext({ latencyHint: 'interactive' });
  out = ctx.createDynamicsCompressor();
  const master = ctx.createGain();
  master.gain.value = 0.5;
  out.connect(master).connect(ctx.destination);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
}
export const soundOn = () => on;
export function setSound(value) {
  on = value;
  try {
    localStorage.setItem(KEY, value ? 'on' : 'off');
  } catch {
    // Storage is blocked: the choice lasts until the page closes.
  }
}

function envelope(vol, dur, delay) {
  const t = ctx.currentTime + delay;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);
  return [g, t];
}
function tone(f, { to = f, dur = 0.15, vol = 0.3, type = 'sine', delay = 0 } = {}) {
  if (!ctx || !on) return;
  const [g, t] = envelope(vol, dur, delay);
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  o.connect(g);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(f, { to = f, dur = 0.15, vol = 0.3, q = 1, type = 'bandpass', delay = 0 } = {}) {
  if (!ctx || !on) return;
  const [g, t] = envelope(vol, dur, delay);
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer;
  const b = ctx.createBiquadFilter();
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  s.connect(b).connect(g);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}

let lastHit = 0;
export const sfx = {
  /** Gold rings high, red knocks low, so the answer can be chosen by ear. */
  flash(gold) {
    if (gold) {
      tone(1760, { dur: 0.16, vol: 0.32, type: 'triangle' });
      tone(2640, { dur: 0.1, vol: 0.14 });
    } else {
      tone(520, { to: 390, dur: 0.14, vol: 0.34, type: 'square' });
      noise(2600, { dur: 0.05, vol: 0.16 });
    }
  },
  swing: () => noise(900, { to: 2600, dur: 0.11, vol: 0.1, q: 0.8 }),
  cast: () => tone(420, { to: 880, dur: 0.18, vol: 0.09, type: 'triangle' }),
  hit(heavy) {
    const t = performance.now();
    if (t - lastHit < 45) return;
    lastHit = t;
    noise(heavy ? 500 : 1100, { to: 180, dur: heavy ? 0.16 : 0.08, vol: heavy ? 0.4 : 0.22, q: 0.7 });
    if (heavy) tone(150, { to: 60, dur: 0.16, vol: 0.35 });
  },
  hurt() {
    tone(170, { to: 55, dur: 0.28, vol: 0.5, type: 'sawtooth' });
    noise(420, { to: 120, dur: 0.22, vol: 0.4, q: 0.6 });
  },
  dodge: () => noise(500, { to: 1900, dur: 0.17, vol: 0.18, q: 0.6 }),
  perfect() {
    tone(988, { dur: 0.13, vol: 0.2, type: 'triangle' });
    tone(1480, { dur: 0.24, vol: 0.2, type: 'triangle', delay: 0.06 });
  },
  parry(perfect) {
    noise(5200, { to: 2400, dur: 0.12, vol: 0.42, q: 2.5 });
    tone(1240, { to: 1180, dur: 0.34, vol: 0.24, type: 'square' });
    tone(1873, { dur: 0.42, vol: 0.18, type: 'triangle' });
    if (perfect) tone(2794, { dur: 0.5, vol: 0.14, type: 'triangle', delay: 0.03 });
  },
  early: () => tone(230, { to: 170, dur: 0.12, vol: 0.18, type: 'square' }),
  slam() {
    tone(95, { to: 32, dur: 0.36, vol: 0.55 });
    noise(260, { to: 70, dur: 0.3, vol: 0.34, q: 0.5, type: 'lowpass' });
  },
  broken() {
    noise(3200, { to: 300, dur: 0.5, vol: 0.46, q: 0.7 });
    tone(330, { to: 82, dur: 0.6, vol: 0.34, type: 'sawtooth' });
    tone(1320, { to: 660, dur: 0.5, vol: 0.16, type: 'triangle', delay: 0.05 });
  },
  boss() {
    tone(62, { to: 48, dur: 1.5, vol: 0.55, type: 'sawtooth' });
    tone(93, { to: 72, dur: 1.4, vol: 0.32, type: 'square', delay: 0.05 });
  },
  heal: () => tone(660, { to: 990, dur: 0.22, vol: 0.12 }),
  down: () => tone(300, { to: 60, dur: 0.9, vol: 0.4, type: 'sawtooth' }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: 0.5, vol: 0.2, type: 'triangle', delay: i * 0.11 })),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, { dur: 0.6, vol: 0.2, type: 'triangle', delay: i * 0.18 })),
};
