import { modsOf } from './build.js';
import { CLASSES, CLASS_IDS } from './classes.js';
import { leadOf, recommendedParty } from './combat.js';
import { ENEMIES } from './foes.js';
import { TOP_FLOOR, difficultyOf, floorOf } from './floors.js';
import { ENHANCE_STEP, SLOTS, STATS, STAT_IDS, canEquip, itemStats } from './items.js';

export const CRIT_CAP = 75;

const tidy = (s) => ({
  hp: Math.round(s.hp),
  mana: Math.round(s.mana),
  atk: Math.round(s.atk),
  def: Math.round(s.def),
  crit: Math.min(CRIT_CAP, Math.round(s.crit * 10) / 10),
  critDmg: Math.round(s.critDmg * 10) / 10,
  speed: Math.round(s.speed * 10) / 10,
});
function classStats(classId, level) {
  const { base, growth } = CLASSES[classId];
  const s = { ...base };
  for (const [k, per] of Object.entries(growth)) s[k] += per * (level - 1);
  return s;
}

/** Final hero stats: class base + level growth + equipped items, then what passive skills and the powers of gear add. */
export function heroStats({ classId, level, items = [], skills = {} }) {
  const s = classStats(classId, level);
  for (const item of items) for (const [k, v] of Object.entries(itemStats(item))) s[k] += v;
  const mods = modsOf(skills, items);
  for (const k of ['hp', 'mana', 'atk', 'def']) s[k] *= 1 + (mods[`${k}Pct`] ?? 0);
  for (const k of ['crit', 'critDmg', 'speed']) s[k] += mods[k] ?? 0;
  return tidy(s);
}

/** Share of damage removed by defense. Falls as the attacker's level rises. */
export const mitigation = (def, attackerLevel) => def / (def + 60 + 11 * attackerLevel);

export const critFactor = (s) => 1 + (s.crit / 100) * (s.critDmg / 100 - 1);

/** One number to compare builds: the geometric mean of damage output and staying power. */
export function powerOf(s) {
  const offense = s.atk * critFactor(s) * (0.6 + 0.4 * (s.speed / 100));
  const defense = s.hp * (1 + s.def / 150);
  return Math.round(Math.sqrt(offense * defense) * 2);
}

/** [level, how much more], fitted to simulated climbs. It dips before floor 50, where the first Mythical pieces lie. */
const USUAL_RARITY = [[1, 1.03], [10, 1.06], [20, 1.115], [30, 1.22], [49, 1.17], [70, 1.315]];
/** How much more than its bare stats the gear of an ordinary climber is worth at this level: rarity, and enhancement. */
export function usualRarity(level) {
  const i = USUAL_RARITY.findIndex(([at]) => at >= level);
  if (i < 1) return USUAL_RARITY.at(i)[1];
  const [[from, low], [to, high]] = USUAL_RARITY.slice(i - 1, i + 1);
  return low + ((high - low) * (level - from)) / (to - from);
}
export const usualEnhance = (level) => 1 + ENHANCE_STEP * (0.5 + level * 0.075);

/**
 * What a hero's power changes by when they put `item` on in place of what they wear in its slot, or null for a weapon
 * they cannot use. `hero` is { classId, level, skills, items }; of the items, those marked `equipped` are worn.
 */
export function gearChange(hero, item) {
  if (!canEquip(CLASSES[hero.classId].weapon, item)) return null;
  const worn = hero.items.filter((i) => i.equipped);
  const power = (items) => powerOf(heroStats({ ...hero, items }));
  return power([...worn.filter((i) => i.slot !== item.slot), item]) - power(worn);
}

/**
 * The hero a floor is built around: floor level, a full set one or two floors old, rarity and enhancement rising with
 * the climb. Averaged over the classes. Enemies are scaled from this, so gear and floors can never drift apart.
 */
