import { SIGNATURE_MOVES, ULTIMATE_MOVES } from './signatures.js';

/**
 * Shared attacks and each boss’s two personal sequences.
 *
 * A pattern is a list of steps. Each step warns, is held for a random time in `hold`, flashes, and lands `lead` later
 * (see leadOf). A step starts when the previous one lands, plus `gap`; with `together` it starts alongside the previous.
 *   shape   see inShape; sizes grow with the attacker's body
 *   from    self | target (where the hero stands when the warning appears) | random | centre
 *   track   keeps turning toward the hero until the flash
 *   turn    extra yaw in radians
 *   parry   true: gold flash, can be parried. Otherwise it must be dodged or left.
 *   move    dash (along the line) | leap (to the shape) | blink (appear behind the hero when the warning starts)
 *   shots   { n, spread, speed, r, waves, every, spin } fired at the moment of impact; shots can be parried or dodged
 *   wave    { speed, width, reach } a ring that expands from the attacker at the moment of impact, up to `reach` or the walls
 *   summon  number of minions
 *   inflict a status for whoever it hits: { id, time, value } or, for damage over time, { id, time, power } with
 *           power x the attacker's attack per second
 * `min`/`max` is the distance to the hero at which the attacker prefers the pattern.
 */
const PI = Math.PI;
const cone = (r, arc) => ({ k: 'cone', r, arc });
const circle = (r) => ({ k: 'circle', r });
const line = (len, w) => ({ k: 'line', len, w });
const donut = (r0, r1 = 24) => ({ k: 'donut', r0, r1 });
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));

