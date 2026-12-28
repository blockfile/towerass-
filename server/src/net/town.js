import { JUMP_TIME, SEAT_REACH, SPRINT, TOWN_BODY, TOWN_SEATS, TOWN_LIMIT, TOWN_SPAWN, TOWN_SPEED, highestCleared, placeAt, placeOf, townClear, townFree, townPlace, townStep } from '@ascension/shared';
import { bucket } from '../lib/bucket.js';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';
import { chatText } from './chat.js';

const DEFAULTS = {
  /** Most heroes in one square, which is one copy of the town. */
  limit: TOWN_LIMIT,
  /** Seconds a hero stays standing after their connection closes, so that a reload does not flicker. */
  grace: 6,
  /** Seconds a hero's last place is remembered. */
  memory: 120,
  /** Seconds between looks at the counts. */
  news: 3,
};
const TICK_MS = 100;

/** Faster than a hero walks, so that nobody is held back by an uneven connection, and at most this far in one go. */
const PACE = TOWN_SPEED * 1.15;
const BURST = PACE * 0.75;
/** How far a hero may be inside a wall by the server's reckoning, at the end of a step and on the way. */
const SLACK = 0.08;
const WAY_BODY = TOWN_BODY - 0.15;
/** Shorter steps than this only turn the hero. */
const STILL = 0.005;
/** Seconds between two corrections to the same hero. One is on its way already. */
const PUT_EVERY = 0.3;

const slow = (message) => new GameError(429, 'slow_down', message);
const round = (v) => Math.round(v * 100) / 100;
const wrap = (yaw) => Math.atan2(Math.sin(yaw), Math.cos(yaw));

/** How far a hero walked from one point to another, straight or sliding along a wall. Infinity when that cannot be. */
export function wayLength(ax, az, bx, bz) {
  const straight = Math.hypot(bx - ax, bz - az);
  if (straight > BURST || !townFree(bx, bz, TOWN_BODY, SLACK)) return Infinity;
  if (townClear(ax, az, bx, bz, WAY_BODY)) return straight;
  let [x, z] = [ax, az];
  let walked = 0;
  const n = Math.ceil(straight / 0.3);
  for (let i = 0; i < n; i++) {
    const [nx, nz] = townStep(x, z, (bx - ax) / n, (bz - az) / n);
    walked += Math.hypot(nx - x, nz - z);
    [x, z] = [nx, nz];
  }
  return townClear(x, z, bx, bz, WAY_BODY) ? walked + Math.hypot(bx - x, bz - z) : Infinity;
}

/** Somewhere near the fountain, so that newcomers do not stand inside each other. */
function arrival() {
  const turn = Math.random() * Math.PI * 2;
  const far = Math.sqrt(Math.random()) * 3;
  const [x, z] = townPlace(TOWN_SPAWN.x + Math.sin(turn) * far, TOWN_SPAWN.z + Math.cos(turn) * far);
  return { x, z, yaw: TOWN_SPAWN.yaw };
}

const outOf = (place) => ({ x: place.out[0], z: place.out[1], yaw: place.yaw });
/** Someone who comes back here would walk straight into the Tower. */
const inGate = ({ x, z }) => placeAt(x, z)?.id === 'gate';

/**
 * Lastlight, in memory. A square is one copy of the town; heroes only ever hear about others in their own.
 *   gateway    { send, broadcast, accountOf }. broadcast returns the heroes it skipped
 *   load(id)   current { characterId, name, classId, role, level, power, look, progress }
 *   inFight(id), inParty(id), matesOf(id) -> ids of the others in the party
 *   world()    { online, climbing }
 *   invite(host, guest, together)   ask a hero into a party; together() throws when the two have parted
 */
