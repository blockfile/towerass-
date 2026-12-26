import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expToNext } from '@ascension/shared';
import { Fight } from '../src/models/index.js';
import { startFight } from '../src/services/fights.js';
import { boost, cast, database, hero, serve } from './support/harness.js';
import { fakeRoll } from './support/fakeFight.js';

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

const cleared = (n, rank = 1) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, rank]));
const enter = (p, floorId, difficultyId = 'normal') => p.call('POST', '/fights', { floorId, difficultyId });
const single = async (options) => {
  const p = await s.player(options);
  return { p, id: p.id, c: await p.connect() };
};
const refused = async (c, t, data, code, message) => {
  c.send(t, data);
  expect(await c.next('error')).toEqual({ t: 'error', code, message, re: t });
};
/** A hero alone in their party for a floor, and what everyone sees of it. */
const lead = async (options, floorId, difficultyId = 'normal') => {
  const a = await single(options);
  a.c.send('party.create', { floorId, difficultyId });
  return { ...a, code: (await a.c.next('party', (m) => m.party)).party.code };
};
const join = async (guest, code) => {
  guest.c.send('party.join', { code });
  await guest.c.next('party', (m) => m.party?.members.some((x) => x.characterId === guest.id));
};

describe('entering alone', () => {
  it('asks for the level of the floor and says how much is missing', async () => {
    const p = await s.player({ name: 'Mira', level: 9, progress: cleared(11) });
    const { status, body } = await enter(p, 12);
    expect(status).toBe(403);
    expect(body.error).toMatchObject({ code: 'level', message: 'You need level 12 for this floor and are level 9.' });
    // Nothing was claimed or taken.
    expect(await hero(p.id)).toMatchObject({ fightId: null, potions: { health: 2, mana: 1 } });
    expect(await Fight.countDocuments({ 'members.characterId': p.id })).toBe(0);
    expect((await enter(p, 9)).status).toBe(201);
  });

  it('asks for more on a harder difficulty', async () => {
    const p = await s.player({ level: 11, progress: cleared(10) });
    expect((await enter(p, 10, 'hard')).body.error).toMatchObject({ code: 'level', message: 'You need level 12 for this floor on Hard and are level 11.' });
    await boost(p.id, { level: 12 });
    expect((await enter(p, 10, 'hard')).status).toBe(201);
  });

  it('puts what has to be cleared first before the level', async () => {
    const p = await s.player({ level: 1, progress: cleared(3) });
    expect((await enter(p, 9)).body.error).toMatchObject({ code: 'locked', message: 'Clear floor 8 to open this one.' });
    expect((await enter(p, 2, 'nightmare')).body.error).toMatchObject({ code: 'locked', message: 'Clear this floor on Hard to open Nightmare.' });
  });

  it('lets heroes on whose level keeps step with their floors', async () => {
    for (const [level, done] of [[4, 2], [4, 3], [6, 5]]) {
      const p = await s.player({ level, progress: cleared(done) });
      expect((await enter(p, done + 1)).status, `level ${level}, ${done} cleared`).toBe(201);
    }
  });
});

