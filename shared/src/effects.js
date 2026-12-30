/**
 * Elements, what enemies do with harmful effects, and how a skill's element meets an effect that is already there.
 * One law with few exceptions: the same again does little, the right other thing does much more.
 *
 * Only skills with a cooldown react, not the basic attack. What a cast meets is decided once per enemy, when it first
 * touches it, and holds for all hits of that cast. The best combo counts; a wrong effect only counts without a combo,
 * but for ice on ice: that never does much.
 */
export const ELEMENTS = {
  neutral: { name: 'Neutral', color: '#ffe5ad' },
  blade: { name: 'Blade', color: '#e8ecf4' },
  blunt: { name: 'Blunt', color: '#e6b98a' },
  water: { name: 'Water', color: '#5aceff' },
  earth: { name: 'Earth', color: '#dcac79' },
  fire: { name: 'Fire', color: '#ff8a3a' },
  ice: { name: 'Ice', color: '#8fdcff' },
  lightning: { name: 'Lightning', color: '#ffe45c' },
  poison: { name: 'Poison', color: '#8fe05a' },
  light: { name: 'Light', color: '#ffeaa8' },
  shadow: { name: 'Shadow', color: '#a886f0' },
  arcane: { name: 'Arcane', color: '#e07af0' },
  sound: { name: 'Sound', color: '#5fe0c0' },
};

/**
 * What enemies do with an effect.
 *   hold   lesser enemies can do nothing while it lasts   drag   how much slower a boss moves, turns and recovers instead
 *   tires  effects with the same word share one patience: see TIRED
 */
export const TAKES = {
  stun: { tires: 'hold', hold: true, drag: 0.4 },
  frozen: { tires: 'hold', hold: true, drag: 0.55 },
  frightened: { tires: 'hold' },
  rooted: { tires: 'rooted' },
  blinded: { tires: 'blinded' },
  silenced: { tires: 'silenced' },
};
/**
 * Share of its time such an effect lasts the first, second and third time, on lesser enemies and on bosses; after that it
 * does nothing until `forget` seconds have passed since the last one ended. The Break of a lesser enemy and the start a
 * shock gives it tire the same way.
 */
export const TIRED = { share: [[1, 0.6, 0.3], [1, 0.8, 0.6]], forget: 8 };
/** How far an effect goes: on lesser enemies, on bosses. */
export const EFFECT = {
  /** Turning speed that is left. */
  wet: [0.5, 0.65],
  /** Walking speed that is left. */
  rooted: [0, 0.35],
  /** Radians a blow goes astray, from and to, and metres for what is thrown at a place. */
  blinded: { turn: [[0.7, 1.2], [0.4, 0.8]], off: [[1.6, 3], [0.8, 2]] },
  /** How much more of the Break bar a blow fills. */
  shocked: 1.3,
  /** The curse bites at most this often, in seconds. */
  cursed: 0.5,
};

/**
 * Water, ice and fire push each other out: an enemy is only one of the three. Ice takes the place of water and fire, water
 * puts fire out, and what is wet or frozen does not catch fire: the fire dries or thaws it first (see WRONG and Thaw).
 */
export const PUTS_OUT = { frozen: ['wet', 'burn'], wet: ['burn'] };
/** Whether an enemy with these effects cannot get this one. `effects` has has(id). */
export const barred = (id, effects) => Object.entries(PUTS_OUT).some(([over, gone]) => gone.includes(id) && effects.has(over));

/** Damage left when a cast meets the wrong effect. */
export const WEAK = 0.5;
/**
 * effect: [the element that does little, whether that ends the effect]
 * Fire on what burns and poison on what is poisoned are missing on purpose: both only go on, and whoever lives by them
 * would be punished for every second skill.
 */
export const WRONG = {
  frozen: ['ice'],
  wet: ['fire', true],
  shocked: ['lightning'],
  bleed: ['fire', true],
  stun: ['blunt'],
  rooted: ['arcane'],
  blinded: ['light'],
  silenced: ['sound'],
  cursed: ['shadow'],
  frightened: ['shadow'],
};

