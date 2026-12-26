import net from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DODGE, GRACE, Rng, TICK } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { createRooms } from '../src/net/rooms.js';
import { BLOW, duel, hero, of, press, run, throwBlow, until } from './support/arena.js';
import { FakeFight } from './support/fakeFight.js';

// The server does nothing at all for a while. Nobody may pay for that: not with a clock that is wrong, not with a blow
// that was not on the screen for as long as it should be, not with a false reaction in the records.

const quiet = { settle: async () => ({}), release: async () => ({}), abort: async () => ({}), lookup: async () => ({ fight: { result: null } }) };

describe('the clock of the players', () => {
  let time;
  let clocks;
  let heard;
  let rooms;
  beforeEach(() => {
    vi.useFakeTimers();
    time = 0;
    clocks = {};
    heard = [];
    // What client/src/net/socket.js does: a clock that runs by itself, set on joining and turned back when told so.
    const hear = (id, m) => {
      heard.push({ id, ...m });
      if (m.t === 'fight.state') clocks[id] = m.now - time;
      if (m.t === 'clock') clocks[id] -= m.lost;
    };
    rooms = createRooms({
      Fight,
      now: () => time,
      gateway: { send: hear, broadcast: (ids, m) => ids.forEach((id) => hear(id, m)) },
      ...quiet,
    });
  });
  afterEach(async () => {
    await rooms.close();
    vi.useRealTimers();
  });
  async function wait(seconds) {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      time += 1 / 60;
      await vi.advanceTimersByTimeAsync(1000 / 60 + 0.01);
    }
  }
  const begin = async (...ids) => {
    rooms.open({ id: 'f', floorId: 1, difficultyId: 'normal', seed: 3, heroes: ids.map((_, i) => hero(i)) });
    for (const id of ids) await rooms.join(id, { fightId: 'f' });
    await wait(1);
  };
  const wrong = (id) => Math.abs(time + clocks[id] - rooms.time(id));

  it('is right again at once after a stall of any length, for everyone in the fight', async () => {
    await begin('h0', 'h1');
    for (const seconds of [0.3, 1, 3, 0.25]) {
      heard = [];
      time += seconds;
      await wait(2 / 60);
      for (const id of ['h0', 'h1']) {
        expect(wrong(id)).toBeLessThan(1e-6);
        const mine = heard.filter((m) => m.id === id).map((m) => m.t);
        expect(mine[0]).toBe('clock');
        expect(mine.filter((t) => t === 'clock')).toHaveLength(1);
        expect(mine).toContain('f');
      }
      await wait(1);
    }
  });

  it('is left alone when nothing was lost', async () => {
    await begin('h0');
    time += 0.15;
    await wait(2);
    expect(heard.some((m) => m.t === 'clock')).toBe(false);
    expect(wrong('h0')).toBeLessThan(1e-6);
  });
});

it('what was pressed during a stall is heard before time goes on', async () => {
  const order = [];
  let stall = null;
  class Heard extends FakeFight {
    input(...args) {
      order.push('press');
      super.input(...args);
    }
    step(now) {
      order.push('step');
      if (stall) setImmediate(stall);
      stall = null;
      return super.step(now);
    }
  }
  const rooms = createRooms({ Fight: Heard, gateway: { send() {}, broadcast() {} }, ...quiet });
  const server = net.createServer((c) => c.on('data', () => rooms.input('h0', { t: 'parry' }))).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const player = net.connect(server.address().port, '127.0.0.1');
  await new Promise((r) => player.once('connect', r));
  rooms.open({ id: 'f', floorId: 1, difficultyId: 'normal', seed: 3, heroes: [hero(0)] });
  await rooms.join('h0', { fightId: 'f' });
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  let first = 0;
  for (let i = 0; i < 5; i++) {
    stall = () => {
      order.length = 0;
      player.write('x');
      for (const end = performance.now() + 120; performance.now() < end;);
    };
    await pause(250);
    first += order[0] === 'press';
  }
  // On a busy machine a step can already be on its way when the server stops, but not every time.
  expect(first).toBeGreaterThan(2);
  player.destroy();
  server.close();
  await rooms.close();
});

