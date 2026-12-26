import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TICK } from '@ascension/shared';
import { createRooms } from '../src/net/rooms.js';
import { FakeFight } from './support/fakeFight.js';

// Rooms on a clock the test controls: no sockets, no database, no waiting.
let time;
let sent;
let settled;
let rooms;
let fights;
beforeEach(() => {
  vi.useFakeTimers();
  time = 0;
  sent = [];
  settled = [];
  fights = [];
  class Fight extends FakeFight {
    constructor(options) {
      super(options);
      this.times = [];
      fights.push(this);
    }
    step(now) {
      this.times.push(now);
      return super.step(now);
    }
  }
  rooms = createRooms({
    Fight,
    now: () => time,
    gateway: { send: (to, m) => sent.push({ to, ...m }), broadcast: (ids, m) => ids.forEach((to) => sent.push({ to, ...m })) },
    settle: async (id, result) => settled.push({ id, result }) && {},
    release: async () => ({}),
    abort: async (id) => settled.push({ id, aborted: true }) && {},
    lookup: async () => ({ fight: { result: null } }),
  });
});
afterEach(async () => {
  await rooms.close();
  vi.useRealTimers();
});

const open = (id, ...heroes) => rooms.open({ id, floorId: 1, difficultyId: 'normal', seed: 1, heroes: heroes.map((h) => ({ characterId: h, name: h, potions: {} })) });
/** Let time pass with the timer firing normally. */
async function run(seconds) {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    time += 1 / 60;
    await vi.advanceTimersByTimeAsync(1000 / 60 + 0.01);
  }
}
/** Let time pass while the process does nothing at all. */
const stall = (seconds) => (time += seconds);
const cast = (id, skill) => rooms.input(id, { t: 'cast', skill });

describe('room time', () => {
  it('steps 30 times a second, evenly', async () => {
    open('f', 'a');
    await rooms.join('a', { fightId: 'f' });
    await run(10);
    const { times } = fights[0];
    expect(times.length).toBeGreaterThanOrEqual(299);
    expect(times.length).toBeLessThanOrEqual(301);
    times.forEach((t, i) => expect(t).toBeCloseTo((i + 1) * TICK, 9));
    expect(rooms.time('a')).toBeCloseTo(10, 1);
  });

  it('does not rush after a stall', async () => {
    open('f', 'a');
    await rooms.join('a', { fightId: 'f' });
    await run(1);
    const before = fights[0].times.length;
    stall(5);
    await run(1 / 60);
    expect(fights[0].times.length - before).toBeLessThanOrEqual(7);
    expect(rooms.time('a')).toBeLessThan(1.3);
    await run(1);
    expect(fights[0].times.length - before).toBeLessThanOrEqual(38);
  });

  it('waits for the player, and stands still while they are away', async () => {
    open('f', 'a');
    await run(2);
    expect(fights[0].times).toHaveLength(0);
    await rooms.join('a', { fightId: 'f' });
    await run(1);
    rooms.disconnected('a');
    const steps = fights[0].times.length;
    await run(59);
    expect(fights[0].times).toHaveLength(steps);
    await rooms.join('a', { fightId: 'f' });
    expect(sent.findLast((m) => m.t === 'fight.state').now).toBeCloseTo(1, 1);
    rooms.disconnected('a');
    await run(61);
    expect(settled).toMatchObject([{ id: 'f', result: { won: false, heroes: [{ forfeited: true }] } }]);
    expect(rooms.size()).toBe(0);
  });

  it('starts a party when all are there, or without the missing after 15 seconds', async () => {
    open('f', 'a', 'b');
    await rooms.join('a', { fightId: 'f' });
    await run(1);
    expect(fights[0].times).toHaveLength(0);
    await rooms.join('b', { fightId: 'f' });
    await run(0.1);
    expect(fights[0].times.length).toBeGreaterThan(0);

    open('g', 'c', 'd');
    await rooms.join('c', { fightId: 'g' });
    await run(14);
    expect(fights[1].times).toHaveLength(0);
    await run(1.5);
    expect(fights[1].times.length).toBeGreaterThan(0);
    expect(fights[1].snapshot().map((u) => u.online)).toEqual([true, false]);
  });

  it('settles once, and keeps other fights going when one breaks', async () => {
    open('f', 'a');
    open('g', 'b');
    open('h', 'c');
    for (const [id, f] of [['a', 'f'], ['b', 'g'], ['c', 'h']]) await rooms.join(id, { fightId: f });
    cast('a', 'boom');
    cast('b', 'win');
    await run(1);
    expect(settled).toHaveLength(2);
    expect(settled).toContainEqual({ id: 'f', aborted: true });
    expect(settled.find((x) => x.id === 'g').result.won).toBe(true);
    expect(rooms.size()).toBe(1);
    expect(fights[2].times.length).toBeGreaterThan(28);
  });
});