export const PATTERNS = {
  ...SIGNATURE_MOVES,
  ...ULTIMATE_MOVES,
  cleave: { name: 'Cleave', hint: 'a wide swing to parry', min: 0, max: 4, steps: [{ shape: cone(3.6, 2.2), track: true, hold: [0.25, 0.6], parry: true, dmg: 1, clip: 'attack' }] },
  backhand: { name: 'Backhand', hint: 'a fast reversed swing', min: 0, max: 4, steps: [{ shape: cone(3.4, 2.4), track: true, hold: [0.2, 0.45], parry: true, dmg: 0.8, clip: 'attack' }, { shape: cone(3.8, 3.4), track: true, hold: [0.05, 0.35], parry: true, dmg: 0.9, clip: 'attack' }] },
  triple: { name: 'Broken rhythm', hint: 'three blows with uneven timing', min: 0, max: 4.5, steps: [
    { shape: cone(3.6, 2), track: true, hold: [0.2, 0.45], parry: true, dmg: 0.7, clip: 'attack' },
    { shape: cone(3.6, 2), track: true, hold: [0, 0.3], parry: true, dmg: 0.7, clip: 'attack' },
    { shape: cone(4, 2.3), track: true, hold: [0.15, 0.9], parry: true, dmg: 1.1, clip: 'heavy' },
  ] },
  feint: { name: 'Feint', hint: 'a blow held until you flinch', min: 0, max: 4.5, steps: [{ shape: cone(4, 2), track: true, hold: [0.7, 1.6], parry: true, dmg: 1.25, clip: 'heavy' }] },
  execution: { name: 'Execution', hint: 'one enormous blow, best parried', min: 0, max: 7, steps: [{ shape: cone(6, 2.6), track: true, hold: [0.7, 1.3], parry: true, dmg: 1.8, poise: 1.6, clip: 'heavy' }] },
  slam: { name: 'Slam', hint: 'a slam around its feet', min: 0, max: 4.5, steps: [{ shape: circle(3.8), hold: [0.45, 0.8], dmg: 1.2, clip: 'heavy' }] },
  leap: { name: 'Crushing leap', hint: 'a leap onto your position', min: 3.5, max: 14, steps: [{ shape: circle(3), from: 'target', hold: [0.35, 0.65], dmg: 1.2, clip: 'leap', move: 'leap' }] },
  pounces: { name: 'Hunting leaps', hint: 'three leaps in a row', min: 3, max: 14, steps: times(3, () => ({ shape: circle(2.3), from: 'target', hold: [0.1, 0.35], dmg: 0.8, clip: 'leap', move: 'leap' })) },
  charge: { name: 'Charge', hint: 'a charge across the arena', min: 4, max: 16, steps: [{ shape: line(12, 2.3), track: true, hold: [0.4, 0.75], dmg: 1.1, clip: 'leap', move: 'dash' }] },
  stampede: { name: 'Stampede', hint: 'charge after charge', min: 3, max: 16, steps: times(3, () => ({ shape: line(13, 2.3), track: true, hold: [0.12, 0.35], dmg: 0.9, clip: 'leap', move: 'dash' })) },
  shockwave: { name: 'Shockwave', hint: 'a ring to dodge through', min: 0, max: 9, steps: [{ shape: circle(2.6), hold: [0.4, 0.7], dmg: 1.1, clip: 'heavy', wave: { speed: 9, width: 0.7, dmg: 0.8 } }] },
  tremors: { name: 'Tremors', hint: 'ring after ring', min: 0, max: 14, steps: times(3, (i) => ({ shape: circle(2.2), hold: [i ? 0.05 : 0.4, i ? 0.45 : 0.7], dmg: 0.9, clip: 'heavy', wave: { speed: 9.5, width: 0.7, dmg: 0.7 } })) },
  volley: { name: 'Volley', hint: 'fans of shots', min: 4, max: 16, steps: times(2, (i) => ({ hold: [i ? 0 : 0.25, i ? 0.25 : 0.5], track: true, dmg: 0.6, clip: 'cast', shots: { n: 5 + i, spread: 1.1, speed: 9.5, r: 0.32 } })) },
  nova: { name: 'Nova', hint: 'shots in every direction', min: 0, max: 16, steps: times(2, (i) => ({ hold: [i ? 0.05 : 0.35, i ? 0.3 : 0.6], turn: i * 0.2, dmg: 0.6, clip: 'castBig', shots: { n: 16, spread: PI * 2, speed: 7.5, r: 0.34 } })) },
  spiral: { name: 'Spiral', hint: 'a turning spiral of shots', min: 0, max: 16, steps: [{ hold: [0.4, 0.7], dmg: 0.5, clip: 'castBig', shots: { n: 5, spread: PI * 2, speed: 6.5, r: 0.32, waves: 12, every: 0.16, spin: 0.24 } }] },
  meteors: { name: 'Falling stars', hint: 'stars that fall where you stand', min: 0, max: 16, steps: times(5, (i) => ({ shape: circle(2.1), from: 'target', together: i > 0, after: i * 0.42, hold: [0.25, 0.45], dmg: 0.8, clip: i ? null : 'castBig', sky: true })) },
  scatter: { name: 'Eruption', hint: 'the floor erupting around you', min: 0, max: 16, steps: times(9, (i) => ({ shape: circle(2.2), from: i ? 'random' : 'target', together: i > 0, after: i * 0.06, hold: [0.6, 0.7], dmg: 0.9, clip: i ? null : 'cast' })) },
  halo: { name: 'Hollow ring', hint: 'only its feet are safe', min: 0, max: 16, steps: [{ shape: donut(3.4), hold: [0.8, 1.1], dmg: 1.1, clip: 'castBig' }] },
  inout: { name: 'Tide', hint: 'in, then out', min: 0, max: 16, steps: [{ shape: donut(3.6), hold: [0.7, 1], dmg: 1, clip: 'castBig' }, { shape: circle(4.6), hold: [0.2, 0.4], dmg: 1.1, clip: 'heavy' }] },
  cross: { name: 'Crossed blades', hint: 'crossed lines, then the gaps', min: 0, max: 16, steps: [
    ...times(4, (i) => ({ shape: line(24, 1.9), turn: (i * PI) / 2, together: i > 0, hold: [0.6, 0.6], dmg: 1, clip: i ? null : 'castBig' })),
    ...times(4, (i) => ({ shape: line(24, 1.9), turn: (i * PI) / 2 + PI / 4, together: i > 0, hold: [0.15, 0.15], dmg: 1, clip: i ? null : 'cast' })),
  ] },
  sweep: { name: 'Sweep', hint: 'a beam sweeping round', min: 0, max: 16, steps: times(8, (i) => ({ shape: line(24, 1.7), turn: -1.1 + i * 0.32, together: i > 0, after: i * 0.13, hold: [0.6, 0.6], dmg: 0.9, clip: i ? null : 'castBig' })) },
  blink: { name: 'Unseen step', hint: 'a strike from behind you', min: 0, max: 16, steps: [{ shape: cone(3.4, 2.2), track: true, hold: [0.12, 0.45], parry: true, dmg: 1, clip: 'attack', move: 'blink' }] },
  phantoms: { name: 'Three shadows', hint: 'three strikes from three sides', min: 0, max: 16, steps: times(3, () => ({ shape: cone(3.4, 2.2), track: true, hold: [0.08, 0.4], parry: true, dmg: 0.75, clip: 'attack', move: 'blink' })) },
  grid: { name: 'Checkered floor', hint: 'striped floors that swap', min: 0, max: 16, steps: [
    ...times(4, (i) => ({ shape: line(26, 3), from: 'grid', offset: -9 + i * 6, together: i > 0, hold: [0.8, 0.8], dmg: 1, clip: i ? null : 'castBig' })),
    ...times(4, (i) => ({ shape: line(26, 3), from: 'grid', offset: -6 + i * 6, together: i > 0, hold: [0.35, 0.35], dmg: 1, clip: i ? null : 'cast' })),
  ] },
  storm: { name: 'Eye of the storm', hint: 'two small safe places', min: 0, max: 16, steps: [{ shape: { k: 'safe', count: 2, r: 2.4 }, from: 'centre', hold: [1.5, 1.8], dmg: 1.4, clip: 'castBig' }] },
  summon: { name: 'Call for help', hint: 'help called from the walls', min: 0, max: 16, once: true, steps: [{ hold: [0.3, 0.3], clip: 'cast', summon: 2 }] },

  // Lesser enemies. How strong each one is on a hero who never answers stands in client/src/three/foes/README.md.
  bite: { name: 'Bite', hint: '', min: 0, max: 2.2, steps: [{ shape: cone(2.1, 1.5), track: true, hold: [0.2, 0.55], parry: true, dmg: 0.45, clip: 'attack' }] },
  smash: { name: 'Smash', hint: '', min: 0, max: 2.6, steps: [{ shape: circle(2.2), hold: [0.45, 0.8], dmg: 0.6, clip: 'heavy' }] },
  hop: { name: 'Pounce', hint: '', min: 2, max: 7, steps: [{ shape: circle(1.5), from: 'target', hold: [0.3, 0.6], dmg: 0.45, clip: 'leap', move: 'leap' }] },
  spit: { name: 'Spit', hint: '', min: 3, max: 12, steps: [{ hold: [0.3, 0.7], track: true, dmg: 0.4, clip: 'cast', shots: { n: 1, spread: 0, speed: 8.5, r: 0.32 } }] },
  burst: { name: 'Burst', hint: '', min: 2, max: 12, steps: [{ hold: [0.4, 0.8], track: true, dmg: 0.35, clip: 'cast', shots: { n: 3, spread: 0.6, speed: 7.5, r: 0.3 } }] },
  gnaw: { name: 'Gnaw', hint: '', min: 0, max: 1.9, steps: [{ shape: cone(1.9, 1.3), track: true, hold: [0.12, 0.4], parry: true, dmg: 0.32, clip: 'attack' }] },
  pinch: { name: 'Pincers', hint: '', min: 0, max: 2.4, steps: [
    { shape: cone(2.3, 1.4), track: true, hold: [0.25, 0.5], parry: true, dmg: 0.32, clip: 'attack' },
    { shape: cone(2.3, 1.4), track: true, hold: [0.05, 0.3], parry: true, dmg: 0.32, clip: 'attack' },
  ] },
  snap: { name: 'Snap', hint: '', min: 0, max: 3, steps: [{ shape: cone(2.9, 1.7), track: true, hold: [0.5, 1.15], parry: true, dmg: 0.6, clip: 'heavy' }] },
  lash: { name: 'Lash', hint: '', min: 1.5, max: 5.2, steps: [{ shape: line(5.4, 0.9), track: true, hold: [0.35, 0.7], parry: true, dmg: 0.42, clip: 'attack' }] },
  dive: { name: 'Dive', hint: '', min: 3, max: 10, steps: [{ shape: line(8, 1.4), track: true, hold: [0.35, 0.65], dmg: 0.45, clip: 'leap', move: 'dash' }] },
  ram: { name: 'Ram', hint: '', min: 2.5, max: 9, steps: [{ shape: line(7.5, 1.7), track: true, hold: [0.5, 0.9], dmg: 0.6, clip: 'leap', move: 'dash' }] },
  spores: { name: 'Spores', hint: '', min: 0, max: 3, steps: [{ shape: circle(2.7), hold: [0.6, 1], dmg: 0.28, clip: 'castBig', inflict: { id: 'poison', time: 4, power: 0.06 } }] },
  glob: { name: 'Glob', hint: '', min: 2, max: 10, steps: [{ shape: circle(1.7), from: 'target', hold: [0.55, 0.85], dmg: 0.35, clip: 'cast', sky: true, inflict: { id: 'slow', time: 2.5, value: 0.3 } }] },
  dust: { name: 'Dust', hint: '', min: 2, max: 9, steps: [{ hold: [0.4, 0.75], track: true, dmg: 0.25, clip: 'cast', inflict: { id: 'slow', time: 2, value: 0.25 }, shots: { n: 3, spread: 0.8, speed: 6, r: 0.36 } }] },
  cinder: { name: 'Cinder', hint: '', min: 2.5, max: 11, steps: [{ hold: [0.35, 0.75], track: true, dmg: 0.3, clip: 'cast', inflict: { id: 'burn', time: 3, power: 0.06 }, shots: { n: 1, spread: 0, speed: 7.5, r: 0.34 } }] },
  whirl: { name: 'Whirl', hint: '', min: 0, max: 2.6, steps: [
    { shape: circle(2.1), hold: [0.35, 0.6], dmg: 0.3, clip: 'heavy' },
    { shape: circle(3), hold: [0.15, 0.4], dmg: 0.36, clip: 'heavy' },
  ] },
  jabs: { name: 'Jabs', hint: '', min: 0, max: 3.4, steps: [
    { shape: line(3.4, 0.9), track: true, hold: [0.15, 0.35], parry: true, dmg: 0.24, clip: 'attack' },
    { shape: line(4.4, 0.9), track: true, hold: [0.15, 0.8], parry: true, dmg: 0.42, clip: 'attack' },
  ] },
  reap: { name: 'Reap', hint: '', min: 0, max: 3.4, steps: [{ shape: donut(1.7, 4.1), hold: [0.55, 0.9], dmg: 0.6, clip: 'heavy' }] },
  ripple: { name: 'Ripple', hint: '', min: 0, max: 4.5, steps: [{ shape: circle(1.6), hold: [0.45, 0.8], dmg: 0.45, clip: 'heavy', wave: { speed: 6, width: 0.6, dmg: 0.4, reach: 6.5 } }] },
  burr: { name: 'Burr', hint: '', min: 0, max: 7, steps: [{ hold: [0.45, 0.8], dmg: 0.4, clip: 'castBig', shots: { n: 9, spread: PI * 2, speed: 5.5, r: 0.32 } }] },
  stream: { name: 'Stream', hint: '', min: 2.5, max: 10, steps: [{ hold: [0.4, 0.75], track: true, turn: -0.3, dmg: 0.3, clip: 'castBig', shots: { n: 1, spread: 0, speed: 8, r: 0.3, waves: 5, every: 0.16, spin: 0.15 } }] },
  venom: { name: 'Venom', hint: '', min: 2.5, max: 10, steps: [{ hold: [0.3, 0.65], track: true, dmg: 0.24, clip: 'cast', inflict: { id: 'poison', time: 4, power: 0.06 }, shots: { n: 2, spread: 0.34, speed: 7, r: 0.3 } }] },
  patter: { name: 'Patter', hint: '', min: 1.5, max: 10, steps: times(3, (i) => ({ shape: circle(1.4), from: 'target', together: i > 0, after: i * 0.46, hold: [0.45, 0.5], dmg: 0.28, clip: i ? null : 'castBig', sky: true })) },
  rend: { name: 'Rend', hint: '', min: 0, max: 2.3, steps: [{ shape: cone(2.3, 1.8), track: true, hold: [0.2, 0.5], parry: true, dmg: 0.3, clip: 'attack', inflict: { id: 'bleed', time: 4, power: 0.05 } }] },
  breath: { name: 'Breath', hint: '', min: 0, max: 4, steps: [{ shape: cone(4.6, 0.95), track: true, hold: [0.45, 0.8], dmg: 0.32, clip: 'cast', inflict: { id: 'burn', time: 3, power: 0.06 } }] },
  sap: { name: 'Sap', hint: '', min: 1.5, max: 9, steps: [{ shape: circle(1.9), from: 'target', hold: [0.7, 1], dmg: 0.4, clip: 'castBig', inflict: { id: 'weaken', time: 4, value: 0.15 } }] },
  ricochet: { name: 'Ricochet', hint: '', min: 2, max: 9, steps: [
    { shape: line(7, 1.3), track: true, hold: [0.35, 0.6], dmg: 0.32, clip: 'leap', move: 'dash' },
    { shape: line(7, 1.3), track: true, hold: [0.25, 0.55], dmg: 0.32, clip: 'leap', move: 'dash' },
  ] },
  bounds: { name: 'Bounds', hint: '', min: 1.5, max: 7.5, steps: times(2, (i) => ({ shape: circle(1.45), from: 'target', hold: i ? [0.15, 0.4] : [0.25, 0.5], dmg: 0.32, clip: 'leap', move: 'leap' })) },
  ambush: { name: 'Ambush', hint: '', min: 2.5, max: 11, steps: [{ shape: cone(2.4, 1.7), track: true, hold: [0.4, 0.8], parry: true, dmg: 0.5, clip: 'attack', move: 'blink' }] },
  fork: { name: 'Fork', hint: '', min: 1, max: 6, steps: [
    ...[-0.4, 0.4].map((turn, i) => ({ shape: line(6.5, 1.2), turn, together: i > 0, hold: [0.5, 0.5], dmg: 0.4, clip: i ? null : 'castBig' })),
    { shape: line(6.5, 1.2), hold: [0.2, 0.4], dmg: 0.45, clip: 'cast' },
  ] },
};
