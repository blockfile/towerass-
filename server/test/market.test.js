import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { INVENTORY_LIMIT, ITEM_TEMPLATES, MARKET, Rng, feeOf, rollItem, sellValue } from '@ascension/shared';
import { Character, Fight, Item, Listing, Sale } from '../src/models/index.js';
import { settleFight, startFight, voidFight } from '../src/services/fights.js';
import { handOver, returnExpired, watchExpiry } from '../src/services/market.js';
import { withTransaction } from '../src/lib/tx.js';
import { fakeRoll } from './support/fakeFight.js';
import { boost, database, hero, pause, serve, unique, until } from './support/harness.js';

let stopDb;
let s;
beforeAll(async () => {
  stopDb = await database();
  s = await serve();
});
afterAll(async () => {
  await s?.stop();
  await stopDb?.();
});
beforeEach(() => Listing.deleteMany({}));

/** A hero who may trade. */
const trader = (set) => s.player({ progress: { 1: 1 }, gold: 1000, level: 20, ...set });
const give = async (p, over = {}, more = {}) => String((await Item.create([{ ...rollItem(new Rng(3), { templateId: 'en.ring', rarity: 'rare', level: 5, ...over }), characterId: p.id, source: { kind: 'drop' }, ...more }]))[0]._id);
const post = async (p, path, input, status = 200) => {
  const r = await p.call('POST', path, input);
  expect([path, r.status, r.body.error?.message]).toEqual([path, status, status === 200 ? undefined : expect.any(String)]);
  return r.body;
};
const code = async (p, path, input, status) => (await post(p, path, input, status)).error.code;
const list = async (p, input) => (await post(p, '/market/list', input)).outcome.listing;
const offer = async (p, price = 100, over = {}) => list(p, { itemId: await give(p, over), price });
const browse = async (p, params = {}) => {
  const r = await p.call('GET', `/market?${new URLSearchParams(params)}`);
  expect([params, r.status]).toEqual([params, 200]);
  return r.body;
};
const mine = async (p) => (await p.call('GET', '/market/mine')).body;
const expire = (listing) => Listing.updateOne({ _id: listing.id }, { until: new Date(Date.now() - 1) });
const everything = () => Promise.all([
  Character.find().select('-updatedAt').sort({ _id: 1 }).lean(), Item.find().select('-updatedAt').sort({ _id: 1 }).lean(), Listing.find().sort({ _id: 1 }).lean(), Sale.find().sort({ _id: 1 }).lean(),
]);

it('opens just the chosen town stall, respecting other filters and expiry', async () => {
  const [a, b] = await Promise.all([trader(), trader()]);
  const shown = await offer(a);
  await offer(b);
  await expire(await offer(a));
  const seller = (await hero(a.id)).name;
  const result = await browse(b, { seller });
  expect(result.total).toBe(1);
  expect(result.listings.map(l => l.id)).toEqual([shown.id]);
  expect((await browse(b, { seller, slot: 'helmet' })).total).toBe(0);
  expect((await browse(b, { seller: '.*' })).total).toBe(0);
  expect((await browse(b)).total).toBe(2);
});

describe('monster card listings', () => {
  it('transfers only the listed loose copies, records a discovery once and charges once per purchase', async () => {
    const [a, b] = await Promise.all([trader({ cards: { gatekeeper: 4 }, cardAlbum: ['gatekeeper'] }), trader({ progress: { 1: 1, 2: 1 } })]);
    const l = await list(a, { thing: 'gatekeeper', count: 3, price: 50 });
    expect(l.kind).toBe('card');
    expect(l.thing).toEqual({ id: 'gatekeeper', count: 3 });
    expect(await hero(a.id)).toMatchObject({ cards: { gatekeeper: 1 }, cardAlbum: ['gatekeeper'] });
    const buy = (listing) => post(b, '/market/buy', { listingId: listing.id, price: listing.price });
    for (let i = 0; i < 2; i++) {
      const { me } = await buy(l);
      expect(me.character).toMatchObject({ gold: 950, cards: { gatekeeper: 3 }, cardAlbum: ['gatekeeper'] });
    }
    expect((await mine(a)).sales).toMatchObject([{ kind: 'card', thing: l.thing, price: 50, got: 48, buyer: b.name }]);
    expect((await b.call('GET', '/market/worth?thing=gatekeeper')).body.recent).toMatchObject([{ count: 3, price: 50 }]);
    await buy(await list(a, { thing: 'gatekeeper', count: 1, price: 10 }));
    expect(await hero(b.id)).toMatchObject({ gold: 940, cards: { gatekeeper: 4 }, cardAlbum: ['gatekeeper'] });
    expect((await a.me()).character).toMatchObject({ gold: 1057, cardAlbum: ['gatekeeper'] });
    expect((await a.me()).character.cards).toEqual({});
  });

  it('filters by name, rank and socket, orders by unit cost and restores cancelled or expired stacks exactly once', async () => {
    const cards = { gatekeeper: 4, cellarRat: 1, coldCandle: 1 };
    const a = await trader({ cards, cardAlbum: Object.keys(cards) });
    const many = await list(a, { thing: 'gatekeeper', count: 3, price: 30 });
    const one = await list(a, { thing: 'gatekeeper', count: 1, price: 20 });
    await list(a, { thing: 'cellarRat', count: 1, price: 25 });
    await list(a, { thing: 'coldCandle', count: 1, price: 10 });
    await offer(a, 1, { templateId: 'en.sword' });
    const find = async (filters) => (await browse(a, { kind: 'card', ...filters })).listings;
    expect(await find({ slot: 'weapon', rank: 'Boss', sort: 'cheap' })).toEqual([many, one]);
    expect(await find({ slot: 'weapon', rank: 'Monster' })).toMatchObject([{ thing: { id: 'cellarRat' } }]);
    expect(await find({ q: 'CANDLE card' })).toMatchObject([{ thing: { id: 'coldCandle' } }]);
    expect((await browse(a, { slot: 'weapon' })).listings).toMatchObject([{ kind: 'gear' }]);
    expect(await find({ fits: 1 })).toEqual([]);
    await post(a, '/market/cancel', { listingId: many.id });
    expect(await code(a, '/market/cancel', { listingId: many.id }, 404)).toBe('gone');
    expect((await hero(a.id)).cards).toEqual({ gatekeeper: 3 });
    await expire(one);
    await returnExpired();
    await returnExpired();
    expect(await hero(a.id)).toMatchObject({ cards: { gatekeeper: 4 }, cardAlbum: Object.keys(cards) });
    expect((await mine(a)).returned).toMatchObject([{ kind: 'card', thing: one.thing }]);
  });

  it('rolls back the payment if a listed piece unexpectedly has cards at handover', async () => {
    const [a, b] = await Promise.all([trader(), trader()]);
    const l = await offer(a);
    await Item.updateOne({ _id: l.item.id }, { cards: ['drainSnail'] });
    expect(await code(b, '/market/buy', { listingId: l.id, price: l.price }, 409)).toBe('changed');
    expect((await hero(a.id)).gold).toBe(1000);
    expect((await hero(b.id)).gold).toBe(1000);
    expect((await mine(a)).sales).toEqual([]);
    await post(a, '/market/cancel', { listingId: l.id });
    expect((await a.me()).character.items.find((i) => i.id === l.item.id)).toMatchObject({ cards: ['drainSnail'], tradeStatus: 'tradable' });
  });

  it('cannot sell a socketed card separately or with its gear', async () => {
    const a = await trader({ cards: { drainSnail: 1 }, cardAlbum: ['drainSnail'] });
    const itemId = await give(a, {}, { cards: ['drainSnail'] });
    expect(await code(a, '/market/list', { itemId, price: 10 }, 422)).toBe('socketed');
    expect(await code(a, '/market/list', { thing: 'drainSnail', count: 2, price: 10 }, 422)).toBe('no_card');
    expect(await code(a, '/market/list', { thing: 'unknownCard', count: 1, price: 10 }, 400)).toBe('invalid');
    expect((await mine(a)).listings).toEqual([]);
    expect((await hero(a.id)).cards).toEqual({ drainSnail: 1 });
    expect(await Item.findById(itemId).lean()).toMatchObject({ cards: ['drainSnail'], tradeStatus: 'tradable' });
  });
});

