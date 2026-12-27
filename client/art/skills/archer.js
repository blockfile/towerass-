/** Amber fletching for the marksman and jade thorns for the trapper. */
import { cyl, glint, gold, group, ico, part, put, slab, solid, steel, tube } from '../kit.js';
import { burst, halo, ring, slash } from '../light.js';

const amber = '#ffbe41', jade = '#39ffce', lime = '#bafa38', silver = '#d8edff';
function arrow(x, y, angle, size, color, z = 0) {
  const shaft = solid([
    part(cyl(.046, .038, 1.43, 8), '#bd6524', { p: [0, -.12, 0], tip: silver }),
    part(cyl(.082, .068, .14, 8), amber, { p: [0, .36, 0] }),
    ...[-1, 1].map(side => part(slab([[0, -.45], [.14 * side, -.61], [.17 * side, -.94], [0, -.76]]), color)),
  ], gold());
  const tip = solid([-1, 1].map(side => part(slab([[0, .99], [.26 * side, .31], [0, .48]], .15, .036),
    side < 0 ? silver : color, { r: [0, side * .32, 0], tip: '#ffffff' })), steel());
  return put(group(shaft, tip, put(glint(.36, .46), { p: [0, .94, .12] }),
    slash([[0, -1.6, -.1], [0, -.35, -.1], [0, .78, -.1]], { color, wide: .21 }),
    put(halo(.59, { color }), { p: [0, .53, -.2] })), { p: [x, y, z], r: [0, 0, angle], s: size });
}
function target(s, color, n = 2) {
  for (let i = 0; i < n; i++) s.add(ring(.73 - i * .21, .042, { ticks: 8, gaps: 4, color, power: 1.5 }));
  s.add(halo(.65, { color }), burst({ n: 16, inner: .6, outer: 1.07, color }));
}
function bow(s, color) {
  const points = [[-.72, .62, 0], [-.4, .66, 0], [.14, .5, 0], [.36, .36, 0], [.5, .14, 0], [.66, -.4, 0], [.62, -.72, 0]];
  s.add(solid(part(tube(points, .091), '#b47a28', { tip: '#fff599' }), gold()),
    slash([points[0], [-.59, -.59, 0], points.at(-1)], { wide: .037, color, tear: 0 }),
    arrow(.04, .04, -45, 1.03, color, .14));
}
function vine(s, color, angle, x, y, k = 1) {
  const body = [[-.78, -.43, 0], [-.41, -.32, 0], [.2, .28, 0], [.78, .44, 0]];
  const barbs = [-1, 1].flatMap(side => [-1, 0, 1].map(i => part(slab([[0, 0], [.22, .32], [.07, 0]], .075),
    '#348132', { p: [i * .45, i * .34, 0], r: [0, 0, side < 0 ? 3.14 : 0], tip: color })));
  s.add(put(group(solid([part(tube(body, .082), '#22886e', { tip: color }), ...barbs], steel()),
    slash(body, { color, wide: .073 })), { p: [x, y, .09], r: [0, 0, angle], s: k }));
}
function eye(s, color) {
  s.add(solid(part(slab([[-.93, .04], [-.37, .39], [0, .45], [.8, .11], [.92, .34], [.61, -.16], [0, -.41], [-.45, -.31]], .14, .06), '#e4c984', { tip: silver }), gold()),
    put(solid(part(ico(.36, 2), '#07163a'), steel()), { p: [0, 0, .13] }),
    put(ring(.226, .042, { color }), { p: [0, 0, .5] }), put(glint(.44, .72, color), { p: [0, 0, .55] }));
}

export default {
  quickArrow: s => bow(s, jade),
  twinShot: s => s.add(arrow(-.2, .2, -45, .93, amber), arrow(.2, -.2, -45, .93, silver, .13)),
  broadhead: s => s.add(burst({ color: '#ff3929' }), arrow(-.48, -.51, -43, 1.53, '#ff372a')),
  eagleEye: s => { target(s, amber); eye(s, amber); },
  splitVolley: s => { for (let i = -2; i <= 2; i++) s.add(arrow(i * .28, .05 - .06 * i * i, -24 * i, .57, i ? silver : amber, -.13 * Math.abs(i))); },
  longDraw: s => { s.add(ring(.63, .025, { color: amber, gaps: 4 }), arrow(-.04, .04, -67, .96, '#ff5d1a')); },
  steadyGrip: s => { target(s, amber, 3); s.add(arrow(0, -.07, 0, .88, amber, .15)); },
  skyfallVolley: s => { for (let i = -1; i <= 1; i++) s.add(arrow(i * .48, i ? .18 : -.24, 155, .54, amber)); },
  pinningShot: s => { target(s, jade); s.add(arrow(-.04, .17, -147, 1, jade, .25)); },
  thornSnare: s => { vine(s, lime, 0, 0, 0); vine(s, jade, 96, 0, 0); },
  woodcraft: s => { target(s, lime, 1); vine(s, lime, 30, -.17, 0); vine(s, jade, 145, .26, 0, .8); },
  windstep: s => { for (let i = -1; i <= 1; i++) s.add(slash([[-1.2, .35 * i - .1, 0], [-.24, .35 * i - .2, 0], [.4, .35 * i, 0], [.9, .35 * i + .42, 0]], { color: jade, wide: .19 })); },
  viperShot: s => { vine(s, lime, 45, 0, 0); s.add(arrow(-.13, -.08, -54, 1.15, lime, .2)); },
  trailSense: s => { eye(s, jade); vine(s, lime, -35, 0, -.58, .74); },
  briarMaze: s => { target(s, jade); for (let i = 0; i < 4; i++) vine(s, i % 2 ? jade : lime, 45 * i, 0, 0, 1.1); },
};
