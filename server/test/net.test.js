import net from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { config } from '../src/config/env.js';
import { Fight, RewardGrant } from '../src/models/index.js';
import { boost, cast, database, hero, pause, saved, serve, unique, until } from './support/harness.js';

let stopDb;
let s;
/** A second server where being offline costs the fight after a quarter of a second. */
let brisk;
beforeAll(async () => {
  stopDb = await database();
  s = await serve();
  brisk = await serve({ rooms: { offline: 0.25, limit: 3 }, gateway: { heartbeat: 60 } });
});
afterAll(async () => {
  await s?.stop();
  await brisk?.stop();
  await stopDb?.();
});

/** Ask for a socket at any target, also one that is no address, and return the status of the answer. */
const knock = (host, target) => new Promise((resolve, reject) => {
  const [name, port] = host.split(':');
  const socket = net.connect(Number(port), name, () => socket.write(`GET ${target} HTTP/1.1\r\nHost: ${host}\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n`));
  socket.setTimeout(3000, () => socket.destroy(new Error(`no answer to ${target}`)));
  socket.once('data', (answer) => {
    socket.destroy();
    resolve(Number(String(answer).split(' ')[1]));
  });
  socket.once('error', reject);
});

describe('arena sockets', () => {
  it('uses the account build, reconnects in place, and never spends inventory or grants rewards', async () => {
    const [a, b] = await Promise.all([s.player(), s.player({ classId: 'mage' })]);
    const c = await a.connect();
    const d = await b.connect();
    const before = await hero(a.id);
    c.send('arena.join', { mode: 'free', level: 100, stats: { hp: 5000000 } });
    const { fight } = await c.next('arena.state');
    expect(fight.units[0]).toMatchObject({ name: a.name, level: 1 });
    expect(fight.me.stats.hp).toBeLessThan(1000);
    expect(fight.arena.players).toHaveLength(1);
    d.send('arena.join', { mode: 'free' });
    const other = (await d.next('arena.state')).fight;
    expect(other.arena.players).toHaveLength(2);
    expect(other.me.id).not.toBe(fight.me.id);
    await c.next('arena.frame', m => m.u.length === 2);
    c.send('potion', { id: 'health' });
    await c.next('arena.frame', m => m.e.some(e => e.k === 'potion' && e.left === 1));
    expect((await a.call('POST', '/fights', { floorId: 1, difficultyId: 'normal' })).status).toBe(409);
    const again = await a.connect();
    again.send('arena.join', { mode: 'free' });
    const reconnect = (await again.next('arena.state')).fight;
    expect(reconnect.me.id).toBe(fight.me.id);
    expect(reconnect.me.potions.health).toBe(1);
    again.send('arena.leave', { mode: 'free' });
    await d.next('arena.frame', m => m.e.some(e => e.k === 'left'));
    d.send('arena.leave', { mode: 'free' });
    d.send('arena.list');
    expect((await d.next('arena.list')).rooms.find(r => r.mode === 'free').count).toBe(0);
    expect(await hero(a.id)).toMatchObject({ gold: before.gold, potions: before.potions, fightId: null, runs: 0 });
    expect(await Fight.countDocuments({ 'members.characterId': a.id })).toBe(0);
  });

  it('prevents joining a public room during a dungeon or while playing another mode', async () => {
    const { c } = await s.soloist();
    c.send('arena.join', { mode: 'free' });
    expect((await c.next('error')).code).toBe('in_fight');
    const a = await (await s.player()).connect();
    a.send('arena.join', { mode: 'golem' });
    expect(await a.next('arena.queue')).toMatchObject({ mode: 'golem', count: 1 });
    a.send('arena.join', { mode: 'free' });
    expect((await a.next('error')).code).toBe('in_arena');
    a.send('arena.leave', { mode: 'golem' });
  });

  it('fills separate 4v4 and 8v8 queues, frees cancelled seats, and starts each match at full strength', async () => {
    const clients = await Promise.all(Array.from({ length: 24 }, async () => (await s.player()).connect()));
    const [a, b] = clients;
    a.send('arena.join', { mode: 'golem8' });
    await a.next('arena.queue');
    b.send('arena.join', { mode: 'golem8' });
    await a.next('arena.queue', m => m.count === 2);
    b.send('arena.leave', { mode: 'golem8' });
    await a.next('arena.queue', m => m.count === 1);
    const drop = await (await s.player()).connect();
    drop.send('arena.join', { mode: 'golem8' });
    await a.next('arena.queue', m => m.count === 2);
    drop.ws.close();
    await a.next('arena.queue', m => m.count === 1);
    b.send('arena.join', { mode: 'golem' });
    await b.next('arena.queue', m => m.count === 1);
    for (const [mode, ids] of [['golem', clients.slice(1, 9)], ['golem8', [a, ...clients.slice(9)]]]) {
      for (const c of ids.slice(1, -1)) c.send('arena.join', { mode });
      await ids[0].next('arena.queue', m => m.count === ids.length - 1);
      ids.at(-1).send('arena.join', { mode });
      const states = await Promise.all(ids.map(c => c.next('arena.state')));
      const { arena, units } = states[0].fight;
      expect(arena.mode).toBe(mode);
      expect(arena.active).toBe(true);
      expect(new Set(states.map(m => m.fight.me.id)).size).toBe(ids.length);
      expect(new Set(units.map(u => u.id)).size).toBe(ids.length + 2);
      for (const g of arena.guards) expect(arena.players.filter(h => h.team === g.team)).toHaveLength(ids.length / 2);
      ids[0].send('arena.list');
      expect((await ids[0].next('arena.list')).rooms.find(r => r.mode === mode)).toMatchObject({ count: 0, joined: true });
    }
    for (const [i, c] of clients.entries()) c.send('arena.leave', { mode: i >= 1 && i <= 8 ? 'golem' : 'golem8' });
  }, 30000);
});