describe('selling and buying', () => {
  it('protects open listings and keeps sold gear with the buyer when a seller is deleted', async () => {
    const seller = await trader();
    const buyer = await trader();
    const itemId = await give(seller);
    const listing = await list(seller, { itemId, price: 100 });
    const path = `/characters/${seller.id}/delete`;
    expect(await code(seller, path, { name: seller.name }, 409)).toBe('listed');
    await post(buyer, '/market/buy', { listingId: listing.id, price: 100 });
    await post(seller, path, { name: seller.name });
    expect(String((await Item.findById(itemId)).characterId)).toBe(buyer.id);
    expect(await Sale.countDocuments({ sellerId: seller.id })).toBe(1);
  });

  it('lets a Warrior sell a looted staff to a Mage while enforcing equipment restrictions', async () => {
    const [warrior, mage] = await Promise.all([trader(), trader({ classId: 'mage' })]);
    const itemId = await give(warrior, { templateId: 'en.staff', classId: 'warrior' });
    expect(await code(warrior, '/inventory/equip', { itemId }, 422)).toBe('wrong_class');
    const listing = await list(warrior, { itemId, price: 100 });
    expect(listing.item.stats.matk).toBeGreaterThan(0);
    expect(listing.item.stats.atk).toBeUndefined();
    await post(mage, '/market/buy', { listingId: listing.id, price: 100 });
    const { me } = await post(mage, '/inventory/equip', { itemId });
    expect(me.character.items.find(i => i.id === itemId)).toMatchObject({ equipped: true, stats: listing.item.stats });
    expect((await hero(warrior.id)).gold).toBe(1097);
  });

  it('moves gear to the buyer and Gold less the fee to the seller, and writes it down', async () => {
    const [a, b] = await Promise.all([trader(), trader()]);
    const itemId = await give(a, { rarity: 'epic' }, { enhance: 4, flaw: 'cracked' });
    const listing = await list(a, { itemId, price: 333 });
    expect(listing).toMatchObject({ kind: 'gear', item: { id: itemId, enhance: 4, flaw: 'cracked', tradeStatus: 'listed' }, currency: 'gold', price: 333, seller: { name: a.name, classId: 'warrior' }, mine: true });
    expect(new Date(listing.until) - new Date(listing.at)).toBe(MARKET.days * 86400_000);
    expect((await a.me()).character.items.find((i) => i.id === itemId)).toMatchObject({ tradeStatus: 'listed' });
    expect((await browse(b)).listings).toEqual([{ ...listing, mine: false }]);

    const before = await Item.findById(itemId).lean();
    const { me, outcome } = await post(b, '/market/buy', { listingId: listing.id, price: 333 });
    expect(outcome).toMatchObject({ listing: { id: listing.id, item: { id: itemId, tradeStatus: 'tradable' } } });
    expect(outcome.sold).toBeUndefined();
    expect(me.character).toMatchObject({ gold: 667, items: expect.arrayContaining([expect.objectContaining({ id: itemId, tradeStatus: 'tradable', equipped: false, enhance: 4, flaw: 'cracked' })]) });
    expect((await hero(a.id)).gold).toBe(1000 + 333 - 9);
    expect((await a.me()).character.items.map((i) => i.id)).not.toContain(itemId);
    const sale = await Sale.findOne({ listingId: listing.id }).lean();
    expect(sale).toMatchObject({ kind: 'gear', price: 333, fee: 9, got: 324, currency: 'gold', sellerName: a.name, buyerName: b.name, counts: true, seen: false });
    for (const key of ['templateId', 'rarity', 'level', 'stats', 'subs', 'enhance', 'flaw', 'source', 'createdAt', '_id']) expect([key, sale.item[key]]).toEqual([key, before[key]]);
    expect(await Listing.findById(listing.id).lean()).toMatchObject({ status: 'sold', closedAt: expect.any(Date) });
    await post(b, '/inventory/equip', { itemId });
  });

  it('sells a stack whole, out of the purse', async () => {
    const [a, b] = await Promise.all([trader({ 'materials.ember': 50 }), trader()]);
    const embers = await list(a, { thing: 'ember', count: 40, price: 81 });
    const draughts = await list(a, { thing: 'health', count: 2, price: 1 });
    expect(await hero(a.id)).toMatchObject({ materials: { ember: 10 }, potions: { health: 0 } });
    await post(b, '/market/buy', { listingId: embers.id, price: 81 });
    await post(b, '/market/buy', { listingId: draughts.id, price: 1 });
    expect(await hero(b.id)).toMatchObject({ gold: 918, materials: { ember: 40 }, potions: { health: 4 } });
    // A price of 1 is all fee.
    expect(await hero(a.id)).toMatchObject({ gold: 1000 + 78, materials: { ember: 10 } });
    expect((await mine(a)).sales).toMatchObject([{ thing: { id: 'health', count: 2 }, price: 1, fee: 1, got: 0, buyer: b.name }, { thing: { id: 'ember', count: 40 }, price: 81, fee: 3, got: 78, seen: false }]);
  });

  it('gives back what is taken off, and a new price does not make it last longer', async () => {
    const a = await trader({ 'materials.ember': 2 });
    const gear = await offer(a);
    const stack = await list(a, { thing: 'ember', count: 2, price: 5 });
    const { outcome } = await post(a, '/market/reprice', { listingId: stack.id, price: 7 });
    expect(outcome.listing).toEqual({ ...stack, price: 7 });
    for (const l of [gear, stack]) await post(a, '/market/cancel', { listingId: l.id });
    expect(await hero(a.id)).toMatchObject({ gold: 1000, materials: { ember: 2 } });
    expect(await Item.findById(gear.item.id)).toMatchObject({ tradeStatus: 'tradable', equipped: false });
    expect((await mine(a)).listings).toEqual([]);
    for (const l of [gear, stack]) expect(await code(a, '/market/cancel', { listingId: l.id }, 404)).toBe('gone');
    await list(a, { itemId: gear.item.id, price: 3 });
  });

  it('refuses with a clear reason and changes nothing', async () => {
    const [a, b, poor, full] = await Promise.all([trader(), trader(), trader({ gold: 99 }), trader()]);
    const listing = await offer(a);
    const [worn] = (await a.me()).character.items.filter((i) => i.equipped);
    const ring = await give(a, {}, { equipped: true });
    const bound = await give(a, {}, { tradeStatus: 'bound' });
    const theirs = await give(b);
    const sold = await offer(a, 10);
    await post(b, '/market/buy', { listingId: sold.id, price: 10 });
    const over = await offer(a, 10);
    await expire(over);
    await Item.insertMany(Array.from({ length: INVENTORY_LIMIT }, () => ({ ...rollItem(new Rng(1), { templateId: 'en.boots', rarity: 'common', level: 1 }), characterId: full.id })));
    const before = await everything();
    const buy = (p, l, price = l.price) => [p, '/market/buy', { listingId: l.id, price }];
    const cases = [
      [...buy(poor, listing), 422, 'no_gold'], [...buy(full, listing), 422, 'bag_full'], [...buy(a, listing), 422, 'own'], [...buy(b, listing, 99), 409, 'changed'], [...buy(b, listing, 101), 409, 'changed'],
      [...buy(poor, sold), 404, 'gone'], [...buy(b, over), 404, 'gone'], [...buy(b, { id: 'a'.repeat(24), price: 1 }), 404, 'gone'],
      [b, '/market/cancel', { listingId: listing.id }, 404, 'gone'], [b, '/market/reprice', { listingId: listing.id, price: 1 }, 404, 'gone'],
      [a, '/market/reprice', { listingId: sold.id, price: 1 }, 404, 'gone'], [a, '/market/cancel', { listingId: sold.id }, 404, 'gone'], [a, '/market/reprice', { listingId: over.id, price: 1 }, 404, 'gone'],
      [a, '/market/list', { itemId: ring, price: 5 }, 422, 'equipped'], [a, '/market/list', { itemId: worn.id, price: 5 }, 422, 'bound'], [a, '/market/list', { itemId: bound, price: 5 }, 422, 'bound'],
      [a, '/market/list', { itemId: listing.item.id, price: 5 }, 422, 'listed'], [a, '/market/list', { itemId: theirs, price: 5 }, 404, 'no_item'], [a, '/market/list', { itemId: 'b'.repeat(24), price: 5 }, 404, 'no_item'],
      [a, '/market/list', { thing: 'ember', count: 3, price: 5 }, 422, 'no_materials'], [a, '/market/list', { thing: 'mana', count: 2, price: 5 }, 422, 'no_potions'],
      ...[0, -5, 1.5, '5', null, MARKET.maxPrice + 1].map((price) => [a, '/market/list', { thing: 'ember', count: 1, price }, 400, 'invalid']),
      ...[0, -1, 0.5, '1', undefined].map((count) => [a, '/market/list', { thing: 'ember', count, price: 5 }, 400, 'invalid']),
      ...['gold', '__proto__', 'toString', { $gt: '' }].map((thing) => [a, '/market/list', { thing, count: 1, price: 5 }, 400, 'invalid']),
      [a, '/market/list', { itemId: theirs, thing: 'ember', count: 1, price: 5 }, 400, 'invalid'], [b, '/market/buy', { listingId: { $ne: null }, price: 1 }, 400, 'invalid'], [b, '/market/buy', { listingId: listing.id }, 400, 'invalid'],
    ];
    for (const [p, path, input, status, expected] of cases) expect([path, input, await code(p, path, input, status)]).toEqual([path, input, expected]);
    expect(await everything()).toEqual(before);
  });

  it('holds 20 listings for a hero, also when asked all at once', async () => {
    const a = await trader({ 'materials.ember': 100 });
    const replies = await Promise.all(Array.from({ length: 24 }, () => a.call('POST', '/market/list', { thing: 'ember', count: 1, price: 5 })));
    expect(replies.map((r) => r.body.error?.code ?? 'ok').sort()).toEqual([...Array(20).fill('ok'), ...Array(4).fill('too_many')]);
    expect((await hero(a.id)).materials.ember).toBe(80);
  });

  it('starts with the first floor, and keeps starting gear with its hero', async () => {
    const a = await trader();
    const fresh = await s.player();
    const { items } = (await fresh.me()).character;
    expect(items.map((i) => i.tradeStatus)).toEqual(['bound', 'bound']);
    const listing = await offer(a, 60);
    expect((await browse(fresh)).total).toBe(1);
    expect(await code(fresh, '/market/buy', { listingId: listing.id, price: 60 }, 422)).toBe('new_hero');
    expect(await code(fresh, '/market/list', { thing: 'health', count: 2, price: 60 }, 422)).toBe('new_hero');
    // A hero from before starting gear was bound.
    await boost(fresh.id, { progress: { 1: 1 } });
    await Item.collection.updateMany({ characterId: new mongoose.Types.ObjectId(fresh.id) }, { $set: { equipped: false, tradeStatus: 'tradable' } });
    for (const i of items) expect(await code(fresh, '/market/list', { itemId: i.id, price: 9 }, 422)).toBe('bound');
    expect((await fresh.me()).character.items.map((i) => i.tradeStatus)).toEqual(['bound', 'bound']);
  });

  it('takes items from before the market, which lack its fields', async () => {
    const [a, b] = await Promise.all([trader(), trader()]);
    const itemId = await give(a);
    await Item.collection.updateOne({ _id: new mongoose.Types.ObjectId(itemId) }, { $set: { failStreak: 2 }, $unset: { tradeStatus: 1, source: 1 } });
    const listing = await list(a, { itemId, price: 5 });
    await post(b, '/market/buy', { listingId: listing.id, price: 5 });
    expect((await b.me()).character.items[0]).toMatchObject({ id: itemId, tradeStatus: 'tradable' });
  });

  it('shows no account, no email and no hero’s id to others', async () => {
    const [a, b] = await Promise.all([trader(), trader()]);
    const listing = await offer(a);
    const sold = await offer(a);
    const reply = await post(b, '/market/buy', { listingId: sold.id, price: 100 });
    const { accountId } = await hero(a.id);
    const { accountId: buyerAccount } = await hero(b.id);
    const seenByB = JSON.stringify([await browse(b), reply.outcome, (await b.call('GET', `/market/worth?item=${listing.item.id}`)).body]);
    for (const secret of [a.id, String(accountId), '@test.dev']) expect(seenByB).not.toContain(secret);
    const seenByA = JSON.stringify(await mine(a));
    for (const secret of [b.id, String(buyerAccount), '@test.dev']) expect(seenByA).not.toContain(secret);
  });
});

