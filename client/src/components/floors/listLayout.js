/**
 * Where everything in the floor list stands, counted in cells from the top. A heading and a floor take one cell, the card
 * takes more. The list is always a whole number of cells high, so nothing is cut when it rests. The first cell in view is
 * the heading of the region, which stays while its floors pass below it.
 */
import { TOP_FLOOR } from '@ascension/shared';
import { REGION_LIST, floorsIn } from '../../lib/tower.js';

/** Height of a cell, before the list is divided evenly. In pixels at the usual text size. */
export const CELL = 57;
export const REGIONS_DOWN = [...REGION_LIST].reverse().map((region) => ({ region, ids: floorsIn(region).map((f) => f.id).reverse() }));

const nearest = (list, to) => list.reduce((best, n) => (Math.abs(n - to) < Math.abs(best - to) ? n : best));

/** `next` is the floor to beat next, or null when all are beaten: then the last floor has the card. `count`: cells in view. */
export function layoutOf(next, count) {
  const card = next ?? TOP_FLOOR;
  // A short list keeps room for the floors around the card.
  const tall = count < 9 ? 2 : 3;
  const size = (id) => (id === card ? tall : 1);
  const top = {};
  const order = [];
  const heads = new Set();
  let total = 0;
  for (const { ids } of REGIONS_DOWN) {
    heads.add(total++);
    for (const id of ids) {
      top[id] = total;
      total += size(id);
      order.push(id);
    }
  }
  const starts = new Set(Object.values(top));

  /** On which side the next floor is out of sight when the list is turned to `from`: above, below or null. */
  const missing = (from) => {
    if (!next || (top[next] > from && top[next] + tall <= from + count)) return null;
    return top[next] > from ? 'below' : 'above';
  };
  /** First cell that is out of view below, or behind the way back to the next floor, which covers the last cell. */
  const bottom = (from) => from + count - (missing(from) ? 1 : 0);
  const seen = (id, from) => top[id] > from && top[id] + size(id) <= bottom(from);

  // Some bare ground under floor 1, where the way back would cover it or a heading would end up under another.
  let end = total - count;
  while (!starts.has(end + 1) || bottom(end) < total) end++;

  /** All places where the list may rest: with a whole floor right under the heading, and one or a whole card at the bottom. */
  const rests = [];
  for (let from = 0; from <= end; from++) {
    const last = bottom(from) - 1;
    const cut = top[card] <= last && top[card] + tall - 1 > last;
    if (from === 0 || (starts.has(from + 1) && !heads.has(last) && !cut)) rests.push(from);
  }

  /** The nearest of them, or the nearest in one direction. */
  const rest = (to, by = 0) => (by > 0 ? rests.find((r) => r >= to) ?? end : by < 0 ? rests.findLast((r) => r <= to) ?? 0 : nearest(rests, to));

  /** Where to turn the list so that a floor is in sight: moving as little as possible, or bringing it to the middle. */
  const show = (id, from, middle) => {
    const good = rests.filter((r) => seen(id, r));
    const close = nearest(good, from);
    return !middle && Math.abs(close - from) <= 3 ? close : nearest(good, top[id] + size(id) / 2 - (count + 1) / 2);
  };

  /** How high in the Tower a place in the list is, in floors above the ground. */
  const heightAt = (cell) => {
    const id = order.find((f) => cell < top[f] + size(f));
    return id ? id - Math.max(0, cell - top[id]) / size(id) : 0;
  };
  /** The other way round. */
  const cellAt = (height) => {
    const id = Math.min(TOP_FLOOR, Math.max(1, Math.ceil(height)));
    return top[id] + (id - height) * size(id);
  };
  return { tail: end + count - total, tall, top, rests, missing, seen, rest, show, heightAt, cellAt };
}
