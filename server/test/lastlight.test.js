import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PARTY_LIMIT, TOWN_SPEED, placeOf } from '@ascension/shared';
import { heroSummary } from '../src/services/fights.js';
import { cast, database, pause, serve, until } from './support/harness.js';

let stopDb;
let s;
/** Squares for two heroes, and hardly any patience. */
let small;
beforeAll(async () => {
  stopDb = await database();
  s = await serve({ town: { news: 0.1, grace: 0.5 } });
  small = await serve({ town: { limit: 2, grace: 0.2, news: 0.1 } });
});
afterAll(async () => {
  await Promise.all([s, small].map((x) => x?.stop()));
  await stopDb?.();
});

/** A hero who has just come into the town. */
async function visitor(server = s, { from, ...options } = {}) {
  const p = await server.player(options);
  const c = await p.connect();
  c.send('town.enter', { from });
  const state = await c.next('town.state');
  return { p, id: p.id, c, state, n: state.n };
}
const refused = async (c, t, data, code) => {
  c.send(t, data);
  expect(await c.next('error'), JSON.stringify(data)).toMatchObject({ code, re: t });
};
/** Two heroes who see each other. */
async function pair(server = s, options = []) {
  const a = await visitor(server, options[0]);
  const b = await visitor(server, options[1]);
  await a.c.next('town.join', (m) => m.hero.characterId === b.id);
  return [a, b];
}
const outcome = (c) => until(() => c.inbox.find((m) => m.t === 'party.invite' || m.t === 'error'), 'an answer');

