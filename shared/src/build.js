/**
 * What a hero has learned. Stored on the hero as
 *   skills { [skillId]: level }   the basic attack and the starter skill are always there
 *   castRanks  optional lower ranks for prepared spells, keyed by skill ID
 *   slots  up to SKILL_SLOTS learned active skills, in the order of their keys, and null for a key left empty
 */
import { CLASSES, MAX_LEVEL, PATH_LEVELS } from './classes.js';
import { modsOfItem } from './items.js';
import { SKILLS, skillAt } from './skills.js';
import { ADVANCED } from './advanced.js';
import { SUPERIOR } from './superior.js';
import { WAYS, WAY_LEVEL, LOANS, LOAN_LEVELS, LOAN_PRICE, lent } from './weave.js';
import { FIRST_JOB, JOB_MAX, BASIC_STATS, statFactor, HELP_SHARE } from './jobs.js';

export const SKILL_SLOTS = 8;
/** The guardian of each region teaches two more points, once. */
export const GUARDIAN_FLOORS = [5, 10, 20, 30, 40, 50, 75, 100];

/** Skill level each step of a path asks of the active skill before it. */
const NEEDS = [0, 1, 1, 1, 1, 1, 1];
const place = Object.create(null);
const chainRoot = Object.create(null);
for (const c of Object.values(CLASSES)) {
  place[c.basic] = { classId: c.id, path: null, step: -1, opens: 1, needs: null };
  for (const p of c.paths) p.skills.forEach((id, i) => {
    const before = p.skills.slice(0, i).reverse().find((x) => SKILLS[x].kind !== 'passive');
    place[id] = { classId: c.id, path: p.id, step: i, opens: PATH_LEVELS[i], needs: before ? { id: before, level: NEEDS[i] } : null };
  });
}
// Fury builds on sphere control. Require both trained ranks even for a restored save.
place.fury.needs = { id: 'throwSphere', level: 3 };
place.asuraStrike.needs = { id: 'fury', level: 3 };
place.asuraStrike.also = place.fury.needs;
export function missingSkill(skills, id) {
  const at = place[id];
  return [at?.needs, at?.also].find(req => req && (skills[req.id] ?? 0) < req.level);
}
for (const [job, j] of Object.entries(SUPERIOR)) {
  const row = (id, opens, needs = null) => { place[id] = { classId: j.classId, path: j.path, job, step: 9, opens, needs }; };
  row(j.craft, FIRST_JOB + 1);
  row(j.chain, FIRST_JOB + 5, { id: SKILLS[j.chain].of, level: 5 });
  row(j.master, FIRST_JOB + 15, { id: j.craft, level: 5 });
  for (const { id, opens, requires } of ADVANCED[job]) row(id, opens, requires && { id: requires, level: 1 });
  for (const step of SKILLS[j.chain].steps) chainRoot[step] = SKILLS[j.chain].of;
  for (const [w, root] of WAYS[job]) row(w, WAY_LEVEL, { id: root, level: 5 });
}
for (const id of Object.keys(LOANS)) place[lent(id)] = { classId: 'any', path: place[id].path, lent: true, opens: 20, needs: null };
const sourceClass = (id) => place[SKILLS[id].lent ?? chainRoot[id] ?? id].classId;
/** A perfect answer can change an attack's element and delivery. Loans keep the original class. */
export function statsOf(id, s = SKILLS[id]) {
  if (s.stats) return s.stats;
  const classId = sourceClass(id);
  // A mage's ice blade and hammer are spells. Poison darts and clouds use the assassin's ranged training.
  if (classId === 'mage' || classId === 'necromancer') return ['int'];
  if (classId === 'archer') return ['dex'];
  if (s.element === 'poison') return ['dex'];
  if (s.element === 'blade' || s.element === 'blunt') return [s.kind === 'shot' ? 'dex' : 'str'];
  return BASIC_STATS[classId];
}
/** Follow the actual cast, including altered elements, borrowed skills and secondary hits.
 * Mage conjurations remain magic even when the impact is a blade or hammer. */
export function attackStat(skill) {
  const id = skill.id ?? skill.s;
  const element = skill.element ?? SKILLS[id]?.element;
  if (['fire', 'ice', 'light', 'lightning', 'arcane', 'sound'].includes(element)) return 'matk';
  if (!SKILLS[id]) return 'atk';
  if (['mage', 'necromancer'].includes(sourceClass(id))) return 'matk';
  if (element === 'shadow' && statsOf(id).includes('int')) return 'matk';
  return 'atk';
}
// Fully enhanced caster gear trades away the critical stats on physical gear.
// Add the two bonuses, so a hybrid cannot multiply both endgame curves together.
export const SPELL_SCALING = { start: 800, perPercent: 4, maxPercent: 320 };
export function spellBonus(matk) {
  const { start, perPercent, maxPercent } = SPELL_SCALING;
  return Math.min(maxPercent, Math.max(0, (matk - start) / perPercent)) / 100;
}

