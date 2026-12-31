import { DIFFICULTY_IDS, FLOORS, REGIONS, difficultyOf, entryBlock, floorOf, hardestFor, highestCleared, highestFor } from './floors.js';
import { MAX_ENHANCE, rarityOf, rarityRank } from './items.js';
import { CLASS_IDS, MAX_LEVEL } from './classes.js';

export const INVENTORY_LIMIT = 80;
/** Heroes of one account: room for one of every class. */
export const CHARACTER_LIMIT = CLASS_IDS.length;
export const STARTING = { gold: 60, potions: { health: 2, mana: 1, fullMana: 0 }, materials: { ember: 0, resin: 0, core: 0 } };

/** Base rewards of one run, before the floor, difficulty and performance multipliers (design document 5.3). */
export const BASE_EXP = 60;
export const BASE_GOLD = 45;
/** What the way it was fought makes of a win. 1 is an average fight. */
export const SCORE = { worst: 0.85, best: 1.3 };

/** Tower clear payouts before route bonuses and participation. Round quantities only after rolling. */
export function forgeDrops(floorId, difficultyId) {
  const { reward } = difficultyOf(difficultyId);
  const resin = (1 + floorId / 25) * reward;
  return {
    ember: [2 * reward, 4 * reward],
    resin: floorId >= 6 ? [resin, 2 * resin] : null,
    coreChance: floorId >= 11 ? Math.min(1, .25 + floorId / 80) * Math.min(1, reward) : 0,
    coreCount: reward >= 1.7 ? 2 : 1,
    firstCores: floorId % 5 === 0 ? (floorId > 50 ? 2 : 1) : 0,
  };
}

/** About one first clear of the matching floor per level. */
export function expToNext(level) {
  if (level >= MAX_LEVEL) return Infinity;
  return Math.round(BASE_EXP * floorOf(level).reward * 2.05);
}

/** Add EXP, carrying over levels. */
export function gainExp({ level, exp }, amount) {
  let l = level;
  let e = exp + amount;
  while (l < MAX_LEVEL && e >= expToNext(l)) {
    e -= expToNext(l);
    l += 1;
  }
  return { level: l, exp: l >= MAX_LEVEL ? 0 : e };
}

/** What is missing to reach a level. */
export function expUntil({ level, exp }, target) {
  let sum = -exp;
  for (let l = level; l < target; l++) sum += expToNext(l);
  return Math.max(0, sum);
}

/** Rewards shrink for heroes far above the content, so farming easy floors stops paying (section 10.4). */
export function farmingFactor(heroLevel, floor, difficulty) {
  const over = heroLevel - (floor.level + difficulty.itemLevel) - 6;
  return over <= 0 ? 1 : Math.max(0.2, 1 - 0.07 * over);
}

/**
 * What a win pays a hero { level, progress }: { exp, gold, first, less }. `first`: they have not cleared it yet, so it
 * pays as much again. `less`: the share they miss because they are far above the floor.
 */
export function winPays({ level, progress }, floorId, difficultyId, score = 1) {
  const floor = floorOf(floorId);
  const difficulty = difficultyOf(difficultyId);
  const first = (progress[floorId] ?? 0) <= DIFFICULTY_IDS.indexOf(difficultyId);
  const bonus = first ? 1 : 0;
  const share = farmingFactor(level, floor, difficulty) * score + bonus;
  const worth = floor.reward * difficulty.reward * share;
  return { exp: Math.round(BASE_EXP * worth), gold: Math.round(BASE_GOLD * worth), first, less: 1 - share / (score + bonus) };
}

/**
 * Where a hero gains levels best without a harder fight: the highest floor that pays them in full, on the hardest
 * difficulty they can enter there. A hero too far above every floor they have opened has none, and climbs on instead.
 */
export function trainingPlace(hero) {
  const pays = (floor) => {
    const id = hardestFor(hero, floor.id);
    return id && farmingFactor(hero.level, floor, difficultyOf(id)) === 1;
  };
  const floorId = FLOORS.findLast(pays)?.id ?? highestFor(hero);
  return { floorId, difficultyId: hardestFor(hero, floorId) };
}

