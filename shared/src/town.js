/**
 * Lastlight, the town at the foot of the Tower: where everyone lands, meets and sets out from.
 * The Tower stands at the origin and its gate faces +Z, so the town lies along +Z and "towards the Tower" is -Z.
 * Both sides use this file: the client to move, find a way and build the town, the server to check every step.
 * Distances are world units (a hero is about two tall), yaw 0 faces +Z.
 */
export const TOWN_NAME = 'Lastlight';
export const TOWN_SPEED = 7;
/** Radius of a walking hero. */
export const TOWN_BODY = 0.45;
/** Most heroes who see each other. More than that and another copy of the town opens. */
export const TOWN_LIMIT = 40;
export const CHAT_LIMIT = 140;

/** The walkable ground: a rectangle with rounded corners. */
export const TOWN_BOUNDS = { x0: -54, x1: 54, z0: 22, z1: 126, corner: 16 };

/**
 * What can be entered or used. `door` is where a hero stands to use it (within `reach`), `out` where they appear when they
 * come back, looking along `yaw`. The gate is entered by walking through it; everything else asks first.
 */
export const PLACES = [
  { id: 'gate', name: 'The Gate', does: 'Climb the Tower', door: [0, 26.4], reach: 4.6, out: [0, 39], yaw: 0 },
  { id: 'forge', name: 'The Forge', does: 'Strengthen your gear', door: [-20.5, 84], reach: 3, out: [-18.5, 84], yaw: Math.PI / 2 },
  { id: 'market', name: 'The Market', does: 'Buy supplies and gear', door: [20.5, 84], reach: 3, out: [18.5, 84], yaw: -Math.PI / 2 },
  { id: 'hall', name: 'Climbers’ Hall', does: 'Find a party', door: [-17, 107], reach: 3, out: [-15.4, 105], yaw: Math.PI * 0.75 },
  { id: 'vault', name: 'The Vault', does: 'Connect a wallet', door: [22, 57], reach: 3, out: [20, 58], yaw: -Math.PI / 2 },
  { id: 'inn', name: 'The Long Rest', does: 'See to your hero', door: [17, 107], reach: 3, out: [15.4, 105], yaw: -Math.PI * 0.75 },
];
export const placeOf = (id) => PLACES.find((p) => p.id === id);

/** Townsfolk. They are part of the town, not players, and are always shown as such. */
export const TOWNSFOLK = [
  { id: 'warden', name: 'Warden Isolde', role: 'Keeps the gate', model: 'warrior', x: -7.4, z: 36, yaw: 0.5, lines: ['The gate is open. It has always been open. That is what worries me.', 'Red on the ground means move. Gold means you may parry. Wait for the flash either way.', 'Past the twentieth floor, bring company.'] },
  { id: 'smith', name: 'Brannoc', role: 'Smith', model: 'warrior', x: -19.4, z: 80.4, yaw: 1.2, lines: ['Bring me embers and I will bring you an edge.', 'Failed today? The next strike has better odds. It always does.', 'Sell what you do not wear, or melt it down.'] },
  { id: 'trader', name: 'Odile', role: 'Trader', model: 'mage', x: 19.2, z: 80.2, yaw: -1.2, lines: ['Potions first, pride later.', 'My stock gets better when you do.'] },
  { id: 'herald', name: 'Teodric', role: 'Herald of the hall', model: 'cleric', x: -13.6, z: 108.6, yaw: 2.5, lines: ['Five to a party. The high floors are built for it.', 'See someone out there you like the look of? Ask them along.'] },
  { id: 'keeper', name: 'Maren', role: 'Keeper of the Vault', model: 'cleric', x: 19.4, z: 61.4, yaw: -1.9, lines: ['Connecting a wallet only proves it is yours. It moves nothing.', 'Nobody here will ever ask for your recovery phrase. If someone does, walk away.'] },
];

export const EMOTES = [
  { id: 'wave', name: 'Wave' },
  { id: 'cheer', name: 'Cheer' },
  { id: 'bow', name: 'Bow' },
  { id: 'dance', name: 'Dance' },
  { id: 'sit', name: 'Sit' },
];
export const EMOTE_IDS = EMOTES.map((e) => e.id);

/** Where heroes first appear: the south side of the fountain, looking at the Tower. */
export const TOWN_SPAWN = { x: 0, z: 97, yaw: Math.PI };
export const POND = { x: -33, z: 52, r: 8.5 };
export const FOUNTAIN = { x: 0, z: 84, r: 3.8 };
export const SQUARE = { x: 0, z: 84, r: 17 };

const disc = (x, z, r) => ({ x, z, r });
/** w along local X, d along local Z, turned by ry around Y. */
const block = (x, z, w, d, ry = 0) => ({ x, z, w, d, ry, cos: Math.cos(ry), sin: Math.sin(ry) });