/** Damage only. Periodic damage shares the spell bonus but cannot roll a critical. */
export function attackOf(stats, skill, critical = false) {
  const factor = critical ? stats.critDmg / 100 : 1;
  if (attackStat(skill) !== 'matk') return stats.atk * factor;
  const magic = stats.matk ?? stats.atk;
  return magic * (factor + spellBonus(magic));
}

/** Casters use their magic attack for wards. */
export const supportStat = (classId) => ['mage', 'necromancer'].includes(classId) ? 'matk' : 'atk';
export const supportPower = (h) => h.stats[supportStat(h.classId)] ?? h.stats.atk;

/** Shield scaling follows the source job or the explicit hybrid stats. */
export const helpStatsOf = (id) => SKILLS[id].stats ?? BASIC_STATS[sourceClass(id)];
/** A skill as this hero casts it: skillAt() with what their stats add. Remembered on the hero, not in skillAt's cache. */
export function skillOf(h, id, level, change, key = '') {
  const book = (h.book ??= new Map());
  const k = `${id}:${level}:${key}`;
  if (book.has(k)) return book.get(k);
  const s = structuredClone(skillAt(id, level));
  if (change) change(s);
  if (h.attrs) {
    const f = statFactor(h.attrs, statsOf(id, s));
    const g = 1 + (statFactor(h.attrs, helpStatsOf(id)) - 1) * HELP_SHARE;
    for (const part of [s, s.ends, s.again, s.jar, s.dare, s.stands?.answer]) {
      if (!part) continue;
      if (part.power) part.power *= f;
      for (const x of part.to) if (x.power) x.power *= f;
    }
    if (id === 'raiseDead') s.aid[0].grant[0].value *= f;
    if (s.execute) s.execute.power *= f;
    // Preview the passive here. A parry applies the same factor to the combined passive and gear bonus.
    if (s.mods?.riposte) s.mods.riposte *= f;
    if (s.home) s.home.power *= g;
    for (const a of s.aid) if (a.shield?.power) a.shield.power *= g;
  }
  book.set(k, s);
  return s;
}
/** Where a skill sits: { classId, path, step, opens: hero level, needs: { id, level } | null }. */
export const placeOfSkill = (id) => place[id];
export const classSkills = (classId) => [CLASSES[classId].basic, ...CLASSES[classId].paths.flatMap((p) => p.skills)];
export const isActive = (id) => !['passive', 'chain'].includes(SKILLS[id].kind) && !SKILLS[id].step;
export const jobSkills = (job) => {
  if (!job) return [];
  const j = SUPERIOR[job];
  return [j.craft, j.chain, ...WAYS[job].map(([id]) => id), j.master, ...ADVANCED[job].map(s => s.id)]
    .sort((a, b) => place[a].opens - place[b].opens);
};
export const wayOf = ({ job, skills }) => job && WAYS[job].find(([id]) => skills[id])?.[0];
export const borrowed = (skills) => Object.keys(skills).filter((id) => place[id]?.lent);
export const loanOptions = (classId) => Object.keys(LOANS).filter((id) => place[id].classId !== classId).map(lent);
export const learnCost = (hero, id) => place[id]?.lent ? LOAN_PRICE : SKILLS[id].way && !hero.skills[id] ? 0 : 1;

export const newSkills = (classId) => ({ [CLASSES[classId].basic]: 1, [CLASSES[classId].starter]: 1 });
export const newSlots = (classId) => [CLASSES[classId].starter];

/** Old saves and simulations without job fields use their original point budget. */
export function skillPoints({ level, progress = {}, jobLevel, legacyPoints = 0 }) {
  const guardians = GUARDIAN_FLOORS.filter((f) => (progress[f] ?? 0) > 0).length;
  if (jobLevel == null) return Math.min(MAX_LEVEL, level) - 1 + guardians;
  // Ranks 2–69 each pay one point. The final rank pays two so both jobs share 70 points before bonuses.
  const levels = jobLevel >= JOB_MAX ? JOB_MAX : jobLevel - 1;
  return Math.max(legacyPoints, levels + 2 * guardians);
}
/** The basic attack, starter, job craft and chosen way each grant their first rank. */
export function skillAllocation({ classId, skills, job }) {
  const { basic, starter } = CLASSES[classId];
  const craft = SUPERIOR[job]?.craft;
  const way = wayOf({ job, skills });
  const spent = { first: 0, second: 0, borrowed: 0 };
  for (const [id, rank] of Object.entries(skills)) {
    if (!rank) continue;
    const free = id === basic || id === starter || id === craft || id === way;
    const group = place[id]?.lent ? 'borrowed' : place[id]?.job ? 'second' : 'first';
    spent[group] += rank - Number(free);
  }
  return spent;
}
export const pointsSpent = (classId, skills, job) => {
  const { first, second, borrowed } = skillAllocation({ classId, skills, job });
  return first + second + borrowed;
};
export const pointsLeft = (hero) => skillPoints(hero) - pointsSpent(hero.classId, hero.skills, hero.job);

