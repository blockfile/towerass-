import { guardianLook } from './guardianLooks.js';
import { weatherStone } from './vaultMaterials.js';
/** Assembles the arena of one floor from its region's builder. Same floor, same place, every time. */
import { regionOf } from '@ascension/shared';
import { highlands } from './atmosphere.js';
import { threshold } from './threshold.js';
import { Site } from './arenaKit.js';
import { BUILDERS } from './arenaRegions.js';
import { bossStandards } from './expeditionArt.js';

export function buildArena(floorId, dungeon = true) {
  const floor = Math.min(100, Math.max(1, Math.round(floorId) || 1));
  const region = regionOf(floor);
  const site = new Site(floor);
  if (dungeon && floor === 1) {
    threshold(site);
    return site.finish(m => weatherStone(m,guardianLook(floor)));
  }
  BUILDERS[region.id](site, floor, floor - region.floors[0]);
  if (dungeon) bossStandards(site, floor, region.id);
  highlands(site, floor, region.id, (x,z) => Math.hypot(x,z)-12);
  return site.finish(dungeon ? m => weatherStone(m, guardianLook(floor)) : undefined);
}
