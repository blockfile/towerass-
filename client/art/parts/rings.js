/**
 * Bands and settings of rings, for pictures only. The band stands upright, its hole to the viewer, radius 0.6; the setting sits on top, about as wide as the hole.
 *
 *   ringOf({ band: BAND.twisted({ of: S.gold }), top: SETTING.claw({ gem: S.ruby }) })
 *   ringOf({ band: BAND.vine(), top: SETTING.bare(CHARM.mushroom(), 0.8) })
 */
import { at, bit, both, clock, flat, links, warp } from '../../src/three/forge/bits.js';
import { circle, cone, cyl, dodeca, gem, ico, lathe, octa, path, slab, taper, torusOf, tube, twice } from '../../src/three/forge/shapes.js';
import { S } from '../../src/three/forge/stuff.js';

export const R = 0.6;
/** A band along the finger: from angle to angle in turns, clockwise from the top; r: (t) => how far out, z: (t) => how far forward. */
export const hoop = (thick, of, { from = 0, to = 1, r = () => R, z = () => 0, sides = 8, squash = 1, steps = 64, closed = to - from === 1 } = {}) => bit(tube(path(closed ? 49 : 40, (t) => { const k = from + (to - from) * t; const a = k * Math.PI * 2; return [Math.sin(a) * r(k), Math.cos(a) * r(k), z(k)]; }).slice(0, closed ? -1 : undefined), thick, { sides, steps, squash, closed }), of, { ao: 0 });
const lying = (profile, n = 32) => lathe(profile, n).rotateX(Math.PI / 2);
const round = (n, make) => clock(n, (i) => at(make(i), { p: [0, R, 0] }));

