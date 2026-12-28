import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FOUNTAIN, JUMP_TIME, SPRINT, seatNear, PLACES, Rng, TOWN_BODY, TOWN_LIMIT, TOWN_SOLIDS, TOWN_SPAWN, TOWN_SPEED, placeOf, townFree, townPath, townStep } from '@ascension/shared';
import { createTown, wayLength } from '../src/net/town.js';

/** Messages to each hero, in order. A slow hero misses droppable ones. */
function fakeGateway() {
  const boxes = new Map();
  const box = (id) => boxes.get(id) ?? boxes.set(id, []).get(id);
  const slow = new Set();
  const accounts = new Map();
  const broadcasts = [];
  return {
    slow, accounts, broadcasts,
    send: (id, m) => box(id).push(structuredClone(m)),
    broadcast(ids, m, { droppable = false } = {}) {
      broadcasts.push(m);
      const skipped = ids.filter((id) => droppable && slow.has(id));
      for (const id of ids) if (!skipped.includes(id)) box(id).push(structuredClone(m));
      return skipped;
    },
    accountOf: (id) => accounts.get(id) ?? `account of ${id}`,
    /** Everything `id` was sent, of one type or of all, and forget it. */
    read(id, t) {
      const all = boxes.get(id) ?? [];
      boxes.set(id, t ? all.filter((m) => m.t !== t) : []);
      return t ? all.filter((m) => m.t === t) : all;
    },
    hush: () => boxes.clear(),
  };
}

let gateway;
let town;
let facts;
let parties;
let fighting;
let hold;
let news;
const make = (settings) =>
  createTown({
    gateway,
    async load(id) {
      const hero = { characterId: id, name: `Hero ${id}`, classId: 'mage', role: 'Control', level: 3, power: 120, look: { weapon: { rarity: 'rare', enhance: 2, region: 'forest' } }, progress: { 1: 2, 2: 1 }, ...facts.get(id) };
      await hold.get(id);
      return hero;
    },
    inFight: (id) => fighting.has(id),
    inParty: (id) => parties.some((p) => p.includes(id)),
    matesOf: (id) => (parties.find((p) => p.includes(id)) ?? []).filter((other) => other !== id),
    world: () => news,
    invite: vi.fn(),
    settings,
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] });
  gateway = fakeGateway();
  facts = new Map();
  parties = [];
  fighting = new Set();
  hold = new Map();
  news = { online: 1, climbing: {} };
  town = make();
});
afterEach(() => {
  town.close();
  vi.useRealTimers();
});

const wait = (seconds) => vi.advanceTimersByTime(seconds * 1000);
const enter = async (id, from) => {
  await town.handle(id, { t: 'town.enter', from });
  return gateway.read(id, 'town.state').at(-1);
};
const go = (id, x, z, yaw = 0) => town.handle(id, { t: 'town.go', x, z, yaw });
const leave = (id, via) => town.handle(id, { t: 'town.leave', via });
const emote = (id, name = 'wave') => town.handle(id, { t: 'town.emote', id: name });
const say = (id, text) => town.handle(id, { t: 'town.say', text });
/** Where `id` stands, as someone who has just come in sees it. */
async function seen(id) {
  const { heroes } = await enter('witness');
  leave('witness');
  return heroes.find((h) => h.characterId === id);
}
/** Walk along the way to a point, `step` seconds between messages. Returns where the hero really got to. */
function walk(id, from, to, { speed = TOWN_SPEED, step = 0.09, limit = 60 } = {}) {
  let [x, z] = from;
  const way = townPath(x, z, ...to);
  for (let t = 0; way.length && t < limit; t += step) {
    let left = speed * step;
    while (way.length && left > 0) {
      const d = Math.hypot(way[0][0] - x, way[0][1] - z);
      const k = d <= left ? 1 : left / d;
      [x, z] = [x + (way[0][0] - x) * k, z + (way[0][1] - z) * k];
      left -= d;
      if (k === 1) way.shift();
    }
    wait(step);
    go(id, x, z);
  }
  return [x, z];
}

