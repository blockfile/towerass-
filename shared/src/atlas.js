import { ATLAS } from './atlasData.js';
import { WAY } from './labyrinth.js';
import { Rng } from './rng.js';

const PITCH = 20;
const LANE = 2.5;
const HALL = 3.8;
const FIELD = 10.5;
const MINI = 11.5;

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
  return { nodes, edges, paths, main, fields, mini };
}

function hazards({ nodes, edges, main }, floorId, day) {
  const rng = new Rng(Math.imul(day + 1, 0x9e3779b1) ^ Math.imul(floorId, 0x85ebca6b));
  const trail = [], other = [];
  for (const [trailIndex, [i, j]] of edges.entries()) {
    const a = nodes[i], b = nodes[j];
    const length = distance(a, b);
    const space = length - a.r - b.r - 6;
    if (space < 0 || i === main[0] || j === main.at(-1)) continue;
    const point = along(a, b, (a.r + 3 + rng.range(.2, .8) * space) / length);
    if (distance(point, nodes[main[0]]) < 16 || nodes.some(p => distance(point, p) < p.r + 3)) continue;
    const candidates = trailIndex < main.length - 1 ? trail : other;
    candidates.push({ ...point, yaw: Math.atan2(b.x - a.x, b.z - a.z) });
  }
  // Spread traps along the main road and place the last one off the trail.
  const n = Math.min(trail.length, floorId <= 5 ? 1 : floorId <= 30 ? 2 : 3);
  const traps = Array.from({ length: n }, (_, i) => trail[Math.floor((i + .5) * trail.length / n)]);
  const side = other.filter(p => traps.every(q => distance(p, q) >= 12));
  if (side.length) traps.push(rng.pick(side));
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
  for (const [a, b] of edges) {
    cells.push({ ax: nodes[a].x, az: nodes[a].z, bx: nodes[b].x, bz: nodes[b].z, r: LANE, k: 'lane' });
  }
  return { floorId, day, row: '', stops: [], need: 0, legs: [cells], jars: [], sites: [], marks: [], start, stair,
    pace: 1.1, atlas: { ...layout, traps, site, foe } };
}
