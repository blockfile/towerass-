import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { CHARACTER_LIMIT, Rng, SUPERIOR, SAFE_ENHANCE, enhanceCost, enhanceOdds, itemStats, rollItem, sellValue } from '@ascension/shared';
import { createApp } from '../src/app.js';
import { ensureCollections, startEmbedded } from '../src/db/connect.js';
import { log } from '../src/lib/logger.js';
import { Character, Item, RewardGrant } from '../src/models/index.js';
import { createLive } from '../src/net/live.js';
import { arenaHero, heroSummary, settleFight, startFight, voidFight } from '../src/services/fights.js';
import { Fight } from '../src/game/fight.js';
import { FakeFight } from './support/fakeFight.js';

let rs;
let app;
let live;
beforeAll(async () => {
  rs = await startEmbedded();
  await mongoose.connect(rs.getUri(), { dbName: 'test' });
  await ensureCollections();
  live = createLive({ Fight: FakeFight });
  app = createApp({ live });
});
afterAll(async () => {
  await live?.close();
  await mongoose.disconnect();
  await rs?.stop({ doCleanup: true, force: true });
});

const unique = () => crypto.randomBytes(4).toString('hex');
async function player(classId = 'warrior') {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ email: `${unique()}@test.dev`, password: 'correct horse' }).expect(201);
  const r = await agent.post('/api/characters').send({ name: `A${unique()}`, classId }).expect(201);
  return { agent, id: r.body.me.character.id, me: r.body.me };
}
const boost = (id, set) => Character.updateOne({ _id: id }, { $set: set });
const give = async (id, over = {}) => {
  const [doc] = await Item.create([{ ...rollItem(new Rng(1), { templateId: 'en.armor', rarity: 'rare', level: 5, ...over }), characterId: id, source: { kind: 'drop' } }]);
  return String(doc._id);
};

describe('battle items', () => {
  const enter = id => startFight({ characterIds: [id], leaderId: id, floorId: 1, difficultyId: 'normal' });
  const path = '/api/inventory/item-key';
  const buy = '/api/forge/arrows';
  const bundle = { element: 'fire', bundles: 1 };

  it('buys, pins and reserves arrows with the hero, returning unspent arrows only once', async () => {
    const { id, agent } = await player('archer');
    await (await player()).agent.post(buy).send(bundle).expect(422);
    await agent.post(buy).send({ ...bundle, bundles: -1 }).expect(400);
    await agent.post('/api/inventory/quiver').send({ element: 'fire' }).expect(422);
    await boost(id, { gold: 15 });
    const attempts = await Promise.all([agent.post(buy).send(bundle), agent.post(buy).send(bundle)]);
    expect(attempts.map(r => r.status).sort()).toEqual([200, 422]);
    const c = (await agent.get('/api/me')).body.character;
    expect(c).toMatchObject({ gold: 0, arrows: { fire: 500 }, quiver: null });
    expect(c.itemKeys[0]).toBe('fire');
    await agent.post('/api/inventory/quiver').send({ element: 'fire' }).expect(200);
    const moved = await agent.post(path).send({ index: 5, key: 'fire' }).expect(200);
    expect(moved.body.me.character.itemKeys).toEqual([null, null, null, null, null, 'fire']);
    const one = await enter(id);
    expect(one.heroes[0]).toMatchObject({ arrows: { fire: 500 }, quiver: 'fire' });
    await agent.post(buy).send(bundle).expect(409);
    await agent.post(path).send({ index: 5, key: null }).expect(409);
    await voidFight(one.id, 'aborted');
    const two = await enter(id);
    expect(two.heroes[0].arrows).toEqual({ fire: 500 });
    const fight = new Fight(two);
    const result = fight.heroOutcome(id);
    result.hero.arrowsUsed.fire = 17;
    const finish = () => settleFight(two.id, { ...result, heroes: [result.hero] }, {
      roll: () => ({ items: [], exp: 0, gold: 0, materials: {} }),
    });
    await finish();
    await finish();
    expect((await agent.get('/api/me')).body.character).toMatchObject({ arrows: { fire: 483 }, quiver: 'fire' });
  });

  it('builds a custom set from the bag without changing worn gear and swaps it in the dungeon', async () => {
    const { agent, id, me } = await player();
    const weapon = me.character.items.find(i => i.slot === 'weapon').id;
    const armor = await give(id, { level: 1 });
    const ring = await give(id, { templateId: 'en.ring', level: 1 });
    const itemIds = [weapon, armor, ring];
    const body = { index: 1, key: 'outfit', itemIds, name: 'Rescue' };
    const saved = (await agent.post(path).send(body).expect(200)).body.me.character;
    expect(saved.itemKeys[1]).toEqual({ ids: [...itemIds].sort(), name: 'Rescue' });
    expect(saved.items.filter(i => i.equipped)).toEqual(me.character.items.filter(i => i.equipped));
    expect(saved.stats).toEqual(me.character.stats);
    const entry = await enter(id);
    await agent.post(path).send(body).expect(409);
    const fight = new Fight(entry);
    expect(fight.heroes[0].look.ring).toBeUndefined();
    fight.input(id, { t: 'item', index: 1 });
    expect(fight.heroes[0].look.ring).toBeTruthy();
    expect(fight.view(id).me.bar.active).toBe(1);
    await voidFight(entry.id, 'aborted');
    const after = (await agent.post(path).send({ index: 1, key: null }).expect(200)).body.me.character;
    expect(after.itemKeys[1]).toBeNull();
    expect(after.stats).toEqual(me.character.stats);
  });

  it('rejects invalid, unavailable or conflicting gear without replacing the shortcut', async () => {
    const { agent, id, me } = await player('archer');
    const armor = me.character.items.find(i => i.slot === 'armor').id;
    const other = await give((await player()).id, { level: 1 });
    const staff = await give(id, { templateId: 'en.staff', level: 1 });
    const high = await give(id, { level: 50 });
    const listed = await give(id, { level: 1 });
    const spare = await give(id, { level: 1 });
    await Item.updateOne({ _id: listed }, { tradeStatus: 'listed' });
    const post = (itemIds, key = 'outfit') => agent.post(path).send({ index: 3, key, itemIds });
    await post([spare]).expect(200);
    await post([]).expect(400);
    await post([armor, armor]).expect(400);
    await post([armor], 'fire').expect(400);
    await post([armor], null).expect(400);
    await post([other]).expect(404);
    await post([armor, spare]).expect(422);
    for (const piece of [staff, high, listed]) await post([piece]).expect(422);
    expect((await agent.get('/api/me')).body.character.itemKeys[3].ids).toEqual([spare]);
  });

  it('snapshots weapons, armor, accessories and cards and rejects missing or listed pieces', async () => {
    const { id, agent, me } = await player();
    const armor = me.character.items.find(i => i.slot === 'armor').id;
    const ring = await give(id, { templateId: 'en.ring', level: 1 });
    await agent.post('/api/inventory/equip').send({ itemId: ring }).expect(200);
    await Item.updateOne({ characterId: id, slot: 'weapon' }, { cards: ['gatekeeper'] });
    await agent.post(path).send({ index: 0, key: ring }).expect(400);
    await agent.post(path).send({ index: 0, key: 'outfit', name: 'Guardian' }).expect(200);
    await agent.post('/api/inventory/unequip').send({ itemId: armor }).expect(200);
    const hero = (await agent.get('/api/me')).body.character;
    expect(hero.loadoutPower).toBeGreaterThan(hero.power);
    const ratings = { loadoutPower: hero.loadoutPower, offense: hero.offense };
    expect(await heroSummary(id)).toMatchObject(ratings);
    const entry = await enter(id);
    expect(entry.heroes[0]).toMatchObject(ratings);
    const fight = new Fight(entry);
    const h = fight.heroes[0];
    expect(h.look.armor).toBeUndefined();
    fight.input(id, { t: 'item', index: 0 });
    expect(h.look.armor).toBeTruthy();
    expect(h.look.ring).toBeTruthy();
    expect(h.weapon.cards).toEqual(['gatekeeper']);
    expect(fight.view(id).me.bar.keys[0].gear).toHaveLength(3);
    const dispose = () => agent.post('/api/inventory/dispose').send({ itemIds: [armor], mode: 'sell' });
    await dispose().expect(409);
    await voidFight(entry.id, 'aborted');
    expect((await Item.findById(armor)).equipped).toBe(false);
    await Item.updateOne({ _id: armor }, { tradeStatus: 'listed' });
    expect((await agent.get('/api/me')).body.character.itemKeys[0].missing).toBe(true);
    await Item.updateOne({ _id: armor }, { $unset: { tradeStatus: 1 } });
    await dispose().expect(200);
    const next = await enter(id);
    expect(next.heroes[0].itemKeys[0]).toMatchObject({ name: 'Guardian', missing: true });
    expect(next.heroes[0].itemKeys[0].gear).toBeUndefined();
    await voidFight(next.id, 'aborted');
  });
});

