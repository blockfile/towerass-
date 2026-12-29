/** One AudioContext for the whole game. The two buses share a limiter but have independent volume. */
import { createScore } from './music.js';
import { makeImpacts } from './percussion.js';
import { clips, voiceOf } from './combatClips.js';

let ctx, out, master, music, duck, effects, noiseBuffer, impacts, score, scene;
let creatures, bank, pending, inCombat = false;
const playing = new Set();
const KEY = 'ascension.sound';
function read(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Keep the session choice even when storage is unavailable.
  }
}
let on = read(KEY, 'on') !== 'off';
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const levels = { music: 43, effects: 78 };
for (const id of Object.keys(levels)) {
  const n = Number(read(KEY + '.' + id, levels[id]));
  if (Number.isFinite(n)) levels[id] = clamp(n);
}

function mix() {
  if (!ctx) return;
  const active = on && !document.hidden;
  const now = ctx.currentTime;
  master.gain.setTargetAtTime(active ? 1 : 0, now, .012);
  effects.gain.setTargetAtTime(levels.effects / 100, now, .02);
  if (active && levels.effects && inCombat) prepareCombatSound();
  music.gain.setTargetAtTime(levels.music / 100, now, .04);
  score(active && levels.music ? scene : null);
}

function duckMusic() {
  if (!ctx || !levels.effects || !on) return;
  const now = ctx.currentTime;
  duck.gain.cancelScheduledValues(now);
  duck.gain.setTargetAtTime(.24, now, .012);
  duck.gain.setTargetAtTime(1, now + .23, .14);
}

export function setScene(name) {
  scene = name;
  mix();
}

/** Install before the first gesture so town, merchants and combat share the same audio clock. */
export function listenForSound() {
  const wake = () => {
    if (on && ctx?.state !== 'running') unlockSound();
  };
  const gestures = ['pointerdown', 'keydown', 'touchend'];
  // Menu activation only. Combat inputs, opening doors and sliders already have their own feedback.
  const tap = event => {
    if (!on || !levels.effects || !event.isTrusted) return;
    const action = event.target?.closest?.('.slab-action, [role=tab], [role=switch], .field-action, .panel-close, .town-close, .field-settings, .fd-way, .floor-dial button, .journey-begin');
    if (!action || action.matches(':disabled,[aria-disabled=true],[aria-busy=true]')) return;
    heard(true, () => {
      noise(1950, { to: 520, dur: .046, vol: .09, q: .78 });
      tone(action.matches('.btn-danger') ? 510 : 1140, { to: 760, dur: .067, vol: .036 });
      if (action.matches('.btn-primary,.btn-party,.journey-begin')) tone(2380, { dur: .115, vol: .018 });
    }, 'control', 65);
  };
  for (const event of gestures) window.addEventListener(event, wake, true);
  window.addEventListener('click', tap, true);
  document.addEventListener('visibilitychange', mix);
  if (navigator.userActivation?.hasBeenActive) wake();
  return () => {
    for (const event of gestures) window.removeEventListener(event, wake, true);
    window.removeEventListener('click', tap, true);
    document.removeEventListener('visibilitychange', mix);
    setScene(null);
  };
}

export function unlockSound() {
  if (ctx) {
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
    return;
  }
  if (!window.AudioContext) return;
  ctx = new AudioContext({ latencyHint: 'interactive' });
  master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  master.connect(limiter).connect(ctx.destination);
  effects = ctx.createGain();
  creatures = ctx.createGain();
  creatures.connect(effects);
  music = ctx.createGain();
  duck = ctx.createGain();
  duck.connect(music).connect(master);
  out = effects;
  effects.connect(master);
  master.gain.value = 0;
  score = createScore(ctx, duck);
  impacts = makeImpacts(ctx);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  mix();
}
export const soundOn = () => on;
export function setSound(value) {
  on = value;
  save(KEY, value ? 'on' : 'off');
  mix();
}
export const soundLevels = () => ({ ...levels });
export function setVolume(id, value) {
  if (!Object.hasOwn(levels, id) || !Number.isFinite(value)) return;
  levels[id] = clamp(value);
  save(KEY + '.' + id, levels[id]);
  mix();
}

if (import.meta.hot) import.meta.hot.dispose(() => {
  score?.(null);
  ctx?.close();
});

