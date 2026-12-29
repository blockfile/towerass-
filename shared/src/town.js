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
  { id: 'market', name: 'The Market', does: 'Trade with other heroes', door: [20.5, 84], reach: 3, out: [18.5, 84], yaw: -Math.PI / 2 },
  { id: 'still', name: 'The Still', does: 'Buy draughts for a fight', door: [16.4, 94.5], reach: 2.6, out: [14.8, 93.6], yaw: -2.12 },
  { id: 'hall', name: 'Climbers’ Hall', does: 'Find a party', door: [-17, 107], reach: 3, out: [-15.4, 105], yaw: Math.PI * 0.75 },
  { id: 'vault', name: 'The Vault', does: 'Connect a wallet', door: [22, 57], reach: 3, out: [20, 58], yaw: -Math.PI / 2 },
  { id: 'inn', name: 'The Long Rest', does: 'See to your hero', door: [17, 107], reach: 3, out: [15.4, 105], yaw: -Math.PI * 0.75 },
  { id: 'arena', name: 'PvP Arena', does: 'Golem Guard and Free-for-all', door: [0, 122], reach: 3, out: [0, 117], yaw: Math.PI },
];
export const placeOf = (id) => PLACES.find((p) => p.id === id);

/** Townsfolk. They are part of the town, not players, and are always shown as such. */
export const TOWNSFOLK = [
  { id: 'warden', name: 'Warden Isolde', role: 'Keeps the gate', model: 'warrior', x: -7.4, z: 36, yaw: 0.5, lines: ['The gate is open. It has always been open. That is what worries me.', 'Red on the ground means move. Gold means you may parry. Wait for the flash either way.', 'Past the twentieth floor, bring company.'] },
  { id: 'smith', name: 'Brannoc', role: 'Smith', model: 'warrior', x: -19.4, z: 80.4, yaw: 1.2, lines: ['Bring me embers and I will bring you an edge.', 'Failed today? The next strike has better odds. It always does.', 'Sell what you do not wear, or melt it down.'] },
  { id: 'trader', name: 'Odile', role: 'Trader', model: 'mage', x: 19.2, z: 80.2, yaw: -1.2, lines: ['Nothing on these tables is mine. Other climbers carried it down.', 'Name your price. The house keeps one part in forty, and only when it sells.', 'What you list waits here for seven days. Then you get it back.'] },
  { id: 'brewer', name: 'Ysolt', role: 'Keeper of the Still', model: 'mage', x: 17.2, z: 91.2, yaw: -1.6, lines: ['Red closes wounds. Blue clears the head. Do not mix them.', 'Draughts first, pride later.', 'The higher you have climbed, the more I charge. You can afford it by then.'] },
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
/** Where each of the places stands. Their solids are in TOWN_SOLIDS, their doors in PLACES. */
export const TOWN_SITES = {
  forge: { at: [-27.5, 0, 84], ry: Math.PI / 2 },
  market: { at: [27.5, 0, 84], ry: -Math.PI / 2 },
  hall: { at: [-22.6, 0, 112.6], ry: Math.PI * 0.75 },
  inn: { at: [22.6, 0, 112.6], ry: -Math.PI * 0.75 },
  vault: { at: [29, 0, 57], ry: -Math.PI / 2 },
  still: { at: [19.2, 0, 96.2], ry: -2.12 },
};

export const FOUNTAIN = { x: 0, z: 84, r: 3.8 };
export const SQUARE = { x: 0, z: 84, r: 17 };

/** The brook that leaves the pond towards the town wall, and the bridge that carries the park path over it. */
export const BROOK = { w: 2.6, pts: [[-40.9, 48.7], [-44.4, 47.3], [-48.6, 46.6], [-56, 44.6]] };
export const BRIDGE = { x: -44.4, z: 47.3, ry: -0.38, w: 3.2, l: 5.2, h: 0.5 };

/** Street lamps: [x, z, ry]. */
export const LAMP_POSTS = [
  // The avenue to the gate, and the ring around the square.
  ...[-1, 1].flatMap((s) => [43, 51, 59, 67].map((z) => [s * 6.7, z, 0])),
  ...[0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5].map((k) => [Math.sin((k * Math.PI) / 4) * 15.4, 84 + Math.cos((k * Math.PI) / 4) * 15.4, (k * Math.PI) / 4]),
  // The Vault, the park, the garden of swords.
  [21.6, 50.8, Math.PI / 2], [21.6, 63.4, Math.PI / 2],
  [-21.4, 48.2, 1.2], [-25.4, 65.2, 0.6], [-46.4, 58.6, 1.9], [-38.2, 38, 0.3],
  [19, 34.6, 0.9], [39.6, 35, 2.2],
  // Side streets and the road south.
  ...[-1, 1].flatMap((s) => [[s * 37.4, 76, Math.PI / 2], [s * 37.4, 96, Math.PI / 2], [s * 36.4, 111, 0.8], [s * 5.4, 111, 0], [s * 5.4, 120.6, 0]]),
];

/** Pennants from lamp to lamp on the four diagonals of the square, so that no shop front hides behind them: [ax, az, bx, bz]. */
export const PENNANTS = [8, 10, 12, 14].map((i) => [...LAMP_POSTS[i].slice(0, 2), ...LAMP_POSTS[i + 1].slice(0, 2)]);

/** Trees: { kind, x, z, k: size, r: trunk }. */
const tree = (kind, x, z, k = 1) => ({ kind, x, z, k, r: kind === 'willow' ? 0.75 : 0.5 });
export const TREES = [
  tree('willow', -41.9, 53.4, 1.05), tree('willow', -24.9, 56, 1), tree('willow', -36.3, 43.6, 0.92),
  tree('blossom', -19.4, 44.6), tree('blossom', -29, 68.4, 0.95), tree('blossom', -49.6, 57.4, 0.9),
  tree('round', -16.4, 62.6), tree('round', -14.6, 38.4, 0.9), tree('round', -24.4, 36, 1.1), tree('round', -33, 34.4), tree('round', -43, 36.4, 1.15), tree('round', -50.4, 40.4),
  tree('round', -50, 65.4, 1.1), tree('round', -42, 69.4, 0.95), tree('round', -20.6, 69.6, 0.85),
  tree('cypress', 15.4, 32.4), tree('cypress', 22.6, 29.6, 1.1), tree('cypress', 32, 28.8, 1.2), tree('cypress', 41, 30.8, 1.1), tree('cypress', 46.6, 38), tree('cypress', 46.4, 45.6, 0.9),
  tree('round', 37.8, 66.4, 0.9), tree('round', -37.6, 82, 0.9), tree('round', 38.4, 105, 0.9), tree('round', -38.4, 103.6, 0.95),
];

/** Width along the front and depth of every kind of home. */
const HOME = { gable: [5.2, 6.6], cottage: [7.4, 5.6], tower: [6.4, 5.6], cross: [7.8, 7], loft: [6, 6.6], twin: [8.4, 5.8] };
const home = (kind, x, z, ry, row = false) => ({ kind, x, z, ry, w: HOME[kind][0], d: HOME[kind][1], row });
/** Homes wall to wall along the edge of town, from z0 southwards, their fronts at x. */
function terrace(kinds, x, z0, ry) {
  let z = z0;
  return kinds.map((kind) => {
    const [w, d] = HOME[kind];
    z += w + 0.2;
    return home(kind, x + Math.sign(x) * (d / 2), z - w / 2 - 0.1, ry, true);
  });
}
/** Homes that close the skyline: { kind, x, z, ry, w, d }, their front along ry. A `row` is one solid together. */
export const HOUSES = [
  ...terrace(['cross', 'gable', 'cottage', 'tower', 'loft', 'gable'], -46.9, 71.5, Math.PI / 2),
  ...terrace(['loft', 'cross', 'gable', 'twin', 'tower', 'cottage', 'gable', 'loft', 'cross'], 46.9, 48.5, -Math.PI / 2),
  home('tower', -44.6, 116.6, Math.PI - 0.8), home('cottage', 44.6, 116.6, Math.PI + 0.8),
  home('loft', -34.4, 122.4, Math.PI, true), home('gable', 34.4, 122.4, Math.PI, true),
  home('gable', -12.8, 122.6, Math.PI, true), home('tower', 12.8, 122.6, Math.PI, true),
  home('loft', -31, 97.6, Math.PI / 2), home('gable', 31, 97.6, -Math.PI / 2),
  home('cottage', 31.4, 69.8, -Math.PI / 2),
];

/** Everything else that stands about: { kind, x, z, ry, w, d } or { kind, x, z, ry, r }. */
export const FURNITURE = [
  { kind: 'climber', x: 29, z: 39, ry: -0.75, r: 1.8 },
  { kind: 'stall', sells: 'fruit', x: 17.4, z: 75, ry: -1.1, w: 3.4, d: 2.3 },
  { kind: 'stall', sells: 'bread', x: -17.4, z: 93, ry: 2.04, w: 3.4, d: 2.3 },
  { kind: 'noticeBoard', x: -10.4, z: 69.4, ry: 0.55, w: 2.8, d: 0.7 },
  { kind: 'signpost', x: 10, z: 69.6, ry: 0, r: 0.6 },
  { kind: 'well', x: -39.6, z: 90, ry: 0.4, r: 1.6 },
  { kind: 'cart', x: 39.6, z: 88, ry: 0.5, w: 3.6, d: 2.2 },
  { kind: 'crates', x: 35.4, z: 91.4, ry: 0.3, w: 2.4, d: 2 },
  { kind: 'barrels', x: -35.2, z: 78.4, ry: 1.2, w: 2.2, d: 2 },
  { kind: 'planter', x: -7, z: 101.6, ry: 0, r: 0.95 },
  { kind: 'planter', x: 7, z: 101.6, ry: 0.4, r: 0.95 },
  ...[-1, 1].flatMap((s) => [-1, 1].map((e) => ({ kind: 'bench', x: s * 9, z: 84 + e * 9, ry: Math.atan2(-s, -e), w: 2.3, d: 0.9 }))),
  ...[-1, 1].map((s) => ({ kind: 'chair', x: s * 6.7, z: 88.8, ry: Math.atan2(-s * 6.7, -4.8), w: 1, d: 0.9 })),
  // Hedges beside the avenue, and the posts of the park gate.
  { kind: 'hedge', x: -9.2, z: 43.9, ry: 0, w: 1.1, d: 9.2 }, { kind: 'hedge', x: -9.2, z: 60.1, ry: 0, w: 1.1, d: 11.4 },
  { kind: 'hedge', x: 9.2, z: 49.4, ry: 0, w: 1.1, d: 7 }, { kind: 'hedge', x: 9.2, z: 63.6, ry: 0, w: 1.1, d: 5.2 },
  { kind: 'gatepost', x: -9.2, z: 48.9, ry: Math.PI / 2, r: 0.5 }, { kind: 'gatepost', x: -9.2, z: 53.9, ry: Math.PI / 2, r: 0.5 },
  // In the park: two that look over the water at the Tower, and one on either side.
  { kind: 'bench', x: -39.5, z: 65.1, ry: 2.577, w: 2.3, d: 0.9 },
  { kind: 'bench', x: -42.2, z: 63.4, ry: 2.577, w: 2.3, d: 0.9 },
  { kind: 'bench', x: -18.2, z: 56, ry: -1.8, w: 2.3, d: 0.9 },
  { kind: 'bench', x: -29.4, z: 37.6, ry: -0.2, w: 2.3, d: 0.9 },
];

// The four carved posts interrupt the flat capstones.
export const FOUNTAIN_RIM = Array.from({ length: 16 }, (_, i) => ({ yaw: i * Math.PI / 8, post: i % 4 === 2 }));
export const PORCH_BENCHES = {
  hall: { at: [-5, 0, 4.2], k: 0.95 },
  inn: { at: [-3.1, 0.18, 4.15], k: 1 },
};

function furnitureSeats({ x, z, ry: yaw, kind }, base = 0, scale = 1) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  return (kind === 'chair' ? [0] : [-0.53, 0.53]).map((side) => ({
    kind, yaw, y: base + 0.555 * scale,
    x: x + (side * cos + 0.06 * sin) * scale,
    z: z + (0.06 * cos - side * sin) * scale,
  }));
}

