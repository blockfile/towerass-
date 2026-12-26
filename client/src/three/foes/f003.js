import { crab, mimic } from '../monsters/cellar.js';
import { keep } from './keep.js';
import {
  FLAT, SIDES, TAU, above, arm, creature, cyl, dodeca, eyes, folds, glance, grade, hand, hull, ico, inStep, part, plate, pose, remains, rough, shade, slab, stretch, swing, taper, torus, trail, tube, turned, twoLegs,
} from './kit.js';

export const footlocker = keep(mimic, { size: 1.15 });
export const barracksCrab = keep(crab, { size: 1.15 });

const RED = '#c9342b';
const GOLD = '#f2bd4b';
const PAPER = '#f4e8cc';
const DROWNED = '#8fc4bd';
const IRON = '#8d95ad';

/** Lines of names on a sheet that hangs down from y = 0. */
const names = (long, z) => Array.from({ length: Math.floor(long / 0.13) }, (_, i) => part(taper(0.36 - (i % 3) * 0.06, 0.36 - (i % 3) * 0.06, 0.05, 0.02, 0.02), '#5a4a5c', { p: [-(i % 3) * 0.03, -0.09 - i * 0.13, z], ao: 0 }));

/**
 * All chest and moustache, like every sergeant, and drowned like all of his forty. The men called him Vane for the thing
 * on his helmet; it still swings round to whoever does not answer.
 */
