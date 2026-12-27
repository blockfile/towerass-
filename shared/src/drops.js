import { RARITY_IDS, rarityRank, relicChance } from './items.js';

/** The first floor on which Mythical and Legendary pieces lie. */
export const FINE_FLOOR = 50;
/** What a find can be, in percent: Common, Uncommon, Rare, Mythical, Legendary. The server rolls these rows and the Tower page shows them. */
const DROPS = {
  below: {
    normal: [65, 25, 10, 0, 0],
    hard: [57, 29, 14, 0, 0],
    nightmare: [48, 33, 19, 0, 0],
    abyssal: [38, 37, 25, 0, 0],
    legendary: [27, 40, 33, 0, 0],
  },
  above: {
    normal: [62, 25, 10, 2.5, 0.5],
    hard: [55, 28, 12.5, 3.7, 0.8],
    nightmare: [47, 31, 15.5, 5.2, 1.3],
    abyssal: [38, 34, 19, 7, 2],
    legendary: [28, 36, 23, 10, 3],
  },
};
/** A win without a relic brings an ordinary find this often. */
const FIND = 0.8;
/** The least a relic and the gift of a first clear can be. */
export const LEAST = { find: 'common', relic: 'uncommon', first: 'rare' };

/** [{ id, pct }] of the rarities a find can have here, adding up to 100. `kind`: find, relic or first. */
export function dropChances(floorId, difficultyId, kind = 'find') {
  const row = DROPS[floorId < FINE_FLOOR ? 'below' : 'above'][difficultyId];
  const from = rarityRank(LEAST[kind]);
  const total = row.slice(from).reduce((a, b) => a + b, 0);
  return RARITY_IDS.map((id, i) => ({ id, pct: i < from ? 0 : (100 * row[i]) / total })).filter((r) => r.pct > 0);
}
/** Of a hundred wins, how many bring something to wear, and how many of those are the relic of the boss. */
export const findChances = (difficultyId) => {
  const relic = relicChance(difficultyId);
  return { any: 100 * (relic + (1 - relic) * FIND), relic: 100 * relic };
};
/** Probabilities per eligible repeat win, excluding optional fork bonuses. */
export function repeatDrops(floorId, difficultyId) {
  const { any, relic } = findChances(difficultyId);
  const chance = kind => dropChances(floorId, difficultyId, kind).find(r => r.id === 'legendary')?.pct ?? 0;
  return { any, relic, legendary: ((any - relic) * chance('find') + relic * chance('relic')) / 100 };
}

/** What a win brings: relic, find or nothing (null). */
export const rollFind = (rng, difficultyId) => (rng.chance(relicChance(difficultyId)) ? 'relic' : rng.chance(FIND) ? 'find' : null);
export const rollRarity = (rng, floorId, difficultyId, kind) => rng.weighted(dropChances(floorId, difficultyId, kind).map((r) => ({ ...r, weight: r.pct }))).id;