describe('weapon enchantments', () => {
  it('checks ownership, slot, funds, fight and market state and charges a replacement only once', async () => {
    const { id, agent, me } = await player('archer');
    const weapon = me.character.items.find(i => i.slot === 'weapon');
    const armor = me.character.items.find(i => i.slot === 'armor');
    const path = '/api/inventory/imbue';
    const input = { itemId: weapon.id, previous: null, element: 'fire' };
    const post = extra => agent.post(path).send({ ...input, ...extra });
    await (await player()).agent.post(path).send(input).expect(404);
    await post({ element: 'undead' }).expect(400);
    await post({ itemId: armor.id }).expect(422);
    await boost(id, { fightId: new mongoose.Types.ObjectId() });
    await post({}).expect(409);
    await boost(id, { fightId: null, gold: 0 });
    await post({}).expect(422);
    await boost(id, { gold: 60 });
    const listed = await give(id, { templateId: 'en.bow' });
    await Item.updateOne({ _id: listed }, { tradeStatus: 'listed' });
    await post({ itemId: listed }).expect(422);
    await Item.updateOne({ _id: weapon.id }, { enhance: 8, cards: ['gatekeeper'] });
    const pair = await Promise.all([post({}), post({})]);
    expect(pair.map(r => r.status).sort()).toEqual([200, 409]);
    const c = (await agent.get('/api/me')).body.character;
    expect(c.gold).toBe(38);
    expect(c.items.find(i => i.id === weapon.id)).toMatchObject({ imprint: 'fire', enhance: 8, cards: ['gatekeeper'] });
    const entry = await startFight({ characterIds: [id], leaderId: id, floorId: 1, difficultyId: 'normal' });
    try {
      const instance = new Fight(entry);
      expect(instance.heroes[0].weapon).toMatchObject({ imprint: 'fire', enhance: 8, cards: ['gatekeeper'] });
      await post({ previous: 'fire', element: 'earth' }).expect(409);
    } finally {
      await voidFight(entry.id, 'aborted');
    }
    await post({ previous: 'fire', element: 'earth' }).expect(200);
    const clear = (await post({ previous: 'earth', element: null }).expect(200)).body.me.character;
    expect(clear.gold).toBe(16);
    expect(clear.items.find(i => i.id === weapon.id).imprint).toBeUndefined();
  });
});

