import { cardValues } from './cards.js';
import { applyCardStats } from './cardSkills.js';
import { BUFFS } from './buffs.js';
import { attackStat, modsOf, spellBonus, statsOf } from './build.js';
import { ATTRS, PER_POINT, spendStats, statPoints, statFactor, PATH_STATS, canPromote, jobBonus, totalAttrs } from './jobs.js';
import { MAX_CAST_GEAR, SKILLS, skillAt, spellTiming } from './skills.js';
import { SUPERIOR } from './superior.js';
import { CLASSES, CLASS_IDS } from './classes.js';
import { fightsOn } from './labyrinth.js';
import { BREAK, PARTY_LIMIT, leadOf, partyAttackBonus, recommendedParty } from './combat.js';
import { ENEMIES } from './foes.js';
import { TOP_FLOOR, difficultyOf, floorOf } from './floors.js';
import { ENHANCE_STEP, SLOTS, STATS, STAT_IDS, canEquip, itemStats } from './items.js';

export const CRIT_CAP = 75;
export const CRIT_DAMAGE = { soft: 350, hard: 500, perPercent: 4 };

export function critDamage(raw) {
  const { soft, hard, perPercent } = CRIT_DAMAGE;
  return Math.min(hard, Math.min(raw, soft) + Math.max(0, raw - soft) / perPercent);
}

/** Basic attack cycles per second. A multi-hit attack still takes one cycle. */
export function attackRate(classId, stats) {
  return 1 / spellTiming(skillAt(CLASSES[classId].basic), stats).dur;
}

const tidy = (s) => ({
  hp: Math.round(s.hp),
  mana: Math.round(s.mana),
  atk: Math.round(s.atk),
  matk: Math.round(s.matk),
  magicShare: s.magicShare,
  cooldown: s.cooldown ?? 0,
  castSpeed: s.castSpeed ?? 0,
  def: Math.round(s.def),
  crit: Math.min(CRIT_CAP, Math.round(s.crit * 10) / 10),
  critDmg: Math.round(critDamage(s.critDmg) * 10) / 10,
  // Buffs add to the original total, before diminishing returns.
  ...(s.critDmg > CRIT_DAMAGE.soft && { rawCritDmg: s.critDmg }),
  speed: Math.round(s.speed * 10) / 10,
  ...(s.attrs && { knack: s.knack, attrs: s.attrs }),
});
const hpFactor = a => 1 + PER_POINT.hp * (a?.str ?? 0) + PER_POINT.vitHp * (a?.vit ?? 0);
const manaFactor = a => 1 + .004 * (a?.int ?? 0);
/** What the attributes do for everyone. `knack` is what they add to the skills (for power and for the enemies). */
export function applyAttrs(s, a, knack) {
  s.hp *= hpFactor(a);
  s.def += PER_POINT.vitDef * a.vit;
  s.mana *= manaFactor(a);
  s.speed += 0.3 * a.agi;
  s.crit += 0.15 * a.luk;
  s.critDmg += 0.2 * a.luk + Math.max(0, s.crit - CRIT_CAP);
  s.knack = knack;
  s.attrs = a;
}
/** Always start at the permanent build (including dungeon boons), never at a rounded buffed value. */
export function combatStats(base, statuses, extraStrength = 0) {
  const added = Object.fromEntries(ATTRS.map(k => [k, 0]));
  added.str = extraStrength;
  let active = !!extraStrength;
  for (const [id, st] of statuses) {
    if (!BUFFS[id]) continue;
    active = true;
    for (const k of BUFFS[id].attrs) added[k] += st.value;
  }
  if (!active) return base;
  const attrs = Object.fromEntries(ATTRS.map(k => [k, (base.attrs?.[k] ?? 0) + added[k]]));
  // HP and mana are multiplicative. Speed, defense and critical bonuses are additive.
  const result = { ...base, critDmg: base.rawCritDmg ?? base.critDmg };
  applyAttrs(result, added, base.knack);
  result.attrs = attrs;
  result.hp = base.hp * hpFactor(attrs) / hpFactor(base.attrs);
  result.mana = base.mana * manaFactor(attrs) / manaFactor(base.attrs);
  return { ...base, ...tidy(result) };
}

