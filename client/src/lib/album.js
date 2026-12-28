import { CARD_COPY_LIMIT, CARD_DEFS, ITEM_TEMPLATES, MAX_WEAPON_SOCKETS, SLOTS, cardCapacity, socketCost } from '@ascension/shared';

export const catalogue = Object.values(CARD_DEFS);
export const socketSlots = [...new Set(catalogue.map(card => card.slot))];

/** Show every position on a weapon, including those the smith can still unlock. */
export function socketLayout(item) {
  const capacity = cardCapacity(item);
  const weapon = ITEM_TEMPLATES[item?.templateId]?.slot === 'weapon';
  const total = weapon ? MAX_WEAPON_SOCKETS : capacity;
  const slots = Array.from({ length: total }, (_, n) =>
    n >= capacity ? 'locked' : item.cards?.[n] ? 'filled' : 'empty');
  const filled = slots.filter(state => state === 'filled').length;
  const locked = total - capacity;
  const summary = [filled && filled + ' filled', capacity > filled && (capacity - filled) + ' empty', locked && locked + ' locked']
    .filter(Boolean).join(' · ');
  const installed = Object.entries(counts(item?.cards)).map(([id, n]) =>
    CARD_DEFS[id].name + (n > 1 ? ' ×' + n : '')).join(', ');
  return { weapon, capacity, slots, summary, installed };
}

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

/** The smith works from the selected piece, so only loose cards that fit belong in the picker. */
export function looseCards(character, item) {
  if (item.tradeStatus === 'listed' || !cardCapacity(item)) return [];
  return Object.entries(character.cards ?? {})
    .filter(([id, n]) => n > 0 && CARD_DEFS[id]?.slot === item.slot)
    .map(([id, loose]) => ({ ...CARD_DEFS[id], loose }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Prefer a weapon the smith can expand, then one with all sockets open. */
export function socketPriority(item) {
  if (socketCost(item)) return 0;
  if (item.slot === 'weapon') return 1;
  return cardCapacity(item) ? 2 : 3;
}

export function insertBlock(card, item) {
  if (!item) return 'No compatible gear available.';
  const ids = item.cards ?? [];
  if (ids.filter(id => id === card.id).length >= CARD_COPY_LIMIT) return 'Two-copy limit reached. Choose a different card.';
  if (ids.length >= cardCapacity(item)) return socketCost(item)
    ? 'All open sockets filled. Add a socket or remove a card.'
    : 'All sockets filled. Remove a card to make space.';
  if (!card.loose) return 'No loose copies. Find this card in the Tower or on the market.';
  return '';
}