describe('accounts and heroes', () => {
  it('registers, signs out and signs in again', async () => {
    const agent = request.agent(app);
    const email = `${unique()}@Test.dev`;
    const r = await agent.post('/api/auth/register').send({ email, password: 'correct horse' }).expect(201);
    expect(r.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Lax/i);
    expect(JSON.stringify(r.body)).not.toMatch(/passwordHash/);
    await agent.post('/api/auth/logout').expect(200);
    await agent.get('/api/me').expect(401);
    expect((await agent.post('/api/auth/login').send({ email, password: 'wrong horse' }).expect(401)).body.error.code).toBe('bad_login');
    expect((await agent.post('/api/auth/login').send({ email: 'nobody@test.dev', password: 'wrong horse' }).expect(401)).body.error.code).toBe('bad_login');
    await agent.post('/api/auth/login').send({ email: email.toLowerCase(), password: 'correct horse' }).expect(200);
    expect((await agent.get('/api/me').expect(200)).body.character).toBeNull();
    await request(app).post('/api/auth/register').send({ email, password: 'correct horse' }).expect(409);
  });

  it('validates input and rejects forged sessions', async () => {
    await request(app).post('/api/auth/register').send({ email: 'nope', password: 'correct horse' }).expect(400);
    await request(app).post('/api/auth/register').send({ email: 'a@test.dev', password: 'short' }).expect(400);
    await request(app).post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } }).expect(400);
    await request(app).get('/api/me').set('Cookie', 'ascension_session=eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.').expect(401);
  });

  it('answers what it cannot read with 400, and does not fill the log with it', async () => {
    const { agent } = await player();
    const logged = vi.spyOn(log, 'error');
    const send = (headers, text = '{}') => request(app).post('/api/auth/login').set({ 'Content-Type': 'application/json', ...headers }).send(text);
    const replies = [
      await send({}, '{'), await send({}, JSON.stringify({ email: 'x'.repeat(30_000) })), await send({ 'Content-Type': 'application/json; charset=foo' }),
      await send({ 'Content-Encoding': 'nope' }), await send({ 'Content-Encoding': 'gzip' }), await agent.get('/api/fights/%E0%A4%A'),
    ];
    expect(replies.map((r) => [r.status, r.body.error?.code])).toEqual(replies.map(() => [400, 'invalid']));
    expect(logged).not.toHaveBeenCalled();
    logged.mockRestore();
  });

  it('preserves gender through account, party and arena views, including legacy heroes', async () => {
    const { agent, me } = await player('archer');
    expect(me.character.gender).toBeUndefined();
    const create = gender => agent.post('/api/characters').send({ name: 'A'+unique(), classId:'archer', gender });
    await create('invalid').expect(400);
    for (const gender of ['male','female']) {
      const c = (await create(gender).expect(201)).body.me.character;
      const saved = (await agent.get('/api/me')).body;
      expect(saved.character.gender).toBe(gender);
      expect(saved.characters.find(h => h.id === c.id).gender).toBe(gender);
      expect((await heroSummary(c.id)).look.gender).toBe(gender);
      expect((await arenaHero(c.id)).look.gender).toBe(gender);
      expect(c.stats).toEqual(me.character.stats);
    }
  });

  it('creates heroes with starter gear, unique names and a limit', async () => {
    const { agent, me } = await player('mage');
    expect(me.character.items.filter((i) => i.equipped).map((i) => i.slot).sort()).toEqual(['armor', 'weapon']);
    expect(me.character).toMatchObject({ level: 1, gold: 60, potions: { health: 2, mana: 1 } });
    await agent.post('/api/characters').send({ name: me.character.name.toUpperCase(), classId: 'mage' }).expect(409);
    await agent.post('/api/characters').send({ name: '<b>x</b>', classId: 'mage' }).expect(400);
    await agent.post('/api/characters').send({ name: 'Fine', classId: 'unknown' }).expect(400);
    const results = await Promise.all(Array.from({ length: CHARACTER_LIMIT + 1 }, () => agent.post('/api/characters').send({ name: `B${unique()}`, classId: 'cleric' })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(CHARACTER_LIMIT - 1);
    await agent.post(`/api/characters/${me.character.id}/select`).expect(200);
    const other = await player();
    await other.agent.post(`/api/characters/${me.character.id}/select`).expect(404);
  });

  it('adds a Necromancer to an existing six-hero account with a bound magic grimoire and working hotbar', async () => {
    expect(CHARACTER_LIMIT).toBeGreaterThanOrEqual(7);
    const { agent, id } = await player('warrior');
    const create = async classId => (await agent.post('/api/characters').send({ name: 'A' + unique(), classId }).expect(201)).body.me;
    for (const old of ['assassin', 'mage', 'cleric', 'bard', 'archer']) await create(old);
    const { character, characters } = await create('necromancer');
    expect(characters).toHaveLength(7);
    expect(characters).toContainEqual(expect.objectContaining({ id, classId: 'warrior' }));
    expect(character).toMatchObject({
      classId: 'necromancer', level: 1, jobLevel: 1, job: null,
      skills: { soulBolt: 1, raiseDead: 1 }, slots: ['raiseDead'], points: 0, role: 'Damage',
    });
    const book = character.items.find(i => i.slot === 'weapon');
    expect(book).toMatchObject({ templateId: 'en.grimoire', level: 1, equipped: true, tradeStatus: 'bound' });
    expect(book.stats.matk).toBeGreaterThan(0);
    expect(book.stats.atk).toBeUndefined();
    expect(character.stats.matk).toBeGreaterThan(character.stats.atk);
    expect(character.items.find(i => i.slot === 'armor')).toMatchObject({ templateId: 'en.armor', equipped: true });
    const staff = await give(character.id, { templateId: 'en.staff', level: 1 });
    expect((await agent.post('/api/inventory/equip').send({ itemId: staff }).expect(422)).body.error.code).toBe('wrong_class');
    await agent.post('/api/characters/' + id + '/select').expect(200);
    const restored = (await agent.post('/api/characters/' + character.id + '/select').expect(200)).body.me.character;
    expect(restored.id).toBe(character.id);
    expect(restored.items.find(i => i.equipped && i.slot === 'weapon')).toEqual(book);
    expect(restored.skills).toEqual(character.skills);
    expect(restored.slots).toEqual(character.slots);
    const entry = await startFight({ characterIds: [character.id], leaderId: character.id, floorId: 1, difficultyId: 'normal' });
    try {
      const hero = new Fight(entry).heroes[0];
      expect(hero).toMatchObject({ classId: 'necromancer', basic: 'soulBolt', slots: ['raiseDead'], weapon: { templateId: 'en.grimoire' } });
      expect(hero.stats.matk).toEqual(character.stats.matk);
    } finally {
      await voidFight(entry.id, 'aborted');
    }
  });

  it('requires ownership, the exact name and a finished fight to delete a hero', async () => {
    const { agent, id, me } = await player();
    const path = `/api/characters/${id}/delete`;
    const { name } = me.character;
    await request(app).post(path).send({ name }).expect(401);
    await (await player()).agent.post(path).send({ name }).expect(404);
    await agent.post(path).send({}).expect(400);
    await agent.post(path).send({ name: name.toLowerCase() }).expect(400);
    await boost(id, { fightId: new mongoose.Types.ObjectId() });
    expect((await agent.post(path).send({ name }).expect(409)).body.error.code).toBe('in_fight');
    expect(await Item.countDocuments({ characterId: id })).toBe(2);
    expect((await agent.get('/api/me')).body.character.id).toBe(id);
  });

  it('removes only the chosen hero and their belongings, frees the name and keeps the account', async () => {
    const { agent, me } = await player();
    const first = me.character;
    const add = async (name) => (await agent.post('/api/characters').send({ name, classId: 'mage' }).expect(201)).body.me.character;
    const remove = async ({ id, name }) => (await agent.post(`/api/characters/${id}/delete`).send({ name }).expect(200)).body.me;
    const second = await add(`B${unique()}`);
    const third = await add(`C${unique()}`);
    await give(second.id);
    expect((await remove(second)).character.id).toBe(third.id);
    expect(await Character.exists({ _id: second.id })).toBeNull();
    expect(await Item.countDocuments({ characterId: second.id })).toBe(0);
    expect((await remove(third)).character.items).toEqual(first.items);
    expect(await remove(first)).toMatchObject({ character: null, characters: [], email: me.email });
    expect((await add(first.name)).id).not.toBe(first.id);
  });

  it('keeps the active hero valid when another tab selects a hero being deleted', async () => {
    const { agent, id, me } = await player();
    const other = (await agent.post('/api/characters').send({ name: `B${unique()}`, classId: 'mage' }).expect(201)).body.me.character;
    const [select] = await Promise.all([
      agent.post(`/api/characters/${id}/select`),
      agent.post(`/api/characters/${id}/delete`).send({ name: me.character.name }).expect(200),
    ]);
    expect([200, 404]).toContain(select.status);
    expect((await agent.get('/api/me')).body.character.id).toBe(other.id);
  });

  it('refuses names that cannot be seen or look like somebody else’s', async () => {
    const { agent } = await player();
    const call = (name) => agent.post('/api/characters').send({ name, classId: 'bard' });
    for (const blank of ['\u3164\u3164', '\uffa0\uffa0', '\u115f\u1160', 'Ada\u3164', 'Ada\u200b', 'A\u00adda']) expect([blank, (await call(blank)).status]).toEqual([blank, 400]);
    for (const folk of ['Warden Isolde', 'warden  isolde', 'BRANNOC', 'Ｍaren']) expect([folk, (await call(folk)).status]).toEqual([folk, 409]);
    // A Cyrillic letter among Latin ones.
    expect((await call('W\u0430rden Isolde')).status).toBe(400);
    const own = `Q ${unique()}`.slice(0, 9);
    expect((await call(`  ${own.replace(' ', '   ')} `).expect(201)).body.me.character.name).toBe(own);
    await call(own).expect(409);
    await call(own.replace('Q', 'Ｑ')).expect(409);
    await call('Иванушка').expect(201);
    await call('Zoë O’Dell').expect(400);
    await call("Zoë O'Dell-3").expect(201);
  });
});

