import {
  CARD_DEFS, CLASSES, INVENTORY_LIMIT, ITEM_TEMPLATES, MARKET, MATERIALS, POTIONS, canEquip, canTrade, feeOf, goodsName, heroStats, highestCleared,
  kindOfThing, levelToBuy, powerOf, rarityRank, sellBlock, sellValue, strengthOf, thingName, tooWeak, wearableLevel, wearableStrength,
} from '@ascension/shared';
import { GameError, illegal } from '../lib/errors.js';
import { log } from '../lib/logger.js';
import { withTransaction } from '../lib/tx.js';
import { Character, Item, LISTING_ORDERS, Listing, Sale } from '../models/index.js';
import { addCard, removeCard } from './cards.js';
import { buildOf, itemView } from './characters.js';
import { bagCount, guardReserve, lockCharacter, pay } from './inventory.js';

const PAGE = 24;
const LIVE = { $in: ['open', 'held'] };
/** Up to this many matches are sorted in memory; with more of them, walking along the order finds a page sooner. */
const FEW = 4000;
/** So many of the strongest a hero can wear are tried on for the order `best`. */
const TRIED = 240;
const WEEK = MARKET.days * 86400_000;

const ENDED = { sold: 'That has just been sold.', cancelled: 'The seller has taken that back.', expired: 'That is not for sale any more. Its time was over.' };
/** `why` is how it ended, as far as that is known. */
function gone(listing) {
  const why = ['open', 'held'].includes(listing?.status) ? 'expired' : listing?.status;
  return new GameError(404, 'gone', ENDED[why] ?? 'That is not for sale any more.', { why });
}
const missingItem = () => new GameError(404, 'no_item', 'You no longer have that item.');
const same = (a, b) => String(a) === String(b);
const purse = (character, kind) => character[kind === 'potion' ? 'potions' : 'materials'];

const goodsView = ({ kind, item, thing }) => (kind === 'gear' ? { kind, item: itemView(item) } : { kind, thing: { id: thing.id, count: thing.count, floor: thing.floor } });
const listingView = (l, viewerId) => ({
  id: String(l._id), ...goodsView(l.item ? { ...l, item: { ...l.item, needs: levelToBuy(l.item) } } : l), currency: l.currency, price: l.price,
  seller: { name: l.seller.name, classId: l.seller.classId }, mine: same(l.sellerId, viewerId), at: l.at, until: l.until,
});

// ---------------------------------------------------------------- looking around

const fold = (text) => text.normalize('NFKC').toLowerCase().replaceAll('’', '\'');
const WARES = [
  ...Object.values(ITEM_TEMPLATES).map((t) => ({ id: t.id, kind: 'gear', slot: t.slot, weapon: t.weapon, name: fold(t.name) })),
  ...Object.values(MATERIALS).map((m) => ({ id: m.id, kind: 'material', name: fold(m.name) })),
  ...Object.values(CARD_DEFS).map(({ id, slot, rank }) => ({ id, kind: 'card', slot, rank, name: fold(thingName(id)) })),
  ...Object.values(POTIONS).map((p) => ({ id: p.id, kind: 'potion', name: fold(p.name) })),
];

/** Higher first by level, then by rarity; and the other way round. Stacks have neither and come last. */
const levelOrder = (level, rank) => level * 10 + rank;
const rarityOrder = (level, rank) => (rank + 1) * 1000 + level;

/** The search, as the database wants it. Names are looked up here, so what somebody types never gets there. */
function filterOf({ kind, slot, rank, weapon, rarity, min, max, q, seller, fits, pay: affordable }, hero) {
  const filter = { status: 'open', until: { $gt: new Date() } };
  if (seller) filter['seller.name'] = seller;
  const gearOnly = (slot && kind !== 'card') || weapon || rarity || min || max || fits;
  if (kind || rank || gearOnly || q || affordable) {
    const part = q && fold(q);
    const mine = CLASSES[hero.classId].weapon;
    const wares = WARES.filter((w) => (!kind || w.kind === kind) && (!gearOnly || w.kind === 'gear') && (!slot || w.slot === slot) && (!weapon || w.weapon === weapon)
      && (!rank || w.rank === rank) && (!part || w.name.includes(part)) && (!fits || canEquip(mine, { templateId: w.id })));
    // The kind is in every filter, because the index for searches starts with it.
    filter.kind = { $in: [...new Set(wares.map((w) => w.kind))] };
    if (slot || rank || weapon || q || fits) filter.ware = { $in: wares.map((w) => w.id) };
  }
  if (rarity) filter.rarity = rarity;
  if (fits && wearableStrength(hero.level) < Infinity) filter.strength = { $lte: wearableStrength(hero.level) };
  if (affordable) filter.price = { $lte: hero.gold };
  const most = Math.min(max ?? Infinity, fits ? wearableLevel(hero.level) : Infinity);
  if (min || most < Infinity) filter.level = { ...(min && { $gte: min }), ...(most < Infinity && { $lte: most }) };
  return filter;
}