/** Two parts into the first stat, one into the second. */
export function usualAttrs(classId, path, level, jobLevel, job) {
  const [a, b] = PATH_STATS[path];
  const s = spendStats(statPoints(level), [[a, 2], [b, 1]]);
  const free = jobBonus(classId, jobLevel, job);
  for (const k of ATTRS) s[k] += free[k];
  return s;
}
/** Job level counted through that a normal climb has in front of a floor. */
export const usualJobLevel = (f) => { const at = [[1, 1], [10, 11.5], [20, 20.5], [32, 30], [37, 39], [38, 41], [40, 43.5], [50, 52], [60, 57.5], [80, 65], [100, 70]]; const i = Math.max(1, at.findIndex(([k]) => f <= k)); const [[a, b], [c, d]] = [at[i - 1], at[i]]; return Math.round(b + ((d - b) * (f - a)) / (c - a)); };
function classStats(classId, level) {
  const { base, growth } = CLASSES[classId];
  const s = { ...base, cdr: 0 };
  for (const [k, per] of Object.entries(growth)) s[k] += per * (level - 1);
  s.matk = s.atk;
  return s;
}

/** For power estimates, average the basic attack and direct attacks. Actual hits use their own stat in skillOf. */
function attackKnack(classId, attrs, skills) {
  const { basic } = CLASSES[classId];
  let sum = statFactor(attrs, statsOf(basic));
  let count = 1;
  for (const id of skills) {
    if (id === basic || !SKILLS[id]?.power) continue;
    sum += statFactor(attrs, statsOf(id));
    count++;
  }
  return sum / count;
}

/** Final hero stats: class base + level growth + equipped items, then what passive skills and the powers of gear add. */
export function heroStats(hero) {
  const { classId, level, items = [], skills = {} } = hero;
  const cards = cardValues(items);
  const hasCards = Object.keys(cards).length > 0;
  const attrs = (hero.attrs || hasCards) && totalAttrs(hero);
  const s = classStats(classId, level);
  for (const item of items) for (const [k, v] of Object.entries(itemStats(item))) s[k] += v;
  const mods = modsOf(skills, items);
  s.cooldown = Math.min(.2, (mods.cooldown ?? 0) + s.cdr / 100);
  s.castSpeed = Math.min(MAX_CAST_GEAR, mods.castSpeed ?? 0);
  for (const k of ['hp', 'mana', 'def']) s[k] *= 1 + (mods[`${k}Pct`] ?? 0);
  for (const k of ['crit', 'critDmg', 'speed']) s[k] += mods[k] ?? 0;
  // Existing percentage bonuses are universal. Spell-specific training adds only to M.ATK.
  s.atk *= 1 + (mods.atkPct ?? 0) + (mods.physicalAtkPct ?? 0);
  s.matk *= 1 + (mods.atkPct ?? 0) + (mods.matkPct ?? 0);
  const basic = CLASSES[classId].basic;
  const attacks = [basic, ...Object.keys(skills).filter(id => skills[id] && id !== basic && SKILLS[id]?.power)];
  s.magicShare = attacks.filter(id => attackStat(SKILLS[id]) === 'matk').length / attacks.length;
  if (hasCards) applyCardStats(s, attrs, cards);
  if (attrs) applyAttrs(s, attrs, attackKnack(classId, attrs, attacks));
  return hasCards ? { ...tidy(s), cards } : tidy(s);
}

/** Share of damage removed by defense. Falls as the attacker's level rises. */
export const mitigation = (def, attackerLevel) => def / (def + 60 + 11 * attackerLevel);

export const critFactor = (s) => 1 + (s.crit / 100) * (s.critDmg / 100 - 1);

/** Offense is independent of health and defense so adding a tank never penalizes the group for its HP. */
export function offenseOf(s) {
  const magic = s.matk ?? s.atk;
  const share = s.magicShare ?? 0;
  const attack = (s.atk + (magic - s.atk) * share) * critFactor(s) + magic * spellBonus(magic) * share;
  // Only a fraction of combat time is spent waiting for skills or casting.
  const timing = 1 + .35 * (s.cooldown ?? 0) + .15 * (s.castSpeed ?? 0);
  return attack * timing * (s.knack ?? 1) * (0.6 + 0.4 * (s.speed / 100));
}

