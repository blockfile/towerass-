import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { INVENTORY_LIMIT, PARTY_LIMIT, Rng, VOICE_SAMPLES, VOICE_SENDER_BYTES, rollItem } from '@ascension/shared';
import { Fight, Item, RewardGrant } from '../src/models/index.js';
import { createParties } from '../src/net/parties.js';
import { LateFight } from './support/fakeFight.js';
import { cast, database, hero, pause, saved, serve, until } from './support/harness.js';

let stopDb;
let s;
/** Short patience: offline heroes forfeit after 0.3 s, parties drop them after 0.4 s, late loaders are left after 0.2 s. */
let brisk;
/** An engine that cannot settle someone who leaves early. */
let late;
beforeAll(async () => {
  stopDb = await database();
  s = await serve();
  brisk = await serve({ rooms: { offline: 0.3, gather: 0.2 }, partyGrace: 400 });
  late = await serve({ Fight: LateFight });
});
afterAll(async () => {
  await Promise.all([s, brisk, late].map((x) => x?.stop()));
  await stopDb?.();
});

const single = async (server, options) => {
  const p = await server.player(options);
  return { p, id: p.id, c: await p.connect() };
};
const create = async ({ c }, options) => {
  c.send('party.create', { floorId: 1, difficultyId: 'normal', ...options });
  return (await c.next('party', (m) => m.party)).party;
};

describe('party communication', () => {
  it('delivers cleaned messages inside the party, rejects outsiders, stale rooms, links and spam', async () => {
    const { team: [a, b], code } = await s.party(2);
    const stranger = await single(s);
    stranger.c.send('party.say', { code, text: 'hi' });
    expect((await stranger.c.next('error')).code).toBe('no_party');
    a.c.send('party.say', { code: '00000', text: 'old room' });
    expect((await a.c.next('error')).code).toBe('party_changed');
    a.c.send('party.say', { code, text: 'https://example.com' });
    expect((await a.c.next('error')).code).toBe('no_links');
    a.c.send('party.say', { code, characterId: b.id, name: 'False', text: '  pick\n  left  ' });
    expect(await b.c.next('party.say')).toMatchObject({ characterId: a.id, name: a.p.name, text: 'pick left' });
    expect(stranger.c.inbox.some(m => m.t === 'party.say')).toBe(false);
    for (let i = 0; i < 5; i++) a.c.send('party.say', { code, text: 'hello' });
    expect((await a.c.next('error')).code).toBe('slow_down');
  });

  it('relays each speaker to all other members of a full party and requires opt-in again after disconnect', async () => {
    const { team, code } = await s.party(PARTY_LIMIT);
    const [first, second] = team;
    for (const { c } of team) c.send('party.voice', { code, mode: 'mic' });
    await first.c.next('party', m => m.party?.members.length === PARTY_LIMIT && m.party.members.every(x => x.voice === 'mic'));
    const audio = Buffer.alloc(VOICE_SAMPLES, 45);
    for (const { c } of team) c.ws.send(audio);
    await Promise.all(team.map(async ({ c, id }) => {
      const peers = new Set(team.map(m => m.id).filter(x => x !== id));
      for (let i = 1; i < PARTY_LIMIT; i++) {
        const { frame } = await c.next('voice');
        expect(peers.delete(frame.subarray(0, VOICE_SENDER_BYTES).toString('hex'))).toBe(true);
      }
    }));
    second.c.ws.close();
    await first.c.next('party', m => m.party.members[1]?.online === false);
    const back = await second.p.connect();
    const state = await back.next('party', m => m.party);
    expect(state.party.members[1].voice).toBeUndefined();
    first.c.ws.send(audio);
    first.c.send('party.say', { code, text: 'welcome back' });
    await back.next('party.say');
    expect(back.inbox.some(m => m.t === 'voice')).toBe(false);
  });

  it('keeps party voice and text during a fight and stops relaying on kick', async () => {
    const { team: [a, b, c], code } = await s.party(3);
    const audio = Buffer.alloc(VOICE_SAMPLES, 42);
    b.c.send('party.voice', { code, mode: 'listen' });
    a.c.send('party.voice', { code, mode: 'mic' });
    await a.c.next('party', m => m.party.members[1].voice === 'listen' && m.party.members[0].voice === 'mic');
    b.c.ws.send(audio);
    a.c.send('party.start');
    const { fightId } = await a.c.next('fight.go');
    for (const p of [a, b, c]) p.c.send('fight.join', { fightId });
    await b.c.next('f');
    a.c.ws.send(audio);
    const { frame } = await b.c.next('voice');
    expect(frame.subarray(0, VOICE_SENDER_BYTES).toString('hex')).toBe(a.id);
    expect(frame.subarray(VOICE_SENDER_BYTES)).toEqual(audio);
    a.c.send('party.say', { code, text: 'hold the gate' });
    expect((await c.c.next('party.say')).text).toBe('hold the gate');
    expect([a, c].every(p => p.c.inbox.every(m => m.t !== 'voice'))).toBe(true);
    a.c.send('party.kick', { characterId: b.id });
    await b.c.next('party', m => !m.party);
    a.c.ws.send(audio);
    b.c.send('party.voice', { code, mode: 'mic' });
    expect((await b.c.next('error', m => m.re === 'party.voice')).code).toBe('no_party');
    expect(b.c.inbox.some(m => m.t === 'voice')).toBe(false);
  });
});