const referenceCache = new Map();
export function referenceHero(floorId) {
  if (referenceCache.has(floorId)) return referenceCache.get(floorId);
  // Fitted to simulated climbs: see server/scripts/career.mjs.
  const gearLevel = Math.max(1, floorId * 1.005 - 1.85);
  const have = Math.min(1, 0.05 + floorId * 0.13); // share of slots filled on the first floors
  const rarity = usualRarity(floorId);
  const enhance = usualEnhance(floorId);
  const subs = 0.3 + 1.9 * Math.min(1, floorId / 30);
  const gear = {};
  for (const slot of Object.values(SLOTS)) {
    const [main] = Object.values(slot.leans);
    const share = (slot.id === 'weapon' ? 1 : have) * enhance * rarity;
    const spare = STAT_IDS.filter((s) => !(s in main));
    for (const stat of STAT_IDS) {
      const mult = main[stat] ?? (0.42 * subs) / spare.length;
      gear[stat] = (gear[stat] ?? 0) + (STATS[stat].base + STATS[stat].perLevel * gearLevel) * mult * share;
    }
  }
  const s = { hp: 0, mana: 0, atk: 0, def: 0, crit: 0, critDmg: 0, speed: 0 };
  for (const id of CLASS_IDS) for (const [k, v] of Object.entries(classStats(id, floorId))) s[k] += v / CLASS_IDS.length;
  for (const [k, v] of Object.entries(gear)) s[k] += v;
  const out = tidy(s);
  referenceCache.set(floorId, out);
  return out;
}

/** Hero power at which a floor is a fair fight. */
export function recommendedPower(floorId, difficultyId = 'normal') {
  const { strength } = difficultyOf(difficultyId);
  return Math.round((powerOf(referenceHero(floorId)) * strength ** 0.75) / 10) * 10;
}

/** 0 on the first floor, 1 on the last, rising faster at the start for a smaller `bend`. */
const climb = (floorId, bend = 1) => ((floorId - 1) / (TOP_FLOOR - 1)) ** bend;
/** Damage per second of a steady player before critical hits, as a multiple of attack. Measured by server/scripts/balance.mjs. */
export const steadyDps = (floorId) => 1.9 + 3.2 * climb(floorId, 0.4) + 5.8 * climb(floorId, 1.9);
/** Share of the reference hero's HP lost to a normal blow. */
export const blowShare = (floorId) => 0.17 + 0.24 * climb(floorId, 0.6);
/** How much more everyone does for every further hero in the fight, because their skills meet each other's effects (see effects.js). */
const TOGETHER = 0.03;
/** Seconds a full recommended party of steady players needs for the boss. */
export const bossSeconds = (floorId) => 40 + 50 * climb(floorId, 0.6);

/**
 * Enemy stats. HP is set for the recommended party. A smaller one only lacks what they would do for each other; a larger one raises it.
 * Difficulty strength multiplies HP in full and damage by a smaller share, because blows are already heavy.
 */
export function foeStats(enemyId, floorId, difficultyId, partySize = 1) {
  const e = ENEMIES[enemyId];
  const ref = referenceHero(floorId);
  const { strength } = difficultyOf(difficultyId);
  const dps = ref.atk * critFactor(ref) * steadyDps(floorId);
  const heads = Math.max(partySize, recommendedParty(floorId));
  const seconds = e.rank === 'boss' ? bossSeconds(floorId) * e.hp * (1 + TOGETHER * (partySize - 1)) : 4.2 * e.hp;
  const harder = 1 + (strength - 1) * 0.35;
  return {
    hp: Math.round(dps * seconds * (e.rank === 'boss' ? heads : 1 + (heads - 1) * 0.5) * strength),
    /** Damage of a blow with dmg 1, before the hero's defense. */
    atk: ((blowShare(floorId) * ref.hp) / (1 - mitigation(ref.def, floorId))) * harder,
    speed: e.speed * (0.95 + 0.25 * ((floorId - 1) / 99)),
    level: floorOf(floorId).level,
    lead: leadOf(floorId),
  };
}

