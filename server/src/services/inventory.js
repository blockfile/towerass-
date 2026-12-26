import {
  CLASSES, INVENTORY_LIMIT, canEquip, enhanceChance, enhanceCost, rollItem, salvageYield, sellValue, shopStock,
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

export const equip = (characterId, { itemId }) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  const item = await Item.findOne({ _id: itemId, characterId }).session(session);
  if (!item) throw missingItem();
  if (item.tradeStatus === 'listed') throw illegal('listed', 'Take the item off the market first.');
  if (!canEquip(CLASSES[c.classId].weapon, item)) throw illegal('wrong_class', `A ${CLASSES[c.classId].name} cannot use this weapon.`);
  await Item.updateMany({ characterId, slot: item.slot, equipped: true }, { equipped: false }, { session });
  item.equipped = true;
  await item.save({ session });
});

export const unequip = (characterId, { itemId }) => withTransaction(async (session) => {
  await lockCharacter(characterId, session);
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
  if (items.some((i) => i.equipped || i.tradeStatus === 'listed')) throw illegal('in_use', 'Take off equipped items first.');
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

/** A failure uses up the cost but never lowers or destroys the item, and improves the next chance. */
export const enhance = (characterId, { itemId, from }) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  const item = await Item.findOne({ _id: itemId, characterId }).session(session);
  if (!item) throw missingItem();
  if (item.tradeStatus === 'listed') throw illegal('listed', 'Take the item off the market first.');
  // `from` is the level the player was shown, so a repeated click cannot buy a second, pricier attempt.
  if (from !== item.enhance) throw new GameError(409, 'changed', 'That item has changed. Check it and try again.');
  const cost = enhanceCost(item);
  if (!cost) throw illegal('max_enhance', 'This item is already at +15.');
  pay(c, cost);
  const success = secureRng().chance(enhanceChance(item));
  if (success) {
    item.enhance += 1;
    item.failStreak = 0;
  } else item.failStreak += 1;
  await c.save({ session });
  await item.save({ session });
  return { success, enhance: item.enhance };
});

export const buy = (characterId, { sku, quantity }) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  const entry = shopStock(c).find((s) => s.sku === sku);
  if (!entry) throw new GameError(404, 'no_sku', 'The shop does not sell that.');
  const n = entry.kind === 'gear' ? 1 : quantity;
  pay(c, { gold: entry.price * n });
  if (entry.kind === 'gear') {
    if ((await bagCount(characterId, session)) >= INVENTORY_LIMIT) throw illegal('bag_full', 'Your bag is full. Sell or salvage something first.');
    await Item.create([{ ...rollItem(secureRng(), entry), characterId, source: { kind: 'shop' } }], { session });
  } else c[entry.kind === 'potion' ? 'potions' : 'materials'][entry.id] += n;
  await c.save({ session });
});