/** The part of an order where the matches are, so that the walk along it starts there. */
function stretch(field, { rarity, level, price }) {
  if (field === 'price' && price) return { price };
  if (field === 'byRarity' && rarity) return { byRarity: { $gte: rarityOrder(0, rarityRank(rarity)), $lt: rarityOrder(0, rarityRank(rarity) + 1) } };
  if (field === 'byLevel' && level) return { byLevel: { ...(level.$gte && { $gte: levelOrder(level.$gte, 0) }), ...(level.$lte && { $lt: levelOrder(level.$lte + 1, 0) }) } };
  return {};
}

/** A cursor is the last listing's place in the order. New listings and sold ones do not move the others. */
function beyond([field, way], after) {
  if (!after) return {};
  const [value, id] = after.split('_');
  const at = field === 'at' ? new Date(Number(value)) : Number(value);
  const further = way > 0 ? '$gt' : '$lt';
  return { [field]: { [`${further}e`]: at }, $or: [{ [field]: { [further]: at } }, { [field]: at, _id: { [further]: id } }] };
}

/** The strongest pieces a hero can wear, in the order of the power each would add. Nothing of their own is among them. */
async function best(hero, input) {
  const [worn, found] = await Promise.all([
    Item.find({ characterId: hero._id, equipped: true }).lean(),
    Listing.find(filterOf({ ...input, fits: true }, hero)).sort({ strength: -1, _id: -1 }).limit(TRIED).hint('by_strength').lean(),
  ]);
  const build = buildOf(hero);
  const now = powerOf(heroStats({ ...build, items: worn }));
  const gain = ({ item }) => powerOf(heroStats({ ...build, items: [...worn.filter((i) => i.slot !== item.slot), item] })) - now;
  const ranked = found.filter((l) => !same(l.sellerId, hero._id)).map((l) => ({ l, key: gain(l), id: String(l._id) })).sort((a, b) => b.key - a.key || (a.id < b.id ? 1 : -1));
  const [key, id] = input.after?.split('_') ?? [];
  const rest = input.after ? ranked.filter((r) => r.key < Number(key) || (r.key === Number(key) && r.id < id)) : ranked;
  const page = rest.slice(0, PAGE);
  return { listings: page.map(({ l }) => listingView(l, hero._id)), next: rest.length > PAGE ? `${page.at(-1).key}_${page.at(-1).id}` : null, total: ranked.length };
}

export async function browse(characterId, input) {
  const hero = await Character.findById(characterId).lean();
  if (input.sort === 'best') return best(hero, input);
  const filter = filterOf(input, hero);
  const stacks = input.kind && input.kind !== 'gear';
  // Stacks have neither level nor rarity. Looking for them along those orders would lead past all the gear.
  const sort = filter.kind && !filter.kind.$in.includes('gear') && ['level', 'rarity'].includes(input.sort) ? 'new' : input.sort;
  const order = LISTING_ORDERS[stacks && LISTING_ORDERS[`${sort}Each`] ? `${sort}Each` : sort];
  const total = await Listing.countDocuments(filter).hint(filter.kind ? 'wares' : { until: 1 });
  const [field, way] = order;
  const wide = total > FEW;
  const found = total && await Listing.find({ $and: [filter, beyond(order, input.after), wide ? stretch(field, filter) : {}] })
    .sort({ [field]: way, _id: way }).limit(PAGE + 1).hint(wide ? `by_${field}` : 'wares').lean();
  const page = (found || []).slice(0, PAGE);
  const last = page.at(-1);
  return { listings: page.map((l) => listingView(l, characterId)), next: found.length > PAGE ? `${Number(last[field])}_${last._id}` : null, total };
}

const saleView = (s) => ({ id: String(s._id), ...goodsView(s), currency: s.currency, price: s.price, fee: s.fee, got: s.got, buyer: s.buyerName, at: s.at, seen: s.seen });

