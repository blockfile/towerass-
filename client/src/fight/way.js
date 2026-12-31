import { ARENA, atlasLab, compass, ground, labyrinth, openCells } from '@ascension/shared';
import { atlasNavigation, atlasWalk } from './atlasNavigation.js';
import { buildLab, LOOKS } from '../three/labyrinth.js';
import { finishClimb } from './climb.js';
import { currentGraphics } from '../lib/graphics.js';
import { frameRoom } from '../three/roomMask.js';

export function signText(id, share) {
  return {
    purse: '+' + 50 * share + '% gold · +' + 100 * share + '% embers',
    crown: 'Elite · +' + 40 * share + '% job EXP & extra drop chance',
    heart: '+' + 20 * share + '% health',
    sword: '+' + 12 * share + '% attack',
    jar: '+10% gold',
  }[id];
}

export function leaveWay(game, reveal = false) {
  if (game.path) {
    if (game.path.climb) finishClimb(game, reveal);
    game.root.remove(game.path.site.object);
    game.path.site.dispose();
    game.path = null;
    game.framed = false;
  }
  game.ground = ARENA;
  frameRoom();
}

export function loadWay(game, floor, view) {
  if (!view || !['intro', 'way', 'wave'].includes(game.stage)) return;
  const lab = view.atlas ? atlasLab(floor.id, view.day) : labyrinth(floor.id, view.day);
  const { signs = [], jars = [] } = view;
  const share = 1 / Math.max(1, signs.filter(Boolean).length);
  game.path = { picks: [], finds: [], ...view, signs, jars, share, lab, ...buildLab(lab, floor.id, LOOKS[floor.region], signs, jars, currentGraphics() === 'Saver') };
  game.root.add(game.path.site.object);
  game.framed = false;
  setRoute(game);
}

function setRoute(game) {
  const w = game.path;
  const { picks, lab, gates, room } = w;
  const i = picks.length;
  const cells = openCells(lab, picks);
  if (lab.atlas) {
    w.navigation = atlasNavigation(lab, cells);
    w.map = cells;
    w.auto = null;
    game.ground = ground(cells);
    frameRoom(game.ground);
    return;
  }
  w.goals = lab.stops[i]?.map((r) => r.cell) ?? [lab.stair];
  w.routes = w.goals.map((goal) => compass(cells, [goal]));
  // Keep exact graph coordinates. Network markers are rounded for drawing.
  w.detours = lab.sites.map(p => p.leg === i && room == null
    ? compass(cells, [{ ax: p.x, az: p.z }]) : null);
  w.map = cells;
  w.auto = null;
  game.ground = ground(room == null ? cells : [w.goals[room]]);
  frameRoom(game.ground);
  for (const g of gates) {
    g.shut = g.stop < i ? picks[g.stop] !== g.room : g.stop > i || !!g.end || room != null;
  }
}

export function wayEvent(game, e) {
  const w = game.path;
  if (!w) return;
  const m = game.me;
  if (w.lab.atlas && e.id === m.id && (e.k === 'down' || e.k === 'pull')) w.auto = null;
  if (e.k === 'stage') w.regroupAt = e.regroupAt;
  if (e.k === 'votes') w.votes = e.votes;
  if (e.k === 'puzzle') {
    if (e.puzzle && !w.puzzle) {
      game.shots.clear();
      m.dash = m.buffered = m.rollAt = null;
    }
    w.puzzle = e.puzzle;
    w.gate = w.auto = null;
  }
  if (e.k === 'gate') w.gate = e.room == null ? null : e;
  if (e.k === 'go' && !e.asura && w.gate) w.gate.list = e.list;
  // Atlas battles take place on the existing roads. Allies can stay apart.
  if (w.lab.atlas && e.k === 'stage' && e.stage === 'wave') return;
  if (e.k === 'stage' && (e.stage === 'wave' || e.stage === 'breath')) {
    const jump = w.gate?.list?.find(([id]) => m.id === id);
    if (jump) {
      Object.assign(m, { x: jump[1], z: jump[2], yaw: Math.PI, dash: null });
      game.framed = false;
    }
    w.room = w.gate?.room ?? 0;
    w.gate = null;
    if (e.stage === 'breath') return leaveWay(game, true);
    setRoute(game);
    [m.x, m.z] = game.ground.place(m.x, m.z);
  }
  if (e.k === 'open') {
    w.votes = null;
    w.picks = e.picks;
    w.room = null;
    for (const id of [...game.marks.keys()]) game.unwarn(id);
    game.shots.clear(!!w.lab.atlas);
    for (const r of game.rings.values()) game.dropRing(r);
    game.rings.clear();
    if (!w.lab.atlas) {
      m.dash = m.buffered = m.rollAt = null;
      setRoute(game);
    }
  }
  if (e.k === 'discovery') {
    w.finds.push(e.find);
    if (['beacons', 'vigil', 'salvage', 'resonance'].includes(e.find)) {
      game.puff(m.x, m.z, '#68ffdb', 20, .7);
    }
    game.float(m.u, e.message ?? e.find, 'note');
  }
  if (e.k === 'find') {
    w.jars.push(e.jar);
    w.finds.push('jar');
    const j = w.lab.jars[e.jar];
    game.puff(j.x, j.z, '#ffcf74', 20, 0.6);
    game.float(m.u, 'Jar · +10% gold on victory', 'note');
  }
  if (e.k === 'boon') {
    w.finds.push(e.sign);
    game.float(m.u, signText(e.sign, e.share), 'note');
  }
}

export function followLandmark(game, markers) {
  const w = game.path;
  if (!w || game.stage !== 'way' || w.gate?.at) return;
  const distance = m => w.detours[m.site]?.(game.me.x, game.me.z)?.left ?? Infinity;
  const near = markers.reduce((a, b) => distance(a) <= distance(b) ? a : b);
  if (!Number.isFinite(distance(near))) return;
  game.input?.releaseMovement();
  w.auto = 'site' + near.site;
}

export function walk(game, ix, iz) {
  const w = game.path;
  const m = game.me;
  if (w?.navigation && (game.stage === 'way' || game.stage === 'wave')) return atlasWalk(game, ix, iz);
  if (!w || game.stage !== 'way') return [ix, iz];
  if (ix || iz) w.auto = null;
  const site = typeof w.auto === 'string' && w.lab.sites[Number(w.auto.slice(4))];
  if (site && (Math.hypot(site.x - m.x, site.z - m.z) <= .85 ||
      !game.encounters.some(e => e.optional && e.markers.some(p => p.id === w.auto)))) w.auto = null;
  const next = site && w.auto ? w.detours[Number(w.auto.slice(4))]?.(m.x, m.z) : w.routes[w.auto]?.(m.x, m.z);
  if (next && !w.gate?.at) {
    const x = next.x - m.x, z = next.z - m.z;
    const d = Math.max(Math.hypot(x, z), 0.25);
    ix = x / d;
    iz = z / d;
  }
  if (ix || iz) m.yaw = Math.atan2(ix, iz);
  return [ix, iz];
}
