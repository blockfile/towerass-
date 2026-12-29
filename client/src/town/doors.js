/** Where the town's doors lead, and which of them the hero comes back out of. */
import { SHOPS } from '../shop/shops.js';

const vault = Object.keys(import.meta.glob('../pages/Vault.jsx'));

/** { [placeId]: path }. A door stays shut, and is missing here, until there is a page behind it. */
export const DOORS = { gate: '/tower', forge: '/forge', market: '/market', still: '/still', hall: '/party', ...(vault.length && { vault: '/vault' }), inn: '/hero', arena: '/arena' };

export const entrance = (place) => (Object.hasOwn(SHOPS, place) ? '/shop/' + place : DOORS[place]);

/**
 * Most destinations reopen in town. Keep wallet callbacks and shared Arena links direct.
 */
export const beginAt = (path) => {
  const [page] = path.split('?');
  return page !== DOORS.vault && page !== DOORS.arena && Object.keys(DOORS).some((id) => DOORS[id] === page || entrance(id) === page) ? '/town' : path;
};

let last;
/**
 * Told about every page that is shown, with the door it was entered by, if it was. A fight counts as a longer stay
 * behind that door. Whoever opened a page from the header comes back to where they stood: the server knows the spot.
 */
export function visited(path, door) {
  if (path === '/town' || path.startsWith('/fight/') || path.startsWith('/arena/')) return;
  if (door) last = door;
  else if (DOORS[last] !== path && entrance(last) !== path) last = undefined;
}
/** The place whose door the hero went through, or undefined. */
export const cameFrom = () => last;
export const forgetDoor = () => (last = undefined);