describe('inventory', () => {
  it('starts without forge materials, rejects salvage without consuming gear and pays only gold for sales', async () => {
    const { agent, id, me } = await player();
    const empty = { ember: 0, resin: 0, core: 0 };
    expect(me.character.materials).toEqual(empty);
    const starter = me.character.items.find(i => i.equipped && i.slot === 'weapon').id;
    const drop = await give(id, { templateId: 'fo.ring', rarity: 'legendary', level: 60 });
    const refusal = await agent.post('/api/inventory/enhance').send({ itemId: starter, from: 0 }).expect(422);
    expect(refusal.body.error.code).toBe('no_materials');
    await agent.post('/api/inventory/unequip').send({ itemId: starter }).expect(200);
    const itemIds = [starter, drop];
    await agent.post('/api/inventory/dispose').send({ itemIds, mode: 'salvage' }).expect(400);
    expect(await Item.countDocuments({ _id: { $in: itemIds } })).toBe(2);
    expect((await Character.findById(id)).gold).toBe(me.character.gold);
    const sold = await agent.post('/api/inventory/dispose').send({ itemIds, mode: 'sell' }).expect(200);
    expect(sold.body.outcome.gold).toBeGreaterThan(0);
    expect(sold.body.me.character.materials).toEqual(empty);
  });

  it('swaps equipment and updates stats', async () => {
    const { agent, id, me } = await player();
    const armor = await give(id);
    expect((await agent.post('/api/inventory/equip').send({ itemId: armor }).expect(422)).body.error.code).toBe('level');
    await boost(id, { level: 2 });
    const r = (await agent.post('/api/inventory/equip').send({ itemId: armor }).expect(200)).body.me.character;
    expect(r.items.filter((i) => i.equipped && i.slot === 'armor').map((i) => i.id)).toEqual([armor]);
    expect(r.stats.def).toBeGreaterThan(me.character.stats.def);
    await agent.post('/api/inventory/unequip').send({ itemId: armor }).expect(200);
    await agent.post('/api/inventory/unequip').send({ itemId: armor }).expect(404);
    const staff = await give(id, { templateId: 'en.staff' });
    expect((await agent.post('/api/inventory/equip').send({ itemId: staff }).expect(422)).body.error.code).toBe('wrong_class');
  });

  it('refuses items of other players and equipped items', async () => {
    const a = await player();
    const b = await player();
    const theirs = await give(b.id);
    await a.agent.post('/api/inventory/equip').send({ itemId: theirs }).expect(404);
    await a.agent.post('/api/inventory/enhance').send({ itemId: theirs, from: 0 }).expect(404);
    await a.agent.post('/api/inventory/dispose').send({ itemIds: [theirs], mode: 'sell' }).expect(404);
    const worn = a.me.character.items[0].id;
    await a.agent.post('/api/inventory/dispose').send({ itemIds: [worn], mode: 'sell' }).expect(422);
    expect(await Item.countDocuments({ _id: theirs })).toBe(1);
  });

  it('sells an item once even when asked five times', async () => {
    const { agent, id } = await player();
    const itemId = await give(id);
    const replies = await Promise.all(Array.from({ length: 5 }, () => agent.post('/api/inventory/dispose').send({ itemIds: [itemId, itemId], mode: 'sell' })));
    const paid = replies.filter((r) => r.status === 200);
    expect(paid).toHaveLength(1);
    expect((await Character.findById(id)).gold).toBe(60 + paid[0].body.outcome.gold);
  });

});

describe('the forge', () => {
  const PLENTY = { gold: 1e9, 'materials.ember': 1e5, 'materials.resin': 1e5, 'materials.core': 1e5 };
  /** A hero with plenty of everything and one piece of gear. */
  async function smith(over = {}) {
    const { agent, id } = await player();
    await boost(id, PLENTY);
    const itemId = await give(id);
    await Item.updateOne({ _id: itemId }, { $set: over });
    return { agent, id, itemId, item: () => Item.findById(itemId).lean() };
  }
  const strike = (agent, itemId, { enhance, flaw }) => agent.post('/api/inventory/enhance').send({ itemId, from: enhance, flaw });
  const purse = async (id) => {
    const { gold, materials } = await Character.findById(id).lean();
    return { gold, ...materials };
  };
  const less = (before, { gold, materials }) => Object.fromEntries(Object.entries(before).map(([k, n]) => [k, n - (k === 'gold' ? gold : (materials[k] ?? 0))]));

  it('always works up to +4', async () => {
    const { agent, id, itemId, item } = await smith();
    for (let enhance = 0; enhance < SAFE_ENHANCE; enhance++) {
      const [before, cost] = [await purse(id), enhanceCost(await item())];
      const { body } = await strike(agent, itemId, { enhance }).expect(200);
      expect(body.outcome).toEqual({ result: 'up', first: false, enhance: enhance + 1 });
      expect(await purse(id)).toEqual(less(before, cost));
    }
    // Also for a piece that has come back from above, and it stays cracked.
    await Item.updateOne({ _id: itemId }, { enhance: 2, flaw: 'cracked' });
    for (const enhance of [2, 3]) expect((await strike(agent, itemId, { enhance, flaw: 'cracked' }).expect(200)).body.outcome).toEqual({ result: 'up', first: false, enhance: enhance + 1, flaw: 'cracked' });
  });

  it('says exactly what became of the piece, whatever that is, and always takes the cost', async () => {
    const { agent, id, itemId, item } = await smith({ enhance: 13 });
    const seen = new Set();
    for (let tries = 0; tries < 300 && seen.size < 4; tries++) {
      const old = await item();
      if (!enhanceOdds(old)) {
        await Item.updateOne({ _id: itemId }, { $set: { enhance: 13 }, $unset: { flaw: 1 } });
        continue;
      }
      const before = await purse(id);
      const { result, first, enhance, flaw } = (await strike(agent, itemId, old).expect(200)).body.outcome;
      seen.add(first ? 'first' : result);
      expect(enhance).toBe(old.enhance + { up: 1, back: -1, break: 0 }[result]);
      expect(flaw).toBe({ up: old.flaw, back: 'cracked', break: 'broken' }[result]);
      expect(first).toBe(result === 'back' && !old.flaw);
      if (result === 'break') expect(old.flaw).toBe('cracked');
      const now = await item();
      expect(now).toEqual({ ...old, enhance, ...(flaw && { flaw }), updatedAt: now.updatedAt });
      expect(await purse(id)).toEqual(less(before, enhanceCost(old)));
    }
    expect([...seen].sort()).toEqual(['back', 'break', 'first', 'up']);
  });

  it('never breaks a whole piece, however high it is', async () => {
    const { agent, itemId, item } = await smith();
    for (let i = 0; i < 40; i++) {
      await Item.updateOne({ _id: itemId }, { $set: { enhance: 14 }, $unset: { flaw: 1 } });
      const { result } = (await strike(agent, itemId, { enhance: 14 }).expect(200)).body.outcome;
      expect(['up', 'back']).toContain(result);
      expect((await item()).flaw).toBe(result === 'up' ? undefined : 'cracked');
    }
  });

  it('works where the chance says it does', async () => {
    const { agent, itemId } = await smith();
    const next = vi.spyOn(Rng.prototype, 'next');
    const at = async (roll, more) => {
      await Item.updateOne({ _id: itemId }, more.flaw ? { $set: more } : { $set: more, $unset: { flaw: 1 } });
      next.mockReturnValue(roll);
      return (await strike(agent, itemId, more).expect(200)).body.outcome.result;
    };
    // A cracked +6 has 75% success, 12% downgrade and 13% break.
    const cracked = { enhance: 6, flaw: 'cracked' };
    try {
      expect([await at(0.749, cracked), await at(0.75, cracked), await at(0.869, cracked), await at(0.87, cracked)]).toEqual(['up', 'back', 'back', 'break']);
      expect([await at(0.749, { enhance: 6 }), await at(0.75, { enhance: 6 }), await at(0.9999, { enhance: 6 })]).toEqual(['up', 'back', 'back']);
      const last = { enhance: 14, flaw: 'cracked' };
      expect([await at(0.179, last), await at(0.18, last), await at(0.379, last), await at(0.38, last)]).toEqual(['up', 'back', 'back', 'break']);
    } finally {
      next.mockRestore();
    }
  });

  it('can do nothing for a broken piece, which keeps its stats and is still of use', async () => {
    const { agent, id, itemId, item } = await smith({ enhance: 6, flaw: 'broken' });
    const before = await purse(id);
    expect((await strike(agent, itemId, { enhance: 6, flaw: 'broken' }).expect(422)).body.error.code).toBe('broken');
    expect(await purse(id)).toEqual(before);
    await boost(id, { level: 20, progress: { 1: 1 } });
    const stats = itemStats(await item());
    const worn = (await agent.post('/api/inventory/equip').send({ itemId }).expect(200)).body.me.character;
    expect(itemStats(worn.items.find((i) => i.id === itemId))).toEqual(stats);
    expect(worn.items.find((i) => i.id === itemId)).toMatchObject({ enhance: 6, flaw: 'broken', equipped: true });
    await agent.post('/api/inventory/unequip').send({ itemId }).expect(200);
    const { listing } = (await agent.post('/api/market/list').send({ itemId, price: 5 }).expect(200)).body.outcome;
    expect(listing.item).toMatchObject({ enhance: 6, flaw: 'broken' });
    await agent.post('/api/market/cancel').send({ listingId: listing.id }).expect(200);
    const { outcome } = (await agent.post('/api/inventory/dispose').send({ itemIds: [itemId], mode: 'sell' }).expect(200)).body;
    expect(outcome.gold).toBe(sellValue({ rarity: 'rare', level: 5, enhance: 6 }));
    const other = await give(id);
    await Item.updateOne({ _id: other }, { enhance: 6, flaw: 'broken' });
    await agent.post('/api/inventory/dispose').send({ itemIds: [other], mode: 'salvage' }).expect(400);
    expect(await Item.exists({ _id: other })).toBeTruthy();
  });

  it('takes no try that the player was not shown', async () => {
    const { agent, id, itemId } = await smith({ enhance: 6, flaw: 'cracked' });
    const before = await purse(id);
    // The page still shows it whole, or one level lower, or broken.
    for (const shown of [{ enhance: 6 }, { enhance: 6, flaw: null }, { enhance: 5, flaw: 'cracked' }, { enhance: 6, flaw: 'broken' }]) {
      expect((await strike(agent, itemId, shown).expect(409)).body.error.code).toBe('changed');
    }
    await strike(agent, itemId, { enhance: 6, flaw: 'dented' }).expect(400);
    expect(await purse(id)).toEqual(before);
    await Item.updateOne({ _id: itemId }, { enhance: 15 });
    expect((await strike(agent, itemId, { enhance: 15, flaw: 'cracked' }).expect(422)).body.error.code).toBe('max_enhance');
  });

  it('counts one of five tries that come at once', async () => {
    for (const shown of [{ enhance: 2 }, { enhance: 6 }, { enhance: 12, flaw: 'cracked' }]) {
      const { agent, id, itemId, item } = await smith(shown);
      const [before, cost] = [await purse(id), enhanceCost(await item())];
      const replies = await Promise.all(Array.from({ length: 5 }, () => strike(agent, itemId, shown)));
      const counted = replies.filter((r) => r.status === 200);
      // One that broke is broken for the next, and any other result has changed the level.
      expect(counted).toHaveLength(1);
      expect(replies.filter((r) => r.status === 409)).toHaveLength(4);
      expect(await item()).toMatchObject({ enhance: counted[0].body.outcome.enhance });
      expect(await purse(id)).toEqual(less(before, cost));
    }
  });

  it('takes pieces from before cracks as whole, however high they are and however often they failed', async () => {
    const { agent, id, itemId } = await smith();
    await Item.collection.updateOne({ _id: new mongoose.Types.ObjectId(itemId) }, { $set: { enhance: 9, failStreak: 3 }, $unset: { flaw: 1 } });
    const shown = (await agent.get('/api/me').expect(200)).body.character.items.find((i) => i.id === itemId);
    expect(shown).toMatchObject({ enhance: 9 });
    expect(shown).not.toHaveProperty('flaw');
    expect(shown).not.toHaveProperty('failStreak');
    const next = vi.spyOn(Rng.prototype, 'next').mockReturnValue(0.9999);
    try {
      expect((await strike(agent, itemId, { enhance: 9 }).expect(200)).body.outcome).toEqual({ result: 'back', first: true, enhance: 8, flaw: 'cracked' });
    } finally {
      next.mockRestore();
    }
    expect(id).toBeTruthy();
  });

  it('refuses without the means, and changes nothing', async () => {
    const { agent, id, itemId, item } = await smith({ enhance: 4 });
    const before = await item();
    await boost(id, { 'materials.resin': 0 });
    expect((await strike(agent, itemId, { enhance: 4 }).expect(422)).body.error.code).toBe('no_materials');
    await boost(id, { 'materials.resin': 9, gold: 1 });
    expect((await strike(agent, itemId, { enhance: 4 }).expect(422)).body.error.code).toBe('no_gold');
    expect(await item()).toEqual(before);
  });
});

