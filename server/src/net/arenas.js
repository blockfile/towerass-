import { randomInt } from 'node:crypto';
import { PVP, PVP_MODES, TICK } from '@ascension/shared';
import { ArenaMatch } from '../game/arena.js';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';

const refuse = (code, message) => new GameError(409, code, message);
const participants = room => [...room.players.keys()];
const connected = room => participants(room).filter(id => room.players.get(id).online);

// Public, drop-in matches. Empty rooms cost no simulation time. Neither
// match owns a dungeon record or settles a reward on the character.
export function createArenas({ gateway, load, busy, onEnter, now = () => performance.now() / 1000 }) {
  const rooms = new Map();
  const membership = new Map();
  const pending = new Set();
  let closed = false;

  function list(id) {
    gateway.send(id, { t: 'arena.list', rooms: PVP_MODES.map(mode => {
      const room = rooms.get(mode);
      return { mode, count: room?.players.size ?? 0, joined: room?.players.has(id) ?? false,
        ending: !!room?.result, teams: room?.guards.map(g => room.count(g.team)) ?? [] };
    }) });
  }
  function leave(id, mode) {
    const room = membership.get(id);
    if (!room || (mode && room.mode !== mode)) return;
    membership.delete(id);
    room.remove(id);
    if (!room.players.size) rooms.delete(room.mode);
  }
  function check(id, mode) {
    if (busy(id)) throw refuse('in_fight', 'Finish your dungeon run first.');
    const room = rooms.get(mode);
    if (room?.result) throw refuse('arena_over', 'The round has ended. A new round opens shortly.');
    if (room && room.players.size >= PVP[mode].capacity) throw refuse('arena_full', 'This arena is full. Try again when a place opens.');
  }

  async function join(id, mode) {
    const current = membership.get(id);
    if (current?.mode === mode) {
      current.players.get(id).side.setOnline(id, true);
      gateway.send(id, { t: 'arena.state', now: current.now, fight: current.view(id) });
      return;
    }
    if (current) throw refuse('in_arena', 'Leave your current arena first.');
    if (pending.has(id)) throw refuse('arena_pending', 'Your hero is still entering the arena. Try again shortly.');
    check(id, mode);
    pending.add(id);
    try {
      const source = await load(id);
      if (closed || !gateway.isOnline(id)) return;
      check(id, mode);
      const room = rooms.get(mode) ?? new ArenaMatch(mode, randomInt(1, 2 ** 31));
      if (!rooms.has(mode)) room.started = now();
      const h = room.add(source);
      if (!h) throw refuse('arena_full', 'This arena is full.');
      rooms.set(mode, room);
      membership.set(id, room);
      onEnter(id);
      gateway.send(id, { t: 'arena.state', now: room.now, fight: room.view(id) });
    } finally {
      pending.delete(id);
    }
  }

  function drop(room) {
    for (const id of participants(room)) membership.delete(id);
    rooms.delete(room.mode);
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
      e.some(o => ['spawn', 'left', 'up', 'down', 'slam'].includes(o.k));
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
    has: id => membership.has(id) || pending.has(id),
    time: id => membership.get(id)?.now,
    input: (id, m) => membership.get(id)?.input(id, m),
    disconnected(id) {
      const room = membership.get(id);
      if (!room) return;
      const h = room.players.get(id);
      h.side.setOnline(id, false);
      h.removeAt = now() + 20;
    },
    leave,
    size: () => membership.size,
    close() {
      closed = true;
      clearInterval(timer);
      membership.clear();
      rooms.clear();
    },
  };
}
