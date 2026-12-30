/** Load the weapon recipes a player can see, sharing the cache across town, hero and combat. */
import { ITEM_TEMPLATES } from '@ascension/shared';
import { variantKey } from '../../art/variant.js';

const files = import.meta.glob(['./floors/*.js', './bows.js', './grimoires.js', './knuckles.js']);
const ready = new Map();
const collections = { knuckles: './knuckles.js', bow: './bows.js', grimoire: './grimoires.js' };
const fileOf = (id) => collections[ITEM_TEMPLATES[id]?.weapon] ?? `./floors/f${ITEM_TEMPLATES[id]?.floor}.js`;

// The first Common weapons of a region still use the models in ../weapons.js.
export const isForged = (id, rarity) => Boolean(ITEM_TEMPLATES[id]?.weapon &&
  (collections[ITEM_TEMPLATES[id].weapon] || variantKey(id, rarity) || (files[fileOf(id)] && !/^[a-z]{2}\./.test(id))));
export const forgedNow = (id, rarity) => ready.get(variantKey(id, rarity) ?? id);
export const weaponHere = (look) => {
  const weapon = look?.weapon;
  return !weapon || !isForged(weapon.id, weapon.rarity) || Boolean(forgedNow(weapon.id, weapon.rarity));
};

export async function loadForged(id, rarity) {
  const variant = variantKey(id, rarity);
  const key = variant ?? id;
  if (ready.has(key) || !isForged(id, rarity)) return ready.get(key);
  const [models, { forgeForHand }] = await Promise.all([variant ? import('./variants.js') : files[fileOf(id)](), import('./hand.js')]);
  const recipe = variant ? () => models.weaponVariant(ITEM_TEMPLATES[id], rarity) : models.default[id];
  if (recipe) ready.set(key, { recipe, forgeForHand });
  return ready.get(key);
}

/** For a loading screen: every weapon in these looks. */
export const loadWeapons = (looks) => Promise.all(looks.map((look) => look?.weapon?.id && loadForged(look.weapon.id, look.weapon.rarity).catch(() => null)));