// A seat is an offset from a legal walking position. Dismounting always returns
// to that position, so a jump cannot cut through a wall or cross the water.
export const TOWN_SEATS = [
  ...FOUNTAIN_RIM.filter((s) => !s.post).map(({ yaw }) => ({
    kind: 'fountain rim', yaw, y: 0.76,
    x: FOUNTAIN.x + Math.sin(yaw) * 3.48, z: FOUNTAIN.z + Math.cos(yaw) * 3.48,
  })),
  ...FURNITURE.filter((f) => f.kind === 'bench' || f.kind === 'chair').flatMap((f) => furnitureSeats(f)),
  ...Object.entries(PORCH_BENCHES).flatMap(([id, { at: [u, y, v], k }]) => {
    const { at: [x, , z], ry } = TOWN_SITES[id];
    return furnitureSeats({
      kind: 'bench', ry,
      x: x + u * Math.cos(ry) + v * Math.sin(ry),
      z: z + v * Math.cos(ry) - u * Math.sin(ry),
    }, y, k);
  }),
].map((spot, id) => ({ ...spot, id }));

export const SEAT_REACH = 1.7;
export function seatNear(x, z, occupied) {
  let best = null;
  let distance = SEAT_REACH ** 2;
  for (const spot of TOWN_SEATS) {
    const d = (x - spot.x) ** 2 + (z - spot.z) ** 2;
    if (d <= distance && !occupied?.(spot.id)) {
      best = spot;
      distance = d;
    }
  }
  return best;
}

