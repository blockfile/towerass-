import {
  ATTRS, CLASSES, USHER_SKILL, FIRST_JOB, JOB_BASE, LOAN_PRICE, SUPERIOR, canPromote, promotionProgress, jobChangeCost, startingAttrs, statPointsLeft, cleanKeys, cleanCastRanks, SKILLS, isActive, learnBlock, newSkills, newSlots, onFreeKey, placeOfSkill, pointsSpent, resetCost, spendPoints,
} from '@ascension/shared';
import { GameError, illegal } from '../lib/errors.js';
import { withTransaction } from '../lib/tx.js';
import { battleItems, buildOf } from './characters.js';
import { lockCharacter, pay } from './inventory.js';

const REFUSAL = {
  class: 'Your class cannot learn that skill.',
  job: 'Choose the matching superior job first.',
  way: 'You already chose a way. Reset skills to change it.',
  loans: 'You have already borrowed as many skills as you can.',
  max: 'That skill cannot go any higher.',
  level: 'Your job level is too low for that skill.',
  needs: 'Raise the skill before it first.',
  points: 'You need more skill points.',
};

/** Change what a hero has learned: `run(hero, character)` returns { skills, slots, outcome }. */
const relearn = (characterId, run, { duringFight = false, proposed = [] } = {}) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  if (c.fightId && !duringFight) throw new GameError(409, 'in_fight', 'You can change your build after this fight.');
  const needsGear = !c.skills?.[USHER_SKILL] && (c.slots?.includes(USHER_SKILL) || proposed.includes(USHER_SKILL));
  const hero = buildOf(c, needsGear ? await battleItems(c, session) : []);
  const { skills = hero.skills, slots = hero.slots, castRanks = hero.castRanks, outcome } = run(hero, c);
  c.skills = skills;
  c.slots = slots;
  c.castRanks = cleanCastRanks(skills, castRanks);
  c.markModified('skills');
  await c.save({ session });
  return outcome;
});

/** One rank, or a complete loan. Older clients expect a suggested key for new skills. */
export const learn = (characterId, { skillId, from, manual }) => relearn(characterId, (hero) => {
  const at = placeOfSkill(skillId);
  if (!at || (!at.lent && at.classId !== hero.classId)) throw illegal('class', REFUSAL.class);
  const level = hero.skills[skillId] ?? 0;
  // `from` is the level the player was shown, so a repeated click cannot spend a second point.
  if (from !== level) throw new GameError(409, 'changed', 'That skill has changed. Check it and try again.');
  const block = learnBlock(hero, skillId);
  if (block) throw illegal(block, REFUSAL[block]);
  const rank = at.lent ? LOAN_PRICE : level + 1;
  const skills = { ...hero.skills, [skillId]: rank };
  const slots = manual || level || at.lent || at.job || !isActive(skillId) ? hero.slots : onFreeKey(hero.slots, skillId);
  return { skills, slots, outcome: { skillId, level: rank, slotted: slots !== hero.slots } };
}, { duringFight: true });

function checkRank(hero, id, level) {
  if (!SKILLS[id]?.castTime || !hero.skills[id] || !Number.isInteger(level) || level < 1 || level > hero.skills[id]) {
    throw illegal('bad_rank', 'Choose a rank you have learned for a skill with a cast time.');
  }
}

export const setCastRank = (characterId, { skillId, level }) => relearn(characterId, (hero) => {
  checkRank(hero, skillId, level);
  return { castRanks: { ...hero.castRanks, [skillId]: level }, outcome: { skillId, level } };
});

export const setSlots = (characterId, { slots, castRanks }) => relearn(characterId, (hero) => {
  // Unlearned meanwhile, on another page.
  if (slots.some((id) => placeOfSkill(id)?.classId === hero.classId && !hero.skills[id] && id !== hero.grantedSkill)) throw new GameError(409, 'changed', 'Your skills have changed. Check them and try again.');
  const clean = cleanKeys(hero.classId, hero.skills, slots, hero.grantedSkill);
  if (clean.filter(Boolean).length !== slots.filter(Boolean).length) throw new GameError(400, 'bad_slots', 'Each skill must be learned or granted by your gear and can only occupy one slot.');
  // A drag or key swap preserves all ranks. Loading a saved set replaces
  // only the ranks on that set's keys, including a return to automatic max.
  if (castRanks === undefined) return { slots: clean };
  for (const [id, n] of Object.entries(castRanks)) {
    if (!clean.includes(id)) throw illegal('bad_rank', 'That spell is not on this key set.');
    checkRank(hero, id, n);
  }
  const ranks = { ...hero.castRanks };
  for (const id of clean) if (id) delete ranks[id];
  return { slots: clean, castRanks: { ...ranks, ...castRanks } };
}, { proposed: slots });

