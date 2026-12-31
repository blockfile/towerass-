/**
 * The bodies of all enemies, one file per floor: f001.js to f100.js export builders by enemy id, and are fetched only
 * when that floor is needed. Whoever shows an enemy waits for loadFloor or loadFoe first; after that, bodyOf answers.
 * How to make one: README.md.
 */
import { ENEMIES, floorOf } from '@ascension/shared';
import { buildGuardian } from './regalia.js';
import { paintCreature } from './paint.js';

const FILES = import.meta.glob('./f*.js');
const bodies = new Map();
const floors = new Map();

async function fetchFloor(floorId) {
  const file = FILES[`./f${String(floorId).padStart(3, '0')}.js`];
  if (!file) throw new Error(`Missing models for floor ${floorId}`);
  const made = await file();
  const { boss, minions } = floorOf(floorId);
  const ids = [boss, ...minions];
  const missing = ids.filter((id) => typeof made[id] !== 'function');
  if (missing.length) throw new Error(`Floor ${floorId} is missing models for ${missing.join(', ')}`);
  for (const id of ids) {
    const enemy = ENEMIES[id];
    bodies.set(id, () => paintCreature(id === boss ? buildGuardian(made[id], enemy) : made[id](), enemy));
  }
}

/** Settles when every enemy of the floor can be drawn. After a failure the next call tries again. */
export function loadFloor(floorId) {
  if (!floors.has(floorId)) {
    const load = fetchFloor(floorId);
    floors.set(floorId, load);
    load.catch(() => floors.delete(floorId));
  }
  return floors.get(floorId);
}
export const loadFoe = (id) => loadFloor(ENEMIES[id].floorId);
export function floorReady(floorId) {
  const { boss, minions } = floorOf(floorId);
  return [boss, ...minions].every((id) => bodies.has(id));
}
/** The builder of an enemy whose floor has been loaded. */
export function bodyOf(id) {
  if (!bodies.has(id)) throw new Error(`${id} is drawn before its floor was loaded`);
  return bodies.get(id);
}
