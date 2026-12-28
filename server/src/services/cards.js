import { CARD_DEFS } from '@ascension/shared';
import { illegal } from '../lib/errors.js';

/** The caller holds the character lock and saves it in the same transaction as the transfer. */
function count(c, cardId, amount) {
  if (!Object.hasOwn(CARD_DEFS, cardId)) throw illegal('bad_card', 'Unknown monster card.');
  if (!Number.isSafeInteger(amount) || amount < 1) throw illegal('bad_quantity', 'Choose a positive number of cards.');
  c.cards ??= {};
  return c.cards[cardId] ?? 0;
}

export function addCard(c, cardId, amount = 1) {
  const held = count(c, cardId, amount);
  c.cards[cardId] = held + amount;
  c.markModified('cards');
  c.cardAlbum ??= [];
  if (!c.cardAlbum.includes(cardId)) c.cardAlbum.push(cardId);
}

export function removeCard(c, cardId, amount = 1) {
  const held = count(c, cardId, amount);
  if (held < amount) throw illegal('no_card', 'You do not have enough loose copies of that card.');
  if (held === amount) delete c.cards[cardId];
  else c.cards[cardId] -= amount;
  c.markModified('cards');
}