/** One number to compare builds: the geometric mean of damage output and staying power. */
export function powerOf(s) {
  const offense = offenseOf(s);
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
  const coreStats = STAT_IDS.filter(id => id !== 'cdr');
  for (const slot of Object.values(SLOTS)) {
    const main = { ...Object.values(slot.leans)[0] };
    if (main.atk) main.matk = main.atk;
    const share = (slot.id === 'weapon' ? 1 : have) * enhance * rarity;
    const spare = coreStats.filter((s) => !(s in main));
    for (const stat of coreStats) {
      const mult = main[stat] ?? (0.42 * subs) / spare.length;
      gear[stat] = (gear[stat] ?? 0) + (STATS[stat].base + STATS[stat].perLevel * gearLevel) * mult * share;
    }
  }
  const s = { hp: 0, mana: 0, atk: 0, matk: 0, magicShare: 0.6, cdr: 0, def: 0, crit: 0, critDmg: 0, speed: 0 };
  for (const id of CLASS_IDS) for (const [k, v] of Object.entries(classStats(id, floorId))) s[k] += v / CLASS_IDS.length;
  for (const [k, v] of Object.entries(gear)) s[k] += v;
  {
    const mean = Object.fromEntries(ATTRS.map((k) => [k, 0]));
    let knack = 0;
    const level = Math.min(100, floorId + Math.round(1.5 * Math.min(1, floorId / 10)));
    const jobs = Object.entries(SUPERIOR);
    const jobLevel = usualJobLevel(floorId);
    for (const [job, j] of jobs) {
      const a = usualAttrs(j.classId, j.path, level, jobLevel, canPromote({ level, jobLevel }) ? job : null);
      for (const k of ATTRS) mean[k] += a[k] / jobs.length;
      const path = CLASSES[j.classId].paths.find((p) => p.id === j.path);
      knack += attackKnack(j.classId, a, path.skills) / jobs.length;
    }
    applyAttrs(s, mean, knack);
  }
  const out = tidy(s);
  referenceCache.set(floorId, out);
  return out;
}

/** Hero power at which a floor is a fair fight. */
export function recommendedPower(floorId, difficultyId = 'normal') {
  const threat = Math.sqrt(difficultyHealth(floorId, difficultyId) * difficultyAttack(difficultyId));
  return Math.round(powerOf(referenceHero(floorId)) * threat / 10) * 10;
}

const PARTY_LEVEL_TOLERANCE = 3;
const overlevel = (floor, level) => Math.min(1, (level - floor) / 20);

/** Snapshot once on entry. Only base levels set monster level. Power softens the
 * climb for heroes who have outlevelled their equipment. Floor rewards stay fixed. */
export function dungeonScale(floorId, party) {
  const floor = floorOf(floorId).level;
  const average = Math.round(party.reduce((sum, h) => sum + h.level, 0) / party.length);
  const level = Math.max(floor, Math.min(TOP_FLOOR, average));
  const mixed = party.some(h => Math.abs(h.level - average) > PARTY_LEVEL_TOLERANCE);
  // Keep ordinary climbs close to the authored encounter. Blend toward the
  // party's relative strength over the first twenty levels above the floor.
  const gap = overlevel(floor, level);
  let solo = null;
  let relative = 0;
  let veteran = 1;
  let surplus = 0;
  for (const h of party) {
    const ref = referenceHero(h.level);
    // Include available swaps so entering without armor cannot lower the encounter's scaling.
    const ratio = (h.loadoutPower ?? h.power ?? powerOf(h.stats)) / powerOf(ref);
    // Only count exceptional damage builds. The party preview sends the same
    // offensive rating as the server computes from all valid loadouts on entry.
    const offense = h.offense ?? (h.stats && offenseOf(h.stats));
    if (offense) surplus += Math.min(5, Math.max(0, offense / offenseOf(ref) - 1.5));
    const strength = Math.min(1.4, Math.max(0.35, Math.sqrt(ratio)));
    relative += strength;
    // Low-level guests cannot reduce HP or attack below the highest hero's solo encounter.
    if (mixed && h.level > level) {
      const tuning = 1 + overlevel(floor, h.level) * (strength - 1);
      if (!solo || h.level > solo.level || (h.level === solo.level && tuning > solo.tuning)) {
        solo = { level: h.level, tuning };
      }
    }
    // The strongest overlevelled member retains advanced skills and crits.
    // Bringing extra beginners must not turn those into a one-shot clear.
    const excess = Math.max(0, h.level - level - PARTY_LEVEL_TOLERANCE);
    veteran = Math.max(veteran, 1 + excess / 30 * Math.min(1, ratio));
  }
  // Only bosses get extra endurance. Spread it across the expected party
  // so one well-geared hero cannot set the multiplier for the entire group.
  const bossHealth = 1 + endurance(floorId) * surplus / Math.max(party.length, recommendedParty(floorId));
  return { level, mixed, solo, veteran, bossHealth, tuning: 1 + gap * (relative / party.length - 1) };
}

