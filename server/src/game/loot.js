import {
  PUZZLE_GOLD, SIGNS, JAR, BASE_EXP, BASE_GOLD, CLASSES, Rng,
  KEEPER_GEAR_RATE, SECRET_KEEPERS, VARIANT_HUNTS,
  cardChance, difficultyOf, farmingFactor, floorOf, forgeDrops, lootOf, relicOf, rollFind, makeItem, rollRarity,
} from '@ascension/shared';

/**
 * Rewards for one hero (personal loot, section 3.3). A defeat pays half the EXP and Gold of the progress made and
 * nothing else.
 */
export function rollRewards({ hero, floorId, difficultyId, won, progress, performance, firstClear, seed, defeated = [], finds: signs = [], share = 1 }) {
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
    cards: [],
    reducedBy: Math.round((1 - farm) * 100),
  };
  if (!won) return out;

  // Independent personal dice keep existing gold, gear and crafting drops stable across settlement retries.
  const cardRng = new Rng(seed ^ 0x5cd85243);
  // Ordinary kills and previously saved outcomes store just the species ID.
  // Keep one draw per kill in the original order, including starred leaders.
  for (const kill of defeated) {
    const id = typeof kill === 'string' ? kill : kill.enemyId;
    if (cardRng.chance(cardChance(id, difficultyId, kill.rareLeader))) out.cards.push(id);
  }

  const { classId } = hero;
  const level = floor.level + difficulty.itemLevel;
  const finds = lootOf(floorId);
  // Roll a slot first. All weapon types share one slot so armor and accessory
  // odds stay the same. Only the guaranteed first-clear gift targets the hero.
  const pools = [...Map.groupBy(finds, t => t.slot).values()];
  const ordinary = () => {
    const pool = rng.pick(pools);
    return pool.length === 1 ? pool[0] : rng.pick(pool);
  };
  /** `kind`: find, relic or first, see drops.js in the shared rules. */
  const drop = (kind, template) => out.items.push(makeItem({ templateId: template.id, rarity: rollRarity(rng, floorId, difficultyId, kind), level }));
  const add = (id, n) => n > 0 && (out.materials[id] = (out.materials[id] ?? 0) + n);

  const drops = forgeDrops(floorId, difficultyId);
  add('ember', Math.round(rng.range(...drops.ember)));
  if (drops.resin) add('resin', Math.round(rng.range(...drops.resin)));
  if (drops.coreChance && rng.chance(drops.coreChance)) add('core', drops.coreCount);

  const purse = signs.includes('purse') ? share : 0;
  const jars = Math.max(0, signs.filter(id => id === 'jar').length - Number(signs.includes('merchant')));
  const bonuses = {
    courier: .12, snare: .1, battery: .15,
    puzzle: PUZZLE_GOLD / 100, cache: .15, vault: .35, rescue: .10, defense: .10, banner: .10, resonance: .15,
    treasure: .20, shrine: .25, mimic: .30, hunter: .40, variant: .25, hidden: .40,
  };
  const extra = Object.entries(bonuses).reduce((sum, [key, value]) => sum + (signs.includes(key) ? value : 0), 0);
  out.gold += Math.round(out.gold * (purse * SIGNS.purse.gold + jars * JAR.gold + extra));
  const embers = ['vault', 'shrine', 'merchant'].filter(key => signs.includes(key)).length * .5;
  add('ember', Math.round(out.materials.ember * (purse * SIGNS.purse.ember + embers)));
  if (signs.includes('salvage')) add('ember', Math.max(1, Math.round(out.materials.ember * .25)));

  add('ember', signs.filter(id => /^rarePack\d+$/.test(id)).length);

  // A relic comes in place of an ordinary find.
  const found = rollFind(rng, difficultyId);
  if (found) drop(found, found === 'relic' ? relicOf(floor.boss) : ordinary());

  if (signs.includes('crown') && rng.chance(SIGNS.crown.loot * share)) drop('find', ordinary());
  if (firstClear) {
    out.firstClearBonus = { exp: Math.round(BASE_EXP * worth), gold: Math.round(BASE_GOLD * worth) };
    out.exp += out.firstClearBonus.exp;
    out.gold += out.firstClearBonus.gold;
    add('core', drops.firstCores);
    // The first clear always gives a Rare piece or better: the weapon where the floor has one.
    drop('first', finds.find(t => t.weapon === CLASSES[classId].weapon) ?? ordinary());
  }
  // The optional timed board adds one regular piece after all ordinary rolls.
  if (signs.includes('cacheGear')) drop('find', ordinary());
  // Side hunts only pay after the named visitor dies and the party clears the
  // floor. Their independent stream cannot displace an ordinary or first drop.
  const hunt = new Rng(seed ^ 0x568bf221);
  const variant = VARIANT_HUNTS[floorId];
  if (variant && signs.includes('variant') && hunt.chance(cardChance(variant.id, difficultyId))) out.cards.push(variant.id);
  const keeper = SECRET_KEEPERS[floorId];
  if (keeper && signs.includes('hidden') && hunt.chance(KEEPER_GEAR_RATE)) {
    const rarity = rollRarity(hunt, floorId, difficultyId, 'first');
    out.items.push(makeItem({ templateId: keeper.gear, level, rarity }));
  }
  return out;
}