export const BAND = {
  /** Thin below, thick at the top */
  round: ({ of = S.gold } = {}) => [hoop((t) => 0.095 + 0.055 * Math.cos(t * Math.PI * 2), of)],
  /** Broad and flat, with raised edges */
  flat: ({ of = S.steel, edge = of, wide = 0.2 } = {}) => [bit(lying([[0.54, -wide], [0.66, -wide], [0.67, 0], [0.66, wide], [0.54, wide], [0.54, -wide]]), of), ...[-1, 1].map((s) => bit(torusOf(0.63, 0.05, 32), edge, { p: [0, 0, s * wide] }))],
  /** Two wires wound round each other */
  twisted: ({ of = S.gold, second = of, turns = 9, strands = 2 } = {}) => Array.from({ length: strands }, (_, k) => hoop(0.075, k % 2 ? second : of, { r: (t) => R + 0.07 * Math.cos(t * turns * Math.PI * 2 + (k * Math.PI * 2) / strands), z: (t) => 0.07 * Math.sin(t * turns * Math.PI * 2 + (k * Math.PI * 2) / strands), steps: 110, sides: 6 })),
  chain: ({ of = S.silver } = {}) => [links(path(13, (t) => [Math.sin(t * Math.PI * 2) * R, Math.cos(t * Math.PI * 2) * R, 0]).slice(0, -1), of, { link: 0.2, thick: 0.05, closed: true })],
  /** Open, its ends lie past each other */
  split: ({ of = S.silver, tip = of } = {}) => [hoop((t) => 0.09 - 0.03 * Math.cos(t * 6.3), of, { from: -0.06, to: 1.06, r: (t) => R - 0.02 + t * 0.06, z: (t) => (t - 0.5) * 0.3, steps: 60 }), bit(ico(0.12, 1), tip, { p: [Math.sin(-0.38) * R, Math.cos(-0.38) * R, -0.17] }), bit(ico(0.12, 1), tip, { p: [Math.sin(0.38) * 0.64, Math.cos(0.38) * 0.64, 0.17] })],
  /** Two rings held together by bars */
  double: ({ of = S.gold, bars = of, n = 12 } = {}) => [...[-1, 1].map((s) => bit(torusOf(R, 0.065, 32), of, { p: [0, 0, s * 0.19] })), ...round(n, () => bit(cyl(0.035, 0.035, 0.38, 6).rotateX(Math.PI / 2), bars))],
  thorn: ({ of = S.dark, thorn = S.redwood, n = 9 } = {}) => [hoop((t) => 0.08 + 0.02 * Math.sin(t * 31), of, { r: (t) => R + 0.03 * Math.sin(t * 25), z: (t) => 0.05 * Math.sin(t * 19) }), ...round(n, (i) => bit(cone(0.055, 0.24, 5), thorn, { p: [0, 0.15, 0], r: [0, 0, i % 2 ? 28 : -28] }))],
  bone: ({ of = S.bone, n = 8, tie } = {}) => round(n, () => [bit(tube([[-0.22, -0.04, 0], [0, 0.02, 0], [0.22, -0.04, 0]], (t) => 0.075 + 0.055 * Math.abs(2 * t - 1) ** 2, { steps: 8, sides: 8 }), of), tie && bit(torusOf(0.09, 0.03, 9).rotateY(Math.PI / 2), tie)]),
  beads: ({ of = S.pearl, second = of, n = 13, r = 0.145 } = {}) => round(n, (i) => bit(ico(r, 1), i % 2 ? second : of)),
  /** A snake that bites its tail or lifts its head */
  snake: ({ of = S.verdigris, eyes = S.ruby } = {}) => [hoop((t) => 0.03 + 0.1 * (1 - t) ** 0.6, of, { from: 0.03, to: 1.03, closed: false, r: (t) => R + 0.025 * Math.sin(t * 38), z: (t) => 0.16 - 0.3 * t }), at([bit(slab(twice([[0, 0.26], [0.1, 0.22], [0.17, 0.02], [0.1, -0.16], [0, -0.2]]), 0.2, 0.07), of), ...both(() => bit(ico(0.05), eyes, { p: [0.08, 0.06, 0.1] })), bit(slab([[-0.02, 0], [0.02, 0], [0.08, 0.2], [0.015, 0.09], [-0.06, 0.2]], 0.03, 0.006), S.red, { p: [0, 0.24, 0] })], { p: [0.02, 0.66, 0.18], r: [0, 0, 74], s: 1.25 })],
  gear: ({ of = S.brass, n = 12 } = {}) => [bit(slab(circle(0.68, 30), 0.24, 0.03, [circle(0.5, 30).reverse()]), of), ...round(n, () => bit(taper(0.18, 0.1, 0.2, 0.22, 0.18), of, { p: [0, 0.13, 0] })), ...round(n, () => bit(cyl(0.035, 0.035, 0.05, 7).rotateX(Math.PI / 2), S.iron, { p: [0, -0.01, 0.13] }))],
  /** Wound three times round the finger */
  coil: ({ of = S.copper, turns = 3 } = {}) => [hoop((t) => 0.075 * Math.min(1, 0.35 + 4 * Math.min(t / turns, 1 - t / turns)), of, { to: turns, closed: false, z: (t) => (t / turns - 0.5) * 0.15 * turns, steps: 130, sides: 7 })],
  /** Cut from a plate: six or eight corners outside */
  cornered: ({ of = S.steel, n = 6, deep = 0.26 } = {}) => [bit(slab(circle(0.78, n).map(([x, y]) => [x * Math.cos(Math.PI / n) - y * Math.sin(Math.PI / n), x * Math.sin(Math.PI / n) + y * Math.cos(Math.PI / n)]), deep, 0.06, [circle(0.54, 26).reverse()]), of)],
  vine: ({ of = S.bark, leaf = S.leaf, n = 6 } = {}) => [hoop((t) => 0.075 + 0.02 * Math.sin(t * 40), of, { r: (t) => R + 0.04 * Math.sin(t * 19), z: (t) => 0.06 * Math.cos(t * 19) }), ...round(n, (i) => bit(slab([[0, 0], [0.09, 0.12], [0, 0.32], [-0.09, 0.12]], 0.05, 0.02), leaf, { p: [0, 0.05, 0.04], r: [18, 0, i % 2 ? 52 : -44] }))],
  /** Broken stones held by a wire */
  stones: ({ of = S.slate, wire = S.copper, n = 9 } = {}) => [...round(n, (i) => bit(dodeca(0.17), of, { r: [i * 40, i * 70, 0], s: [1.1, 0.85, 1.1], vary: 0.2 })), bit(torusOf(R + 0.1, 0.035, 32), wire), bit(torusOf(R - 0.1, 0.035, 32), wire)],
  /** Its sides rise to a peak */
  peaked: ({ of = S.silver, n = 1 } = {}) => [bit(lying([[0.54, -0.13], [0.64, -0.13], [0.67, 0], [0.64, 0.13], [0.54, 0.13], [0.54, -0.13]]), of)].flatMap((b) => warp(b, (v) => { const a = Math.atan2(v.x, v.y); const k = Math.max(0, Math.cos(a * n)) ** 9; const r = Math.hypot(v.x, v.y); if (r > 0.6) { v.x *= 1 + 0.32 * k; v.y *= 1 + 0.32 * k; } v.z *= 1 + 1.1 * k; }, { step: 0.06 })),
};

