import { DIFFICULTY_IDS, FLOORS, REGIONS, difficultyOf, entryBlock, floorOf, hardestFor, highestCleared, highestFor } from './floors.js';
import { ITEM_TEMPLATES, MAX_ENHANCE, SLOT_IDS, rarityOf, rarityRank } from './items.js';
import { CLASSES, CLASS_IDS, MAX_LEVEL } from './classes.js';

export const INVENTORY_LIMIT = 80;
/** Heroes of one account: room for one of every class. */
export const CHARACTER_LIMIT = CLASS_IDS.length;
export const STARTING = { gold: 60, potions: { health: 2, mana: 1 }, materials: { ember: 2, resin: 0, core: 0 } };

/** Base rewards of one run, before the floor, difficulty and performance multipliers (design document 5.3). */
export const BASE_EXP = 60;
export const BASE_GOLD = 45;
/** What the way it was fought makes of a win. 1 is an average fight. */
export const SCORE = { worst: 0.85, best: 1.3 };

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

const CHANCES = [1, 1, 1, 1, 0.9, 0.8, 0.75, 0.65, 0.6, 0.5, 0.42, 0.36, 0.3, 0.25, 0.2];
export const FAIL_BONUS = 0.05;

/** Chance that the next enhancement succeeds. Each failure in a row adds 5 points. */
export function enhanceChance(item) {
  if (item.enhance >= MAX_ENHANCE) return 0;
  return Math.min(1, CHANCES[item.enhance] + FAIL_BONUS * (item.failStreak ?? 0));
}

/** Gold and materials for the next enhancement, or null at the maximum. */
export function enhanceCost(item) {
  if (item.enhance >= MAX_ENHANCE) return null;
  const next = item.enhance + 1;
  const gold = Math.round((14 + 3 * item.level + 0.12 * item.level ** 2) * 1.3 ** item.enhance * (1 + 0.15 * rarityRank(item.rarity)));
  const materials = {};
  if (next <= 5) materials.ember = 1 + Math.floor(next / 2);
  else if (next <= 10) materials.resin = next - 4;
  else {
    materials.resin = next - 4;
    materials.core = next - 10;
  }
  return { gold, materials };
}

export function sellValue(item) {
  return Math.round((6 + 2.4 * item.level + 0.12 * item.level ** 2) * rarityOf(item.rarity).value * (1 + 0.12 * (item.enhance ?? 0)));
}

export function salvageYield(item) {
  const rank = rarityRank(item.rarity);
  const out = { [ITEM_TEMPLATES[item.templateId].region === 'entrance' ? 'ember' : 'resin']: [2, 3, 5, 8, 12][rank] };
  if (rank >= 3 && item.level > 10) out.core = rank - 2;
  return out;
}

const potionPrice = (base, top) => Math.round(base * (1 + 0.2 * Math.max(0, top - 1)));

/** Everything the shop sells to this character. Gear is Uncommon and follows the highest floor cleared. */
export function shopStock({ classId, progress }) {
  const top = highestCleared(progress);
  const floor = floorOf(Math.max(1, top));
  const { prefix } = REGIONS[floor.region];
  const stock = [
    { sku: 'potion:health', kind: 'potion', id: 'health', price: potionPrice(22, top) },
    { sku: 'potion:mana', kind: 'potion', id: 'mana', price: potionPrice(18, top) },
    { sku: 'material:ember', kind: 'material', id: 'ember', price: potionPrice(22, top) },
  ];
  if (top >= 5) stock.push({ sku: 'material:resin', kind: 'material', id: 'resin', price: potionPrice(40, top) });
  for (const slot of SLOT_IDS) {
    const templateId = slot === 'weapon' ? `${prefix}.${CLASSES[classId].weapon}` : `${prefix}.${slot}`;
    stock.push({
      sku: `gear:${templateId}`,
      kind: 'gear',
      templateId,
      rarity: 'uncommon',
      level: floor.level,
      price: Math.round((30 + 9 * floor.level + 0.6 * floor.level ** 2) * (slot === 'weapon' ? 1.5 : 1)),
    });
  }
  return stock;
}