describe('entering', () => {
  it('shows a newcomer to the others and the others to the newcomer', async () => {
    const a = await enter('a');
    expect(a).toMatchObject({ n: 1, yaw: 3.14, heroes: [], counts: { online: 1, town: 1, climbing: {} } });
    expect(Math.hypot(a.x - TOWN_SPAWN.x, a.z - TOWN_SPAWN.z)).toBeLessThan(3.1);
    const b = await enter('b');
    expect(b.heroes).toEqual([{
      n: 1, characterId: 'a', name: 'Hero a', classId: 'mage', role: 'Control', level: 3, power: 120, look: { weapon: { rarity: 'rare', enhance: 2, region: 'forest' } }, top: 2, party: false, x: a.x, z: a.z, yaw: a.yaw,
    }]);
    expect(gateway.read('a')).toEqual([{ t: 'town.join', hero: { ...b.heroes[0], n: 2, characterId: 'b', name: 'Hero b', x: b.x, z: b.z } }]);
    leave('b');
    expect(gateway.read('a', 'town.left')).toEqual([{ t: 'town.left', n: 2, via: null }]);
    expect(gateway.read('b')).toEqual([]);
  });

  it('puts everyone on free ground', async () => {
    for (let i = 0; i < 40; i++) {
      const s = await enter(`h${i}`);
      expect(townFree(s.x, s.z, TOWN_BODY, 0.02)).toBe(true);
    }
  });

  it('remembers where a hero stood for two minutes, and starts a new visit after that', async () => {
    const s = await enter('a');
    const at = walk('a', [s.x, s.z], [20, 95]);
    leave('a');
    wait(119);
    const back = await enter('a');
    expect(back.x).toBeCloseTo(at[0], 1);
    expect(back.z).toBeCloseTo(at[1], 1);
    leave('a');
    wait(121);
    expect(Math.abs((await enter('a')).x - TOWN_SPAWN.x)).toBeLessThan(3.1);
  });

  it('brings heroes out of the door they went in by, and never leaves them in the gate', async () => {
    for (const p of PLACES) {
      const s = await enter('a', p.id);
      expect([s.x, s.z]).toEqual(p.out);
      expect(s.yaw).toBeCloseTo(p.yaw, 2);
      wait(2);
    }
    const gate = placeOf('gate');
    await enter('a', 'gate');
    walk('a', gate.out, gate.door);
    leave('a', 'gate');
    expect((await enter('a')).z).toBe(gate.out[1]);
    // The same for a page that was closed while standing there.
    walk('a', gate.out, gate.door);
    town.disconnected('a');
    expect((await enter('a')).z).toBe(gate.out[1]);
  });

  it('tells which door someone took only when they stood at it', async () => {
    await enter('a');
    await enter('b', 'forge');
    leave('b', 'vault');
    await enter('b', 'forge');
    leave('b', 'forge');
    expect(gateway.read('a', 'town.left').map((m) => m.via)).toEqual([null, 'forge']);
  });

  it('refuses heroes in a fight and those who come and go too fast', async () => {
    fighting.add('a');
    await expect(enter('a')).rejects.toMatchObject({ code: 'in_fight' });
    let visits = 0;
    await expect((async () => {
      for (; visits < 50; visits++) {
        await enter('b');
        leave('b');
      }
    })()).rejects.toMatchObject({ code: 'slow_down' });
    expect(visits).toBe(8);
  });

  it('forgets an entry when the hero goes elsewhere before it is ready', async () => {
    const goings = [() => town.disconnected('a'), () => town.remove('a', 'gate'), () => leave('a')];
    for (const going of goings) {
      let open;
      hold.set('a', new Promise((r) => (open = r)));
      const entry = town.handle('a', { t: 'town.enter' });
      going();
      open();
      await entry;
      expect(gateway.read('a')).toEqual([]);
      expect(town.counts().town).toBe(0);
    }
    let open;
    hold.set('a', new Promise((r) => (open = r)));
    const entry = town.handle('a', { t: 'town.enter' });
    fighting.add('a');
    open();
    await expect(entry).rejects.toMatchObject({ code: 'in_fight' });
    expect(town.size()).toBe(0);
  });
});

