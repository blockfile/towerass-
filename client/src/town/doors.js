/** Where the town's doors lead, and which of them the hero comes back out of. */
const vault = Object.keys(import.meta.glob('../pages/Vault.jsx'));

/** { [placeId]: path }. A door stays shut, and is missing here, until there is a page behind it. */
export const DOORS = { gate: '/tower', forge: '/forge', market: '/shop', hall: '/party', ...(vault.length && { vault: '/vault' }), inn: '/hero' };

let last;
/** Told about every page that is shown. A fight counts as a longer stay behind the door it was entered from. */
export function visited(path) {
  if (path !== '/town' && !path.startsWith('/fight/')) last = Object.keys(DOORS).find((id) => DOORS[id] === path);
}
/** The place whose page was open just now, or undefined. */
export const cameFrom = () => last;
export const forgetDoor = () => (last = undefined);
