import {
  BASE_EXP, BASE_GOLD, CLASSES, ITEM_TEMPLATES, REGIONS, RARITIES, Rng, SLOT_IDS,
  difficultyOf, floorOf, rollItem,
} from '@ascension/shared';

/** Rewards shrink for heroes far above the content, so farming easy floors stops paying (section 10.4). */
export function farmingFactor(heroLevel, floor, difficulty) {
  const over = heroLevel - (floor.level + difficulty.itemLevel) - 6;
  return over <= 0 ? 1 : Math.max(0.2, 1 - 0.07 * over);
}

function rollRarity(rng, luck, atLeast = 0) {
  return rng.weighted(RARITIES.map((r, i) => ({ id: r.id, weight: i < atLeast ? 0 : r.chance * (i === 0 ? 1 : 1 + luck) }))).id;
}

/**
 * Rewards for one hero (personal loot, section 3.3). A defeat pays half the EXP and Gold of the progress made and
 * nothing else.
 */
export function rollRewards({ hero, floorId, difficultyId, won, progress, performance, firstClear, seed }) {
  const rng = new Rng(seed);
  const floor = floorOf(floorId);
  const difficulty = difficultyOf(difficultyId);
  const farm = farmingFactor(hero.level, floor, difficulty);
  const worth = floor.reward * difficulty.reward;
  const mult = worth * farm * (won ? performance.score : 0.5 * progress);
  const out = {
    exp: Math.round(BASE_EXP * mult),
    gold: Math.round(BASE_GOLD * mult * rng.range(0.92, 1.08)),
    materials: {},
    items: [],
    reducedBy: Math.round((1 - farm) * 100),
  };
  if (!won) return out;

  const { prefix } = REGIONS[floor.region];
  const { weapon } = CLASSES[hero.classId];
  const level = floor.level + difficulty.itemLevel;
  const template = (slot = rng.pick(SLOT_IDS)) => `${prefix}.${slot === 'weapon' ? weapon : slot}`;
  const drop = (rarity, templateId) => out.items.push(rollItem(rng, { templateId, rarity, level }));
  const add = (id, n) => n > 0 && (out.materials[id] = (out.materials[id] ?? 0) + n);

  add('ember', Math.round(rng.range(2, 4) * difficulty.reward));
  if (floor.id > 5) add('resin', Math.round(rng.range(1, 2) * (1 + floor.id / 25) * difficulty.reward));
  if (floor.id > 10 && rng.chance(Math.min(1, 0.25 + floor.id / 80) * Math.min(1, difficulty.reward))) add('core', difficulty.reward >= 1.7 ? 2 : 1);

  const relic = Object.values(ITEM_TEMPLATES).find((t) => t.boss === floor.boss);
  if (relic && rng.chance(0.18 * (1 + difficulty.luck))) drop(rollRarity(rng, difficulty.luck, 2), relic.id);
  else if (rng.chance(0.85)) drop(rollRarity(rng, difficulty.luck), template());

  if (firstClear) {
    out.firstClearBonus = { exp: Math.round(BASE_EXP * worth), gold: Math.round(BASE_GOLD * worth) };
    out.exp += out.firstClearBonus.exp;
    out.gold += out.firstClearBonus.gold;
    if (floor.id % 5 === 0) add('core', floor.id > 50 ? 2 : 1);
    drop(rollRarity(rng, difficulty.luck, 2), template(floor.id % 2 ? 'weapon' : undefined));
  }
  return out;
}
