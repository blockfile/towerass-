/**
 * Every floor is a small labyrinth with the boss behind it. This file draws it, says where one can stand and which way leads on.
 * It is a pure function of floor and day, so the server and every player work it out for themselves and nobody has to send it.
 *
 * All ground is made of one kind of piece, a cell { ax, az, bx, bz, r, k }: everything within r of the line from a to b.
 * a = b makes it round. `k`: lane | hall | nook | room | stair. Pieces that belong together share an end point exactly.
 *
 * Two kinds of ground, never both at once:
 *   walking    all cells that are open. Nobody fights there, so corners and dead ends cost the fight nothing.
 *   fighting   one room. From every point of it every other one is seen and reached in a straight line.
 *
 *   labyrinth(floorId, day) -> {
 *     row        what the floor is made of, for ever: R a room, F a fork of two rooms, T a tangle of passages, M the walk of floor 100
 *     need       fights on the way, the same for every choice; pace: how much faster everybody runs between them
 *     start      the first hall (a cell); stair: the last one
 *     stops      the fights in order, each a list of one or two rooms { cell, in, out, gates, sign? }; at two the party takes one.
 *                gates: [way in, way on] as { x, z, yaw }. sign: where its sign stands, in sight of the hall. The gate itself is too far away to be read from there
 *     legs       cells walked before each stop and, at the end, to the stair
 *     jars       [{ x, z, leg }] at the ends of blind arms          marks  [{ x, z, r, leg }] rock in sight of the way, for landmarks
 *   }
 */
import { ARENA_RADIUS, BODY } from './combat.js';
import { Rng } from './rng.js';
import { crossing, crossingFor } from './crossings.js';

/** Many times faster than Math.hypot. `place` keeps Math.hypot: with the arena as its only cell it must give what clampToArena gave, to the last digit. */
const hyp = (a, b) => Math.sqrt(a * a + b * b);

/** Far enough from the arena at the origin that both can stand from the start. The way climbs towards -Z, up the screen. */
export const WAY = { z: -60, lane: 2, hall: 5.5, nook: 4, room: 8, rock: 2.5, gap: 4, pitch: 8.6, pace: 1.4 };
export const GUARDIANS = [5, 10, 20, 30, 40, 50, 75, 100];

const ROWS = {
  guardian: ['TF'],
  low: ['RTF', 'FTR', 'TFR', 'RFT', 'FRT', 'TRF'],
  mid: ['RTFR', 'FRTR', 'RFRT', 'TRFR', 'RFTR', 'RTRF'],
  high: ['FTRF', 'RFTF', 'TFRF', 'FRFT', 'FRTF', 'FTFR'],
};
// Short approaches alternate with longer delves. Keep a tangle and at least one
// fork, including a fork before the stairs on discovery floors.
const SHORT_ROUTES = {
  12: 'FT', 14: 'TRF', 16: 'FTR', 18: 'TFR', 21: 'RFT', 23: 'TFF', 26: 'RTF', 28: 'FTF',
  31: 'FT', 33: 'TFR', 35: 'FRT', 37: 'TRF', 39: 'FFT', 42: 'FTF', 44: 'TFR', 46: 'RFT', 48: 'TFF',
  52: 'FFT', 54: 'TFR', 56: 'FT', 58: 'TRF', 60: 'TFF', 63: 'FTF', 65: 'RTF', 67: 'FFT',
  69: 'TFR', 71: 'FT', 73: 'FTF', 76: 'TFF', 78: 'FFT', 80: 'TRF',
  82: 'FTF', 83: 'TF', 85: 'TFF', 87: 'FTR', 90: 'FT', 92: 'FFT', 93: 'TF',
  95: 'TFR', 97: 'FTF', 98: 'TFF',
};
/** A floor keeps its row for ever, so it stays a place one knows; what the pieces look like is new every day. */
export function rowOf(floorId) {
  if (floorId === 100) return 'M';
  if (SHORT_ROUTES[floorId]) return SHORT_ROUTES[floorId];
  const rows = GUARDIANS.includes(floorId) ? ROWS.guardian : floorId <= 10 ? ROWS.low : floorId <= 50 ? ROWS.mid : ROWS.high;
  return rows[(floorId - 1) % rows.length];
}
export const fightsOn = (floorId) => [...rowOf(floorId)].filter((k) => k === 'R' || k === 'F').length;
/** Whole days since 1970, UTC. Everybody has the same way until midnight. */
export const dayOf = (ms) => Math.floor(ms / 864e5);

