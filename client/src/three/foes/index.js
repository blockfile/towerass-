/**
 * The bodies of all enemies, one file per floor: f001.js to f100.js export builders by enemy id, and are fetched only
 * when that floor is needed. Whoever shows an enemy waits for loadFloor or loadFoe first; after that, bodyOf answers.
 * How to make one: README.md.
 */
import { ENEMIES, floorOf } from '@ascension/shared';

const FILES = import.meta.glob('./f*.js');
const bodies = new Map();
const floors = new Map();

const standIn = async (id) => bodies.set(id, (await import('./standins.js')).standIn(id)); // STAND-IN

async function fetchFloor(floorId) {
  const file = FILES[`./f${String(floorId).padStart(3, '0')}.js`];
  let made = {};
  try {
    made = (await file?.()) ?? {};
  } catch (err) {
    if (!import.meta.env.DEV) throw err;
    console.error(`floor ${floorId} has no bodies:`, err); // STAND-IN: one broken file must not stop everyone while floors are being built
  }
  const { boss, minions } = floorOf(floorId);
  await Promise.all([boss, ...minions].map((id) => {
    if (bodies.has(id)) return null;
    return made[id] ? bodies.set(id, made[id]) : standIn(id);
  }));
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
export const loadFoe = (id) => (ENEMIES[id].floorId ? loadFloor(ENEMIES[id].floorId) : standIn(id)); // STAND-IN: in the end every enemy has a floor
export function floorReady(floorId) {
  const { boss, minions } = floorOf(floorId);
  return [boss, ...minions].every((id) => bodies.has(id));
}
/** The builder of an enemy whose floor has been loaded. */
export function bodyOf(id) {
  if (!bodies.has(id)) throw new Error(`${id} is drawn before its floor was loaded`);
  return bodies.get(id);
}