export async function mine(characterId) {
  const [listings, sales, returned] = await Promise.all([
    Listing.find({ sellerId: characterId, status: LIVE, until: { $gt: new Date() } }).sort({ at: -1, _id: -1 }).lean(),
    Sale.find({ sellerId: characterId }).sort({ at: -1, _id: -1 }).limit(50).lean(),
    Listing.find({ sellerId: characterId, status: 'expired', closedAt: { $gt: new Date(Date.now() - WEEK) } }).sort({ closedAt: -1, _id: -1 }).limit(MARKET.listings).lean(),
  ]);
  return { listings: listings.map((l) => listingView(l, characterId)), sales: sales.map(saleView), returned: returned.map((l) => ({ id: String(l._id), ...goodsView(l), at: l.closedAt })) };
}

/** What others really paid for the same thing, and what the smith would. */
export async function worth(characterId, { item: itemId, thing }) {
  const item = itemId && await Item.findById(itemId).lean();
  if (itemId && !(item && (same(item.characterId, characterId) || item.tradeStatus === 'listed'))) throw missingItem();
  const sales = await Sale.find({ counts: true, currency: 'gold', ware: thing ?? item.templateId, rarity: item?.rarity ?? null }).sort({ at: -1 }).limit(10).lean();
  return {
    recent: sales.map((s) => ({ price: s.price, count: s.thing?.count ?? 1, at: s.at, ...(s.item && { level: s.item.level, enhance: s.item.enhance, flaw: s.item.flaw }) })),
    smith: item ? sellValue(item) : null,
  };
}

// ---------------------------------------------------------------- selling

function mayTrade(character) {
  if (!canTrade(character)) throw illegal('new_hero', `Clear floor ${MARKET.floor} first. Then you can trade with others.`);
}

const REFUSAL = {
  socketed: 'Remove all cards from this item before listing it.',
  equipped: 'Take the item off before you sell it.',
  bound: 'This item belongs to your hero and cannot be sold to others.',
  listed: 'This item is on the market already.',
};

async function takeGear(character, itemId, session) {
  guardReserve(character, [itemId]);
  const item = await Item.findOne({ _id: itemId, characterId: character._id }).session(session);
  if (!item) throw missingItem();
  const view = itemView(item.toObject());
  const block = sellBlock(view);
  if (block) throw illegal(block, REFUSAL[block]);
  item.tradeStatus = 'listed';
  await item.save({ session });
  const { rarity, level } = item;
  return { kind: 'gear', ware: item.templateId, itemId, item: item.toObject(), rarity, level, strength: strengthOf(item), byLevel: levelOrder(level, rarityRank(rarity)), byRarity: rarityOrder(level, rarityRank(rarity)) };
}

function takeStack(character, { thing: id, count }) {
  const kind = kindOfThing(id);
  if (kind === 'card') {
    removeCard(character, id, count);
    return { kind, ware: id, thing: { id, count } };
  }
  const has = purse(character, kind);
  if (has[id] < count) throw kind === 'potion' ? illegal('no_potions', 'You do not have that many draughts.') : illegal('no_materials', 'You do not have that many materials.');
  has[id] -= count;
  return { kind, ware: id, thing: { id, count, ...(kind === 'potion' && { floor: highestCleared(character.progress ?? {}) }) } };
}

function giveStack(character, { kind, thing: { id, count } }) {
  if (kind === 'card') addCard(character, id, count);
  else purse(character, kind)[id] += count;
}

/**
 * Since when something is for sale. Taking it down and putting it up again within a week does not make it new, or one seller
 * could stay in front of everybody for nothing.
 */
async function listedSince({ sellerId, ware, itemId }, session) {
  const now = new Date();
  const before = await Listing.findOne({ sellerId, status: 'cancelled', ware, at: { $gt: new Date(now - WEEK) }, ...(itemId && { itemId }) }).sort({ at: -1 }).select('at').session(session).lean();
  return { at: before?.at ?? now, until: new Date(now.getTime() + WEEK) };
}

const eachOf = (price, thing) => Math.round((price * 1000) / (thing?.count ?? 1));

export const list = (characterId, input) => withTransaction(async (session) => {
  const c = await lockCharacter(characterId, session);
  mayTrade(c);
  if ((await Listing.countDocuments({ sellerId: characterId, status: LIVE }).session(session)) >= MARKET.listings) {
    throw illegal('too_many', `You can have ${MARKET.listings} things on the market at a time.`);
  }
  const goods = input.itemId ? await takeGear(c, input.itemId, session) : takeStack(c, input);
  await c.save({ session });
  const [listing] = await Listing.create([{
    ...goods, sellerId: c._id, seller: { name: c.name, classId: c.classId }, currency: 'gold', price: input.price, each: eachOf(input.price, goods.thing),
    ...(await listedSince({ sellerId: c._id, ...goods }, session)),
  }], { session });
  return { listing: listingView(listing.toObject(), characterId) };
});

