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
import { BESTIARY } from './bestiary.js';
import { BOSS_AILMENTS } from './ailments.js';
import { PATTERNS } from './patterns.js';
import { SIGNATURES } from './signatures.js';
import { FLOOR_ROWS } from './tower.js';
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

function profile(id, radius) {
  const [race, property, propertyLevel] = BESTIARY[id];
  const size = radius < 0.6 ? 'small' : radius >= 1 ? 'large' : 'medium';
  return { race, property, propertyLevel, size };
}

const LESSER = Object.entries(BY_FLOOR).flatMap(([floorId, { lesser }]) => lesser.map((e) => ({ ...e, ...profile(e.id, e.radius), rank: 'minion', floorId: Number(floorId) })));

/** A complete tower has at least two lesser enemies per floor. */
export const OPEN_FLOORS = Object.keys(BY_FLOOR).map(Number).filter((id) => BY_FLOOR[id].lesser.length < 2);

export function minionsOf(floorId) {
  return BY_FLOOR[floorId].lesser.map((e) => e.id);
}

export const BOSSES = FLOOR_ROWS.map(([, , id, name, title, patterns, later], i) => {
  const { radius, speed } = BY_FLOOR[i + 1].boss;
  const signatures = SIGNATURES[id];
  return {
    id, name, title,
    signatures, ultimate: id + 'Rage',
    desc: `Opens with ${PATTERNS[signatures[0]].name}. Below half HP, watch for ${PATTERNS[signatures[1]].name}.`,
    rank: 'boss', ...profile(id, radius),
    ailments: BOSS_AILMENTS[id],
    floorId: i + 1,
    speed, radius,
    // The Ascendant's two new sequences overlap its three raid objectives.
    // Leave time to handle both within the final fight's eight-minute budget.
    hp: id === 'theAscendant' ? .98 : 1,
    patterns: patterns.split(' '),
    later: later.split(' '),
  };
});

export const ENEMIES = Object.fromEntries([...LESSER, ...BOSSES].map((e) => [e.id, e]));