describe('the town over the wire', () => {
  it('shows heroes as they are, moves them, and lets them talk', async () => {
    const [a, b] = await pair(s, [{ from: 'forge', classId: 'cleric', progress: { 1: 3, 2: 1 } }, { from: 'market' }]);
    // Party scaling data stays out of the town roster.
    const { progress, bagFull, offense, loadoutPower, ...summary } = await heroSummary(a.id);
    expect(loadoutPower).toBe(summary.power);
    expect(offense).toBeGreaterThan(0);
    const [x, z] = placeOf('forge').out;
    expect(b.state.heroes.find((h) => h.characterId === a.id)).toEqual({ n: a.n, ...summary, top: 2, party: false, x, z, yaw: 1.57 });
    expect(summary.look).toMatchObject({ weapon: { rarity: 'common', enhance: 0, region: 'entrance' }, armor: { rarity: 'common' } });

    a.c.send('town.go', { x: x + 0.5, z, yaw: 0.25 });
    expect((await b.c.next('town.f')).u).toEqual([[a.n, x + 0.5, z, 0.25]]);
    expect((await a.c.next('town.f')).u).toEqual([[a.n, x + 0.5, z, 0.25]]);
    b.c.send('town.say', { text: ' Hello\u200b there ', name: 'Warden Isolde', characterId: a.id, n: a.n });
    expect(await a.c.next('town.say')).toEqual({ t: 'town.say', n: b.n, characterId: b.id, name: b.p.name, text: 'Hello there' });
    b.c.send('town.emote', { id: 'bow' });
    expect(await a.c.next('town.emote')).toEqual({ t: 'town.emote', n: b.n, id: 'bow' });
    b.c.send('town.leave', { via: 'market' });
    expect(await a.c.next('town.left', (m) => m.n === b.n)).toEqual({ t: 'town.left', n: b.n, via: 'market' });
  });

  it('handles messages of one hero in order', async () => {
    const [a] = await pair();
    const p = await s.player();
    const c = await p.connect();
    c.send('town.enter', {});
    c.send('town.say', { text: 'first' });
    c.send('town.leave', {});
    c.send('town.say', { text: 'last' });
    expect((await a.c.next('town.say')).text).toBe('first');
    await a.c.next('town.left');
    expect(await c.next('error')).toMatchObject({ code: 'not_in_town', re: 'town.say' });
  });

  it('answers hostile messages without moving, speaking or falling over', async () => {
    const [a, b] = await pair(s, [{ from: 'vault' }]);
    const bad = [
      '{"t":"town.go","x":1e999,"z":58,"yaw":0}', '{"t":"town.go","x":null,"z":58,"yaw":0}', '{"t":"town.go","x":NaN,"z":58,"yaw":0}', '{"t":"town.go","x":1e300,"z":58,"yaw":0}',
      '{"t":"town.go","x":"20","z":58,"yaw":0}', '{"t":"town.go","x":20,"z":58}', '{"t":"town.go","x":[20],"z":{},"yaw":0}', '{"t":"town.go","x":20,"z":58,"yaw":1e9}',
      '{"t":"town.enter","from":"throne"}', '{"t":"town.enter","from":{"out":[0,0]}}', '{"t":"town.leave","via":7}', '{"t":"town.emote","id":"__proto__"}', '{"t":"town.emote"}',
      '{"t":"town.say"}', '{"t":"town.say","text":{"$ne":""}}', '{"t":"town.say","text":["a"]}', '{"t":"town.invite","characterId":{"$ne":null}}', '{"t":"town.invite","characterId":"x"}', '{"t":"town.put","x":0,"z":0}', '{"t":"town."}',
    ];
    for (const m of bad) {
      a.c.ws.send(m);
      expect((await a.c.next('error')).code, m).toBe('invalid');
      await pause(170); // unreadable messages cost ten times as much
    }
    a.c.send('town.go', { x: 0, z: 60, yaw: 0 });
    a.c.send('town.go', { x: 34, z: 57, yaw: 0 });
    expect(await a.c.next('town.put')).toEqual({ t: 'town.put', x: 20, z: 58, yaw: -1.57 });
    await refused(a.c, 'town.say', { text: 'x'.repeat(3000) }, 'too_long');
    await refused(a.c, 'town.say', { text: ' \u200b ' }, 'empty');
    await refused(a.c, 'town.say', { text: 'cheap gold: www.example.com' }, 'no_links');
    await refused(a.c, 'town.say', { text: 'So11111111111111111111111111111111111111112' }, 'no_addresses');
    for (let i = 0; i < 12; i++) a.c.send('town.emote', { id: 'dance' });
    expect((await a.c.next('error')).code).toBe('slow_down');
    await pause(150);
    expect(b.c.inbox.filter((m) => m.n === a.n && m.t === 'town.emote')).toHaveLength(3);
    expect(b.c.inbox.filter((m) => m.t === 'town.say' || (m.t === 'town.f' && m.u.some(([n]) => n === a.n)))).toEqual([]);
  });

  it('is not disturbed by an honest hero sending twelve steps a second', async () => {
    const [a] = await pair(s, [{ from: 'gate' }]);
    const start = performance.now();
    let z = 39;
    while (z < 55) {
      await pause(1000 / 12);
      z = 39 + ((performance.now() - start) / 1000) * TOWN_SPEED;
      a.c.send('town.go', { x: 0, z, yaw: 0 });
    }
    await a.c.next('town.f', (m) => m.u.some((r) => r[0] === a.n && r[2] > 54));
    expect(a.c.inbox.filter((m) => m.t === 'town.put' || m.t === 'error')).toEqual([]);
  });

  it('lets the newest window have the hero, and tells the older one', async () => {
    const [a, b] = await pair(s, [{ from: 'inn' }]);
    const second = await a.p.connect();
    expect(await a.c.gone()).toBe(4000);
    second.send('town.enter', {});
    const state = await second.next('town.state');
    expect(state).toMatchObject({ n: a.n, x: a.state.x, z: a.state.z });
    expect(state.heroes.some((h) => h.characterId === a.id)).toBe(false);
    await pause(700);
    expect(b.c.inbox.filter((m) => m.n === a.n || m.hero?.characterId === a.id)).toEqual([]);
    // Another hero of the same account takes the place of the first.
    await a.p.call('POST', '/characters', { name: `N${a.id.slice(-8)}`, classId: 'mage' });
    expect(await second.gone()).toBe(4001);
    const other = await a.p.connect();
    other.send('town.enter', {});
    await other.next('town.state');
    await b.c.next('town.left', (m) => m.n === a.n, 300);
    await b.c.next('town.join', (m) => m.hero.classId === 'mage');
  });

  it('keeps a hero through a reload and drops them when nobody returns', async () => {
    const [a, b] = await pair();
    a.c.ws.terminate();
    await pause(150);
    const again = await a.p.connect();
    again.send('town.enter', {});
    expect((await again.next('town.state')).n).toBe(a.n);
    await pause(600);
    expect(b.c.inbox.some((m) => m.t === 'town.left' && m.n === a.n)).toBe(false);
    again.ws.close();
    expect(await b.c.next('town.left', (m) => m.n === a.n)).toMatchObject({ via: null });
  });

  it('shows new gear, new levels and parties to the others', async () => {
    const [a, b] = await pair();
    const before = b.state.heroes.find((h) => h.characterId === a.id);
    const weapon = (await a.p.me()).character.items.find((i) => i.slot === 'weapon').id;
    await a.p.call('POST', '/inventory/unequip', { itemId: weapon });
    const { hero } = await b.c.next('town.hero');
    expect(hero).toMatchObject({ n: a.n, characterId: a.id, party: false });
    expect(hero.look.weapon).toBeUndefined();
    expect(hero.power).toBeLessThan(before.power);
    a.c.send('party.create', { floorId: 1, difficultyId: 'normal' });
    expect((await b.c.next('town.hero')).hero.party).toBe(true);
    a.c.send('party.leave', {});
    expect((await b.c.next('town.hero')).hero.party).toBe(false);
  });
});

