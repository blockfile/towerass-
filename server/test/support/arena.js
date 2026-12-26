/** Fights at a chosen moment, for tests of the engine. */
import { CLASSES, TICK, heroStats, newSkills } from '@ascension/shared';
import { Fight } from '../../src/game/fight.js';

/** A hero with these skills learned on top of the free ones, and the active ones among them in the slots. */
export function hero(i, classId = 'warrior', { level = 12, skills = {}, slots, stats } = {}) {
  const learned = { ...newSkills(classId), ...skills };
  return {
    characterId: `h${i}`, name: `Hero ${i}`, classId, level, look: {}, potions: { health: 2, mana: 1 }, skills: learned,
    slots: slots ?? Object.keys(learned), stats: { ...heroStats({ classId, level, skills: learned }), ...stats },
  };
}

/** Dice that always show the middle, and never a critical hit unless the chance is 1 or more. */
export const evenDice = { next: () => 0.5, range: (a, b) => (a + b) / 2, int: (a) => a, chance: (p) => p >= 1, pick: (list) => list[0], weighted: (list) => list[0] };

/** Advance in ticks, collecting events. */
export function run(fight, seconds) {
  const events = [];
  const end = fight.now + seconds - 1e-9;
  while (fight.now < end && !fight.result) events.push(...fight.step(fight.now + TICK));
  return events;
}
export const until = (fight, t) => run(fight, t - fight.now);

/**
 * A fight at the moment harmless enemies stand still before the heroes: the first at the middle, the heroes 2 m below it.
 * `party` lists class ids or [class id, options for hero()].
 */
export function duel({ floorId = 20, classes = ['warrior'], party = classes, seed = 5, foes = 1, dice } = {}) {
  const fight = new Fight({ floorId, difficultyId: 'normal', heroes: party.map((p, i) => hero(i, ...[p].flat())), seed });
  run(fight, 1.7);
  while (fight.foes.length < foes) fight.spawn(fight.floor.minions[0], 0, 0);
  fight.foes.splice(foes);
  fight.foes.forEach((f, i) => Object.assign(f, { x: i * 1.5, z: 0, radius: 0.5, hp: 1e9, maxHp: 1e9, restUntil: Infinity, inertUntil: 0, speed: 0, poiseMax: 1e9 }));
  fight.heroes.forEach((h, i) => Object.assign(h, { x: i * 0.4, z: -2, trail: [] }));
  if (dice) fight.rng = dice;
  fight.step(fight.now + TICK);
  return { fight, foe: fight.foes[0], h: fight.heroes[0] };
}

/** A blow around the enemy that everyone near it has to answer. */
export const BLOW = { shape: { k: 'circle', r: 3.5 }, hold: [0.5, 0.5], dmg: 1 };
export function throwBlow({ fight, foe, h }, step = BLOW) {
  foe.plan = { beats: [], beat: 0, queue: [], clear: 0, gridYaw: 0 };
  foe.target = h;
  fight.warn(foe, step);
  if (foe.plan) foe.plan.clear = Infinity;
  return fight.blows.at(-1);
}

export const press = (fight, h, t, at = fight.now, extra = {}) => fight.input(h.characterId, { t, x: h.x, z: h.z, yaw: 0, dx: 0, dz: 0, at, ...extra });
/** Cast with full mana and nothing cooling down, at `to` or the enemy in the middle. */
export function cast(fight, h, skill, to = { x: 0, z: 0 }) {
  Object.assign(h, { mana: h.stats.mana, busyUntil: 0, ready: {} });
  press(fight, h, 'cast', fight.now, { skill, tx: to.x, tz: to.z, yaw: Math.atan2(to.x - h.x, to.z - h.z) });
}
export const basicOf = (h) => CLASSES[h.classId].basic;
export const of = (events, k, more = {}) => events.filter((e) => e.k === k && Object.entries(more).every(([key, v]) => e[key] === v));
export const sum = (events) => events.reduce((n, e) => n + e.n, 0);
