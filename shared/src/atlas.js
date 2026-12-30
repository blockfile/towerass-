import { floorDesign } from './floorDesigns.js';
import { ATLAS } from './atlasData.js';
import { WAY, compass } from './labyrinth.js';
import { Rng } from './rng.js';

// Shared by the approach preview, the live actor and the combat hitbox.
export const MINIBOSS_SCALE = 1.45;
const PITCH = 20;
const LANE = 2.5;
const HALL = 3.8;
const FIELD = 10.5;
const MINI = 11.5;

// A single patrol wakes the entire party's wave. Only a hero inside an
// active chamber loses road movement. Use the map radius, not aggro range.
export function canTravel(stage, lab, hero, camps) {
  if (stage === 'way') return true;
  if (stage !== 'wave' || !lab?.atlas || !hero) return false;
  return !camps?.some(c => {
    if (!c.active || c.node == null) return false;
    const room = lab.atlas.nodes[c.node];
    return room && Math.hypot(hero.x - room.x, hero.z - room.z) <= room.r;
  });
}

// Add elbows where the sketch pinches down to a few steps. The stair always
// climbs north, even on maps which wind back toward their entrance.
const bends = {
  3: ['558663', '557663'],
  8: ['2364', '233464'],
  10: ['1474714143 6071', '1575723143 6072'],
  39: ['5685', '568685'],
  42: ['9284', '8284'],
  53: ['407181', '407081'],
  73: ['331161', '331061'],
  88: ['214466', '215366'],
};
const landings = { 2: [0, 1.7], 19: [0, 5.7], 28: [8, 1.5], 30: [3, -1.6], 86: [4, -.5] };

// Compare distances at fixed precision so a tiny difference in Math.hypot
// between server and browser cannot break a tie between two junctions.
const distance = (a, b) => Math.round(Math.hypot(b.x - a.x, b.z - a.z) * 1e6) / 1e6;
const along = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
function toLane(p, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz);
  return distance(p, along(a, b, Math.max(0, Math.min(1, t))));
}

function graph(floorId, roads) {
  const nodes = [];
  const ids = new Map();
  const node = ([u, v]) => {
    const key = u + ',' + v;
    if (!ids.has(key)) {
      ids.set(key, nodes.length);
      nodes.push({ x: (3 - v) * PITCH, z: WAY.z - 6 - u * PITCH, r: HALL });
    }
    return ids.get(key);
  };
  const plan = bends[floorId] ? roads.replaceAll(...bends[floorId]) : roads;
  const chains = plan.split(' ').map(path => path.match(/../g).map(node));
  if (landings[floorId]) chains[0].push(node(landings[floorId]));
  const edgesOf = path => path.slice(1).map((b, i) => [path[i], b]);
  const roadsides = chains.flatMap(edgesOf);
  // Subdivide long, open spans to give patrols a home and an escape route.
  // Never create a new junction within a neighboring road.
  const paths = chains.map(chain => {
    const path = [chain[0]];
    for (const [i, j] of edgesOf(chain)) {
      const pieces = Math.floor(distance(nodes[i], nodes[j]) / 22);
      for (let n = 1; n < pieces; n++) {
        const point = along(nodes[i], nodes[j], n / pieces);
        if (roadsides.some(([a, b]) => (i !== a || j !== b) && toLane(point, nodes[a], nodes[b]) < 10)) continue;
        if (nodes.some(p => distance(point, p) < 10)) continue;
        path.push(nodes.length);
        nodes.push({ ...point, r: HALL });
      }
      path.push(j);
    }
    return path;
  });
  const edges = paths.flatMap(edgesOf);
  const [main] = paths;
  nodes[main[0]].r = nodes[main.at(-1)].r = 6;
  const fits = (i, radius) => nodes.every((p, j) => i === j || distance(nodes[i], p) >= radius + p.r + 1.5)
    && edges.every(([a, b]) => i === a || i === b || toLane(nodes[i], nodes[a], nodes[b]) >= radius + LANE + 1.5);

  // The miniboss always has its own clearing, away from the through road.
  const detour = paths.slice(1).flat().filter(i => !main.includes(i) && fits(i, MINI));
  const trail = edgesOf(main);
  const separation = i => Math.min(...trail.map(([a, b]) => toLane(nodes[i], nodes[a], nodes[b])));
  const mini = detour.sort((i, j) => separation(j) - separation(i))[0];
  if (mini == null) throw new Error('No miniboss clearing on floor ' + floorId);
  nodes[mini].r = MINI;
  const count = floorId <= 5 ? 1 : floorId <= 30 ? 2 : floorId <= 75 ? 3 : 4;
  const fields = [];
  for (let k = 1; k <= count; k++) {
    // The Wick Thief's detour cuts the first switchback short. Put that camp
    // before the merge so auto-walk does not start an optional fight.
    const target = (floorId === 5 ? .25 : k / (count + 1)) * (main.length - 1);
    const eligible = main.slice(1, -1).filter(i => !fields.includes(i) && fits(i, FIELD));
    const closest = i => Math.abs(main.indexOf(i) - target);
    const i = eligible.sort((a, b) => closest(a) - closest(b))[0];
    if (i == null) throw new Error('No field ' + k + ' on floor ' + floorId);
    nodes[i].r = FIELD;
    fields.push(i);
  }
  fields.sort((a, b) => main.indexOf(a) - main.indexOf(b));
  // Keep each authored junction, branch and room. Stretch the open space
  // across deltas, along ravines or on both axes for islands. Expanding
  // about the spawn never shortens an existing gap or moves the entrance.
  const { landform, road } = floorDesign(floorId);
  const [sx,sz] = {
    delta:[1.12,1], flats:[1.10,1], ravine:[1,1.12], ridge:[1,1.08],
    caldera:[1.07,1.03], marsh:[1.06,1], terrace:[1.04,1.05],
    islands:[1.07,1.07], valley:[1.03,1.02],
  }[landform];
  const origin = nodes[main[0]];
  for (const p of nodes) {
    p.x = origin.x + (p.x-origin.x)*sx;
    p.z = origin.z + (p.z-origin.z)*sz;
  }
  const width = { avenue:3.22, flags:3, stone:2.87, steps:2.64, roots:2.68, trail:2.81, rails:2.73, bridge:LANE }[road];

  // One pack on every stretch of road, including short links between rooms.
  // Use the exposed length rather than the centres so nobody patrols inside a room.
  const lanes = edges.map(([i,j], index) => {
    const a = nodes[i], b = nodes[j], length = distance(a,b);
    const span = length - a.r - b.r;
    // Narrow side paths, and limit widening at switchbacks. Visual trails,
    // collision and the map all take their radius from the same cell.
    let r = index < main.length-1 ? width : LANE;
    for (let k=0; r>LANE && k<nodes.length; k++) {
      if (k!==i && k!==j) r = Math.max(LANE, Math.min(r, toLane(nodes[k],a,b)-nodes[k].r-1.05));
    }
    return { ...along(a, b, (a.r + span / 2) / length), span, r,
      dx:(b.x - a.x) / length, dz:(b.z - a.z) / length };
  });
  return { nodes, edges, paths, main, fields, mini, lanes };
}