/** 0 on the first floor, 1 on the last, rising faster at the start for a smaller `bend`. */
const climb = (floorId, bend = 1) => ((floorId - 1) / (TOP_FLOOR - 1)) ** bend;
/** Evasion against physical attacks. Effective DEX includes job bonuses. */
export const SURE_HIT_DEX = 99;
export const enemyEvasion = (floorId, boss) => boss ? 0.025 + 0.125 * climb(floorId) : 0.01 + 0.09 * climb(floorId);
export const missChance = (attrs, evasion) => evasion * Math.max(0, 1 - (attrs?.dex ?? 0) / SURE_HIT_DEX);

/** Damage per second of a steady player before critical hits, as a multiple of attack. Measured by server/scripts/balance.mjs. */
export const steadyDps = (floorId) => 1.9 + 3.2 * climb(floorId, 0.4) + 5.8 * climb(floorId, 1.9);
/** Share of the reference hero's HP lost to a normal blow. */
export const blowShare = (floorId) => 0.17 + 0.24 * climb(floorId, 0.6);
/** How much more everyone does for every further hero in the fight, because their skills meet each other's effects (see effects.js). */
const TOGETHER = 0.03;

export const ENDGAME_FLOOR = 81;

// Build up to nearly half of the extra endurance in the four-hero regions, then
// apply the full increase when the recommended party grows to five.
function endurance(floorId) {
  if (floorId >= ENDGAME_FLOOR) return 1;
  const t = Math.max(0, (floorId - 60) / (ENDGAME_FLOOR - 1 - 60));
  return 0.48 * t * t;
}

// Leave the opening and all dodge timings alone. The shortage is fixed at
// spawn so a knockout never starts a chain of harder hits for the survivors.
export const PRESSURE_START = 60;
export const PRESSURE_PEAK = 360;
export function bossPressure(floorId, size) {
  const missing = Math.max(0, recommendedParty(floorId) - size);
  const depth = Math.min(1, Math.max(0, (floorId - 60) / (ENDGAME_FLOOR - 60)));
  return (missing / 2) ** 3 * depth;
}

export function pressureBonus(pressure, seconds) {
  const ramp = Math.max(0, Math.min(1, (seconds - PRESSURE_START) / (PRESSURE_PEAK - PRESSURE_START)));
  return pressure * ramp ** 1.5;
}

// A party can still lose heroes to missed dodges, but losing one early on
// Legendary should not leave the survivors fighting for half an hour.
const difficultyAttack = id => 1 + (difficultyOf(id).strength - 1) * 0.25;

/** Legendary adds 84% HP early and 28% once the five-hero encounters begin.
 * The same multiplier applies to waves, bosses and the Tower preview. */
export function difficultyHealth(floorId, difficultyId) {
  return 1 + (difficultyOf(difficultyId).strength - 1) * (0.24 - 0.16 * endurance(floorId));
}

/** Boss HP in seconds of reference DPS. Measured rotations take longer because
 * of movement, defense and mana. Aim for 5-8 minutes of boss combat from 81. */
export function bossSeconds(floorId) {
  // Reference DPS already grows sharply, so taper the extra HP toward the top.
  const late = Math.max(0, (floorId - ENDGAME_FLOOR) / (TOP_FLOOR - ENDGAME_FLOOR));
  // Leave the payoff of choosing a suitable weapon intact. Budget for prepared
  // groups by depth, independently of which imprints the party actually owns.
  const preparation = 1 + 0.45 * endurance(floorId);
  // Reserve part of the existing health budget for the last stand. Ease into
  // each tier so max HP keeps growing as the floor level rises.
  const ramp = (start, span = 4) => Math.max(0, Math.min(1, (floorId - start) / span));
  const reserve = .05 * (1 + ramp(17) + ramp(47) + ramp(77)) + .1 * ramp(93, 6) + .052 * ramp(90, 10);
  return (40 + 50 * climb(floorId, 0.6)) / (1 + reserve) * (1 + endurance(floorId) * (1.8 - 0.47 * late)) * preparation;
}