export const sergeantVane = creature((rig) => {
  const body = rig.joint(null, 0, 1.0, 0);
  const chest = rig.joint(body, 0, 0.3, 0);
  const head = rig.joint(chest, 0, 1.02, 0.22);
  const coat = grade(shade(RED, 0.4), RED, -0.4, 0.5);

  rig.put(body, [
    part(turned([[-0.3, 0.36], [0.2, 0.52]], 9), '#e9dcc0', { s: [1, 1, 0.85] }),
  ]);
  const tails = rig.joint(body);
  rig.put(tails, [part(folds(7, [[0.3, 0.56], [0, 0.68], [-0.45, 0.86]], 0.1, 0.75, TAU - 0.75), coat, { ao: 0, s: [1, 1, 0.92] })]);
  // A barrel in a red coat.
  rig.put(chest, [
    part(turned([[-0.22, 0.5], [-0.05, 0.68], [0.3, 0.82], [0.62, 0.78], [0.86, 0.54], [1.0, 0.28]], 11), coat, { s: [1, 1, 0.86] }),
    part(torus(0.62, 0.085, 12), '#2f2233', { p: [0, -0.12, 0], r: FLAT, s: [1, 0.86, 1] }),
    part(taper(0.26, 0.26, 0.24, 0.08, 0.08), GOLD, { p: [0, -0.12, 0.56] }),
    // The facing, and what holds it together.
    part(plate([[-0.3, 0.86], [0.3, 0.86], [0.2, 0.05], [-0.2, 0.05]], 0.22), PAPER, { p: [0, 0, 0.63], r: [-0.02, 0, 0] }),
    ...[0.18, 0.42, 0.66].flatMap((y) => SIDES.map((s) => part(dodeca(0.075), GOLD, { p: [s * (0.11 + y * 0.12), y, 0.74] }))),
    // Epaulettes: the first thing one sees of him from above.
    ...SIDES.flatMap((s) => [
      part(turned([[-0.08, 0.36], [0.06, 0.34], [0.14, 0.2]], 9), GOLD, { p: [s * 0.74, 0.86, 0], r: [0, 0, -s * 0.28] }),
      ...Array.from({ length: 7 }, (_, i) => {
        const a = (i / 6 - 0.5) * 2.6 + s * (Math.PI / 2);
        return part(taper(0.13, 0.09, 0.2, 0.09, 0.06), shade(GOLD, i % 2 ? 0.72 : 0.9), { p: [s * 0.77 + Math.sin(a) * 0.31, 0.68, Math.cos(a) * 0.31], r: [0, a, 0] });
      }),
    ]),
    // The sea has moved in on his back.
    ...[[-0.18, 0.62, 0.17], [0.12, 0.44, 0.13], [-0.34, 0.36, 0.11], [0.02, 0.76, 0.1]].map(([x, y, r]) => part(turned([[0, r], [r * 0.8, r * 0.62], [r * 0.7, 0.03]], 6), '#d9dccb', { p: [x, y, -0.64], r: [-Math.PI / 2 + 0.25, 0, 0] })),
  ]);

  rig.put(head, [
    part(hull([[-0.3, 0.08, 0.3, 0.26], [0, 0.06, 0.38, 0.32], [0.24, 0.03, 0.33, 0.3], [0.36, 0.0, 0.2, 0.2]], 9), grade(shade(DROWNED, 0.6), DROWNED, -0.3, 0.3)),
    part(plate([[-0.13, 0.06], [0.13, 0.06], [0.1, -0.12], [-0.1, -0.12]], 0.06), '#241326', { p: [0, -0.17, 0.35], ao: 0 }),
    part(rough(ico(0.13, 0), 0.015, 2), '#d98d7c', { p: [0, 0.09, 0.4], s: [1.1, 1, 1] }),
    // The moustache, which has not been dry since, and what got caught in it.
    ...SIDES.flatMap((s) => [[0.13, 0.42, 0.62], [0.3, 0.62, 0.56], [0.46, 0.86, 0.46]].map(([x, long, z], i) => part(tube([[s * x * 0.35, -0.0, 0.46], [s * x * 0.85, -0.04, z + 0.02], [s * (x + 0.03), -long * 0.5, z + 0.03], [s * (x + 0.02), -long, z - 0.04]], (t) => (0.12 + i * 0.012) * (1 - t ** 3) + 0.02, { sides: 5, steps: 7 }), i === 1 ? '#e6dac4' : '#fff6e2'))),
    part(tube([[-0.16, 0.06, 0.62], [-0.36, -0.08, 0.7], [-0.4, -0.42, 0.68], [-0.56, -0.68, 0.6], [-0.48, -1.0, 0.56]], (t) => 0.06 * (1 - t * 0.5), { sides: 4, steps: 9, squash: 0.45 }), '#5f9a3c'),
    ...[[-0.44, -0.3, 0.7, 1.2], [-0.52, -0.6, 0.64, 0.6], [-0.4, -0.8, 0.6, -0.9]].map(([x, y, z, r]) => part(plate([[0, -0.05], [0.07, 0.06], [0, 0.2], [-0.07, 0.06]], 0.03), '#86bf4a', { p: [x, y, z], r: [-0.3, 0, r], ao: 0 })),
    // An iron hat, pushed back.
    part(turned([[0.18, 0.66], [0.24, 0.62], [0.3, 0.42], [0.5, 0.36], [0.64, 0.2], [0.68, 0.05]], 11), grade(shade(IRON, 0.6), shade(IRON, 1.12), 0.15, 0.65), { p: [0, 0, -0.1], r: [-0.18, 0, 0] }),
    part(torus(0.4, 0.05, 11), '#7a3a34', { p: [0, 0.32, -0.12], r: [Math.PI / 2 - 0.18, 0, 0] }),
  ]);
  const eye = eyes(rig, head, [0.17, 0.17, 0.34], { look: 'angry', r: 0.085, color: '#a9efff', socket: '#2b2440', turn: 0.3, tilt: -0.45 });

  // The vane.
  const post = rig.joint(head, 0, 0.66, -0.2);
  rig.put(post, [part(cyl(0.045, 0.06, 0.4, 6), shade(GOLD, 0.7), { p: [0, 0.14, 0] })]);
  const vane = rig.joint(post, 0, 0.36, 0);
  const arrow = [[-0.05, -0.62], [-0.05, 0.42], [-0.24, 0.42], [0, 0.86], [0.24, 0.42], [0.05, 0.42], [0.05, -0.62]];
  const feather = (s) => [[s * 0.04, -0.34], [s * 0.3, -0.62], [s * 0.3, -0.98], [s * 0.04, -0.7]];
  rig.put(vane, [
    part(slab(arrow, 0.09, 0.015), GOLD, { r: FLAT }),
    ...SIDES.map((s) => part(slab(s > 0 ? feather(1) : feather(-1).reverse(), 0.08, 0.015), shade(GOLD, 0.82), { r: FLAT })),
    part(dodeca(0.13), shade(GOLD, 1.12)),
  ]);

  const [left, right] = SIDES.map((s) => arm(rig, {
    s, from: chest, shoulder: [0.76, 0.66, 0.02], hand: s > 0 ? [1.06, 0.0, 0.42] : [0.86, 0.22, 0.72], r: [0.21, 0.2, 0.17], color: RED, sleeve: shade(RED, 0.8), bend: [0.2, -0.16, -0.12],
  }).hand);
  const cuff = () => part(turned([[-0.12, 0.22], [0.02, 0.24], [0.06, 0.16]], 8), PAPER, { p: [0, 0, -0.1], r: FLAT });
  rig.put(left, [...hand(-1, DROWNED, { r: 0.16, curl: 1 }), cuff()]);
  // A broad old sabre, flat side up.
  rig.put(right, [
    ...hand(1, DROWNED, { r: 0.17, long: 0.7, curl: -1 }), cuff(),
    part(slab([[-0.1, 0.16], [0.1, 0.16], [0.15, 0.8], [0.1, 1.4], [-0.12, 1.86], [-0.15, 1.3], [-0.09, 0.8]], 0.07, 0.02), grade('#8a93b0', '#f1f5fb', 0.2, 1.6), { p: [0, 0, 0.12], ao: 0 }),
    part(taper(0.44, 0.44, 0.09, 0.16, 0.16), GOLD, { p: [0, 0.14, 0.12] }),
    part(tube([[0.2, 0.14, 0.12], [0.3, -0.08, 0.14], [0.1, -0.24, 0.12]], 0.045, { sides: 5, steps: 5 }), GOLD),
  ]);
  // The roll, as far as he has got.
  rig.put(left, [part(cyl(0.12, 0.12, 0.62, 8), shade(PAPER, 0.86), { p: [0, 0.02, 0.16], r: [0, 0, Math.PI / 2] }), ...SIDES.map((s) => part(dodeca(0.11), GOLD, { p: [s * 0.36, 0.02, 0.16] }))]);
  const sheets = [0, 1, 2].reduce((list, i) => [...list, rig.joint(list[i - 1] ?? left, 0, i ? -0.4 : -0.02, i ? 0 : 0.27)], []);
  for (const j of sheets) rig.put(j, [part(taper(0.54, 0.54, 0.42, 0.035, 0.035), PAPER, { p: [0, -0.2, 0], ao: 0.05 }), ...names(0.42, 0.03)]);

  const boot = () => [
    part(hull([[-0.2, 0.14, 0.17, 0.15], [0.06, 0.14, 0.2, 0.15], [0.32, 0.1, 0.18, 0.1], [0.44, 0.08, 0.1, 0.07]], 7, 0.9), '#33263c'),
    part(turned([[0.1, 0.19], [0.44, 0.24], [0.5, 0.2]], 8), '#4a3654', { p: [0, 0, -0.03] }),
  ];
  const strip = (x, z, turn, long) => [
    part(taper(0.56, 0.56, long, 0.03, 0.03), PAPER, { p: [x, 0.03, z], r: [Math.PI / 2, 0, turn] }),
    ...Array.from({ length: Math.floor(long / 0.2) }, (_, i) => {
      const k = i * 0.2 - long / 2 + 0.12;
      return part(taper(0.36, 0.36, 0.06, 0.02, 0.02), '#5a4a5c', { p: [x - Math.sin(turn) * k, 0.055, z + Math.cos(turn) * k], r: [Math.PI / 2, 0, turn], ao: 0 });
    }),
  ];
  return [
    twoLegs(rig, { body, hip: [0.26, -0.12, 0], foot: [0.34, 0], shoe: boot, leg: [0.22, 0.19, 0.17], color: '#e9dcc0', step: 0.75, lift: 0.26, bend: [0.05, 0, 0.12], roll: 0.12, rear: 0.24, twist: 0.6, sink: 0.2, fall: 'back' }),
    pose(chest, { wind: [-0.2, 0.3], strike: [0.25, -0.5], rise: [-0.35], slam: [0.45], crouch: [0.2], fly: [0.3], hit: [-0.2] }), swing(chest, [0, 0, 0, 0, 0.02], 2), inStep(chest, [0, 0.12, 0]),
    pose(head, { rest: [-0.3], wind: [-0.1, -0.3], strike: [0.3, 0.4], rise: [-0.15], slam: [0.4], fly: [-0.2], hit: [-0.25], guard: [0.3], death: [0.1, 0.4] }), glance(head, { wide: 0.3, jerky: true, speed: 0.4 }), inStep(head, [0.05], { twice: true, lag: 1 }),
    pose(tails, { go: [0.08], burst: [0.12], death: [-0.35, 0, 0, 0, 0, 0.2] }), stretch(tails, { death: [-0.12, 0] }), inStep(tails, [0, 0, 0.08]),
    // It finds you.
    pose(vane, { wind: [0, -5], strike: [0, 1.2], rise: [0, -6.5], slam: [0, 0.8], crouch: [0, -4], fly: [0, 0, 0, 0, 0.05], hit: [0, 2.2], death: [0.3, 9, 0.35] }), swing(vane, [0, 0.45, 0], 1.1), inStep(vane, [0, 0.25, 0.05]),
    pose(right, { rest: [0.35, 0, -0.42], wind: [-1.05, 0, -0.45, 0.15, 0.95, -0.55], strike: [1.3, 0, 1.15, -0.85, 0.15, 0.5], rise: [-1.05, 0, 0.3, -0.35, 1.25, -0.35], slam: [1.35, 0, 0.35, -0.7, -0.05, 0.6], crouch: [0.7, 0, 0.42, -0.1, 0.25, -0.45], fly: [1.15, 0, 0.42, -0.35, 0.25, 0.5], guard: [-0.2, 0, 1.4, -0.5, 0.45, 0.3], death: [1.1, 0, -0.5, 0.3, -0.1, 0] }), swing(right, [0.03, 0, 0.03, 0, 0.02], 1.4), above(right, [0, 1.8, 0.12], 0.12),
    pose(left, { wind: [0, 0, 0, -0.1, 0.1, 0.1], strike: [0, 0, 0, -0.25, 0.35, -0.75], slam: [0, 0, 0, -0.3, 0.3, -0.6], fly: [0, 0, 0, -0.2, 0.4, -0.9], guard: [0, 0, 0, 0.3, 0.3], death: [0.4, 0, 0, -0.3, -0.1, -0.2] }), swing(left, [0.05, 0, 0, 0, 0.05], 1.6, 1),
    trail(sheets, { sway: [0.13, 0, 0.06], speed: 2.1, drag: 0.28, whip: [0.45, 0, 0] }),
    eye,
    remains(rig, [...strip(-0.5, 0.95, 0.5, 1.5), ...strip(0.55, 1.5, 1.9, 1.3)], { from: 0.15, till: 0.7 }),
  ];
}, { size: 1.02, light: 1.6, rough: 0.7 });
