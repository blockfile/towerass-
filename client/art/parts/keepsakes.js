/**
 * The tiny objects telling the story of a floor. The same scale as a charm,
 * so that a ship can sit on a ring and a letter can hang from a necklace.
 */
import { at, bit, both, clock, lampAt } from '../../src/three/forge/bits.js';
import { box, circle, cyl, ico, lathe, slab, taper, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, glow } from '../../src/three/forge/stuff.js';
import { CHARM } from './charms.js';

const place = (bits, x, y, z, s = 1, turn = 0) => at(bits, { p: [x, y, z], s, r: [0, 0, turn] });
const cut = (of, outline, depth = 0.08, bevel = 0.018) => bit(slab(outline, depth, bevel), of);
const bar = (of, w, h, d, x, y, z, tilt = 0) => bit(box(w, h, d), of, { p: [x, y, z], r: [0, 0, tilt] });
const bead = (of, radius, p, s = 1) => bit(ico(radius, 2), of, { p, s });
const rim = (of, radius, width, z = 0) => bit(torusOf(radius, width, 36), of, { p: [0, 0, z] });
const disc = (of, radius, z = 0, depth = 0.07) => bit(cyl(radius, radius, depth, 36), of, { p: [0, 0, z], r: [90, 0, 0] });
const curl = (of, path, r) => bit(tube(path, r, { steps: 28, sides: 8 }), of);
const line = (of, a, b, r = 0.025) => bit(tube([a, b], r, { steps: 2, sides: 7 }), of);
const plate = (of, w, h, depth = 0.08) => cut(of, [[-w, h], [w, h], [w, -h], [-w, -h]], depth, 0.02);
const window = [[-0.42, -0.5], [0.42, -0.5], [0.42, 0.12], [0.31, 0.36], [0.14, 0.48], [-0.14, 0.48], [-0.31, 0.36], [-0.42, 0.12]];
const hole = (of) => [disc(of, 0.15), cut(of, [[-0.06, 0], [0.06, 0], [0.14, -0.33], [-0.14, -0.33]])];
const wax = (of, mark) => [disc(of, 0.2), rim(of, 0.19, 0.035, 0.04), place(mark, 0, 0, 0.06, 0.31)];
const envelope = (paper, seal, open = false) => [
  plate(paper, 0.5, 0.32),
  place(cut(paper, [[-0.49, 0], [0, open ? 0.36 : -0.38], [0.49, 0]], 0.04), 0, 0.315, open ? -0.02 : 0.06),
  both(() => line(S.honey, [0, -0.06, 0.092], [0.47, 0.29, 0.092], 0.016)),
  open && place(plate(S.paper, 0.4, 0.22, 0.03), 0, 0.28, 0, 1, 6),
  place(wax(seal, CHARM.star({ of: S.gold })), 0, -0.06, 0.12, 0.75),
];
const text = (ink, n) => Array.from({ length: n }, (_, i) => bar(ink, i === n - 1 ? 0.3 : 0.52, 0.03, 0.02, i === n - 1 ? -0.11 : 0, 0.27 - i * 0.095, 0.06));
const cogs = (of, hub, n) => [
  CHARM.wheel({ of, hub, n: 5 }),
  clock(n, () => bar(of, 0.12, 0.12, 0.12, 0, 0.51, 0)),
];
const note = (of, side = S.amber) => [
  bar(of, 0.09, 0.65, 0.1, -0.19, 0.02, 0), bar(of, 0.09, 0.65, 0.1, 0.38, 0.16, 0),
  bar(side, 0.66, 0.14, 0.13, 0.09, 0.35, 0, 14),
  bead(of, 0.17, [-0.32, -0.31, 0], [1.3, 0.95, 0.72]), bead(of, 0.17, [0.25, -0.16, 0], [1.3, 0.95, 0.72]),
];
const framed = (of, symbol) => [
  disc(S.blued, 0.43), rim(of, 0.44, 0.07, 0.03), place(symbol, 0, 0, 0.08, 0.76),
  clock(8, () => bead(S.ivory, 0.022, [0, 0.44, 0.1])),
];