/**
 * The floor on which a hero { level, exp, progress } reaches a higher level when they climb on from where they are: Normal,
 * average fights, and the last floor again whenever the next one still needs a higher level.
 */
export function levelComesAt(hero, target) {
  let { level, exp, progress } = hero;
  const [normal] = DIFFICULTY_IDS;
  for (let floorId = highestFor(hero); ; ) {
    ({ level, exp } = gainExp({ level, exp }, winPays({ level, progress }, floorId, normal).exp));
    if (level >= target) return floorId;
    if (!progress[floorId]) progress = { ...progress, [floorId]: 1 };
    if (!entryBlock({ level, progress }, floorId + 1, normal)) floorId += 1;
  }
}

/** Up to here a try always works. */
export const SAFE_ENHANCE = 4;
/** What a failed try leaves on a piece for good. A cracked one can break, and a broken one is never enhanced again. */
export const FLAWS = ['cracked', 'broken'];
/**
 * The tries that can fail, for +5 to +15, in percent: [works, falls back one level, breaks]. This is a cracked piece. A whole
 * one never breaks: its first failure sets it back and leaves it cracked.
 * With retries until a break, about 42% of whole +4 pieces reach +10 and 1 in 367 reaches +15.
 */
const ODDS = [
  [85, 7, 8], [80, 10, 10], [75, 12, 13], [70, 15, 15], [65, 17, 18], [55, 22, 23],
  [45, 23, 32], [40, 23, 37], [34, 22, 44], [28, 20, 52], [18, 20, 62],
];

/** What the next try can do, in percent: { up, back, break }. Null when there is none: at the maximum, and for a broken piece. */
export function enhanceOdds({ enhance, flaw }) {
  if (enhance >= MAX_ENHANCE || flaw === 'broken') return null;
  if (enhance < SAFE_ENHANCE) return { up: 100, back: 0, break: 0 };
  const [up, back, broken] = ODDS[enhance - SAFE_ENHANCE];
  return flaw ? { up, back, break: broken } : { up, back: back + broken, break: 0 };
}

/** What becomes of a piece, for a `roll` from 0 to under 100: { result: up | back | break, enhance, flaw }. */
export function enhanceResult(item, roll) {
  const { up, back } = enhanceOdds(item);
  if (roll < up) return { result: 'up', enhance: item.enhance + 1, flaw: item.flaw };
  if (roll < up + back) return { result: 'back', enhance: item.enhance - 1, flaw: 'cracked' };
  return { result: 'break', enhance: item.enhance, flaw: 'broken' };
}

/** Gold and materials for the next try, or null when there is none. Embers pay for the safe ones, resin and cores for the others. */
export function enhanceCost(item) {
  if (!enhanceOdds(item)) return null;
  const next = item.enhance + 1;
  const gold = Math.round((14 + 3 * item.level + 0.12 * item.level ** 2) * 1.3 ** item.enhance * (1 + 0.15 * rarityRank(item.rarity)));
  const materials = next <= SAFE_ENHANCE ? { ember: 1 + Math.floor(next / 2) } : { resin: next - 4, ...(next > 10 && { core: next - 10 }) };
  return { gold, materials };
}

/** What the smith pays. An enhancement never brings back what it cost. */
export function sellValue(item) {
  return Math.round((6 + 2.4 * item.level + 0.12 * item.level ** 2) * rarityOf(item.rarity).value * (1 + 0.1 * (item.enhance ?? 0)));
}

const DRAUGHTS = { health: 22, mana: 18 };
/** What the Still asks this hero for one draught. It follows the highest floor they cleared. */
export function draughtPrice(id, progress) {
  const rate = 1 + 0.2 * Math.max(0, highestCleared(progress ?? {}) - 1);
  if (id === 'fullMana') return 5 * Math.round(DRAUGHTS.mana * rate);
  return Math.round(DRAUGHTS[id] * rate);
}