// ================================================================ ground

/** The point of a cell's line nearest to (x, z). */
function nearest(c, x, z) {
  const [dx, dz] = [c.bx - c.ax, c.bz - c.az];
  const l = dx * dx + dz * dz;
  if (!l) return [c.ax, c.az];
  const t = Math.max(0, Math.min(1, ((x - c.ax) * dx + (z - c.az) * dz) / l));
  return [c.ax + dx * t, c.az + dz * t];
}

/**
 * Ground out of cells. `x, z` is its middle and `reach` its size when it is a single room.
 *   place(x, z, pad)            the nearest place where a body of radius `pad` can stand
 *   step(x, z, dx, dz, pad)     walk that far, along walls and never through them
 *   edge(x, z, fx, fz, more)    first wall along a unit ray, with optional padding behind the wall
 */
export function ground(cells) {
  const place = (x, z, pad = BODY) => {
    let best;
    let least = Infinity;
    for (const c of cells) {
      const [cx, cz] = nearest(c, x, z);
      const [ox, oz] = [x - cx, z - cz];
      const d = Math.hypot(ox, oz);
      const r = c.r - pad;
      if (d <= r) return [x, z];
      if (d - r < least) [least, best] = [d - r, [cx + (ox / d) * r, cz + (oz / d) * r]];
    }
    return best;
  };
  const step = (x, z, dx, dz, pad = BODY) => {
    const n = Math.max(1, Math.ceil(hyp(dx, dz) / 0.4));
    for (let i = 0; i < n; i++) [x, z] = place(x + dx / n, z + dz / n, pad);
    return [x, z];
  };
  const [c] = cells;
  const long = hyp(c.bx - c.ax, c.bz - c.az);
  const edge = cells.length === 1 ? cellEdge(c, long) : connectedEdge(cells);
  return { cells, x: (c.ax + c.bx) / 2, z: (c.az + c.bz) / 2, reach: c.r + long / 2, place, step, edge };
}

function cellEdge(c, long) {
  return (x, z, fx, fz, more = 0) => {
    const r = c.r + more;
    const round = (px, pz) => {
      const [ox, oz] = [x - px, z - pz];
      const along = ox * fx + oz * fz;
      const q = along ** 2 - (ox * ox + oz * oz) + r ** 2;
      return q < 0 ? 0 : -along + Math.sqrt(q);
    };
    if (!long) return round(c.ax, c.az);
    // The far side of a long room is either one of its round ends or its straight wall between them.
    const [ux, uz] = [(c.bx - c.ax) / long, (c.bz - c.az) / long];
    const across = (x - c.ax) * -uz + (z - c.az) * ux;
    const v = fx * -uz + fz * ux;
    let wall = 0;
    if (Math.abs(v) > 1e-9) {
      const t = ((v > 0 ? r : -r) - across) / v;
      const at = (x + fx * t - c.ax) * ux + (z + fz * t - c.az) * uz;
      if (at >= 0 && at <= long) wall = t;
    }
    return Math.max(round(c.ax, c.az), round(c.bx, c.bz), wall);
  };
}

// A ray intersects each capsule in one interval. Extend through intervals
// containing the current tip until none can take it farther. A gap ends the
// shot even when a second road lines up perfectly behind that wall.
function connectedEdge(cells) {
  const parts = cells.map(c => ({
    c, edge: cellEdge(c, hyp(c.bx - c.ax, c.bz - c.az)),
    x0: Math.min(c.ax, c.bx) - c.r, x1: Math.max(c.ax, c.bx) + c.r,
    z0: Math.min(c.az, c.bz) - c.r, z1: Math.max(c.az, c.bz) + c.r,
  }));
  return (x, z, fx, fz, more = 0) => {
    let end = 0;
    for (let pass = 0; pass < parts.length; pass++) {
      const tip = end, u = x + fx * tip, v = z + fz * tip;
      for (const part of parts) {
        if (u < part.x0 - more - 1e-8 || u > part.x1 + more + 1e-8 ||
            v < part.z0 - more - 1e-8 || v > part.z1 + more + 1e-8) continue;
        const [px, pz] = nearest(part.c, u, v);
        if ((u - px) ** 2 + (v - pz) ** 2 > (part.c.r + more) ** 2 + 1e-8) continue;
        end = Math.max(end, part.edge(x, z, fx, fz, more));
        if (end >= 32) return 32;
      }
      if (end <= tip + 1e-8) break;
    }
    return end;
  };
}
export const ARENA = ground([{ ax: 0, az: 0, bx: 0, bz: 0, r: ARENA_RADIUS, k: 'room' }]);

