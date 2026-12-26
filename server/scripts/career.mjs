/**
 * A hero's whole climb without the fighting: every floor cleared once or twice, loot worn, spares sold, gear enhanced,
 * skill points spent on one path. Usage: node scripts/career.mjs [class:path ...]
 */
import { CLASSES, CLASS_IDS, REGIONS, Rng, SLOT_IDS, enhanceChance, enhanceCost, gainExp, heroStats, newSkills, newSlots, powerOf, recommendedPower, rollItem, salvageYield, sellValue, spendPoints } from '@ascension/shared';
import { rollRewards } from '../src/game/loot.js';

/** 'mage:rime' or just 'mage', which means the first path. */
export function readBuild(text) {
  const [classId, path = CLASSES[classId]?.paths[0].id] = text.split(':');
  if (!CLASSES[classId]?.paths.some((p) => p.id === path)) throw new Error(`There is no ${text}. Try one of: ${ALL_BUILDS.join(' ')}`);
  return { classId, path };
}
export const ALL_BUILDS = CLASS_IDS.flatMap((c) => CLASSES[c].paths.map((p) => `${c}:${p.id}`));

const cache = new Map();
/** Heroes as they stand in front of each floor: index = floor. `extra` is the chance of running a floor a second time. */
export function career(build, seed, extra = 0.35) {
  const key = `${build}.${seed}.${extra}`;
  if (cache.has(key)) return cache.get(key);
  const { classId, path } = readBuild(build);
  const rng = new Rng(seed * 7919 + 13);
  const { weapon } = CLASSES[classId];
  const progress = {};
  let hero = { level: 1, exp: 0 };
  let kit = { skills: newSkills(classId), slots: newSlots(classId) };
  let gold = 60;
  const bag = { ember: 2, resin: 0, core: 0 };
  const worn = { weapon: rollItem(rng, { templateId: `${REGIONS.entrance.prefix}.${weapon}`, rarity: 'common', level: 1 }) };
  const statsOf = (items) => heroStats({ classId, level: hero.level, items: Object.values(items), skills: kit.skills });
  const log = [];
  for (let floor = 1; floor <= 100; floor++) {
    // Fresh slots every time, so that the sixth key holds the best skill of the other path.
    kit = spendPoints({ classId, level: hero.level, progress, skills: kit.skills }, path);
    log[floor] = { classId, level: hero.level, ...kit, stats: statsOf(worn), enhance: Math.round(Object.values(worn).reduce((s, i) => s + i.enhance, 0) / SLOT_IDS.length), gold };
    for (let run = 0; run < (rng.chance(extra) ? 2 : 1); run++) {
      const r = rollRewards({ hero: { classId, level: hero.level }, floorId: floor, difficultyId: 'normal', won: true, progress: 1, performance: { score: 1.05 }, firstClear: run === 0, seed: rng.int(0, 2 ** 31) });
      hero = gainExp(hero, r.exp);
      gold += r.gold;
      for (const [k, n] of Object.entries(r.materials)) bag[k] += n;
      for (const item of r.items) {
        const old = worn[item.slot];
        const before = powerOf(statsOf(worn));
        worn[item.slot] = item;
        let out = old;
        // Judge a new piece by what it will be once it has been enhanced a little.
        const fresh = { ...item, enhance: Math.max(0, (old?.enhance ?? 0) - 3) };
        if (old && powerOf(statsOf({ ...worn, [item.slot]: fresh })) < before) {
          worn[item.slot] = old;
          out = item;
        }
        if (!out) continue;
        if (rng.chance(0.5)) gold += sellValue(out);
        else for (const [k, n] of Object.entries(salvageYield(out))) bag[k] += n;
      }
    }
    progress[floor] = 1;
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

if (process.argv[1]?.endsWith('career.mjs')) {
  const builds = process.argv.slice(2).length ? process.argv.slice(2) : ALL_BUILDS;
  for (const build of builds) {
    console.log(build);
    for (const floor of [1, 3, 5, 10, 15, 20, 30, 40, 60, 80, 100]) {
      const h = career(build, 1)[floor];
      const kit = h.slots.map((id) => `${id} ${h.skills[id]}`).join(', ');
      console.log(`  floor ${String(floor).padStart(3)}  level ${String(h.level).padStart(3)}  power ${String(powerOf(h.stats)).padStart(5)} of ${String(recommendedPower(floor)).padEnd(5)}  +${h.enhance}  ${kit}`);
    }
  }
}