export const SETTING = {
  /** Four claws round a cut stone; `gem` may be tall or flat */
  claw: ({ of = S.gold, gem: jewel = S.ruby, n = 6, tall = 1, claws = 4 } = {}) => [bit(lathe([[0.08, -0.06], [0.2, 0.04], [0.27, 0.12]], 10), of), bit(gem(0.29, 0.44 * tall, n), jewel, { p: [0, 0.25 + 0.06 * tall, 0] }), ...Array.from({ length: claws }, (_, i) => at(bit(tube([[0.12, 0, 0], [0.32, 0.12, 0], [0.3, 0.34, 0], [0.22, 0.4, 0]], (t) => 0.05 - 0.02 * t, { steps: 8, sides: 5 }), of), { r: [0, 45 + (i * 360) / claws, 0] }))],
  /** A plate to seal letters with, facing you; put a CHARM on it */
  signet: ({ of = S.gold, face = S.ruby, mark = [], shape = circle(0.4, 18) } = {}) => at([bit(slab(shape, 0.22, 0.06), of), bit(slab(shape.map(([x, y]) => [x * 0.78, y * 0.78]), 0.1, 0.02), face, { p: [0, 0, 0.1] }), at(mark, { p: [0, 0, 0.17], s: [0.52, 0.52, 0.3] })], { p: [0, 0.12, 0.12], r: [-14, 0, 0] }),
  /** A cup that holds something round */
  cup: ({ of = S.silver, ball = S.pearl, r = 0.27 } = {}) => [bit(lathe([[0.08, -0.06], [0.14, 0.02], [r * 0.95, 0.16], [r * 1.05, 0.26], [r * 0.9, 0.26]], 10), of), bit(ico(r, 2), ball, { p: [0, 0.14 + r * 0.8, 0] })],
  /** One stone lying in a frame, across the finger */
  oval: ({ of = S.gold, gem: jewel = S.emerald, beads: pearls } = {}) => at([bit(slab(circle(0.36, 20).map(([x, y]) => [x * 1.3, y]), 0.16, 0.05), of), bit(ico(0.3, 2), jewel, { p: [0, 0, 0.08], s: [1.26, 0.94, 0.62] }), pearls && clock(14, (i) => bit(ico(0.05), pearls, { p: [0, 0.35, 0.09] }))], { p: [0, 0.16, 0.08], r: [-24, 0, 0] }),
  /** A little house of its own: square, stepped */
  stepped: ({ of = S.gold, gem: jewel = S.sapphire } = {}) => [bit(taper(0.34, 0.6, 0.12, 0.34, 0.5), of, { p: [0, 0.02, 0] }), bit(taper(0.52, 0.44, 0.12, 0.44, 0.38), of, { p: [0, 0.13, 0] }), bit(taper(0.42, 0.26, 0.22, 0.36, 0.2), jewel, { p: [0, 0.29, 0] })],
  /** Three in a row */
  three: ({ of = S.gold, gem: jewel = S.sapphire, side = S.diamond } = {}) => [[-0.34, 0.74, side, -30], [0, 1, jewel, 0], [0.34, 0.74, side, 30]].map(([x, k, stone, r]) => at([bit(lathe([[0.07, -0.05], [0.2, 0.09], [0.21, 0.14]], 8), of), bit(gem(0.22, 0.34, 8), stone, { p: [0, 0.2, 0] })], { p: [x, -Math.abs(x) * 0.28, 0], r: [0, 0, -r], s: k })),
  /** A crown carries the stone */
  crown: ({ of = S.gold, gem: jewel = S.ruby } = {}) => [bit(lathe([[0.1, -0.06], [0.24, 0], [0.27, 0.12]], 12), of), ...Array.from({ length: 6 }, (_, i) => at(bit(slab([[-0.11, -0.04], [0.11, -0.04], [0.05, 0.12], [0, 0.32], [-0.05, 0.12]], 0.05, 0.02), of), { p: [Math.sin((i * Math.PI) / 3) * 0.27, 0.1, Math.cos((i * Math.PI) / 3) * 0.27], r: [16 * Math.cos((i * Math.PI) / 3), i * 60, 0] })), bit(ico(0.2, 1), jewel, { p: [0, 0.22, 0] })],
  /** Petals open round it */
  bloom: ({ of = S.rose, gem: jewel = S.amber, n = 7 } = {}) => [...Array.from({ length: n }, (_, i) => at(bit(slab([[0, 0], [0.13, 0.16], [0.09, 0.34], [0, 0.42], [-0.09, 0.34], [-0.13, 0.16]], 0.05, 0.02), of), { r: [0, (i * 360) / n, 0] })).map((b, i) => { const a = (i * Math.PI * 2) / n; return warp(b, (v) => { const k = Math.max(0, v.y) ** 1.1 * 0.75; v.x += Math.sin(a) * k; v.z += Math.cos(a) * k; }, { step: 0.12 }); }), bit(ico(0.17, 1), jewel, { p: [0, 0.16, 0] })],
  /** Crystals that grew on it */
  grown: ({ of = S.ice } = {}) => [[0, 0.66, 0], [-0.13, 0.48, -26], [0.13, 0.5, 24], [-0.22, 0.32, -52], [0.22, 0.34, 50]].map(([x, h, r], i) => bit(lathe([[0.05, 0], [0.11, h * 0.24], [0.09, h * 0.74], [0, h]], 6), of, { p: [x, -0.06 - Math.abs(x) * 0.2, (i % 2) * 0.1 - 0.02], r: [(i % 2) * 14, 0, -r], ao: 0, vary: 0.18 })),
  /** A lid that opens: a box for poison or a letter */
  box: ({ of = S.silver, inside = S.emerald, lid = 62 } = {}) => [bit(lathe([[0.1, -0.06], [0.28, 0.02], [0.3, 0.2], [0.25, 0.2], [0.24, 0.1], [0, 0.1]], 14), of), bit(cyl(0.24, 0.24, 0.06, 14), inside, { p: [0, 0.14, 0] }), at([bit(lathe([[0.3, 0], [0.3, 0.05], [0.2, 0.14], [0, 0.17]], 14), of, { p: [0, 0, 0.3] })], { p: [0, 0.21, -0.3], r: [-lid, 0, 0] })],
  /** Two hands, wings or leaves meet over the stone: give the half at the right */
  held: ({ of = S.gold, gem: jewel = S.ruby, half } = {}) => [...both(() => half ?? bit(tube([[0.36, -0.16, 0], [0.36, 0.06, 0], [0.26, 0.24, 0.05], [0.12, 0.26, 0.1]], (t) => 0.1 - 0.06 * t, { steps: 10, sides: 6 }), of)), bit(octa(0.24), jewel, { p: [0, 0.16, 0], s: [0.9, 1.1, 0.9] })],
  /** A globe on an axis */
  globe: ({ of = S.brass, ball = S.sapphire } = {}) => [bit(cyl(0.07, 0.12, 0.14, 8), of), bit(ico(0.24, 2), ball, { p: [0, 0.36, 0] }), bit(torusOf(0.31, 0.035, 22), of, { p: [0, 0.36, 0], r: [0, 26, 0] }), bit(torusOf(0.31, 0.03, 22), of, { p: [0, 0.36, 0], r: [72, 0, 20] })],
  /** Two stones side by side that do not look at each other */
  crossed: ({ of = S.gold, one = S.ruby, other = S.sapphire } = {}) => both(() => bit(tube([[-0.44, -0.18, -0.04], [-0.14, 0.02, 0.02], [0.14, 0.2, 0.04]], 0.075, { steps: 8 }), of)).concat([[-1, one], [1, other]].map(([s, g]) => at([bit(lathe([[0.08, -0.06], [0.17, 0.05], [0.19, 0.12]], 9), of), bit(gem(0.19, 0.32, 6), g, { p: [0, 0.18, 0] })], { p: [s * 0.17, 0.2, 0.05], r: [0, 0, -s * 34] }))),
  /** Any charm, standing on the band */
  bare: (charm, size = 0.7, { lift = 0, foot } = {}) => [foot && bit(lathe([[0.1, -0.07], [0.22, 0], [0.18, 0.08], [0, 0.1]], 10), foot), at(charm, { p: [0, size * 0.46 + lift, 0], s: size })],
};

export const ringOf = ({ band, top = [], size = 1.45, more = [] }) => flat([band, at(top, { p: [0, R + 0.09, 0], s: size }), more]);
/** Outlines for signets. */
export const PLATE = { round: circle(0.4, 18), shield: twice([[0, 0.38], [0.36, 0.4], [0.36, -0.04], [0, -0.46]]), square: [[-0.34, 0.34], [0.34, 0.34], [0.34, -0.34], [-0.34, -0.34]], lozenge: [[0, 0.52], [0.38, 0], [0, -0.52], [-0.38, 0]], hexagon: circle(0.42, 6) };