describe('at the same moment', () => {
  it('sells to exactly one of several buyers', async () => {
    const a = await trader();
    const buyers = await Promise.all(Array.from({ length: 6 }, () => trader()));
    const listing = await offer(a);
    const replies = await Promise.all(buyers.flatMap((b) => [b, b]).map((b) => b.call('POST', '/market/buy', { listingId: listing.id, price: 100 })));
    // Whoever got it is told so on the second try as well, and pays once.
    expect(replies.map((r) => r.body.error?.code ?? 'ok').sort()).toEqual([...Array(10).fill('gone'), 'ok', 'ok']);
    const golds = await Promise.all(buyers.map(async (b) => (await hero(b.id)).gold));
    expect(golds.sort((x, y) => x - y)).toEqual([900, ...Array(5).fill(1000)]);
    expect((await hero(a.id)).gold).toBe(1097);
    expect(await Sale.countDocuments({ listingId: listing.id })).toBe(1);
  });

  it.each(['cancel', 'reprice', 'expire'])('has one outcome when it is bought during: %s', async (what) => {
    const [a, b] = await Promise.all([trader(), trader()]);
    for (let i = 0; i < 12; i++) {
      const [goldA, goldB] = await Promise.all([a, b].map(async (p) => (await hero(p.id)).gold));
      const listing = await offer(a, 20);
      const other = {
        cancel: () => a.call('POST', '/market/cancel', { listingId: listing.id }),
        reprice: () => a.call('POST', '/market/reprice', { listingId: listing.id, price: 30 }),
        expire: () => returnExpired({ now: new Date(Date.now() + 8 * 86400_000) }),
      }[what];
      const buying = () => b.call('POST', '/market/buy', { listingId: listing.id, price: 20 });
      // Later each time, so that both get to be first and some meet in the middle.
      const [bought] = await Promise.all([buying(), pause(i * 2).then(other)]);
      const { status } = await Listing.findById(listing.id).lean();
      const owner = String((await Item.findById(listing.item.id)).characterId);
      const golds = await Promise.all([a, b].map(async (p) => (await hero(p.id)).gold));
      if (bought.status === 200) expect([status, owner, golds]).toEqual(['sold', b.id, [goldA + 19, goldB - 20]]);
      else {
        expect([status, owner, golds]).toEqual([{ cancel: 'cancelled', reprice: 'open', expire: 'expired' }[what], a.id, [goldA, goldB]]);
        expect(bought.body.error.code).toBe(what === 'reprice' ? 'changed' : 'gone');
        if (what === 'reprice') await post(a, '/market/cancel', { listingId: listing.id });
      }
    }
  });

  it('lets two heroes buy from each other', async () => {
    const [a, b] = await Promise.all([trader(), trader()]);
    const theirs = await Promise.all(Array.from({ length: 8 }, (_, i) => offer(i % 2 ? a : b, 40)));
    const replies = await Promise.all(theirs.map((l, i) => (i % 2 ? b : a).call('POST', '/market/buy', { listingId: l.id, price: 40 })));
    expect(replies.map((r) => r.status)).toEqual(Array(8).fill(200));
    for (const p of [a, b]) expect((await hero(p.id)).gold).toBe(1000 - 160 + 4 * 39);
  });

  it('does nothing twice when the database asks to run a purchase again', async () => {
    const [a, b] = await Promise.all([trader({ 'materials.ember': 2 }), trader()]);
    const listing = await list(a, { thing: 'ember', count: 2, price: 100 });
    const create = vi.spyOn(Sale, 'create').mockImplementationOnce(() => {
      const again = new mongoose.mongo.MongoServerError({ message: 'write conflict', code: 112 });
      again.addErrorLabel('TransientTransactionError');
      throw again;
    });
    await post(b, '/market/buy', { listingId: listing.id, price: 100 });
    expect(create).toHaveBeenCalledTimes(2);
    create.mockRestore();
    expect(await hero(b.id)).toMatchObject({ gold: 900, materials: { ember: 2 } });
    expect(await hero(a.id)).toMatchObject({ gold: 1097, materials: { ember: 0 } });
    expect(await Sale.countDocuments({ listingId: listing.id })).toBe(1);
  });

  it('never makes or loses Gold or goods, whatever everybody does', async () => {
    const heroes = await Promise.all(Array.from({ length: 6 }, () => trader({ gold: 600, materials: { ember: 60, resin: 40, core: 9 }, potions: { health: 9, mana: 9 } })));
    const ids = heroes.map((p) => p.id);
    const items = (await Promise.all(heroes.flatMap((p) => Array.from({ length: 6 }, () => give(p))))).sort();
    const sales = await Sale.countDocuments();
    const total = async () => {
      const all = await Character.find({ _id: { $in: ids } }).lean();
      const open = await Listing.find({ status: 'open' }).lean();
      const sum = (kind, id) => all.reduce((n, c) => n + c[kind][id], 0) + open.reduce((n, l) => n + (l.thing?.id === id ? l.thing.count : 0), 0);
      return {
        fees: (await Sale.find({ sellerId: { $in: ids } }).lean()).reduce((n, x) => n + x.fee, 0),
        gold: all.reduce((n, c) => n + c.gold, 0),
        things: { ember: sum('materials', 'ember'), resin: sum('materials', 'resin'), core: sum('materials', 'core'), health: sum('potions', 'health'), mana: sum('potions', 'mana') },
      };
    };
    const start = await total();
    const rng = new Rng(11);
    const tally = {};
    const bought = new Set();
    async function act() {
      const p = rng.pick(heroes);
      const known = await Listing.find(rng.chance(0.9) ? { status: 'open' } : {}).lean();
      const l = known.length && rng.pick(known);
      const own = known.filter((x) => String(x.sellerId) === p.id);
      const price = rng.int(1, 120);
      const what = rng.weighted([{ id: 'gear', weight: 3 }, { id: 'stack', weight: 3 }, { id: 'buy', weight: 6 }, { id: 'cancel', weight: 1 }, { id: 'reprice', weight: 1 }, { id: 'expire', weight: 0.4 }]).id;
      const call = (path, input) => p.call('POST', `/market/${path}`, input);
      let r;
      if (what === 'gear') r = await call('list', { itemId: rng.pick(items), price });
      if (what === 'stack') r = await call('list', { thing: rng.pick(['ember', 'resin', 'core', 'health', 'mana']), count: rng.int(1, 12), price });
      if (what === 'buy' && l) r = await call('buy', { listingId: String(l._id), price: l.price });
      // Asking again for one's own purchase answers the same and is no second one.
      if (what === 'buy' && r?.status === 200) bought.add(String(l._id));
      if (what === 'cancel' && own.length) r = await call('cancel', { listingId: String(rng.pick(own)._id) });
      if (what === 'reprice' && own.length) r = await call('reprice', { listingId: String(rng.pick(own)._id), price });
      if (what === 'expire') {
        await Listing.updateMany({ _id: l?._id, status: 'open' }, { until: new Date(0) });
        await returnExpired();
      }
      expect([what, r?.status]).not.toEqual([what, 500]);
      if (r?.status === 200) tally[what] = (tally[what] ?? 0) + 1;
    }
    await Promise.all(Array.from({ length: 12 }, async () => {
      for (let i = 0; i < 40; i++) await act();
    }));
    for (const what of ['gear', 'stack', 'buy', 'cancel', 'reprice']) expect([what, tally[what] ?? 0]).toEqual([what, expect.any(Number)]);
    expect(tally.buy).toBeGreaterThan(40);
    const end = await total();
    expect(end.gold + end.fees).toBe(start.gold);
    expect(end.things).toEqual(start.things);
    expect(await Sale.countDocuments() - sales).toBe(bought.size);
    // Every piece is still there once, with one of them, and marked exactly when it is for sale.
    const now = await Item.find({ _id: { $in: items } }).lean();
    expect(now.map((i) => String(i._id)).sort()).toEqual(items);
    expect(now.every((i) => ids.includes(String(i.characterId)))).toBe(true);
    const offered = await Listing.find({ status: 'open', kind: 'gear' }).lean();
    const pairs = (rows) => rows.map((r) => `${r.characterId ?? r.sellerId} ${r.itemId ?? r._id}`).sort();
    expect(pairs(now.filter((i) => i.tradeStatus === 'listed'))).toEqual(pairs(offered));
  }, 60_000);
});