describe('squares', () => {
  it('opens a second one for the 41st hero, who hears nothing of the first', async () => {
    for (let i = 0; i < TOWN_LIMIT; i++) await enter(`h${i}`);
    expect(town.size()).toBe(1);
    gateway.hush();
    const late = await enter('late');
    expect(town.size()).toBe(2);
    expect(late).toMatchObject({ n: 1, heroes: [], counts: { town: 41 } });
    say('h1', 'hello');
    emote('h2');
    go('h3', TOWN_SPAWN.x, TOWN_SPAWN.z + 4);
    leave('h4');
    wait(1);
    expect(gateway.read('late').filter((m) => m.t !== 'town.counts')).toEqual([]);
    say('late', 'anyone?');
    expect(gateway.read('h1').some((m) => m.text === 'anyone?')).toBe(false);
  });

  it('fills the fullest square with room and closes empty ones', async () => {
    town.close();
    town = make({ limit: 3 });
    for (const id of ['a', 'b', 'c', 'd']) await enter(id);
    leave('a');
    expect((await enter('e')).heroes.map((h) => h.characterId)).toEqual(['b', 'c']);
    expect((await enter('f')).heroes.map((h) => h.characterId)).toEqual(['d']);
    leave('d');
    leave('f');
    expect(town.size()).toBe(1);
  });

  it('keeps a party together where there is room', async () => {
    town.close();
    town = make({ limit: 3 });
    for (const id of ['a', 'b', 'c', 'd']) await enter(id);
    leave('b');
    parties = [['d', 'e', 'f', 'g']];
    // The first square is fuller, but their friend is in the second.
    expect((await enter('e')).heroes.map((h) => h.characterId)).toEqual(['d']);
    expect((await enter('f')).heroes.map((h) => h.characterId)).toEqual(['d', 'e']);
    expect((await enter('g')).heroes.map((h) => h.characterId)).toEqual(['a', 'c']);
    // A later visit brings the last one over as soon as someone has made room.
    leave('d');
    gateway.hush();
    expect((await enter('g')).heroes.map((h) => h.characterId)).toEqual(['e', 'f']);
    expect(gateway.read('a', 'town.left')).toHaveLength(1);
  });

  it('never gives a number twice while the square stands', async () => {
    await enter('a');
    const numbers = [];
    for (let i = 0; i < 5; i++) {
      numbers.push((await enter('b')).n);
      leave('b');
    }
    expect(numbers).toEqual([2, 3, 4, 5, 6]);
  });
});

