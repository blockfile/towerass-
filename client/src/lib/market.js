/** What the screens of the Market share: questions to the server, and how a thing for sale is told. */
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { CLASSES, ITEM_TEMPLATES, MATERIALS, POTIONS, canEquip, heroStats, levelToWear, powerOf } from '@ascension/shared';
import { api } from './api.js';
import { aClass, number } from './format.js';
import { queryClient, useChange, useMe } from './me.js';

export const THINGS = { ...MATERIALS, ...POTIONS };

/** What can be looked for, as it stands in the address of the page. */
export const FILTERS = ['kind', 'slot', 'weapon', 'rarity', 'min', 'max', 'q', 'fits', 'pay', 'sort'];

export function useListings(filters) {
  const hero = useMe().data.character.id;
  return useInfiniteQuery({
    queryKey: ['market', 'list', hero, filters],
    queryFn: ({ pageParam }) => api.get(`/market?${new URLSearchParams({ ...filters, ...(pageParam && { after: pageParam }) })}`),
    initialPageParam: '',
    getNextPageParam: (page) => page.next,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

/** { listings, sales, returned } of this hero. */
export function useStall() {
  const hero = useMe().data.character.id;
  return useQuery({ queryKey: ['market', 'mine', hero], queryFn: () => api.get('/market/mine'), staleTime: 10_000 });
}

/** What others paid for the same thing lately, and what the smith would. */
export const useWorth = ({ item, thing }) =>
  useQuery({
    queryKey: ['market', 'worth', item?.id ?? thing.id, item?.enhance],
    queryFn: () => api.get(`/market/worth?${item ? `item=${item.id}` : `thing=${thing.id}`}`),
  });

/** Something on the Market is no longer as it was: ask again wherever it is shown. */
export const marketChanged = (...what) => {
  for (const key of what.length ? what : ['list', 'mine', 'worth']) queryClient.invalidateQueries({ queryKey: ['market', key] });
};

/** Note something on a listing where it stands. It keeps its place, so nothing moves under the hand of whoever is choosing. */
const note = (id, change) =>
  queryClient.setQueriesData({ queryKey: ['market', 'list'] }, (data) => data && ({
    ...data, pages: data.pages.map((p) => ({ ...p, listings: p.listings.map((l) => (l.id === id ? { ...l, ...change } : l)) })),
  }));

/**
 * Buy a listing. What can happen between seeing and paying is part of trading and not an error: `gone` (how it ended:
 * sold, cancelled or expired) and `was` (the price before) are noted on the listing and told by whoever shows it.
 */
export const useBuy = ({ onDone } = {}) =>
  useChange('/market/buy', {
    onDone: (_outcome, { listingId }) => {
      note(listingId, { bought: true });
      marketChanged('worth');
      onDone?.();
    },
    onFail: (err, { listingId, price }) => {
      if (err.code === 'gone') note(listingId, { gone: err.data.why ?? 'unknown' });
      else if (err.code === 'changed' && err.data.price) note(listingId, { price: err.data.price, was: price });
      else return false;
      return true;
    },
  });

export const useCancel = (onDone) => useChange('/market/cancel', { onDone: (outcome) => { marketChanged('list', 'mine'); onDone?.(outcome.listing); } });

// ---- what a piece would do for this hero

const wearer = (weapon) => Object.values(CLASSES).find((c) => c.weapon === weapon);

/**
 * `diff` is the change of power if the hero wore it instead of what they wear there now. `block` says why they cannot:
 * class or level. `need` is the hero level it takes.
 */
export function fitOf(item, c) {
  const worn = c.items.find((i) => i.equipped && i.slot === item.slot) ?? null;
  const need = levelToWear(item);
  if (!canEquip(CLASSES[c.classId].weapon, item)) return { block: 'class', need, worn: null, by: aClass(wearer(ITEM_TEMPLATES[item.templateId].weapon).id) };
  const items = c.items.filter((i) => i.equipped && i !== worn);
  const { classId, level, skills } = c;
  return { block: level < need ? 'level' : null, need, worn, diff: powerOf(heroStats({ classId, level, skills, items: [...items, item] })) - c.power };
}

// ---- words

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS = [['day', 86_400_000], ['hour', 3_600_000], ['minute', 60_000]];
const span = (ms, whole) => {
  const [unit, size] = UNITS.find(([, s]) => ms >= s) ?? [];
  return unit && [whole(ms / size), unit];
};
/** "12 minutes ago", "yesterday" */
export function ago(at) {
  const s = span(Date.now() - new Date(at), Math.floor);
  return s ? relative.format(-s[0], s[1]) : 'just now';
}
/** "6 days", "1 hour" */
export function timeLeft(until) {
  const [n, unit] = span(new Date(until) - Date.now(), Math.round) ?? [1, 'minute'];
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
}
/** The price of one of a stack, with a decimal only while it is small enough to matter. */
export const each = (price, count) => (price / count < 20 ? (Math.round((price / count) * 10) / 10).toLocaleString('en-US') : number(price / count));

/** The fewest sales that say what a thing is worth. One or two can be a favour, or a trick. */
const TELLING = 3;
/** The middle of what was paid for one, or null while too few have bought it. */
export function middlePrice(recent) {
  if (recent.length < TELLING) return null;
  const paid = recent.map((r) => r.price / r.count).sort((a, b) => a - b);
  return (paid[Math.floor((paid.length - 1) / 2)] + paid[Math.ceil((paid.length - 1) / 2)]) / 2;
}