/** What is open once the fights in `picks` are won; picks[i] is the room taken at stop i. The gate not taken is shut from then on. */
export function openCells(lab, picks) {
  const cells = [];
  for (let i = 0; i <= picks.length; i++) {
    cells.push(...lab.legs[i]);
    const rooms = i < picks.length ? [lab.stops[i][picks[i]]] : (lab.stops[i] ?? []);
    for (const room of rooms) cells.push(...room.in, room.cell, ...(i < picks.length ? room.out : []));
  }
  return cells;
}

/** Points that belong together were written down once, so they are equal to the last digit. */
const key = (x, z) => x * 4096 + z;
/**
 * Which way leads on? For the flames, the small map and simulated players.
 * compass(cells, goals)(x, z) -> { x, z, left }: the next corner to walk to, and how far it still is to the nearest goal cell.
 */
export function compass(cells, goals) {
  const at = new Map();
  const node = (x, z) => at.get(key(x, z)) ?? at.set(key(x, z), { x, z, left: Infinity, on: [] }).get(key(x, z));
  const known = cells.map((c) => {
    const [a, b] = [node(c.ax, c.az), node(c.bx, c.bz)];
    const l = hyp(a.x - b.x, a.z - b.z);
    if (l) a.on.push([b, l]), b.on.push([a, l]);
    return [c, a, b];
  });
  const todo = goals.map((g) => Object.assign(node(g.ax, g.az), { left: 0 }));
  while (todo.length) {
    todo.sort((p, q) => q.left - p.left);
    const n = todo.pop();
    for (const [m, l] of n.on) if (n.left + l < m.left - 1e-9) todo.push(Object.assign(m, { left: n.left + l }));
  }
  return (x, z) => {
    let best = null;
    for (const [c, a, b] of known) {
      const [px, pz] = nearest(c, x, z);
      const off = hyp(x - px, z - pz);
      // A lane around the corner can be closer than its actual walkable edge.
      // Wait until the hero fits inside it before turning (allow network rounding).
      if (off > c.r - BODY + .008) continue;
      for (const n of [a, b]) {
        // Whoever has all but reached a corner looks past it.
        const to = hyp(n.x - x, n.z - z);
        if (to < 1 && n.left > 0) continue;
        const left = off + hyp(n.x - px, n.z - pz) + n.left;
        if (!best || left < best.left - 1e-9) best = { x: n.x, z: n.z, left, px, pz };
      }
    }
    return best;
  };
}

// ================================================================ pieces. Here `u` counts upwards; it becomes z at the end.

/** Every tangle of four columns and three storeys: in at column i, out at column o, two ways up that part at once, one blind arm. */
const TANGLES = [];
for (let n = 0; n < 4 ** 6; n++) {
  const [i, a, b, c, d, o] = Array.from({ length: 6 }, (_, k) => (n >> (2 * k)) & 3);
  if (a >= b || c === d) continue;
  const across = (p, q) => Math.abs(i - p) + Math.abs(p - q) + Math.abs(q - o);
  const meet = Math.max(Math.min(a, c), Math.min(b, d)) <= Math.min(Math.max(a, c), Math.max(b, d));
  const ways = meet ? [across(a, c), across(b, d), across(a, d), across(b, c)] : [across(a, c), across(b, d)];
  const floors = [[Math.min(i, a), Math.max(i, b)], null, [Math.min(o, c, d), Math.max(o, c, d)]];
  const mid = [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)];
  // Two ways that differ, neither of them long, and the storey in the middle in one piece: a loop with a cross way, not a knot.
  if (!meet || Math.min(...ways) < 2 || Math.min(...ways) > 3 || Math.max(across(a, c), across(b, d)) > 6) continue;
  floors[1] = [Math.min(...mid), Math.max(...mid)];
  TANGLES.push({ i, o, up: [[a, b], [c, d]], floors });
}
export const TANGLE_COUNT = TANGLES.length;

