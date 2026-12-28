import { CARD_COPY_LIMIT, CARD_DEFS, SLOTS, cardCapacity } from '@ascension/shared';

export const catalogue = Object.values(CARD_DEFS);
export const socketSlots = [...new Set(catalogue.map(card => card.slot))];

export function counts(ids = []) {
  const totals = {};
  for (const id of ids) totals[id] = (totals[id] ?? 0) + 1;
  return totals;
}

export function collection(character) {
  const loose = character.cards ?? {};
  const socketed = counts(character.items.flatMap(item => item.cards ?? []));
  const discovered = new Set(character.cardAlbum);
  return catalogue.map(card => ({
    ...card,
    loose: loose[card.id] ?? 0,
    socketed: socketed[card.id] ?? 0,
    found: discovered.has(card.id) || !!(loose[card.id] || socketed[card.id]),
  }));
}

export function filterCards(cards, { search = '', slot, rank, status }) {
  const text = search.trim().toLowerCase();
  const floor = /^(?:floor\s*)?(\d+)$/.exec(text);
  return cards.filter(card => {
    if (slot && card.slot !== slot || rank && card.rank !== rank) return false;
    if (status === 'missing' ? card.found : status && !card[status]) return false;
    if (floor) return card.floor === Number(floor[1]);
    return !text || [card.name, card.family, card.effect, card.region, card.room, SLOTS[card.slot].name]
      .some(field => field.toLowerCase().includes(text));
  });
}

export function compatibleItems(items, card) {
  return items.filter(item => item.slot === card.slot && item.tradeStatus !== 'listed' && cardCapacity(item))
    .sort((a, b) => Number(!!b.equipped) - Number(!!a.equipped) || b.level - a.level);
}

export function insertBlock(card, item) {
  if (!item) return 'No compatible gear available.';
  const ids = item.cards ?? [];
  if (ids.filter(id => id === card.id).length >= CARD_COPY_LIMIT) return 'Two-copy limit reached. Choose a different card.';
  if (ids.length >= cardCapacity(item)) return 'All sockets filled. Remove a card to make space.';
  if (!card.loose) return 'No loose copies. Find this card in the Tower or on the market.';
  return '';
}
