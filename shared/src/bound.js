/**
 * Bound skills: what some pieces of floors 50 to 100 do to a key every hero has. A piece has one by its name (`bound` in
 * its row), and only when it was found as Mythical (level 1) or Legendary (level 2). Nothing about it is stored on the item.
 *
 *   key      which key it changes; every slot belongs to one key: see SLOT_KEY
 *   at, more the numbers of level 1, and what level 2 has instead. Metres, seconds, `power` as a multiple of attack
 *   element  its blows react to effects like a skill with a cooldown; without one they do not
 *   does     what the player reads. `gain`: what a Legendary one has more, shown on both
 *   less     what the ordinary key still does better
 *   good     the classes that have most of it; left out when everybody does
 */
import { ITEM_TEMPLATES, rarityRank } from './items.js';

/** `name` stands on the card behind "Bound to"; on a phone the dodge button is not called Space. */
export const BOUND_KEYS = {
  space: { id: 'space', name: 'Space', touch: 'Dodge' },
  parry: { id: 'parry', name: 'Parry' },
  blow: { id: 'blow', name: 'your ordinary blow' },
  draught: { id: 'draught', name: 'your draughts' },
  help: { id: 'help', name: 'helping someone up' },
};
export const SLOT_KEY = { boots: 'space', gloves: 'parry', weapon: 'blow', ring: 'blow', necklace: 'draught', helmet: 'help' };
export const FIRST_BOUND_FLOOR = 50;
/** False until the fight knows these skills. A card must not promise what a key does not do. */
export const BOUND_LIVE = true;

const pct = (v) => `${Math.round(v * 100)}%`;

