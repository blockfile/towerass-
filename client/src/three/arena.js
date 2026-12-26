/** Assembles the arena of one floor from its region's builder. Same floor, same place, every time. */
import { regionOf } from '@ascension/shared';
import { Site } from './arenaKit.js';
import { BUILDERS } from './arenaRegions.js';

export function buildArena(floorId) {
  const floor = Math.min(100, Math.max(1, Math.round(floorId) || 1));
  const region = regionOf(floor);
  const site = new Site(floor);
  BUILDERS[region.id](site, floor, floor - region.floors[0]);
  return site.finish();
}
