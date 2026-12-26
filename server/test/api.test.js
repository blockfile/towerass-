import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Rng, enhanceCost, rollItem } from '@ascension/shared';
import { createApp } from '../src/app.js';
import { ensureCollections, startEmbedded } from '../src/db/connect.js';
import { log } from '../src/lib/logger.js';
import { Character, Item, RewardGrant } from '../src/models/index.js';
import { createLive } from '../src/net/live.js';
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

  it('creates heroes with starter gear, unique names and a limit', async () => {
    const { agent, me } = await player('mage');
    expect(me.character.items.filter((i) => i.equipped).map((i) => i.slot).sort()).toEqual(['armor', 'weapon']);
    expect(me.character).toMatchObject({ level: 1, gold: 60, potions: { health: 2, mana: 1 } });
    await agent.post('/api/characters').send({ name: me.character.name.toUpperCase(), classId: 'mage' }).expect(409);
    await agent.post('/api/characters').send({ name: '<b>x</b>', classId: 'mage' }).expect(400);
    await agent.post('/api/characters').send({ name: 'Fine', classId: 'necromancer' }).expect(400);
    const results = await Promise.all(Array.from({ length: 5 }, () => agent.post('/api/characters').send({ name: `B${unique()}`, classId: 'cleric' })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    await agent.post(`/api/characters/${me.character.id}/select`).expect(200);
    const other = await player();
    await other.agent.post(`/api/characters/${me.character.id}/select`).expect(404);
  });
});

describe('inventory and shop', () => {
  it('swaps equipment and updates stats', async () => {
    const { agent, id, me } = await player();
    const armor = await give(id);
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

  it('charges for enhancement, never lowers the item, and refuses a repeated click', async () => {
    const { agent, id } = await player();
    const itemId = await give(id);
    await agent.post('/api/inventory/enhance').send({ itemId, from: 0 }).expect(200);
    await agent.post('/api/inventory/enhance').send({ itemId, from: 0 }).expect(409);
    await Item.updateOne({ _id: itemId }, { enhance: 14 });
    await boost(id, { gold: 1e6, 'materials.resin': 999, 'materials.core': 999 });
    const cost = enhanceCost(await Item.findById(itemId));
    let spent = 0;
    for (let i = 0; i < 20; i++) {
      const { success, enhance } = (await agent.post('/api/inventory/enhance').send({ itemId, from: 14 }).expect(200)).body.outcome;
      spent += cost.gold;
      expect(enhance).toBe(success ? 15 : 14);
      if (success) break;
    }
    expect((await Item.findById(itemId)).enhance).toBe(15);
    expect((await Character.findById(id)).gold).toBe(1e6 - spent);
    expect((await agent.post('/api/inventory/enhance').send({ itemId, from: 15 }).expect(422)).body.error.code).toBe('max_enhance');
  });

  it('never overspends under simultaneous purchases', async () => {
    const { agent, id } = await player();
    await boost(id, { gold: 50 });
    const replies = await Promise.all(Array.from({ length: 6 }, () => agent.post('/api/shop/buy').send({ sku: 'potion:health' })));
    expect(replies.filter((r) => r.status === 200)).toHaveLength(2);
    expect(await Character.findById(id)).toMatchObject({ gold: 6 });
    await agent.post('/api/shop/buy').send({ sku: 'material:core' }).expect(404);
    await agent.post('/api/shop/buy').send({ sku: 'potion:health', quantity: -5 }).expect(400);
  });

  it('sells gear to the bag', async () => {
    const { agent, id } = await player('assassin');
    await boost(id, { gold: 500 });
    const { me } = (await agent.post('/api/shop/buy').send({ sku: 'gear:en.daggers' }).expect(200)).body;
    expect(me.character.items.find((i) => i.rarity === 'uncommon')).toMatchObject({ templateId: 'en.daggers', equipped: false });
    await agent.post('/api/shop/buy').send({ sku: 'gear:en.staff' }).expect(404);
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