const disc = (x, u, r, k) => ({ ax: x, au: u, bx: x, bu: u, r, k });
const lane = ([ax, au], [bx, bu]) => ({ ax, au, bx, bu, r: WAY.lane, k: 'lane' });
const lanes = (...p) => p.slice(1).map((q, i) => lane(p[i], q));

function draw(floorId, rng) {
  const R = WAY.room + (floorId > 40 ? 1 : 0);
  const row = rowOf(floorId);
  const { hall, gap, pitch, lane: half } = WAY;
  const lab = { row, need: fightsOn(floorId), pace: row === 'M' ? 1 : WAY.pace, legs: [[]], stops: [], jars: [], marks: [], sites: [] };
  const site = ([x, u]) => lab.sites.push({ x, u, leg: lab.legs.length - 1 });
  const leg = () => lab.legs.at(-1);
  // Where the way stands: its last point, and the height above which the rock is still whole.
  let p = [0, hall];
  let top = hall * 2;
  let turn = rng.chance(0.5) ? 1 : -1;
  /** Sideways to the next piece, by turns to both sides, never far from the middle. */
  const aside = (most) => {
    const off = rng.range(0.45, 1) * most * turn;
    turn = -turn;
    return Math.abs(p[0] + off) > 9 ? p[0] - Math.sign(p[0]) * Math.abs(off) : p[0] + off;
  };
  lab.start = disc(0, hall, hall, 'hall');
  leg().push(lab.start);

  const pieces = {
    R() {
      const shape = (floorId + lab.stops.length + rng.int(0, 1)) % 4;
      const r = [R, R - 1, R - 1.5, R + .7][shape];
      const l = [0, 7, 10, 0][shape];
      const side = p[0] > 3 ? -1 : p[0] < -3 ? 1 : turn;
      const x = aside(l ? 4 : 7);
      const u = top + gap + r;
      const cell = { ax: x, au: u, bx: x + side * l, bu: u, r, k: 'room' };
      lab.stops.push([{ cell, in: [lane(p, [x, u])], out: [] }]);
      lab.legs.push([]);
      [p, top] = [[x + side * l, u], u + r];
    },
    F() {
      const x = aside(6);
      const h = top + gap + hall;
      leg().push(lane(p, [x, h]), disc(x, h, hall, 'hall'));
      const [bent, square] = [rng.chance(0.5), rng.chance(0.5)];
      // One room may lie higher than the other: then one prize is near and one far.
      const lift = rng.pick([0, 0, 4.5]);
      const high = rng.pick([-1, 1]);
      const gallery = (floorId + lab.stops.length) % 3 === 0;
      const dx = R + 3.4;
      const low = h + (bent ? half + gap + R : hall + R + 1.5);
      const join = low + lift + R + gap + half + (square ? 0 : 2);
      lab.stops.push([-1, 1].map((s) => {
        const at = [x + s * dx, low + (s === high ? lift : 0)];
        const far = gallery ? [at[0] + s * 6, at[1]] : at;
        return {
          cell: { ...disc(...at, gallery ? R - 1 : R, 'room'), bx: far[0] },
          in: bent ? lanes([x, h], [at[0], h], at) : [lane([x, h], at)],
          out: square || gallery ? lanes(far, [far[0], join], [x, join]) : [lane(at, [x, join])],
        };
      }));
      lab.marks.push({ x, u: (low + join) / 2 - 2, r: 1.6, leg: lab.legs.length - 1 });
      lab.legs.push([]);
      [p, top] = [[x, join], join + half];
    },
    T() {
      if (floorId % 9 !== 0) {
        const entry = [aside(5), top + gap + 4];
        const { paths, sites, jar, at, plaza, end } = crossing(floorId, rng, entry);
        lab.crossing = crossingFor(floorId).name;
        leg().push(lane(p, entry), ...paths.flatMap(path => lanes(...path)));
        if (plaza) leg().push(disc(...plaza, 5.3, 'hall'));
        for (const spot of sites) {
          leg().push(disc(...spot, 3.65, 'hall'));
          site(spot);
        }
        leg().push(lane(at, jar), disc(...jar, WAY.nook, 'nook'));
        lab.jars.push({ x: jar[0], u: jar[1], leg: lab.legs.length - 1 });
        [p, top] = [end, Math.max(jar[1], end[1]) + 4];
        return;
      }
      lab.crossing = 'The labyrinth';
      const t = rng.pick(TANGLES);
      const flip = rng.chance(0.5) ? 1 : -1;
      const x0 = aside(5) - flip * t.i * pitch;
      const u0 = top + gap + half;
      const at = (c, s) => [x0 + flip * c * pitch, u0 + s * pitch];
      leg().push(lane(p, at(t.i, 0)));
      t.floors.forEach(([lo, hi], s) => { for (let c = lo; c < hi; c++) leg().push(lane(at(c, s), at(c + 1, s))); });
      t.up.forEach((cols, s) => { for (const c of cols) leg().push(lane(at(c, s), at(c, s + 1))); });
      // The blind arm goes off to a side, in the middle or at the top, on the side nearer to the middle of the picture.
      const arms = [1, 2].flatMap((s) => [[t.floors[s][0], -1], [t.floors[s][1], 1]].map(([c, d]) => ({ s, c, d })));
      const { s, c, d } = rng.pick(arms.filter((a) => Math.abs(at(a.c + a.d, 0)[0]) < 25).length ? arms.filter((a) => Math.abs(at(a.c + a.d, 0)[0]) < 25) : arms);
      const end = at(c + 1.35 * d, s);
      leg().push(lane(at(c, s), end), disc(...end, WAY.nook, 'nook'));
      lab.jars.push({ x: end[0], u: end[1], leg: lab.legs.length - 1 });
      const [a, b] = t.up[0];
      site(at(a, 1));
      site(at(b, 1));
      lab.marks.push({ x: (at(a, 0)[0] + at(Math.min(b, a + 1), 0)[0]) / 2, u: u0 + pitch / 2, r: 1.4, leg: lab.legs.length - 1 });
      [p, top] = [at(t.o, 2), u0 + 2 * pitch + half];
    },
    /** Floor 100: nobody is left. One winding way with eight bays, one for each region climbed. */
    M() {
      lab.crossing = 'The last vigil';
      const side = turn;
      const line = Array.from({ length: 17 }, (_, i) => [side * Math.sin((i / 16) * Math.PI * 2) * 8, top + gap + i * 4.2]);
      leg().push(...lanes(p, ...line));
      for (let i = 0; i < 8; i++) {
        const [x, u] = line[i * 2 + 1];
        const s = i % 2 ? -1 : 1;
        leg().push(lane([x, u], [x + s * 5, u]));
        site([x + s * 5, u]);
        lab.marks.push({ x: x + s * 5, u, r: 1.4, leg: 0, bay: i });
      }
      [p, top] = [line[16], line[16][1] + half];
    },
  };
  for (const k of row) pieces[k]();
  const end = [aside(6), top + gap + hall];
  lab.stair = disc(...end, hall, 'stair');
  leg().push(lane(p, end), lab.stair);
  return settle(lab);
}

