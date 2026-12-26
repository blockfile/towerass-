/** A hero's whole climb without the fighting: every floor cleared once or twice, loot worn, spares sold, gear enhanced. */
import { CLASSES, REGIONS, Rng, SLOT_IDS, enhanceChance, enhanceCost, gainExp, heroStats, powerOf, rollItem, salvageYield, sellValue } from '@ascension/shared';
import { rollRewards } from '../src/game/loot.js';

const cache = new Map();
/** Heroes as they stand in front of each floor: index = floor. `extra` is the chance of running a floor a second time. */
export function career(classId, seed, extra = 0.35) {
  const key = `${classId}.${seed}.${extra}`;
  if (cache.has(key)) return cache.get(key);
  const rng = new Rng(seed * 7919 + 13);
  const { weapon } = CLASSES[classId];
  let hero = { level: 1, exp: 0 };
  let gold = 60;
  const bag = { ember: 2, resin: 0, core: 0 };
  const worn = { weapon: rollItem(rng, { templateId: `${REGIONS.entrance.prefix}.${weapon}`, rarity: 'common', level: 1 }) };
  const statsNow = () => heroStats({ classId, level: hero.level, items: Object.values(worn) });
  const log = [];
  for (let floor = 1; floor <= 100; floor++) {
    log[floor] = { classId, level: hero.level, stats: statsNow(), enhance: Math.round(Object.values(worn).reduce((s, i) => s + i.enhance, 0) / SLOT_IDS.length), gold };
    for (let run = 0; run < (rng.chance(extra) ? 2 : 1); run++) {
      const r = rollRewards({ hero: { classId, level: hero.level }, floorId: floor, difficultyId: 'normal', won: true, progress: 1, performance: { score: 1.05 }, firstClear: run === 0, seed: rng.int(0, 2 ** 31) });
      hero = gainExp(hero, r.exp);
      gold += r.gold;
      for (const [k, n] of Object.entries(r.materials)) bag[k] += n;
      for (const item of r.items) {
        const old = worn[item.slot];
        const before = powerOf(statsNow());
        worn[item.slot] = item;
        let out = old;
        // Judge a new piece by what it will be once it has been enhanced a little.
        const fresh = { ...item, enhance: Math.max(0, (old?.enhance ?? 0) - 3) };
        if (old && powerOf(heroStats({ classId, level: hero.level, items: Object.values({ ...worn, [item.slot]: fresh }) })) < before) {
          worn[item.slot] = old;
          out = item;
        }
        if (!out) continue;
        if (rng.chance(0.5)) gold += sellValue(out);
        else for (const [k, n] of Object.entries(salvageYield(out))) bag[k] += n;
      }
    }
    // Spend on whatever is cheapest to improve, weapon first.
    for (let tries = 0; tries < 60; tries++) {
      const next = Object.values(worn).map((item) => ({ item, cost: enhanceCost(item) }))
        .filter(({ cost }) => cost && cost.gold <= gold && Object.entries(cost.materials).every(([k, n]) => bag[k] >= n))
        .sort((a, b) => a.cost.gold * (a.item.slot === 'weapon' ? 0.4 : 1) - b.cost.gold * (b.item.slot === 'weapon' ? 0.4 : 1))[0];
      if (!next) break;
      gold -= next.cost.gold;
      for (const [k, n] of Object.entries(next.cost.materials)) bag[k] -= n;
      if (rng.chance(enhanceChance(next.item))) Object.assign(next.item, { enhance: next.item.enhance + 1, failStreak: 0 });
      else next.item.failStreak += 1;
    }
  }
  cache.set(key, log);
  return log;
}