/** Blades left for climbers who did not come back: [x, z, ry, height]. */
export const SWORDS = [
  ...[-2.35, -1.75, -1.15, -0.55, 0.55, 1.15, 1.75].map((a, i) => [29 + Math.sin(a) * 5.4, 39 + Math.cos(a) * 5.4, a, i % 2 ? 2.7 : 2.2]),
  ...[-2.6, -2.1, -1.6, 1.3, 1.75, 2.2].map((a, i) => [29 + Math.sin(a) * 8.4, 38.6 + Math.cos(a) * 7.4, a + 0.2, i % 2 ? 2 : 2.5]),
];

const disc = (x, z, r) => ({ x, z, r });
/** w along local X, d along local Z, turned by ry around Y. */
const block = (x, z, w, d, ry = 0) => ({ x, z, w, d, ry, cos: Math.cos(ry), sin: Math.sin(ry) });

/** Everything a hero cannot walk through: discs { x, z, r } and blocks { x, z, w, d, ry }. */
export const TOWN_SOLIDS = [
  // The Tower with the way in left open, the buttresses beside the stair, and the two stone kings.
  disc(0, 0, 21.8),
  ...[-1, 1].flatMap((s) => [block(s * 8.6, 22.9, 9.6, 3.6), disc(s * 10, 24, 2.7), disc(s * 24, 10, 2.7), block(s * 9.4, 28.4, 5.7, 7.6)]),
  // The square and the park.
  disc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r),
  disc(POND.x, POND.z, POND.r),
  // The buildings you can use. Their doors are in PLACES.
  block(0, 126.2, 16, 3.4),
  block(-27.5, 84, 11, 12),
  block(27.5, 84, 11, 13),
  block(-22.6, 112.6, 13, 10, -Math.PI / 4),
  block(22.6, 112.6, 13, 10, Math.PI / 4),
  block(29, 57, 11, 10),
  block(19.2, 96.2, 5, 4, -2.12),
  ...TOWNSFOLK.map((n) => disc(n.x, n.z, 0.5)),
  // The brook on both sides of the bridge, and the bridge's rails.
  disc(-42, 48.3, 1.1), disc(-42.3, 51, 1.7), disc(-47.4, 46.9, 1.4), disc(-49.4, 46.4, 1.4), disc(-51.4, 45.9, 1.4), disc(-53.4, 45.3, 1.4),
  ...[-1, 1].map((s) => block(BRIDGE.x + s * 1.65 * Math.cos(BRIDGE.ry), BRIDGE.z - s * 1.65 * Math.sin(BRIDGE.ry), 0.3, BRIDGE.l, BRIDGE.ry)),
  // Homes, trees and street furniture.
  ...HOUSES.filter((h) => !h.row).map((h) => block(h.x, h.z, h.w, h.d, h.ry)),
  // Rows are one solid each and reach past the edge of town, so that nothing ends up behind them.
  block(-54.9, 91, 16, 39), block(54.9, 79.3, 16, 62.4),
  ...[-1, 1].flatMap((s) => [block(s * 34.4, 127, 7, 15.8), block(s * 12.8, 127, 6.6, 15.4)]),
  ...TREES.map((t) => disc(t.x, t.z, t.r * t.k)),
  ...LAMP_POSTS.map(([x, z]) => disc(x, z, 0.4)),
  ...FURNITURE.map((f) => (f.r ? disc(f.x, f.z, f.r) : block(f.x, f.z, f.w, f.d, f.ry))),
  ...SWORDS.map(([x, z]) => disc(x, z, 0.35)),
];