describe('fair to everybody', () => {
  it('tells a buyer whose answer was lost that it is theirs, and takes nothing twice', async () => {
    const [a, b, c] = await Promise.all([trader({ 'materials.ember': 2 }), trader(), trader()]);
    const gear = await offer(a);
    const stack = await list(a, { thing: 'ember', count: 2, price: 50 });
    for (const l of [gear, stack]) {
      const first = await post(b, '/market/buy', { listingId: l.id, price: l.price });
      const again = await post(b, '/market/buy', { listingId: l.id, price: l.price });
      expect(again.outcome).toEqual(first.outcome);
      expect(await code(c, '/market/buy', { listingId: l.id, price: l.price }, 404)).toBe('gone');
    }
    expect(await hero(b.id)).toMatchObject({ gold: 850, materials: { ember: 2 } });
    expect((await mine(a)).sales).toHaveLength(2);
  });

  it('says whether something was sold, taken back or ran out of time', async () => {
    const [a, b, c] = await Promise.all([trader(), trader(), trader()]);
    const [sold, back, over, late] = [await offer(a), await offer(a), await offer(a), await offer(a)];
    await post(b, '/market/buy', { listingId: sold.id, price: 100 });
    await post(a, '/market/cancel', { listingId: back.id });
    await expire(over);
    await returnExpired();
    await expire(late);
    const why = async (l) => (await post(c, '/market/buy', { listingId: l.id, price: 100 }, 404)).error.why;
    expect([await why(sold), await why(back), await why(over), await why(late), await why({ id: 'a'.repeat(24) })]).toEqual(['sold', 'cancelled', 'expired', 'expired', undefined]);
  });

  it('does not let strangers hold up a seller with purchases that cannot happen', async () => {
    const [a, b, fresh, poor] = await Promise.all([trader(), trader(), s.player({ gold: 1000 }), trader({ gold: 5 })]);
    const listing = await offer(a);
    const lock = vi.spyOn(Character, 'findOneAndUpdate');
    expect(await code(b, '/market/buy', { listingId: listing.id, price: 1 }, 409)).toBe('changed');
    expect(await code(fresh, '/market/buy', { listingId: listing.id, price: 100 }, 422)).toBe('new_hero');
    expect(await code(poor, '/market/buy', { listingId: listing.id, price: 100 }, 422)).toBe('no_gold');
    expect(lock).not.toHaveBeenCalled();
    lock.mockRestore();
  });

  it('does not put a listing in front again for taking it down and up', async () => {
    const [a, b] = await Promise.all([trader({ 'materials.ember': 50 }), trader()]);
    const gear = await offer(a);
    const stack = await list(a, { thing: 'ember', count: 5, price: 9 });
    const honest = await offer(b);
    const again = [];
    for (const [l, input] of [[gear, { itemId: gear.item.id, price: 8 }], [stack, { thing: 'ember', count: 6, price: 8 }]]) {
      await post(a, '/market/cancel', { listingId: l.id });
      again.push(await list(a, input));
    }
    expect((await browse(b)).listings.map((l) => l.id)).toEqual([honest.id, again[1].id, again[0].id]);
    // It does last a whole week again.
    for (const l of again) expect(Date.parse(l.until)).toBeGreaterThan(Date.parse(honest.at) + MARKET.days * 86400_000 - 1);
    // After a week it is news once more.
    await post(a, '/market/cancel', { listingId: again[0].id });
    await Listing.updateMany({ sellerId: a.id }, { at: new Date(Date.now() - (MARKET.days * 86400_000 + 1000)) });
    const late = await list(a, { itemId: gear.item.id, price: 8 });
    expect((await browse(b)).listings[0].id).toBe(late.id);
  });

  it('draughts only go to heroes who have climbed no higher than the one who sells them', async () => {
    const climbed = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 1]));
    const [low, high, peer] = await Promise.all([trader({ progress: climbed(3), 'materials.ember': 1 }), trader({ progress: climbed(40) }), trader({ progress: climbed(3) })]);
    const cheap = await list(low, { thing: 'health', count: 1, price: 30 });
    expect(cheap.thing).toEqual({ id: 'health', count: 1, floor: 3 });
    expect(await code(high, '/market/buy', { listingId: cheap.id, price: 30 }, 422)).toBe('too_weak');
    await post(peer, '/market/buy', { listingId: cheap.id, price: 30 });
    const fine = await list(high, { thing: 'health', count: 2, price: 30 });
    await post(low, '/market/buy', { listingId: fine.id, price: 30 });
    expect((await list(low, { thing: 'ember', count: 1, price: 3 })).thing).toEqual({ id: 'ember', count: 1 });
  });

  it('bought gear takes the level that its enhancement and rarity are worth, found gear does not', async () => {
    const [a, b] = await Promise.all([trader(), trader({ level: 10 })]);
    const strong = { rarity: 'legendary', level: 22 };
    const own = await give(b, strong, { enhance: 15 });
    await post(b, '/inventory/equip', { itemId: own });
    const plain = await offer(a, 5, { rarity: 'uncommon', level: 22 });
    const listed = await list(a, { itemId: await give(a, { ...strong, templateId: 'en.boots' }, { enhance: 15 }), price: 5 });
    expect(plain.item.needs).toBe(10);
    expect(listed.item.needs).toBeGreaterThan(30);
    expect((await browse(b, { fits: 1 })).listings.map((l) => l.id)).toEqual([plain.id]);
    const { outcome } = await post(b, '/market/buy', { listingId: listed.id, price: 5 });
    const itemId = outcome.listing.item.id;
    expect((await b.me()).character.items.find((i) => i.id === itemId).needs).toBe(listed.item.needs);
    expect(await code(b, '/inventory/equip', { itemId }, 422)).toBe('level');
    await boost(b.id, { level: listed.item.needs });
    await post(b, '/inventory/equip', { itemId });
  });

  it('what is worn stays on, and off the market, while the hero fights', async () => {
    const a = await trader();
    const [ring, other] = [await give(a), await give(a)];
    await post(a, '/inventory/equip', { itemId: ring });
    const fight = await startFight({ characterIds: [a.id], leaderId: a.id, floorId: 1, difficultyId: 'normal' });
    expect(await code(a, '/inventory/unequip', { itemId: ring }, 409)).toBe('in_fight');
    expect(await code(a, '/inventory/equip', { itemId: other }, 409)).toBe('in_fight');
    expect(await code(a, '/market/list', { itemId: ring, price: 5 }, 422)).toBe('equipped');
    await list(a, { itemId: other, price: 5 });
    await voidFight(fight.id, 'aborted');
    await post(a, '/inventory/unequip', { itemId: ring });
  });
});

