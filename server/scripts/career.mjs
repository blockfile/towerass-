/**
 * A hero's whole climb without the fighting: every floor cleared once or twice, loot worn, the best spare of each slot kept,
 * gear enhanced with sense, skill points spent on one path. Usage: node scripts/career.mjs [class:path ...]
 * `node scripts/career.mjs levels` compares the level a find needs with the lowest a hero can have when they find it.
 */
import { FIRST_JOB, PATH_STATS, SKILL_SLOTS, SKILLS, SUPERIOR, canEquip, canPromote, gainJobExp, jobReward, spendStats, statPoints, CLASSES, CLASS_IDS, DIFFICULTIES, FLOORS, Rng, SAFE_ENHANCE, SLOT_IDS, enhanceCost, enhanceOdds, enhanceResult, gainExp, heroStats, levelNeeded, newSkills, newSlots, powerOf, recommendedPower, rollItem, salvageYield, sellValue, spendPoints } from '@ascension/shared';
import { rollRewards } from '../src/game/loot.js';

/** 'mage:rime' or just 'mage', which means the first path. */
export function readBuild(text) {
  const [classId, path = CLASSES[classId]?.paths[0].id] = text.split(':');
  if (!CLASSES[classId]?.paths.some((p) => p.id === path)) throw new Error(`There is no ${text}. Try one of: ${ALL_BUILDS.join(' ')}`);
  return { classId, path };
}
export const ALL_BUILDS = CLASS_IDS.flatMap((c) => CLASSES[c].paths.map((p) => `${c}:${p.id}`));

/** What a break takes away, in steps of enhancement the piece would still have had: more for one that stays for long. */
const FUTURE = { common: 0.5, uncommon: 0.7, rare: 1, epic: 2, legendary: 3 };
/** What being whole is worth, in the same steps: the first failure cannot break it. */
const WHOLE = 0.4;