describe('walking', () => {
  it('charges a step past a corner for the way round it', () => {
    const houses = TOWN_SOLIDS.filter((s) => s.w >= 8 && s.d >= 8);
    expect(houses.length).toBeGreaterThan(4);
    for (const s of houses) {
      const world = (u, v) => [s.x + u * s.cos + v * s.sin, s.z - u * s.sin + v * s.cos];
      for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const from = world(p * (s.w / 2 - 3), q * (s.d / 2 + 0.5));
        const to = world(p * (s.w / 2 + 0.5), q * (s.d / 2 - 4));
        expect(Math.hypot(from[0] - to[0], from[1] - to[1])).toBeLessThan(5.8);
        expect(wayLength(...from, ...to), `${from} to ${to}`).toBeGreaterThan(6.8);
      }
    }
    const [a, b] = [[3.5, 84 - 2.6], [3.5, 84 + 2.6]];
    expect(wayLength(...a, ...b)).toBeGreaterThan(5.35);
  });

  it('knows the steps of an honest hero on a very slow computer', () => {
    const rng = new Rng(4);
    const step = TOWN_SPEED / 4;
    let [x, z] = [TOWN_SPAWN.x, TOWN_SPAWN.z];
    let slides = 0;
    for (let i = 0; i < 1500; i++) {
      const turn = rng.range(0, Math.PI * 2);
      for (let k = 0; k < 6; k++) {
        const next = townStep(x, z, Math.sin(turn) * step, Math.cos(turn) * step);
        const length = wayLength(x, z, ...next);
        expect(length, `${x}, ${z} to ${next}`).toBeLessThan(step * 1.15);
        if (length > Math.hypot(next[0] - x, next[1] - z) + 1e-9) slides += 1;
        [x, z] = next;
      }
    }
    expect(slides).toBeGreaterThan(20);
  });

  it('lets an honest hero reach every place, also on an uneven connection', async () => {
    let at = [0, 97];
    let s = await enter('a');
    at = walk('a', [s.x, s.z], at);
    for (const p of [...PLACES, PLACES[2], PLACES[4]]) {
      at = walk('a', at, p.door);
      expect(Math.hypot(at[0] - p.door[0], at[1] - p.door[1])).toBeLessThan(0.05);
    }
    // Everything of the last half second arrives at once.
    s = await enter('b', 'gate');
    for (let i = 0; i < 48; i++) {
      wait(0.085);
      if (i % 6 === 5) for (let k = i - 5; k <= i; k++) go('b', 0, 39 + (k + 1) * TOWN_SPEED * 0.085);
    }
    expect(gateway.read('a', 'town.put')).toEqual([]);
    expect(gateway.read('b', 'town.put')).toEqual([]);
    expect((await seen('b')).z).toBeCloseTo(39 + 48 * TOWN_SPEED * 0.085, 1);
  });

  it('accepts sliding along walls and round corners at a low frame rate', async () => {
    let [x, z] = placeOf('forge').out;
    await enter('a', 'forge');
    let turn = 0;
    for (let i = 0; i < 900; i++) {
      if (i % 9 === 0) turn += 2.4;
      const step = i % 5 ? 0.09 : 0.2;
      // As a client moves: many small slides between two messages.
      for (let k = 0; k < 6; k++) [x, z] = townStep(x, z, (Math.sin(turn) * TOWN_SPEED * step) / 6, (Math.cos(turn) * TOWN_SPEED * step) / 6);
      wait(step);
      go('a', Math.round(x * 100) / 100, Math.round(z * 100) / 100);
    }
    expect(gateway.read('a', 'town.put')).toEqual([]);
  });

  it('reserves a nearby seat once, synchronizes posture and frees it on movement or departure', async () => {
    const a = await enter('a'), b = await enter('b');
    const target = [FOUNTAIN.x, FOUNTAIN.z + FOUNTAIN.r + TOWN_BODY + .05];
    const { id } = seatNear(...target);
    const claim = (who, sitting) => town.handle(who, { t: 'town.seat', seat: { id, sitting } });
    await claim('a', true);
    expect(gateway.read('a', 'town.seat')[0].seat).toBeNull();
    expect(gateway.read('b', 'town.seat')).toHaveLength(0);
    walk('a', [a.x, a.z], target);
    walk('b', [b.x, b.z], target);
    await claim('a', false);
    await claim('a', true);
    expect(gateway.read('b', 'town.seat').map((m) => m.seat)).toEqual([{ id, sitting: false }, { id, sitting: true }]);
    expect((await enter('a')).seat).toEqual({ id, sitting: true });
    expect((await seen('a')).seat).toEqual({ id, sitting: true });
    await claim('b', true);
    expect(gateway.read('b', 'town.seat')[0]).toMatchObject({ n: b.n, seat: null, taken: true });
    wait(.2);
    go('a', target[0], target[1] + .5);
    expect(gateway.read('b', 'town.seat')[0]).toMatchObject({ n: a.n, seat: null });
    await claim('b', true);
    expect((await seen('b')).seat).toEqual({ id, sitting: true });
    leave('b');
    await claim('a', true);
    expect((await seen('a')).seat).toEqual({ id, sitting: true });
    await town.handle('a', { t: 'town.seat', seat: null });
    expect((await seen('a')).seat).toBeUndefined();
  });

  it('passes a jump to others once and verifies sprint steps against the town map', async () => {
    const { n, x, z } = await enter('a');
    await enter('b');
    const leap = () => town.handle('a', { t: 'town.jump' });
    await leap();
    await leap();
    expect(gateway.read('b', 'town.jump')).toEqual([{ t: 'town.jump', n }]);
    expect(gateway.read('a', 'town.jump')).toHaveLength(0);
    wait(JUMP_TIME + .01);
    await leap();
    expect(gateway.read('b', 'town.jump')).toHaveLength(1);
    for (let i = 1; i <= 30; i++) {
      wait(.1);
      await town.handle('a', { t: 'town.go', sprint: true, x: x + (i % 2) * TOWN_SPEED * SPRINT * .1, z, yaw: 0 });
    }
    expect(gateway.read('a', 'town.put')).toHaveLength(0);
    await town.handle('a', { t: 'town.go', sprint: true, x: x + 25, z, yaw: 0 });
    expect(gateway.read('a', 'town.put')).toHaveLength(1);
  });

  it('stops teleports, walls and the edge of the world, and says where the hero is', async () => {
    const away = [[0, 60], [-36, 84], [FOUNTAIN.x, FOUNTAIN.z], [0, 0], [-27.5, 84], [200, 200], [-200, 97], [1e300, 0], [0, 26.4]];
    const { x, z, yaw } = await enter('a', 'forge');
    await enter('b');
    for (const to of away) {
      wait(1);
      gateway.hush();
      go('a', ...to, 1);
      expect(gateway.read('a', 'town.put'), String(to)).toEqual([{ t: 'town.put', x, z, yaw }]);
      wait(0.1);
      expect(gateway.read('b', 'town.f')).toEqual([]);
    }
    // Round the fountain is a way, through it is not: both ends are free, and close enough to reach in one go.
    await enter('c');
    walk('c', [0, 97], [0, 97]);
    const beside = FOUNTAIN.r + TOWN_BODY + 0.05;
    walk('c', [0, 97], [FOUNTAIN.x + 2, FOUNTAIN.z + beside]);
    wait(2);
    gateway.hush();
    go('c', FOUNTAIN.x + 2, FOUNTAIN.z - beside);
    expect(gateway.read('c', 'town.put')).toHaveLength(1);
  });

  it('does not let tiny steps creep into a wall', async () => {
    await enter('a', 'forge');
    let x = -18.5;
    for (let i = 0; i < 4000; i++) {
      x -= 0.004;
      wait(0.017);
      go('a', x, 84);
    }
    const { x: at } = await seen('a');
    expect(townFree(at, 84, TOWN_BODY, 0.1)).toBe(true);
    expect(at).toBeGreaterThan(-22);
  });

  it('holds a runner to walking speed', async () => {
    await enter('a', 'gate');
    let z = 39;
    for (let i = 0; i < 50; i++) {
      wait(0.1);
      z = Math.min(z + 2.5, 78);
      go('a', 0, z);
    }
    const { z: at } = await seen('a');
    expect(at - 39).toBeLessThan(TOWN_SPEED * 1.15 * (5 + 0.8));
    expect(gateway.read('a', 'town.put').length).toBeGreaterThan(0);
  });

  it('corrects at a steady pace, and always once more when it is still needed', async () => {
    await enter('a', 'forge');
    for (let i = 0; i < 60; i++) {
      go('a', 0, 40);
      wait(1 / 60);
    }
    const during = gateway.read('a', 'town.put').length;
    expect(during).toBeGreaterThan(1);
    expect(during).toBeLessThan(6);
    wait(1);
    gateway.hush();
    go('a', 0, 40);
    go('a', 0, 41);
    expect(gateway.read('a', 'town.put')).toHaveLength(1);
    wait(1);
    expect(gateway.read('a', 'town.put')).toHaveLength(1);
    // An accepted step makes the second one needless.
    go('a', 0, 40);
    go('a', 0, 41);
    go('a', -18.4, 84);
    gateway.hush();
    wait(1);
    expect(gateway.read('a', 'town.put')).toEqual([]);
  });

  it('sends ten times a second, only who moved, in two decimals', async () => {
    await enter('a', 'forge');
    await enter('b', 'market');
    await enter('c', 'vault');
    wait(1);
    gateway.hush();
    expect(gateway.read('c')).toEqual([]);
    for (let i = 1; i <= 100; i++) {
      go('a', -18.5 + i * 0.0412345, 84, 7);
      wait(0.01);
    }
    const f = gateway.read('c', 'town.f');
    expect(f).toHaveLength(10);
    for (const { u } of f) {
      expect(u).toHaveLength(1);
      expect(u[0][0]).toBe(1);
      expect(u[0][3]).toBe(0.72);
      expect(JSON.stringify(u).length).toBeLessThan(26);
    }
    gateway.hush();
    wait(1);
    go('a', -18.5 + 100 * 0.0412345, 84, 7); // nothing new
    go('b', 18.5, 84, 1); // only turned
    wait(0.2);
    expect(gateway.read('c', 'town.f')).toEqual([{ t: 'town.f', u: [[2, 18.5, 84, 1]] }]);
    expect(gateway.read('b', 'town.f')).toHaveLength(1); // includes the one who moved
  });

  it('catches a slow connection up once it keeps pace again', async () => {
    await enter('a', 'forge');
    await enter('b', 'market');
    await enter('c', 'vault');
    wait(1);
    gateway.hush();
    gateway.slow.add('c');
    go('a', -18, 84, 0);
    wait(0.5);
    expect(gateway.read('c', 'town.f')).toEqual([]);
    gateway.slow.delete('c');
    go('b', 18, 84, 0);
    wait(0.1);
    expect(gateway.read('c', 'town.f')).toEqual([{ t: 'town.f', u: [[1, -18, 84, 0], [2, 18, 84, 0], [3, 20, 58, -1.57]] }]);
    wait(1);
    expect(gateway.read('c', 'town.f')).toEqual([]);
  });

  it('ignores steps of someone who is not there', async () => {
    go('nobody', 0, 97);
    await enter('a', 'forge');
    leave('a', 'forge');
    go('a', 0, 0);
    expect(gateway.read('a')).toEqual([]);
  });
});