describe('forming a party', () => {
  it('releases a deleted leader’s spot and passes leadership on immediately', async () => {
    const { team: [lead, mate] } = await s.party(2);
    mate.c.forget();
    const response = await lead.p.call('POST', `/characters/${lead.id}/delete`, { name: lead.p.name });
    expect(response.status).toBe(200);
    expect(await lead.c.gone()).toBe(4001);
    const { party } = await mate.c.next('party', (m) => m.party?.members.length === 1);
    expect(party.leaderId).toBe(mate.id);
  });

  it('shows every member what the others are', async () => {
    const { team, code } = await s.party(3, { heroes: [{ classId: 'warrior' }, { classId: 'mage' }, { classId: 'cleric' }] });
    expect(code).toMatch(/^[ACDEFGHJKMNPQRTWXY34679]{5}$/);
    team[2].c.forget();
    team[2].c.send('party.join', { code: code.toLowerCase() }); // already in: just shows it again
    const { party } = await team[2].c.next('party', (m) => m.party.members[2].ready);
    expect(party).toMatchObject({ code, leaderId: team[0].id, floorId: 1, difficultyId: 'normal', open: false, fighting: false });
    expect(party.members.map((m) => [m.characterId, m.classId, m.ready, m.online])).toEqual([
      [team[0].id, 'warrior', false, true], [team[1].id, 'mage', true, true], [team[2].id, 'cleric', true, true],
    ]);
    expect(party.members[0]).toMatchObject({ level: 1, power: expect.any(Number), look: { weapon: { rarity: 'common' } } });
    expect(party.members[0].progress).toBeUndefined();
  });

  it('gives the last place to one of several who want it at once', async () => {
    expect(PARTY_LIMIT).toBe(8);
    const { team, code } = await s.party(PARTY_LIMIT - 1);
    team[0].c.send('party.set', { open: true });
    await team[0].c.next('party', m => m.party.open);
    const wanting = await Promise.all([single(s), single(s), single(s)]);
    for (const { c } of wanting) c.send('party.join', { code });
    const answers = await Promise.all(wanting.map(({ c }) => until(() => c.inbox.find((m) => m.t === 'error' || m.party), 'an answer')));
    expect(answers.filter((m) => m.t === 'party')).toHaveLength(1);
    expect(answers.find(m => m.party).party.members).toHaveLength(PARTY_LIMIT);
    const { c } = wanting[answers.findIndex(m => m.t === 'error')];
    c.send('party.list');
    expect((await c.next('party.list')).parties.map(p => p.code)).not.toContain(code);
    expect(answers.filter((m) => m.t === 'error').map((m) => m.code)).toEqual(['party_full', 'party_full']);
  });

  it('lists open parties only, without gear', async () => {
    const hidden = await create(await single(s));
    const open = await create(await single(s), { open: true });
    const { c } = await single(s);
    c.send('party.list');
    const { parties } = await c.next('party.list');
    expect(parties.map((p) => p.code)).toContain(open.code);
    expect(parties.map((p) => p.code)).not.toContain(hidden.code);
    expect(parties[0].members[0].look).toBeUndefined();
  });

  const refused = async (who, t, data, reason) => {
    who.c.send(t, data);
    expect(await who.c.next('error')).toMatchObject({ code: reason, re: t });
  };

  it('refuses what is not allowed', async () => {
    const { team, code } = await s.party(2);
    const [lead, mate] = team;
    const entry = { floorId: 1, difficultyId: 'normal' };
    await refused(mate, 'party.set', { floorId: 1 }, 'not_leader');
    await refused(mate, 'party.start', {}, 'not_leader');
    await refused(mate, 'party.kick', { characterId: lead.id }, 'not_leader');
    await refused(mate, 'party.create', entry, 'in_party');
    await refused(lead, 'party.set', { floorId: 2 }, 'locked');
    await refused(lead, 'party.kick', { characterId: lead.id }, 'kick_self');
    const other = await single(s);
    await refused(other, 'party.join', { code: 'AAAAA' }, 'no_such_party');
    await refused(other, 'party.leave', {}, 'no_party');
    await refused(other, 'party.create', { ...entry, floorId: 2 }, 'locked');
    await other.p.solo();
    await refused(other, 'party.join', { code }, 'in_fight');
    await refused(other, 'party.create', entry, 'in_fight');
  });

  it('requires previous clears and resets readiness when the leader switches routes', async () => {
    const { team: first } = await s.party(2, { heroes: [{ progress: { 1: 1 } }, {}] });
    await refused(first[0], 'party.set', { quick:true }, 'first_visit');
    const { team } = await s.party(2, { heroes: [{ progress: { 1: 1 } }, { progress: { 1: 2 } }] });
    const [lead, mate] = team;
    await refused(mate, 'party.set', { quick:true }, 'not_leader');
    lead.c.send('party.set', { quick:true });
    const { party } = await lead.c.next('party', m => m.party.quick);
    expect(party.canFarm).toBe(true);
    expect(party.members.every(m => !m.ready)).toBe(true);
  });

  it('clears ready flags when the floor changes and needs everyone ready to start', async () => {
    const { team } = await s.party(2, { heroes: [{ level: 2, progress: { 1: 1 } }, { level: 2 }] });
    const [lead, mate] = team;
    lead.c.send('party.set', { floorId: 2 });
    const { party } = await lead.c.next('party', (m) => m.party.floorId === 2);
    expect(party.members.every((m) => !m.ready)).toBe(true);
    lead.c.send('party.start');
    expect((await lead.c.next('error')).code).toBe('not_ready');
    mate.c.send('party.ready', { ready: true });
    await lead.c.next('party', (m) => m.party.members[1].ready);
    lead.c.send('party.set', { open: true }); // opening the party is no reason to ask again
    expect((await lead.c.next('party', (m) => m.party.open)).party.members[1].ready).toBe(true);
  });

  it('names who has a full bag, and starts once there is room', async () => {
    const { team } = await s.party(2);
    const [lead, mate] = team;
    const ring = rollItem(new Rng(2), { templateId: 'en.ring', rarity: 'common', level: 1 });
    const items = await Item.insertMany(Array.from({ length: INVENTORY_LIMIT }, () => ({ ...ring, characterId: mate.id })));
    lead.c.send('party.start');
    expect(await lead.c.next('error')).toMatchObject({ code: 'bag_full', re: 'party.start', message: expect.stringContaining(mate.p.name) });
    s.live.heroChanged(mate.id);
    await lead.c.next('party', (m) => m.party.members[1].bagFull && !m.party.members[0].bagFull);
    await mate.p.call('POST', '/inventory/dispose', { itemIds: [String(items[0]._id)], mode: 'sell' });
    await lead.c.next('party', (m) => m.party.members[1].bagFull === false);
    lead.c.send('party.start');
    await Promise.all(team.map(({ c }) => c.next('fight.go')));
  });

  it('passes the lead on, to a floor the new leader can enter, and closes when empty', async () => {
    const { team, code } = await s.party(3, { floorId: 2, heroes: [{ level: 2, progress: { 1: 1 } }, { level: 2 }, { level: 2 }] });
    const [lead, mate, third] = team;
    lead.c.send('party.leave');
    await lead.c.next('party', (m) => !m.party);
    const { party } = await mate.c.next('party', (m) => m.party.members.length === 2 && m.party.leaderId !== lead.id);
    expect(party).toMatchObject({ leaderId: mate.id, floorId: 1 });
    mate.c.send('party.kick', { characterId: third.id });
    await third.c.next('party', (m) => !m.party);
    expect((await third.c.next('error')).code).toBe('kicked');
    mate.c.send('party.leave');
    await mate.c.next('party', (m) => !m.party);
    lead.c.send('party.join', { code });
    expect((await lead.c.next('error')).code).toBe('no_such_party');
  });

  it('keeps the place of someone who drops for a moment, but not for long', async () => {
    const { team } = await brisk.party(3);
    const [lead, mate, third] = team;
    mate.c.ws.terminate();
    const away = (await third.c.next('party', (m) => m.party.members.some((x) => !x.online))).party;
    expect(away.members[1]).toMatchObject({ characterId: mate.id, online: false, ready: false });
    lead.c.send('party.start');
    expect((await lead.c.next('error')).code).toBe('not_ready');
    const back = await mate.p.connect();
    expect((await back.next('party')).party.members[1]).toMatchObject({ characterId: mate.id, online: true });
    await pause(500);
    third.c.forget();
    lead.c.ws.terminate();
    const { party } = await third.c.next('party', (m) => m.party.members.length === 2);
    expect(party.leaderId).toBe(mate.id);
  });

  it('shows new gear to the others', async () => {
    const { team } = await s.party(2);
    const [lead, mate] = team;
    const weapon = (await mate.p.me()).character.items.find((i) => i.slot === 'weapon').id;
    await mate.p.call('POST', '/inventory/unequip', { itemId: weapon });
    const { party } = await lead.c.next('party', (m) => !m.party.members[1].look.weapon);
    expect(party.members[1].power).toBeLessThan(party.members[0].power);
  });

  it('keeps the newest of two changes that overtake each other', async () => {
    const told = [];
    let role = 'Tank';
    let wait = null;
    const parties = createParties({
      gateway: { send() {}, isOnline: () => true, broadcast: (_ids, m) => told.push(m.party) },
      inFight: () => false,
      launch() {},
      async load(characterId) {
        const hero = { characterId, name: 'Ada', classId: 'cleric', level: 9, role, power: 1, look: {}, progress: {} };
        await wait;
        return hero;
      },
    });
    const roles = () => told.splice(0).map((p) => p.members.find((m) => m.characterId === 'a')?.role);
    await parties.handle('b', { t: 'party.create', floorId: 1, difficultyId: 'normal', open: false });
    const [{ code }] = told;
    await parties.handle('a', { t: 'party.join', code });
    expect(roles()).toEqual([undefined, 'Tank']);
    let open;
    wait = new Promise((r) => (open = r));
    role = 'Healer';
    const slow = parties.refresh('a');
    wait = null;
    role = 'Buffer';
    await parties.refresh('a');
    open();
    await slow;
    expect(roles()).toEqual(['Buffer']);
    // Who leaves and comes back while a change is loading is not given the old one either.
    wait = new Promise((r) => (open = r));
    role = 'Healer';
    const late = parties.refresh('a');
    wait = null;
    role = 'Control';
    parties.handle('a', { t: 'party.leave' });
    await parties.handle('a', { t: 'party.join', code });
    open();
    await late;
    parties.close();
    expect(roles()).toEqual([undefined, 'Control']);
  });
});

