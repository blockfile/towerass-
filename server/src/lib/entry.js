import { DIFFICULTY_IDS, difficultyOf, entryBlock, levelFor } from '@ascension/shared';
import { GameError } from './errors.js';

const needs = (floorId, difficultyId) => `level ${levelFor(floorId, difficultyId)} for this floor${difficultyId === DIFFICULTY_IDS[0] ? '' : ` on ${difficultyOf(difficultyId).name}`}`;
/** The refusal for a hero whose own level is too low, and the one that tells a leader about others. */
export const youTooLow = ({ level }, floorId, difficultyId) => new GameError(403, 'level', `You need ${needs(floorId, difficultyId)} and are level ${level}.`);
export const othersTooLow = ([first, ...more], floorId, difficultyId) =>
  new GameError(403, 'level', [`${first.name} needs ${needs(floorId, difficultyId)} and is level ${first.level}.`, ...more.map((h) => `${h.name} is level ${h.level}.`)].join(' '));

/** Refuses a hero { level, progress } who may not enter, or lead others there. */
export function checkEntry(hero, floorId, difficultyId) {
  const block = entryBlock(hero, floorId, difficultyId);
  if (block === 'floor') throw new GameError(403, 'locked', `Clear floor ${floorId - 1} to open this one.`);
  if (block === 'difficulty') throw new GameError(403, 'locked', `Clear this floor on ${difficultyOf(DIFFICULTY_IDS[DIFFICULTY_IDS.indexOf(difficultyId) - 1]).name} to open ${difficultyOf(difficultyId).name}.`);
  if (block === 'level') throw youTooLow(hero, floorId, difficultyId);
}