/**
 *   on, with  the effect on the enemy and the element that meets it
 *   x         damage of the whole cast to this enemy, times this; 1 for what only turns one effect into another
 *   stays     the effect is not used up
 *   to        the effect that follows { id, time }
 *   burst     { r, share, n } `share` of the skill's damage once to up to n others within r
 *   rest      all damage over time the effect still had to do happens at once
 *   spread    the effect goes to everyone within this many metres
 *   poise     fills the Break bar this many times as much
 */
const list = [
  { id: 'overload', name: 'Overload', on: 'frozen', with: 'lightning', x: 2.2, stays: true, burst: { r: 5, share: 0.5, n: 3 }, text: 'Lightning runs through the ice to others near. The ice stays.' },
  { id: 'shatter', name: 'Shatter', on: 'frozen', with: 'blunt', x: 2.2, burst: { r: 3, share: 0.5, n: 6 }, text: 'The ice bursts and its splinters hit everyone near.' },
  { id: 'thaw', name: 'Thaw', on: 'frozen', with: 'fire', x: 1, to: { id: 'wet', time: 6 }, text: 'The ice melts, and the enemy is wet.' },
  { id: 'discharge', name: 'Discharge', on: 'wet', with: 'lightning', x: 2.2, to: { id: 'shocked', time: 6 }, text: 'The water drives it through the whole body, and the enemy is shocked.' },
  { id: 'flashFreeze', name: 'Flash freeze', on: 'wet', with: 'ice', x: 2, to: { id: 'frozen', time: 2.5 }, text: 'The water freezes at once, and the enemy with it.' },
  { id: 'prism', name: 'Prism', on: 'wet', with: 'light', x: 2.5, burst: { r: 5, share: 0.4, n: 3 }, text: 'The light breaks in the water and strikes others near.' },
  { id: 'explosion', name: 'Explosion', on: 'burn', with: 'poison', x: 2.2, burst: { r: 3, share: 0.5, n: 6 }, text: 'The poison catches fire and blows up.' },
  { id: 'wildfire', name: 'Wildfire', on: 'burn', with: 'sound', x: 2.2, spread: 4.5, text: 'The sound fans the flames and carries them to everyone near.' },
  { id: 'steam', name: 'Steam', on: 'burn', with: 'ice', x: 1, to: { id: 'blinded', time: 2.5 }, text: 'The fire goes out in a cloud of steam that blinds.' },
  { id: 'combustion', name: 'Combustion', on: 'poison', with: 'fire', x: 1.8, rest: true, text: 'The rest of the poison burns in one blow.' },
  { id: 'thunderclap', name: 'Thunderclap', on: 'shocked', with: 'blunt', x: 2, burst: { r: 5, share: 0.5, n: 2 }, text: 'The blow drives the charge out of the enemy and into the next.' },
  { id: 'cascade', name: 'Cascade', on: 'shocked', with: 'arcane', x: 1.8, burst: { r: 5, share: 0.4, n: 3 }, text: 'The charge carries the magic on to others near.' },
  { id: 'bloodScent', name: 'Blood scent', on: 'bleed', with: 'shadow', x: 1.5, rest: true, text: 'The shadow drinks: the rest of the bleeding happens at once.' },
  { id: 'taint', name: 'Taint', on: 'bleed', with: 'poison', x: 2, text: 'The poison goes straight into the blood.' },
  { id: 'cleanCut', name: 'Clean cut', on: 'stun', with: 'blade', x: 2.5, text: 'A stunned enemy cannot turn the blade aside. The pain wakes it.' },
  { id: 'rudeAwakening', name: 'Rude awakening', on: 'stun', with: 'sound', x: 2.5, text: 'The noise tears the enemy out of its stupor.' },
  { id: 'pyre', name: 'Pyre', on: 'rooted', with: 'fire', x: 2, text: 'What holds its feet goes up in flames.' },
  { id: 'crush', name: 'Crush', on: 'rooted', with: 'blunt', x: 2.2, poise: 2, text: 'It cannot give way: the blow fills twice as much of the Break bar.' },
  { id: 'blindside', name: 'Blindside', on: 'blinded', with: 'blade', x: 2.2, text: 'It does not see the blade coming.' },
  { id: 'fromTheDark', name: 'From the dark', on: 'blinded', with: 'shadow', x: 2.2, text: 'It strikes out of a darkness only the enemy sees.' },
  { id: 'unravel', name: 'Unravel', on: 'silenced', with: 'arcane', x: 2.5, text: 'Without a word to hold it, its own magic comes apart.' },
  { id: 'silentKill', name: 'Silent kill', on: 'silenced', with: 'shadow', x: 2.5, text: 'Nobody hears it cry out.' },
  { id: 'exorcism', name: 'Exorcism', on: 'cursed', with: 'light', x: 2.2, text: 'The light burns the curse out of the enemy.' },
  { id: 'graveChill', name: 'Grave chill', on: 'cursed', with: 'ice', x: 2.2, text: 'The curse lets the cold in to the bone.' },
  { id: 'cutDown', name: 'Cut down', on: 'frightened', with: 'blade', x: 2.5, text: 'The blade meets a turned back.' },
  { id: 'reckoning', name: 'Reckoning', on: 'frightened', with: 'light', x: 2.5, text: 'There is nowhere to hide from the light.' },
  { id: 'panic', name: 'Panic', on: 'frightened', with: 'sound', x: 2.2, spread: 4.5, text: 'The fear jumps to everyone near.' },
];
export const COMBOS = Object.fromEntries(list.map((c) => [c.id, c]));
/** Those that do more damage; the others only turn one effect into another. */
export const isStrong = (combo) => combo.x > 1;