describe('while something is listed', () => {
  it('stays in the bag but cannot be used', async () => {
    const a = await trader({ gold: 1e5, 'materials.ember': 99 });
    const spare = await give(a);
    const { item } = await offer(a);
    const before = await everything();
    expect(await code(a, '/inventory/equip', { itemId: item.id }, 422)).toBe('listed');
    expect(await code(a, '/inventory/enhance', { itemId: item.id, from: 0 }, 422)).toBe('listed');
    expect(await code(a, '/inventory/dispose', { itemIds: [spare, item.id], mode: 'sell' }, 422)).toBe('listed');
    expect(await everything()).toEqual(before);
  });

  it('is either put on or listed when both are asked for at once', async () => {
    const a = await trader();
    for (let i = 0; i < 6; i++) {
      const itemId = await give(a);
      const [worn, listed] = await Promise.all([a.call('POST', '/inventory/equip', { itemId }), a.call('POST', '/market/list', { itemId, price: 5 })]);
      expect([worn.status, listed.status].sort()).toEqual([200, 422]);
      const { equipped, tradeStatus } = await Item.findById(itemId);
      expect([equipped, tradeStatus]).toEqual(worn.status === 200 ? [true, 'tradable'] : [false, 'listed']);
    }
  });

  it('is not taken into a fight, and a fight in between loses and doubles nothing', async () => {
    const [a, b] = await Promise.all([trader({ potions: { health: 3, mana: 0 } }), trader()]);
    const listing = await list(a, { thing: 'health', count: 2, price: 50 });
    const gear = await offer(a);
    const start = await startFight({ characterIds: [a.id], leaderId: a.id, floorId: 1, difficultyId: 'normal' });
    expect(start.heroes[0].potions).toEqual({ health: 1, mana: 0, fullMana: 0 });
    // None left to sell while the last one is in the fight.
    expect(await code(a, '/market/list', { thing: 'health', count: 1, price: 5 }, 422)).toBe('no_potions');
    await post(b, '/market/buy', { listingId: listing.id, price: 50 });
    const one = rollItem(new Rng(2), { templateId: 'en.ring', rarity: 'common', level: 1 });
    await Item.insertMany(Array.from({ length: INVENTORY_LIMIT - 2 }, () => ({ ...one, characterId: a.id })));
    // Listed gear still takes its place in the bag.
    const outcome = { won: true, progress: 1, duration: 9, heroes: [{ characterId: a.id, alive: true, potionsUsed: { health: 0, mana: 0 }, performance: { score: 70, grade: 'B' } }] };
    const [result] = await Promise.all([
      settleFight(start.id, outcome, { roll: (x) => ({ ...fakeRoll(x), items: [one, one, one] }) }),
      b.call('POST', '/market/buy', { listingId: gear.id, price: 100 }).then((r) => expect(r.status).toBe(200)),
    ]);
    // The sale can settle on either side of the fight. All three drops must be kept exactly once.
    const drops = result[a.id].items;
    expect(drops).toHaveLength(3);
    expect(await Item.countDocuments({ characterId: a.id, equipped: false })).toBe(INVENTORY_LIMIT + 1);
    expect(await Item.countDocuments({ characterId: a.id, _id: { $in: drops.map((i) => i.id) }, 'source.fightId': start.id })).toBe(3);
    expect(await hero(a.id)).toMatchObject({ gold: 1000 + 48 + 97 + 100, potions: { health: 1 }, fightId: null });
    expect(await hero(b.id)).toMatchObject({ gold: 850, potions: { health: 4 } });
    expect((await Fight.findById(start.id)).status).toBe('won');
  });
});

