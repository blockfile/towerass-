import { TICK } from '@ascension/shared';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';

const DEFAULTS = {
  /** Most fights at once. */
  limit: 200,
  /** How long a party waits for everyone to load before the fight begins without them. */
  gather: 15,
  /** How long a hero may be offline before they forfeit. */
  offline: 60,
  /** After a stall longer than this, room time falls behind instead of rushing the players. */
  catchUp: 0.2,
};

/** Room time in seconds. Stands still while stopped. */
class Clock {
  constructor(now) {
    this.now = now;
    this.elapsed = 0;
    this.since = null;
  }
  time() {
    return this.elapsed + (this.since === null ? 0 : this.now() - this.since);
  }
  start() {
    this.since ??= this.now();
  }
  stop() {
    this.elapsed = this.time();
    this.since = null;
  }
  slip(seconds) {
    this.elapsed -= seconds;
  }
}

/**
 * Runs fights. One shared timer advances every room in fixed steps; a room's own error ends only that room.
 *
 *   Fight       engine class (see the spec)
 *   gateway     { send, broadcast }
 *   settle(id, result)      pays everyone, resolves to { characterId: result }
 *   release(id, hero, outcome)   closes one hero's part early, resolves to their result
 *   abort(id)               ends a fight that did not count, resolves to { characterId: result }
 *   lookup(hero, id)        the stored fight, for joining one that is already over
 *   onOver(fightId, heroes)   the room is gone
 */
