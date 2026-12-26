import { CLASSES, cleanKeys, isActive, learnBlock, newSkills, newSlots, onFreeKey, placeOfSkill, pointsSpent, resetCost, spendPoints } from '@ascension/shared';
import { GameError, illegal } from '../lib/errors.js';
import { withTransaction } from '../lib/tx.js';
import { buildOf } from './characters.js';
import { lockCharacter, pay } from './inventory.js';

const REFUSAL = {
  class: 'Your class cannot learn that skill.',
  max: 'That skill cannot go any higher.',
  level: 'Your hero’s level is too low for that skill.',
  needs: 'Raise the skill before it first.',
  points: 'You have no skill points left.',
};

/** Change what a hero has learned: `run(hero, character)` returns { skills, slots, outcome }. */
const relearn = (characterId, run) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  const { skills, slots, outcome } = run(buildOf(c), c);
  c.skills = skills;
  c.slots = slots;
  c.markModified('skills');
  await c.save({ session });
  return outcome;
});

/** One level. A skill learned for the first time goes on the first free key, until its hero chooses another. */
export const learn = (characterId, { skillId, from }) => relearn(characterId, (hero) => {
  if (placeOfSkill(skillId)?.classId !== hero.classId) throw illegal('class', REFUSAL.class);
  const level = hero.skills[skillId] ?? 0;
  // `from` is the level the player was shown, so a repeated click cannot spend a second point.
  if (from !== level) throw new GameError(409, 'changed', 'That skill has changed. Check it and try again.');
  const block = learnBlock(hero, skillId);
  if (block) throw illegal(block, REFUSAL[block]);
  const skills = { ...hero.skills, [skillId]: level + 1 };
  const slots = level || !isActive(skillId) ? hero.slots : onFreeKey(hero.slots, skillId);
  return { skills, slots, outcome: { skillId, level: level + 1, slotted: slots !== hero.slots } };
});

export const setSlots = (characterId, { slots }) => relearn(characterId, (hero) => {
  // Unlearned meanwhile, on another page.
  if (slots.some((id) => placeOfSkill(id)?.classId === hero.classId && !hero.skills[id])) throw new GameError(409, 'changed', 'Your skills have changed. Check them and try again.');
  const clean = cleanKeys(hero.classId, hero.skills, slots);
  if (clean.filter(Boolean).length !== slots.filter(Boolean).length) throw new GameError(400, 'bad_slots', 'A slot holds a skill you have learned, and each skill only once.');
  return { skills: hero.skills, slots: clean };
});

/** Spend every point for someone who does not want to choose. */
export const suggest = (characterId, { path }) => relearn(characterId, (hero) => {
  if (!CLASSES[hero.classId].paths.some((p) => p.id === path)) throw illegal('class', 'Your class does not have that path.');
  const next = spendPoints(hero, path);
  const spent = pointsSpent(hero.classId, next.skills) - pointsSpent(hero.classId, hero.skills);
  if (!spent) throw illegal('points', REFUSAL.points);
  return { ...next, outcome: { spent } };
});

/** Back to the two skills every hero starts with. Every point comes back. `price` is what the player was shown. */
export const reset = (characterId, { price }) => relearn(characterId, (hero, c) => {
  const returned = pointsSpent(hero.classId, hero.skills);
  if (!returned) throw illegal('nothing', 'There is nothing to unlearn yet.');
  const gold = resetCost(hero.level);
  if (price !== gold) throw new GameError(409, 'changed', 'The price has changed. Check it and try again.');
  pay(c, { gold });
  return { skills: newSkills(hero.classId), slots: newSlots(hero.classId), outcome: { returned } };
});