describe('fighting together', () => {
  it.each([3, PARTY_LIMIT])('takes %i heroes in, pays each once, and keeps the party', async (count) => {
    const { team, code, fightId } = await s.battle(count, { heroes: [{ potions: { health: 3, mana: 3 } }] });
    team[1].c.send('in', { x: 5, z: 5, yaw: 0, at: 0 });
    await team[2].c.next('f', (m) => m.u.some((u) => u.id === team[1].id && u.x === 5));
    team[0].c.send('potion', { id: 'mana' });
    const guest = await single(s);
    guest.c.send('party.join', { code });
    expect((await guest.c.next('error')).code).toBe('party_busy');
    team[1].c.send('cast', cast('win'));
    const results = await Promise.all(team.map(async ({ c }) => (await c.next('fight.end')).result));
    for (const r of results) {
      expect(r).toMatchObject({ won: true, exp: 50, gold: 100, firstClear: true, progressed: true });
      expect(r.team).toHaveLength(count);
    }
    expect(await RewardGrant.countDocuments({ fightId })).toBe(count);
    expect((await hero(team[0].id)).potions).toMatchObject({ health: 3, mana: 2 });
    const { party } = await team[0].c.next('party', (m) => !m.party.fighting && m.party.members.every((x) => !x.ready));
    expect(party.code).toBe(code);
    expect(party.members).toHaveLength(count);
  });

  it('starts one fight when asked twice at once', async () => {
    const { team } = await s.party(2);
    team[0].c.send('party.start');
    team[0].c.send('party.start');
    await team[1].c.next('fight.go');
    expect((await team[0].c.next('error')).code).toBe('party_busy');
    expect(await Fight.countDocuments({ 'members.characterId': team[0].id })).toBe(1);
  });

  it('settles the race between a party start and a member entering alone', async () => {
    const { team } = await s.party(2);
    team[0].c.send('party.start');
    const alone = (await team[1].p.call('POST', '/fights', { floorId: 1, difficultyId: 'normal' })).status === 201;
    const answer = await until(() => team[0].c.inbox.find((m) => m.t === 'fight.go' || m.t === 'error'), 'an answer');
    expect(answer.t).toBe(alone ? 'error' : 'fight.go');
    const [lead, mate] = await Promise.all(team.map(({ id }) => hero(id)));
    expect(mate.fightId).not.toBeNull();
    // Whoever lost the race holds no claim and lost no potions.
    if (alone) expect(lead).toMatchObject({ fightId: null, potions: { health: 2, mana: 1 } });
    else expect(lead.fightId).toEqual(mate.fightId);
  });

  it('gives loot but no progress above what a hero has unlocked', async () => {
    const { team } = await s.battle(2, { floorId: 5, heroes: [{ level: 5, progress: { 1: 1, 2: 1, 3: 1, 4: 1 } }, { level: 5 }] });
    team[0].c.send('cast', cast('win'));
    const [lead, guest] = await Promise.all(team.map(async ({ c }) => (await c.next('fight.end')).result));
    expect(lead).toMatchObject({ firstClear: true, progressed: true });
    expect(guest).toMatchObject({ won: true, gold: 100, firstClear: false, progressed: false });
    expect((await hero(team[0].id)).progress).toEqual({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 });
    expect((await hero(team[1].id)).progress).toEqual({});
  });

  it('goes on while someone is away and takes them back', async () => {
    const { team, fightId } = await s.battle(2);
    const [lead, mate] = team;
    mate.c.ws.terminate();
    const away = await lead.c.next('f', (m) => m.u.some((u) => !u.online));
    await pause(300);
    const back = await mate.p.connect();
    expect((await back.next('party')).party).toMatchObject({ fighting: true });
    back.send('fight.join', { fightId });
    const state = await back.next('fight.state');
    expect(state.now).toBeGreaterThan(away.now + 0.2);
    expect(state.fight.you).toBe(mate.id);
    lead.c.forget();
    await lead.c.next('f', (m) => m.u.every((u) => u.online));
    lead.c.send('fight.leave', { fightId });
    back.send('fight.leave', { fightId });
    expect((await saved(fightId)).status).toBe('lost');
  });

  it('begins without a member who never loads, and forfeits them', async () => {
    const { team } = await brisk.party(2);
    team[0].c.send('party.start');
    const { fightId } = await team[0].c.next('fight.go');
    team[0].c.send('fight.join', { fightId });
    await team[0].c.next('f', (m) => m.u.some((u) => !u.online));
    await team[0].c.next('f', (m) => m.u.some((u) => !u.alive));
    team[0].c.send('cast', cast('win'));
    expect((await team[0].c.next('fight.end')).result.won).toBe(true);
    await saved(fightId);
    expect(await hero(team[1].id)).toMatchObject({ gold: 80, wins: 0, runs: 1, fightId: null, progress: {} });
  });

  it('settles a leaver at once, who can then fight elsewhere', async () => {
    const { team, fightId } = await s.battle(2);
    const [lead, mate] = team;
    lead.c.send('fight.leave', { fightId }); // the leader may leave too: the fight belongs to nobody
    expect((await lead.c.next('fight.end')).result).toMatchObject({ won: false, gold: 20 });
    const next = await lead.p.solo();
    mate.c.send('cast', cast('win'));
    expect((await mate.c.next('fight.end')).result.won).toBe(true);
    expect((await saved(fightId)).members.map((m) => m.result.won)).toEqual([false, true]);
    expect(await RewardGrant.countDocuments({ fightId })).toBe(2);
    expect(String((await hero(lead.id)).fightId)).toBe(next);
    lead.c.send('fight.join', { fightId: next });
    await lead.c.next('fight.state');
  });

  it('never lets a leaver share the win, even when they are settled at the end', async () => {
    const { team, fightId } = await late.battle(2);
    const [lead, mate] = team;
    lead.c.send('fight.leave', { fightId });
    await mate.c.next('f', (m) => m.u.some((u) => !u.alive));
    lead.c.send('fight.join', { fightId });
    expect((await lead.c.next('error')).code).toBe('no_room');
    mate.c.send('cast', cast('win'));
    expect((await mate.c.next('fight.end')).result.won).toBe(true);
    expect((await lead.c.next('fight.end')).result).toMatchObject({ won: false, gold: 20, firstClear: false });
  });

  it('ends without penalty for everyone when the fight breaks', async () => {
    const { team, fightId } = await s.battle(3);
    team[0].c.send('cast', cast('boom'));
    for (const { c } of team) expect((await c.next('fight.end')).result.aborted).toBe(true);
    expect((await saved(fightId)).status).toBe('aborted');
    for (const { id } of team) expect(await hero(id)).toMatchObject({ fightId: null, runs: 0, potions: { health: 2, mana: 1 } });
  });
});
