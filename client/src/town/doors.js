/** Where the town's doors lead, and which of them the hero comes back out of. */
import { SHOPS } from '../shop/shops.js';

const vault = Object.keys(import.meta.glob('../pages/Vault.jsx'));

/** { [placeId]: path }. A door stays shut, and is missing here, until there is a page behind it. */
export const DOORS = { gate: '/tower', forge: '/forge', market: '/market', still: '/still', hall: '/party', ...(vault.length && { vault: '/vault' }), inn: '/hero' };

export const entrance = (place) => (Object.hasOwn(SHOPS, place) ? '/shop/' + place : DOORS[place]);

/**
 * The game always begins in town, whatever page was open when it was closed or reloaded. Only the Vault can be opened
 * directly, because a wallet app may lead back to it.
 */
export const beginAt = (path) => {
  const [page] = path.split('?');
  return page !== DOORS.vault && Object.keys(DOORS).some((id) => DOORS[id] === page || entrance(id) === page) ? '/town' : path;
};

let last;
/**
 * Told about every page that is shown, with the door it was entered by, if it was. A fight counts as a longer stay
 * behind that door. Whoever opened a page from the header comes back to where they stood: the server knows the spot.
 */
export function visited(path, door) {
  if (path === '/town' || path.startsWith('/fight/')) return;
  if (door) last = door;
  else if (DOORS[last] !== path && entrance(last) !== path) last = undefined;
}
/** The place whose door the hero went through, or undefined. */
export const cameFrom = () => last;
export const forgetDoor = () => (last = undefined);