describe('talking', () => {
  it('sends clean words with the name the server knows', async () => {
    await enter('a');
    await enter('b');
    gateway.hush();
    say('a', '  hi\u200b \n all ');
    const line = { t: 'town.say', n: 1, characterId: 'a', name: 'Hero a', text: 'hi all' };
    expect(gateway.read('b')).toEqual([line]);
    expect(gateway.read('a')).toEqual([line]);
    expect(() => say('a', 'https://x.yz')).toThrow(expect.objectContaining({ code: 'no_links' }));
    expect(gateway.read('b')).toEqual([]);
  });

  it('slows floods of words and gestures down, also across visits', async () => {
    await enter('a');
    await enter('b');
    gateway.hush();
    let words = 0;
    let waves = 0;
    for (let i = 0; i < 100; i++) {
      try {
        say('a', `line ${i}`);
        words += 1;
      } catch (err) {
        expect(err.code).toBe('slow_down');
      }
      try {
        emote('a');
        waves += 1;
      } catch (err) {
        expect(err.code).toBe('slow_down');
      }
    }
    expect([words, waves]).toEqual([4, 3]);
    expect(gateway.read('b')).toHaveLength(7);
    leave('a');
    await enter('a');
    expect(() => say('a', 'again')).toThrow(expect.objectContaining({ code: 'slow_down' }));
    wait(2.1);
    say('a', 'again');
  });

  it('needs a hero in the town', () => {
    for (const act of [() => say('a', 'hi'), () => emote('a'), () => town.handle('a', { t: 'town.invite', characterId: 'b' })]) {
      expect(act).toThrow(expect.objectContaining({ code: 'not_in_town' }));
    }
  });
});