export const BOUND = {
  // ---------------------------------------------------------------- Space
  elsewhere: {
    name: 'Elsewhere', key: 'space', at: { distance: 4.6, pause: 0.2 }, more: { distance: 6 },
    does: (n) => `You do not roll. You are gone, and stand ${n.distance} m further on.`,
    gain: (n) => `${n.distance} m far`,
    less: 'A roll passes through shots and rings and is rewarded for it, and you can strike while you roll.',
  },
  behindYou: {
    name: 'Behind you', key: 'space', at: { reach: 8, pause: 0.25 }, more: { reach: 12, pause: 0, chases: true }, good: ['warrior', 'cleric', 'bard'],
    does: (n) => `Dodge a blow without choosing a direction, and you come out behind whoever struck, up to ${n.reach} m away.`,
    gain: () => 'also behind enemies that leap or charge, and you can strike at once',
    less: 'With a direction it is an ordinary roll, and that is the better answer when more is falling around the enemy.',
  },
  thinIce: {
    name: 'Thin ice', key: 'space', element: 'ice', at: { power: 0.25, poise: 1, width: 1.5, length: 4.2, time: 3, slow: { value: 0.35, time: 3 } }, more: { width: 2.2, time: 4, slow: { value: 0.35, time: 4 } },
    does: (n) => `Your roll leaves a strip of ice for ${n.time} s. Enemies on it are cut for ${pct(n.power)} ice damage and slowed by ${pct(n.slow.value)}. Wet ones freeze.`,
    gain: (n) => `wider, and it lasts ${n.time} s`,
    less: 'The ice puts out enemies that burn.',
    good: ['mage', 'assassin', 'bard'],
  },
  burntGround: {
    name: 'Burnt ground', key: 'space', element: 'fire', at: { power: 0.35, poise: 2, r: 2.3, delay: 0.4, burn: { power: 0.12, time: 4 } }, more: { r: 3, burn: { power: 0.2, time: 4 } },
    does: (n) => `Where you rolled from, the ground goes up in flames after ${n.delay} s: ${pct(n.power)} fire damage within ${n.r} m, and ${pct(n.burn.power)} more every second for ${n.burn.time} s.`,
    gain: (n) => `reaches ${n.r} m and burns hotter`,
    less: 'The fire dries wet enemies and thaws frozen ones.',
    good: ['assassin', 'mage', 'warrior'],
  },
  standIn: {
    name: 'Stand-in', key: 'space', at: { time: 1.4, reach: 8, bossGap: 8 }, more: { time: 2 },
    does: (n) => `Your image stays where you rolled from. For ${n.time} s lesser enemies go for it. A boss that is aiming at you aims at it instead, once in ${n.bossGap} s.`,
    gain: (n) => `stays ${n.time} s`,
    less: 'A blow aimed at your image is none you can answer: no Perfect, no Focus.',
  },
  longGlide: {
    name: 'Long glide', key: 'space', at: { time: 1.1, pace: 1.5 }, more: { time: 1.8, strikes: true },
    does: (n) => `Keep it pressed after the roll and you glide on for up to ${n.time} s, half as fast again as you run. You cannot strike meanwhile.`,
    gain: (n) => `up to ${n.time} s, and you can strike in it`,
    less: 'Only its first moment is safe, like a roll. Let go at once and it is one.',
  },
  bothFeet: {
    name: 'Both feet', key: 'space', element: 'blunt', at: { distance: 3.4, land: 0.36, pause: 0.06, r: 2.2, power: 0.4, poise: 5 }, more: { r: 2.8, poise: 7 }, good: ['warrior', 'cleric', 'mage'],
    does: (n) => `You leap instead and land with ${pct(n.power)} blunt damage within ${n.r} m. It shatters ice and fills the Break bar.`,
    gain: (n) => `lands within ${n.r} m and fills more of the Break bar`,
    less: 'A roll goes further, and you can strike in it. In the air you cannot.',
  },
  // ---------------------------------------------------------------- parry
  returnToSender: {
    name: 'Return to sender', key: 'parry', at: { power: 0.25, poise: 3, window: 0.24, shots: 3, speed: 20 }, more: { power: 0.4, window: 0.35, shots: 5, pierce: true },
    does: (n) => `A parry throws up to ${n.shots} shots back at whoever sent them, for ${pct(n.power)} damage each.`,
    gain: (n) => `${n.shots} shots for ${pct(n.power)} each, and they fly through everything`,
    less: 'An ordinary parry of a shot frees your hands at once. Here they stay up until the last one is caught.',
  },
  coldHandshake: {
    name: 'Cold handshake', key: 'parry', at: { frozen: 1.6, poise: 0.5 }, more: { frozen: 2.2 }, good: ['mage', 'warrior', 'cleric'],
    does: (n) => `A perfect parry freezes the attacker for ${n.frozen} s, but fills only half as much of the Break bar.`,
    gain: (n) => `freezes for ${n.frozen} s`,
    less: 'An ordinary parry breaks a stance twice as fast.',
  },
  comeCloser: {
    name: 'Come closer', key: 'parry', at: { r: 7, bossRoot: 1.5 }, more: { r: 9, root: 1.5, bossRoot: 2.5 }, good: ['warrior', 'assassin', 'cleric', 'bard'],
    does: (n) => `A parry pulls every lesser enemy within ${n.r} m in front of you. A boss is held to the ground for ${n.bossRoot} s.`,
    gain: (n) => `from ${n.r} m, and those it pulls are rooted for ${n.root} s`,
    less: 'It brings you everybody. An ordinary parry leaves the others where they are.',
  },
  armsLength: {
    name: 'Arm’s length', key: 'parry', at: { r: 4.5, push: 4, bossStep: 3 }, more: { r: 6, slow: { value: 0.35, time: 3 } }, good: ['mage', 'bard'],
    does: (n) => `A parry throws every lesser enemy within ${n.r} m back by ${n.push} m. From a boss it carries you ${n.bossStep} m away.`,
    gain: (n) => `within ${n.r} m, and they are slowed for ${n.slow.time} s`,
    less: 'After an ordinary parry you stand where you can strike.',
  },
  notAnotherWord: {
    name: 'Not another word', key: 'parry', at: { r: 6.5, hush: 1, silenced: 2 }, more: { r: 9, hush: 1.6, silenced: 3 },
    does: (n) => `A perfect parry silences the room: within ${n.r} m lesser enemies drop what they were about to do. A boss casts and shoots nothing for ${n.silenced} s.`,
    gain: (n) => `within ${n.r} m, and a boss for ${n.silenced} s`,
    less: 'What drops its blow gives you nothing to answer.',
  },
  // ---------------------------------------------------------------- the ordinary blow
  thirdStroke: {
    name: 'Third stroke', key: 'blow', at: { every: 3, within: 2, power: 0.3, poise: 2, length: 7, width: 1.6, speed: 16 }, more: { length: 10, width: 2.2 },
    does: (n) => `Every third ordinary blow in a row sends a wave ${n.length} m through everything, for ${pct(n.power)} damage.`,
    gain: (n) => `${n.length} m far and wider`,
    less: 'A skill in between keeps the count, a pause of 2 s ends it.',
  },
  rightDistance: {
    name: 'The right distance', key: 'blow', at: { gap: 4, from: 2.6, reach: 5.5, back: 3 }, more: { gap: 3, reach: 7 },
    does: (n) => `Strike at an enemy out of your reach, and you are carried to it, up to ${n.reach} m. Strike with a staff or a lute at one that stands too close, and you are carried ${n.back} m away. Once in ${n.gap} s.`,
    gain: (n) => `up to ${n.reach} m, once in ${n.gap} s`,
    less: 'It is not safe for a moment. Out of danger only a dodge carries you.',
  },
  onTheRun: {
    name: 'On the run', key: 'blow', at: { pace: 0.95, poise: 0.5 }, more: { skills: 0.75 },
    does: () => 'Ordinary blows no longer slow you: strike at full run. They fill only half as much of the Break bar.',
    gain: () => 'your skills slow you only half as much either',
    less: 'Whoever walks out of a blow has not answered it: no Perfect, no Focus.',
  },
  itComesBack: {
    name: 'It comes back', key: 'blow', at: { from: 2.3, length: 7, out: { near: 0.5, far: 0.55 }, back: 0.85, busy: 0.6 }, more: { out: { near: 0.58, far: 0.63 } },
    does: () => 'What is out of your reach is hit by your weapon itself: it flies 7 m through everything and comes back the same way. Bolts and notes come back always.',
    gain: () => 'both ways hit harder',
    less: 'In reach your own hands are quicker, and stronger against one enemy.',
  },
  finishingTouch: {
    name: 'Finishing touch', key: 'blow', at: { gap: 6, elements: { warrior: 'blade', assassin: 'blade', mage: 'arcane', necromancer: 'shadow', cleric: 'light', bard: 'sound' } }, more: { gap: 4 },
    does: (n) => `Once in ${n.gap} s an ordinary blow meets the effects on an enemy like a skill, and sets off the combo.`,
    gain: (n) => `once in ${n.gap} s`,
    less: 'It uses the effect up. Wait with it when a great skill is nearly ready.',
  },
  // ---------------------------------------------------------------- draughts
  spilledCup: {
    name: 'Spilled cup', key: 'draught', at: { r: 4, wet: 6, push: 2.5 }, more: { r: 5, allies: 0.1 }, good: ['mage', 'cleric', 'bard'],
    does: (n) => `Every draught bursts over you: enemies within ${n.r} m are wet for ${n.wet} s, and lesser ones are thrown back.`,
    gain: (n) => `within ${n.r} m, and allies in it recover ${pct(n.allies)} of their HP`,
    less: 'Water puts nothing on fire: those who burn are dried and quenched.',
  },
  putItDown: {
    name: 'Put the cup down', key: 'draught', at: { first: 0.2, r: 3, time: 5, rate: 0.06 }, more: { rate: 0.08 },
    does: (n) => `A health draught gives you ${pct(n.first)} of your HP, and stands there as a pool for ${n.time} s: whoever is in it recovers ${pct(n.rate)} every second, you and your allies.`,
    gain: (n) => `${pct(n.rate)} every second`,
    less: 'An ordinary draught gives 40% at once, wherever you have to run.',
  },
  drinkFirst: {
    name: 'Drink first', key: 'draught', at: { safe: 0.3 }, more: { charges: true },
    does: () => 'While you drink, nothing hits you, exactly as long as in a roll. Drink in time, and it counts as a dodge.',
    gain: () => 'your dodges are ready again',
    less: 'It moves you nowhere, and you have three.',
  },
  smallSips: {
    name: 'Small sips', key: 'draught', at: { sips: 3, gap: 2 }, more: { gap: 1.2 },
    does: (n) => `Every draught has three sips, each a third of it, and the next one follows after ${n.gap} s instead of 6.`,
    gain: (n) => `a sip every ${n.gap} s`,
    less: 'Near death one great gulp saves you. A sip does not.',
  },
  // ---------------------------------------------------------------- helping someone up
  longArm: {
    name: 'Long arm', key: 'help', at: { reach: 7, time: 3 }, more: { reach: 9, time: 2.5 }, party: true,
    does: (n) => `Help a fallen ally up from ${n.reach} m away, and keep walking meanwhile. It takes ${n.time} s.`,
    gain: (n) => `from ${n.reach} m, in ${n.time} s`,
    less: 'Kneeling beside them takes 2 s. Alone in the Tower it does nothing.',
  },
};
export const BOUND_IDS = Object.keys(BOUND);

