/** Tower facts arranged for the screens. Everything comes from the shared rules; nothing is decided here. */
import {
  DIFFICULTIES, FLOORS, REGIONS, SCORE, TOP_FLOOR, difficultyOf, entryBlock, expUntil, hardestFor, highestCleared, highestFor, leadOf, levelComesAt, levelFor, trainingPlace, winPays,
} from '@ascension/shared';
import { number } from './format.js';

/** Regions from the ground up. */
export const REGION_LIST = Object.values(REGIONS);
export const floorsIn = (region) => FLOORS.slice(region.floors[0] - 1, region.floors[1]);
export const floorRange = ({ floors: [a, b] }) => `Floors ${a} to ${b}`;

/** "0.65 seconds" */
export const seconds = (s) => `${s.toFixed(2)} seconds`;

/** "floor 9", "floor 1 on Hard" */
export const placeName = ({ floorId, difficultyId }) => `floor ${floorId}${difficultyId === 'normal' ? '' : ` on ${difficultyOf(difficultyId).name}`}`;

/**
 * For a hero who lacks a level: { words, place }, how to get there and where to begin. That is the climb itself, unless
 * the next floor keeps them out as well: then it is winning where they are.
 */
export function wayTo(hero, level) {
  const here = highestFor(hero);
  const held = entryBlock(hero, here + 1, 'normal') === 'level';
  const until = levelComesAt(hero, level);
  if (!held && until > here) return { words: `Climb on from floor ${here}, and you reach level ${level} at about floor ${until}.`, place: { floorId: here, difficultyId: 'normal' } };
  const goal = held ? Math.min(level, levelFor(here + 1, 'normal')) : level;
  const place = held ? trainingPlace(hero) : { floorId: here, difficultyId: 'normal' };
  const [low, high] = [SCORE.worst, SCORE.best].map((score) => winPays(hero, place.floorId, place.difficultyId, score));
  return {
    words: `${goal < level ? `Floor ${here + 1} comes first and needs level ${goal}. ` : ''}${number(expUntil(hero, goal))} EXP to go. ${placeName(place).replace('f', 'F')} pays ${number(low.exp)} to ${number(high.exp)} for ${low.first ? 'your first win' : 'a win'}.`,
    place,
  };
}

/** The same for a floor they may not enter alone, whatever the reason. Only the one that comes first is named. Null when they may. */
export function wayInto(hero, floorId, difficultyId) {
  const block = entryBlock(hero, floorId, difficultyId);
  if (!block) return null;
  if (block === 'level') return wayTo(hero, levelFor(floorId, difficultyId));
  const { name } = difficultyOf(difficultyId);
  const next = highestCleared(hero.progress) + 1;
  const [words, first, it] = block === 'floor'
    ? [`Clear floor ${floorId - 1} to open this one.`, next, next === floorId - 1 ? 'That takes' : `Floor ${next} is next and needs`]
    : [`Clear this floor on ${DIFFICULTIES[DIFFICULTIES.findIndex((d) => d.id === difficultyId) - 1].name} to open ${name}.`, floorId, 'Normal needs'];
  const open = hardestFor(hero, first);
  if (open) return { words, place: { floorId: first, difficultyId: open } };
  return { words: `${words} ${it} level ${levelFor(first, 'normal')}.`, place: trainingPlace(hero) };
}

/** Highest floor whose flash leaves at least this much time before the blow, or 0 when none does. */
export function floorForReaction(ms) {
  for (let id = TOP_FLOOR; id > 0; id--) if (leadOf(id) * 1000 >= ms) return id;
  return 0;
}