export function createRooms({ Fight, gateway, settle, release, abort, lookup, onOver, settings, now = () => performance.now() / 1000 }) {
  const o = { ...DEFAULTS, ...settings };
  const rooms = new Map();
  const roomOf = new Map();
  let reserved = 0;
  let timer = null;

  const joined = (room) => [...room.members].filter(([, m]) => m.joined).map(([id]) => id);
  const present = (room) => [...room.members].filter(([, m]) => !m.gone).map(([id]) => id);

  // ---------------------------------------------------------------- opening and closing

  /** Hold a place while the fight is being recorded. Returns the function that gives it back. */
  function reserve() {
    if (rooms.size + reserved >= o.limit) throw new GameError(503, 'server_full', 'Every arena is in use. Try again in a minute.');
    reserved += 1;
    let held = true;
    return () => {
      if (held) reserved -= 1;
      held = false;
    };
  }

  function open({ id, floorId, difficultyId, seed, heroes, day, from, explore }) {
    const room = {
      id,
      floorId,
      fight: new Fight({ floorId, difficultyId, heroes, seed, day, from, explore }),
      clock: new Clock(now),
      ticks: 0,
      phase: 'gathering', // gathering | running | paused | over
      solo: heroes.length === 1,
      openedAt: now(),
      members: new Map(heroes.map((h) => [h.characterId, { joined: false, gone: false, offlineSince: now() }])),
    };
    rooms.set(id, room);
    for (const h of heroes) roomOf.set(h.characterId, room);
    // One turn later, so that after a stall everything the players pressed meanwhile is heard before time goes on.
    timer ??= setInterval(() => setImmediate(pulse), 1000 / 60);
  }

  function close(room) {
    rooms.delete(room.id);
    for (const id of room.members.keys()) if (roomOf.get(id) === room) roomOf.delete(id);
    if (!rooms.size) {
      clearInterval(timer);
      timer = null;
    }
    onOver?.(room.id, [...room.members.keys()]);
  }

  // ---------------------------------------------------------------- time

  function pulse() {
    for (const room of [...rooms.values()]) guard(room, () => advance(room));
  }

  function guard(room, job) {
    try {
      return job();
    } catch (err) {
      if (err instanceof GameError) throw err;
      fail(room, err);
      return undefined;
    }
  }

  function advance(room) {
    if (room.phase === 'over') return;
    const t = now();
    for (const [id, m] of room.members) {
      if (!m.gone && m.offlineSince !== null && t - m.offlineSince >= o.offline) depart(room, id);
      if (room.phase === 'over') return;
    }
    if (room.phase === 'gathering' && joined(room).length && (joined(room).length === present(room).length || t - room.openedAt >= o.gather)) begin(room);
    if (room.phase !== 'running') return;

    let behind = room.clock.time() - room.ticks * TICK;
    if (behind > o.catchUp) {
      const seen = room.clock.time();
      const lost = behind - o.catchUp;
      room.clock.slip(lost);
      behind = o.catchUp;
      // The players' clocks ran on. They have to hear of it before anything else.
      gateway.broadcast(joined(room), { t: 'clock', lost });
      room.fight.skip?.(lost, seen);
    }
    const steps = Math.floor(behind / TICK + 1e-6);
    if (steps < 1) return;
    const events = [];
    for (let i = 0; i < steps && !room.fight.result; i++) {
      room.ticks += 1;
      room.fight.late = (steps - 1 - i) * TICK;
      events.push(...(room.fight.step(room.ticks * TICK) ?? []));
    }
    share(room, events);
    if (room.fight.result) finish(room);
  }

  function share(room, events) {
    gateway.broadcast(joined(room), { t: 'f', now: room.ticks * TICK, u: room.fight.snapshot(), e: events }, { droppable: !events.length });
  }

  function begin(room) {
    room.phase = 'running';
    room.clock.start();
    for (const [id, m] of room.members) if (!m.joined && !m.gone) room.fight.setOnline(id, false);
    // Room time stood still until now, so everyone needs the state and a fresh clock.
    if (!room.solo) for (const id of joined(room)) sendState(room, id);
  }

  const sendState = (room, id) => gateway.send(id, { t: 'fight.state', now: room.clock.time(), fight: room.fight.view(id) });

  // ---------------------------------------------------------------- endings

  /** Settlement runs detached: the timer never waits for the database. */
  function conclude(room, job) {
    room.phase = 'over';
    room.clock.stop();
    room.done = Promise.resolve()
      .then(job)
      .then((results) => {
        for (const [id, m] of room.members) if (m.joined || m.owed) gateway.send(id, { t: 'fight.end', result: results[id] ?? null });
      })
      .catch((err) => {
        log.error(`fight ${room.id} could not be saved`, err);
        gateway.broadcast(joined(room), { t: 'error', code: 'not_saved', message: 'The result could not be saved yet. It will be when the server recovers.', re: 'fight' });
      })
      .finally(() => close(room));
  }

  function finish(room) {
    const { result } = room.fight;
    const heroes = result.heroes.map((h) => ({ ...h, forfeited: room.members.get(h.characterId).gone }));
    conclude(room, () => settle(room.id, { ...result, heroes }));
  }

  function fail(room, err) {
    if (room.phase === 'over') return;
    log.error(`fight ${room.id} failed`, err);
    conclude(room, () => abort(room.id));
  }

  /**
   * A hero forfeits. The last one out ends the fight; otherwise the others fight on, and this hero is settled now if
   * the engine can tell their outcome early (heroOutcome), or together with the rest if it cannot.
   */
  function depart(room, id) {
    const m = room.members.get(id);
    if (m.gone || room.phase === 'over') return;
    const wasJoined = m.joined;
    room.fight.forfeit(id);
    Object.assign(m, { gone: true, joined: false, owed: wasJoined });
    if (!present(room).length) {
      // In case the engine works the result out on its next step.
      if (!room.fight.result) room.fight.step(++room.ticks * TICK);
      if (!room.fight.result) throw new Error('the fight did not end after its last hero left');
      finish(room);
      return;
    }
    const outcome = room.fight.heroOutcome?.(id);
    if (!outcome) return;
    m.owed = false;
    release(room.id, id, outcome)
      .then((result) => wasJoined && gateway.send(id, { t: 'fight.end', result }))
      .catch((err) => log.error(`hero ${id} could not leave fight ${room.id}`, err))
      .finally(() => roomOf.get(id) === room && roomOf.delete(id));
  }

  // ---------------------------------------------------------------- players

  async function join(characterId, { fightId }) {
    const room = rooms.get(fightId);
    const m = room?.members.get(characterId);
    if (!m || m.gone) {
      const { fight } = await lookup(characterId, fightId);
      if (!fight.result) throw new GameError(409, 'no_room', m ? 'You left that fight. Its rewards arrive when it is over.' : 'That fight is being saved. Try again in a moment.');
      gateway.send(characterId, { t: 'fight.end', result: fight.result });
      return;
    }
    guard(room, () => {
      Object.assign(m, { joined: true, offlineSince: null });
      if (room.phase === 'over') return;
      room.fight.setOnline(characterId, true);
      if (room.solo) {
        room.phase = 'running';
        room.clock.start();
      }
      sendState(room, characterId);
      if (room.phase === 'gathering' && joined(room).length === present(room).length) begin(room);
    });
  }

  function leave(characterId, { fightId }) {
    const room = roomOf.get(characterId);
    if (room?.id === fightId) guard(room, () => depart(room, characterId));
  }

  function disconnected(characterId) {
    const room = roomOf.get(characterId);
    const m = room?.members.get(characterId);
    if (!m || m.gone || room.phase === 'over') {
      if (m) m.joined = false;
      return;
    }
    Object.assign(m, { joined: false, offlineSince: now() });
    guard(room, () => {
      room.fight.setOnline(characterId, false);
      if (room.solo && room.phase === 'running') {
        room.phase = 'paused';
        room.clock.stop();
      }
    });
  }

  function input(characterId, message) {
    const room = roomOf.get(characterId);
    if (room?.phase !== 'running' || !room.members.get(characterId).joined) return;
    guard(room, () => room.fight.input(characterId, message));
  }

  return {
    reserve,
    open,
    join,
    leave,
    disconnected,
    input,
    has: (characterId) => roomOf.has(characterId),
    /** Still expected in a fight, and not just waiting for a result to be saved. */
    fighting(characterId) {
      const room = roomOf.get(characterId);
      return !!room && room.phase !== 'over' && !room.members.get(characterId).gone;
    },
    /** { [floorId]: heroes fighting there now } */
    climbing() {
      const floors = {};
      for (const room of rooms.values()) {
        const n = room.phase === 'over' ? 0 : joined(room).length;
        if (n) floors[room.floorId] = (floors[room.floorId] ?? 0) + n;
      }
      return floors;
    },
    running: (fightId) => rooms.has(fightId),
    /** Room time for clock synchronisation, or null when the hero is not in a fight. */
    time: (characterId) => roomOf.get(characterId)?.clock.time() ?? null,
    size: () => rooms.size,
    /** Stop all fights without settling. The next start closes them without penalty. */
    async close() {
      clearInterval(timer);
      timer = null;
      const saving = [...rooms.values()].map((r) => r.done);
      for (const room of rooms.values()) room.phase = 'over';
      await Promise.allSettled(saving);
      rooms.clear();
      roomOf.clear();
    },
  };
}
