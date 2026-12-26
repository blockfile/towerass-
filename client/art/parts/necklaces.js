/**
 * Chains and hangers, for pictures only. The chain comes down to the origin; what hangs on it begins there and goes to about y = -1.
 *
 *   [CHAIN.links({ of: S.gold }), hang(CHARM.bell(), { of: S.gold })]
 *   [CHAIN.rope({ line: LINE.loop }), PENDANT.locket({ picture: CHARM.eye() })]
 */
import { at, beads, bit, both, links, rope } from '../../src/three/forge/bits.js';
import { circle, cone, cyl, dodeca, ico, lathe, path, seeded, slab, torusOf, tube, twice } from '../../src/three/forge/shapes.js';
import { S } from '../../src/three/forge/stuff.js';
import { sickle } from './charms.js';

/** The way a chain takes. The outline of a necklace is this and what hangs on it. */
export const LINE = {
  v: [[-0.62, 0.95, 0], [-0.34, 0.5, 0.02], [0, 0.04, 0.04], [0.34, 0.5, 0.02], [0.62, 0.95, 0]],
  loop: path(13, (t) => { const a = Math.PI + t * Math.PI * 2; return [Math.sin(a) * 0.5, 0.62 + Math.cos(a) * 0.6, 0.05]; }).slice(0, -1),
  swag: [[-0.85, 0.75, 0], [-0.72, 0.36, 0], [-0.4, 0.1, 0.03], [0, 0.02, 0.05], [0.4, 0.1, 0.03], [0.72, 0.36, 0], [0.85, 0.75, 0]],
  slung: [[-0.7, 0.9, 0], [-0.52, 0.46, 0], [0, 0.03, 0.04], [0.3, 0.42, 0.08], [0.1, 0.72, 0.1], [-0.2, 0.6, 0.08], [-0.02, 0.36, 0.02], [0.4, 0.56, -0.05], [0.74, 0.8, -0.05]],
  heart: [[0, 0.04, 0.05], [0.44, 0.44, 0.02], [0.58, 0.82, 0], [0.34, 1.02, 0], [0, 0.8, 0], [-0.34, 1.02, 0], [-0.58, 0.82, 0], [-0.44, 0.44, 0.02]],
  straight: [[0, 0.04, 0], [0.02, 0.4, 0], [-0.02, 0.8, 0], [0, 1.1, 0]],
  heap: [[-0.05, 0.05, 0.1], [-0.6, 0.14, 0], [-0.7, 0.34, -0.05], [-0.1, 0.42, 0], [0.55, 0.36, 0.05], [0.68, 0.16, 0.1], [0.2, 0.1, 0.14]],
};
const CLOSED = new Set([LINE.loop, LINE.heart]);