describe('connections', () => {
  it('keeps a hero standing through a reload', async () => {
    const s = await enter('a', 'vault');
    await enter('b');
    gateway.hush();
    town.disconnected('a');
    expect(town.counts().town).toBe(1);
    say('b', 'still there?');
    expect(gateway.read('a')).toEqual([]);
    wait(4);
    const back = await enter('a');
    expect([back.n, back.x, back.z]).toEqual([s.n, s.x, s.z]);
    expect(gateway.read('b').filter((m) => m.t !== 'town.counts' && m.t !== 'town.say')).toEqual([]);
    town.disconnected('a');
    wait(6.2);
    expect(gateway.read('b', 'town.left')).toEqual([{ t: 'town.left', n: s.n, via: null }]);
  });

  it('never shows two heroes of one account', async () => {
    gateway.accounts.set('old', 'me').set('new', 'me');
    await enter('watcher');
    const { n } = await enter('old');
    town.disconnected('old');
    gateway.hush();
    expect((await enter('new')).heroes.map((h) => h.characterId)).toEqual(['watcher']);
    expect(gateway.read('watcher', 'town.left')).toEqual([{ t: 'town.left', n, via: null }]);
  });
});

describe('news', () => {
  it('sends the counts every few seconds, only when they changed', async () => {
    await enter('a');
    wait(7);
    expect(gateway.read('a', 'town.counts')).toEqual([{ t: 'town.counts', counts: { online: 1, town: 1, climbing: {} } }]);
    news = { online: 5, climbing: { 7: 3 } };
    wait(30);
    expect(gateway.read('a', 'town.counts')).toEqual([{ t: 'town.counts', counts: { online: 5, town: 1, climbing: { 7: 3 } } }]);
    await enter('b');
    leave('b');
    // Back to what it was, but b has read something else meanwhile and might still be here.
    wait(3.1);
    expect(gateway.read('a', 'town.counts')).toHaveLength(1);
  });

  it('shows changes of gear, level, floor and party, and nothing when all is the same', async () => {
    await enter('a');
    await enter('b');
    gateway.hush();
    await town.refresh('b');
    town.partyChanged('b');
    expect(gateway.read('a')).toEqual([]);
    facts.set('b', { level: 9, power: 400, progress: { 1: 1, 2: 1, 3: 1 }, look: {} });
    await town.refresh('b');
    parties = [['b']];
    town.partyChanged('b');
    const [first, second] = gateway.read('a');
    expect(first).toMatchObject({ t: 'town.hero', hero: { n: 2, characterId: 'b', level: 9, power: 400, top: 3, look: {}, party: false } });
    expect(second).toMatchObject({ t: 'town.hero', hero: { level: 9, party: true } });
    expect(gateway.read('b')).toEqual([]);
    await town.refresh('nobody');
  });

  it('keeps the newest of two changes that overtake each other', async () => {
    await enter('a');
    let open;
    hold.set('a', new Promise((r) => (open = r)));
    facts.set('a', { level: 4 });
    const slow = town.refresh('a');
    hold.delete('a');
    facts.set('a', { level: 5 });
    await town.refresh('a');
    open();
    await slow;
    expect((await seen('a')).level).toBe(5);
  });
});
