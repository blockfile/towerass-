// Maps are drawn south to north. Each path is a chain of indices into the same
// set of junctions. A shared endpoint is a real turn for the compass and AI.
const plans = [
  {
    id: 'viaduct', name: 'Twin viaducts',
    points: [[0,0], [-11,0], [11,0], [-11,19], [11,19], [0,19]],
    paths: [[0,1,3,5], [0,2,4,5], [0,5]], sites: [1,4], jar: [3,-1], end: 5,
  },
  {
    id: 'court', name: 'The sunken court',
    points: [[0,0], [0,12], [-13,12], [13,12], [0,24]],
    paths: [[0,1,4], [2,1,3]], sites: [2,3], jar: [3,1], end: 4, plaza: 1,
  },
  {
    id: 'delta', name: 'The delta',
    points: [[0,0], [-13,10], [11,10], [-13,21], [11,21], [0,21]],
    paths: [[0,1,3,5], [0,2,4,5], [1,2]], sites: [2,3], jar: [1,-1], end: 5,
  },
  {
    id: 'switchback', name: 'The switchback',
    points: [[0,0], [12,0], [12,11], [0,11], [-12,11], [-12,22], [0,22]],
    paths: [[0,1,2,3,4,5,6], [3,6]], sites: [1,5], jar: [4,-1], end: 6,
  },
  {
    id: 'cloister', name: 'The cloister',
    points: [[0,0], [-16,0], [16,0], [-16,11], [16,11], [-16,22], [16,22], [0,22], [0,11]],
    paths: [[0,1,3,5,7], [0,2,4,6,7], [3,8,4], [0,8]], sites: [3,4], jar: [6,1], end: 7, plaza: 8,
  },
  {
    id: 'causeway', name: 'Broken causeway',
    points: [[0,0], [-11,0], [-11,11], [0,11], [11,11], [11,22], [0,22], [-11,22]],
    paths: [[0,3,6], [0,1,2,3,4,5,6], [2,7]], sites: [7,5], jar: [4,1], end: 6,
  },
  {
    id: 'isles', name: 'Drifting isles',
    points: [[0,0], [-12,10], [0,20], [12,10], [-24,10], [24,10]],
    paths: [[0,1,2], [0,3,2], [1,4], [3,5]], sites: [4,5], jar: [1,-1], end: 2, north: true,
  },
  {
    id: 'locks', name: 'The locks',
    points: [[0,0], [-11,0], [11,0], [11,11], [-11,11], [0,11], [0,23], [-11,23]],
    paths: [[0,1,4,5,3], [0,2,3], [5,6], [4,7]], sites: [7,3], jar: [1,-1], end: 6,
  },
];

// Floor and region determine the architecture. The daily seed changes scale,
// orientation, secret passages and the order of the objectives.
export function crossingFor(floor) {
  return plans[(floor - 1 + Math.floor((floor - 1) / 10) * 3) % plans.length];
}

export function crossing(floor, rng, origin) {
  const plan = crossingFor(floor);
  const flip = rng.chance(.5) ? 1 : -1;
  const sx = rng.range(.94, 1.08) * flip, sy = rng.range(.93, 1.06);
  const points = plan.points.map(([x, y]) => [origin[0] + x * sx, origin[1] + y * sy]);
  const paths = plan.paths.map(path => path.map(i => points[i]));
  const at = points[plan.jar[0]];
  const jar = plan.north ? [at[0], at[1] + 12] : [at[0] + plan.jar[1] * flip * rng.range(11, 14), at[1]];
  const sites = plan.sites.map(i => points[i]);
  if (rng.chance(.5)) sites.reverse();
  return { paths, sites, jar, at, plaza: points[plan.plaza], end: points[plan.end] };
}