/** From u to z, and the gates of every room: where its passages break through its wall. */
function settle(lab) {
  const z = (u) => WAY.z - u;
  const done = new Set();
  const cell = (c) => {
    if (done.has(c)) return c;
    done.add(c);
    const { au, bu } = c;
    delete c.au;
    delete c.bu;
    return Object.assign(c, { az: z(au), bz: z(bu) });
  };
  lab.legs.flat().forEach(cell);
  for (const o of [...lab.jars, ...lab.marks, ...lab.sites]) {
    o.z = z(o.u);
    delete o.u;
  }
  lab.stops.forEach((rooms, i) => rooms.forEach((room) => {
    [room.cell, ...room.in, ...room.out].forEach(cell);
    const mouth = (c, inwards) => {
      let [a, b] = inwards ? [[c.ax, c.az], [c.bx, c.bz]] : [[c.bx, c.bz], [c.ax, c.az]];
      const yaw = Math.atan2(c.bx - c.ax, c.bz - c.az);
      for (let n = 0; n < 30; n++) {
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const [px, pz] = nearest(room.cell, ...m);
        if (hyp(m[0] - px, m[1] - pz) > room.cell.r) a = m;
        else b = m;
      }
      return { x: a[0], z: a[1], yaw };
    };
    // Where the hall ends and the passage begins, on the wall away from the camera: a phone held upright just sees both from the middle.
    if (rooms.length > 1) {
      const [c] = room.in;
      const d = hyp(c.bx - c.ax, c.bz - c.az);
      const [ux, uz] = [(c.bx - c.ax) / d, (c.bz - c.az) / d];
      const up = ux > 0 ? 1 : -1;
      room.sign = { x: c.ax + ux * (WAY.hall - 0.4) + uz * up * WAY.lane, z: c.az + uz * (WAY.hall - 0.4) - ux * up * WAY.lane };
    }
    const [p, q] = [room.cell.bx, room.cell.bz];
    const out = room.out[0] ?? lab.legs[i + 1].find((c) => c.k === 'lane' && c.ax === p && c.az === q) ?? lab.stops[i + 1].flatMap((r) => r.in).find((c) => c.ax === p && c.az === q);
    room.gates = [mouth(room.in.at(-1), true), mouth(out, false)];
  }));
  return lab;
}

