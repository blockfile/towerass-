import crypto from 'node:crypto';
import { DIFFICULTY_IDS, FLOORS, isUnlocked } from '@ascension/shared';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';

export const PARTY_SIZE = 5;
const LIST_SIZE = 50;
// No 0/O, 1/I/L, 2/Z, 5/S, 8/B or U/V: codes are read aloud and copied by hand.
const LETTERS = 'ACDEFGHJKMNPQRTWXY34679';

const refuse = (code, message) => new GameError(409, code, message);

/**
 * Parties, in memory.
 *   gateway   { send, broadcast, isOnline }
 *   load(characterId)   current { characterId, name, classId, level, power, look, progress }
 *   inFight(characterId)
 *   launch({ characterIds, leaderId, floorId, difficultyId }) -> fight id
 */
export function createParties({ gateway, load, inFight, launch, grace = 60_000 }) {
  const parties = new Map();
  const partyOf = new Map();

  const ids = (p) => p.members.map((m) => m.characterId);
  const memberOf = (p, id) => p.members.find((m) => m.characterId === id);
  const publicMember = ({ characterId, name, classId, level, power, look, ready, online }) => ({ characterId, name, classId, level, power, look, ready, online });
  const view = (p) => ({ code: p.code, leaderId: p.leaderId, floorId: p.floorId, difficultyId: p.difficultyId, open: p.open, fighting: !!p.fightId, members: p.members.map(publicMember) });
  const tell = (p) => gateway.broadcast(ids(p), { t: 'party', party: view(p) });
  const unready = (p) => p.members.forEach((m) => (m.ready = false));

  function mine(id) {
    const p = partyOf.get(id);
    if (!p) throw refuse('no_party', 'You are not in a party.');
    return p;
  }
  function led(id) {
    const p = mine(id);
    if (p.leaderId !== id) throw new GameError(403, 'not_leader', 'Only the party leader can do that.');
    return p;
  }
  function still(p) {
    if (p.starting) throw refuse('starting', 'The fight is starting.');
    return p;
  }
  function free(id) {
    if (partyOf.has(id)) throw refuse('in_party', 'Leave your party first.');
    if (inFight(id)) throw refuse('in_fight', 'Finish your fight first.');
  }

  function newCode() {
    for (;;) {
      const code = Array.from({ length: 5 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('');
      if (!parties.has(code)) return code;
    }
  }

  function add(p, hero) {
    const m = { ...hero, ready: false, online: gateway.isOnline(hero.characterId), timer: null };
    p.members.push(m);
    partyOf.set(m.characterId, p);
    if (!m.online) expire(p, m);
  }

  function remove(p, id) {
    const m = memberOf(p, id);
    clearTimeout(m.timer);
    p.members = p.members.filter((x) => x !== m);
    partyOf.delete(id);
    if (!p.members.length) {
      parties.delete(p.code);
      return;
    }
    if (p.leaderId === id) promote(p);
    tell(p);
  }

  /** The longest-standing member who is online takes over. */
  function promote(p) {
    const next = p.members.find((m) => m.online) ?? p.members[0];
    p.leaderId = next.characterId;
    if (isUnlocked(next.progress, p.floorId, p.difficultyId)) return;
    // The new leader cannot enter this floor, so fall back to the highest one they can.
    p.floorId = FLOORS.reduce((top, f) => (isUnlocked(next.progress, f.id, DIFFICULTY_IDS[0]) ? f.id : top), 1);
    p.difficultyId = DIFFICULTY_IDS[0];
    unready(p);
  }

  function expire(p, m) {
    clearTimeout(m.timer);
    m.timer = setTimeout(() => {
      if (memberOf(p, m.characterId) !== m || m.online) return;
      // Someone being taken into a fight stays until it has begun.
      if (p.starting) expire(p, m);
      else remove(p, m.characterId);
    }, grace);
    m.timer.unref();
  }

  const handlers = {
    async 'party.create'(id, { floorId, difficultyId, open }) {
      free(id);
      const hero = await load(id);
      free(id);
      if (!isUnlocked(hero.progress, floorId, difficultyId)) throw new GameError(403, 'locked', 'You have not unlocked that yet.');
      const p = { code: newCode(), leaderId: id, floorId, difficultyId, open, members: [], starting: false, fightId: null };
      parties.set(p.code, p);
      add(p, hero);
      tell(p);
    },
    async 'party.join'(id, { code }) {
      if (partyOf.get(id)?.code === code) return tell(partyOf.get(id));
      free(id);
      const hero = await load(id);
      // Everything below runs without a pause, so two heroes cannot take the last place.
      free(id);
      const p = parties.get(code);
      if (!p) throw new GameError(404, 'no_such_party', 'No party has that code.');
      still(p);
      if (p.fightId) throw refuse('party_busy', 'That party is in a fight. Try again when it is over.');
      if (p.members.length >= PARTY_SIZE) throw refuse('party_full', 'That party is full.');
      add(p, hero);
      return tell(p);
    },
    'party.leave'(id) {
      remove(still(mine(id)), id);
      gateway.send(id, { t: 'party', party: null });
    },
    'party.kick'(id, { characterId }) {
      const p = still(led(id));
      if (characterId === id) throw refuse('kick_self', 'Leave the party instead.');
      if (!memberOf(p, characterId)) throw new GameError(404, 'no_member', 'That hero is not in your party.');
      remove(p, characterId);
      gateway.send(characterId, { t: 'party', party: null });
      gateway.send(characterId, { t: 'error', code: 'kicked', message: 'The leader removed you from the party.', re: 'party' });
    },
    async 'party.set'(id, change) {
      still(led(id));
      const { progress } = await load(id);
      const p = still(led(id));
      const floorId = change.floorId ?? p.floorId;
      const difficultyId = change.difficultyId ?? p.difficultyId;
      if (floorId !== p.floorId || difficultyId !== p.difficultyId) {
        if (!isUnlocked(progress, floorId, difficultyId)) throw new GameError(403, 'locked', 'You have not unlocked that yet.');
        Object.assign(p, { floorId, difficultyId });
        unready(p);
      }
      if (change.open !== undefined) p.open = change.open;
      tell(p);
    },
    'party.ready'(id, { ready }) {
      const p = still(mine(id));
      memberOf(p, id).ready = ready;
      tell(p);
    },
    'party.list'(id) {
      const open = [...parties.values()].filter((p) => p.open && !p.fightId && !p.starting && p.members.length < PARTY_SIZE && memberOf(p, p.leaderId).online);
      gateway.send(id, { t: 'party.list', parties: open.slice(-LIST_SIZE).reverse().map((p) => ({ ...view(p), members: p.members.map((m) => ({ ...publicMember(m), look: undefined })) })) });
    },
    async 'party.start'(id) {
      const p = still(led(id));
      if (p.fightId) throw refuse('party_busy', 'Your party is still in a fight.');
      const others = p.members.filter((m) => m.characterId !== id);
      if (others.some((m) => !m.online)) throw refuse('not_ready', 'Someone in your party is offline.');
      if (others.some((m) => !m.ready)) throw refuse('not_ready', 'Everyone has to be ready first.');
      const busy = p.members.find((m) => inFight(m.characterId));
      if (busy) throw refuse('in_fight', `${busy.name} is still in a fight.`);
      p.starting = true;
      try {
        p.fightId = await launch({ characterIds: ids(p), leaderId: id, floorId: p.floorId, difficultyId: p.difficultyId });
      } finally {
        p.starting = false;
      }
      unready(p);
      gateway.broadcast(ids(p), { t: 'fight.go', fightId: p.fightId });
      tell(p);
    },
  };

  /** Reload one member after their gear, level or progress changed. */
  async function refresh(id) {
    const before = partyOf.get(id);
    if (!before) return;
    try {
      const hero = await load(id);
      const p = partyOf.get(id);
      if (p !== before) return;
      Object.assign(memberOf(p, id), hero);
      tell(p);
    } catch (err) {
      log.warn(`could not refresh party member ${id}: ${err.message}`);
    }
  }

  return {
    handle: (id, message) => handlers[message.t](id, message),
    refresh,
    connected(id) {
      const p = partyOf.get(id);
      if (!p) return gateway.send(id, { t: 'party', party: null });
      const m = memberOf(p, id);
      clearTimeout(m.timer);
      m.online = true;
      return tell(p);
    },
    disconnected(id) {
      const p = partyOf.get(id);
      if (!p) return;
      const m = memberOf(p, id);
      Object.assign(m, { online: false, ready: false });
      expire(p, m);
      tell(p);
    },
    /** Free the party for its next fight. The fighters may have gained levels or floors, whether or not they fought together. */
    fightOver(fightId, heroes) {
      for (const p of parties.values()) {
        if (p.fightId !== fightId) continue;
        p.fightId = null;
        tell(p);
      }
      for (const id of heroes) refresh(id);
    },
    size: () => parties.size,
    close() {
      for (const p of parties.values()) for (const m of p.members) clearTimeout(m.timer);
      parties.clear();
      partyOf.clear();
    },
  };
}
