// Follow the lane under the hero. Use shared cell endpoints, never the
// visually adjacent road across a cliff. Insertion order favours the main
// path at a fork until the player turns towards a different exit.
function roads(cells) {
  const points = new Map(), lanes = [];
  function point(x, z) {
    const key = x + ',' + z;
    if (!points.has(key)) points.set(key, { x, z, exits: [], radius: 0 });
    return points.get(key);
  }
  function connect(a, b, r) {
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const edge = { a, b, r, len, x: (b.x - a.x) / len, z: (b.z - a.z) / len };
    lanes.push(edge);
    a.exits.push(edge);
  }
  for (const c of cells) {
    const a = point(c.ax, c.az), b = point(c.bx, c.bz);
    if (a === b) {
      a.radius = Math.max(a.radius, c.r);
      a.stair = c.k === 'stair';
    }
    else if (c.k === 'lane') {
      connect(a, b, c.r);
      connect(b, a, c.r);
    }
  }
  return { cells, lanes };
}

const projection = (e, p) => (p.x - e.a.x) * e.x + (p.z - e.a.z) * e.z;
const offset = (e, p, t) => Math.hypot(p.x - e.a.x - e.x * t, p.z - e.a.z - e.z * t);

function join(lanes, p, x, z) {
  let best, score = Infinity;
  for (const e of lanes) {
    const along = projection(e, p);
    const alignment = e.x * x + e.z * z;
    if (alignment < .51) continue;
    const d = offset(e, p, Math.max(0, Math.min(along, e.len)));
    // Recover from the outer wall of an elbow. Leave open combat chambers free.
    if (d > e.r && (d > 4 || d > (along < 0 ? e.a : e.b).radius || (along >= 0 && along <= e.len))) continue;
    const cost = d + 3 * (1 - alignment);
    if (cost < score) { score = cost; best = e; }
  }
  return best;
}

export function followBends(game, ix, iz, enabled, dt = 1 / 60) {
  const { me, path, view, ground } = game;
  const strength = Math.hypot(ix, iz);
  if (!enabled || !view.close || !path?.follow || path.auto != null || path.gate?.at ||
      strength < .15 || performance.now() < view.manualUntil) {
    view.releaseSteering();
    return [ix, iz];
  }
  view.bearing = null;
  const manual = view.heading.steer(ix, iz, view.yaw, dt);
  if (manual) {
    view.lane = null;
    return manual;
  }
  if (view.roads?.cells !== ground.cells) {
    view.roads = roads(ground.cells);
    view.lane = null;
  }
  let e = view.lane;
  if (!e || offset(e, me, Math.max(0, Math.min(projection(e, me), e.len))) > 4) {
    e = join(view.roads.lanes, me, ix / strength, iz / strength);
  }
  if (!e) { view.lane = null; return [ix, iz]; }

  // Start turning just inside the shared end cap, so a sprint can round
  // tight corners without cutting through an obstacle or adding speed.
  const distance = Math.hypot(me.x - e.b.x, me.z - e.b.z);
  const corner = Math.min(1.6, e.r - .6);
  if (distance < corner || projection(e, me) >= e.len) {
    const next = !e.b.stair && e.b.exits.find(n => n.b !== e.a);
    if (!next) { view.lane = null; return [ix, iz]; }
    e = next;
  }
  view.lane = e;
  const along = projection(e, me);
  const t = Math.max(0, Math.min(e.len, along + 3.3));
  const dx = e.a.x + t * e.x - me.x, dz = e.a.z + t * e.z - me.z;
  const length = Math.hypot(dx, dz);
  if (length < .001) return [ix, iz];
  view.bearing = Math.atan2(-e.x, -e.z);
  return [dx * strength / length, dz * strength / length];
}