/** The numbers of a bound skill at level 1 or 2. */
export const boundAt = (id, level) => (level > 1 ? { ...BOUND[id].at, ...BOUND[id].more } : BOUND[id].at);

/** What this piece does to a key: { id, level }, or null for all but a few. */
export function boundOf({ templateId, rarity }) {
  const bound = ITEM_TEMPLATES[templateId]?.bound;
  const level = rarityRank(rarity) - rarityRank('rare');
  return BOUND_LIVE && bound && level > 0 ? { id: bound, level } : null;
}

const better = (a, b) => rarityRank(a.rarity) - rarityRank(b.rarity) || a.level - b.level || (a.enhance ?? 0) - (b.enhance ?? 0);
/**
 * One bound skill for each key out of what is worn: { [key]: { id, level, item } }. Of two for the same key the one on the
 * better piece counts: rarity, then item level, then enhancement.
 */
export function boundOn(items) {
  const out = {};
  for (const item of items) {
    const b = boundOf(item);
    if (!b) continue;
    const { key } = BOUND[b.id];
    if (!out[key] || better(item, out[key].item) > 0) out[key] = { ...b, item };
  }
  return out;
}
/** The words on a card: { title, text, gain, less }. */
export function boundWords({ id, level }, touch = false) {
  const b = BOUND[id];
  const key = BOUND_KEYS[b.key];
  return { title: `Bound to ${(touch && key.touch) || key.name}: ${b.name}`, text: b.does(boundAt(id, level)), gain: `Legendary: ${b.gain(boundAt(id, 2))}.`, less: b.less };
}