describe('on the screen of a player', () => {
  /**
   * A minute of a fight against a hero who only stands there, on a line that takes `line` seconds each way, with stalls.
   * The screen lights a warning and lets it land when its own clock says so, as game.js does. Returns every blow that
   * hurt: how long it was `seen` from flash to landing, compared with its `lead`, and how long `after` it hurt, not
   * counting the time the server slept.
   */
  async function watch({ floorId, seed, line, stalls }) {
    vi.useFakeTimers();
    let time = 0;
    let fight;
    let clock = null;
    const post = [];
    const marks = new Map();
    const hurt = [];
    class Watched extends Fight {
      constructor(options) {
        super(options);
        fight = this;
      }
      hurt(h, blow, foe, at, inflict) {
        const m = [...marks.values()].find((o) => o.by === foe.id && Math.abs(o.hit - at) < 0.002);
        if (at >= h.mercyUntil && (m || this.blows.some((b) => b.foe === foe && b.hit === at))) hurt.push({ seen: m?.lit ? (m.landed ?? time + line) - m.lit : 0, lead: foe.lead, after: m?.landed ? awake + line - m.awake : 0 });
        super.hurt(h, blow, foe, at, inflict);
      }
    }
    const rooms = createRooms({ Fight: Watched, now: () => time, gateway: { send: (_, m) => post.push([time + line, m]), broadcast: (_, m) => post.push([time + line, m]) }, ...quiet });
    rooms.open({ id: 'f', floorId, difficultyId: 'normal', seed, heroes: [hero(0, 'warrior', { stats: { hp: 1e9 } })] });
    await rooms.join('h0', { fightId: 'f' });
    const rng = new Rng(seed);
    let asleep = 0;
    let awake = 0;
    let next = 3;
    while (time < 60) {
      time += 1 / 60;
      if (time > next) {
        asleep = time + rng.pick(stalls);
        next = asleep + rng.range(2, 6);
      }
      if (time > asleep) {
        awake += 1 / 60;
        await vi.advanceTimersByTimeAsync(1000 / 60 + 0.01);
      }
      while (post.length && post[0][0] <= time) {
        const [, m] = post.shift();
        if (m.t === 'fight.state') clock = m.now - time + line;
        if (m.t === 'clock') clock -= m.lost;
        for (const e of m.e ?? []) {
          if (e.k === 'warn' && e.s) marks.set(e.id, { ...e });
          if (e.k === 'cancel') for (const id of e.ids) marks.delete(id);
        }
      }
      const now = time + clock;
      for (const m of marks.values()) {
        if (!m.lit && now >= m.flash) m.lit = time;
        if (!m.landed && now >= m.hit) Object.assign(m, { landed: time, awake });
      }
    }
    expect(fight.result).toBeNull();
    await rooms.close();
    vi.useRealTimers();
    return hurt;
  }

  it('no blow hurts that was not there for its whole warning, whatever the server slept through', async () => {
    for (const floorId of [1, 40]) for (const line of [0.005, 0.09]) for (const seed of [1, 2]) {
      const hurt = await watch({ floorId, seed, line, stalls: [0.1, 0.25, 0.3, 0.4, 1, 3] });
      expect(hurt.length).toBeGreaterThan(3);
      for (const b of hurt) {
        expect(b.seen).toBeGreaterThan(b.lead * 0.9);
        // Damage waits for late answers, and what was lost unnoticed comes on top.
        expect(b.after).toBeLessThan(GRACE + 0.15 + 2 * line + 0.1);
      }
    }
  });
});