describe('the hero on the page', () => {
  /** An account with two heroes; the page still shows the first one, while the second was chosen elsewhere. */
  async function two() {
    const { agent, id: shown } = await player('mage');
    await boost(shown, { level: 9, gold: 500 });
    await agent.post('/api/skills/suggest').send({ path: 'ruin' }).expect(200);
    const chosen = (await agent.post('/api/characters').send({ name: `C${unique()}`, classId: 'warrior' }).expect(201)).body.me.character.id;
    await boost(chosen, { level: 40, gold: 1000 });
    await agent.post('/api/skills/suggest').send({ path: 'bulwark' }).expect(200);
    return { agent, shown, chosen };
  }

  it('is the only one a change can reach', async () => {
    const { agent, shown, chosen } = await two();
    const itemId = await give(chosen);
    const before = await Promise.all([Character.find().lean(), Item.find().lean()]);
    const changes = {
      '/skills/reset': { price: 0 }, '/skills/suggest': { path: 'bulwark' }, '/skills/learn': { skillId: 'strike', from: 1 }, '/skills/slots': { slots: [] },
      '/still/buy': { id: 'health' }, '/market/list': { itemId, price: 5 }, '/market/buy': { listingId: itemId, price: 5 }, '/market/cancel': { listingId: itemId }, '/inventory/equip': { itemId }, '/inventory/unequip': { itemId }, '/inventory/enhance': { itemId, from: 0 },
      '/inventory/dispose': { itemIds: [itemId], mode: 'sell' }, '/fights': { floorId: 1, difficultyId: 'normal' },
    };
    for (const [path, input] of Object.entries(changes)) {
      const r = await agent.post(`/api${path}`).set('X-Hero', shown).send(input);
      expect([path, r.status, r.body.error?.code]).toEqual([path, 409, 'changed']);
    }
    expect(await Promise.all([Character.find().lean(), Item.find().lean()])).toEqual(before);
    await agent.post('/api/still/buy').set('X-Hero', chosen).send({ id: 'health' }).expect(200);
    await agent.post('/api/fights').set('X-Hero', chosen).send({ floorId: 1, difficultyId: 'normal' }).expect(201);
  });

  it('pays for unlearning only what the page said', async () => {
    const { agent, id } = await player('mage');
    await boost(id, { level: 14, gold: 1000 });
    await agent.post('/api/skills/suggest').send({ path: 'rime' }).expect(200);
    await boost(id, { level: 15 });
    expect((await agent.post('/api/skills/reset').send({ price: 0 }).expect(409)).body.error.code).toBe('changed');
    await agent.post('/api/skills/reset').send({}).expect(400);
    expect(await Character.findById(id)).toMatchObject({ gold: 1000, level: 15 });
    expect((await agent.post('/api/skills/reset').send({ price: 300 }).expect(200)).body.me.character).toMatchObject({ gold: 700, points: 14 });
  });
});