export const CHAIN = {
  links: ({ of = S.gold, line = LINE.v, link = 0.2, thick = 0.05 } = {}) => links(line, of, { link, thick, closed: CLOSED.has(line) }),
  cord: ({ of = S.leather, line = LINE.v, thick = 0.06, knot = of } = {}) => [bit(tube(line, thick, { steps: 50, sides: 6, closed: CLOSED.has(line) }), of), bit(ico(0.085, 1), knot, { p: [0, 0.09, 0.05] })],
  rope: ({ of = S.linen, line = LINE.v, r = 0.05 } = {}) => rope(CLOSED.has(line) ? [...line, line[0]] : line, r, of, { turns: 12, steps: 60 }),
  pearls: ({ of = S.pearl, second = of, line = LINE.v, n = 17, r = 0.085 } = {}) => beads(line, n, (i) => bit(ico(r, 1), i % 2 ? second : of), CLOSED.has(line)),
  /** Pearls that grow towards the middle */
  graded: ({ of = S.amber, second = of, line = LINE.swag, n = 13 } = {}) => beads(line, n, (i, t) => bit(ico(0.05 + 0.1 * Math.sin(Math.PI * t), 1), i % 2 ? second : of), CLOSED.has(line)),
  /** Plates on hinges */
  plates: ({ of = S.gold, gem, line = LINE.swag, n = 9 } = {}) => beads(line, n, (i) => [bit(slab([[-0.09, 0.1], [0.09, 0.1], [0.12, 0], [0.09, -0.1], [-0.09, -0.1], [-0.12, 0]], 0.07, 0.025), of), gem && bit(ico(0.05), gem, { p: [0, 0, 0.05] })], CLOSED.has(line)),
  teeth: ({ of = S.bone, cord = S.redhide, line = LINE.swag, n = 9 } = {}) => [bit(tube(line, 0.04, { steps: 40 }), cord), beads(line, n, (i, t) => at(bit(cone(0.08, 0.26 + 0.14 * Math.sin(Math.PI * t), 6), of), { p: [0.18, 0, 0.02], r: [0, 0, -90] }))],
  vine: ({ of = S.bark, leaf = S.leaf, line = LINE.v, n = 8, seed = 1 } = {}) => { const rand = seeded(seed); return [bit(tube(line, (t) => 0.045 + 0.014 * Math.sin(t * 40), { steps: 50, sides: 6, closed: CLOSED.has(line) }), of), beads(line, n, (i) => bit(slab([[0, 0], [0.08, 0.1], [0, 0.27], [-0.08, 0.1]], 0.035, 0.014), leaf, { p: [0, 0, 0.03], r: [16, 0, (i % 2 ? 1 : -1) * (48 + rand() * 30)] }), CLOSED.has(line))]; },
  ribbon: ({ of = S.red, line = LINE.v, wide = 0.1, bow = false } = {}) => [bit(tube(line, wide * 0.36, { steps: 44, sides: 6, squash: 3.4, closed: CLOSED.has(line) }), of), bow && both(() => [bit(tube([[0, 0.1, 0.08], [0.24, 0.26, 0.12], [0.34, 0.1, 0.12], [0.2, 0, 0.12], [0, 0.08, 0.1]], 0.07, { steps: 14, squash: 0.5 }), of), bit(slab([[0, 0], [0.1, -0.02], [0.2, -0.36], [0.12, -0.3], [0.05, -0.38]], 0.03, 0.01), of, { p: [0.02, 0.06, 0.1] })])],
  /** A stiff ring round the neck, open in front */
  torque: ({ of = S.gold, tip = of } = {}) => [bit(tube(path(16, (t) => { const a = 0.42 + t * (Math.PI * 2 - 0.84); return [-Math.sin(a) * 0.62, 0.56 - Math.cos(a) * 0.58, 0.02]; }), (t) => 0.06 + 0.05 * Math.abs(2 * t - 1) ** 2, { steps: 44, sides: 8 }), of), ...both(() => bit(ico(0.15, 1), tip, { p: [0.25, 0.04, 0.03] }))],
  /** A collar of stone, bones, boards: give your own bead */
  own: (make, { line = LINE.swag, n = 9, cord } = {}) => [cord && bit(tube(line, 0.035, { steps: 40, closed: CLOSED.has(line) }), cord), beads(line, n, make, CLOSED.has(line))],
};

/** An eye and a ring, then any charm under it. */
export const hang = (charm, { of = S.gold, size = 1, eye = true, r = [0, 0, 0] } = {}) => [eye && [bit(torusOf(0.1, 0.035, 12), of, { p: [0, -0.06, 0.05], r: [0, 60, 0] }), bit(torusOf(0.055, 0.03, 9), of, { p: [0, -0.17, 0.04] })], at(charm, { p: [0, -0.18 - 0.5 * size, 0.04], s: size, r })];

