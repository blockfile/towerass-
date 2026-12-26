import { REGIONS, floorOf, highestCleared } from './floors.js';
import { ITEM_TEMPLATES, MAX_ENHANCE, SLOT_IDS, rarityOf, rarityRank } from './items.js';
import { CLASSES, CLASS_IDS, MAX_LEVEL } from './classes.js';

export const INVENTORY_LIMIT = 80;
/** Heroes of one account: room for one of every class. */
export const CHARACTER_LIMIT = CLASS_IDS.length;
export const STARTING = { gold: 60, potions: { health: 2, mana: 1 }, materials: { ember: 2, resin: 0, core: 0 } };

/** Base rewards of one run, before the floor, difficulty and performance multipliers (design document 5.3). */
export const BASE_EXP = 60;
export const BASE_GOLD = 45;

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