describe('the town and fights', () => {
  it('takes a hero out when their fight starts, and back in when it is over', async () => {
    const [a, b] = await pair(s, [{ from: 'gate' }]);
    a.c.send('town.go', { x: 0, z: 34, yaw: 3 });
    await pause(400);
    a.c.send('town.go', { x: 0, z: 31, yaw: 3 });
    await b.c.next('town.f', (m) => m.u[0][2] === 31);
    const fightId = await a.p.solo();
    expect(await b.c.next('town.left')).toEqual({ t: 'town.left', n: a.n, via: 'gate' });
    a.c.send('fight.join', { fightId });
    await a.c.next('fight.state');
    await refused(a.c, 'town.enter', {}, 'in_fight');
    expect((await b.c.next('town.counts', (m) => m.counts.climbing[1])).counts.climbing).toEqual({ 1: 1 });
    expect((await s.api(null, 'GET', '/world')).body.counts.climbing).toEqual({ 1: 1 });
    a.c.send('cast', cast('win'));
    await a.c.next('fight.end');
    a.c.send('town.enter', { from: 'gate' });
    const state = await a.c.next('town.state');
    expect([state.x, state.z]).toEqual(placeOf('gate').out);
    expect((await b.c.next('town.join')).hero.top).toBe(1);
    await b.c.next('town.counts', (m) => !m.counts.climbing[1]);
  });

  it('takes a whole party out, and lets one who gives up return before the others', async () => {
    const [a, b] = await pair();
    a.c.send('party.create', { floorId: 1, difficultyId: 'normal' });
    const { code } = (await a.c.next('party', (m) => m.party)).party;
    b.c.send('party.join', { code });
    b.c.send('party.ready', { ready: true });
    await a.c.next('party', (m) => m.party.members[1]?.ready);
    const witness = await visitor();
    a.c.send('party.start', {});
    const { fightId } = await b.c.next('fight.go');
    const gone = [await witness.c.next('town.left'), await witness.c.next('town.left')];
    expect(gone.map((m) => m.n).sort()).toEqual([a.n, b.n].sort());
    for (const { c } of [a, b]) c.send('fight.join', { fightId });
    await b.c.next('f');
    b.c.send('fight.leave', { fightId });
    b.c.send('town.enter', { from: 'gate' });
    await b.c.next('town.state');
    await witness.c.next('town.join', (m) => m.hero.characterId === b.id);
    await refused(b.c, 'town.invite', { characterId: witness.id }, 'party_busy');
    await refused(a.c, 'town.enter', {}, 'in_fight');
  });

  it('tells everyone, signed in or not, how many are where and nothing else', async () => {
    const [a] = await pair();
    const { status, body } = await s.api(null, 'GET', '/world');
    expect(status).toBe(200);
    expect(body).toEqual({ counts: { online: expect.any(Number), town: expect.any(Number), climbing: expect.any(Object) } });
    expect(body.counts.town).toBeGreaterThan(1);
    expect(body.counts.online).toBeGreaterThanOrEqual(body.counts.town);
    expect(JSON.stringify(body)).not.toContain(a.p.name);
    expect((await s.api(null, 'GET', '/me')).status).toBe(401);
  });
});

