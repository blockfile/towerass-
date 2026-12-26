/** Tower facts arranged for the screens. Everything comes from the shared rules; nothing is decided here. */
import { BASE_EXP, BASE_GOLD, FLOORS, REGIONS, TOP_FLOOR, difficultyOf, floorOf, leadOf } from '@ascension/shared';

/** Regions from the ground up. */
export const REGION_LIST = Object.values(REGIONS);
export const floorsIn = (region) => FLOORS.slice(region.floors[0] - 1, region.floors[1]);
export const floorRange = ({ floors: [a, b] }) => `Floors ${a} to ${b}`;

/** "0.65 seconds" */
export const seconds = (s) => `${s.toFixed(2)} seconds`;

/** What one clear pays before performance is counted. The first clear pays it twice. */
export function payOf(floorId, difficultyId) {
  const mult = floorOf(floorId).reward * difficultyOf(difficultyId).reward;
  return { exp: Math.round(BASE_EXP * mult), gold: Math.round(BASE_GOLD * mult) };
}

/** Highest floor whose flash leaves at least this much time before the blow, or 0 when none does. */
export function floorForReaction(ms) {
  for (let id = TOP_FLOOR; id > 0; id--) if (leadOf(id) * 1000 >= ms) return id;
  return 0;
}