describe('skills', () => {
  const learn = (agent, skillId, from) => agent.post('/api/skills/learn').send({ skillId, from });
  const put = (agent, slots) => agent.post('/api/skills/slots').send({ slots });

  it('gives a new hero two skills and no points', async () => {
    const { me } = await player('bard');
    expect(me.character).toMatchObject({ skills: { chord: 1, hymnOfValor: 1 }, slots: ['hymnOfValor'], points: 0, role: 'Buffer' });
  });

  it('teaches one level at a time and fills free slots', async () => {
    const { agent, id } = await player();
    await boost(id, { level: 7 });
    const first = (await learn(agent, 'whirlwind', 0).expect(200)).body;
    expect(first.outcome).toEqual({ skillId: 'whirlwind', level: 1, slotted: true });
    expect(first.me.character).toMatchObject({ skills: { strike: 1, shieldBash: 1, whirlwind: 1 }, slots: ['shieldBash', 'whirlwind'], points: 5 });
    await learn(agent, 'rend', 0).expect(200);
    await learn(agent, 'rend', 1).expect(200);
    const before = (await agent.get('/api/me')).body.character.stats;
    const passive = (await learn(agent, 'weaponMaster', 0).expect(200)).body;
    expect(passive.outcome.slotted).toBe(false);
    expect(passive.me.character).toMatchObject({ slots: ['shieldBash', 'whirlwind', 'rend'], points: 2, role: 'Damage' });
    expect(passive.me.character.stats.atk).toBeGreaterThanOrEqual(before.atk);
    // A skill taken off its key stays off when it is raised.
    await put(agent, ['rend']).expect(200);
    expect((await learn(agent, 'whirlwind', 1).expect(200)).body.me.character.slots).toEqual(['rend']);
  });

  it('suggests the first empty key for a new skill, wherever it is', async () => {
    const { agent, id } = await player();
    await boost(id, { level: 7 });
    await put(agent, [null, null, null, 'shieldBash']).expect(200);
    const first = (await learn(agent, 'whirlwind', 0).expect(200)).body;
    expect(first.outcome.slotted).toBe(true);
    expect(first.me.character.slots).toEqual(['whirlwind', null, null, 'shieldBash']);
    expect((await learn(agent, 'rend', 0).expect(200)).body.me.character.slots).toEqual(['whirlwind', 'rend', null, 'shieldBash']);
    // Only a skill that is new looks for a key.
    await put(agent, [null, 'rend', null, 'shieldBash']).expect(200);
    const raised = (await learn(agent, 'whirlwind', 1).expect(200)).body;
    expect(raised.outcome.slotted).toBe(false);
    expect(raised.me.character.slots).toEqual([null, 'rend', null, 'shieldBash']);
  });

  it('leaves a ninth skill without a key', async () => {
    const { agent, id } = await player();
    const slots = ['shieldBash', 'ironResolve', 'oathguard', 'whirlwind', 'rend', 'executioner', 'earthshaker', 'unbroken'];
    await boost(id, { level: 30, slots, skills: { strike: 1, shieldBash: 1, ironResolve: 2, oathguard: 3, whirlwind: 1, rend: 2, executioner: 3, earthshaker: 1, unbroken: 1 } });
    const r = (await learn(agent, 'battleTrance', 0).expect(200)).body;
    expect(r.outcome.slotted).toBe(false);
    expect(r.me.character.slots).toEqual(slots);
  });

  it('spends one point for two simultaneous clicks', async () => {
    const { agent, id } = await player();
    await boost(id, { level: 5 });
    const replies = await Promise.all(Array.from({ length: 4 }, () => learn(agent, 'whirlwind', 0)));
    expect(replies.map((r) => r.status).sort()).toEqual([200, 409, 409, 409]);
    expect((await agent.get('/api/me')).body.character).toMatchObject({ skills: { whirlwind: 1 }, points: 3 });
  });

  it('never spends more points than there are', async () => {
    const { agent, id } = await player();
    await boost(id, { level: 2 });
    const replies = await Promise.all([learn(agent, 'whirlwind', 0), learn(agent, 'shieldBash', 1), learn(agent, 'strike', 1)]);
    expect(replies.map((r) => r.status).sort()).toEqual([200, 422, 422]);
    expect((await agent.get('/api/me')).body.character.points).toBe(0);
  });

  it('refuses what a hero cannot learn and says why', async () => {
    const { agent, id } = await player();
    const why = async (skillId, from, status = 422) => (await learn(agent, skillId, from).expect(status)).body.error.code;
    expect(await why('shieldBash', 1)).toBe('points');
    await boost(id, { level: 5, 'skills.strike': 10 });
    await boost(id, { level: 60 });
    expect(await why('strike', 10)).toBe('max');
    expect(await why('shieldBash', 0, 409)).toBe('changed');
    expect(await why('shieldBash', 4, 409)).toBe('changed');
    expect(await why('fireball', 0)).toBe('class');
    expect(await why('rend', 0)).toBe('needs');
    await boost(id, { level: 14 });
    expect(await why('earthshaker', 0)).toBe('level');
    for (const bad of [{ skillId: 'nope', from: 0 }, { skillId: '__proto__', from: 0 }, { skillId: 'constructor', from: 0 }, { skillId: 'rend' }, { skillId: 'rend', from: '0' }, { skillId: ['rend'], from: 0 }, {}]) {
      await agent.post('/api/skills/learn').send(bad).expect(400);
    }
    expect((await Character.findById(id)).skills).toEqual({ strike: 10, shieldBash: 1 });
  });

  it('puts only learned active skills in slots', async () => {
    const { agent, id } = await player();
    await boost(id, { level: 20, skills: { strike: 1, shieldBash: 3, ironResolve: 2, thickSkin: 1, whirlwind: 1 } });
    for (const slots of [['strike'], ['thickSkin'], ['fireball'], ['nope'], ['toString'], ['whirlwind', 'whirlwind'], ['shieldBash', null, 'whirlwind', 'shieldBash'], ['shieldBash', ''], [...Array(8).fill(null), 'shieldBash'], Array(9).fill('shieldBash'), 'shieldBash', null, undefined]) {
      await put(agent, slots).expect(400);
    }
    // Not learned, or no longer: the page is out of date and has to catch up.
    expect((await put(agent, ['shieldBash', 'rend']).expect(409)).body.error.code).toBe('changed');
    expect((await agent.get('/api/me')).body.character.slots).toEqual(['shieldBash']);
    expect((await put(agent, ['whirlwind', 'ironResolve', 'shieldBash']).expect(200)).body.me.character.slots).toEqual(['whirlwind', 'ironResolve', 'shieldBash']);
    expect((await put(agent, []).expect(200)).body.me.character.slots).toEqual([]);
  });

  it('puts a skill on any of the eight keys and leaves the others empty', async () => {
    const { agent, id } = await player();
    await boost(id, { level: 20, skills: { strike: 1, shieldBash: 3, whirlwind: 1 } });
    expect((await put(agent, [null, null, null, null, null, null, null, 'shieldBash']).expect(200)).body.me.character.slots).toEqual([null, null, null, null, null, null, null, 'shieldBash']);
    expect((await agent.get('/api/me')).body.character.slots).toEqual([null, null, null, null, null, null, null, 'shieldBash']);
    expect((await put(agent, [null, 'whirlwind', null, 'shieldBash', null, null]).expect(200)).body.me.character.slots).toEqual([null, 'whirlwind', null, 'shieldBash']);
    expect((await Character.findById(id)).toObject().slots).toEqual([null, 'whirlwind', null, 'shieldBash']);
    expect((await put(agent, [null, null]).expect(200)).body.me.character.slots).toEqual([]);
  });

  it('spends the points of someone who does not want to choose', async () => {
    const { agent, id } = await player('cleric');
    await boost(id, { level: 16, progress: { 1: 1, 5: 1 } });
    await agent.post('/api/skills/suggest').send({ path: 'warpath' }).expect(422);
    await agent.post('/api/skills/suggest').send({}).expect(400);
    const r = (await agent.post('/api/skills/suggest').send({ path: 'dawn' }).expect(200)).body;
    expect(r.outcome).toEqual({ spent: 17 });
    expect(r.me.character).toMatchObject({ points: 0, role: 'Buffer' });
    expect(r.me.character.slots).toContain('mend');
    expect((await agent.post('/api/skills/suggest').send({ path: 'dawn' }).expect(422)).body.error.code).toBe('points');
  });

  it('unlearns everything for Gold, once', async () => {
    const { agent, id } = await player('mage');
    const reset = (price) => agent.post('/api/skills/reset').send({ price });
    expect((await reset(0).expect(422)).body.error.code).toBe('nothing');
    await boost(id, { level: 9 });
    await agent.post('/api/skills/suggest').send({ path: 'rime' }).expect(200);
    expect((await reset(0).expect(200)).body).toMatchObject({
      outcome: { returned: 8 }, me: { character: { gold: 60, points: 8, skills: { arcaneBolt: 1, fireball: 1 }, slots: ['fireball'] } },
    });
    await boost(id, { level: 20 });
    await agent.post('/api/skills/suggest').send({ path: 'rime' }).expect(200);
    expect((await reset(400).expect(422)).body.error.code).toBe('no_gold');
    expect((await agent.get('/api/me')).body.character.points).toBe(0);
    await boost(id, { gold: 1000 });
    const replies = await Promise.all([1, 2, 3].map(() => reset(400)));
    expect(replies.map((r) => r.status).sort()).toEqual([200, 422, 422]);
    expect(await Character.findById(id)).toMatchObject({ gold: 600 });
  });

  it('lets a hero from before skills had levels keep everything and choose', async () => {
    const { agent, id, me } = await player('assassin');
    await Character.collection.updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $unset: { skills: 1, slots: 1 }, $set: { level: 12, progress: { 5: 2, 10: 1 } } });
    const old = (await agent.get('/api/me').expect(200)).body.character;
    expect(old).toMatchObject({ skills: { twinFangs: 1, venomBlade: 1 }, slots: ['venomBlade'], points: 15, role: 'Weakener', gold: 60 });
    expect(old.items).toEqual(me.character.items);
    await learn(agent, 'fanOfKnives', 0).expect(200);
    expect((await Character.findById(id)).toObject()).toMatchObject({ skills: { twinFangs: 1, venomBlade: 1, fanOfKnives: 1 }, slots: ['venomBlade', 'fanOfKnives'] });
  });

  it('gives the points of a skill back that the game no longer has', async () => {
    const { agent, id } = await player('mage');
    await boost(id, { level: 5, skills: { arcaneBolt: 1, fireball: 2, emberCurtain: 2 }, slots: ['emberCurtain', 'fireball'] });
    expect((await agent.get('/api/me').expect(200)).body.character).toMatchObject({ skills: { arcaneBolt: 1, fireball: 2 }, slots: [null, 'fireball'], points: 3 });
    await learn(agent, 'fireball', 2).expect(200);
    expect((await Character.findById(id)).toObject().skills).toEqual({ arcaneBolt: 1, fireball: 3 });
  });
});