export function learnBlock(hero, id) {
  const { classId, level, skills, jobLevel, job } = hero;
  const at = place[id];
  if (!at || (at.lent ? place[SKILLS[id].lent].classId === classId : at.classId !== classId)) return 'class';
  if (at.job && at.job !== job) return 'job';
  if ((skills[id] ?? 0) >= SKILLS[id].max) return 'max';
  if ((jobLevel ?? level) < at.opens) return 'level';
  if (missingSkill(skills, id)) return 'needs';
  if (at.lent && borrowed(skills).length >= LOAN_LEVELS.filter((l) => l <= jobLevel).length) return 'loans';
  if (SKILLS[id].way && !skills[id] && wayOf(hero)) return 'way';
  if (pointsLeft(hero) < learnCost(hero, id)) return 'points';
  return null;
}
/** Gold for unlearning everything. Free while a hero is still finding out. */
export const resetCost = (level) => (level < 15 ? 0 : 20 * level);

/** A missing rank means always use the highest learned rank. Remove stale
 * choices when a reset or job change takes a spell out of the skill book. */
export function cleanCastRanks(skills, ranks, slots) {
  return Object.fromEntries(Object.entries(ranks ?? {}).filter(([id, n]) =>
    SKILLS[id]?.castTime && Number.isInteger(n) && n >= 1 && n < skills[id] && (!slots || slots.includes(id))));
}

/** The Last Usher lends one fixed rank. Never write it to a character's learned skills. */
export const USHER_SKILL = 'callBack';
export const grantedByUsher = (skills, available) => available && !skills[USHER_SKILL] ? USHER_SKILL : null;

/** The gear grant uses a normal slot and the same skill id as the learned spell. */
export function cleanSlots(classId, skills, slots, grantedSkill) {
  const { basic } = CLASSES[classId];
  const keys = [];
  for (const id of slots) {
    if (keys.length === SKILL_SLOTS) break;
    if (id === USHER_SKILL && id === grantedSkill && !keys.includes(id)) {
      keys.push(id);
      continue;
    }
    const at = place[id];
    if (!at || !skills[id] || id === basic || keys.includes(id) || !isActive(id)) continue;
    if (at.lent ? place[SKILLS[id].lent].classId === classId || keys.some((k) => place[k].lent) : at.classId !== classId) continue;
    keys.push(id);
  }
  return keys;
}

/** The same with every skill on its own key: null where one is empty, nothing after the last skill. */
export function cleanKeys(classId, skills, slots, grantedSkill) {
  const good = cleanSlots(classId, skills, slots, grantedSkill);
  const keys = slots.slice(0, SKILL_SLOTS).map((id, i) => (good.includes(id) && slots.indexOf(id) === i ? id : null));
  while (keys.length && !keys.at(-1)) keys.pop();
  return keys;
}
/** `slots` with skill `id` on the first free key, or as they are when all are taken. */
export function onFreeKey(slots, id) {
  const free = slots.findIndex((x) => !x);
  if (free >= 0) return slots.with(free, id);
  return slots.length < SKILL_SLOTS ? [...slots, id] : slots;
}

/**
 * Everything passive skills and the powers of worn gear add up to: { [mod]: amount }. `gear` lists items, of which only
 * templateId, rarity and power count. Nothing needs a limit here: there is one piece per slot, and the tests hold what
 * the powers of all slots can reach together.
 */
export function modsOf(skills, gear = []) {
  const out = {};
  const add = (mods) => {
    for (const [k, v] of Object.entries(mods)) out[k] = (out[k] ?? 0) + v;
  };
  for (const [id, n] of Object.entries(skills)) if (n && SKILLS[id]?.kind === 'passive') add(skillAt(id, n).mods);
  for (const item of gear) add(modsOfItem(item));
  return out;
}