describe('connecting', () => {
  it('answers a request for no address at all, and lives on', async () => {
    for (const target of ['//', 'http://', '//ws', '/ws/', '/other?x=/ws']) expect([target, await knock(s.host, target)]).toEqual([target, 404]);
    expect(await knock(s.host, '/ws?x=1')).toBe(403);
    expect((await s.api(null, 'GET', '/health')).body).toEqual({ ok: true });
  });

  it('opens from the public address, also behind a proxy that puts its own name in the Host', async () => {
    const { origins } = config;
    config.origins = ['https://play.example'];
    const proxied = await serve().finally(() => (config.origins = origins));
    try {
      const { cookie } = await proxied.player();
      await proxied.connect({ cookie, origin: 'https://play.example' });
      await expect(proxied.connect({ cookie, origin: 'https://evil.example' })).rejects.toMatchObject({ status: 403 });
    } finally {
      await proxied.stop();
    }
  });

  it('refuses visitors, other sites, unknown paths and accounts without a hero', async () => {
    const { cookie } = await s.player();
    const bare = (await s.api(null, 'POST', '/auth/register', { email: `${unique()}@test.dev`, password: 'correct horse' })).cookie;
    const refused = (options, status) => expect(s.connect(options)).rejects.toMatchObject({ status });
    await refused({}, 401);
    await refused({ cookie: 'ascension_session=eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.' }, 401);
    await refused({ cookie, origin: 'https://evil.example' }, 403);
    await refused({ cookie, origin: 'null' }, 403);
    await refused({ cookie, origin: null }, 403);
    await refused({ cookie, path: '/other' }, 404);
    await refused({ cookie: bare }, 409);
    // The Vite dev server is another origin on purpose.
    await s.connect({ cookie, origin: 'http://localhost:5180' });
  });

  it('answers unreadable messages without dropping the socket', async () => {
    const c = await (await s.player()).connect();
    const bad = [
      'nonsense', '[]', 'null', '{"t":"nope"}', '{"t":"__proto__"}', '{"t":"party.join","code":"$ne"}',
      '{"t":"in","x":1e999,"z":0,"yaw":0,"at":0}', '{"t":"in","x":"1","z":0,"yaw":0,"at":0}',
    ];
    for (const m of bad) c.ws.send(m);
    for (const _ of bad) expect((await c.next('error')).code).toBe('invalid');
    c.ws.send(Buffer.from([1, 2, 3]));
    expect((await c.next('error')).code).toBe('invalid');
    c.send('sync', { c: 12.5 });
    expect(await c.next('sync')).toEqual({ t: 'sync', c: 12.5, s: null });
  });

  it('closes on oversized messages and on floods', async () => {
    const big = await (await s.player()).connect();
    big.ws.send(JSON.stringify({ t: 'sync', c: 1, pad: 'x'.repeat(5000) }));
    expect(await big.gone()).toBe(1009);
    const flood = await (await s.player()).connect();
    for (let i = 0; i < 400; i++) flood.send('sync', { c: i });
    expect(await flood.gone()).toBe(1008);
  });

  it('keeps one socket per hero, and drops it on sign-out or when another hero is chosen', async () => {
    const p = await s.player();
    const first = await p.connect();
    const second = await p.connect();
    expect(await first.gone()).toBe(4000);
    await p.call('POST', `/characters/${p.id}/select`); // the same hero again changes nothing
    second.send('sync', { c: 1 });
    await second.next('sync');
    await p.call('POST', '/characters', { name: `Z${unique()}`, classId: 'mage' });
    expect(await second.gone()).toBe(4001);
    const third = await p.connect();
    await p.call('POST', '/auth/logout');
    expect(await third.gone()).toBe(4002);
  });

  it('notices a socket that stopped answering', async () => {
    const p = await brisk.player();
    const c = await p.connect();
    await pause(200);
    expect(c.closed).toBeNull();
    c.ws._socket.pause(); // the connection stays up, but nothing is read or answered any more
    await until(() => !brisk.live.isOnline(p.id), 'the server to give up');
    c.ws.terminate();
  });
});