/** Height of the ground: flat, except for the stair to the gate and the bridge in the park. */
export function townHeight(x, z) {
  const [bx, bz] = [x - BRIDGE.x, z - BRIDGE.z];
  const along = bx * Math.sin(BRIDGE.ry) + bz * Math.cos(BRIDGE.ry);
  const across = bx * Math.cos(BRIDGE.ry) - bz * Math.sin(BRIDGE.ry);
  if (Math.abs(across) < BRIDGE.w / 2 && Math.abs(along) < BRIDGE.l / 2) return BRIDGE.h * (1 - ((2 * along) / BRIDGE.l) ** 2);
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
  for (let i = 0; i < 12; i++) {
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

/** The solids that can touch a hero in one square of 8 metres. Finding a way asks about thousands of spots. */
const TILE = 8;
const tiles = new Map();
function solidsNear(x, z) {
  const [c, r] = [Math.floor(x / TILE), Math.floor(z / TILE)];
  const key = c * 1000 + r;
  let list = tiles.get(key);
  if (!list) {
    const reach = (s) => (s.r ?? Math.hypot(s.w, s.d) / 2) + 1 + TILE * Math.SQRT1_2;
    list = TOWN_SOLIDS.filter((s) => Math.hypot(s.x - (c + 0.5) * TILE, s.z - (r + 0.5) * TILE) < reach(s));
    tiles.set(key, list);
  }
  return list;
}

/** Can a hero stand here? `slack` forgives rounding and small disagreements. */
export function townFree(x, z, pad = TOWN_BODY, slack = 1e-3) {
  const [bx, bz] = inBounds(x, z, pad);
  if (Math.hypot(bx - x, bz - z) > slack) return false;
  return (pad > 1 ? TOWN_SOLIDS : solidsNear(x, z)).every((s) => {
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
  const way = [townFree(...goal) ? goal : [xOf(to), zOf(to)]];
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