const cache = new Map();
/** Heroes as they stand in front of each floor: index = floor. `extra` is the chance of running a floor a second time. */
export function career(build, seed, extra = 0.35) {
  const key = `${build}.${seed}.${extra}`;
  if (cache.has(key)) return cache.get(key);
  const { classId, path } = readBuild(build);
  const rng = new Rng(seed * 7919 + 13);
  // The forge has its own luck, so that a change there leaves the finds as they were.
  const luck = new Rng(seed * 104729 + 7);
  const { weapon } = CLASSES[classId];
  const progress = {};
  let hero = { level: 1, exp: 0, job: null, jobLevel: 1, jobExp: 0 };
  const job = Object.values(SUPERIOR).find((j) => j.path === path);
  const [primary, secondary] = PATH_STATS[path];
  let kit = { skills: newSkills(classId), slots: newSlots(classId) };
  let gold = 60;
  const bag = { ember: 2, resin: 0, core: 0 };
  const worn = { weapon: rollItem(rng, { templateId: `en.${weapon}`, rarity: 'common', level: 1 }) };
  const spares = [];
  const statsOf = (items) => heroStats({ ...hero, classId, items: Object.values(items), skills: kit.skills });
  const powerWith = (item) => powerOf(statsOf({ ...worn, [item.slot]: item }));
  /** A piece as it will be once it has been worked on a little, in the place of `old`. For a broken one there is more to spend. */
  const soon = (item, old) => {
    const aim = old?.flaw === 'broken' ? Math.max(SAFE_ENHANCE, old.enhance - 2) : (old?.enhance ?? 0) - 3;
    return { ...item, enhance: item.flaw === 'broken' ? item.enhance : Math.max(item.enhance, aim) };
  };
  const drop = (item) => {
    if (rng.chance(0.5)) gold += sellValue(item);
    else for (const [k, n] of Object.entries(salvageYield(item))) bag[k] += n;
  };
  const log = [];
  for (let floor = 1; floor <= 100; floor++) {
    if (!hero.job && canPromote(hero)) {
      hero.job = job.id;
      Object.assign(hero, gainJobExp({ ...hero, jobLevel: FIRST_JOB + 1 }, 0));
      kit.skills = { ...kit.skills, [job.craft]: 1 };
    }
    hero.attrs = spendStats(statPoints(hero.level), [[primary, 2], [secondary, 1]]);
    kit = spendPoints({ classId, ...hero, progress, skills: kit.skills }, path);
    if (hero.job) {
      const order = [SKILLS[job.chain].of, job.answer.skill, job.craft, job.master, ...kit.slots];
      kit.slots = [...new Set(order)].filter((id) => kit.skills[id] && id !== CLASSES[classId].basic).slice(0, SKILL_SLOTS);
    }
    log[floor] = { classId, ...hero, ...kit, stats: statsOf(worn), gear: Object.values(worn), enhance: Math.round(Object.values(worn).reduce((s, i) => s + i.enhance, 0) / SLOT_IDS.length), gold };
    for (let run = 0; run < (rng.chance(extra) ? 2 : 1); run++) {
      const r = rollRewards({ hero: { classId, level: hero.level }, floorId: floor, difficultyId: 'normal', won: true, progress: 1, performance: { score: 1.05 }, firstClear: run === 0, seed: rng.int(0, 2 ** 31) });
      hero = { ...hero, ...gainJobExp(hero, jobReward(r.exp, floor, true).jobExp), ...gainExp(hero, r.exp) };
      gold += r.gold;
      for (const [k, n] of Object.entries(r.materials)) bag[k] += n;
      for (const item of r.items) {
        if (!canEquip(weapon, item)) { drop(item); continue; }
        const old = worn[item.slot];
        const better = !old || powerWith(soon(item, old)) >= powerOf(statsOf(worn));
        if (better) worn[item.slot] = item;
        const out = better ? old : item;
        if (!out) continue;
        const kept = spares.findIndex((s) => s.slot === out.slot);
        const worth = (i) => powerWith({ ...i, enhance: Math.max(SAFE_ENHANCE, i.enhance) });
        if (out.flaw === 'broken') drop(out);
        else if (kept < 0) spares.push(out);
        else if (worth(out) > worth(spares[kept])) drop(spares.splice(kept, 1, out)[0]);
        else drop(out);
      }
    }
    progress[floor] = 1;
    // A spare takes the place of a broken piece as soon as it would be the better one.
    for (const spare of [...spares]) {
      const old = worn[spare.slot];
      if (old?.flaw !== 'broken' || powerWith(soon(spare, old)) <= powerOf(statsOf(worn))) continue;
      worn[spare.slot] = spare;
      spares.splice(spares.indexOf(spare), 1);
      drop(old);
    }
    // Every try goes where it brings the most power for its Gold, once what a fall and a break cost is taken off.
    for (let tries = 0; tries < 60; tries++) {
      const now = powerOf(statsOf(worn));
      const next = Object.values(worn).map((item) => ({ item, cost: enhanceCost(item) }))
        .filter(({ cost }) => cost && cost.gold <= gold && Object.entries(cost.materials).every(([k, n]) => bag[k] >= n))
        .map(({ item, cost }) => {
          const odds = enhanceOdds(item);
          const steps = odds.up - odds.back * (item.flaw ? 1 : 1 + WHOLE) - odds.break * FUTURE[item.rarity];
          return { item, cost, gain: (steps * (powerWith({ ...item, enhance: item.enhance + 1 }) - now)) / cost.gold };
        })
        .filter(({ gain }) => gain > 0)
        .sort((a, b) => b.gain - a.gain)[0];
      if (!next) break;
      gold -= next.cost.gold;
      for (const [k, n] of Object.entries(next.cost.materials)) bag[k] -= n;
      const { enhance, flaw } = enhanceResult(next.item, 100 * luck.next());
      Object.assign(next.item, { enhance, flaw });
    }
  }
  cache.set(key, log);
  return log;
}

/**
 * The fastest way to every floor and difficulty: each floor won once, with the worst mark, and all difficulties of one floor in
 * a row. [{ floorId, difficultyId, level: of the find, has: hero level right after the win, needs }]
 */
export function hurry() {
  const win = (hero, floorId, difficultyId) => gainExp(hero, rollRewards({ hero: { classId: 'mage', level: hero.level }, floorId, difficultyId, won: true, progress: 1, performance: { score: 0.85 }, firstClear: true, seed: 1 }).exp);
  const out = [];
  let hero = { level: 1, exp: 0 };
  for (const { id: floorId, level: floorLevel } of FLOORS) {
    let there = hero;
    for (const { id: difficultyId, itemLevel } of DIFFICULTIES) {
      there = win(there, floorId, difficultyId);
      const level = floorLevel + itemLevel;
      out.push({ floorId, difficultyId, level, has: there.level, needs: levelNeeded({ level }) });
    }
    hero = win(hero, floorId, 'normal');
  }
  return out;
}

if (process.argv[1]?.endsWith('career.mjs') && process.argv[2] === 'levels') {
  for (const { floorId, difficultyId, level, has, needs } of hurry()) {
    if (floorId <= 5 || floorId % 10 === 0) console.log(`floor ${String(floorId).padStart(3)} ${difficultyId.padEnd(10)} item level ${String(level).padStart(3)}  needs ${String(needs).padStart(3)}  has ${String(has).padStart(3)}${has < needs ? '  TOO HIGH' : ''}`);
  }
} else if (process.argv[1]?.endsWith('career.mjs')) {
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
