import crypto from 'node:crypto';
import { DIFFICULTY_IDS, PARTY_LIMIT, VOICE_SAMPLES, VOICE_SENDER_BYTES, entryBlock, highestFor, levelsShort } from '@ascension/shared';
import { chatText } from './chat.js';
import { bucket } from '../lib/bucket.js';
import { checkEntry, youTooLow } from '../lib/entry.js';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';

export const PARTY_SIZE = PARTY_LIMIT;
const LIST_SIZE = 50;
// No 0/O, 1/I/L, 2/Z, 5/S, 8/B or U/V: codes are read aloud and copied by hand.
const LETTERS = 'ACDEFGHJKMNPQRTWXY34679';
/** Seconds an invitation stands, and seconds until someone who turned one down can be asked by the same hero again. */
const INVITE_LIFE = 60;
const DECLINED_REST = 180;

const refuse = (code, message) => new GameError(409, code, message);

/**
 * Parties, in memory.
 *   gateway   { send, broadcast, isOnline }
 *   load(characterId)   current { characterId, name, classId, level, role, power, loadoutPower, offense, look, progress, bagFull }
 *   inFight(characterId)
 *   launch({ characterIds, leaderId, floorId, difficultyId }) -> fight id
 *   onChange(characterId)   joined or left a party
 */