describe('a warning that was on the screen while time was lost', () => {
  /** The server stops now for `seconds`, and `late` seconds later the players hear of it. */
  const stall = ({ fight }, seconds) => {
    fight.skip(seconds - 0.2, fight.now + seconds);
    return run(fight, 0.2);
  };

  it.each([['flashed', 0.1], ['landed', -0.3]])('is taken back if it %s meanwhile, and the enemy begins anew', (_, flashIn) => {
    const d = duel();
    const b = throwBlow(d);
    until(d.fight, b.flash - flashIn);
    d.foe.restUntil = 0;
    const events = stall(d, 1);
    expect(of(events, 'cancel')).toEqual([{ k: 'cancel', ids: [b.id] }]);
    const later = [...events, ...until(d.fight, b.hit + GRACE + 0.1)];
    expect(of(later, 'dmg', { id: d.h.id })).toEqual([]);
    // The next one is whole: it starts after time goes on again.
    const next = [...later, ...run(d.fight, 2)].find((e) => e.k === 'warn');
    expect(next.t0).toBeGreaterThanOrEqual(b.flash - flashIn + 0.2 - TICK);
    expect(next.hit - next.flash).toBeCloseTo(d.foe.lead, 2);
  });

  it('stays if it was still to come, or if too little was lost to notice', () => {
    for (const [holdFor, seconds] of [[2, 1], [0.5, 0.3]]) {
      const d = duel();
      const b = throwBlow(d, { ...BLOW, hold: [holdFor, holdFor] });
      const events = stall(d, seconds);
      expect(of(events, 'cancel')).toEqual([]);
      until(d.fight, b.hit + GRACE + 0.1);
      expect(d.h.skill.hits).toBe(1);
    }
  });

  it('takes along the shots and rings that ended on the screen meanwhile, and nobody else’s', () => {
    const d = duel({ party: ['mage'] });
    const { fight, foe, h } = d;
    const shot = (until, side = 'foe') => ({ id: fight.nextId++, by: 1, foe, h, side, x: 9, z: 9, vx: 0, vz: 0, r: 0.1, born: fight.now, until, dmg: 1 });
    fight.shots = [shot(fight.now + 0.5), shot(fight.now + 3), shot(fight.now + 0.5, 'hero')];
    const kept = fight.shots.slice(1);
    const ring = (until) => ({ id: fight.nextId++, foe, x: 9, z: 9, r0: 0, speed: 0, width: 0.1, born: fight.now, until, dmg: 1, done: new Set() });
    fight.rings = [ring(fight.now + 0.5), ring(fight.now + 3)];
    fight.skip(0.8, fight.now + 1);
    expect(fight.shots).toEqual(kept);
    expect(fight.rings).toHaveLength(1);
  });
});

describe('reactions', () => {
  const answer = (d, kind = 'dodge') => {
    const b = throwBlow(d, { ...BLOW, parry: true });
    until(d.fight, b.flash + 0.2);
    press(d.fight, d.h, kind, b.flash + 0.2);
    const events = until(d.fight, b.hit + GRACE + 0.1);
    return events.find((e) => e.k === 'evade' || e.k === 'parried');
  };
  it('measured around a correction pay as always, but are not told and go into no record', () => {
    for (const change of [(d) => d.fight.skip(0.1, d.fight.now + 0.3), (d) => d.fight.setOnline('h0', true)]) for (const kind of ['dodge', 'parry']) {
      const d = duel({ classes: ['assassin'] });
      change(d);
      expect(answer(d, kind)).toMatchObject({ perfect: true, ms: null });
      expect(d.h.skill).toMatchObject({ samples: 0, best: null, hits: 0, dodges: kind === 'dodge' ? 1 : 0, parries: kind === 'parry' ? 1 : 0 });
      run(d.fight, 2);
      expect(answer(d, kind)).toMatchObject({ perfect: true, ms: 200 });
      expect(d.h.skill).toMatchObject({ samples: 1, best: 200 });
    }
  });

  it('dated later than the server’s own clock allows were not measured either', () => {
    const d = duel();
    const b = throwBlow(d);
    until(d.fight, b.flash + 0.05);
    press(d.fight, d.h, 'dodge', b.flash + 0.4);
    until(d.fight, b.hit + GRACE + 0.1);
    expect(d.h.skill).toMatchObject({ hits: 0, dodges: 1, samples: 0 });
  });
});

describe('a dodge at the moment the next one is ready', () => {
  it('counts, although the server’s clock is a step behind the player’s', () => {
    const { fight, h } = duel();
    h.charges = 0;
    h.chargeAt = fight.now + 1 + TICK * 0.9;
    run(fight, 1);
    press(fight, h, 'dodge', h.chargeAt + 0.004);
    const events = run(fight, TICK);
    expect(of(events, 'deny')).toEqual([]);
    expect(of(events, 'dodge')).toHaveLength(1);
  });

  it('gives nobody more dodges than the time allows', () => {
    const { fight, h } = duel();
    let n = 0;
    const from = fight.now;
    while (fight.now < from + 30) {
      press(fight, h, 'dodge', fight.now + 0.1);
      n += of(fight.step(fight.now + TICK), 'dodge').length;
    }
    expect(n).toBeLessThanOrEqual(DODGE.charges + Math.ceil(30.2 / DODGE.recharge));
    expect(n).toBeGreaterThanOrEqual(DODGE.charges + Math.floor(29 / DODGE.recharge));
  });
});