describe('entering together', () => {
  it('checks every hero when the fight starts, names those who lack the level, and claims nobody', async () => {
    const [a, b, c] = await Promise.all([
      s.player({ level: 12, progress: cleared(11) }), s.player({ level: 9 }), s.player({ level: 11 }),
    ]);
    const start = (...team) => startFight({ characterIds: team.map((p) => p.id), leaderId: a.id, floorId: 12, difficultyId: 'normal' });
    await expect(start(a, b)).rejects.toMatchObject({ code: 'level', message: `${b.name} needs level 12 for this floor and is level 9.` });
    await expect(start(b, a, c)).rejects.toMatchObject({ code: 'level', message: `${b.name} needs level 12 for this floor and is level 9. ${c.name} is level 11.` });
    for (const p of [a, b, c]) expect(await hero(p.id)).toMatchObject({ fightId: null, potions: { health: 2, mana: 1 } });
    await boost(b.id, { level: 12 });
    // Only the level counts for those who are taken along, not how far they have come.
    expect((await start(a, b)).heroes).toHaveLength(2);
  });

  it('asks the database when the leader starts, whatever the party believes', async () => {
    const { team } = await s.party(2, { floorId: 5, heroes: [{ level: 5, progress: cleared(4) }, { level: 5 }] });
    const [a, b] = team;
    await boost(b.id, { level: 4 });
    await refused(a.c, 'party.start', {}, 'level', `${b.p.name} needs level 5 for this floor and is level 4.`);
    await boost(b.id, { level: 5 });
    a.c.send('party.start');
    await b.c.next('fight.go');
  });

  it('makes no party for a floor its leader has not the level for, and takes none there', async () => {
    const a = await single({ level: 9, progress: cleared(11) });
    const words = 'You need level 12 for this floor and are level 9.';
    await refused(a.c, 'party.create', { floorId: 12, difficultyId: 'normal' }, 'level', words);
    a.c.send('party.create', { floorId: 9, difficultyId: 'normal' });
    await a.c.next('party', (m) => m.party?.floorId === 9);
    await refused(a.c, 'party.set', { floorId: 12 }, 'level', words);
    await refused(a.c, 'party.set', { difficultyId: 'hard' }, 'level', 'You need level 11 for this floor on Hard and are level 9.');
  });

  it('lets anyone join, but nobody be ready below the level', async () => {
    const a = await lead({ level: 20, progress: cleared(12) }, 12);
    const b = await single({ level: 9 });
    await join(b, a.code);
    await refused(b.c, 'party.ready', { ready: true }, 'level', 'You need level 12 for this floor and are level 9.');
    await refused(a.c, 'party.start', {}, 'not_ready', 'Everyone has to be ready first.');
    a.c.send('party.set', { floorId: 9 });
    await b.c.next('party', (m) => m.party.floorId === 9);
    b.c.send('party.ready', { ready: true });
    await a.c.next('party', (m) => m.party.members[1].ready);
    // Another floor takes it away again, and it does not come back by itself.
    a.c.send('party.set', { floorId: 12 });
    expect((await a.c.next('party', (m) => m.party.floorId === 12)).party.members[1].ready).toBe(false);
    await refused(b.c, 'party.ready', { ready: true }, 'level', 'You need level 12 for this floor and are level 9.');
    b.c.send('party.ready', { ready: false }); // always allowed
    await b.c.next('party');
  });

  it('lets a hero be ready once they have grown', async () => {
    const a = await lead({ level: 5, progress: cleared(4) }, 5);
    const b = await single({ level: 4 });
    await join(b, a.code);
    await boost(b.id, { level: 5 });
    s.live.heroChanged(b.id);
    await b.c.next('party', (m) => m.party.members[1].level === 5);
    b.c.send('party.ready', { ready: true });
    await a.c.next('party', (m) => m.party.members[1]?.ready);
  });

  it('falls back to the highest floor a new leader has the level for', async () => {
    const a = await lead({ level: 20, progress: cleared(12) }, 12, 'hard');
    const b = await single({ level: 7, progress: cleared(12, 2) });
    await join(b, a.code);
    a.c.send('party.leave');
    expect((await b.c.next('party', (m) => m.party.leaderId === b.id)).party).toMatchObject({ floorId: 7, difficultyId: 'normal' });
  });

  it('is not led past the rule by an invitation', async () => {
    const [a, b] = [await single({ level: 6, progress: cleared(9) }), await single()];
    for (const x of [a, b]) {
      x.c.send('town.enter', {});
      await x.c.next('town.state');
    }
    a.c.send('town.invite', { characterId: b.id });
    // The party made for it goes where the one who asks can go, not where they have been.
    const asked = await b.c.next('party.invite');
    expect(asked).toMatchObject({ floorId: 6, difficultyId: 'normal' });
    await join(b, asked.code);
    await refused(b.c, 'party.ready', { ready: true }, 'level', 'You need level 6 for this floor and are level 1.');
  });

  it('tells who was asked along when the party goes somewhere else', async () => {
    const [a, b, c] = [await single({ level: 20, progress: cleared(12) }), await single({ level: 8, progress: cleared(5) }), await single()];
    for (const x of [a, b, c]) {
      x.c.send('town.enter', {});
      await x.c.next('town.state');
    }
    a.c.send('party.create', { floorId: 12, difficultyId: 'normal' });
    await a.c.next('party', (m) => m.party);
    for (const x of [b, c]) a.c.send('town.invite', { characterId: x.id });
    const asked = await b.c.next('party.invite');
    expect(asked.floorId).toBe(12);
    c.c.send('party.decline', { code: (await c.c.next('party.invite')).code });
    await a.c.next('party.declined');
    a.c.send('party.set', { floorId: 8, difficultyId: 'normal' });
    expect(await b.c.next('party.invite')).toEqual({ ...asked, floorId: 8 });
    // Only a new place is news.
    a.c.send('party.set', { open: true });
    await a.c.next('party', (m) => m.party.open);
    await join(b, asked.code);
    // A new leader who cannot go on takes the party elsewhere too.
    const d = await single();
    d.c.send('town.enter', {});
    await d.c.next('town.state');
    b.c.send('town.invite', { characterId: d.id });
    expect((await d.c.next('party.invite')).floorId).toBe(8);
    a.c.send('party.leave');
    expect(await d.c.next('party.invite')).toMatchObject({ code: asked.code, from: { characterId: b.id }, floorId: 6 });
    expect([...b.c.inbox, ...c.c.inbox].filter((m) => m.t === 'party.invite')).toEqual([]);
  });

  it('hears of a level that was paid late, after the database was away', async () => {
    let broken = false;
    const own = await serve({ roll: (x) => { if (broken) throw new Error('database away'); return fakeRoll(x); } });
    try {
      const [a, b] = await Promise.all([own.player({ level: 9, progress: cleared(8) }), own.player({ level: 5, exp: expToNext(5) - 5, progress: cleared(5) })]);
      const [ac, bc] = [await a.connect(), await b.connect()];
      ac.send('party.create', { floorId: 6, difficultyId: 'normal' });
      bc.send('party.join', { code: (await ac.next('party', (m) => m.party)).party.code });
      await bc.next('party', (m) => m.party);
      const fightId = await b.solo(5);
      bc.send('fight.join', { fightId });
      await bc.next('fight.state');
      broken = true;
      bc.send('cast', cast('win'));
      await bc.next('error');
      broken = false;
      await Fight.collection.updateOne({ status: 'settling', 'members.characterId': (await hero(b.id))._id }, { $set: { createdAt: new Date(Date.now() - 120_000) } });
      bc.forget();
      bc.send('fight.join', { fightId });
      expect((await bc.next('fight.end')).result.after.level).toBe(6);
      expect((await bc.next('party', (m) => m.party.members[1].level === 6)).party.floorId).toBe(6);
      bc.send('party.ready', { ready: true });
      await ac.next('party', (m) => m.party.members[1]?.ready);
    } finally {
      await own.stop();
    }
  });

  it('is not led past the rule by switching heroes', async () => {
    const a = await lead({ level: 8, progress: cleared(8) }, 8);
    const b = await single({ level: 8 });
    await join(b, a.code);
    b.c.send('party.ready', { ready: true });
    await a.c.next('party', (m) => m.party.members[1]?.ready);
    // The one who was ready goes, and another hero of the same player comes.
    expect((await b.p.call('POST', '/characters', { name: `B${b.p.name}`, classId: 'mage' })).status).toBe(201);
    await b.c.gone();
    await a.c.next('party', (m) => !m.party.members[1].online && !m.party.members[1].ready);
    await refused(a.c, 'party.start', {}, 'not_ready', 'Someone in your party is offline.');
    const other = { id: (await b.p.me()).character.id, c: await b.p.connect() };
    await join(other, a.code);
    await refused(other.c, 'party.ready', { ready: true }, 'level', 'You need level 8 for this floor and are level 1.');
    expect((await enter(b.p, 2)).status).toBe(403);
  });
});
