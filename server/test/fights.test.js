import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { INVENTORY_LIMIT, Rng, heroStats, rollItem } from '@ascension/shared';
import { rollRewards } from '../src/game/loot.js';
import { Character, Fight, Item, RewardGrant } from '../src/models/index.js';
import { heroSummary, persistently, recoverFights, settleFight, settleHero, startFight, voidFight } from '../src/services/fights.js';
import { fakeRoll } from './support/fakeFight.js';
import { boost, database, hero, serve } from './support/harness.js';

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

const begin = async (...players) => (await startFight({ characterIds: players.map((p) => p.id), leaderId: players[0].id, floorId: 1, difficultyId: 'normal' })).id;
const outcome = (won, ...players) => ({
  won,
  progress: won ? 1 : 0.4,
  duration: 30,
  heroes: players.map((p) => ({
    characterId: p.id, alive: true, potionsUsed: { health: 1, mana: 0 }, performance: { score: 70, grade: 'B' },
    skill: { reactionMs: 400, samples: 2, bestReactionMs: 350, perfectDodges: 1, dodges: 1, parries: 0, hits: 3 }, tally: { damage: 1, healing: 0, taken: 1 },
  })),
});
const pay = { roll: fakeRoll };
const ring = rollItem(new Rng(2), { templateId: 'en.ring', rarity: 'common', level: 1 });
const fill = (p, n) => Item.insertMany(Array.from({ length: n }, () => ({ ...ring, characterId: p.id })));
const bagSize = (p) => Item.countDocuments({ characterId: p.id, equipped: false });

