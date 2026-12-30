/**
 * What is found on each floor besides the relic of its boss. What is found on one floor is found on no other.
 *
 *   odd floors    a weapon in one form for each class, and two other pieces
 *   even floors   the five kinds the floor below did not have, so that three floors in a row always bring every kind
 *
 * A row is [id, name, kind, leaning]. `kind` is a slot or the form of a weapon, `leaning` one of SLOTS[slot].leans in items.js.
 * The same slot never leans the same way twice in a row on the way up, across the files too.
 * A row without a name is a place nobody has filled yet: write its name, and the piece is in the game. Until then the floor
 * lends the nearest piece of that kind from its region.
 */
import a from './floors-1-5.js';
import b from './floors-6-17.js';
import c from './floors-18-29.js';
import d from './floors-30-41.js';
import e from './floors-42-53.js';
import f from './floors-54-65.js';
import g from './floors-66-77.js';
import h from './floors-78-89.js';
import i from './floors-90-100.js';

/** { [floorId]: rows } */
export const LOOT_ROWS = { ...a, ...b, ...c, ...d, ...e, ...f, ...g, ...h, ...i };
export const WEAPON_KINDS = ['sword', 'daggers', 'staff', 'mace', 'lute', 'bow', 'grimoire', 'knuckles'];

/** Two of these in turn share the odd floors with the weapons. */
const ROUND = ['gloves', 'ring', 'necklace', 'artifact', 'boots', 'helmet', 'armor'];
/** The kinds a floor has, by the rule above. */
export function kindsOn(floorId) {
  const turn = (floorId - 1) >> 1;
  const two = [ROUND[turn % ROUND.length], ROUND[(turn + 1) % ROUND.length]];
  return floorId % 2 ? [...WEAPON_KINDS, ...two] : ROUND.filter((kind) => !two.includes(kind));
}

/** Every place still without a name: [{ floorId, id, kind }]. Empty when the loot is finished. */
export const openPlaces = () => Object.entries(LOOT_ROWS).flatMap(([floorId, rows]) => rows.filter(([, name]) => !name).map(([id, , kind]) => ({ floorId: Number(floorId), id, kind })));