const byElement = {};
for (const e of Object.keys(ELEMENTS)) {
  byElement[e] = {
    combos: list.filter((c) => c.with === e).sort((a, b) => b.x - a.x),
    wrong: Object.keys(WRONG).filter((id) => WRONG[id][0] === e),
  };
}
/** Everything that reacts with an element: { combos: [combo], wrong: [effect] }, the strongest first. */
export const reactionsOf = (element) => byElement[element];

/** The status that guarantees a critical hit. A resistant target suppresses this bonus.
 * Unconditional and Break bonuses have no status icon and are resolved with the hit.
 */
export function criticalStatus({ critIf }, effects, wrong) {
  if (!critIf || wrong) return;
  const matches = (id) => id !== 'any' && id !== 'broken' && effects.has(id);
  return Array.isArray(critIf) ? critIf.find(matches) : matches(critIf) ? critIf : undefined;
}

/** Whether a skill reacts at all. Takes a skill from SKILLS or skillAt(). */
export const reacts = (skill) => !!skill.element && (skill.cd > 0 || !!skill.attackPaced || !!skill.step || !!skill.part);
/**
 * What a skill meets on an enemy: { combo } or { wrong: effect } or null. `effects` is anything with has(id): the
 * enemy's effects, or a Set of ids.
 */
export function meet(skill, effects) {
  if (!reacts(skill)) return null;
  const { combos, wrong } = byElement[skill.element];
  if (skill.element === 'ice' && effects.has('frozen')) return { wrong: 'frozen' };
  const combo = combos.find((c) => effects.has(c.on));
  if (combo) return { combo };
  const bad = wrong.find((id) => effects.has(id));
  return bad ? { wrong: bad } : null;
}

/**
 * Whether an attack would be thrown away: everything there is to hit is a boss at its entrance, which cannot be hurt yet,
 * and the blow lands before that is over. `hit` is when the skill takes effect, `wakes` when each enemy can be hurt.
 * What stays on the ground for a while may be laid out early.
 */
export const landsTooSoon = (skill, hit, wakes) => reacts(skill) && skill.kind !== 'field' && !skill.leaves && wakes.length > 0 && wakes.every((wake) => hit + (skill.delay ?? 0) < wake);
