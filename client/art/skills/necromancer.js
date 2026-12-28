/** Pale carved bone and ghost fire for Revenants, violet brass bells and seals for Hexes. */
import { bone, box, cyl, glint, gold, group, ico, octa, part, put, slab, solid, steel, tube } from '../kit.js';
import { burst, halo, ring, slash } from '../light.js';

const mint = '#4affd3', iris = '#cc8cff', goldInk = '#ffc363', coal = '#180d39', ivory = '#efdfba', lime = '#c4ff5c';
const at = (obj, x, y, k = 1, a = 0, z = 0) => put(obj, { p: [x, y, z], r: [0, 0, a], s: k });
const slabOf = (points, tint, z = 0) => part(slab(points, .12, .032), tint, { p: [0, 0, z] });
const pair = [-1, 1];
function skull(color) {
  const head = solid([
    part(ico(.57, 1), ivory, { p: [0, .12, 0], s: [1, .98, .66], tip: '#fffbdc' }),
    part(box(.73, .32, .42), ivory, { p: [0, -.19, 0] }),
    ...[-2, -1, 0, 1, 2].map(i => part(box(.103, .24, .19), ivory, { p: [.126 * i, -.4 + .025 * Math.abs(i), .065] })),
    ...pair.map(side => part(ico(.205, 1), coal, { p: [side * .244, .02, .29], s: [1, .85, .5], r: [0, 0, side * .32] })),
    part(octa(.086), coal, { p: [0, -.154, .286], s: [.92, 1.42, .6] }),
  ], bone());
  return group(head, ...pair.flatMap(side => [at(halo(.3, { color }), .24 * side, .025, 1, 0, .41), at(glint(.082, .15, color), side * .24, .02, 1, -14, .44)]));
}
function seal(s, color, r = .8) {
  s.add(halo(.88, { color }), ring(r, .035, { color, gaps: 4, ticks: 12 }), burst({ n: 14, inner: .64, outer: 1.15, color }));
}
function flame(color, core = ivory) {
  return group(solid([slabOf([[-.48, .21], [-.2, .02], [-.12, .46], [.23, .96], [.21, .25], [.51, .47], [.46, -.27], [.08, -.69], [-.32, -.53], [-.53, -.28]], color),
    slabOf([[-.29, -.31], [-.09, -.21], [.08, .37], [.26, -.23], [.07, -.57]], core, .14)], steel()), at(halo(.6, { color }), 0, -.26, 1, 0, .16));
}
function bell(color) {
  return group(solid([part(cyl(.29, .52, .78, 10), '#ed933f', { tip: '#fff29f' }),
    part(cyl(.48, .65, .19, 10), '#ffd260', { p: [0, -.43, 0] }),
    part(ico(.25, 1), '#ce7131', { p: [0, .34, 0] }), part(ico(.17, 1), goldInk, { p: [0, -.58, 0] })], gold()),
    at(skull(color), 0, -.03, .52, 0, .41), at(glint(.12, .28), -.24, .29, 1, 0, .25));
}
function claw(color) {
  return group(solid(pair.flatMap(i => [
    part(tube([[i * .13, -.91, -.1], [i * .29, -.39, 0], [i * .58, -.16, 0], [i * .46, .41, 0], [i * .26, .58, 0]], .092), ivory),
    part(tube([[i * .24, -.71, 0], [i * .68, -.35, 0], [i * .8, .07, 0], [i * .73, .3, 0]], .065), ivory),
  ]), bone()), at(halo(.57, { color }), 0, .12), at(glint(.12, .43, color), 0, .17));
}
function spike(color) {
  return group(solid([part(cyl(.116, .046, 1.3, 7), ivory, { p: [0, -.27, 0] }),
    ...pair.map(i => slabOf([[0, .99], [i * .29, .1], [0, .34]], i > 0 ? color : ivory))], bone()),
    slash([[0, -1.4, -.1], [0, 0, -.1], [0, .86, -.1]], { color, wide: .27 }),
    at(glint(.10, .23, color), 0, .96, 1, 0, .15));
}
const trail = (color, i) => slash([[-1.3, -.98 + i, -.28], [-.4, -.45 + i, -.2], [.53, .47 + i, 0]], { color, wide: .27 });
export default {
  soulBolt(s) { s.add(trail(mint, .13), trail(mint, -.15), at(flame(mint), .14, .09, 1.02, 137), at(skull(mint), .23, .17, .71, -31, .24)); },
  raiseDead(s) { seal(s, mint); s.add(at(flame(mint), 0, .14, .98), at(skull(mint), 0, -.1, 1.04, 0, .19)); },
  boneLance(s) { s.add(trail(mint, .16), at(spike(mint), .04, 0, 1.01, -43), at(spike(iris), .21, -.34, .71, -43)); },
  soulKeeper(s) { s.add(claw(mint), at(flame(mint), 0, .21, .63, 0, .1)); },
  boneMantle(s) {
    seal(s, mint);
    s.add(solid(pair.flatMap(side => [0, 1, 2].map(i => part(tube([[side * .05, .32 - .28 * i, .13], [side * (.65 - .069 * i), .52 - .35 * i, 0], [side * (.48 - .05 * i), .12 - .32 * i, 0], [side * .09, -.13 - .25 * i, .13]], .085), ivory))), bone()), at(skull(mint), 0, .28, .63, 0, .29));
  },
  soulSiphon(s) { s.add(slash([[-.62, .51, 0], [-.3, -.99, 0], [.52, -.36, 0]], { color: mint, wide: .3 }), at(skull(iris), -.4, .34, .64, -28), at(flame(mint), .41, -.19, .78, -28)); },
  deadLetters(s) { s.add(at(solid(pair.map(i => slabOf([[0, .36], [i * .76, .55], [i * .76, -.48], [0, -.7]], ivory)), bone()), 0, -.01, 1, 9), at(skull(mint), 0, -.06, .75, 9, .2), at(glint(.12, .34, mint), .33, .57)); },
  phantomHost(s) { seal(s, mint); s.add(...pair.map(i => at(skull(iris), i * .58, .27, .71, i * -24)), at(skull(mint), 0, -.24, 1.04, 0, .42)); },
  evilEye(s) { seal(s, iris); s.add(solid([slabOf([[-.99, 0], [-.34, .42], [.29, .46], [.99, 0], [.3, -.42], [-.3, -.42]], ivory), part(ico(.42, 2), coal, { p: [0, 0, .08] })], bone()), at(ring(.264, .07, { color: iris }), 0, 0, 1, 0, .52), at(glint(.06, .41, mint), 0, 0, 1, -15, .55)); },
  graspingHands(s) { seal(s, iris); s.add(at(claw(iris), -.09, -.1, 1, -19)); },
  graveChill(s) { for (let i = 0; i < 6; i++) s.add(at(spike('#70ccff'), 0, 0, .87, 60 * i)); s.add(at(skull('#79deff'), 0, 0, .74, 0, .28)); },
  wakeBell(s) { seal(s, goldInk); s.add(at(bell(mint), 0, .09, 1.15, -16)); },
  graveMist(s) { s.add(at(flame(lime), 0, 0, 1.15), at(skull(lime), 0, -.11, .66, 0, .3)); for (let i = -1; i < 2; i++) s.add(slash([[-1, i * .15, .42], [-.2, -.5 + i * .18, .5], [1, -.18 + i * .33, .55]], { color: lime, wide: .11 })); },
  lastRites(s) { seal(s, iris); s.add(at(spike(goldInk), 0, 0, .82, -45), at(spike(mint), 0, 0, .82, 45), at(skull(iris), 0, 0, .7, 0, .3)); },
  deathKnell(s) { s.add(...pair.map(i => at(ring(.55, .06, { color: iris }), i * .5, -.11)), at(bell(iris), 0, .08, 1.3, 22, .16)); },
  soulPyre(s) { s.add(...pair.map(i => at(flame(goldInk), .53 * i, -.07, .72, i * -18)), at(flame('#ff5033'), 0, 0, 1, 0, .2), at(skull('#ff9033'), 0, -.29, .63, 0, .43)); },
  blackProcession(s) { seal(s, iris); for (let i = 0; i < 4; i++) s.add(at(skull(mint), -.62 + i * .316, .42 - .206 * i, .43 + i * .155, -13, i * .47)); },
  spiritWalk(s) { s.add(...pair.map(i => trail(iris, i * .23)), at(skull(mint), .21, .21, .88, -35, .14)); },
  deathless(s) { seal(s, goldInk); s.add(at(skull(mint), 0, -.12, .87), at(ring(.42, .061, { color: goldInk }), 0, .33)); },
  plagueBearer(s) { seal(s, lime); s.add(at(claw(lime), 0, 0, .97), at(skull(lime), 0, .33, .74, 0, .26)); },
  lastJudgment(s) { seal(s, goldInk); s.add(...pair.map(i => at(bell(iris), .38 * i, .02, .83, i * 21)), at(glint(.11, .66, mint), 0, .09, 1, 0, .81)); },
  nightTerrors(s) { s.add(at(flame(iris), 0, 0, 1.14), at(skull(iris), 0, .02, .94, 24, .26), at(claw(iris), 0, -.16, 1.1, 0, .66)); },
  undertaker(s) { s.add(at(spike(iris), 0, 0, 1.13, 43), at(skull(goldInk), -.29, .26, .78, 31, .21), trail(iris, -.1)); },
};
