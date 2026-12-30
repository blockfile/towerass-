import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Rng, cardRemovalCost, makeItem } from '@ascension/shared';
import { Fight as Battle } from '../src/game/fight.js';
import { rollRewards } from '../src/game/loot.js';
import { Character, Fight, Item, RewardGrant } from '../src/models/index.js';
import { recoverFight, settleFight, startFight, voidFight } from '../src/services/fights.js';
import { removeSocket } from '../src/services/inventory.js';
import { hero, run } from './support/arena.js';
import { boost, database, serve } from './support/harness.js';

const floor = { floorId: 1, difficultyId: 'normal' };
const defeated = ['cellarRat', 'coldCandle', 'gatekeeper'];

describe('personal card rolls', () => {
  it('counts every original labyrinth enemy once, across rooms, excluding reinforcements', () => {
    const fight = new Battle({ ...floor, heroes: [hero(0)], seed: 78, day: 20431 });
    run(fight, 1.7);
    const kills = [];
    for (let i = 0; i < fight.lab.need; i++) {
      fight.enter({ room: 0, list: [] });
      for (const foe of fight.foes.filter((f) => !f.dead)) {
        kills.push(foe.enemyId);
        fight.kill(foe);
        fight.kill(foe);
      }
      run(fight, 0.1);
    }
    expect(kills.length).toBeGreaterThan(2);
    fight.enter({ room: 0, list: [] });
    run(fight, 2);
    fight.release({ step: { summon: 2 }, foe: fight.boss });
    fight.kill(fight.foes.at(-1));
    fight.kill(fight.boss);
    expect(fight.result.defeated).toEqual([...kills, 'gatekeeper']);
  });

  it('a stair rematch only counts its actual boss', () => {
    const fight = new Battle({ ...floor, heroes: [hero(0)], seed: 78, day: 20431, from: 'stair' });
    run(fight, 3.5);
    fight.kill(fight.boss);
    expect(fight.result.defeated).toEqual(['gatekeeper']);
  });

  it('rolls each copy independently without changing equipment rolls, and never on a loss', () => {
    const args = { ...floor, hero: hero(0), performance: { score: 1 }, won: true, progress: 1, firstClear: true, seed: 3891 };
    // This seed drops only the second monster card, even with two identical monsters.
    const result = rollRewards({ ...args, defeated: ['cellarRat', 'cellarRat', 'gatekeeper'] });
    expect(result.cards).toEqual(['cellarRat']);
    expect({ ...result, cards: [] }).toEqual(rollRewards(args));
    expect(rollRewards({ ...args, defeated }).cards).toEqual(['coldCandle']);
    expect(rollRewards({ ...args, defeated, won: false }).cards).toEqual([]);
  });

  it('upgrades only the starred kill and keeps the other personal rolls in order', () => {
    // The first draw is 0.13378%, between the ordinary and leader rates.
    const args = { ...floor, hero: hero(0), performance: { score: 1 }, won: true, progress: 1, seed: 70 };
    const leader = { enemyId: 'cellarRat', rareLeader: true };
    const win = { ...args, defeated: [leader, 'cellarRat', 'gatekeeper'] };
    const normal = rollRewards({ ...args, defeated: ['cellarRat', 'cellarRat', 'gatekeeper'] });
    expect(normal.cards).toEqual([]);
    expect(rollRewards(win)).toEqual({ ...normal, cards: ['cellarRat'] });
    expect(rollRewards({ ...args, defeated: ['cellarRat', leader, 'gatekeeper'] })).toEqual(normal);
    expect(rollRewards({ ...win, won: false }).cards).toEqual([]);
  });
});

