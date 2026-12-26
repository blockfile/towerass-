/**
 * Fetches the recipes of a floor's weapons when somebody carries one: `floors/f7.js` holds the five of floor 7.
 * The shapes behind them come along the first time, so that a player who holds none of them never loads any.
 */
import { ITEM_TEMPLATES } from '@ascension/shared';

const files = import.meta.glob('./floors/*.js');
const ready = new Map();
const fileOf = (id) => `./floors/f${ITEM_TEMPLATES[id]?.floor}.js`;

/** Is there a recipe file for this weapon? The first set of each region has its models in ../weapons.js. */
export const isForged = (id) => Boolean(files[fileOf(id)]) && !/^[a-z]{2}\./.test(id);
/** { recipe, forgeForHand } if it is here already. */
export const forgedNow = (id) => ready.get(id);
/** Can this look be built whole at once? */
export const weaponHere = (look) => !look?.weapon?.id || !isForged(look.weapon.id) || ready.has(look.weapon.id);
export async function loadForged(id) {
  if (ready.has(id) || !isForged(id)) return ready.get(id);
  const [{ default: recipes }, { forgeForHand }] = await Promise.all([files[fileOf(id)](), import('./hand.js')]);
  if (recipes[id]) ready.set(id, { recipe: recipes[id], forgeForHand });
  return ready.get(id);
}
/** For a loading screen: every weapon in these looks. */
export const loadWeapons = (looks) => Promise.all(looks.map((look) => look?.weapon?.id && loadForged(look.weapon.id).catch(() => null)));