export function createTown({ gateway, load, inFight, inParty, matesOf, world, invite, settings, now = () => performance.now() / 1000 }) {
  const o = { ...DEFAULTS, ...settings };
  const squares = new Set();
  /** characterId -> hero */
  const heroes = new Map();
  /** characterId -> the entry being prepared. Anything that takes the hero elsewhere removes it. */
  const entering = new Map();
  /** characterId -> { x, z, yaw, until } */
  const places = new Map();
  /** characterId -> limits that outlive a visit */
  const limits = new Map();
  let timer = null;
  let nextNews = 0;
  /** The counts everyone in the town has, as text. */
  let told = null;

  const here = (id) => {
    const h = heroes.get(id);
    return h && h.away === null ? h : null;
  };
  function present(id) {
    const h = here(id);
    if (!h) throw new GameError(409, 'not_in_town', 'You are not in the town.');
    return h;
  }
  const watching = (square) => [...square.heroes].filter((h) => h.away === null).map((h) => h.characterId);
  const tell = (square, message, except) => gateway.broadcast(watching(square).filter((id) => id !== except), message);
  const row = (h) => [h.n, round(h.x), round(h.z), round(h.yaw)];
  const view = (h) => ({
    n: h.n, characterId: h.characterId, name: h.name, classId: h.classId, role: h.role, level: h.level, job: h.job, jobLevel: h.jobLevel, power: h.power, look: h.look, top: h.top, party: h.party,
    x: round(h.x), z: round(h.z), yaw: round(h.yaw), ...(h.seat && { seat: h.seat }),
  });
  /** The part of a hero that comes from the database. */
  const facts = ({ name, classId, role, level, job, jobLevel, power, look, progress }) => ({ name, classId, role, level, job, jobLevel, power, look, top: highestCleared(progress) });

  function counts() {
    let town = 0;
    for (const h of heroes.values()) if (h.away === null) town += 1;
    const { online, climbing } = world();
    return { online, town, climbing };
  }

  function limitsOf(id) {
    let l = limits.get(id);
    if (!l) limits.set(id, (l = { enter: bucket(0.5, 8, now), say: bucket(0.5, 4, now), emote: bucket(0.7, 3, now), seat: bucket(3, 5, now) }));
    l.used = now();
    return l;
  }

  // ---------------------------------------------------------------- coming and going

  /** Where a hero belongs: with their party if there is room, else where they were, else where most people are. */
  function squareFor(id) {
    const current = heroes.get(id)?.square;
    const mates = new Set(matesOf(id));
    let best = null;
    let most = -1;
    for (const square of squares) {
      const others = [...square.heroes].filter((h) => h.characterId !== id);
      if (others.length >= o.limit) continue;
      const score = others.filter((h) => mates.has(h.characterId)).length * 1e6 + (square === current ? 1e5 : 0) + others.length;
      if (score > most) [best, most] = [square, score];
    }
    return best;
  }

  function spot(id, from) {
    if (from) return outOf(placeOf(from));
    const last = places.get(id);
    if (!last || last.until < now()) return arrival();
    return inGate(last) ? outOf(placeOf('gate')) : last;
  }

  async function enter(id, { from }) {
    if (inFight(id)) throw new GameError(409, 'in_fight', 'Finish your fight first.');
    if (!limitsOf(id).enter.take()) throw slow('You are coming and going too fast. Wait a moment.');
    const visit = {};
    entering.set(id, visit);
    let hero;
    try {
      hero = await load(id);
    } finally {
      if (entering.get(id) === visit) entering.delete(id);
      else hero = null;
    }
    if (!hero) return;
    if (inFight(id)) throw new GameError(409, 'in_fight', 'Finish your fight first.');

    const account = gateway.accountOf(id);
    for (const other of [...heroes.values()]) if (other.account === account && other.characterId !== id) depart(other);

    let h = heroes.get(id);
    let square = squareFor(id);
    if (h && (from || h.square !== square || inGate(h))) {
      depart(h);
      h = null;
      square = squareFor(id);
    }
    if (h) {
      Object.assign(h, { away: null, behind: false });
      change(h, { ...facts(hero), party: inParty(id) });
    } else {
      if (!square) squares.add((square = { heroes: new Set(), moved: new Set(), last: 0 }));
      const { x, z, yaw } = spot(id, from);
      h = {
        characterId: id, account, square, n: ++square.last, ...facts(hero), party: inParty(id), x, z, yaw,
        away: null, legs: bucket(PACE, BURST, now), astray: false, putAt: -Infinity, behind: false, turn: 0,
      };
      heroes.set(id, h);
      square.heroes.add(h);
      tell(square, { t: 'town.join', hero: view(h) }, id);
    }
    const c = counts();
    // The next round of news reaches everyone, including whoever just read a passing value.
    if (JSON.stringify(c) !== told) told = null;
    const [n, ...at] = row(h);
    gateway.send(id, { t: 'town.state', n, x: at[0], z: at[1], yaw: at[2], ...(h.seat && { seat: h.seat }), heroes: [...square.heroes].filter((other) => other !== h).map(view), counts: c });
    timer ??= setInterval(tick, TICK_MS);
  }

  function depart(h, via = null) {
    const { square, characterId, n, x, z, yaw } = h;
    heroes.delete(characterId);
    square.heroes.delete(h);
    square.moved.delete(h);
    places.set(characterId, { x, z, yaw, until: now() + o.memory });
    if (square.heroes.size) tell(square, { t: 'town.left', n, via });
    else squares.delete(square);
    if (squares.size) return;
    clearInterval(timer);
    timer = null;
  }

  /** The others see someone walk through a door only when they stood at it. */
  function doorway(h, via) {
    const place = via && placeOf(via);
    return place && Math.hypot(place.door[0] - h.x, place.door[1] - h.z) <= place.reach + 2 ? via : null;
  }

  /** Take a hero out, wherever they are on their way to. */
  function remove(id, via) {
    entering.delete(id);
    const h = heroes.get(id);
    if (h) depart(h, doorway(h, via));
  }

  // ---------------------------------------------------------------- walking

  function put(h) {
    if (now() - h.putAt < PUT_EVERY) return;
    Object.assign(h, { putAt: now(), astray: false });
    const [, x, z, yaw] = row(h);
    gateway.send(h.characterId, { t: 'town.put', x, z, yaw });
  }

  function setSeat(h, seat) {
    if (!seat && !h.seat) return;
    h.seat = seat;
    tell(h.square, { t: 'town.seat', n: h.n, seat }, h.characterId);
  }

  function go(id, { x, z, yaw, sprint }) {
    const h = here(id);
    // Steps may still arrive from someone who has just gone in somewhere.
    if (!h) return;
    const moves = Math.hypot(x - h.x, z - h.z) >= STILL;
    if (moves && !h.legs.take(wayLength(h.x, h.z, x, z) / (sprint ? SPRINT : 1))) {
      h.astray = true;
      put(h);
      return;
    }
    const before = row(h);
    if (moves) {
      setSeat(h, null);
      Object.assign(h, { x, z });
    }
    Object.assign(h, { yaw: wrap(yaw), astray: false });
    if (row(h).some((v, i) => v !== before[i])) h.square.moved.add(h);
  }

  function tick() {
    const t = now();
    for (const h of [...heroes.values()]) {
      if (h.away !== null && t - h.away >= o.grace) depart(h);
      else if (h.astray) put(h);
    }
    for (const square of squares) share(square);
    if (t < nextNews) return;
    nextNews = t + o.news;
    spread();
    for (const [id, p] of places) if (p.until < t) places.delete(id);
    // By then every limit is full again, so nothing is forgiven early.
    for (const [id, l] of limits) if (t - l.used > 60) limits.delete(id);
  }

  function share(square) {
    const send = (to, movers) => {
      if (!to.length || !movers.size) return;
      const skipped = gateway.broadcast(to.map((h) => h.characterId), { t: 'town.f', u: [...movers].map(row) }, { droppable: true });
      for (const h of to) h.behind = skipped.includes(h.characterId);
    };
    const all = [...square.heroes].filter((h) => h.away === null);
    // Whoever missed something hears where everyone is, until their connection keeps up again.
    const late = all.filter((h) => h.behind);
    send(all.filter((h) => !h.behind), square.moved);
    send(late, square.heroes);
    square.moved.clear();
  }

  function spread() {
    const c = counts();
    const text = JSON.stringify(c);
    if (text === told) return;
    told = text;
    for (const square of squares) tell(square, { t: 'town.counts', counts: c });
  }

  // ---------------------------------------------------------------- what the others see

  function change(h, news) {
    const before = JSON.stringify(view(h));
    Object.assign(h, news);
    if (JSON.stringify(view(h)) !== before) tell(h.square, { t: 'town.hero', hero: view(h) }, h.characterId);
  }

  /** Level, gear or progress changed. */
  async function refresh(id) {
    const h = heroes.get(id);
    if (!h) return;
    const turn = ++h.turn;
    try {
      const hero = await load(id);
      if (heroes.get(id) === h && h.turn === turn) change(h, facts(hero));
    } catch (err) {
      log.warn(`could not refresh ${id} in the town: ${err.message}`);
    }
  }

  const handlers = {
    'town.enter': enter,
    'town.leave': (id, { via }) => remove(id, via),
    'town.go': go,
    'town.seat'(id, { seat }) {
      const h = here(id);
      if (!h) return;
      if (seat) {
        const spot = TOWN_SEATS[seat.id];
        // Leave room for rounding of the last reported step. The server keeps
        // the walkable anchor and never accepts a height from a client.
        const close = spot && Math.hypot(h.x - spot.x, h.z - spot.z) <= SEAT_REACH + 0.02;
        const taken = [...h.square.heroes].some((other) => other !== h && other.seat?.id === seat.id);
        if (!limitsOf(id).seat.take() || !close || taken || (h.seat && h.seat.id !== seat.id)) {
          gateway.send(id, { t: 'town.seat', n: h.n, seat: h.seat ?? null, taken });
          return;
        }
      }
      setSeat(h, seat);
    },
    'town.jump'(id) {
      const h = here(id);
      if (!h || now() < h.landAt) return;
      h.landAt = now() + JUMP_TIME;
      tell(h.square, { t: 'town.jump', n: h.n }, id);
    },
    'town.say'(id, { text }) {
      const h = present(id);
      const clean = chatText(text);
      if (!limitsOf(id).say.take()) throw slow('You are writing too fast. Wait a few seconds.');
      tell(h.square, { t: 'town.say', n: h.n, characterId: id, name: h.name, text: clean });
    },
    'town.emote'(id, { id: emote }) {
      const h = present(id);
      if (!limitsOf(id).emote.take()) throw slow('Too many gestures at once. Wait a moment.');
      tell(h.square, { t: 'town.emote', n: h.n, id: emote });
    },
    'town.invite'(id, { characterId }) {
      const host = present(id);
      if (characterId === id) throw new GameError(409, 'invite_self', 'You can’t invite yourself.');
      // The same answer whether they left, never existed or stand in another square.
      const together = () => {
        const guest = here(characterId);
        if (!guest || guest.square !== here(id)?.square) throw new GameError(404, 'not_here', 'That hero is not here any more.');
        return guest;
      };
      return invite(host, together(), together);
    },
  };

  return {
    handle: (id, message) => handlers[message.t](id, message),
    remove,
    refresh,
    /** Joined or left a party. */
    partyChanged(id) {
      const h = heroes.get(id);
      if (h) change(h, { party: inParty(id) });
    },
    disconnected(id) {
      entering.delete(id);
      const h = heroes.get(id);
      if (h) h.away ??= now();
    },
    counts,
    tick,
    size: () => squares.size,
    close() {
      clearInterval(timer);
      timer = null;
      for (const m of [squares, heroes, entering, places, limits]) m.clear();
    },
  };
}