/** Turned down while the sounds of allies are made. */
let level = 1;
function envelope(vol, dur, delay) {
  const t = ctx.currentTime + delay;
  const g = ctx.createGain();
  vol *= level;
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

let lastHit = 0, lastCritical = -Infinity;
/** A plucked string: a bright start that settles into the note. */
function pluck(f, { vol = 0.09, dur = 0.5, delay = 0 } = {}) {
  tone(f, { dur, vol, type: 'triangle', delay });
  tone(f * 2, { dur: dur * 0.45, vol: vol * 0.45, type: 'sawtooth', delay });
}
const chord = (notes, gap = 0.035, o = {}) => notes.forEach((f, i) => pluck(f, { delay: i * gap, ...o }));
const SONG = {
  hymnOfValor: [294, 370, 440, 587],
  quickstep: [392, 494, 587, 784],
  hearthsong: [262, 330, 392, 523],
  dirgeOfDoubt: [220, 262, 311, 415],
};
const LUTE = [294, 330, 370, 440, 494];
let pick = 0;
const swish = () => noise(900, { to: 2600, dur: 0.11, vol: 0.4, q: 0.8 });
const heavySwish = () => noise(520, { to: 1700, dur: 0.2, vol: 0.16, q: 0.7 });
const spell = () => tone(420, { to: 880, dur: 0.18, vol: 0.09, type: 'triangle' });
const boom = (f = 90, vol = 0.5) => {
  tone(f, { to: 30, dur: 0.42, vol });
  noise(300, { to: 70, dur: 0.4, vol: vol * 0.7, q: 0.5, type: 'lowpass' });
};
const glass = (f, vol = 0.12) => [1, 1.5, 2.02].forEach((k, i) => tone(f * k, { dur: 0.3 - i * 0.06, vol: vol / (i + 1), delay: i * 0.03 }));
const bells = (notes, gap = 0.07, vol = 0.07) => notes.forEach((f, i) => tone(f, { dur: 0.5, vol, delay: i * gap }));
/** Keep an attack's release separate from contact. Multi-hit skills use lighter follow-up sounds. */
const blade = () => { swish(); tone(710, { to: 360, dur: 0.12, vol: 0.063, type: 'triangle' }); };
const dagger = () => noise(1250, { to: 4200, dur: 0.078, vol: 0.32, q: 1.35 });
const arcane = () => {
  tone(420, { to: 1220, dur: 0.16, vol: 0.11, type: 'triangle' });
  tone(690, { to: 295, dur: 0.23, vol: 0.07, delay: 0.03 });
  noise(2900, { to: 860, dur: 0.14, vol: 0.13 });
};
const SKILL_SOUND = {
  soulBolt: () => { tone(490, { to: 128, dur: .19, vol: .085, type: 'triangle' }); noise(2400, { to: 800, dur: .14, vol: .12 }); },
  raiseDead: () => {
    noise(380, { to: 2900, dur: .61, vol: .23, q: 1.5 });
    tone(66, { to: 131, dur: .65, vol: .16 });
    tone(593, { to: 285, delay: .09, dur: .47, vol: .08, type: 'triangle' });
  },
  boneSpear: () => { heavySwish(); crackle(5, 3200, .023, .22); },
  hexSeal: () => { tone(812, { to: 220, dur: .32, vol: .11 }); noise(1990, { to: 470, dur: .25, vol: .14 }); },
  grip: () => { crackle(8, 840, .03, .3); noise(390, { to: 145, dur: .35, vol: .3 }); },
  siphon: () => noise(490, { to: 2300, dur: .38, vol: .21, q: 1.5 }),
  phantomHost: () => { noise(660, { to: 200, dur: .58, vol: .3 }); tone(308, { to: 91, dur: .48, vol: .13 }); },
  spring: () => {
    noise(1100, { to: 4200, dur: .32, vol: .11, q: .65 });
    tone(630, { to: 1280, type: 'sine', dur: .14, vol: .13 });
    tone(950, { to: 1740, type: 'sine', delay: .085, dur: .12, vol: .09 });
  },
  slash: blade,
  holy: () => { heavySwish(); tone(784, { to: 761, dur: 0.26, vol: 0.105 }); },
  arcane,
  knives: () => {
    for (const delay of [0, 0.033, 0.068]) noise(3500, { to: 870, dur: 0.11, vol: 0.3, q: 1.5, delay });
    tone(2850, { to: 970, dur: 0.19, vol: 0.065, type: 'triangle' });
  },
  needles: () => { heavySwish(); crackle(6, 5200, 0.024, 0.28); },
  arrow: () => {
    tone(328, { to: 107, dur: .105, vol: .15, type: 'triangle' });
    noise(4650, { to: 1280, dur: .15, vol: .21, q: 2.7, delay: .014 });
  },
  arrowRain: () => {
    for (let i = 0; i < 7; i++) noise(4700 - 200 * i, { to: 630, dur: .17, vol: .17, q: 3.4, delay: .065 * i });
  },
  dart: () => noise(2400, { to: 900, dur: 0.12, vol: 0.3, q: 3 }),
  rend: () => { heavySwish(); noise(2300, { to: 320, dur: 0.13, vol: 0.23, q: 1.8 }); },
  execute: () => { heavySwish(); tone(180, { to: 58, dur: 0.26, vol: 0.25, type: 'triangle' }); },
  whirl: () => noise(540, { to: 3900, dur: 0.25, vol: 0.34, q: 0.7 }),
  moonless: () => { noise(1500, { to: 220, dur: 0.32, vol: 0.32 }); tone(137, { to: 64, dur: 0.36, vol: 0.16 }); },
  impact: () => { heavySwish(); noise(390, { to: 125, dur: 0.14, vol: 0.4 }); },
  rupture: () => { heavySwish(); noise(700, { to: 200, dur: 0.3, vol: 0.22, q: 1.4, delay: 0.05 }); },
  venom: () => { swish(); noise(600, { to: 300, dur: 0.2, vol: 0.3, q: 3 }); },
  venomCloud: () => noise(500, { to: 220, dur: 0.6, vol: 0.4, q: 0.8 }),
  shadow: () => noise(1800, { to: 300, dur: 0.22, vol: 0.4, q: 1.2 }),
  smoke: () => noise(900, { to: 240, dur: 0.5, vol: 0.4, q: 0.6 }),
  quake: () => boom(95), skysplit: () => { boom(120, 0.4); noise(1600, { to: 300, dur: 0.4, vol: 0.26, q: 0.8 }); },
  fire: () => { noise(500, { to: 1500, dur: 0.32, vol: 0.43, q: 0.7 }); crackle(4, 2200, 0.04); },
  cinder: () => noise(700, { to: 300, dur: 0.7, vol: 0.34, q: 0.5 }),
  lightning: () => { noise(4200, { to: 700, dur: 0.26, vol: 0.34, q: 0.6 }); tone(180, { to: 60, dur: 0.2, vol: 0.2, type: 'sawtooth' }); },
  frost: () => { glass(1400); noise(5200, { to: 2600, dur: 0.3, vol: 0.12, q: 2 }); }, lance: () => glass(1900, 0.1),
  blizzard: () => noise(1500, { to: 700, dur: 1, vol: 0.2, q: 0.9 }),
  ward: () => bells([523, 784], 0.05), aegis: () => glass(988), oath: () => bells([330, 494], 0.06), banner: () => { tone(196, { dur: 0.6, vol: 0.2, type: 'sawtooth' }); tone(294, { dur: 0.6, vol: 0.16, type: 'sawtooth', delay: 0.08 }); },
  fury: () => tone(130, { to: 210, dur: 0.35, vol: 0.26, type: 'sawtooth' }),
  weave: () => bells([587, 740, 880, 1109]), heal: spell, renew: () => bells([392, 587], 0.1), purify: () => bells([784, 988, 1319]), bless: () => bells([523, 659, 784]), radiance: () => bells([659, 988], 0.04),
  callback: () => bells([392, 523, 659, 784, 1047], 0.09, 0.1),
  note: () => pluck(LUTE[(pick = (pick + 1 + Math.floor(Math.random() * 2)) % LUTE.length)], { vol: 0.12, dur: 0.3 }),
  dissonance: () => chord([330, 349, 466], 0.012, { dur: 0.35, vol: 0.1 }), shatter: () => { pluck(1175, { vol: 0.16, dur: 0.6 }); glass(2350, 0.08); },
  requiem: () => { tone(110, { to: 98, dur: 0.5, vol: 0.26 }); chord([220, 262, 330], 0.02, { dur: 0.5, vol: 0.09 }); },
  crescendo: () => chord([294, 370, 440, 587, 740, 880], 0.05, { vol: 0.08 }), anthem: () => chord([262, 330, 392, 523, 659, 784], 0.07, { vol: 0.09, dur: 0.9 }),
  // Rest and Long Note share a visual with Dirge, but do not emit a song event.
  songDoubt: () => pluck(196, { dur: 0.75, vol: 0.15 }),
  burst: () => { boom(130, 0.36); noise(900, { to: 200, dur: 0.3, vol: 0.3, q: 0.6 }); },
};
/** Delayed landings, including the lightning storm which shares its visuals with Cataclysm. */
const LANDING = {
  starfall: () => { boom(100, 0.36); bells([1047, 1319, 1568], 0.04, 0.08); },
  cataclysm: () => { boom(70, 0.55); noise(1200, { to: 90, dur: 0.9, vol: 0.38, q: 0.4 }); },
  judgement: () => { boom(120, 0.32); glass(784); },
  daybreak: () => bells([523, 659, 784, 1047], 0.05, 0.1),
  lullaby: () => chord([587, 494, 392, 330], 0.11, { vol: 0.09, dur: 0.7 }),
  execute: () => { boom(100, 0.4); blade(); },
};
const zap = (vol = 0.34, delay = 0) => {
  noise(5200, { to: 900, dur: 0.2, vol, q: 0.6, delay });
  tone(1500, { to: 90, dur: 0.16, vol: vol * 0.5, type: 'sawtooth', delay });
};
const hiss = (dur, vol = 0.34, delay = 0) => noise(4600, { to: 1700, dur, vol: vol * 1.3, q: 0.4, delay });
const whoosh = (vol = 0.4, delay = 0) => noise(280, { to: 1500, dur: 0.42, vol, q: 0.6, delay });
const cutting = (delay = 0) => {
  noise(2600, { to: 7200, dur: 0.13, vol: 0.34, q: 1.6, delay });
  tone(2350, { to: 2300, dur: 0.5, vol: 0.13, type: 'triangle', delay: delay + 0.04 });
};
const crackle = (n, f, gap, vol = 0.24) => {
  for (let i = 0; i < n; i++) noise(f * (0.7 + Math.random() * 0.7), { dur: 0.04, vol: vol * (1 - i / (n + 2)), q: 3, delay: i * gap * (0.6 + Math.random() * 0.8) });
};
/** Every combo has a voice of its own, by the ids of COMBOS: first what strikes, then what it does to the effect. */
const COMBO_SOUND = {
  overload: () => { zap(0.42); [1760, 2217, 2637].forEach((f, i) => tone(f, { dur: 0.3, vol: 0.08, delay: 0.05 + i * 0.075 })); zap(0.24, 0.09); zap(0.18, 0.18); },
  shatter: () => { boom(120, 0.34); noise(6400, { to: 2400, dur: 0.34, vol: 0.4, q: 1.2 }); for (let i = 0; i < 9; i++) tone(1700 + Math.random() * 2600, { dur: 0.16 + Math.random() * 0.2, vol: 0.085, type: 'triangle', delay: 0.02 + i * 0.032 }); },
  thaw: () => { hiss(0.4, 0.2); crackle(7, 900, 0.05, 0.3); tone(880, { to: 420, dur: 0.4, vol: 0.09 }); },
  discharge: () => { zap(0.46); boom(85, 0.34); crackle(10, 3600, 0.035); noise(900, { to: 260, dur: 0.4, vol: 0.24, q: 1 }); },
  flashFreeze: () => { noise(1400, { to: 7000, dur: 0.16, vol: 0.28, q: 1.4 }); [1320, 1760, 2349, 3136].forEach((f, i) => tone(f, { dur: 0.34, vol: 0.1, type: 'triangle', delay: 0.07 + i * 0.024 })); noise(4200, { dur: 0.07, vol: 0.4, q: 2, delay: 0.09 }); },
  prism: () => bells([1047, 1319, 1568, 1976, 2349, 2637], 0.045, 0.1),
  explosion: () => { boom(64, 0.62); noise(1300, { to: 120, dur: 0.65, vol: 0.42, q: 0.4 }); crackle(6, 700, 0.06, 0.28); },
  wildfire: () => { whoosh(0.46); chord([330, 415, 494, 659], 0.06, { vol: 0.09, dur: 0.6 }); whoosh(0.26, 0.2); },
  steam: () => { hiss(0.95, 0.42); noise(700, { to: 300, dur: 0.5, vol: 0.2, q: 0.6 }); },
  combustion: () => { whoosh(0.5); tone(140, { to: 420, dur: 0.4, vol: 0.2, type: 'sawtooth' }); noise(900, { to: 2600, dur: 0.6, vol: 0.28, q: 0.5, delay: 0.08 }); crackle(8, 1500, 0.06); },
  thunderclap: () => { noise(2600, { to: 90, dur: 0.75, vol: 0.52, q: 0.35 }); boom(70, 0.6); zap(0.26, 0.1); },
  cascade: () => { zap(0.24); [880, 1109, 1397, 1760].forEach((f, i) => tone(f, { to: f * 1.12, dur: 0.26, vol: 0.11, type: 'triangle', delay: i * 0.07 })); },
  bloodScent: () => { cutting(); tone(330, { to: 120, dur: 0.55, vol: 0.16, type: 'sawtooth', delay: 0.05 }); noise(400, { to: 1300, dur: 0.4, vol: 0.2, q: 2, delay: 0.14 }); },
  taint: () => { noise(420, { to: 180, dur: 0.3, vol: 0.44, q: 3.5 }); tone(196, { to: 139, dur: 0.4, vol: 0.16, type: 'sawtooth' }); crackle(5, 500, 0.07, 0.3); },
  cleanCut: () => { cutting(); tone(3136, { dur: 0.6, vol: 0.1, delay: 0.05 }); boom(150, 0.22); },
  rudeAwakening: () => { chord([494, 523, 740], 0, { vol: 0.17, dur: 0.5 }); noise(3000, { to: 1200, dur: 0.24, vol: 0.28, q: 2 }); bells([1976, 1568], 0.05, 0.08); },
  pyre: () => { whoosh(0.5); crackle(12, 1100, 0.045, 0.34); boom(90, 0.24); },
  crush: () => { boom(58, 0.7); crackle(6, 420, 0.03, 0.5); },
  blindside: () => { noise(500, { to: 300, dur: 0.12, vol: 0.2, q: 0.8 }); cutting(0.05); },
  fromTheDark: () => { tone(98, { to: 62, dur: 0.5, vol: 0.32, type: 'sawtooth' }); for (const delay of [0.09, 0.125, 0.16]) noise(2000, { to: 5200, dur: 0.09, vol: 0.24, q: 1.6, delay }); },
  unravel: () => { crackle(5, 3000, 0.04, 0.3); [1568, 1245, 988, 740, 587].forEach((f, i) => tone(f, { to: f * 0.86, dur: 0.3, vol: 0.1, type: 'triangle', delay: i * 0.055 })); },
  // The quiet before it is the sound of it.
  silentKill: () => { tone(72, { to: 48, dur: 0.24, vol: 0.4 }); noise(3800, { to: 8200, dur: 0.07, vol: 0.16, q: 2, delay: 0.19 }); tone(1480, { dur: 0.7, vol: 0.05, delay: 0.21 }); },
  exorcism: () => { bells([523, 784, 1047, 1568], 0.05, 0.12); tone(233, { to: 932, dur: 0.6, vol: 0.09, type: 'sawtooth' }); },
  graveChill: () => { tone(147, { to: 139, dur: 0.7, vol: 0.2, type: 'sawtooth' }); glass(1175, 0.16); noise(3600, { to: 1500, dur: 0.5, vol: 0.2, q: 2.4, delay: 0.08 }); },
  cutDown: () => { heavySwish(); cutting(0.04); boom(110, 0.3); },
  reckoning: () => { bells([784, 988, 1175], 0, 0.13); boom(105, 0.34); noise(5000, { to: 9000, dur: 0.4, vol: 0.12, q: 0.8 }); },
  panic: () => { tone(622, { to: 1245, dur: 0.3, vol: 0.14, type: 'sawtooth' }); tone(659, { to: 1175, dur: 0.34, vol: 0.12, type: 'square', delay: 0.02 }); chord([311, 330, 466], 0.02, { dur: 0.5, vol: 0.09 }); },
};

/** At the forge: the same blow of the hammer, and what comes of it. */
const FORGE = {
  up: () => bells([659, 880, 1319], 0.07, 0.09),
  back: () => { tone(330, { to: 147, dur: 0.6, vol: 0.22, type: 'triangle', delay: 0.12 }); noise(500, { to: 160, dur: 0.4, vol: 0.18, q: 0.7, type: 'lowpass', delay: 0.14 }); },
  /** Falls back as well. The crack comes when it is seen. */
  crack: () => { FORGE.back(); noise(5200, { to: 2600, dur: 0.05, vol: 0.5, q: 2.4, delay: 0.5 }); noise(3800, { to: 1500, dur: 0.09, vol: 0.44, q: 2, delay: 0.6 }); tone(2093, { to: 1760, dur: 0.5, vol: 0.05, delay: 0.62 }); },
  break: () => {
    noise(4600, { to: 500, dur: 0.24, vol: 0.6, q: 0.8, delay: 0.1 });
    tone(110, { to: 34, dur: 0.9, vol: 0.5, delay: 0.1 });
    tone(415, { to: 104, dur: 1.1, vol: 0.18, type: 'sawtooth', delay: 0.14 });
    [0.42, 0.55, 0.63, 0.78, 0.95].forEach((delay, i) => noise(3400 - i * 420, { to: 1300 - i * 150, dur: 0.07, vol: 0.24 - i * 0.03, q: 3, delay }));
  },
};
/** Keep the warning audible through a volley. Party effects share one quiet voice. */
let flashUntil = 0;
const next = new Map();
function heard(own, play, group, gap = 0) {
  if (!play) return;
  const now = performance.now();
  if (!own) {
    group = 'party';
    gap = 150;
  }
  if (group) {
    if (now < next.get(group)) return;
    next.set(group, now + gap);
  }
  level = (own ? 1 : 0.24) * (now < flashUntil ? 0.35 : 1);
  try {
    play();
  } finally {
    level = 1;
  }
}

/** One optional download per session. Keep the synthesized attacks available on slow connections. */
export function prepareCombatSound() {
  inCombat = true;
  if (!ctx || !on || !levels.effects || bank || pending) return pending;
  pending = fetch(new URL('./combat.wav', import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error('Missing combat sounds');
      return response.arrayBuffer();
    })
    .then(data => ctx.decodeAudioData(data))
    .then(buffer => { bank = buffer; })
    .catch(() => { /* Leave gameplay alone and retry on the next room load. */ })
    .finally(() => { pending = null; });
  return pending;
}

export function endCombatSound() {
  inCombat = false;
  for (const source of playing) source.stop();
  playing.clear();
}

function sample(key, volume, rate, bus) {
  if (!bank || !clips[key] || !on || !levels.effects || document.hidden) return false;
  const [start, duration] = clips[key];
  const src = ctx.createBufferSource();
  const gain = ctx.createGain();
  src.buffer = bank;
  src.playbackRate.value = rate * (.977 + .046 * Math.random());
  gain.gain.value = volume;
  src.connect(gain).connect(bus);
  src.onended = () => playing.delete(src);
  playing.add(src);
  src.start(ctx.currentTime, start / 1000, duration / 1000);
  return true;
}

// Fade cries already in progress as well as new ones. Warnings always get priority.
function quietCreatures(warning) {
  if (!creatures || (!warning && performance.now() < flashUntil)) return;
  const now = ctx.currentTime;
  creatures.gain.cancelScheduledValues(now);
  creatures.gain.setTargetAtTime(warning ? .16 : .58, now, .005);
  creatures.gain.setTargetAtTime(1, now + (warning ? .18 : .082), .042);
}

/** Vary the weight of repeated strikes without changing the critical accent. */
function impact(kind, volume) {
  if (!ctx || !on || !levels.effects) return;
  const src = ctx.createBufferSource();
  const amp = ctx.createGain();
  src.buffer = impacts[kind];
  src.playbackRate.value = .95 + .1 * Math.random();
  amp.gain.value = level * volume;
  src.connect(amp).connect(out);
  src.start();
}
const CONTACT = {
  blade: () => noise(3100, { to: 720, dur: .09, vol: .21, q: .72 }),
  blunt: () => noise(540, { to: 170, dur: 0.11, vol: 0.36, q: 0.65 }),
  poison: () => noise(900, { to: 260, dur: 0.17, vol: 0.29, q: 2.6 }),
  shadow: () => tone(250, { to: 78, dur: 0.17, vol: 0.11, type: 'sawtooth' }),
  arcane: () => tone(1080, { to: 335, dur: 0.15, vol: 0.12, type: 'triangle' }),
  light: () => tone(1010, { to: 940, dur: 0.27, vol: 0.08 }),
  ice: () => { noise(4800, { dur: 0.09, vol: 0.24 }); tone(2200, { to: 1800, dur: 0.12, vol: 0.05 }); },
  lightning: () => crackle(3, 3300, 0.023),
  fire: () => noise(780, { to: 140, dur: 0.16, vol: 0.32, q: 0.5 }),
  sound: () => tone(392, { to: 341, dur: 0.12, vol: 0.1, type: 'triangle' }),
};

export const sfx = {
  /** Short attack at the start of a cast. Only the game clock schedules the release, so a dodge can cancel it. */
  charge({ element }) {
    const f = ({ fire: 137, ice: 415, light: 330, lightning: 186 })[element] ?? 262;
    heard(true, () => {
      tone(f, { to: f * 2.6, dur: 0.2, vol: 0.1, type: 'triangle' });
      noise(560, { to: 2700, dur: 0.23, vol: 0.18 });
    });
  },
  skill({ id, kind, fx, element }, own, i = 0) {
    if (kind === 'song') return; // The server announces the song when it starts.
    if (i) {
      if (!own) return;
      const repeat = fx === 'spring' ? SKILL_SOUND.spring
        : element === 'shadow' ? () => tone(350, { to: 155, dur: .24, vol: .06, type: 'triangle' })
        : element === 'ice' ? SKILL_SOUND.frost
        : element === 'lightning' ? () => zap(0.21)
        : fx === 'requiem' ? () => pluck(220, { vol: 0.065, dur: 0.25 }) : dagger;
      return heard(true, repeat, 'repeat', 65);
    }
    if (id === 'twinFangs') return heard(own, dagger);
    if (id === 'skyAnswers') return heard(own, COMBO_SOUND.thunderclap);
    const landing = kind === 'zone' || kind === 'leap';
    heard(own, (landing && LANDING[fx]) || SKILL_SOUND[fx] || LANDING[fx] || spell);
  },
  release: (own) => heard(own, spell),
  burst: (own) => heard(own, SKILL_SOUND.burst, 'burst', 110),
  song: (id, own) => heard(own, () => chord(SONG[id], 0.13, { vol: 0.09, dur: 0.7 })),
  /** A blow that the light stopped. */
  block: (own) => heard(own, () => {
    glass(740, 0.3);
    noise(3400, { to: 1500, dur: 0.16, vol: 0.3, q: 1.6 });
  }),
  sequence: (effect) => heard(true, () => {
    if (effect === 'finish') {
      boom(114, .21);
      glass(895, .065);
    } else bells(effect === 'link' ? [610, 915] : [490, 735, 980], .042, .047);
  }, 'sequence', 180),
  combo: (id, own) => heard(own, COMBO_SOUND[id], 'combo', 90),
  boon: () => heard(true, () => bells([659, 880], 0.06, 0.05), 'boon', 140),
  /** A breath drawn in, and notes that sink away. */
  vanish: (own) => heard(own, () => {
    noise(3200, { to: 260, dur: 0.5, vol: 0.3, q: 1.1 });
    [784, 622, 466].forEach((f, i) => tone(f, { to: f * 0.94, dur: 0.42, vol: 0.07, delay: 0.05 + i * 0.09 }));
  }),
  /** They have seen you again. */
  found() {
    tone(392, { dur: 0.1, vol: 0.12, type: 'triangle' });
    tone(554, { dur: 0.2, vol: 0.13, type: 'triangle', delay: 0.08 });
  },
  /** A heartbeat, then the blade. */
  ambush: (own) => heard(own, () => {
    tone(88, { to: 44, dur: 0.3, vol: 0.5 });
    cutting(0.03);
    tone(1245, { to: 2490, dur: 0.2, vol: 0.12, type: 'triangle', delay: 0.03 });
    noise(700, { to: 180, dur: 0.3, vol: 0.28, q: 0.7, delay: 0.05 });
  }),
  curse: () => tone(262, { to: 185, dur: 0.24, vol: 0.14, type: 'sawtooth' }),
  raise: () => bells([392, 523, 659, 784], 0.08, 0.1),
  /** Gold rings high, red knocks low, so the answer can be chosen by ear. */
  flash(gold) {
    flashUntil = performance.now() + 150;
    duckMusic();
    quietCreatures(true);
    if (gold) {
      tone(1760, { dur: 0.16, vol: 0.32, type: 'triangle' });
      tone(2640, { dur: 0.1, vol: 0.14 });
    } else {
      tone(520, { to: 390, dur: 0.14, vol: 0.34, type: 'square' });
      noise(2600, { dur: 0.05, vol: 0.16 });
    }
  },
  swing: () => heard(true, swish, 'swing', 80),
  monster(enemy, action, distance) {
    if (!enemy || !bank || !on || !levels.effects || distance >= 23) return;
    const boss = enemy.rank === 'boss';
    const { family, rate } = voiceOf(enemy);
    const gap = action === 'Hurt' ? (boss ? 1350 : 460) : action === 'Attack' ? 310 : 160;
    const volume = action === 'Hurt' ? .19 : action === 'Attack' ? .32 : .43;
    const near = Math.min(1, (23 - distance) / 17);
    heard(true, () => sample(family + action, volume * near * (boss ? 1.18 : 1), rate, creatures),
      (boss ? 'boss-' : 'mob-') + action, gap);
  },
  bossStrike(school) {
    const effect = { neutral: 'impact', earth: 'quake', undead: 'boneSpear', holy: 'holy', ghost: 'phantomHost',
      fire: 'fire', ice: 'frost', wind: 'whirl', poison: 'venomCloud', shadow: 'shadow', water: 'spring' }[school];
    heard(true, SKILL_SOUND[effect], 'boss-strike', 110);
  },
  hit({ crit, low, e, echo, dot, c }, heavy) {
    // Combo splash, echoes and status damage are already represented by the original hit.
    if (echo || dot || c) return;
    const now = performance.now();
    if (crit) {
      // Even when an ordinary knife just landed, let the first critical through.
      lastHit = now;
      return heard(true, () => {
        // Let the first crack lead, then leave space for the music and warnings.
        const rapid = now - lastCritical < 225;
        const volume = rapid ? .34 : .54;
        quietCreatures(false);
        if (!sample(rapid ? 'flurry' : 'critical', level * volume, 1, effects)) impact('crit', volume);
        lastCritical = now;
      }, 'critical', 86);
    }
    if (lastHit && now - lastHit < 65) return;
    lastHit = now;
    heard(true, () => {
      if (low) {
        tone(118, { to: 82, dur: 0.09, vol: 0.24 });
        noise(260, { to: 140, dur: 0.09, vol: 0.26, q: 0.6, type: 'lowpass' });
        return;
      }
      (CONTACT[e] ?? CONTACT.blade)();
      if (heavy) impact('heavy', .43);
      else impact('hit', .33);
    });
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
  slam: () => heard(true, () => {
    tone(95, { to: 32, dur: 0.36, vol: 0.48 });
    noise(260, { to: 70, dur: 0.3, vol: 0.32, q: 0.5, type: 'lowpass' });
  }, 'slam', 100),
  broken() {
    noise(3200, { to: 300, dur: 0.5, vol: 0.46, q: 0.7 });
    tone(330, { to: 82, dur: 0.6, vol: 0.34, type: 'sawtooth' });
    tone(1320, { to: 660, dur: 0.5, vol: 0.16, type: 'triangle', delay: 0.05 });
  },
  roar(enemy) {
    duckMusic();
    if (sample('roar', .59, enemy ? voiceOf(enemy).rate * 1.23 : 1, creatures)) return;
    noise(175, { to: 470, dur: .33, vol: .5, q: .85 });
    noise(630, { to: 88, dur: 1.72, vol: .72, q: 1.2, delay: .15 });
    tone(121, { to: 43, dur: 1.55, vol: .38, type: 'sawtooth', delay: .15 });
    tone(74, { to: 31, dur: 1.95, vol: .52, type: 'triangle' });
  },
  boss() {
    tone(62, { to: 48, dur: 1.5, vol: 0.55, type: 'sawtooth' });
    tone(93, { to: 72, dur: 1.4, vol: 0.32, type: 'square', delay: 0.05 });
  },
  heal: () => heard(true, () => tone(660, { to: 990, dur: 0.22, vol: 0.12 }), 'heal', 140),
  /** `what` came of a blow at the forge: up, back, crack (back for the first time) or break. */
  forge(what) {
    noise(2100, { to: 900, dur: 0.07, vol: 0.4, q: 1.5 });
    tone(784, { to: 740, dur: 0.4, vol: 0.14, type: 'square' });
    FORGE[what]();
  },
  down: () => tone(300, { to: 60, dur: 0.9, vol: 0.4, type: 'sawtooth' }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: 0.5, vol: 0.2, type: 'triangle', delay: i * 0.11 })),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, { dur: 0.6, vol: 0.2, type: 'triangle', delay: i * 0.18 })),
};

/** Latch, hinges and wood. The tower gate is lower and takes longer to move. */
export function doorSound(place, leaving = false) {
  const gate = place === 'gate' || place === 'stairs';
  noise(3400, { to: 880, dur: .09, vol: .25, q: 2 });
  tone(780, { to: 520, dur: .065, vol: .12, type: 'triangle' });
  const base = gate ? 77 : 163;
  const end = gate ? .67 : .34;
  for (const n of [1, 2.04, 3.1]) {
    tone(base * n, { to: base * n * (leaving ? .7 : 1.34), dur: end, delay: .06, vol: .084 / n, type: 'triangle' });
  }
  noise(gate ? 390 : 690, { to: 150, dur: end, vol: .21, q: 1.8, delay: .055 });
  tone(gate ? 98 : 145, { to: 50, vol: .27, dur: .25, delay: end });
  noise(560, { to: 120, dur: .2, vol: .33, delay: end, q: .8 });
  if (!gate && !leaving) for (const [i, pitch] of [1490, 2003, 1472].entries()) {
    tone(pitch, { vol: .049, dur: .55, delay: .12 + .087 * i });
  }
}
