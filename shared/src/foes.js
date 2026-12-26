/**
 * Everything that fights heroes. Names, titles and attacks of the bosses stand in tower.js; how big and quick they are,
 * and the lesser enemies, in foes/, floor by floor:
 *   [floor]: { boss: { id, radius, speed }, lesser: [{ id, name, hp, speed, radius, patterns }, ...] }
 *     hp        times what a usual lesser enemy of that floor has: 0.6 falls at once, 1.8 is a wall
 *     speed     walking speed in units per second: 1.5 crawls, 3 walks, 5 runs. A hero walks at about 5.3
 *     radius    half the width of the body on the ground, in units: what heroes hit and bump into
 *     patterns  attacks from patterns.js. One that stands there twice is chosen twice as often
 * Every enemy lives on one floor. Its body is in client/src/three/foes/f<floor>.js, under the same id.
 */
import { PATTERNS } from './patterns.js';
import { FLOOR_ROWS } from './tower.js';
import { OLD_LESSER, oldLesserOf } from './foes/old.js'; // STAND-IN
import a from './foes/f001-010.js';
import b from './foes/f011-020.js';
import c from './foes/f021-030.js';
import d from './foes/f031-040.js';
import e from './foes/f041-050.js';
import f from './foes/f051-056.js';
import g from './foes/f057-067.js';
import h from './foes/f068-078.js';
import i from './foes/f079-089.js';
import j from './foes/f090-100.js';

const BY_FLOOR = { ...a, ...b, ...c, ...d, ...e, ...f, ...g, ...h, ...i, ...j };
/** Enough of its own that no stand-in is needed. */
const FEWEST = 2;

const LESSER = Object.entries(BY_FLOOR).flatMap(([floorId, { lesser }]) => lesser.map((e) => ({ ...e, rank: 'minion', floorId: Number(floorId) })));

/** Floors that do not have two lesser enemies of their own yet. */
export const OPEN_FLOORS = Object.keys(BY_FLOOR).map(Number).filter((id) => BY_FLOOR[id].lesser.length < FEWEST);

export function minionsOf(floorId) {
  const own = BY_FLOOR[floorId].lesser.map((e) => e.id);
  return own.length < FEWEST ? [...own, ...oldLesserOf(floorId, own.length)] : own; // STAND-IN
}

export const BOSSES = FLOOR_ROWS.map(([, , id, name, title, patterns, later], i) => {
  const { radius, speed } = BY_FLOOR[i + 1].boss;
  const watch = patterns.split(' ').map((p) => PATTERNS[p].hint);
  return {
    id, name, title,
    /** What to watch for, in the player's words. */
    desc: `Watch for ${watch[0]} and ${watch[1]}.`,
    rank: 'boss',
    floorId: i + 1,
    speed, radius,
    hp: 1,
    patterns: patterns.split(' '),
    later: later.split(' '),
  };
});

const guests = OPEN_FLOORS.flatMap(minionsOf).filter((id) => OLD_LESSER[id]).map((id) => ({ ...OLD_LESSER[id], rank: 'minion' })); // STAND-IN
export const ENEMIES = Object.fromEntries([...guests, ...LESSER, ...BOSSES].map((e) => [e.id, e]));
