import crypto from 'node:crypto';
import http from 'node:http';
import mongoose from 'mongoose';
import WebSocket from 'ws';
import { createApp } from '../../src/app.js';
import { ensureCollections, startEmbedded } from '../../src/db/connect.js';
import { Character, Fight } from '../../src/models/index.js';
import { createLive } from '../../src/net/live.js';
import { FakeFight, fakeRoll } from './fakeFight.js';

export const unique = () => crypto.randomBytes(4).toString('hex');
export const pause = (ms) => new Promise((r) => setTimeout(r, ms));
export const hero = (id) => Character.findById(id).lean();
export const boost = (id, set) => Character.updateOne({ _id: id }, { $set: set });

/** Wait until `check` returns something truthy. */
export async function until(check, what = 'condition', ms = 5000) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await check();
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await pause(10);
  }
}

export async function database() {
  const rs = await startEmbedded();
  await mongoose.connect(rs.getUri(), { dbName: 'test' });
  await ensureCollections();
  return async () => {
    await mongoose.disconnect();
    await rs.stop({ doCleanup: true, force: true });
  };
}

/** A real server on its own port. Needs database() first. Several can run on the same database. */
export async function serve(options = {}) {
  const live = createLive({ Fight: FakeFight, roll: fakeRoll, saving: { tries: 3, delay: 10 }, ...options });
  const server = http.createServer(createApp({ live }));
  live.attach(server);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const host = `127.0.0.1:${server.address().port}`;
  const clients = new Set();

  async function api(cookie, method, path, data) {
    const res = await fetch(`http://${host}/api${path}`, { method, headers: { 'content-type': 'application/json', ...(cookie && { cookie }) }, body: data && JSON.stringify(data) });
    return { status: res.status, body: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] };
  }

  async function player({ classId = 'warrior', name = `A${unique()}`, ...set } = {}) {
    const { cookie } = await api(null, 'POST', '/auth/register', { email: `${unique()}@test.dev`, password: 'correct horse' });
    const id = (await api(cookie, 'POST', '/characters', { name, classId })).body.me.character.id;
    if (Object.keys(set).length) await boost(id, set);
    const call = (method, path, data) => api(cookie, method, path, data);
    return {
      id, name, cookie, call,
      connect: () => connect({ cookie }),
      me: async () => (await call('GET', '/me')).body,
      solo: async (floorId = 1, difficultyId = 'normal') => (await call('POST', '/fights', { floorId, difficultyId })).body.fight.id,
    };
  }

  /** Open a socket. Messages are kept until a test asks for them with next(). */
  async function connect({ cookie, origin = `http://${host}`, path = '/ws' } = {}) {
    const ws = new WebSocket(`ws://${host}${path}`, { headers: { ...(cookie && { cookie }), ...(origin && { origin }) } });
    const inbox = [];
    const c = {
      ws,
      inbox,
      closed: null,
      send: (t, data) => ws.send(JSON.stringify({ t, ...data })),
      /** Next message of type `t` that passes `test`; earlier ones of that type are dropped. */
      async next(t, test = () => true, ms = 5000) {
        return until(() => {
          for (;;) {
            const i = inbox.findIndex((m) => m.t === t);
            if (i < 0) return null;
            const [m] = inbox.splice(i, 1);
            if (test(m)) return m;
          }
        }, `${t} (closed: ${c.closed}, inbox: ${JSON.stringify(inbox).slice(0, 300)})`, ms);
      },
      gone: () => until(() => c.closed, 'close'),
      forget: () => inbox.splice(0),
    };
    ws.on('message', (m, binary) => inbox.push(binary ? { t: 'voice', frame: m } : JSON.parse(m)));
    ws.on('close', (code) => (c.closed = code));
    clients.add(ws);
    await new Promise((resolve, reject) => {
      ws.once('open', resolve);
      ws.once('unexpected-response', (_req, res) => reject(Object.assign(new Error(`refused ${res.statusCode}`), { status: res.statusCode })));
      ws.once('error', reject);
    });
    return c;
  }

  /** Sign up, connect and enter a solo fight. */
  async function soloist(options) {
    const p = await player(options);
    const c = await p.connect();
    const fightId = await p.solo();
    c.send('fight.join', { fightId });
    await c.next('fight.state');
    return { p, c, fightId };
  }

  /** Heroes in one party, all ready, the first one leading. */
  async function party(n, { floorId = 1, difficultyId = 'normal', heroes = [] } = {}) {
    const team = await Promise.all(Array.from({ length: n }, async (_, i) => {
      const p = await player(heroes[i]);
      return { p, c: await p.connect(), id: p.id };
    }));
    const [lead, ...rest] = team;
    lead.c.send('party.create', { floorId, difficultyId });
    const { code } = (await lead.c.next('party', (m) => m.party)).party;
    for (const { c, id } of rest) {
      c.send('party.join', { code });
      await c.next('party', (m) => m.party?.members.some((x) => x.characterId === id));
      c.send('party.ready', { ready: true });
    }
    await lead.c.next('party', (m) => m.party.members.length === n && m.party.members.slice(1).every((x) => x.ready));
    return { team, code };
  }

  /** The party goes into its fight and everyone joins it. */
  async function battle(n, options) {
    const { team, code } = await party(n, options);
    team[0].c.send('party.start');
    const [fightId] = await Promise.all(team.map(async ({ c }) => (await c.next('fight.go')).fightId));
    for (const { c } of team) c.send('fight.join', { fightId });
    await Promise.all(team.map(({ c }) => c.next('f')));
    return { team, code, fightId };
  }

  return {
    host, live, api, player, connect, soloist, party, battle,
    async stop() {
      for (const ws of clients) ws.terminate();
      await live.close();
      server.closeAllConnections();
      await new Promise((r) => server.close(r));
    },
  };
}

export const saved = (id) => until(async () => {
  const f = await Fight.findById(id).lean();
  return f && !['active', 'settling'].includes(f.status) && f;
}, 'the fight to be saved');

export const cast = (skill) => ({ skill, x: 0, z: 0, yaw: 0, at: 0 });