function checkOpen(listing) {
  if (!listing || !['open', 'held'].includes(listing.status) || listing.until <= new Date()) throw gone(listing);
  if (listing.status === 'held') throw new GameError(409, 'held', 'Somebody is paying for this right now. Try again in a few minutes.');
}

/** One of this hero's own listings, with the hero locked. */
async function ownListing(characterId, listingId, session) {
  const c = await lockCharacter(characterId, session);
  const listing = await Listing.findOne({ _id: listingId, sellerId: characterId }).session(session);
  return { c, listing };
}

export const reprice = (characterId, { listingId, price }) => withTransaction(async (session) => {
  const { listing } = await ownListing(characterId, listingId, session);
  checkOpen(listing);
  Object.assign(listing, { price, each: eachOf(price, listing.thing) });
  await listing.save({ session });
  return { listing: listingView(listing.toObject(), characterId) };
});

/** Take a listing off the market and give the goods back to `c`, who is locked and gets saved. */
async function withdraw(c, listing, status, session) {
  Object.assign(listing, { status, closedAt: new Date() });
  await listing.save({ session });
  if (listing.kind === 'gear') await Item.updateOne({ _id: listing.itemId, characterId: c._id, tradeStatus: 'listed' }, { tradeStatus: 'tradable' }, { session });
  else {
    giveStack(c, listing);
    await c.save({ session });
  }
}

export const cancel = (characterId, { listingId }) => withTransaction(async (session) => {
  const { c, listing } = await ownListing(characterId, listingId, session);
  // Past its time but still here: it goes back now instead of a moment later.
  if (listing?.status !== 'open') checkOpen(listing);
  await withdraw(c, listing, 'cancelled', session);
  return { listing: listingView(listing.toObject(), characterId) };
});

/**
 * Give back everything whose time is over. Safe to run at any moment and any number of times. `tell` hears of each one,
 * for the seller; `stopped` ends it early.
 */
export async function returnExpired({ now = new Date(), tell = () => {}, stopped = () => false } = {}) {
  const over = await Listing.find({ status: 'open', until: { $lte: now } }).sort({ until: 1 }).select('sellerId').lean();
  for (const { _id, sellerId } of over) {
    if (stopped()) return;
    try {
      const news = await withTransaction(async (session) => {
        const c = await lockCharacter(sellerId, session);
        const listing = await Listing.findOne({ _id, status: 'open' }).session(session);
        if (!listing) return null;
        await withdraw(c, listing, 'expired', session);
        return { accountId: String(c.accountId), hero: c.name, what: goodsName(listing) };
      });
      if (news) tell(news);
    } catch (err) {
      log.error(`could not return listing ${_id}: ${err.message}`);
    }
  }
}

/** Look for listings whose time is over, now and then every `every` ms. stop() waits for the one being returned. */
export function watchExpiry({ every = 30_000, tell } = {}) {
  let timer;
  let running;
  let stopped = false;
  const look = () => {
    running = returnExpired({ tell, stopped: () => stopped }).catch((err) => log.error(`could not look for old listings: ${err.message}`)).then(() => {
      if (!stopped) timer = setTimeout(look, every).unref();
    });
  };
  look();
  return {
    stop() {
      stopped = true;
      clearTimeout(timer);
      return running;
    },
  };
}

// ---------------------------------------------------------------- buying

/** Both heroes, locked in one order for everybody, so that two people buying from each other never wait in a circle. */
async function lockBoth(ids, session) {
  const locked = {};
  for (const id of ids.map(String).sort()) locked[id] = await lockCharacter(id, session);
  return ids.map((id) => locked[String(id)]);
}

/**
 * Does this price say something about worth? Heroes of one account can agree on any, and so can two friends. So within a week
 * a buyer counts once for the same thing, and so do two people who buy it from each other.
 */
async function counts({ ware, rarity, seller, buyer, at }, session) {
  if (same(seller.accountId, buyer.accountId)) return false;
  return !(await Sale.exists({
    counts: true, ware, rarity: rarity ?? null, at: { $gt: new Date(at - WEEK) }, buyerAccountId: { $in: [buyer.accountId, seller.accountId] },
    $or: [{ buyerAccountId: buyer.accountId }, { sellerAccountId: buyer.accountId }],
  }).session(session));
}

