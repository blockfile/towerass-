import {
  CLASSES, INVENTORY_LIMIT, canEquip, draughtPrice, enhanceCost, enhanceResult, levelToWear, salvageYield, sellValue,
} from '@ascension/shared';
import { GameError, illegal } from '../lib/errors.js';
import { withTransaction } from '../lib/tx.js';
import { Character, Item } from '../models/index.js';
import { secureRng } from './characters.js';

const missingItem = () => new GameError(404, 'no_item', 'You no longer have that item.');

/** Load and lock the character: bumping a field makes concurrent changes to the same hero run one after another. */
export async function lockCharacter(id, session) {
  return Character.findOneAndUpdate({ _id: id }, { $set: { updatedAt: new Date() } }, { session, returnDocument: 'after' });
}

export async function bagCount(characterId, session) {
  return Item.countDocuments({ characterId, equipped: false }).session(session);
}

export function pay(character, { gold = 0, materials = {} }) {
  if (character.gold < gold) throw illegal('no_gold', 'Not enough Gold.');
  for (const [id, n] of Object.entries(materials)) if (character.materials[id] < n) throw illegal('no_materials', 'Not enough materials.');
  character.gold -= gold;
  for (const [id, n] of Object.entries(materials)) character.materials[id] -= n;
}

/** Otherwise one set of gear could fight in several places at once. */
function notFighting(character) {
  if (character.fightId) throw new GameError(409, 'in_fight', 'Your hero is in a fight. You can change gear when it is over.');
}

export const equip = (characterId, { itemId }) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  const item = await Item.findOne({ _id: itemId, characterId }).session(session);
  if (!item) throw missingItem();
  if (item.tradeStatus === 'listed') throw illegal('listed', 'Take the item off the market first.');
  if (!canEquip(CLASSES[c.classId].weapon, item)) throw illegal('wrong_class', `A ${CLASSES[c.classId].name} cannot use this weapon.`);
  const level = levelToWear(item);
  if (c.level < level) throw illegal('level', `Your hero must reach level ${level} to wear this.`);
  notFighting(c);
  await Item.updateMany({ characterId, slot: item.slot, equipped: true }, { equipped: false }, { session });
  item.equipped = true;
  await item.save({ session });
});

export const unequip = (characterId, { itemId }) => withTransaction(async (session) => {
  notFighting(await lockCharacter(characterId, session));
  if ((await bagCount(characterId, session)) >= INVENTORY_LIMIT) throw illegal('bag_full', 'Your bag is full. Sell or salvage something first.');
  const r = await Item.updateOne({ _id: itemId, characterId, equipped: true }, { equipped: false }, { session });
  if (!r.matchedCount) throw missingItem();
});

/** Sell or salvage items from the bag. All or nothing. */
export const dispose = (characterId, { itemIds, mode }) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  const ids = [...new Set(itemIds)];
  const items = await Item.find({ _id: { $in: ids }, characterId }).session(session);
  if (items.length !== ids.length) throw missingItem();
  if (items.some((i) => i.equipped)) throw illegal('in_use', 'Take off equipped items first.');
  if (items.some((i) => i.tradeStatus === 'listed')) throw illegal('listed', 'Take the item off the market first.');
  const gained = { gold: 0, materials: {} };
  for (const item of items) {
    if (mode === 'sell') gained.gold += sellValue(item);
    else for (const [k, n] of Object.entries(salvageYield(item))) gained.materials[k] = (gained.materials[k] ?? 0) + n;
  }
  c.gold += gained.gold;
  for (const [k, n] of Object.entries(gained.materials)) c.materials[k] += n;
  await c.save({ session });
  await Item.deleteMany({ _id: { $in: ids }, characterId }, { session });
  return gained;
});

/**
 * One try at the forge. It costs the same whatever comes of it: see enhanceOdds in the shared rules. `from` and `flaw` are what
 * the player was shown, so a repeated click cannot buy a second try, and nobody risks a break they have not agreed to: a piece
 * can come back to the same level cracked.
 */
export const enhance = (characterId, { itemId, from, flaw }) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  const item = await Item.findOne({ _id: itemId, characterId }).session(session);
  if (!item) throw missingItem();
  if (item.tradeStatus === 'listed') throw illegal('listed', 'Take the item off the market first.');
  if (from !== item.enhance || (flaw ?? null) !== (item.flaw ?? null)) throw new GameError(409, 'changed', 'That item has changed. Check it and try again.');
  if (item.flaw === 'broken') throw illegal('broken', 'This item is broken and can never be enhanced again.');
  const cost = enhanceCost(item);
  if (!cost) throw illegal('max_enhance', 'This item is already at +15.');
  pay(c, cost);
  const { result, ...after } = enhanceResult(item, 100 * secureRng().next());
  /** Whether this is the failure that left the crack. */
  const first = result === 'back' && !item.flaw;
  Object.assign(item, after);
  await c.save({ session });
  await item.save({ session });
  return { result, first, ...after };
});

/** What the Still sells. */
export const buyDraught = (characterId, { id, quantity }) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  pay(c, { gold: draughtPrice(id, c.progress) * quantity });
  c.potions[id] += quantity;
  await c.save({ session });
});
