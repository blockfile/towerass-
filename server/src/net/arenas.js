import { randomInt } from 'node:crypto';
import { PVP, PVP_MODES, TICK } from '@ascension/shared';
import { ArenaMatch } from '../game/arena.js';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';

const refuse = (code, message) => new GameError(409, code, message);
const participants = room => [...room.players.keys()];
const connected = room => participants(room).filter(id => room.players.get(id).online);

// Free-for-all stays open. Each full team queue becomes an isolated match,
// freeing the queue for the next group immediately.
export function createArenas({ gateway, load, busy, onEnter, now = () => performance.now() / 1000 }) {
  const rooms = new Set();
  const queues = new Map(PVP_MODES.filter(m => PVP[m].teamSize).map(m => [m, new Map()]));
  const waiting = id => [...queues.keys()].find(mode => queues.get(mode).has(id));
  const freeRoom = () => [...rooms].find(room => room.mode === 'free');
  const membership = new Map();
  const pending = new Set();
  let closed = false;

  function list(id) {
    gateway.send(id, { t: 'arena.list', rooms: PVP_MODES.map(mode => {
      const queue = queues.get(mode);
      const joined = membership.get(id)?.mode === mode;
      return { mode, count: queue?.size ?? freeRoom()?.players.size ?? 0, joined, queued: !!queue?.has(id) };
    }) });
  }
  function announce(mode) {
    const q = queues.get(mode);
    gateway.broadcast([...q.keys()], { t: 'arena.queue', mode, count: q.size });
  }
  function leave(id, mode) {
    const queued = waiting(id);
    if (queued && (!mode || mode === queued)) {
      queues.get(queued).delete(id);
      announce(queued);
      return;
    }
    const room = membership.get(id);
    if (!room || (mode && room.mode !== mode)) return;
    membership.delete(id);
    room.remove(id);
    if (!room.players.size) rooms.delete(room);
  }
  function check(id, mode) {
    if (busy(id)) throw refuse('in_fight', 'Finish your dungeon run first.');
    const room = !PVP[mode].teamSize && freeRoom();
    if (room && room.players.size >= PVP[mode].capacity) throw refuse('arena_full', 'This arena is full. Try again when a place opens.');
  }

  function launch(mode, heroes) {
    const room = new ArenaMatch(mode, randomInt(1, 2 ** 31));
    room.started = now();
    // Split each pair of similarly equipped heroes across opposite sides.
    // The weaker running total gets the stronger player of the next pair.
    const power = h => h.loadoutPower ?? h.level;
    heroes.sort((a, b) => power(b) - power(a));
    let lead = 0;
    for (let i = 0; i < heroes.length; i += 2) {
      const pair = heroes.slice(i, i + 2);
      if (lead > 0 || (!lead && randomInt(2))) pair.reverse();
      lead += power(pair[0]) - power(pair[1]);
      room.add(pair[0]);
      room.add(pair[1]);
    }
    // Everyone receives all starting units in their initial state.
    room.events.length = 0;
    const starts = participants(room).map(id => [id, room.view(id)]);
    rooms.add(room);
    for (const [id, fight] of starts) {
      membership.set(id, room);
      gateway.send(id, { t: 'arena.state', now: room.now, fight });
    }
  }

  async function join(id, mode) {
    const current = membership.get(id);
    if (current?.mode === mode) {
      current.players.get(id).side.setOnline(id, true);
      gateway.send(id, { t: 'arena.state', now: current.now, fight: current.view(id) });
      return;
    }
    const queued = waiting(id);
    if (queued === mode) return announce(mode);
    if (current || queued) throw refuse('in_arena', 'Leave your current arena or queue first.');
    if (pending.has(id)) throw refuse('arena_pending', 'Your hero is still entering the arena. Try again shortly.');
    check(id, mode);
    pending.add(id);
    try {
      const source = await load(id);
      if (closed || !gateway.isOnline(id)) return;
      check(id, mode);
      const q = queues.get(mode);
      if (q) {
        q.set(id, source);
        onEnter(id);
        if (q.size < PVP[mode].capacity) return announce(mode);
        const heroes = [...q.values()];
        q.clear();
        try { launch(mode, heroes); }
        catch (err) {
          log.error('Arena failed to start', err);
          gateway.broadcast(heroes.map(h => h.characterId), { t: 'error', code: 'arena_stopped', re: 'arena.join', message: 'Could not start the match. Please queue again.' });
        }
        return;
      }
      const room = freeRoom() ?? new ArenaMatch(mode, randomInt(1, 2 ** 31));
      if (!rooms.has(room)) room.started = now();
      const h = room.add(source);
      if (!h) throw refuse('arena_full', 'This arena is full.');
      rooms.add(room);
      membership.set(id, room);
      onEnter(id);
      gateway.send(id, { t: 'arena.state', now: room.now, fight: room.view(id) });
    } finally {
      pending.delete(id);
    }
  }

  function drop(room) {
    for (const id of participants(room)) membership.delete(id);
    rooms.delete(room);
  }
  function update(room) {
    const time = now();
    if (room.result) {
      if (time >= room.closeAt) drop(room);
      return;
    }
    for (const h of room.players.values()) if (!h.online && time >= h.removeAt) leave(h.characterId);
    if (!room.players.size) return;
    // Bound catch-up after a stall, with the same clock adjustment as the Tower.
    const behind = time - room.started - room.now;
    if (behind > .4) {
      room.started += behind - .4;
      gateway.broadcast(connected(room), { t: 'clock', lost: behind - .4 });
    }
    while (!room.result && room.now + TICK <= time - room.started) room.step(room.now + TICK);
    const e = room.events.splice(0);
    const score = !room.nextBoard || room.now >= room.nextBoard || room.result ||
      e.some(o => ['spawn', 'left', 'up', 'down', 'slam', 'throwRock', 'boulderHit'].includes(o.k));
    if (score) room.nextBoard = room.now + .2;
    gateway.broadcast(connected(room), { t: 'arena.frame', now: room.now, u: room.rows(), e,
      ...(score && { arena: room.board() }) }, { droppable: !e.length && !room.result });
    if (room.result) room.closeAt = time + 10;
  }

  const timer = setInterval(() => {
    for (const room of rooms.values()) {
      try { update(room); }
      catch (err) {
        log.error('Arena stopped', err);
        gateway.broadcast(connected(room), { t: 'error', code: 'arena_stopped', re: 'arena.join', message: 'The arena closed. Your hero is safe.' });
        drop(room);
      }
    }
  }, 50);
  timer.unref();
  return {
    handle(id, m) {
      if (m.t === 'arena.list') return list(id);
      if (m.t === 'arena.leave') return leave(id, m.mode);
      return join(id, m.mode);
    },
    has: id => membership.has(id) || pending.has(id) || !!waiting(id),
    time: id => membership.get(id)?.now,
    input: (id, m) => membership.get(id)?.input(id, m),
    disconnected(id) {
      if (waiting(id)) return leave(id);
      const room = membership.get(id);
      if (!room) return;
      const h = room.players.get(id);
      h.side.setOnline(id, false);
      h.removeAt = now() + 20;
    },
    leave,
    size: () => membership.size + [...queues.values()].reduce((n, q) => n + q.size, 0),
    close() {
      closed = true;
      clearInterval(timer);
      membership.clear();
      queues.clear();
      rooms.clear();
    },
  };
}