describe('when the time is over', () => {
  it('neither shows nor sells it, and gives it back once', async () => {
    const [a, b] = await Promise.all([trader({ 'materials.ember': 2 }), trader()]);
    const gear = await offer(a);
    const stack = await list(a, { thing: 'ember', count: 2, price: 5 });
    const stays = await list(a, { thing: 'health', count: 1, price: 5 });
    await Promise.all([expire(gear), expire(stack)]);
    expect((await browse(b))).toMatchObject({ total: 1, listings: [{ id: stays.id }] });
    expect((await mine(a)).listings.map((l) => l.id)).toEqual([stays.id]);
    expect(await code(b, '/market/buy', { listingId: gear.id, price: 100 }, 404)).toBe('gone');
    await Promise.all([returnExpired(), returnExpired(), returnExpired()]);
    await returnExpired();
    expect(await hero(a.id)).toMatchObject({ gold: 1000, materials: { ember: 2 }, potions: { health: 1 } });
    expect(await Item.findById(gear.item.id)).toMatchObject({ tradeStatus: 'tradable', characterId: new mongoose.Types.ObjectId(a.id) });
    expect((await Listing.find().sort({ _id: 1 })).map((l) => l.status)).toEqual(['expired', 'expired', 'open']);
  });

  it('happens by itself when the server starts after a week, and one bad listing does not hold up the rest', async () => {
    const a = await trader({ 'materials.ember': 2 });
    const lost = await offer(a);
    const stack = await list(a, { thing: 'ember', count: 2, price: 5 });
    await Listing.updateMany({}, { until: new Date(Date.now() - 7 * 86400_000) });
    await Listing.updateOne({ _id: lost.id }, { sellerId: new mongoose.Types.ObjectId(), until: new Date(0) });
    const watch = watchExpiry({ every: 20 });
    await until(async () => (await Listing.findById(stack.id)).status === 'expired', 'the stack to come back');
    const later = await offer(a);
    await expire(later);
    await until(async () => (await Listing.findById(later.id)).status === 'expired', 'the next round');
    await watch.stop();
    expect((await hero(a.id)).materials.ember).toBe(2);
  });
});

describe('what nobody bought', () => {
  it('is told to the seller, at once or at the next visit', async () => {
    const [a, b] = await Promise.all([trader({ 'materials.ember': 2 }), trader()]);
    const gear = await offer(a);
    const stack = await list(a, { thing: 'ember', count: 2, price: 5 });
    const old = await list(a, { thing: 'health', count: 1, price: 5 });
    for (const l of [gear, stack]) await expire(l);
    const told = [];
    await returnExpired({ tell: (news) => told.push(news) });
    const { accountId } = await hero(a.id);
    expect(told.map((t) => [t.accountId, t.hero, t.what]).sort()).toEqual([[String(accountId), a.name, 'Ember shard × 2'], [String(accountId), a.name, ITEM_TEMPLATES['en.ring'].name]].sort());
    expect((await mine(a)).returned).toMatchObject([{ kind: 'material', thing: { id: 'ember', count: 2 }, at: expect.any(String) }, { kind: 'gear', item: { id: gear.item.id } }]);
    expect((await mine(b)).returned).toEqual([]);
    await expire(old);
    await returnExpired();
    await Listing.updateMany({ sellerId: a.id, status: 'expired' }, { closedAt: new Date(Date.now() - 8 * 86400_000) });
    expect((await mine(a)).returned).toEqual([]);
  });
});

describe('a listing held for one buyer', () => {
  it('waits, and is handed over whoever paid for it and however', async () => {
    const [a, b] = await Promise.all([trader(), trader({ gold: 0 })]);
    const listing = await offer(a);
    await Listing.updateOne({ _id: listing.id }, { status: 'held', hold: { buyerId: b.id, until: new Date(Date.now() + 60_000) } });
    expect((await browse(b)).total).toBe(0);
    expect((await mine(a)).listings).toHaveLength(1);
    expect(await code(b, '/market/buy', { listingId: listing.id, price: 100 }, 409)).toBe('held');
    expect(await code(a, '/market/cancel', { listingId: listing.id }, 409)).toBe('held');
    expect(await code(a, '/market/reprice', { listingId: listing.id, price: 1 }, 409)).toBe('held');
    await returnExpired({ now: new Date(Date.now() + 9 * 86400_000) });
    await withTransaction(async (session) => {
      const [l, seller, buyer] = await Promise.all([Listing.findById(listing.id), Character.findById(a.id), Character.findById(b.id)]);
      l.$session(session);
      await handOver({ listing: l, seller, buyer, session });
    });
    expect(String((await Item.findById(listing.item.id)).characterId)).toBe(b.id);
    expect(await hero(a.id)).toMatchObject({ gold: 1000 });
    expect(await Sale.findOne({ listingId: listing.id })).toMatchObject({ price: 100, fee: 3, got: 97 });
  });
});

describe('records of sales', () => {
  it('cannot be changed or removed, apart from having been seen', async () => {
    const [a, b] = await Promise.all([trader(), trader()]);
    const listing = await offer(a);
    await post(b, '/market/buy', { listingId: listing.id, price: 100 });
    const find = () => Sale.findOne({ listingId: listing.id });
    const before = (await find()).toObject();
    await Sale.updateMany({}, { price: 1, got: 1, item: null, buyerName: 'Nobody', ware: 'x', at: new Date(0) });
    const doc = await find();
    Object.assign(doc, { price: 5, fee: 0 });
    await doc.save();
    expect((await find()).toObject()).toEqual(before);
    for (const run of [() => Sale.deleteMany({}), () => Sale.deleteOne({ _id: before._id }), () => Sale.findByIdAndDelete(before._id), () => doc.deleteOne(), () => Sale.replaceOne({ _id: before._id }, {})]) await expect(run()).rejects.toThrow('never deleted');
    expect(await Sale.countDocuments({ listingId: listing.id })).toBe(1);
  });

  it('tell the seller, at once or at the next visit', async () => {
    const [a, b] = await Promise.all([trader({ 'materials.ember': 2 }), trader()]);
    const one = await list(a, { thing: 'ember', count: 2, price: 200 });
    const two = await offer(a, 100, { templateId: 'fo.ring' });
    await post(b, '/market/buy', { listingId: one.id, price: 200 });
    expect((await a.me()).character.unseenSales).toBe(1);
    // The seller plays another of their heroes now.
    await a.call('POST', '/characters', { name: `B${unique()}`, classId: 'mage' });
    const c = await a.connect();
    await post(b, '/market/buy', { listingId: two.id, price: 100 });
    expect(await c.next('sold')).toEqual({ t: 'sold', hero: a.name, what: ITEM_TEMPLATES['fo.ring'].name, currency: 'gold', price: 100, got: 97, buyer: b.name });
    expect((await a.me()).character.unseenSales).toBe(0);
    await a.call('POST', `/characters/${a.id}/select`);
    expect((await a.me()).character.unseenSales).toBe(2);
    expect((await mine(a)).sales.map((x) => x.seen)).toEqual([false, false]);
    // Only what was on the page when it was looked at: a later sale is still news.
    const [last, first] = (await mine(a)).sales;
    expect((await post(a, '/market/seen', { newest: first.id })).me.character.unseenSales).toBe(1);
    expect(await code(b, '/market/seen', { newest: last.id }, 404)).toBe('gone');
    expect((await mine(a)).sales.map((x) => x.seen)).toEqual([false, true]);
    expect((await post(a, '/market/seen', { newest: last.id })).me.character.unseenSales).toBe(0);
    expect((await mine(a)).sales.map((x) => x.seen)).toEqual([true, true]);
    expect((await mine(b)).sales).toEqual([]);
  });

  it('say what a thing is worth, from real sales between different people', async () => {
    const [a, b] = await Promise.all([trader({ 'materials.core': 9 }), trader()]);
    await Sale.collection.deleteMany({});
    const worth = async (query) => (await a.call('GET', `/market/worth?${query}`)).body;
    expect(await worth('thing=core')).toEqual({ recent: [], smith: null });
    const l = await list(a, { thing: 'core', count: 3, price: 90 });
    await post(b, '/market/buy', { listingId: l.id, price: 90 });
    expect((await worth('thing=core')).recent).toEqual([{ price: 90, count: 3, at: expect.any(String) }]);

    const like = { templateId: 'un.necklace', rarity: 'epic', level: 80 };
    const sold = await list(a, { itemId: await give(a, like, { enhance: 5, flaw: 'broken' }), price: 70 });
    await post(b, '/market/buy', { listingId: sold.id, price: 70 });
    const mineToo = await give(a, like);
    const expected = { recent: [{ price: 70, count: 1, at: expect.any(String), level: 80, enhance: 5, flaw: 'broken' }], smith: sellValue(await Item.findById(mineToo)) };
    expect(await worth(`item=${mineToo}`)).toEqual(expected);
    expect((await worth(`item=${await give(a, { ...like, rarity: 'rare' })}`)).recent).toEqual([]);
    // Two who sell back and forth say one thing, not ten.
    const back = async (from, to, price) => {
      const x = await list(from, { itemId: sold.item.id, price });
      await post(to, '/market/buy', { listingId: x.id, price });
    };
    for (let i = 0; i < 3; i++) for (const [from, to] of [[b, a], [a, b]]) await back(from, to, 1);
    for (let i = 0; i < 3; i++) for (const [from, to] of [[b, a], [a, b]]) {
      const x = await list(from, { thing: 'core', count: 1, price: 1 });
      await post(to, '/market/buy', { listingId: x.id, price: 1 });
    }
    expect((await worth('thing=core')).recent.map((r) => r.price)).toEqual([90]);
    expect(await worth(`item=${mineToo}`)).toEqual(expected);
    // Between two heroes of one account a price means nothing.
    const { id: other } = (await a.call('POST', '/characters', { name: `B${unique()}`, classId: 'mage' })).body.me.character;
    await boost(other, { progress: { 1: 1 }, gold: 9999 });
    await a.call('POST', `/characters/${a.id}/select`);
    const gift = await list(a, { itemId: mineToo, price: 9999 });
    await a.call('POST', `/characters/${other}/select`);
    await post(a, '/market/buy', { listingId: gift.id, price: 9999 });
    expect(await worth(`item=${mineToo}`)).toEqual(expected);
    // Nobody can look into another bag.
    expect((await a.call('GET', `/market/worth?item=${await give(b)}`)).status).toBe(404);
    for (const bad of ['', 'thing=nope', 'item=1', `item=${mineToo}&thing=ember`, 'thing=ember&thing=core']) expect([bad, (await a.call('GET', `/market/worth?${bad}`)).status]).toEqual([bad, 400]);
  });
});