describe('solo fights', () => {
  it('runs a fight from the first message to the reward', async () => {
    const p = await s.player();
    const c = await p.connect();
    const fightId = await p.solo();
    expect((await p.me()).fight).toEqual({ id: fightId, floorId: 1 });
    c.send('fight.join', { fightId });
    const state = await c.next('fight.state');
    expect(state.now).toBeLessThan(0.1);
    expect(state.fight).toMatchObject({ you: p.id, stats: { hp: expect.any(Number) }, look: { weapon: { rarity: 'common', enhance: 0, region: expect.anything() } } });
    c.send('in', { x: 3, z: -2, yaw: 1, at: 0.1 });
    c.send('cast', cast('hit'));
    expect((await c.next('f', (m) => m.e.length)).e).toEqual([{ k: 'hit', by: p.id }]);
    expect((await c.next('f')).u[0]).toMatchObject({ x: 3, z: -2 });
    c.send('sync', { c: 1 });
    expect((await c.next('sync')).s).toBeGreaterThan(0);
    c.send('cast', cast('win'));
    const { result } = await c.next('fight.end');
    expect(result).toMatchObject({ won: true, exp: 50, gold: 100, firstClear: true, alive: true, performance: { grade: 'A' }, team: [{ characterId: p.id }] });
    const me = await p.me();
    expect(me.fight).toBeNull();
    expect(me.character).toMatchObject({ gold: 160, progress: { 1: 1 }, runs: 1, wins: 1, skill: { fights: 1, reactionMs: 300, bestReactionMs: 210, perfectDodges: 2, parries: 1 } });
    expect((await saved(fightId)).status).toBe('won');
    expect((await p.call('GET', `/fights/${fightId}`)).body.fight).toEqual({ id: fightId, floorId: 1, difficultyId: 'normal', status: 'won', result });
    // Joining a finished fight shows its result again.
    c.send('fight.join', { fightId });
    expect((await c.next('fight.end')).result).toEqual(result);
  });

  it('refuses locked floors, bad floors and a second fight', async () => {
    const p = await s.player();
    const start = (floorId, difficultyId = 'normal') => p.call('POST', '/fights', { floorId, difficultyId });
    expect((await start(2)).status).toBe(403);
    expect((await start(1, 'hard')).status).toBe(403);
    expect((await start(101)).status).toBe(400);
    const replies = await Promise.all([start(1), start(1), start(1), start(1)]);
    expect(replies.map((r) => r.status).sort()).toEqual([201, 409, 409, 409]);
    expect(await Fight.countDocuments({ 'members.characterId': p.id })).toBe(1);
  });

  it('keeps a fight private to its hero', async () => {
    const { fightId } = await s.soloist();
    const other = await s.player();
    expect((await other.call('GET', `/fights/${fightId}`)).status).toBe(404);
    const c = await other.connect();
    c.send('fight.join', { fightId });
    expect(await c.next('error')).toMatchObject({ code: 'no_fight', re: 'fight.join' });
    c.send('fight.leave', { fightId });
    c.send('cast', cast('win'));
    await pause(100);
    expect((await Fight.findById(fightId)).status).toBe('active');
  });

  it('stands still while the player is away and goes on when they return', async () => {
    const { p, c, fightId } = await s.soloist();
    const before = await c.next('f');
    c.ws.close();
    await c.gone();
    await pause(400);
    const back = await p.connect();
    back.send('cast', cast('win')); // ignored: this socket has not joined yet
    back.send('fight.join', { fightId });
    const state = await back.next('fight.state');
    expect(state.now - before.now).toBeLessThan(0.3);
    expect((await back.next('f')).now).toBeGreaterThan(state.now - 0.05);
    expect((await Fight.findById(fightId)).status).toBe('active');
  });

  it('forfeits when the player leaves or stays away too long', async () => {
    const { c, p, fightId } = await s.soloist();
    c.send('fight.leave', { fightId });
    expect((await saved(fightId)).status).toBe('lost');
    expect(await hero(p.id)).toMatchObject({ gold: 80, runs: 1, wins: 0, progress: {}, fightId: null });

    const away = await brisk.soloist();
    away.c.ws.terminate();
    expect((await saved(away.fightId)).status).toBe('lost');
    expect((await hero(away.p.id)).fightId).toBeNull();
  });

  it('limits the number of fights', async () => {
    await until(() => brisk.live.rooms.size() === 0, 'the arenas to empty');
    const all = await Promise.all(Array.from({ length: 5 }, () => brisk.player()));
    const replies = await Promise.all(all.map((p) => p.call('POST', '/fights', { floorId: 1, difficultyId: 'normal' })));
    expect(replies.map((r) => r.status).sort()).toEqual([201, 201, 201, 503, 503]);
    await until(() => brisk.live.rooms.size() === 0, 'the arenas to empty');
  });

  it('ends only the fight that breaks, and gives its potions back', async () => {
    const healthy = await s.soloist();
    for (const skill of ['boom', 'snap', 'bad']) {
      const { p, c, fightId } = await s.soloist();
      c.send('potion', { id: 'health' });
      c.send('cast', cast(skill));
      expect((await c.next('fight.end')).result).toMatchObject({ aborted: true, won: false, gold: 0 });
      expect((await saved(fightId)).status).toBe('aborted');
      expect(await hero(p.id)).toMatchObject({ fightId: null, gold: 60, runs: 0, potions: { health: 2, mana: 1 } });
      expect(await RewardGrant.countDocuments({ fightId })).toBe(0);
    }
    const cursed = await s.player({ name: `Cursed${unique()}` });
    expect((await cursed.call('POST', '/fights', { floorId: 1, difficultyId: 'normal' })).status).toBe(500);
    expect(await hero(cursed.id)).toMatchObject({ fightId: null, potions: { health: 2, mana: 1 } });
    healthy.c.forget();
    await healthy.c.next('f');
  });

  it('sets potions aside during the fight and returns what is left', async () => {
    const p = await s.player({ potions: { health: 17, mana: 1, fullMana: 3 } });
    const c = await p.connect();
    const fightId = await p.solo();
    expect((await p.me()).character.potions).toEqual({ health: 2, mana: 0, fullMana: 0 });
    c.send('fight.join', { fightId });
    await c.next('fight.state');
    c.send('potion', { id: 'health' });
    c.send('potion', { id: 'mana' });
    c.send('potion', { id: 'mana' });
    c.send('potion', { id: 'fullMana' });
    c.send('cast', cast('lose'));
    await c.next('fight.end');
    expect((await p.me()).character.potions).toEqual({ health: 16, mana: 0, fullMana: 2 });
  });

  it('frees a hero whose finished fight could not be saved', async () => {
    const p = await s.player();
    const outcome = { won: true, progress: 1, duration: 9, heroes: [{ characterId: p.id, alive: true, potionsUsed: {}, performance: { score: 1, grade: 'C' }, skill: {}, tally: {} }] };
    const f = await Fight.create({ floorId: 1, difficultyId: 'normal', seed: 1, status: 'settling', outcome, members: [{ characterId: p.id, potions: { health: 1, mana: 0 }, seed: 1 }] });
    await boost(p.id, { fightId: f._id });
    // Too young: it could be a fight that is being opened right now.
    expect((await p.call('POST', '/fights', { floorId: 1, difficultyId: 'normal' })).status).toBe(409);
    await Fight.collection.updateOne({ _id: f._id }, { $set: { createdAt: new Date(Date.now() - 120_000) } });
    await p.solo();
    expect(await hero(p.id)).toMatchObject({ gold: 160, wins: 1 });
    expect((await Fight.findById(f._id)).status).toBe('won');
  });
});