describe('settlement', () => {
  it('checks every hero for a real clear before farming and rolls back a rejected launch', async () => {
    const a = await s.player({ progress: { 1:1 } });
    const b = await s.player({ progress: { allFloorsUnlocked:true } });
    const party = { characterIds:[a.id,b.id], leaderId:a.id, floorId:1, difficultyId:'normal' };
    await expect(startFight({...party, quick:true})).rejects.toMatchObject({ code:'first_visit' });
    const full = await startFight(party);
    expect(full.explore).toBe(true);
    await voidFight(full.id, 'aborted');
    const short = await startFight({...party, characterIds:[a.id], quick:true});
    expect(short.explore).toBe(false);
    await voidFight(short.id, 'aborted');
  });

  it('keeps full access on the granted hero without marking skipped floors or party members as cleared', async () => {
    const progress = { 1: 1, allFloorsUnlocked: true };
    const a = await s.player({ level: 100, progress });
    const b = await s.player({ level: 100 });
    const party = { characterIds: [a.id, b.id], floorId: 100, difficultyId: 'legendary' };
    await expect(startFight({ ...party, leaderId: b.id })).rejects.toMatchObject({ code: 'locked' });
    expect((await a.me()).character.progress).toEqual(progress);
    const { id, heroes } = await startFight({ ...party, leaderId: a.id });
    expect(heroes.map(h => h.floorCleared)).toEqual([false, false]);
    const result = await settleFight(id, outcome(true, a, b), pay);
    expect(result[a.id]).toMatchObject({ firstClear: true, progressed: true });
    expect(result[b.id]).toMatchObject({ firstClear: false, progressed: false });
    expect((await hero(a.id)).progress).toEqual({ ...progress, 100: 5 });
    expect((await hero(b.id)).progress).toEqual({});
    const next = await startFight({ ...party, leaderId: a.id });
    expect(next.heroes.map(h => h.floorCleared)).toEqual([true, false]);
    await voidFight(next.id, 'aborted');
    const solo = await a.solo(81, 'normal');
    await voidFight(solo, 'aborted');
  });

  it('admits the same party to the stair only after a recent defeat there, until victory', async () => {
    const [a, b] = await Promise.all([s.player(), s.player()]);
    const retry = (stair, ids = [b.id, a.id]) => startFight({ stair, characterIds: ids, leaderId: ids[0], floorId: 1, difficultyId: 'normal' });
    const early = await begin(a, b);
    await settleFight(early, outcome(false, a, b), pay);
    await expect(retry(early)).rejects.toMatchObject({ code: 'stair_closed' });
    const stair = await begin(a, b);
    const loss = outcome(false, a, b);
    for (const h of loss.heroes) h.reachedBoss = true;
    await settleFight(stair, loss, pay);
    await expect(retry(stair, [a.id])).rejects.toMatchObject({ code: 'stair_closed' });
    await Fight.updateOne({ _id: stair }, { $set: { endedAt: new Date(Date.now() - 31 * 60000) } });
    await expect(retry(stair)).rejects.toMatchObject({ code: 'stair_closed' });
    await Fight.updateOne({ _id: stair }, { $set: { endedAt: new Date() } });
    const revived = await retry(stair);
    expect(revived.from).toBe('stair');
    await settleFight(revived.id, outcome(true, b, a), pay);
    await expect(retry(stair)).rejects.toMatchObject({ code: 'stair_closed' });
  });
  it('pays once however often and however simultaneously it is asked', async () => {
    const [a, b] = await Promise.all([s.player(), s.player()]);
    const id = await begin(a, b);
    const all = await Promise.all(Array.from({ length: 6 }, () => settleFight(id, outcome(true, a, b), pay)));
    await settleFight(id, outcome(false, a, b), pay);
    for (const r of all) expect(r).toEqual(all[0]);
    expect(await RewardGrant.countDocuments({ fightId: id })).toBe(2);
    for (const p of [a, b]) expect(await hero(p.id)).toMatchObject({ gold: 160, runs: 1, wins: 1, fightId: null, potions: { health: 1, mana: 1 }, skill: { fights: 1 } });
    expect(await Fight.findById(id).lean()).toMatchObject({ status: 'won', outcome: null });
  });

  it('continues where a failure stopped it', async () => {
    const [a, b] = await Promise.all([s.player(), s.player()]);
    const id = await begin(a, b);
    let calls = 0;
    const roll = (x) => {
      calls += 1;
      if (calls === 2) throw new Error('the database went away');
      return fakeRoll(x);
    };
    await persistently(() => settleFight(id, outcome(true, a, b), { roll }), { tries: 3, delay: 1 });
    expect(calls).toBe(3);
    for (const p of [a, b]) expect(await hero(p.id)).toMatchObject({ gold: 160, runs: 1 });
  });

  it('pays for taking part: little for little, and nothing for standing by', async () => {
    const [a, b, c] = await Promise.all([s.player(), s.player(), s.player()]);
    const id = await begin(a, b, c);
    const o = outcome(true, a, b, c);
    [1, 0.5, 0.05].forEach((part, i) => { o.heroes[i].part = part; });
    const r = await settleFight(id, o, { roll: rollRewards });
    expect(r[a.id]).toMatchObject({ part: 1, firstClear: true, progressed: true });
    expect(r[b.id]).toMatchObject({ part: 0.5, firstClear: true, items: expect.any(Array) });
    expect(r[b.id].gold / r[a.id].gold).toBeGreaterThan(0.4);
    expect(r[b.id].gold / r[a.id].gold).toBeLessThan(0.6);
    expect(r[c.id]).toMatchObject({ part: 0, exp: 0, gold: 0, materials: {}, items: [], firstClear: false, firstClearBonus: null });
    expect(await hero(c.id)).toMatchObject({ gold: 60, exp: 0, level: 1, progress: {}, runs: 1, fightId: null });
    expect((await hero(b.id)).progress).toEqual({ 1: 1 });
  });

  it('reserves up to 15 of each draught per hero and returns only unused bottles', async () => {
    const a = await s.player({ potions: { health: 20, mana: 18, fullMana: 19 } });
    const b = await s.player({ potions: { health: 4, mana: 15 } });
    const fight = await startFight({ characterIds: [a.id, b.id], leaderId: a.id, floorId: 1, difficultyId: 'normal' });
    const brought = Object.fromEntries(fight.heroes.map(h => [h.characterId, h.potions]));
    expect(brought[a.id]).toEqual({ health: 15, mana: 15, fullMana: 15 });
    expect(brought[b.id]).toEqual({ health: 4, mana: 15, fullMana: 0 });
    expect((await hero(a.id)).potions).toMatchObject({ health: 5, mana: 3, fullMana: 4 });
    expect((await hero(b.id)).potions).toMatchObject({ health: 0, mana: 0 });
    const result = outcome(false, a, b);
    result.heroes[0].potionsUsed = { health: 15, mana: 7, fullMana: 2 };
    result.heroes[1].potionsUsed = { health: 1, mana: 15 };
    await settleFight(fight.id, result, pay);
    expect((await hero(a.id)).potions).toMatchObject({ health: 5, mana: 11, fullMana: 17 });
    expect((await hero(b.id)).potions).toMatchObject({ health: 3, mana: 0 });
  });

  it('never returns more potions than were taken, nor takes more', async () => {
    const p = await s.player({ potions: { health: 3, mana: 2 } });
    const id = await begin(p);
    expect((await hero(p.id)).potions).toMatchObject({ health: 0, mana: 0 });
    const o = outcome(true, p);
    o.heroes[0].potionsUsed = { health: 99, mana: -5 };
    await settleFight(id, o, pay);
    expect((await hero(p.id)).potions).toMatchObject({ health: 0, mana: 2 });
  });

  it('averages reactions over every sample and keeps the best', async () => {
    const p = await s.player();
    const run = async (skill) => {
      const o = outcome(true, p);
      Object.assign(o.heroes[0].skill, skill);
      await settleFight(await begin(p), o, pay);
    };
    expect((await p.me()).character.skill).toEqual({ fights: 0, reactionMs: null, bestReactionMs: null, perfectDodges: 0, parries: 0 });
    await run({ reactionMs: 400, samples: 1, bestReactionMs: 400 });
    await run({ reactionMs: 200, samples: 3, bestReactionMs: 180 });
    await run({ reactionMs: null, samples: 0, bestReactionMs: null });
    expect((await p.me()).character.skill).toEqual({ fights: 3, reactionMs: 250, bestReactionMs: 180, perfectDodges: 3, parries: 0 });
  });

  it('puts every drop in the bag, even past its limit', async () => {
    const p = await s.player();
    await fill(p, INVENTORY_LIMIT - 1);
    const relic = rollItem(new Rng(3), { templateId: 'b.gatekeeper', rarity: 'legendary', level: 1 });
    const roll = (x) => ({ ...fakeRoll(x), items: [ring, ring, relic] });
    const id = await begin(p);
    const result = (await settleFight(id, outcome(true, p), { roll }))[p.id];
    expect(result.items.map((i) => i.rarity)).toEqual(['common', 'common', 'legendary']);
    expect(await bagSize(p)).toBe(INVENTORY_LIMIT + 2);
    expect((await hero(p.id)).materials).toMatchObject({ ember: 3, resin: 0, core: 0 });
    expect(String((await Item.findById(result.items[2].id)).source.fightId)).toBe(id);
  });

  it('lets nobody into a fight with a full bag', async () => {
    const [a, b] = await Promise.all([s.player(), s.player()]);
    await fill(b, INVENTORY_LIMIT);
    await expect(begin(b)).rejects.toMatchObject({ status: 409, code: 'bag_full', message: expect.stringContaining('Your bag is full') });
    await expect(begin(a, b)).rejects.toMatchObject({ status: 409, code: 'bag_full', message: expect.stringContaining(b.name) });
    for (const p of [a, b]) expect(await hero(p.id)).toMatchObject({ fightId: null, potions: { health: 2, mana: 1 } });
    const { _id } = await Item.findOne({ characterId: b.id, equipped: false });
    expect((await b.call('POST', '/inventory/dispose', { itemIds: [String(_id)], mode: 'sell' })).status).toBe(200);
    await voidFight(await begin(a, b), 'aborted');
  });

  it('adds nothing to a bag that is past its limit', async () => {
    const p = await s.player({ gold: 5000 });
    await fill(p, INVENTORY_LIMIT + 3);
    const { items } = (await p.me()).character;
    const refused = async (path, input) => expect((await p.call('POST', path, input)).body.error?.code).toBe('bag_full');
    expect((await p.call('POST', '/shop/buy', { sku: 'gear:en.ring' })).status).toBe(410);
    await refused('/inventory/unequip', { itemId: items.find((i) => i.equipped).id });
    await refused('/fights', { floorId: 1, difficultyId: 'normal' });
    expect(await bagSize(p)).toBe(INVENTORY_LIMIT + 3);
    // Everything in it can go at once.
    const all = items.filter((i) => !i.equipped).map((i) => i.id);
    expect((await p.call('POST', '/inventory/dispose', { itemIds: all, mode: 'sell' })).status).toBe(200);
    expect(await bagSize(p)).toBe(0);
  });

  it('works with the real reward tables', async () => {
    const p = await s.player();
    const id = await begin(p);
    const result = (await settleFight(id, outcome(true, p), { roll: rollRewards }))[p.id];
    expect(result.exp).toBeGreaterThan(0);
    expect((await hero(p.id)).gold).toBe(60 + result.gold);
    expect(result.materials.ember).toBeGreaterThan(0);
    expect((await hero(p.id)).materials).toMatchObject({ ember: result.materials.ember, resin: 0, core: 0 });
    expect((await p.me()).character.items).toHaveLength(2 + result.items.length);
  });

  it('takes skills and keys into the fight, and passive skills into the stats', async () => {
    const skills = { strike: 2, shieldBash: 3, ironResolve: 2, thickSkin: 5, whirlwind: 1 };
    const p = await s.player({ level: 20, skills, slots: ['whirlwind', 'shieldBash'] });
    const fresh = await s.player({ classId: 'bard' });
    await Character.updateOne({ _id: fresh.id }, { $unset: { skills: 1, slots: 1 } });
    const fight = await startFight({ characterIds: [p.id, fresh.id], leaderId: p.id, floorId: 1, difficultyId: 'normal' });
    const [a, b] = fight.heroes;
    expect(a).toMatchObject({ skills, slots: ['whirlwind', 'shieldBash'] });
    expect(a.stats.hp).toBeGreaterThan(heroStats({ classId: 'warrior', level: 20, items: (await p.me()).character.items }).hp);
    expect(a.stats).toEqual((await p.me()).character.stats);
    expect(b).toMatchObject({ skills: { chord: 1, hymnOfValor: 1 }, slots: ['hymnOfValor'] });
    expect(await heroSummary(p.id)).toMatchObject({ role: 'Tank', power: (await p.me()).character.power });
    // What is learned meanwhile counts for the next fight.
    expect((await p.call('POST', '/skills/learn', { skillId: 'rend', from: 0 })).status).toBe(200);
    expect(a.skills).toEqual(skills);
    await voidFight(fight.id, 'aborted');
  });

  it('tells what a won fight lets a hero learn', async () => {
    const play = async (p, floorId, won = true) => {
      const { id } = await startFight({ characterIds: [p.id], leaderId: p.id, floorId, difficultyId: 'normal' });
      return (await settleFight(id, outcome(won, p), pay))[p.id];
    };
    const p = await s.player({ exp: 100, jobLevel: 1, jobExp: 25 });
    expect(await play(p, 1)).toMatchObject({ after: { level: 2 }, jobStatGains: { vit: 1 }, newPoints: 1, opened: ['whirlwind'] });
    expect(await play(p, 1)).toMatchObject({ after: { level: 2 }, jobStatGains: {}, newPoints: 0, opened: [] });
    // The guardian of floor 5 teaches two points, once, and only a winner.
    const q = await s.player({ level: 9, progress: { 1: 1, 2: 1, 3: 1, 4: 1 }, skills: { strike: 7, shieldBash: 1, whirlwind: 2 } });
    expect(await play(q, 5, false)).toMatchObject({ newPoints: 0, opened: [] });
    expect(await play(q, 5)).toMatchObject({ after: { level: 9 }, newPoints: 2, opened: ['ironResolve', 'rend'] });
    expect(await play(q, 5)).toMatchObject({ newPoints: 0, opened: [] });
    expect((await q.me()).character.points).toBe(2);
  });

  it('awards job EXP on a master floor with Crown and counts it only once on retry', async () => {
    const p = await s.player({ level: 8, jobLevel: 8, jobExp: 0, progress: { 1: 1, 2: 1 } });
    const { id } = await startFight({ characterIds: [p.id], leaderId: p.id, floorId: 3, difficultyId: 'normal' });
    const win = outcome(true, p);
    Object.assign(win.heroes[0], { finds: ['crown'], share: 0.5 });
    const one = (await settleFight(id, win, pay))[p.id];
    expect(one).toMatchObject({ exp: 50, jobExp: 90, master: true, crownJobExp: 15, oldJobLevel: 8 });
    expect((await settleFight(id, win, pay))[p.id]).toEqual(one);
    expect(await hero(p.id)).toMatchObject({ jobExp: 90 });
    expect(await RewardGrant.findOne({ fightId: id })).toMatchObject({ jobExp: 90 });
  });

  it('claims nobody when one of the party is busy', async () => {
    const [a, b] = await Promise.all([s.player(), s.player()]);
    const id = await begin(b);
    await expect(begin(a, b)).rejects.toMatchObject({ code: 'in_fight', extra: { characterId: b.id, fightId: id } });
    expect(await hero(a.id)).toMatchObject({ fightId: null, potions: { health: 2, mana: 1 } });
    await voidFight(id, 'aborted');
  });
});

it('recovers at boot: finished fights are paid, running ones end without penalty', async () => {
  const [a, b, c, d] = await Promise.all([s.player(), s.player(), s.player(), s.player()]);
  const finished = await begin(a, b);
  const o = outcome(true, a, b);
  // The server stopped after paying the first of two heroes.
  await Fight.updateOne({ _id: finished }, { status: 'settling', outcome: o });
  await settleHero(finished, a.id, { won: true, progress: 1, duration: 30, hero: o.heroes[0] }, pay);
  const running = await begin(c);
  await boost(d.id, { fightId: '0123456789abcdef01234567' }); // a claim whose fight is missing
  await recoverFights(pay);
  await recoverFights(pay);
  for (const p of [a, b]) expect(await hero(p.id)).toMatchObject({ gold: 160, runs: 1, fightId: null });
  expect((await Fight.findById(finished)).status).toBe('won');
  expect((await Fight.findById(running)).status).toBe('abandoned');
  expect(await hero(c.id)).toMatchObject({ gold: 60, runs: 0, fightId: null, potions: { health: 2, mana: 1 } });
  expect((await hero(d.id)).fightId).toBeNull();
  expect(await Character.countDocuments({ fightId: { $ne: null } })).toBe(0);
});