/** Everything a hero cannot walk through: discs { x, z, r } and blocks { x, z, w, d, ry }. */
export const TOWN_SOLIDS = [
  // The Tower, its buttresses beside the stair, and the two stone kings.
  disc(0, 0, 24.6),
  ...[-1, 1].flatMap((s) => [disc(s * 10, 24, 2.7), disc(s * 24, 10, 2.7), block(s * 9.4, 28.6, 5.4, 5.4)]),
  // The square and the park.
  disc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r),
  disc(POND.x, POND.z, POND.r),
  // The buildings you can use. Their doors are in PLACES.
  block(-27.5, 84, 11, 12),
  block(27.5, 84, 11, 13),
  block(-22.6, 112.6, 13, 10, -Math.PI / 4),
  block(22.6, 112.6, 13, 10, Math.PI / 4),
  block(29, 57, 11, 10),
  ...TOWNSFOLK.map((n) => disc(n.x, n.z, 0.5)),
];

/** Height of the ground: flat, except for the stair to the gate. */
export function townHeight(x, z) {
  if (Math.abs(x) > 6.6 || z > 31.9) return 0;
  return Math.min(1.6, ((31.9 - z) / 6.8) * 1.6);
}

const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));

/** Push a point out of one solid. Returns null when it is not touching it. */
function outOf(s, x, z, pad) {
  if (s.r !== undefined) {
    const dx = x - s.x;
    const dz = z - s.z;
    const d = Math.hypot(dx, dz);
    const room = s.r + pad;
    if (d >= room) return null;
    return d < 1e-6 ? [s.x, s.z + room] : [s.x + (dx / d) * room, s.z + (dz / d) * room];
  }
  const dx = x - s.x;
  const dz = z - s.z;
  const u = dx * s.cos - dz * s.sin;
  const v = dx * s.sin + dz * s.cos;
  const [hw, hd] = [s.w / 2, s.d / 2];
  const [cu, cv] = [clampTo(u, -hw, hw), clampTo(v, -hd, hd)];
  const [ou, ov] = [u - cu, v - cv];
  const d = Math.hypot(ou, ov);
  let nu;
  let nv;
  if (d > 0) {
    if (d >= pad) return null;
    [nu, nv] = [cu + (ou / d) * pad, cv + (ov / d) * pad];
  } else {
    // Inside: leave through the nearest side.
    const [px, pz] = [hw - Math.abs(u), hd - Math.abs(v)];
    [nu, nv] = px < pz ? [(u < 0 ? -1 : 1) * (hw + pad), v] : [u, (v < 0 ? -1 : 1) * (hd + pad)];
  }
  return [s.x + nu * s.cos + nv * s.sin, s.z - nu * s.sin + nv * s.cos];
}

/** Keep a point on the walkable ground. */
function inBounds(x, z, pad) {
  const b = TOWN_BOUNDS;
  let px = clampTo(x, b.x0 + pad, b.x1 - pad);
  let pz = clampTo(z, b.z0 + pad, b.z1 - pad);
  const cx = clampTo(px, b.x0 + b.corner, b.x1 - b.corner);
  const cz = clampTo(pz, b.z0 + b.corner, b.z1 - b.corner);
  const d = Math.hypot(px - cx, pz - cz);
  const room = b.corner - pad;
  if (px !== cx && pz !== cz && d > room) [px, pz] = [cx + ((px - cx) / d) * room, cz + ((pz - cz) / d) * room];
  return [px, pz];
}

/** The nearest free spot to a point, or the point itself when it is free. */
export function townPlace(x, z, pad = TOWN_BODY) {
  let [px, pz] = inBounds(x, z, pad);
  for (let i = 0; i < 6; i++) {
    let moved = false;
    for (const s of TOWN_SOLIDS) {
      const p = outOf(s, px, pz, pad);
      if (p) {
        [px, pz] = p;
        moved = true;
      }
    }
    [px, pz] = inBounds(px, pz, pad);
    if (!moved) break;
  }
  return [px, pz];
}

/** Can a hero stand here? `slack` forgives rounding and small disagreements. */
export function townFree(x, z, pad = TOWN_BODY, slack = 1e-3) {
  const [bx, bz] = inBounds(x, z, pad);
  if (Math.hypot(bx - x, bz - z) > slack) return false;
  return TOWN_SOLIDS.every((s) => {
    const p = outOf(s, x, z, pad);
    return !p || Math.hypot(p[0] - x, p[1] - z) <= slack;
  });
}

/** One step with walls to slide along. Long steps are cut up so that nothing is jumped over. */
export function townStep(x, z, dx, dz, pad = TOWN_BODY) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3));
  let [px, pz] = [x, z];
  for (let i = 0; i < n; i++) [px, pz] = townPlace(px + dx / n, pz + dz / n, pad);
  return [px, pz];
}

