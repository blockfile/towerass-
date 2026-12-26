/**
 * What a hero has learned. Stored on the hero as
 *   skills { [skillId]: level }   the basic attack and the starter skill are always there
 *   slots  up to SKILL_SLOTS learned active skills, in the order of their keys, and null for a key left empty
 */
import { CLASSES, MAX_LEVEL, PATH_LEVELS } from './classes.js';
import { modsOfItem } from './items.js';
import { SKILLS, skillAt } from './skills.js';

export const SKILL_SLOTS = 6;
/** The guardian of each region teaches one more point, once. */
export const GUARDIAN_FLOORS = [5, 10, 20, 30, 40, 50, 75, 100];

/** Skill level each step of a path asks of the active skill before it. */
const NEEDS = [0, 1, 2, 2, 3, 3, 5];
const place = {};
for (const c of Object.values(CLASSES)) {
  place[c.basic] = { classId: c.id, path: null, step: -1, opens: 1, needs: null };
  for (const p of c.paths) p.skills.forEach((id, i) => {
    const before = p.skills.slice(0, i).reverse().find((x) => SKILLS[x].kind !== 'passive');
    place[id] = { classId: c.id, path: p.id, step: i, opens: PATH_LEVELS[i], needs: before ? { id: before, level: NEEDS[i] } : null };
  });
}
/** Where a skill sits: { classId, path, step, opens: hero level, needs: { id, level } | null }. */
export const placeOfSkill = (id) => place[id];
export const classSkills = (classId) => [CLASSES[classId].basic, ...CLASSES[classId].paths.flatMap((p) => p.skills)];
export const isActive = (id) => SKILLS[id].kind !== 'passive';

export const newSkills = (classId) => ({ [CLASSES[classId].basic]: 1, [CLASSES[classId].starter]: 1 });
export const newSlots = (classId) => [CLASSES[classId].starter];

/** Points earned so far: one per level after the first, one per guardian. */
export const skillPoints = ({ level, progress = {} }) => Math.min(MAX_LEVEL, level) - 1 + GUARDIAN_FLOORS.filter((f) => (progress[f] ?? 0) > 0).length;
/** The basic attack and the starter skill come free at level 1. */
export const pointsSpent = (classId, skills) => Object.values(skills).reduce((s, n) => s + n, 0) - Object.keys(newSkills(classId)).length;
export const pointsLeft = ({ classId, level, progress, skills }) => skillPoints({ level, progress }) - pointsSpent(classId, skills);

/** Why this skill cannot be raised now, or null when it can: class | max | level | needs | points. */
export function learnBlock({ classId, level, progress, skills }, id) {
  const at = place[id];
  if (!at || at.classId !== classId) return 'class';
  if ((skills[id] ?? 0) >= SKILLS[id].max) return 'max';
  if (level < at.opens) return 'level';
  if (at.needs && (skills[at.needs.id] ?? 0) < at.needs.level) return 'needs';
  if (pointsLeft({ classId, level, progress, skills }) < 1) return 'points';
  return null;
}
/** Gold for unlearning everything. Free while a hero is still finding out. */
export const resetCost = (level) => (level < 15 ? 0 : 20 * level);

/** Only learned active skills of this class, each once, at most SKILL_SLOTS. */
export function cleanSlots(classId, skills, slots) {
  const { basic } = CLASSES[classId];
  return [...new Set(slots)].filter((id) => place[id]?.classId === classId && id !== basic && isActive(id) && skills[id] > 0).slice(0, SKILL_SLOTS);
}

/** The same with every skill on its own key: null where one is empty, nothing after the last skill. */
export function cleanKeys(classId, skills, slots) {
  const good = cleanSlots(classId, skills, slots);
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
  for (const [id, n] of Object.entries(skills)) if (n && !isActive(id)) add(skillAt(id, n).mods);
  for (const item of gear) add(modsOfItem(item));
  return out;
}

/** The path most points went into, or the first one. */
export function mainPath(classId, skills = {}) {
  const spent = (p) => p.skills.reduce((s, id) => s + (skills[id] ?? 0), 0);
  return CLASSES[classId].paths.reduce((a, b) => (spent(b) > spent(a) ? b : a));
}
/** What a hero does for a party, from what they learned: Tank, Damage, Healer, Buffer, Weakener or Control. */
export const roleOf = (classId, skills) => mainPath(classId, skills).role;

/**
 * Spend every point sensibly for someone who does not want to choose. Never takes anything back.
 * `path` is the id of the path to favour. Returns { skills, slots }: the keys stay as they were, except that a skill of
 * this path that is new takes the key of one from the other path when none is free.
 */
export function spendPoints({ classId, level, progress, skills = newSkills(classId), slots = [] }, path = mainPath(classId, skills).id) {
  const next = { ...skills };
  const hero = { classId, level, progress, skills: next };
  const wish = (id) => {
    const at = place[id];
    const weight = at.path === null ? 0.35 : (at.path === path ? 1 : 0.4) * (isActive(id) ? 1 : 0.6) * (1 + at.step * 0.03);
    return (next[id] ?? 0) === 0 && at.path === path ? 9 : weight / ((next[id] ?? 0) + 1);
  };
  for (let left = pointsLeft(hero); left > 0; left--) {
    const open = classSkills(classId).filter((id) => !learnBlock(hero, id));
    if (!open.length) break;
    const best = open.reduce((a, b) => (wish(b) > wish(a) ? b : a));
    next[best] = (next[best] ?? 0) + 1;
  }
  const known = classSkills(classId).filter((id) => next[id] && isActive(id) && place[id].path !== null)
    .sort((a, b) => (place[b].path === path) - (place[a].path === path) || next[b] - next[a] || place[b].step - place[a].step);
  let keys = cleanKeys(classId, next, slots);
  for (const id of known) {
    if (keys.includes(id)) continue;
    const filled = onFreeKey(keys, id);
    const other = keys.findLastIndex((x) => x && place[x].path !== path);
    if (filled !== keys) keys = filled;
    else if (!skills[id] && place[id].path === path && other >= 0) keys[other] = id;
  }
  return { skills: next, slots: keys };
}