describe('invitations', () => {
  it('makes a party for the one who asks and brings the other one in', async () => {
    const [a, b] = await pair(s, [{ level: 4, progress: { 1: 1, 2: 2, 3: 1 } }]);
    a.c.send('town.invite', { characterId: b.id });
    const asked = await b.c.next('party.invite');
    expect(asked).toEqual({ t: 'party.invite', from: { characterId: a.id, name: a.p.name, classId: 'warrior', role: 'Tank', level: 4 }, code: expect.stringMatching(/^[A-Z0-9]{5}$/), floorId: 4, difficultyId: 'normal' });
    expect(await a.c.next('party.invited')).toEqual({ t: 'party.invited', name: b.p.name });
    expect((await a.c.next('party', (m) => m.party)).party).toMatchObject({ code: asked.code, leaderId: a.id, floorId: 4, open: false });
    b.c.send('party.join', { code: asked.code });
    await a.c.next('party', (m) => m.party.members.length === 2);
    await refused(a.c, 'town.invite', { characterId: b.id }, 'already_member');
    // Members may ask others along too, and a party stays as it is.
    const third = await visitor();
    b.c.send('town.invite', { characterId: third.id });
    expect(await third.c.next('party.invite')).toMatchObject({ code: asked.code, from: { characterId: b.id }, floorId: 4 });
  });

  it('gives the same answer for strangers in another square and heroes who do not exist', async () => {
    await until(() => small.live.world().town === 0, 'an empty town');
    const [a, b] = await pair(small);
    const far = await visitor(small);
    expect(far.state.heroes).toEqual([]);
    const answers = [];
    for (const characterId of [far.id, '0123456789abcdef01234567']) {
      a.c.send('town.invite', { characterId });
      answers.push(await a.c.next('error'));
    }
    expect(answers[0]).toEqual(answers[1]);
    expect(answers[0].code).toBe('not_here');
    b.c.send('town.leave', {});
    await a.c.next('town.left');
    await refused(a.c, 'town.invite', { characterId: b.id }, 'not_here');
    await refused(a.c, 'town.invite', { characterId: a.id }, 'invite_self');
    await pause(100);
    expect([...far.c.inbox, ...b.c.inbox].filter((m) => m.t === 'party.invite')).toEqual([]);
    expect(a.c.inbox.some((m) => m.party)).toBe(false); // nothing was founded for a refused invitation
  });

  it('asks a pair once a minute, takes a no for longer, and says so', async () => {
    const [a, b] = await pair();
    a.c.send('town.invite', { characterId: b.id });
    const { code } = await b.c.next('party.invite');
    await refused(a.c, 'town.invite', { characterId: b.id }, 'already_invited');
    b.c.send('party.decline', { code: 'AAAAA' });
    b.c.send('party.decline', { code });
    b.c.send('party.decline', { code });
    expect(await a.c.next('party.declined')).toEqual({ t: 'party.declined', name: b.p.name });
    a.c.send('town.invite', { characterId: b.id });
    expect((await a.c.next('error')).message).toContain('turned you down');
    expect(a.c.inbox.filter((m) => m.t === 'party.declined')).toEqual([]);
    expect(b.c.inbox.filter((m) => m.t === 'error' || m.t === 'party.invite')).toEqual([]);
  });

  it('limits how many heroes one can ask, and refuses for a full party', async () => {
    const a = await visitor();
    const crowd = await Promise.all(Array.from({ length: PARTY_LIMIT }, () => visitor()));
    for (const { id } of crowd) a.c.send('town.invite', { characterId: id });
    expect(await a.c.next('error')).toMatchObject({ code: 'slow_down', re: 'town.invite' });
    const answers = await Promise.all(crowd.slice(0, -1).map(({ c }) => outcome(c)));
    expect(new Set(answers.map((m) => m.code)).size).toBe(1);
    // One invite stays outstanding while another hero uses the code for the last place.
    for (const { c } of crowd.slice(1)) c.send('party.join', { code: answers[0].code });
    await a.c.next('party', (m) => m.party?.members.length === PARTY_LIMIT);
    await refused(a.c, 'town.invite', { characterId: crowd[0].id }, 'party_full');
    crowd[0].c.send('party.join', { code: answers[0].code });
    expect(await crowd[0].c.next('error')).toMatchObject({ code: 'party_full', re: 'party.join' });
  });

  it('lets two who asked each other end up in one party', async () => {
    const [a, b] = await pair();
    a.c.send('town.invite', { characterId: b.id });
    const first = await b.c.next('party.invite');
    b.c.send('town.invite', { characterId: a.id });
    const second = await a.c.next('party.invite');
    a.c.send('party.join', { code: second.code });
    const { party } = await a.c.next('party', (m) => m.party?.code === second.code && m.party.members.length === 2);
    expect(party.leaderId).toBe(b.id);
    b.c.send('party.join', { code: first.code });
    expect((await b.c.next('error')).code).toBe('in_party');
    // Without an invitation a party of one still stands in the way, as before.
    const other = await visitor();
    other.c.send('party.create', { floorId: 1, difficultyId: 'normal' });
    await refused(other.c, 'party.join', { code: second.code }, 'in_party');
  });

  it('does not let a hero found two parties at once', async () => {
    const [a, b] = await pair();
    const c = await visitor();
    a.c.send('town.invite', { characterId: b.id });
    a.c.send('town.invite', { characterId: c.id });
    a.c.send('party.create', { floorId: 1, difficultyId: 'normal' });
    const codes = [(await b.c.next('party.invite')).code, (await c.c.next('party.invite')).code];
    expect(codes[0]).toBe(codes[1]);
    expect((await a.c.next('error')).code).toBe('in_party');
  });
});