/** Early bosses have fewer rooms and little protection from eight simultaneous
 * openers. Aim for a 2-3 minute full run on Normal in the early regions. */
function groupHealth(floorId, level, partySize, boss) {
  const group = ((partySize - 1) / (PARTY_LIMIT - 1)) ** 2;
  const early = Math.min(1, Math.max(0, (80 - floorId) / 55));
  const gap = (level - floorId) / (TOP_FLOOR - 1);
  if (!boss) return 1 + group * (0.35 * early + 1.1 * gap);
  const rooms = fightsOn(floorId);
  const opening = Math.max(0, (10 - floorId) / 9);
  // Three long waves already take a substantial share of the later dungeons.
  const extra = rooms === 3 ? 1.35 * early + 0.45 * gap - 0.15 * (1 - early)
    : (1.35 * early + (1.25 + 1.6 * opening) * gap) * (rooms === 1 ? 1.2 : 1);
  // Extra heroes improve buff coverage and damage uptime. Use the final party
  // size throughout the ramp so adding the fifth recommended hero causes no HP dip.
  const recommended = recommendedParty(TOP_FLOOR);
  const surplus = Math.max(0, partySize - recommended) / (PARTY_LIMIT - recommended);
  // The final boss has no preceding waves and already gets the full group
  // multiplier above. A second large premium makes eight-hero clears drag.
  const premium = rooms === 0 ? 0.08 : 0.22;
  return (1 + group * extra) * (1 + premium * endurance(floorId) * surplus);
}

/**
 * Enemy stats. HP is set for the recommended party. A smaller one only lacks what they would do for each other; a larger one raises it.
 * Extra HP tapers as the base fight gets longer. Threat comes mostly from harder hits.
 */
export function foeStats(enemyId, floorId, difficultyId, partySize = 1, scale = {}) {
  const e = ENEMIES[enemyId];
  const { level = floorOf(floorId).level, tuning = 1, veteran = 1 } = scale;
  const ref = referenceHero(level);
  // Keep each floor's patterns and pacing. Higher-level parties have stronger rotations.
  const pace = steadyDps(floorId) + 0.35 * (steadyDps(level) - steadyDps(floorId));
  const dps = ref.atk * ref.knack * critFactor(ref) * pace * tuning * veteran;
  const heads = Math.max(partySize, recommendedParty(floorId));
  const boss = e.rank === 'boss';
  const progress = climb(floorId);
  // New heroes recover slowly between basic attacks. Late bosses face much faster builds.
  const bossHealth = (0.68 + 0.36 * progress) * (scale.bossHealth ?? 1);
  const seconds = boss ? bossSeconds(floorId) * e.hp * (1 + TOGETHER * (partySize - 1)) : 4.2 * e.hp;
  const harder = difficultyAttack(difficultyId);
  const health = difficultyHealth(floorId, difficultyId);
  const minimum = scale.solo && foeStats(enemyId, floorId, difficultyId, 1, scale.solo);
  const hp = Math.round(dps * seconds * (boss ? heads * bossHealth : 1 + (heads - 1) * 0.5) * health * groupHealth(floorId, level, partySize, boss));
  const atk = ((blowShare(floorId) * ref.hp) / (1 - mitigation(ref.def, level))) * tuning * harder * (1 + partyAttackBonus(partySize));
  return {
    hp: Math.max(hp, minimum?.hp ?? 0),
    pressure: boss ? bossPressure(floorId, partySize) : 0,
    // Large groups otherwise keep the late bosses staggered for almost half the fight.
    poiseMax: boss ? BREAK.max * (1 + 0.55 * (partySize - 1)) * (1 + 0.2 * endurance(floorId)) : 26,
    armor: boss ? Math.round(level * climb(level)) : 0,
    evasion: enemyEvasion(level, boss),
    /** Damage of a blow with dmg 1, before the hero's defense. */
    atk: Math.max(atk, minimum?.atk ?? 0),
    speed: e.speed * (0.95 + 0.25 * ((floorId - 1) / 99)),
    level,
    lead: leadOf(floorId),
  };
}