describe('searching', () => {
  const names = (r) => r.listings.map((l) => l.item?.templateId ?? l.thing.id);

  it('filters and orders', async () => {
    const [a, b] = await Promise.all([trader({ materials: { ember: 90, resin: 90, core: 9 } }), trader({ classId: 'mage', level: 10 })]);
    const rows = [['en.sword', 'common', 1, 50], ['fo.staff', 'rare', 9, 40], ['fo.ring', 'legendary', 8, 900], ['wa.ring', 'uncommon', 30, 30], ['un.staff', 'common', 95, 60]];
    for (const [templateId, rarity, level, price] of rows) await offer(a, price, { templateId, rarity, level });
    await list(a, { thing: 'ember', count: 50, price: 100 });
    await list(a, { thing: 'ember', count: 1, price: 10 });
    await list(a, { thing: 'mana', count: 1, price: 70 });
    const get = async (params) => names(await browse(b, params));
    expect(await get({ kind: 'gear', slot: '', q: '' })).toEqual(['un.staff', 'wa.ring', 'fo.ring', 'fo.staff', 'en.sword']);
    expect(await get({ sort: 'cheap' })).toEqual(['ember', 'wa.ring', 'fo.staff', 'en.sword', 'un.staff', 'mana', 'ember', 'fo.ring']);
    expect((await browse(b, { kind: 'material', sort: 'cheap' })).listings.map((l) => l.thing.count)).toEqual([50, 1]);
    expect((await browse(b, { kind: 'material', sort: 'dear' })).listings.map((l) => l.thing.count)).toEqual([1, 50]);
    expect(await get({ sort: 'level', kind: 'gear' })).toEqual(['un.staff', 'wa.ring', 'fo.staff', 'fo.ring', 'en.sword']);
    expect(await get({ sort: 'rarity', kind: 'gear' })).toEqual(['fo.ring', 'fo.staff', 'wa.ring', 'un.staff', 'en.sword']);
    expect(await get({ slot: 'ring', sort: 'dear' })).toEqual(['fo.ring', 'wa.ring']);
    expect(await get({ weapon: 'staff', rarity: 'rare' })).toEqual(['fo.staff']);
    expect(await get({ min: 9, max: 30, sort: 'level' })).toEqual(['wa.ring', 'fo.staff']);
    expect(await get({ max: 9, sort: 'level' })).toEqual(['fo.staff', 'fo.ring', 'en.sword']);
    // Only what this mage of level 10 can put on now.
    expect(await get({ fits: 1, sort: 'level' })).toEqual(['fo.staff', 'fo.ring']);
    for (const [level, fits] of [[17, false], [18, true]]) {
      await boost(b.id, { level, gold: 100 });
      expect([level, (await get({ fits: 1 })).includes('wa.ring')]).toEqual([level, fits]);
    }
    const { id: listingId, item } = (await browse(b, { slot: 'ring', min: 30 })).listings[0];
    await post(b, '/market/buy', { listingId, price: 30 });
    await boost(b.id, { level: 17 });
    expect(await code(b, '/inventory/equip', { itemId: item.id }, 422)).toBe('level');
    await boost(b.id, { level: 18 });
    await post(b, '/inventory/equip', { itemId: item.id });
    expect(await get({ kind: 'potion', slot: 'ring' })).toEqual([]);
    expect(await get({ q: 'GROWTH r' })).toEqual(['fo.ring']);
    expect(await get({ q: 'shard', kind: 'gear' })).toEqual([]);
    expect((await browse(a)).listings.every((l) => l.mine)).toBe(true);
  });

  it('puts first what would make this hero strongest, and can leave out what is too dear', async () => {
    const [a, b] = await Promise.all([trader({ 'materials.ember': 9 }), trader({ level: 10, gold: 100 })]);
    await post(b, '/inventory/equip', { itemId: await give(b, { templateId: 'en.ring', rarity: 'epic', level: 9 }) });
    await list(a, { thing: 'ember', count: 1, price: 1 });
    const rows = [['fo.staff', 'legendary', 9, 10], ['en.ring', 'common', 1, 10], ['en.boots', 'common', 5, 10], ['en.boots', 'rare', 9, 101], ['en.boots', 'legendary', 60, 10], ['en.helmet', 'rare', 9, 100]];
    for (const [templateId, rarity, level, price] of rows) await offer(a, price, { templateId, rarity, level });
    const best = await browse(b, { sort: 'best' });
    // The staff is not for a warrior, the best boots are not for level 10, and stones cannot be worn.
    expect(best.listings.map((l) => [l.item.templateId, l.item.rarity]).slice(0, 2).sort()).toEqual([['en.boots', 'rare'], ['en.helmet', 'rare']]);
    expect(best).toMatchObject({ total: 4, next: null });
    expect(best.listings.at(-1).item.templateId).toBe('en.ring');
    expect((await browse(b, { sort: 'best', pay: 1 })).listings.map((l) => [l.item.templateId, l.item.rarity])).toEqual([['en.helmet', 'rare'], ['en.boots', 'common'], ['en.ring', 'common']]);
    expect((await browse(b, { pay: 1 })).total).toBe(6);
    expect(names(await browse(b, { kind: 'material', sort: 'best' }))).toEqual([]);
  });

  it('reads no more of the database than it needs', async () => {
    const [a, b] = await Promise.all([trader(), trader()]);
    const { accountId } = await hero(a.id);
    const now = Date.now();
    const id = () => new mongoose.Types.ObjectId();
    await Sale.insertMany(Array.from({ length: 3000 }, (_, i) => ({ listingId: id(), kind: 'material', ware: 'resin', thing: { id: 'resin', count: 1 }, currency: 'gold', price: 5, fee: 1, got: 4, sellerId: a.id, buyerId: b.id, sellerAccountId: accountId, buyerAccountId: id(), counts: true, at: new Date(now - i) })));
    const cost = async (run) => {
      const { db } = mongoose.connection;
      await db.command({ profile: 2 });
      await run();
      await db.command({ profile: 0 });
      const rows = await db.collection('system.profile').find({ ns: /\.(sales|listings)$/ }).toArray();
      await db.collection('system.profile').drop();
      return Math.max(...rows.map((r) => (r.keysExamined ?? 0) + (r.docsExamined ?? 0)));
    };
    expect(await cost(() => a.call('GET', '/market/worth?thing=resin'))).toBeLessThan(40);
    expect(await cost(() => a.call('GET', '/market/mine'))).toBeLessThan(130);
    await Sale.collection.deleteMany({ sellerId: new mongoose.Types.ObjectId(a.id) });
  });

  it('takes any text as text', async () => {
    const a = await trader();
    await offer(a, 5, { templateId: 'wa.sword' });
    expect(names(await browse(a, { q: 'kesh\'s' }))).toEqual(['wa.sword']);
    expect(names(await browse(a, { q: 'Kesh’s' }))).toEqual(['wa.sword']);
    for (const q of ['.*', '^', '(', '[a', '$where', '\\', '{"$gt":""}', '%00', '\u0000', '\ud800']) expect([q, names(await browse(a, { q }))]).toEqual([q, []]);
    const bad = ['kind=nope', 'kind[$ne]=gear', 'kind=gear&kind=potion', 'sort=price', 'sort=cheapEach', 'min=-1', 'min=1e3', 'max=x', 'rarity=__proto__', 'after=1', `after=NaN_${'a'.repeat(24)}`, `q=${'x'.repeat(41)}`, 'fits=yes'];
    for (const query of bad) {
      const r = await a.call('GET', `/market?${query}`);
      // The parser does not know brackets, so that one names no filter at all.
      expect([query, r.status]).toEqual([query, query.includes('$ne') ? 200 : 400]);
    }
  });

  it.each(['new', 'cheap', 'dear', 'level', 'rarity'])('pages without gaps or doubles while others buy and sell: %s', async (sort) => {
    const [a, b, c] = await Promise.all([trader(), trader(), trader({ gold: 1e6 })]);
    const rng = new Rng(5);
    const now = Date.now();
    const docs = Array.from({ length: 90 }, (_, i) => {
      const item = { _id: new mongoose.Types.ObjectId(), ...rollItem(rng, { templateId: 'en.ring', rarity: 'common', level: rng.int(1, 3) }), characterId: a.id, tradeStatus: 'listed' };
      const price = rng.int(1, 4);
      // Many are alike, so that the order has to be settled between equals.
      const at = new Date(now - (i % 4) * 1000);
      return { item, listing: { kind: 'gear', ware: 'en.ring', itemId: item._id, item, sellerId: a.id, seller: { name: a.name, classId: 'warrior' }, currency: 'gold', price, each: price * 1000, rarity: 'common', level: item.level, strength: 1, byLevel: item.level * 10, byRarity: 1000 + item.level, at, until: new Date(now + 1e6) } };
    });
    await Item.insertMany(docs.map((d) => d.item));
    await Listing.insertMany(docs.map((d) => d.listing));
    const seen = [];
    let after = '';
    const bought = new Set();
    let pages = 0;
    do {
      const page = await browse(b, { sort, after });
      expect(page.listings.length).toBeLessThanOrEqual(24);
      seen.push(...page.listings);
      after = page.next;
      pages += 1;
      // Meanwhile one that was shown and one that was not are bought, and something new arrives.
      const shown = seen.find((l) => !bought.has(l.id) && l.price < 5);
      const hidden = (await Listing.find({ status: 'open', sellerId: a.id, _id: { $nin: seen.map((l) => l.id) } }).lean())[0];
      for (const l of [shown, hidden && { id: String(hidden._id), price: hidden.price }].filter(Boolean)) {
        await post(c, '/market/buy', { listingId: l.id, price: l.price });
        bought.add(l.id);
      }
      await offer(b, 2, { templateId: 'en.helmet', rarity: 'common', level: 2 });
    } while (after);
    expect(pages).toBeGreaterThan(3);
    const rings = seen.filter((l) => l.item.templateId === 'en.ring').map((l) => l.id);
    expect(new Set(seen.map((l) => l.id)).size).toBe(seen.length);
    const left = (await Listing.find({ status: 'open', sellerId: a.id }).lean()).map((l) => String(l._id));
    expect(left.filter((id) => !rings.includes(id))).toEqual([]);
    const value = { new: (l) => -Date.parse(l.at), cheap: (l) => l.price, dear: (l) => -l.price, level: (l) => -l.item.level, rarity: (l) => -l.item.level }[sort];
    const order = seen.map(value);
    expect(order).toEqual([...order].sort((x, y) => x - y));
  });
});