describe('card settlement and inventory', () => {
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

  const begin = (...players) => startFight({ ...floor, characterIds: players.map((p) => p.id), leaderId: players[0].id });
  const give = async (p, templateId = 'f3.sword') => String((await Item.create({
    ...makeItem({ templateId, rarity: 'rare', level: 3 }), characterId: p.id, source: { kind: 'drop' },
  }))._id);
  const insert = (p, itemId, cardId, from) => p.call('POST', '/cards/insert', { itemId, cardId, from });
  const remove = (p, itemId, cardId, index, from) => p.call('POST', '/cards/remove', { itemId, cardId, index, from });

  it('preserves the leader roll through settlement recovery and grants it only once', async () => {
    const p = await s.player();
    const { id } = await begin(p);
    const outcome = { won: true, progress: 1, duration: 20,
      defeated: [{ enemyId: 'cellarRat', rareLeader: true }, 'cellarRat', 'gatekeeper'],
      heroes: [{ characterId: p.id, part: 1, performance: { score: 1 } }] };
    await Fight.updateOne({ _id: id }, { $set: { status: 'settling', outcome, 'members.0.seed': 70 } });
    await recoverFight(id, { roll: rollRewards });
    const result = await settleFight(id, outcome, { roll: rollRewards });
    expect(result[p.id].cards).toEqual(['cellarRat']);
    expect((await p.me()).character.cards).toEqual({ cellarRat: 1 });
  });

  it('persists per-hero rolls once across recovery and retry, excluding idle heroes and forfeits', async () => {
    const players = await Promise.all(Array.from({ length: 4 }, () => s.player()));
    const { id } = await begin(...players);
    const heroes = players.map((p, i) => ({ characterId: p.id, part: i === 2 ? 0.05 : 1, forfeited: i === 3, performance: { score: 1 } }));
    const outcome = { won: true, defeated, progress: 1, duration: 20, heroes };
    await Fight.updateOne({ _id: id }, { $set: {
      status: 'settling', outcome, 'members.0.seed': 881, 'members.1.seed': 2504, 'members.2.seed': 881, 'members.3.seed': 881,
    } });
    await recoverFight(id, { roll: rollRewards });
    const result = await settleFight(id, outcome, { roll: rollRewards });
    for (const [i, p] of players.entries()) {
      const cards = [['gatekeeper'], ['cellarRat'], [], []][i];
      expect(result[p.id].cards).toEqual(cards);
      expect((await p.me()).character).toMatchObject({ cardAlbum: cards, runs: 1 });
      expect((await p.me()).character.cards).toEqual(cards.length ? { [cards[0]]: 1 } : {});
      expect((await RewardGrant.findOne({ characterId: p.id })).cards).toEqual(cards);
    }
  });

  it('checks copy and slot limits, charges once for a repeated click, and keeps sockets packed', async () => {
    const p = await s.player({ cards: { gatekeeper: 4, cellarRat: 1 }, cardAlbum: ['gatekeeper', 'cellarRat'], gold: 500, 'materials.core': 2 });
    const id = await give(p);
    expect((await insert(p, id, 'gatekeeper', 0)).status).toBe(200);
    expect((await insert(p, id, 'gatekeeper', 1)).status).toBe(200);
    expect((await insert(p, id, 'gatekeeper', 2)).body.error.code).toBe('card_limit');
    expect((await insert(p, id, 'cellarRat', 2)).status).toBe(200);
    expect((await insert(p, id, 'gatekeeper')).body.error.code).toBe('card_full');
    expect((await remove(p, id, 'cellarRat', 1)).status).toBe(409);
    const pair = await Promise.all([remove(p, id, 'gatekeeper', 0, 3), remove(p, id, 'gatekeeper', 0, 3)]);
    expect(pair.map((r) => r.status).sort()).toEqual([200, 409]);
    const c = (await p.me()).character;
    const item = c.items.find((i) => i.id === id);
    const fee = cardRemovalCost(item);
    expect(item.cards).toEqual(['gatekeeper', 'cellarRat']);
    expect(c.cards).toEqual({ gatekeeper: 3 });
    expect(c.cardAlbum).toEqual(['gatekeeper', 'cellarRat']);
    expect(c.gold).toBe(500 - fee.gold);
    expect(c.materials.core).toBe(2 - fee.core);
  });

  it('guards ownership, input, card availability, market locks, and removal funds', async () => {
    const p = await s.player({ cards: { gatekeeper: 1 }, gold: 0 });
    const id = await give(p);
    expect((await insert(await s.player(), id, 'gatekeeper')).status).toBe(404);
    expect((await insert(p, id, '__proto__')).status).toBe(400);
    expect((await insert(p, id, 'coldCandle')).body.error.code).toBe('card_slot');
    expect((await insert(p, id, 'cellarRat')).body.error.code).toBe('no_card');
    await Item.updateOne({ _id: id }, { tradeStatus: 'listed' });
    expect((await insert(p, id, 'gatekeeper')).body.error.code).toBe('listed');
    await Item.updateOne({ _id: id }, { tradeStatus: 'tradable' });
    const results = await Promise.all([insert(p, id, 'gatekeeper'), insert(p, id, 'gatekeeper')]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 422]);
    expect((await remove(p, id, 'gatekeeper', -1)).status).toBe(400);
    expect((await remove(p, id, 'gatekeeper', 0)).body.error.code).toBe('no_gold');
    await boost(p.id, { gold: 500 });
    expect((await remove(p, id, 'gatekeeper', 0)).body.error.code).toBe('no_materials');
    expect((await Item.findById(id)).cards).toEqual(['gatekeeper']);
    expect(await Character.findById(p.id).lean()).toMatchObject({ gold: 500, cards: {} });
  });

  it('never destroys sockets at the forge or through bulk sales', async () => {
    const p = await s.player({ cards: { gatekeeper: 1 }, gold: 500, 'materials.ember': 4, 'materials.core': 1 });
    const itemId = await give(p);
    const other = await give(p);
    expect((await insert(p, itemId, 'gatekeeper')).status).toBe(200);
    expect((await p.call('POST', '/inventory/enhance', { itemId, from: 0 })).status).toBe(200);
    expect(await Item.findById(itemId).lean()).toMatchObject({ enhance: 1, cards: ['gatekeeper'] });
    const dispose = (mode) => p.call('POST', '/inventory/dispose', { mode, itemIds: [other, itemId] });
    expect((await dispose('sell')).body.error.code).toBe('socketed');
    expect((await remove(p, itemId, 'gatekeeper', 0)).status).toBe(200);
    expect((await dispose('sell')).status).toBe(200);
    expect((await p.me()).character.cards).toEqual({ gatekeeper: 1 });
  });

  it('preserves every socket through a crack and break, and still allows extraction', async () => {
    const p = await s.player({ progress: { 1: 1 }, gold: 1000, 'materials.core': 3, 'materials.resin': 8, cards: { gatekeeper: 2, cellarRat: 1 } });
    const itemId = await give(p);
    const cards = ['gatekeeper', 'cellarRat', 'gatekeeper'];
    for (const card of cards) expect((await insert(p, itemId, card)).status).toBe(200);
    await Item.updateOne({ _id: itemId }, { enhance: 7 });
    const next = vi.spyOn(Rng.prototype, 'next').mockReturnValue(0.999);
    try {
      const forge = (from, flaw) => p.call('POST', '/inventory/enhance', { itemId, from, flaw });
      expect((await forge(7)).body.outcome).toMatchObject({ result: 'back', flaw: 'cracked', enhance: 6 });
      expect((await Item.findById(itemId)).cards).toEqual(cards);
      expect((await forge(6, 'cracked')).body.outcome).toMatchObject({ result: 'break', flaw: 'broken' });
      expect((await Item.findById(itemId)).cards).toEqual(cards);
    } finally {
      next.mockRestore();
    }
    const list = () => p.call('POST', '/market/list', { itemId, price: 20 });
    expect((await list()).body.error.code).toBe('socketed');
    for (const card of cards) expect((await remove(p, itemId, card, 0)).status).toBe(200);
    expect((await p.me()).character.cards).toEqual({ gatekeeper: 2, cellarRat: 1 });
    expect((await list()).body.outcome.listing.item).toMatchObject({ cards: [], flaw: 'broken' });
  });

  it('rolls back the entire fee and card transfer if the item write fails', async () => {
    const p = await s.player({ gold: 200, 'materials.core': 1, cards: { gatekeeper: 1 }, cardAlbum: ['gatekeeper'] });
    const itemId = await give(p);
    expect((await insert(p, itemId, 'gatekeeper')).status).toBe(200);
    const before = await Character.findById(p.id).lean();
    const write = vi.spyOn(Item.prototype, 'save').mockRejectedValueOnce(new Error('failed write'));
    try {
      await expect(removeSocket(p.id, { itemId, cardId: 'gatekeeper', index: 0 })).rejects.toThrow('failed write');
    } finally {
      write.mockRestore();
    }
    expect(await Character.findById(p.id).lean()).toEqual(before);
    expect((await Item.findById(itemId)).cards).toEqual(['gatekeeper']);
  });

  it('serializes a socket insertion racing to list the same item', async () => {
    const p = await s.player({ progress: { 1: 1 }, cards: { gatekeeper: 1 }, cardAlbum: ['gatekeeper'] });
    const itemId = await give(p);
    const [socket, list] = await Promise.all([
      insert(p, itemId, 'gatekeeper'), p.call('POST', '/market/list', { itemId, price: 20 }),
    ]);
    expect([socket.status, list.status].sort()).toEqual([200, 422]);
    const socketed = socket.status === 200;
    expect((socketed ? list : socket).body.error.code).toBe(socketed ? 'socketed' : 'listed');
    expect((await p.me()).character.cards).toEqual(socketed ? {} : { gatekeeper: 1 });
    expect(await Item.findById(itemId).lean()).toMatchObject({
      cards: socketed ? ['gatekeeper'] : [], tradeStatus: socketed ? 'tradable' : 'listed',
    });
  });

  it('accepts legacy items, exports equipped cards for combat and locks both operations in a fight', async () => {
    const p = await s.player();
    await Character.updateOne({ _id: p.id }, { $unset: { cards: 1, cardAlbum: 1 } });
    await Item.updateMany({ characterId: p.id }, { $unset: { cards: 1 } });
    const c = (await p.me()).character;
    expect(c).toMatchObject({ cards: {}, cardAlbum: [] });
    const weapon = c.items.find((i) => i.slot === 'weapon');
    expect(weapon.cards).toEqual([]);
    await boost(p.id, { cards: { gatekeeper: 1 } });
    expect((await insert(p, weapon.id, 'gatekeeper')).status).toBe(200);
    const { id, heroes } = await begin(p);
    expect(heroes[0].gear.find((i) => i.templateId === weapon.templateId).cards).toEqual(['gatekeeper']);
    expect((await insert(p, weapon.id, 'gatekeeper')).body.error.code).toBe('in_fight');
    expect((await remove(p, weapon.id, 'gatekeeper', 0)).body.error.code).toBe('in_fight');
    expect((await voidFight(id, 'aborted'))[p.id].cards).toEqual([]);
  });
});