/** Spend every point for someone who does not want to choose. */
export const suggest = (characterId, { path }) => relearn(characterId, (hero) => {
  if (!CLASSES[hero.classId].paths.some((p) => p.id === path)) throw illegal('class', 'Your class does not have that path.');
  const next = spendPoints(hero, path);
  const spent = pointsSpent(hero.classId, next.skills, hero.job) - pointsSpent(hero.classId, hero.skills, hero.job);
  if (!spent) throw illegal('points', REFUSAL.points);
  return { ...next, outcome: { spent } };
});

/** Back to the two skills every hero starts with. Every point comes back. `price` is what the player was shown. */
export const reset = (characterId, { price }) => relearn(characterId, (hero, c) => {
  const returned = pointsSpent(hero.classId, hero.skills, hero.job);
  if (!returned) throw illegal('nothing', 'There is nothing to unlearn yet.');
  const gold = hero.freeSkills ? 0 : resetCost(hero.level);
  if (price !== gold) throw new GameError(409, 'changed', 'The price has changed. Check it and try again.');
  pay(c, { gold });
  const skills = newSkills(hero.classId);
  if (hero.job) skills[SUPERIOR[hero.job].craft] = 1;
  c.freeSkills = false;
  return { skills, slots: newSlots(hero.classId), outcome: { returned } };
});


const changed = () => new GameError(409, 'changed', 'Your build has changed. Check it and try again.');
const sameAttrs = (hero, from) => ATTRS.every((k) => hero.attrs[k] === from[k]);

export const train = (id, { attrs, from }) => relearn(id, (hero, c) => {
  if (!sameAttrs(hero, from)) throw changed();
  if (ATTRS.some((k) => attrs[k] < from[k])) throw illegal('stats', 'Reset your stats to lower one.');
  const left = statPointsLeft({ level: hero.level, attrs });
  if (left < 0) throw illegal('points', 'You need more stat points.');
  c.attrs = attrs;
  return { outcome: { spent: statPointsLeft(hero) - left } };
});

export const resetStats = (id, { price, from }) => relearn(id, (hero, c) => {
  if (price !== (hero.freeStats ? 0 : resetCost(hero.level)) || !sameAttrs(hero, from)) throw changed();
  if (!ATTRS.some((k) => from[k] > 1)) throw illegal('nothing', 'You have no spent stat points.');
  pay(c, { gold: price });
  c.freeStats = false;
  c.attrs = startingAttrs();
  return { outcome: { price } };
});

export const changeJob = (id, { job, from, price }) => relearn(id, (hero, c) => {
  if (from !== hero.job || price !== jobChangeCost(hero)) throw changed();
  if (!hero.job && !canPromote(hero)) throw illegal('level', `Reach base level ${JOB_BASE} and job level ${FIRST_JOB} first.`);
  if (SUPERIOR[job].classId !== hero.classId || job === hero.job) throw illegal('job', 'Choose the other job of your class.');
  pay(c, { gold: price });
  c.job = job;
  c.legacyPoints = hero.legacyPoints;
  if (!from) Object.assign(c, promotionProgress(hero, job));
  c.freeStats = true;
  c.freeSkills = true;
  const skills = Object.fromEntries(Object.entries(hero.skills).filter(([key]) => !placeOfSkill(key).job));
  skills[SUPERIOR[job].craft] = 1;
  const slots = cleanKeys(hero.classId, skills, hero.slots, hero.grantedSkill);
  return { skills, slots, outcome: { job, jobLevel: c.jobLevel } };
});

export const saveKeys = (id, { name, index }) => relearn(id, (hero, c) => {
  const sets = Array.from({ length: 3 }, (_, i) => c.keySets?.[i] ?? null);
  const ranks = cleanCastRanks(hero.skills, hero.castRanks, hero.slots);
  sets[index] = { name, slots: hero.slots, ...(Object.keys(ranks).length && { castRanks: ranks }) };
  c.keySets = sets;
  return { outcome: { name } };
});
