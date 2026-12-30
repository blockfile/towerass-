import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cardCapacity, skillAt, socketCost, spellTiming } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { Item } from '../src/models/index.js';
import { startFight, voidFight } from '../src/services/fights.js';
import { boost, database, serve } from './support/harness.js';
import { cast, run } from './support/arena.js';

describe('choosing spell ranks and expanding weapons', () => {
  let stopDb, server;
  beforeAll(async () => {
    stopDb = await database();
    server = await serve();
  });
  afterAll(async () => {
    await server?.stop();
    await stopDb?.();
  });
  const mage = () => server.player({ classId: 'mage', level: 70, jobLevel: 40, freeSkills: true,
    skills: { fireball: 9, arcaneBolt: 1, cataclysm: 10, kindling: 3, lent_judgement: 5 },
    slots: ['cataclysm', 'fireball', 'lent_judgement'] });
  const post = (p, path, input) => p.call('POST', path, input);
  const choose = (p, skillId, level) => post(p, '/skills/rank', { skillId, level });
  const fight = p => startFight({ characterIds: [p.id], leaderId: p.id, floorId: 1, difficultyId: 'normal' });
  const add = (p, itemId, capacity) => post(p, '/inventory/socket', { itemId, capacity });

  it('grants Call back from a socketed weapon, preserves saved keys and never spends points or learns it', async () => {
    const p = await mage();
    const before = (await p.me()).character;
    const weapon = before.items.find(i => i.slot === 'weapon' && i.equipped);
    const set = slots => post(p, '/skills/slots', { slots });
    const slots = [...before.slots, null, 'callBack'];
    expect((await set(slots)).status).toBe(400);
    await Item.updateOne({ _id: weapon.id }, { $set: { cards: ['usher'] } });
    expect((await set(slots)).status).toBe(200);
    expect((await set([...slots, 'callBack'])).status).toBe(400);
    expect((await choose(p, 'callBack', 2)).status).toBe(422);
    expect((await post(p, '/skills/keys', { name: 'Rescue', index: 0 })).status).toBe(200);
    const current = (await p.me()).character;
    expect(current).toMatchObject({ slots, grantedSkill: 'callBack', points: before.points });
    expect(current.skills).toEqual(before.skills);
    expect(current.keySets[0].slots).toEqual(slots);
    const setup = await fight(p);
    const room = new Fight(setup);
    expect(room.view(p.id).me.levels.callBack).toBe(1);
    expect(room.view(p.id).me.keys.slice(1)).toEqual(slots);
    await voidFight(setup.id, 'aborted');

    // A reserve weapon can keep its slot, but only grants the cast when drawn.
    await boost(p.id, { itemKeys: [{ name: 'Rescue', ids: [weapon.id] }] });
    await Item.updateOne({ _id: weapon.id }, { $set: { equipped: false } });
    expect((await p.me()).character.slots).toEqual(slots);
    const reserve = await fight(p);
    const swapped = new Fight({ ...reserve, day: undefined });
    const holder = swapped.heroes[0];
    expect(holder.keys).toEqual(slots);
    expect(swapped.usable(holder, 'callBack')).toBe(false);
    run(swapped, 1.7);
    swapped.input(p.id, { t: 'item', index: 0 });
    expect(swapped.usable(holder, 'callBack')).toBe(true);
    await voidFight(reserve.id, 'aborted');

    await Item.updateOne({ _id: weapon.id }, { $set: { cards: [] } });
    const removed = (await p.me()).character;
    expect(removed.grantedSkill).toBeUndefined();
    expect(removed.slots).toEqual(before.slots);
    expect(removed.keySets[0].slots).toEqual(before.slots);
    expect((await set(slots)).status).toBe(400);
  });

  it('keeps learned levels and points, restores saved sets, auto-upgrades max and discards stale ranks', async () => {
    const p = await mage();
    const before = (await p.me()).character;
    expect((await choose(p, 'cataclysm', 2)).status).toBe(200);
    expect((await choose(p, 'lent_judgement', 1)).status).toBe(200);
    const expected = { cataclysm: 2, lent_judgement: 1 };
    const c = (await p.me()).character;
    expect(c.castRanks).toEqual(expected);
    expect(c.skills).toEqual(before.skills);
    expect(c.points).toBe(before.points);
    expect((await post(p, '/skills/keys', { name: 'Quick', index: 1 })).status).toBe(200);
    await post(p, '/skills/slots', { slots: [null, 'cataclysm'] });
    expect((await p.me()).character.castRanks).toEqual(expected);
    await choose(p, 'cataclysm', 10);
    const set = (await p.me()).character.keySets[1];
    expect(set.castRanks).toEqual(expected);
    expect((await post(p, '/skills/slots', set)).body.me.character.castRanks).toEqual(expected);
    await choose(p, 'fireball', 9);
    const raised = await post(p, '/skills/learn', { skillId: 'fireball', from: 9 });
    expect(raised.body.me.character.skills.fireball).toBe(10);
    expect(raised.body.me.character.castRanks).toEqual(expected);
    const reset = await post(p, '/skills/reset', { price: 0 });
    expect(reset.body.me.character.castRanks).toEqual({});
    expect(reset.body.me.character.keySets[1].castRanks).toEqual({});
  });

  it('rejects ranks outside learned spells, including invalid saved sets', async () => {
    const p = await mage();
    for (const [id, level] of [['fireball', 10], ['starfall', 1], ['kindling', 1], ['arcaneBolt', 1], ['lent_judgement', 6]]) {
      expect((await choose(p, id, level)).status).toBe(422);
    }
    for (const n of [0, -1, 1.5]) expect((await choose(p, 'fireball', n)).status).toBe(400);
    for (const castRanks of [{ fireball: 10 }, { cataclysm: 2 }]) {
      expect((await post(p, '/skills/slots', { slots: ['fireball'], castRanks })).status).toBe(422);
    }
    expect((await p.me()).character.castRanks).toEqual({});
  });

  it('uses the equipped rank for damage, milestones, release and reconnect, and refuses mid-fight changes', async () => {
    const p = await mage();
    await choose(p, 'cataclysm', 3);
    const setup = await fight(p);
    const room = new Fight({ ...setup, day: undefined });
    const h = room.heroes[0];
    expect(room.view(p.id).me.levels.cataclysm).toBe(3);
    run(room, 1.7);
    cast(room, h, 'cataclysm');
    const skill = h.casting.job.skill;
    expect(skill.level).toBe(3);
    expect(skill.leaves).toBeFalsy();
    expect(skill.power).toBeLessThan(skillAt('cataclysm', 10).power * 1.1);
    expect(h.casting.event.hit - h.casting.event.at).toBeCloseTo(spellTiming(skillAt('cataclysm', 3), h.stats).wind, 2);
    expect((await choose(p, 'cataclysm', 1)).status).toBe(409);
    await voidFight(setup.id, 'aborted');
    expect((await p.me()).character.skills.cataclysm).toBe(10);
  });

  it('locks the displayed socket count, charges exact materials once and preserves cards and enhancement', async () => {
    const p = await mage();
    await boost(p.id, { gold: 10000, materials: { core: 4, ember: 40, resin: 20 }, cards: { lastLantern: 2, gatekeeper: 1 } });
    const item = (await p.me()).character.items.find(i => i.slot === 'weapon');
    await Item.updateOne({ _id: item.id }, { $set: { templateId: 'f1.staff', enhance: 6 } });
    const insert = (cardId, from) => post(p, '/cards/insert', { itemId: item.id, cardId, from });
    expect((await insert('lastLantern', 0)).status).toBe(200);
    const both = await Promise.all([add(p, item.id, 1), add(p, item.id, 1)]);
    expect(both.map(r => r.status).sort()).toEqual([200, 409]);
    expect((await insert('lastLantern', 1)).status).toBe(200);
    const result = await add(p, item.id, 2);
    expect(result.status).toBe(200);
    expect((await insert('gatekeeper', 2)).status).toBe(200);
    expect((await add(p, item.id, 3)).status).toBe(422);
    const c = (await p.me()).character;
    const staff = c.items.find(i => i.id === item.id);
    expect(cardCapacity(staff)).toBe(3);
    expect(socketCost(staff)).toBeNull();
    expect(staff).toMatchObject({ extraSockets: 2, enhance: 6, cards: ['lastLantern', 'lastLantern', 'gatekeeper'] });
    expect(c.gold).toBe(10000 - 1000 - 35 * item.level);
    expect(c.materials).toMatchObject({ core: 2, ember: 28, resin: 12 });
    const setup = await fight(p);
    expect(setup.heroes[0].stats.cards).toMatchObject({ lastLantern: 16, gatekeeper: 5 });
    expect((await add(p, item.id, 3)).status).toBe(409);
    await voidFight(setup.id, 'aborted');
  });

  it('rejects armor, listed weapons, missing materials and other heroes’ gear without debiting anyone', async () => {
    const p = await mage();
    const other = await mage();
    await boost(p.id, { gold: 9000, materials: { ember: 0 } });
    const { items } = (await p.me()).character;
    const { id } = items.find(i => i.slot === 'weapon');
    expect((await add(p, items.find(i => i.slot === 'armor').id, 1)).status).toBe(422);
    await Item.updateOne({ _id: id }, { $set: { templateId: 'f1.staff', slot: 'weapon', tradeStatus: 'listed' } });
    expect((await add(p, id, 1)).body.error.code).toBe('listed');
    await Item.updateOne({ _id: id }, { $set: { tradeStatus: 'tradable' } });
    expect((await add(other, id, 1)).status).toBe(404);
    expect((await add(p, id, 1)).body.error.code).toBe('no_materials');
    expect((await p.me()).character.gold).toBe(9000);
    expect(cardCapacity(await Item.findById(id))).toBe(1);
  });
});