// ================================================================ is it sound?

const gapOf = (c, d) => {
  const side = (px, pz, qx, qz, x, z) => (qx - px) * (z - pz) - (qz - pz) * (x - px);
  const cross = side(c.ax, c.az, c.bx, c.bz, d.ax, d.az) * side(c.ax, c.az, c.bx, c.bz, d.bx, d.bz) < 0 && side(d.ax, d.az, d.bx, d.bz, c.ax, c.az) * side(d.ax, d.az, d.bx, d.bz, c.bx, c.bz) < 0;
  if (cross) return -c.r - d.r;
  const far = (e, x, z) => { const [px, pz] = nearest(e, x, z); return hyp(px - x, pz - z); };
  return Math.min(far(c, d.ax, d.az), far(c, d.bx, d.bz), far(d, c.ax, c.az), far(d, c.bx, c.bz)) - c.r - d.r;
};
const ends = (c) => [key(c.ax, c.az), key(c.bx, c.bz)];
const joined = (c, d) => ends(c).some((e) => ends(d).includes(e));

/** Every way to take the forks. */
export const choices = (lab) => lab.stops.reduce((all, rooms) => all.flatMap((c) => rooms.map((_, i) => [...c, i])), [[]]);

/** What is wrong with a labyrinth; empty when it always leads to the stair and every wall has room to stand. */
export function flaws(lab) {
  const out = [];
  const all = [...lab.legs.flat(), ...lab.stops.flat().flatMap((r) => [r.cell, ...r.in, ...r.out])];
  const long = (c) => hyp(c.bx - c.ax, c.bz - c.az);
  all.forEach((c, i) => all.forEach((d, j) => {
    if (j <= i || joined(c, d)) return;
    const gap = gapOf(c, d);
    if (gap >= (c.k === 'lane' && d.k === 'lane' ? 2 : WAY.rock - 0.1)) return;
    // Pieces that leave the same hall, or lie one short step apart, meet inside what joins them.
    if (all.some((e) => joined(c, e) && joined(d, e) && (e.k !== 'lane' || long(e) < c.r + d.r + WAY.rock))) return;
    out.push(`${c.k} and ${d.k} too close: ${gap.toFixed(2)}`);
  }));
  for (const c of all) if (c.k === 'lane' && c.bz > c.az + 1e-6) out.push('a passage down the screen');
  for (const picks of choices(lab)) {
    if (compass(openCells(lab, picks), [lab.stair])(lab.start.ax, lab.start.az)?.left >= 260) out.push('route too long');
    for (let n = 0; n <= lab.stops.length; n++) {
      const cells = openCells(lab, picks.slice(0, n));
      const goals = n < lab.stops.length ? lab.stops[n].map((r) => r.cell) : [lab.stair];
      for (const g of goals) {
        const from = n ? lab.stops[n - 1][picks[n - 1]].cell : lab.start;
        if (!Number.isFinite(compass(cells, [g])(from.ax, from.az)?.left ?? Infinity)) out.push(`no way to stop ${n}`);
      }
    }
  }
  if (all.some((c) => Math.max(Math.abs(c.ax), Math.abs(c.bx)) + c.r > 45 || c.bz < -245)) out.push('out of bounds');
  return out;
}

/** Only for tests: one attempt, sound or not. */
export const sketch = (floorId, seed) => draw(floorId, new Rng(seed));

/** The labyrinth of this floor on this day. */
export function labyrinth(floorId, day) {
  const rng = new Rng(Math.imul(day + 1, 0x9e3779b1) ^ Math.imul(floorId, 0x85ebca6b));
  for (let tries = 1; tries <= 60; tries++) {
    const lab = draw(floorId, rng);
    if (!flaws(lab).length) return Object.assign(lab, { floorId, day, tries });
  }
  throw new Error(`no labyrinth for floor ${floorId} on day ${day}`);
}
