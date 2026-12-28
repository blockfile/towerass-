/** What stands in the way of a look: for the camera, for name tags and for clicks. Uses the shared walls, given a height. */
import { FOUNTAIN, FURNITURE, LAMP_POSTS, PENNANTS, PLACES, POND, PORCH_BENCHES, TOWN_SITES, TOWN_SOLIDS } from '@ascension/shared';

const STANDS = FURNITURE.filter((f) => f.kind === 'stall' || f.kind === 'noticeBoard');

/** How high a wall is taken to be. Low or thin things never block a view. */
function heightOf(s) {
  if (STANDS.some((f) => f.x === s.x && f.z === s.z)) return 2.9;
  if (s.r !== undefined) {
    const water = (s.x === POND.x && s.z === POND.z) || (s.x === FOUNTAIN.x && s.z === FOUNTAIN.z);
    if (water || s.r < 2.5) return 0;
    return s.r > 20 ? 400 : 14;
  }
  return Math.min(s.w, s.d) < 3 ? 0 : 8;
}
const WALLS = TOWN_SOLIDS.map((s) => ({ s, top: heightOf(s), place: null })).filter((w) => w.top > 0);

// The building behind each door, so that a click on its wall means the door.
for (const p of PLACES) {
  const [x, z] = p.door;
  const houses = p.id === 'gate' ? WALLS.filter((w) => w.top === 400) : WALLS.filter((w) => w.s.r === undefined && w.top === 8);
  const near = houses.sort((a, b) => Math.hypot(a.s.x - x, a.s.z - z) - Math.hypot(b.s.x - x, b.s.z - z))[0];
  if (!near) continue;
  near.place = p.id;
  if (PORCH_BENCHES[p.id]) {
    // The collision block includes the porch. Stop the camera at the facade
    // behind its bench so the person sitting there stays outside the wall.
    const { ry } = TOWN_SITES[p.id];
    const { s } = near;
    const porch = 1.7;
    near.facade = { ...s, x: s.x - Math.sin(ry) * porch / 2, z: s.z - Math.cos(ry) * porch / 2, d: s.d - porch };
  }
}

/** The middle of the building behind a door, for the map. */
export const middleOf = (placeId) => WALLS.find((w) => w.place === placeId)?.s;

/** Where a level line from (ax, az) towards (dx, dz) enters one wall: 0..1 along it, or Infinity. */
function enter(s, ax, az, dx, dz, pad) {
  const px = ax - s.x;
  const pz = az - s.z;
  if (s.r !== undefined) {
    const r = s.r + pad;
    const a = dx * dx + dz * dz;
    const b = px * dx + pz * dz;
    const c = px * px + pz * pz - r * r;
    const d = b * b - a * c;
    if (d < 0 || a === 0) return Infinity;
    const t = (-b - Math.sqrt(d)) / a;
    return t >= 0 && t <= 1 ? t : Infinity;
  }
  const [u, v] = [px * s.cos - pz * s.sin, px * s.sin + pz * s.cos];
  const [du, dv] = [dx * s.cos - dz * s.sin, dx * s.sin + dz * s.cos];
  let near = 0;
  let far = 1;
  for (const [p, d, half] of [[u, du, s.w / 2 + pad], [v, dv, s.d / 2 + pad]]) {
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(p) > half) return Infinity;
      continue;
    }
    const [t0, t1] = d > 0 ? [(-half - p) / d, (half - p) / d] : [(half - p) / d, (-half - p) / d];
    near = Math.max(near, t0);
    far = Math.min(far, t1);
    if (near > far) return Infinity;
  }
  // A line that starts inside is not stopped by the wall it leaves.
  return near > 0 ? near : Infinity;
}

const NONE = { t: Infinity, place: null, y: 0 };
/** The first wall between a and b, as { t: 0..1 along the line, place, y }; t is Infinity when the view is clear. */
export function firstWall(a, b, pad = 0) {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  let best = NONE;
  for (const w of WALLS) {
    const t = enter(w.facade ?? w.s, a.x, a.z, dx, dz, pad);
    if (t >= best.t) continue;
    const y = a.y + dy * t;
    if (y > w.top + pad) continue;
    best = { t, place: w.place, y };
  }
  return best;
}

/** Does a street lamp stand right beside the line from a to b? It is no wall, but it would fill half the picture. */
export function besideLamp(a, b, room = 1.7) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const long = dx * dx + dz * dz || 1;
  return LAMP_POSTS.some(([x, z]) => {
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / long));
    return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < room;
  });
}

/** Where pennants hang across the line from a to b, 0..1 along it; Infinity when none do. Not a wall, but nobody wants to look through them. */
export function firstPennant(a, b) {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  let best = Infinity;
  for (const [ax, az, bx, bz] of PENNANTS) {
    const [ex, ez] = [bx - ax, bz - az];
    const across = dx * ez - dz * ex;
    if (Math.abs(across) < 1e-6) continue;
    const along = ((ax - a.x) * dz - (az - a.z) * dx) / across;
    const t = ((ax - a.x) * ez - (az - a.z) * ex) / across;
    const y = a.y + dy * t;
    if (along > 0 && along < 1 && t > 0 && t < Math.min(1, best) && y > 2.4 && y < 3.9) best = t;
  }
  return best;
}