/**
 * Close a listing as sold: the goods go to the buyer and the sale is written down. How it was paid is not its business,
 * and it refuses nothing, because by then somebody has paid. Both heroes are locked; the buyer gets saved.
 */
export async function handOver({ listing, seller, buyer, session }) {
  const at = new Date();
  const { kind, ware, rarity, itemId, thing, currency, price } = listing;
  let item;
  if (kind === 'gear') {
    item = await Item.findOneAndUpdate({ _id: itemId, characterId: seller._id, tradeStatus: 'listed', 'cards.0': { $exists: false } }, { characterId: buyer._id, tradeStatus: 'tradable', ownedAt: at, needs: levelToBuy(listing.item) }, { session, returnDocument: 'before' }).lean();
    if (!item) throw new GameError(409, 'changed', 'That item has changed and can no longer be traded.');
    Object.assign(item, { tradeStatus: 'tradable', needs: levelToBuy(item) });
  } else giveStack(buyer, listing);
  await buyer.save({ session });
  Object.assign(listing, { status: 'sold', closedAt: at });
  await listing.save({ session });
  const fee = feeOf(price, currency);
  const [sale] = await Sale.create([{
    listingId: listing._id, kind, ware, rarity, itemId, item, thing, currency, price, fee, got: price - fee,
    sellerId: seller._id, buyerId: buyer._id, sellerName: seller.name, buyerName: buyer.name, sellerAccountId: seller.accountId, buyerAccountId: buyer.accountId, at,
    counts: await counts({ ware, rarity, seller, buyer, at }, session),
  }], { session });
  return sale;
}

/** Everything that can speak against a purchase. */
async function checkPurchase(listing, buyer, price, session = null) {
  checkOpen(listing);
  mayTrade(buyer);
  if (listing.price !== price) throw new GameError(409, 'changed', 'The price has changed. Check it and try again.', { price: listing.price });
  if (tooWeak(listing.thing, buyer)) throw illegal('too_weak', `These draughts are too weak for you. They are for heroes who have cleared no floor above ${listing.thing.floor}.`);
  if (listing.kind === 'gear' && (await bagCount(buyer._id, session)) >= INVENTORY_LIMIT) throw illegal('bag_full', 'Your bag is full.');
  if (buyer.gold < price) throw illegal('no_gold', 'Not enough Gold.');
}

const boughtView = (listing, sale, characterId) => ({ ...listingView(listing, characterId), ...goodsView(sale) });

/** The purchase as it was, when this hero has made it already: the first answer may have been lost on its way. */
async function boughtBefore(listing, characterId, session = null) {
  const sale = listing?.status === 'sold' && await Sale.findOne({ listingId: listing._id, buyerId: characterId }).session(session).lean();
  return sale ? { listing: boughtView(listing, sale, characterId) } : null;
}

/** Answers with the listing, and with `sold` for the seller. Asking again for the same one answers the same and does nothing. */
export async function buy(characterId, { listingId, price }) {
  // Looked at before anybody is locked, so that a purchase that cannot happen does not hold up the seller.
  const seen = await Listing.findById(listingId).lean();
  if (seen && same(seen.sellerId, characterId)) throw illegal('own', 'This is your own. Take it off the market instead.');
  const before = await boughtBefore(seen, characterId);
  if (before) return before;
  await checkPurchase(seen, await Character.findById(characterId).lean(), price);
  return withTransaction(async (session) => {
    const [buyer, seller] = await lockBoth([characterId, seen.sellerId], session);
    const listing = await Listing.findById(listingId).session(session);
    const again = await boughtBefore(listing?.toObject(), characterId, session);
    if (again) return again;
    await checkPurchase(listing, buyer, price, session);
    pay(buyer, { gold: price });
    seller.gold += price - feeOf(price, listing.currency);
    await seller.save({ session });
    const sale = await handOver({ listing, seller, buyer, session });
    return {
      listing: boughtView(listing.toObject(), sale, characterId),
      sold: { accountId: String(seller.accountId), hero: seller.name, what: goodsName(sale), currency: sale.currency, price, got: sale.got, buyer: buyer.name },
    };
  });
}

/** Marks the sales a hero has been shown, up to the newest of them. One that has come in since is still news. */
export async function markSeen(characterId, { newest }) {
  const sale = await Sale.findOne({ _id: newest, sellerId: characterId }).select('at').lean();
  if (!sale) throw new GameError(404, 'gone', 'That sale is not yours.');
  await Sale.updateMany({ sellerId: characterId, seen: false, at: { $lte: sale.at } }, { seen: true });
}
