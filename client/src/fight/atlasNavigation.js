import { compass, packRoute } from '@ascension/shared';

// Use the exact graph endpoints for travel. The network coordinates are
// rounded for display and may not coincide with the end of a corridor.
export function atlasNavigation(lab, cells) {
  const { nodes } = lab.atlas;
  const routes = new Map();
  const bounds = nodes.flatMap(n => [n.x - n.r, n.x + n.r]);
  const depths = nodes.flatMap(n => [n.z - n.r, n.z + n.r]);
  const x = Math.min(...bounds), z = Math.min(...depths);
  const width = Math.max(...bounds) - x, height = Math.max(...depths) - z;
  const span = Math.max(width, height) * 1.12;

  function route(marker) {
    if (marker.kind === 'atlasPack') {
      const site = lab.atlas.lanes[marker.lane];
      if (!site) return null;
      if (!routes.has(site)) routes.set(site, packRoute(lab.atlas, cells, marker.lane));
      return routes.get(site);
    }
    const point = marker.kind === 'atlasExit' ? lab.stair : nodes[marker.node];
    if (!point) return null;
    if (!routes.has(point)) {
      const end = point === lab.stair ? point : { ax: point.x, az: point.z };
      routes.set(point, compass(cells, [end]));
    }
    return routes.get(point);
  }

  // The minimap draws the same sequence of turns that the walker follows.
  function trail(marker, hero) {
    const to = route(marker);
    const points = [hero];
    while (to && points.length <= nodes.length) {
      const p = points.at(-1);
      const next = to(p.x, p.z);
      if (!next || (next.x === p.x && next.z === p.z)) break;
      points.push(next);
    }
    return points;
  }
  return { route, trail, span, viewBox: [x + (width - span) / 2, z + (height - span) / 2, span, span].join(' ') };
}

export function atlasDestination(m) {
  return !m.done && ['atlasPack', 'atlasCamp', 'atlasMini', 'atlasExit', 'atlasCache'].includes(m.kind);
}

export function followAtlas(game, marker) {
  const w = game.path;
  if (!w?.navigation || w.puzzle || w.gate?.at || game.me.down || !atlasDestination(marker)) return;
  game.input?.releaseMovement();
  w.auto = w.auto === marker.id ? null : marker.id;
}

export function atlasWalk(game, ix, iz) {
  const { me, path } = game;
  if (ix || iz || path.gate?.at || path.puzzle) path.auto = null;
  if (path.auto == null) return [ix, iz];
  const markers = game.encounters.find(e => e.atlas)?.markers ?? [];
  const marker = markers.find(m => m.id === path.auto);
  // Stop on contact. A pack on the far side of a gap can be close in a
  // straight line but still be a long walk from the player.
  if (markers.some(m => m.kind === 'atlasPack' && m.active &&
      Math.hypot(me.x - m.x, me.z - m.z) <= 12.1 && path.navigation.route(m)?.(me.x, me.z)?.left <= 13)) {
    path.auto = null;
    return [0, 0];
  }
  const next = marker && atlasDestination(marker) && path.navigation.route(marker)?.(me.x, me.z);
  // Hand back control at an active fight. Other players may still be
  // approaching that camp, so use local distance, not just the wave state.
  if (!next || next.left <= (marker.active ? 4 : .8)) {
    path.auto = null;
    return [0, 0];
  }
  const x = next.x - me.x, z = next.z - me.z;
  const d = Math.hypot(x, z) || 1;
  me.yaw = Math.atan2(x, z);
  return [x / d, z / d];
}