/** Is the straight way between two points open? */
export function townClear(ax, az, bx, bz, pad = TOWN_BODY) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.35));
  for (let i = 0; i <= n; i++) if (!townFree(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, pad, 0.02)) return false;
  return true;
}

// ---- finding a way, for a click or a tap on the ground

const CELL = 1;
const COLS = Math.floor((TOWN_BOUNDS.x1 - TOWN_BOUNDS.x0) / CELL) + 1;
const ROWS = Math.floor((TOWN_BOUNDS.z1 - TOWN_BOUNDS.z0) / CELL) + 1;
const xOf = (i) => TOWN_BOUNDS.x0 + (i % COLS) * CELL;
const zOf = (i) => TOWN_BOUNDS.z0 + Math.floor(i / COLS) * CELL;
let open = null;
/** One flag per grid point: free with a little room to spare. Made on first use. */
const grid = () => (open ??= Uint8Array.from({ length: COLS * ROWS }, (_, i) => (townFree(xOf(i), zOf(i), TOWN_BODY + 0.12) ? 1 : 0)));

/** The nearest open grid point that can be reached from (x, z) in a straight line, or the nearest open one at all. */
function nearestCell(x, z) {
  const g = grid();
  const c = Math.round((x - TOWN_BOUNDS.x0) / CELL);
  const r = Math.round((z - TOWN_BOUNDS.z0) / CELL);
  let best = -1;
  let least = Infinity;
  for (let ring = 0; ring <= 14 && (best < 0 || ring <= 2); ring++) {
    for (let dr = -ring; dr <= ring; dr++) {
      for (let dc = -ring; dc <= ring; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
        const [cc, rr] = [c + dc, r + dr];
        if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS || !g[rr * COLS + cc]) continue;
        const i = rr * COLS + cc;
        const d = Math.hypot(xOf(i) - x, zOf(i) - z) + (townClear(x, z, xOf(i), zOf(i)) ? 0 : 50);
        if (d < least) [best, least] = [i, d];
      }
    }
  }
  return best;
}

/**
 * Way from one point to another as a list of corners [[x, z], ...], the last being the goal (or the free spot nearest to it).
 * Empty when there is none.
 */
export function townPath(ax, az, bx, bz) {
  const goal = townPlace(bx, bz);
  if (townClear(ax, az, ...goal)) return [goal];
  const g = grid();
  const from = nearestCell(ax, az);
  const to = nearestCell(...goal);
  if (from < 0 || to < 0) return [];
  const cost = new Float64Array(COLS * ROWS).fill(Infinity);
  const came = new Int32Array(COLS * ROWS).fill(-1);
  const rest = (i) => Math.hypot(xOf(i) - xOf(to), zOf(i) - zOf(to));
  // Binary heap of [estimate, cell].
  const heap = [[rest(from), from]];
  const push = (e) => {
    let i = heap.push(e) - 1;
    while (i > 0 && heap[(i - 1) >> 1][0] > heap[i][0]) {
      const p = (i - 1) >> 1;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1;
        if (l >= heap.length) break;
        const m = l + 1 < heap.length && heap[l + 1][0] < heap[l][0] ? l + 1 : l;
        if (heap[i][0] <= heap[m][0]) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  cost[from] = 0;
  while (heap.length) {
    const [e, i] = pop();
    if (i === to) break;
    if (e > cost[i] + rest(i) + 1e-9) continue;
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const [cc, rr] = [c + dc, r + dr];
        if ((!dr && !dc) || cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) continue;
        const j = rr * COLS + cc;
        // No cutting across the corner of a wall.
        if (!g[j] || !g[r * COLS + cc] || !g[rr * COLS + c]) continue;
        const k = cost[i] + (dr && dc ? Math.SQRT2 : 1) * CELL;
        if (k < cost[j]) {
          cost[j] = k;
          came[j] = i;
          push([k + rest(j), j]);
        }
      }
    }
  }
  if (cost[to] === Infinity) return [];
  const way = [goal];
  for (let i = to; i >= 0; i = came[i]) way.push([xOf(i), zOf(i)]);
  way.reverse();
  // Pull the string tight: keep only the corners that are needed.
  const out = [];
  let at = [ax, az];
  for (let i = 0; i < way.length; ) {
    let far = i;
    for (let j = way.length - 1; j > i; j--) {
      if (townClear(...at, ...way[j])) {
        far = j;
        break;
      }
    }
    out.push(way[far]);
    at = way[far];
    i = far + 1;
  }
  return out;
}

/** The place a hero standing at (x, z) can use, or null. */
export function placeAt(x, z) {
  return PLACES.find((p) => Math.hypot(p.door[0] - x, p.door[1] - z) <= p.reach) ?? null;
}