describe('the Still', () => {
  it('sells draughts at the price of the highest floor cleared, and never more than there is Gold for', async () => {
    const p = await s.player({ gold: 50 });
    const replies = await Promise.all(Array.from({ length: 6 }, () => p.call('POST', '/still/buy', { id: 'health' })));
    expect(replies.filter((r) => r.status === 200)).toHaveLength(2);
    expect(await hero(p.id)).toMatchObject({ gold: 6, potions: { health: 4 } });
    await boost(p.id, { gold: 1000, progress: { 1: 1, 2: 1, 3: 1 } });
    await post(p, '/still/buy', { id: 'mana', quantity: 5 });
    expect(await hero(p.id)).toMatchObject({ gold: 1000 - 5 * 25, potions: { mana: 6 } });
    for (const bad of [{ id: 'ember' }, { id: 'health', quantity: 21 }, { id: 'health', quantity: -5 }, { id: 'health', quantity: 0 }, {}]) await post(p, '/still/buy', bad, 400);
  });

  it('charges five times the regular mana price for a full refill and supports trading the new stock', async () => {
    const p = await s.player({ gold: 90 });
    await post(p, '/still/buy', { id: 'fullMana' });
    expect((await p.me()).character.potions.fullMana).toBe(1);
    await post(p, '/still/buy', { id: 'fullMana' }, 422);
    await boost(p.id, { gold: 250, progress: { 1: 1, 2: 1, 3: 1 } });
    await post(p, '/still/buy', { id: 'fullMana', quantity: 2 });
    expect(await hero(p.id)).toMatchObject({ gold: 0, potions: { mana: 1, fullMana: 3 } });
    const buyer = await trader({ gold: 100 });
    const stack = await list(p, { thing: 'fullMana', count: 2, price: 95 });
    await post(buyer, '/market/buy', { listingId: stack.id, price: 95 });
    expect((await buyer.me()).character.potions.fullMana).toBe(2);
    expect((await p.me()).character.potions.fullMana).toBe(1);
  });

  it('tells pages from before to reload', async () => {
    const p = await s.player();
    const r = await p.call('POST', '/shop/buy', { sku: 'potion:health', quantity: 1 });
    expect([r.status, r.body.error]).toEqual([410, { code: 'reload', message: expect.stringMatching(/Reload/) }]);
    expect((await hero(p.id)).gold).toBe(60);
  });
});

it('keeps the fee whole', () => {
  expect([1, 2, 39, 40, 41, 80, 1000, 1001].map((p) => feeOf(p))).toEqual([1, 1, 1, 1, 2, 2, 25, 26]);
});