export const KEEPSAKE = {
  flag: () => [
    bar(S.redwood, 0.065, 1.25, 0.07, -0.37, 0, 0),
    bead(S.gold, 0.08, [-0.37, 0.63, 0]),
    cut(S.red, [[-0.37, 0.54], [0.12, 0.49], [0.58, 0.56], [0.38, 0.23], [0.62, -0.05], [-0.37, -0.12]]),
    place(CHARM.sun({ of: S.gold, face: S.linen }), 0.01, 0.2, 0.06, 0.49),
    bar(S.gold, 0.06, 0.66, 0.08, -0.27, 0.21, 0.02),
  ],
  pinwheel: () => [
    clock(6, (i) => cut(i % 2 ? S.brass : S.redhide, [[0, 0], [-0.07, 0.24], [0.07, 0.57], [0.32, 0.4], [0.14, 0.29]])),
    rim(S.bronze, 0.33, 0.027, -0.04), place(CHARM.skull(), 0, 0, 0.09, 0.37),
  ],
  buoy: () => [
    rim(S.linen, 0.38, 0.12),
    clock(4, () => bit(torusOf(0.38, 0.13, 12, 0.74), S.red), 22),
    rim(S.tan, 0.53, 0.02), clock(4, () => bar(S.gold, 0.045, 0.12, 0.05, 0, 0.49, 0.06)),
  ],
  ship: () => [
    cut(S.redwood, [[-0.56, -0.07], [0.05, -0.14], [0.58, -0.06], [0.36, -0.4], [-0.29, -0.4]], 0.31),
    bar(S.gold, 0.06, 0.69, 0.06, 0, 0.17, 0), cut(S.ivory, [[0.04, 0.48], [0.47, -0.03], [0.04, -0.03]]),
    cut(S.red, [[-0.04, 0.38], [-0.43, -0.03], [-0.04, -0.03]]),
    [-0.21, 0, 0.21].map((x) => bead(S.gold, 0.045, [x, -0.24, 0.16])),
  ],
  seahorse: () => [
    curl(S.coral, [[0.12, -0.29, 0], [0.22, -0.36, 0], [0.07, -0.51, 0], [-0.15, -0.37, 0], [0.07, 0, 0], [0.1, 0.33, 0], [-0.12, 0.39, 0], [-0.33, 0.24, 0]], (t) => 0.04 + 0.12 * Math.sin(Math.PI * t)),
    place(CHARM.feather({ of: S.gold }), 0.23, 0.08, -0.06, 0.52, -42), bead(S.ink, 0.05, [-0.09, 0.41, 0.12]),
    place(envelope(S.linen, S.red), 0, 0, 0.16, 0.36, -12),
  ],
  lost: () => [
    CHARM.cage({ of: S.verdigris, inside: place(CHARM.heart({ of: S.ruby }), 0, 0, 0.03, 0.54) }),
    place(CHARM.key({ of: S.gold }), 0.22, -0.15, 0.4, 0.63, -42),
  ],
  pearlEye: () => [CHARM.shell({ of: S.rosy }), bead(S.pearl, 0.25, [0, -0.12, 0.2]), place(CHARM.eye({ iris: S.aqua }), 0, -0.12, 0.42, 0.51)],
  lung: () => [
    bar(S.ivory, 0.13, 0.46, 0.13, 0, 0.31, 0),
    both(() => [
      bead(S.coral, 0.29, [0.28, -0.08, 0], [0.88, 1.46, 0.66]),
      curl(S.ivory, [[0, 0.2, 0.06], [0.13, 0.1, 0.16], [0.3, -0.25, 0.17]], 0.037),
      place(CHARM.fish({ of: S.aqua }), 0.31, -0.09, 0.21, 0.31, 42),
    ]),
    place(CHARM.crown(), 0, 0.49, 0.07, 0.4),
  ],
  name: () => [
    plate(S.silver, 0.35, 0.48), place(plate(S.blued, 0.29, 0.41), 0, 0, 0.04),
    place(CHARM.heart({ of: glow('#ff7840') }), 0, -0.03, 0.09, 0.55),
    place(rim(S.silver, 0.12, 0.03), 0, 0.49, 0), lampAt([0.06, 0.1, 0.28], '#ff6d48', 0.7, 0.65),
  ],
  tally: () => [
    plate(S.honey, 0.47, 0.33, 0.18), [-3, -1, 1, 3].map((i) => bar(S.dark, 0.048, 0.49, 0.04, i * 0.089, 0, 0.09)),
    bar(S.redhide, 0.85, 0.065, 0.05, 0, 0, 0.11, 22),
  ],
  compass: () => [
    plate(S.redwood, 0.51, 0.51, 0.34), place(framed(S.brass, CHARM.star({ n: 8, inner: 0.13, of: S.silver })), 0, 0, 0.21),
    place(cut(S.red, [[0, 0.42], [0.09, 0], [0, -0.29], [-0.09, 0]]), 0, 0, 0.37, 1, -23), bead(S.gold, 0.066, [0, 0, 0.42]),
  ],
  herd: () => [
    bead(S.pelt, 0.35, [0, 0.05, 0], [1.25, 1, 0.82]), bead(S.pelt, 0.27, [-0.32, 0.1, 0.03]),
    both(() => bar(S.horn, 0.2, 0.43, 0.32, 0.26, -0.23, 0)),
    curl(S.pelt, [[-0.47, 0.03, 0], [-0.58, -0.27, 0], [-0.72, -0.36, 0], [-0.76, -0.24, 0]], (t) => 0.13 - 0.08 * t),
    bead(S.ink, 0.034, [-0.4, 0.11, 0.29]),
    curl(S.ivory, [[-0.36, -0.02, 0.22], [-0.6, -0.12, 0.27], [-0.77, 0.07, 0.28]], (t) => 0.09 - 0.08 * t),
  ],
  bells: () => [place(CHARM.bell({ of: S.bronze }), -0.19, -0.04, -0.16, 0.86, -20), place(CHARM.bell({ of: S.ice }), 0.22, 0.15, 0.16, 0.86, 24)],
  sled: () => [
    [-1, 1].map((z) => [
      curl(S.silver, [[-0.53, 0.24, z * 0.3], [-0.5, -0.2, z * 0.3], [0.58, -0.25, z * 0.3]], 0.042),
      both(() => bar(S.brass, 0.08, 0.31, 0.08, 0.32, -0.08, z * 0.3, 10)),
    ]),
    [-1, 0, 1].map((i) => bar(i ? S.red : S.honey, 1.02, 0.1, 0.21, 0.04, 0.08, i * 0.25)),
    curl(S.tan, [[-0.5, 0.24, -0.3], [-0.88, 0.42, 0], [-0.5, 0.24, 0.3]], 0.022),
  ],
  moonCrop: () => [
    bit(taper(0.3, 0.6, 0.4, 0.3, 0.6), S.clay, { p: [0, -0.28, 0] }),
    bit(cyl(0.35, 0.34, 0.08, 16), S.copper, { p: [0, -0.12, 0] }),
    bar(S.green, 0.064, 0.4, 0.065, 0, 0.04, 0), both(() => place(CHARM.leaf(), 0.17, 0.05, 0.01, 0.42, -63)),
    place(CHARM.moon({ of: S.pearl, star: S.gold }), 0, 0.44, 0, 0.64, -48),
  ],
  stars: () => [
    bar(S.blued, 1.26, 0.2, 0.11, 0, 0.02, 0),
    [-1, 0, 1].map((i) => place(CHARM.star({ of: i ? S.silver : S.gold }), i * 0.48, 0, 0.11, i ? 0.47 : 0.68)),
  ],
  starLid: () => [
    bit(lathe([[0, -0.21], [0.52, -0.21], [0.57, -0.16], [0.52, -0.11], [0.34, 0.07], [0, 0.16]], 20), S.gold),
    bit(cyl(0.56, 0.56, 0.04, 22), glow('#ff9530'), { p: [0, -0.23, 0] }),
    place(CHARM.star({ of: S.amber }), 0, 0.33, 0, 0.59), lampAt([0, -0.31, 0.43], '#ff7518', 0.7, 0.78),
  ],
  page: () => [plate(S.paper, 0.38, 0.49), text(S.honey, 3), place(CHARM.sun({ of: S.gold, face: S.amber }), 0, -0.18, 0.09, 0.54)],
  feathers: () => [-2, -1, 0, 1, 2].map((i) => place(CHARM.feather({ of: i % 2 ? S.gold : S.ivory }), i * 0.21, 0.08 - i * i * 0.04, -Math.abs(i) * 0.08, 0.92, -i * 26)),
  invitation: () => [plate(S.black, 0.56, 0.38), place(envelope(S.linen, S.red), 0, 0, 0.06)],
  permit: () => [plate(S.paper, 0.39, 0.5), text(S.ink, 4), place(wax(S.red, CHARM.crown()), 0.13, -0.24, 0.11)],
  bone: () => [
    bar(S.ivory, 0.9, 0.2, 0.17, 0, 0, 0), both(() => [-1, 1].map((y) => bead(S.ivory, 0.155, [0.42, y * 0.105, 0]))),
    place(CHARM.heart(), 0, 0, 0.08, 0.43),
  ],
  cup: ({ of = S.gold } = {}) => [
    bit(lathe([[0, -0.42], [0.28, -0.42], [0.26, -0.35], [0.08, -0.29], [0.08, -0.12], [0.32, 0.06], [0.38, 0.44], [0.32, 0.44], [0.24, 0.09], [0, 0]], 18), of),
    bit(torusOf(0.36, 0.04, 24), S.gold, { p: [0, 0.41, 0], r: [90, 0, 0] }),
    bit(cyl(0.3, 0.26, 0.05, 16), S.red, { p: [0, 0.32, 0] }),
    place(rim(of, 0.17, 0.04), 0.39, 0.21, 0), bead(S.ruby, 0.084, [0, 0.18, 0.34]),
  ],
  oath: () => [plate(S.paper, 0.35, 0.47), text(S.dark, 5), place(CHARM.feather({ of: S.blued }), 0.28, 0.02, 0.12, 1.15, -31)],
  seal: () => [wax(S.ruby, CHARM.crown()), clock(7, () => bead(S.gold, 0.074, [0, 0.3, 0])), rim(S.gold, 0.38, 0.05)],
  minutes: () => [CHARM.book({ of: S.purple }), place(CHARM.hourglass(), 0.09, 0.02, 0.24, 0.56)],
  ballot: () => [
    place(plate(S.paper, 0.29, 0.37), 0.04, 0.19, -0.01, 1, -14),
    bar(S.red, 0.13, 0.29, 0.05, -0.03, 0.27, 0.06, 35), bar(S.red, 0.13, 0.39, 0.05, 0.12, 0.32, 0.06, -45),
    place(plate(S.ebony, 0.48, 0.23, 0.46), 0, -0.25, 0), bar(S.gold, 1.02, 0.075, 0.54, 0, -0.07, 0),
    place(CHARM.lock(), 0, -0.26, 0.25, 0.36),
  ],
  chairLeg: () => [
    bit(lathe([[0, -0.6], [0.15, -0.57], [0.19, -0.46], [0.09, -0.34], [0.12, 0.1], [0.2, 0.23], [0.09, 0.4], [0.15, 0.54], [0, 0.56]], 12), S.redwood),
    [-0.32, 0.34].map((y) => bit(cyl(0.155, 0.155, 0.09, 12), S.gold, { p: [0, y, 0] })),
    place(CHARM.shards({ of: S.basalt }), 0, 0.54, 0, 0.49), bit(cyl(0.16, 0.16, 0.036, 12), glow('#ff632c'), { p: [0, 0.48, 0] }),
  ],
  ticket: () => [
    plate(S.paper, 0.56, 0.29), both(() => [-1, 0, 1].map((i) => bar(S.red, 0.05, 0.12, 0.02, 0.44, i * 0.195, 0.05))),
    place(CHARM.hand({ of: S.blued }), 0, 0, 0.11, 0.52, -78),
  ],
  musicBox: () => [
    place(plate(S.redwood, 0.48, 0.23, 0.58), 0, -0.24, 0),
    bar(S.brass, 1.08, 0.12, 0.68, 0, -0.03, 0), place(note(S.gold), 0, 0.31, 0, 0.76),
    place(cogs(S.gold, S.amber, 8), 0, -0.24, 0.32, 0.4),
    place(CHARM.key({ of: S.gold }), 0.6, -0.19, 0, 0.57, -90),
  ],
  letter: () => envelope(S.paper, S.blue),
  openLetter: () => [envelope(S.linen, S.red, true), place(CHARM.feather({ of: S.silver }), 0.31, 0.25, 0.09, 0.76, -30)],
  mirror: () => [
    bar(S.silver, 0.12, 0.61, 0.12, 0, -0.39, 0), place([disc(S.ice, 0.4), rim(S.gold, 0.42, 0.043)], 0, 0.22, 0),
    place(CHARM.mask({ of: S.pearl }), 0, 0.24, 0.06, 0.53),
    [-0.1, 0.12].map((x) => bar(S.blued, 0.03, 0.82, 0.04, x, 0.21, 0.23, 22)),
  ],
  fool: () => [
    CHARM.mask({ of: S.ivory }), both(() => [
      place(cut(S.red, [[0.01, 0], [0.1, 0.4], [0.48, 0.06], [0.28, 0.1], [0.27, -0.06]]), 0, 0.27, 0.09),
      bead(S.gold, 0.078, [0.5, 0.32, 0.09]),
    ]),
    place(CHARM.bell(), 0, -0.34, 0.19, 0.37),
  ],
  plaque: () => [
    cut(S.oak, [[-0.48, 0.45], [0.48, 0.45], [0.44, -0.21], [0, -0.52], [-0.44, -0.21]], 0.21),
    place(plate(S.brass, 0.33, 0.1), 0, -0.14, 0.14), both(() => bead(S.blackgold, 0.03, [0.27, -0.14, 0.2])),
    place(CHARM.crown(), 0, 0.19, 0.14, 0.5),
  ],
  crowns: () => [-1, 0, 1].map((i) => place(CHARM.crown({ of: i ? S.silver : S.gold }), i * 0.39, i ? 0.12 : -0.11, i ? -0.08 : 0.14, i ? 0.56 : 0.88, -i * 21)),
  coach: () => [
    bead(S.redhide, 0.45, [0, 0.05, 0], [1.12, 0.95, 0.7]), place(cut(S.bluehide, window), 0, 0.11, 0.31, 0.5),
    bar(S.gold, 1.3, 0.08, 0.47, 0, -0.25, 0), bar(S.gold, 0.07, 0.52, 0.06, 0, 0.05, 0.36),
    both(() => place(CHARM.wheel({ of: S.blackgold, hub: S.gold }), 0.38, -0.32, 0.32, 0.57)),
    place(CHARM.crown(), 0, 0.51, 0, 0.54),
  ],
  chainLink: () => [
    place(rim(S.silver, 0.27, 0.08), -0.19, 0.18, -0.06, [1, 1.36, 1], 36),
    place(rim(S.violet, 0.27, 0.08), 0.19, -0.18, 0.04, [1, 1.36, 1], 36),
  ],
  clock: () => [
    disc(S.ivory, 0.43), rim(S.gold, 0.47, 0.055), clock(12, () => bar(S.ebony, 0.04, 0.09, 0.03, 0, 0.36, 0.05)),
    line(S.blued, [0, 0, 0.09], [0.16, 0.28, 0.09]), line(S.redhide, [0, 0, 0.09], [-0.2, 0.12, 0.09], 0.04),
    bead(S.gold, 0.052, [0, 0, 0.12]), place(rim(S.gold, 0.105, 0.028), 0, 0.56, 0),
  ],
  music: () => note(S.ruby, S.blackgold),
  target: () => [
    disc(S.red, 0.5), rim(S.horn, 0.51, 0.049), rim(S.linen, 0.31, 0.08, 0.03), disc(S.ivory, 0.14, 0.04),
    line(S.bark, [0, 0, 0.06], [0.51, 0.58, 0.45], 0.039), place(CHARM.feather(), 0.48, 0.54, 0.45, 0.48, -42),
  ],
  howl: () => [
    CHARM.skull({ of: S.ivory }), clock(7, () => place(CHARM.tooth({ of: S.bone, cap: S.silver }), 0, 0.56, 0, 0.42, 180)),
    bead(S.rose, 0.09, [0, 0.3, 0.31]),
  ],
  triangle: () => [bit(slab(circle(0.62, 3), 0.15, 0.035, [circle(0.35, 3).reverse()]), S.gold), bead(S.sapphire, 0.13, [0, 0, 0])],
  cube: () => [
    bit(box(0.78, 0.78, 0.78), S.amethyst),
    [-1, 1].map((i) => [-1, 1].map((j) => [
      bar(S.silver, 0.86, 0.048, 0.048, 0, 0.39 * i, 0.39 * j),
      bar(S.silver, 0.048, 0.86, 0.048, 0.39 * i, 0, 0.39 * j),
      bar(S.silver, 0.048, 0.048, 0.86, 0.39 * i, 0.39 * j, 0),
    ])),
    place(CHARM.eye({ iris: S.sapphire }), 0, 0, 0.4, 0.68),
  ],
  engine: () => [
    place(cogs(S.copper, S.iron, 12), -0.17, -0.1, -0.06, 1.14),
    place(cogs(S.steel, S.brass, 9), 0.4, 0.21, 0.12, 0.73),
    place(CHARM.heart({ of: S.aqua }), -0.09, -0.09, 0.18, 0.62),
  ],
  machineTear: () => [cogs(S.iron, S.brass, 10), place(CHARM.drop({ of: S.aqua, cap: S.copper }), 0, 0, 0.12, 0.85)],
  moonEye: () => [
    bead(S.violet, 0.48, [0, 0, 0]), place(CHARM.eye({ iris: S.amethyst }), 0, 0, 0.42, 0.75),
    place(CHARM.moon({ of: S.pearl }), -0.02, 0, 0.29, 1.11),
  ],
  spark: () => [
    CHARM.cage({ of: S.iron, inside: place(CHARM.star({ of: glow('#ff8c16') }), 0, 0, 0, 0.58) }),
    lampAt([0, 0, 0.2], '#ff7228', 1.1, 0.76),
  ],
  heartburn: () => [
    CHARM.heart({ of: S.ruby }), place(CHARM.sun({ face: glow('#ff9930'), of: S.gold }), 0, -0.04, 0.19, 0.61),
    lampAt([0.04, 0.05, 0.37], '#ff9230', 0.68, 0.74),
  ],
  void: () => [
    bead(S.obsidian, 0.34, [0, 0, 0]), bit(torusOf(0.48, 0.05, 32), glow('#775eff'), { r: [58, -10, 20] }),
    bit(torusOf(0.54, 0.032, 32), S.bright, { r: [62, -12, 20] }),
  ],
  door: () => [
    cut(S.brass, window, 0.22), place(cut(S.oak, window, 0.14), 0, -0.04, 0.13, 0.86),
    [-0.21, 0.1].map((y) => bar(S.iron, 0.32, 0.065, 0.05, -0.25, y, 0.2)),
    bead(S.gold, 0.086, [0.18, -0.06, 0.24]),
  ],
  keyhole: () => [
    cut(S.gold, window, 0.15), place(cut(S.redwood, window), 0, 0, 0.09, 0.77), place(hole(glow('#ffc648')), 0, 0.09, 0.16),
    lampAt([0, 0, 0.25], '#ffb352', 0.65, 0.6),
  ],
  seed: () => [
    CHARM.acorn({ of: S.emerald }), both(() => place(CHARM.leaf({ of: S.leaf }), 0.17, 0.41, 0.02, 0.52, -45)),
    place(CHARM.eye({ iris: S.emerald }), 0, -0.06, 0.23, 0.46),
  ],
};