describe('job progression and training', () => {
  it.each([
    ['revenants', 'lich', 'Damage'],
    ['hexes', 'harbinger', 'Weakener'],
  ])('promotes a Necromancer along %s to %s while preserving their summon', async (path, job, role) => {
    const { agent, id } = await player('necromancer');
    const promote = choice => agent.post('/api/jobs/change').send({ job: choice, from: null, price: 0 });
    expect((await promote(job).expect(422)).body.error.code).toBe('level');
    await boost(id, { level: 40, jobLevel: 40, jobExp: 0 });
    expect((await promote('stormcaller').expect(422)).body.error.code).toBe('job');
    const first = (await agent.post('/api/skills/suggest').send({ path }).expect(200)).body.me.character;
    const hero = (await promote(job).expect(200)).body.me.character;
    expect(hero).toMatchObject({ classId: 'necromancer', job, jobLevel: 41, role, slots: first.slots });
    expect(hero.skills).toEqual({ ...first.skills, [SUPERIOR[job].craft]: 1 });
    expect(hero.skills.raiseDead).toBeGreaterThan(0);
    expect(hero.points).toBe(first.points + 1);
  });

  it('requires both level 40 gates and applies saved first-job EXP once', async () => {
    const { agent, id } = await player('archer');
    const promote = () => agent.post('/api/jobs/change').send({ job: 'sharpshooter', from: null, price: 0 });
    await boost(id, { level: 39, jobLevel: 40, jobExp: 0 });
    await promote().expect(422);
    await boost(id, { level: 40, jobLevel: 39 });
    await promote().expect(422);
    await boost(id, { jobLevel: 40 });
    const c = (await promote().expect(200)).body.me.character;
    expect(c).toMatchObject({ level: 40, jobLevel: 41, jobExp: 0, points: 40, skills: { falconBolt: 1 } });
    await promote().expect(409);
  });

  it('applies the old Job 30 bank through level 40 and preserves the remainder for promotion', async () => {
    const { agent, id } = await player('archer');
    await boost(id, { level: 50, jobLevel: 30, jobExp: 33995 });
    const read = async () => (await agent.get('/api/me').expect(200)).body;
    const me = await read();
    expect(me.characters[0].jobLevel).toBe(40);
    expect(me.character).toMatchObject({ jobLevel: 40, jobExp: 22025, points: 39 });
    expect((await read()).character.jobExp).toBe(22025);
    const change = await agent.post('/api/jobs/change').send({ job: 'ranger', from: null, price: 0 }).expect(200);
    expect(change.body.me.character).toMatchObject({ job: 'ranger', jobLevel: 50, jobExp: 540, points: 49 });
  });

  it('allows two 99s at base 100 while still enforcing the point limit', async () => {
    const { agent, id } = await player('archer');
    await boost(id, { level: 100, jobLevel: 50, jobExp: 0, job: 'sharpshooter' });
    const from = (await agent.get('/api/me')).body.character.attrs;
    const train = attrs => agent.post('/api/stats/train').send({ from, attrs });
    const pair = { ...from, dex: 99, agi: 99 };
    await train({ ...pair, luk: 2 }).expect(422);
    const trained = await train(pair).expect(200);
    expect(trained.body.me.character).toMatchObject({ attrs: pair, statPoints: 0 });
  });

  it('applies a stat draft only once, keeps free bonuses and never spends beyond the budget', async () => {
    const { agent, id } = await player();
    const before = { str: 1, agi: 1, int: 1, dex: 1, luk: 1 };
    await boost(id, { level: 9, jobLevel: 12, jobExp: 0 });
    const train = (attrs, from = before) => agent.post('/api/stats/train').send({ attrs, from });
    await train({ ...before, str: 26 }).expect(422);
    await train({ ...before, str: 1.25 }).expect(400);
    await train({ ...before, str: 5, hp: 100 }).expect(400);
    const draft = { ...before, str: 25 };
    const replies = await Promise.all([train(draft), train(draft)]);
    expect(replies.map((r) => r.status).sort()).toEqual([200, 409]);
    const c = (await agent.get('/api/me')).body.character;
    expect(c.attrs).toEqual({ ...draft, vit: 1 });
    expect(c.statPoints).toBe(0);
    expect(c.stats.attrs.str).toBe(27);
    await train(before, draft).expect(422);
    const fresh = await agent.post('/api/stats/reset').send({ price: 0, from: draft }).expect(200);
    expect(fresh.body.me.character).toMatchObject({ attrs: before, statPoints: 24, stats: { attrs: { str: 3 } } });
  });

  it('adds VIT to an existing hero without losing training, persists it and resets it safely', async () => {
    const { agent, id } = await player();
    const old = { str: 5, agi: 1, int: 1, dex: 1, luk: 1 };
    await boost(id, { level: 9, jobLevel: 1, jobExp: 0, attrs: old });
    const current = async () => (await agent.get('/api/me').expect(200)).body.character;
    const before = await current();
    expect(before.attrs).toEqual({ ...old, vit: 1 });
    expect(before.statPoints).toBe(20);
    const train = (vit) => agent.post('/api/stats/train').send({ from: before.attrs, attrs: { ...old, vit } });
    await train(0).expect(400);
    await train(101).expect(400);
    await train(22).expect(422);
    await train(21).expect(200);
    const saved = await current();
    expect(saved.attrs).toEqual({ ...old, vit: 21 });
    expect(saved.statPoints).toBe(0);
    expect(saved.stats.hp).toBeGreaterThan(before.stats.hp);
    expect(saved.stats.def).toBe(before.stats.def + 20);
    await agent.post('/api/stats/reset').send({ price: 0, from: old }).expect(409);
    const reset = await agent.post('/api/stats/reset').send({ price: 0, from: saved.attrs }).expect(200);
    expect(reset.body.me.character).toMatchObject({ attrs: { vit: 1, str: 1 }, statPoints: 24 });
  });

  it('promotes a legacy hero, keeps its keys and points, gates both jobs and charges once per change', async () => {
    const { agent, id } = await player('mage');
    const post = (job, from = null, price = 0) => agent.post('/api/jobs/change').send({ job, from, price });
    const learn = (skillId, from = 0) => agent.post('/api/skills/learn').send({ skillId, from, manual: true });
    const keys = (slots) => agent.post('/api/skills/slots').send({ slots });
    await boost(id, { level: 34, slots: [null, null, 'fireball'], skills: { arcaneBolt: 1, fireball: 5, arcLightning: 5 }, gold: 10000 });
    await post('stormcaller').expect(422);
    await boost(id, { level: 72 });
    await post('holdfast').expect(422);
    await learn('cloudburst').expect(422);
    const replies = await Promise.all([post('stormcaller'), post('stormcaller')]);
    expect(replies.map((r) => r.status).sort()).toEqual([200, 409]);
    const c = (await agent.get('/api/me')).body.character;
    expect(c).toMatchObject({ job: 'stormcaller', freeStats: true, freeSkills: true, skills: { fireball: 5, cloudburst: 1 }, slots: [null, null, 'fireball'], points: 62 });
    expect(c.jobLevel).toBeGreaterThan(50);
    await learn('mirrorCut').expect(422);
    await learn('secondFire').expect(422);
    await learn('threeFires').expect(200);
    await learn('whiteHeat').expect(200);
    await learn('hangingStar').expect(422);
    await learn('lent_fireball').expect(422);
    await learn('lent_shieldBash').expect(200);
    await learn('lent_rend').expect(200);
    await learn('lent_purify').expect(422);
    await keys(['threeFires']).expect(400);
    await keys(['lent_shieldBash', 'lent_rend']).expect(400);
    const slots = ['cloudburst', 'lent_rend', 'fireball'];
    await keys(slots).expect(200);
    await agent.post('/api/skills/keys').send({ index: 2, name: 'Raid' }).expect(200);
    const saved = (await agent.get('/api/me')).body.character;
    expect(saved.keySets[2]).toEqual({ name: 'Raid', slots });
    expect(saved.points).toBe(c.points - 11);
    await post('winterwright', 'stormcaller', 1).expect(409);
    const changed = (await post('winterwright', 'stormcaller', 7200).expect(200)).body.me.character;
    expect(changed).toMatchObject({ gold: 2800, job: 'winterwright', jobLevel: c.jobLevel, slots: [null, 'lent_rend', 'fireball'], skills: { mirrorCut: 1, lent_rend: 5 }, points: c.points - 10 });
    expect(changed.skills.cloudburst).toBeUndefined();
    expect(changed.skills.whiteHeat).toBeUndefined();
    expect(changed.keySets[2].slots).toEqual(changed.slots);
    const reset = (await agent.post('/api/skills/reset').send({ price: 0 }).expect(200)).body.me.character;
    expect(reset).toMatchObject({ freeSkills: false, freeStats: true, skills: { arcaneBolt: 1, fireball: 1, mirrorCut: 1 }, gold: 2800, points: 71 });
  });

  it('lets a promoted hero spend all 70 ranks and guardian points across both jobs', async () => {
    const { agent, id } = await player('mage');
    await boost(id, { level: 99, jobLevel: 70, job: 'stormcaller', progress: { 5: 2 }, freeSkills: true });
    const read = async () => (await agent.get('/api/me').expect(200)).body.character;
    const learn = (skillId, from) => agent.post('/api/skills/learn').send({ skillId, from, manual: true });
    expect(await read()).toMatchObject({ points: 72, skills: { fireball: 1, cloudburst: 1 } });
    await learn('cloudburst', 1).expect(200);
    for (let i = 1; i < 5; i++) await learn('fireball', i).expect(200);
    await learn('whiteHeat', 0).expect(200);
    expect(await read()).toMatchObject({ points: 67, skills: { fireball: 5, cloudburst: 2, whiteHeat: 1 } });
    await learn('threeFires', 0).expect(200);
    await learn('frostNova', 0).expect(200);
    const plan = (await agent.post('/api/skills/suggest').send({ path: 'ruin' }).expect(200)).body;
    expect(plan.outcome.spent).toBe(65);
    expect(plan.me.character.points).toBe(0);
    expect(plan.me.character.skills.whiteHeat).toBeGreaterThan(1);
    expect(plan.me.character.skills.hangingStar).toBeUndefined();
    const reset = (await agent.post('/api/skills/reset').send({ price: 0 }).expect(200)).body;
    expect(reset.outcome.returned).toBe(72);
    expect(reset.me.character.skills).toEqual({ arcaneBolt: 1, fireball: 1, cloudburst: 1 });
    expect((await read()).points).toBe(72);
  });

  it('manual learning asks before changing even a single empty key', async () => {
    const { agent, id } = await player();
    await boost(id, { level: 4, slots: [null, 'shieldBash'] });
    const result = await agent.post('/api/skills/learn').send({ skillId: 'whirlwind', from: 0, manual: true }).expect(200);
    expect(result.body.outcome.slotted).toBe(false);
    expect(result.body.me.character.slots).toEqual([null, 'shieldBash']);
  });
});

it('starts on a database from before fights existed', async () => {
  const { agent, id } = await player();
  await RewardGrant.collection.dropIndexes();
  await RewardGrant.collection.createIndex({ battleId: 1 }, { unique: true });
  await RewardGrant.collection.insertMany([{ battleId: 1 }, { battleId: 2 }]);
  await mongoose.connection.db.collection('battles').insertOne({ open: true });
  await Character.collection.updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $unset: { skill: 1, fightId: 1 } });
  await ensureCollections({ sync: true });
  expect(Object.keys(await RewardGrant.collection.indexInformation())).not.toContain('battleId_1');
  expect((await agent.get('/api/me').expect(200)).body).toMatchObject({ fight: null, character: { skill: { fights: 0, reactionMs: null } } });
  const { fight } = (await agent.post('/api/fights').send({ floorId: 1, difficultyId: 'normal' }).expect(201)).body;
  expect((await agent.get(`/api/fights/${fight.id}`).expect(200)).body.fight).toMatchObject({ status: 'active', result: null });
});