export function patrolPoint(c, t, member = 0) {
  if (member) {
    const theta = member * 2.4 + c.yaw;
    return { x:c.x + Math.sin(theta) * 4, z:c.z + Math.cos(theta) * 4 };
  }
  const offset = Math.sin(t * .52 + c.index * 2) * 4.2;
  return { x: c.x + Math.sin(c.yaw) * offset, z: c.z + Math.cos(c.yaw) * offset };
}

// Both the client and the server follow the same patrol, right up to aggro.
export function packPoint(atlas, lane, member, now) {
  const { x, z, dx, dz, span } = atlas.lanes[lane];
  const travel = Math.min(6.5, span / 2 - .55);
  const stride = Math.sin(now * (.38 + lane % 3 * .06) + lane * 2.4);
  const step = travel * (.70 * stride + [0, -.30, .30, -.08, .08][member]);
  const side = [0, -.75, .75, 1.3, -1.3][member];
  return { x:x + dx * step + dz * side, z:z + dz * step - dx * side };
}

// Split only the destination lane for the compass. This keeps pathfinding
// exact from either direction without adding extra platforms to the scene.
export function packRoute(atlas, cells, lane) {
  const { x, z } = atlas.lanes[lane];
  const i = atlas.nodes.length + lane;
  const split = cells.slice();
  split[i] = { ...cells[i], bx:x, bz:z };
  split.push({ ...cells[i], ax:x, az:z });
  return compass(split, [{ ax:x, az:z }]);
}

function hazards({ lanes }, floorId, day) {
  const rng = new Rng(Math.imul(day + 1, 0x9e3779b1) ^ Math.imul(floorId, 0x85ebca6b));
  const traps = [];
  for (const { x, z, dx, dz, span } of lanes) {
    // Offset the plate towards either end. At acute forks try the opposite
    // end or a smaller plate so two plates never cover the same ground.
    const r = Math.min(2.65, span / 2 - .15);
    const offset = (span / 2 - r) * rng.range(.45, .92) * (rng.chance(.5) ? 1 : -1);
    const options = [offset, -offset, 0].map(t => {
      const p = { x:x + dx * t, z:z + dz * t };
      const space = Math.min(...traps.map(q => distance(p,q) - q.r - .3));
      return { ...p, r:Math.min(r, space), yaw:Math.atan2(dx,dz) };
    });
    traps.push(options.sort((a,b) => b.r - a.r)[0]);
  }
  return traps;
}

export function atlasLab(floorId, day = 0) {
  if (!Number.isInteger(floorId) || floorId < 1 || floorId > 99) throw new RangeError('Atlas routes cover floors 1 to 99');
  const { roads, site, foe } = ATLAS[floorId - 1];
  const layout = graph(floorId, roads);
  const { nodes, main, edges } = layout;
  const traps = hazards(layout, floorId, day);
  const cells = nodes.map(({ x, z, r }) => ({ ax: x, az: z, bx: x, bz: z, r, k: r >= FIELD ? 'room' : 'hall' }));
  const start = cells[main[0]], stair = cells[main.at(-1)];
  stair.k = 'stair';
  for (const [i, [a, b]] of edges.entries()) {
    cells.push({ ax: nodes[a].x, az: nodes[a].z, bx: nodes[b].x, bz: nodes[b].z, r: layout.lanes[i].r, k: 'lane' });
  }
  return { floorId, day, row: '', stops: [], need: 0, legs: [cells], jars: [], sites: [], marks: [], start, stair,
    pace: 1.1, atlas: { ...layout, traps, site, foe } };
}