export const PENDANT = {
  /** Two halves on a hinge, open like a book; what is in them comes from you */
  locket: ({ of = S.gold, inside = S.ink, left = [], right = [], shape = circle(0.36, 18) } = {}) => [[-1, left], [1, right]].map(([s, picture]) => at([bit(slab(shape, 0.14, 0.05), of), bit(slab(shape.map(([x, y]) => [x * 0.8, y * 0.8]), 0.06, 0.01), inside, { p: [0, 0, 0.06] }), at(picture, { p: [0, 0, 0.12], s: [0.54, 0.54, 0.3] })], { p: [s * 0.37, -0.5, 0], r: [0, -s * 22, s * -6] })).concat(bit(cyl(0.05, 0.05, 0.3, 7), of, { p: [0, -0.46, 0.02] })),
  /** A round disc with a rim and a relief */
  medal: ({ of = S.gold, face = of, mark = [], ribbon } = {}) => [ribbon && bit(slab([[-0.24, 0.1], [0.24, 0.1], [0.2, -0.3], [-0.2, -0.3]], 0.05, 0.015), ribbon, { p: [0, -0.02, -0.02] }), at([bit(slab(circle(0.44, 24), 0.12, 0.04), face), bit(torusOf(0.42, 0.055, 26), of, { p: [0, 0, 0.03] }), at(mark, { p: [0, 0, 0.09], s: [0.58, 0.58, 0.4] })], { p: [0, -0.62, 0.02] })],
  /** A big stone in wire */
  wired: ({ of = S.copper, stone = S.aqua, seed = 3 } = {}) => { const rand = seeded(seed); return [bit(dodeca(0.36), stone, { p: [0, -0.55, 0], s: [0.86, 1.2, 0.8], r: [10, 24, 12] }), ...[0, 1, 2].map(() => bit(torusOf(0.36, 0.032, 22), of, { p: [0, -0.55, 0], r: [rand() * 90, rand() * 180, 0], s: [0.94, 1.1, 1] })), bit(torusOf(0.09, 0.035, 10), of, { p: [0, -0.08, 0.03] })]; },
  /** Three drops on a bar */
  fringe: ({ of = S.gold, drop = S.ruby, n = 5 } = {}) => [bit(slab(twice([[0, 0.02], [0.46, -0.06], [0.5, -0.16], [0, -0.24]]), 0.1, 0.03), of), ...Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * (0.84 / (n - 1)); const l = 0.42 - Math.abs(x) * 0.42; return [bit(cyl(0.018, 0.018, l, 5), of, { p: [x, -0.2 - l / 2, 0] }), bit(lathe([[0, -0.24], [0.09, -0.14], [0.08, -0.04], [0, 0.06]], 8), drop, { p: [x, -0.22 - l, 0] })]; })],
  /** A half moon of beaten metal over the whole breast */
  crescent: ({ of = S.silver, gem, mark = [] } = {}) => [bit(slab(sickle(0.17, 0.4).map(([x, y]) => [-y * 1.5, x * 1.35]), 0.11, 0.035), of, { p: [0, -0.02, 0] }), gem && [-0.9, -0.45, 0, 0.45, 0.9].map((a) => bit(ico(0.075), gem, { p: [Math.sin(a) * 0.6, -0.02 - Math.cos(a) * 0.52, 0.06] })), at(mark, { p: [0, -0.5, 0.1], s: 0.36 })],
  /** Tassel, bundle of threads */
  tassel: ({ of = S.red, cap = S.gold } = {}) => [bit(lathe([[0.12, -0.32], [0.15, -0.26], [0.1, -0.1], [0, -0.06]], 9), cap), ...Array.from({ length: 13 }, (_, i) => bit(tube([[Math.sin(i * 2.4) * 0.06, -0.28, Math.cos(i * 2.4) * 0.06], [Math.sin(i * 2.4) * 0.13, -0.6, Math.cos(i * 2.4) * 0.1], [Math.sin(i * 2.4) * 0.16, -1, Math.cos(i * 2.4) * 0.12]], 0.05, { steps: 5, sides: 5 }), of, { vary: 0.16 }))],
};