export function createParties({ gateway, load, inFight, launch, onChange = () => {}, grace = 60_000, now = () => performance.now() / 1000 }) {
  const parties = new Map();
  const partyOf = new Map();
  /** One per pair of heroes: { host, guest, name, from, code, until, rest }. `name` is the guest's, `from` what they see of the host. Open until `until`; no new one before `rest`. */
  let invitations = [];
  /** characterId -> budget for inviting */
  const manners = new Map();

  const ids = (p) => p.members.map((m) => m.characterId);
  const memberOf = (p, id) => p.members.find((m) => m.characterId === id);
  const publicMember = ({ characterId, name, classId, level, job, jobLevel, role, power, loadoutPower, offense, look, bagFull, ready, online }) => ({ characterId, name, classId, level, job, jobLevel, role, power, loadoutPower, offense, look, bagFull, ready, online });
  const canFarm = p => p.floorId < 100 && p.members.every(m => m.progress?.[p.floorId] > 0);
  const view = (p) => ({ code: p.code, quick: !!p.quick, canFarm: canFarm(p), leaderId: p.leaderId, floorId: p.floorId, difficultyId: p.difficultyId, open: p.open, fighting: !!p.fightId,
    members: p.members.map(m => m.voice ? { ...publicMember(m), voice: m.voice } : publicMember(m)) });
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
  function channel(id, code) {
    const p = mine(id);
    if (p.code !== code || !memberOf(p, id).online) throw refuse('party_changed', 'Your party changed. Open chat again.');
    return p;
  }
  function still(p) {
    if (p.starting) throw refuse('starting', 'The fight is starting.');
    return p;
  }
  /** `invited`: a party of one, often made just by inviting someone, does not stand in the way. */
  function free(id, invited = false) {
    const p = partyOf.get(id);
    if (p && !(invited && p.members.length === 1 && !p.starting)) throw refuse('in_party', 'Leave your party first.');
    if (inFight(id)) throw refuse('in_fight', 'Finish your fight first.');
  }
  const invitationsTo = (id, code) => invitations.filter((i) => i.guest === id && i.code === code && i.until > now());
  const ask = ({ guest, from, code }, { floorId, difficultyId }) => gateway.send(guest, { t: 'party.invite', from, code, floorId, difficultyId });

  /** Somewhere else: whoever was ready thinks again, and so does everyone who still has an invitation. */
  function move(p, floorId, difficultyId) {
    Object.assign(p, { floorId, difficultyId, quick: false });
    unready(p);
    for (const i of invitations) if (i.code === p.code && i.until > now()) ask(i, p);
  }

  function newCode() {
    for (;;) {
      const code = Array.from({ length: 5 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('');
      if (!parties.has(code)) return code;
    }
  }

  function add(p, hero) {
    const m = { ...hero, ready: false, online: gateway.isOnline(hero.characterId), timer: null, turn: 0 };
    p.members.push(m);
    if (p.quick && !canFarm(p)) { p.quick = false; unready(p); }
    partyOf.set(m.characterId, p);
    if (!m.online) expire(p, m);
    onChange(m.characterId);
  }

  function found(hero, { floorId, difficultyId, open }) {
    const p = { code: newCode(), leaderId: hero.characterId, floorId, difficultyId, open, members: [], starting: false, fightId: null };
    parties.set(p.code, p);
    add(p, hero);
    tell(p);
    return p;
  }

  function remove(p, id) {
    const m = memberOf(p, id);
    clearTimeout(m.timer);
    p.members = p.members.filter((x) => x !== m);
    partyOf.delete(id);
    onChange(id);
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
    if (!entryBlock(next, p.floorId, p.difficultyId)) return;
    // The new leader cannot enter this floor, so fall back to the highest one they can.
    move(p, highestFor(next), DIFFICULTY_IDS[0]);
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

  /**
   * Ask `guest` into the party of `host`, or into a new one. Both are { characterId, name, classId, level }.
   * together() throws when the two have parted in the meantime.
   */
  async function invite(host, guest, together) {
    const id = host.characterId;
    function check() {
      together();
      if (inFight(guest.characterId)) throw refuse('in_fight', `${guest.name} is still in a fight.`);
      const p = partyOf.get(id);
      if (p) {
        still(p);
        if (memberOf(p, guest.characterId)) throw refuse('already_member', `${guest.name} is already in your party.`);
        if (p.fightId) throw refuse('party_busy', 'Your party is in a fight. Try again when it is over.');
        if (p.members.length >= PARTY_SIZE) throw refuse('party_full', 'Your party is full.');
      }
      const last = invitations.find((i) => i.host === id && i.guest === guest.characterId && i.rest > now());
      if (last) throw refuse('already_invited', last.until > now() ? `${guest.name} already has your invitation.` : `${guest.name} turned you down. Give them a few minutes.`);
      return p;
    }
    let p = check();
    if (manners.size > 5000) manners.clear();
    if (!manners.has(id)) manners.set(id, bucket(0.1, PARTY_LIMIT - 1, now));
    if (!manners.get(id).take()) throw new GameError(429, 'slow_down', 'You are inviting too fast. Wait a moment.');
    if (!p) {
      const hero = await load(id);
      p = check() ?? found(hero, { floorId: highestFor(hero), difficultyId: DIFFICULTY_IDS[0], open: false });
    }
    const t = now();
    invitations = invitations.filter((i) => i.rest > t);
    const from = { characterId: id, name: host.name, classId: host.classId, role: host.role, level: host.level };
    const invitation = { host: id, guest: guest.characterId, name: guest.name, from, code: p.code, until: t + INVITE_LIFE, rest: t + INVITE_LIFE };
    invitations.push(invitation);
    ask(invitation, p);
    gateway.send(id, { t: 'party.invited', name: guest.name });
  }

  const handlers = {
    'party.say'(id, { code, text }) {
      const p = channel(id, code);
      const m = memberOf(p, id);
      const clean = chatText(text);
      m.speech ??= bucket(.8, 5, now);
      if (!m.speech.take()) throw new GameError(429, 'slow_down', 'You are writing too fast. Wait a few seconds.');
      gateway.broadcast(ids(p), { t: 'party.say', code, characterId: id, name: m.name, text: clean });
    },
    'party.voice'(id, { code, mode }) {
      const p = channel(id, code);
      const m = memberOf(p, id);
      const voice = mode === 'off' ? null : mode;
      if (m.voice === voice) return;
      m.voice = voice;
      tell(p);
    },
    async 'party.create'(id, { floorId, difficultyId, open }) {
      free(id);
      const hero = await load(id);
      free(id);
      checkEntry(hero, floorId, difficultyId);
      found(hero, { floorId, difficultyId, open });
    },
    async 'party.join'(id, { code }) {
      if (partyOf.get(id)?.code === code) return tell(partyOf.get(id));
      const invited = invitationsTo(id, code).length > 0;
      free(id, invited);
      const hero = await load(id);
      // Everything below runs without a pause, so two heroes cannot take the last place.
      free(id, invited);
      const p = parties.get(code);
      if (!p) throw new GameError(404, 'no_such_party', 'No party has that code.');
      still(p);
      if (p.fightId) throw refuse('party_busy', 'That party is in a fight. Try again when it is over.');
      if (p.members.length >= PARTY_SIZE) throw refuse('party_full', 'That party is full.');
      if (partyOf.has(id)) remove(partyOf.get(id), id);
      invitations = invitations.filter((i) => i.guest !== id || i.code !== code);
      add(p, hero);
      return tell(p);
    },
    'party.decline'(id, { code }) {
      for (const i of invitationsTo(id, code)) {
        Object.assign(i, { until: 0, rest: now() + DECLINED_REST });
        gateway.send(i.host, { t: 'party.declined', name: i.name });
      }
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
      const hero = await load(id);
      const p = still(led(id));
      const floorId = change.floorId ?? p.floorId;
      const difficultyId = change.difficultyId ?? p.difficultyId;
      if (floorId !== p.floorId || difficultyId !== p.difficultyId) {
        checkEntry(hero, floorId, difficultyId);
        move(p, floorId, difficultyId);
      }
      if (change.quick != null && !!p.quick !== change.quick) {
        if (change.quick && !canFarm(p)) throw refuse('first_visit', 'Everyone must clear the floor first.');
        p.quick = change.quick;
        unready(p);
      }
      if (change.open !== undefined) p.open = change.open;
      tell(p);
    },
    'party.ready'(id, { ready }) {
      const p = still(mine(id));
      const m = memberOf(p, id);
      if (ready && levelsShort(m.level, p.floorId, p.difficultyId)) throw youTooLow(m, p.floorId, p.difficultyId);
      m.ready = ready;
      tell(p);
    },
    'party.list'(id) {
      const open = [...parties.values()].filter((p) => p.open && !p.fightId && !p.starting && p.members.length < PARTY_SIZE && memberOf(p, p.leaderId).online);
      gateway.send(id, { t: 'party.list', parties: open.slice(-LIST_SIZE).reverse().map((p) => ({ ...view(p), members: p.members.map((m) => ({ ...publicMember(m), look: undefined })) })) });
    },
    async 'party.start'(id, { stair } = {}) {
      const p = still(led(id));
      if (p.fightId) throw refuse('party_busy', 'Your party is still in a fight.');
      const others = p.members.filter((m) => m.characterId !== id);
      if (others.some((m) => !m.online)) throw refuse('not_ready', 'Someone in your party is offline.');
      if (others.some((m) => !m.ready)) throw refuse('not_ready', 'Everyone has to be ready first.');
      const busy = p.members.find((m) => inFight(m.characterId));
      if (busy) throw refuse('in_fight', `${busy.name} is still in a fight.`);
      p.starting = true;
      try {
        p.fightId = await launch({ ...(stair && { stair }), ...(p.quick && !stair && { quick: true }), characterIds: ids(p), leaderId: id, floorId: p.floorId, difficultyId: p.difficultyId });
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
    const p = partyOf.get(id);
    if (!p) return;
    const m = memberOf(p, id);
    const turn = ++m.turn;
    try {
      const hero = await load(id);
      if (partyOf.get(id) !== p || memberOf(p, id) !== m || m.turn !== turn) return;
      Object.assign(m, hero);
      tell(p);
    } catch (err) {
      log.warn(`could not refresh party member ${id}: ${err.message}`);
    }
  }

  return {
    handle: (id, message) => handlers[message.t](id, message),
    voice(id, data) {
      const p = partyOf.get(id);
      if (!p || data.length !== VOICE_SAMPLES) return;
      const sender = memberOf(p, id);
      if (!sender.online || sender.voice !== 'mic') return;
      let frame;
      for (const m of p.members) {
        if (m === sender || !m.online || !m.voice) continue;
        // Never trust a sender ID or destination supplied by the browser.
        frame ??= Buffer.concat([Buffer.from(id, 'hex'), data], VOICE_SENDER_BYTES + VOICE_SAMPLES);
        gateway.sendVoice(m.characterId, frame);
      }
    },
    invite,
    has: (id) => partyOf.has(id),
    matesOf: (id) => (partyOf.has(id) ? ids(partyOf.get(id)).filter((other) => other !== id) : []),
    refresh,
    forget(id) {
      const party = partyOf.get(id);
      if (party) remove(party, id);
      invitations = invitations.filter((invite) => invite.host !== id && invite.guest !== id);
      manners.delete(id);
    },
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
      Object.assign(m, { online: false, ready: false, voice: null });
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
      invitations = [];
      manners.clear();
    },
  };
}