/** The path most points went into, or the first one. */
export function mainPath(classId, skills = {}) {
  const spent = (p) => p.skills.reduce((s, id) => s + (skills[id] ?? 0), 0);
  return CLASSES[classId].paths.reduce((a, b) => (spent(b) > spent(a) ? b : a));
}
/** What a hero does for a party, from what they learned: Tank, Damage, Healer, Buffer, Weakener or Control. */
export const roleOf = (classId, skills, job) => SUPERIOR[job]?.role ?? mainPath(classId, skills).role;

/**
 * Spend every point sensibly for someone who does not want to choose. Never takes anything back.
 * `path` is the id of the path to favour. Returns { skills, slots }: the keys stay as they were, except that a skill of
 * this path that is new takes the key of one from the other path when none is free.
 */
export function spendPoints({ classId, level, progress, skills = newSkills(classId), slots = [], jobLevel, job, legacyPoints, grantedSkill }, path = mainPath(classId, skills).id) {
  const next = { ...skills };
  if (job) next[SUPERIOR[job].craft] ??= 1;
  const hero = { classId, level, progress, skills: next, jobLevel, job, legacyPoints };
  // Improve a chosen way, but never choose one for the player.
  const all = [...classSkills(classId), ...jobSkills(job).filter((id) => !SKILLS[id].way || next[id])];
  const promotion = SUPERIOR[job];
  const chainRoot = promotion && SKILLS[promotion.chain].of;
  const wish = (id) => {
    const at = place[id];
    // Reserve enough for the first-job prerequisite before spreading ranks
    // across a larger tree. The player still makes the exclusive way choice.
    const rank = next[id] ?? 0;
    if (path === 'tempestFist' && jobLevel >= 10 && (id === 'throwSphere' || id === 'fury') && rank < 3) return 13;
    if (promotion?.path === path && rank < 5) {
      if (id === chainRoot && jobLevel >= place[promotion.chain].opens) return 12;
      if (id === promotion.craft && jobLevel >= place[promotion.master].opens) return 11;
    }
    const weight = SKILLS[id].advanced ? .94 : at.job ? 1.4 : at.path === null ? 0.35 : (at.path === path ? 1 : 0.4) * (isActive(id) ? 1 : 0.67) * (1 + at.step * 0.03);
    return !rank && at.path === path ? 9 : weight / (rank + 1);
  };
  for (let left = pointsLeft(hero); left > 0; left--) {
    const open = all.filter((id) => !learnBlock(hero, id));
    if (!open.length) break;
    const best = open.reduce((a, b) => (wish(b) > wish(a) ? b : a));
    next[best] = (next[best] ?? 0) + 1;
  }
  // Preserve assigned keys. Fill vacancies with the chain, perfect answer
  // and job abilities first so the two trees can work together.
  // Include the actions the build's passives depend on, especially sustained songs.
  const signature = {
    champion: ['fury', 'asuraStrike'], ironheart: ['stoneStance'],
    lich: ['raiseDead'], harbinger: ['raiseDead'],
    warsinger: ['hearthsong', 'hymnOfValor'], gravesinger: ['dirgeOfDoubt'],
    duskwalker: ['smokeVeil'], sharpshooter: ['longDraw'], ranger: ['windstep'],
    winterwright: ['manaWard'], wellkeeper: ['callBack'],
  };
  const preferred = promotion ? [chainRoot, promotion.answer.skill, promotion.craft,
    promotion.master, wayOf(hero), ...all.filter(id => SKILLS[id].finish), ...(signature[job] ?? []),
    ...all.filter(id => SKILLS[id].advanced && isActive(id) && !SKILLS[id].finish)
      .sort((a, b) => Number(!!SKILLS[b].power) - Number(!!SKILLS[a].power)).slice(0, 2)] : [];
  if (path === 'tempestFist') preferred.unshift('gatherSpirit', 'fury', 'asuraStrike', 'risingPalm');
  const priority = id => preferred.includes(id) ? preferred.length - preferred.indexOf(id) : 0;
  const known = all.filter((id) => next[id] && isActive(id) && place[id].path !== null)
    .sort((a, b) => priority(b) - priority(a) || (place[b].path === path) - (place[a].path === path) || next[b] - next[a] || place[b].step - place[a].step);
  let keys = cleanKeys(classId, next, slots, grantedSkill);
  for (const id of known) {
    if (keys.includes(id)) continue;
    const filled = onFreeKey(keys, id);
    const other = keys.findLastIndex((x) => x && place[x].path !== path);
    if (filled !== keys) keys = filled;
    else if (jobLevel == null && !skills[id] && place[id].path === path && other >= 0) keys[other] = id;
  }
  return { skills: next, slots: keys };
}
