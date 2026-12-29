/** What a hero in the plaza could do next. The rules are the shared ones and lib/tower.js; this only puts them in order and into words. */
import { DIFFICULTY_IDS, INVENTORY_LIMIT, TOP_FLOOR, difficultyOf, entryBlock, floorOf, gearChange, highestFor, levelFor, levelToWear, nextUncleared } from '@ascension/shared';
import { number } from '../lib/format.js';
import { placeName, wayInto } from '../lib/tower.js';

const isFull = (c) => c.items.filter((i) => !i.equipped).length >= INVENTORY_LIMIT;
/** The place that sells draughts. */
const DRAUGHTS = 'still';

/** The way up: the next floor, on the last one the next difficulty. Without the level for it, the floor where that is to be had. */
function climb(c) {
  const next = nextUncleared(c.progress) ?? TOP_FLOOR;
  const difficultyId = DIFFICULTY_IDS[c.progress[next] ?? 0];
  if (!difficultyId) return null;
  if (!entryBlock(c, next, difficultyId)) {
    const destination = floorOf(next).name;
    const floor = placeName({ floorId: next, difficultyId });
    const tier = difficultyId === 'normal' ? null : difficultyOf(difficultyId).name;
    return { id: 'climb', place: 'gate', floorId: next, floor, tier, destination, words: `Next: ${floor}, ${destination}` };
  }
  // A hero from before floors needed a level can lack it for one they have cleared: that one comes first.
  const floorId = Math.min(next, highestFor(c) + 1);
  const way = wayInto(c, floorId, difficultyId);
  return {
    id: 'level', place: 'gate', search: `?floor=${way.place.floorId}`, more: way.words,
    words: `${placeName({ floorId, difficultyId }).replace('f', 'F')} needs level ${levelFor(floorId, difficultyId)}: win on ${placeName(way.place)}`,
  };
}

/**
 * For { character, fight }, the most useful first: the climb, unless nothing is left of it, then whatever would help.
 * [{ id, place, words, more, search, state }]: `place` is the door it is behind; `search` and `state` open the right thing
 * there; `more` is a sentence to add where there is room.
 */
export function nextSteps({ character: c, fight }) {
  // The way back into a fight is over every page.
  if (fight) return [];
  // A full bag blocks the gate. Lead straight to the bag, even when there is room for one hint only.
  if (isFull(c)) return [{ id: 'bag', place: 'inn', state: { makeRoom: true }, words: 'Your bag is full: make room' }];
  const wearable = c.items.filter((i) => !i.equipped && i.tradeStatus !== 'listed' && c.level >= levelToWear(i));
  const gain = Math.max(0, ...wearable.map((i) => gearChange(c, i)));
  return [
    climb(c),
    c.points > 0 && { id: 'points', place: 'inn', search: '?tab=skills', words: c.points === 1 ? 'One skill point to spend' : `${c.points} skill points to spend` },
    c.statPoints > 0 && { id: 'stats', place: 'inn', search: '?tab=job', words: c.statPoints === 1 ? 'One stat point to spend' : `${c.statPoints} stat points to spend` },
    !c.potions.health && { id: 'draughts', place: DRAUGHTS, words: 'You have no health draughts' },
    gain > 0 && { id: 'gear', place: 'inn', words: `Something in your bag is better: +${number(gain)} power` },
  ].filter(Boolean);
}
