import { CatmullRomCurve3, Vector3 } from 'three';
import {
  FLAT, SIDES, TAU, above, arm, cloth, creature, cyl, disc, eyes, glance, grade, hand, hull, inStep, lit, part, plate, pose, remains, rough, shade, slither, spray, stretch, swing, taper, torus, trail, tube, turned, twoLegs,
} from './kit.js';

const MUD = '#6e3a26';
const CRUST = '#efc98f';
const BRASS = '#e0a94a';
const BLUE = '#5b93bd';
const WATER = '#6fd8f5';

/** A plate of dried mud with `n` uneven corners. */
const flake = (n, r, seed) => plate(Array.from({ length: n }, (_, i) => {
  const k = r * (0.88 + ((i * 7 + seed * 3) % 3) * 0.1);
  return [Math.sin((i / n) * TAU + seed) * k, Math.cos((i / n) * TAU + seed) * k];
}), 0.09);

/**
 * First in line at the well, ever since there was water in it. Dried out like a river bed: the skin has come away in
 * plates, the mouth still hangs open to the sky, and the ladle is held out for the turn that never came.
 */
export const parchedOne = creature((rig) => {
  const body = rig.joint(null, 0, 1.3, 0);
  const chest = rig.joint(body, 0, 0.3, -0.02);
  const neck = rig.joint(chest, 0, 0.72, 0.1);
  const head = rig.joint(neck, 0, 0.3, 0.06);
  const mud = grade(shade(MUD, 0.7), MUD, -0.4, 0.5);

  // Hips, a waist that is hardly there, and a rag of what was once blue.
  rig.put(body, [
    part(turned([[-0.16, 0.12], [-0.02, 0.27], [0.1, 0.2], [0.34, 0.12]], 7), mud, { s: [1.1, 1, 0.8] }),
    part(torus(0.24, 0.06, 8), BLUE, { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0], s: [1.1, 0.85, 1] }),
  ]);
  const rags = [0, 1].map((i) => {
    const rag = rig.joint(body, 0, 0.02, i ? -0.2 : 0.2);
    const f = i ? -1 : 1;
    rig.put(rag, [part(cloth((u, v) => [(u - 0.5) * (0.42 - v * 0.08) * f, -v * (0.62 + (Math.round(u * 3) % 2) * 0.14), f * v * 0.1], 3, 3), grade('#3f627f', '#86b4d0', -0.7, 0))]);
    return rag;
  });
  // Ribs, and over them the plates.
  rig.put(chest, [
    part(hull([[-0.2, 0.3, 0.2, 0.26], [0, 0.34, 0.34, 0.4], [0.2, 0.32, 0.22, 0.3]], 8), mud),
    ...[0.12, 0.28, 0.44].map((y, i) => part(torus(0.3 - i * 0.01, 0.045, 9, Math.PI * 1.1), CRUST, { p: [0, y, 0.02], r: [Math.PI / 2 + 0.25, 0, -0.16], s: [1, 0.85, 1] })),
    part(plate(disc(0.13, 6), 0.05), BLUE, { p: [0, 0.36, 0.33], r: [-0.25, 0, 0] }),
    part(plate([[-0.025, -0.08], [0.025, -0.08], [0.025, 0.08], [-0.025, 0.08]], 0.05), '#fff3da', { p: [0, 0.36, 0.35], r: [-0.25, 0, 0] }),
  ]);
  const crust = [[-0.33, 0.66, 0.02, 0.27, 5, 0.25], [0.33, 0.66, 0.02, 0.27, 5, -0.25], [0, 0.6, -0.24, 0.27, 6, 0], [-0.2, 0.32, -0.3, 0.2, 5, 0.3], [0.22, 0.3, -0.29, 0.21, 6, -0.3]].map(([x, y, z, r, n, tilt], i) => {
    const bit = rig.joint(chest, x, y, z);
    rig.put(bit, [part(flake(n, r, i + 1), i % 2 ? CRUST : shade(CRUST, 0.9), { r: [i < 2 ? -1.35 : i === 2 ? -2.2 : -2.75, 0, tilt] })]);
    return pose(bit, { wind: [0, 0, 0, x * 0.2, 0.05, z * 0.2], death: [i, i * 2, 1, x * 2.2 + (i - 2) * 0.12, -y * 0.6, z * 2 - 0.2 + i * 0.16] });
  });
  rig.span(chest, [0, 0.62, 0.02], head, [0, 0, -0.08], 0.14, 0.1, MUD);

  // The face lies on its back, so to speak: a mouth, two small dry eyes over it, and nothing else.
  const skin = grade(shade(CRUST, 0.72), CRUST, -0.4, 0.4);
  rig.put(head, [
    part(rough(hull([[-0.4, 0.12, 0.2, 0.22], [-0.16, 0.06, 0.38, 0.48], [0.14, 0.02, 0.38, 0.56], [0.28, 0, 0.3, 0.48]], 9), 0.02, 4), skin),
    part(plate(disc(0.27, 9, 1.28), 0.06), '#2c0f12', { p: [0, -0.12, 0.29] }),
    part(torus(0.27, 0.06, 9), '#b2683f', { p: [0, -0.12, 0.3], s: [1, 1.28, 1] }),
    ...[-0.13, 0, 0.13].map((x) => part(taper(0.09, 0.05, 0.11, 0.06, 0.04), '#fff3da', { p: [x, 0.13, 0.34] })),
    ...[-0.1, 0.1].map((x) => part(taper(0.05, 0.09, 0.1, 0.04, 0.06), '#fff3da', { p: [x, -0.38, 0.34] })),
    // What is left of the hair.
    ...[-0.5, 0, 0.5].map((a, i) => part(tube([[a * 0.4, 0.5, 0], [a * 0.7, 0.72, -0.16], [a * 1.05, 0.7 - (i % 2) * 0.1, -0.42]], (t) => 0.05 * (1 - t * 0.8), { sides: 4, steps: 4 }), '#8a4a2c')),
  ]);
  const throat = rig.joint(head, 0, -0.1, 0.33);
  rig.shine(throat, [lit(plate(disc(0.13, 7, 1.3), 0.04), '#ff7a2e')]);
  const tongue = [0, 1, 2].reduce((list, i) => [...list, rig.joint(list[i - 1] ?? head, 0, i ? -0.16 : -0.3, i ? 0.05 : 0.36)], []);
  tongue.forEach((j, i) => rig.put(j, [part(taper(0.15 - i * 0.03, 0.18 - i * 0.03, 0.2, 0.05, 0.06), i === 2 ? '#c8606a' : '#d9777a', { p: [0, -0.08, 0.02], r: [-0.25, 0, 0] })]));

  // Right hand: the ladle. Left hand: a cup made of a palm.
  const [left, right] = SIDES.map((s) => arm(rig, {
    s, from: chest, shoulder: [0.36, 0.56, 0], hand: s > 0 ? [0.68, 0.12, 0.42] : [0.44, 0.02, 0.62], r: [0.11, 0.09, 0.07], color: CRUST, sleeve: MUD, bend: [0.24, -0.12, -0.12],
  }).hand);
  rig.put(left, hand(-1, CRUST, { long: 1.15, curl: 1 }));
  rig.put(right, [
    ...hand(1, CRUST, { long: 1.15, curl: 1 }),
    part(cyl(0.05, 0.06, 1.7, 6), '#a8623a', { p: [0, 0.5, 0.08] }),
    part(turned([[-0.16, 0.1], [-0.12, 0.26], [0.04, 0.36], [0.14, 0.37]], 9), BRASS, { p: [0, 1.4, 0.36], ao: 0.35 }),
    part(torus(0.36, 0.05, 10), shade(BRASS, 1.2), { p: [0, 1.53, 0.36], r: [Math.PI / 2, 0, 0] }),
    part(plate(disc(0.31, 9), 0.02), '#4a2a1c', { p: [0, 1.55, 0.36], r: [Math.PI / 2, 0, 0], ao: 0 }),
    part(taper(0.12, 0.12, 0.12, 0.2, 0.2), BRASS, { p: [0, 1.3, 0.1] }),
  ]);

  const foot = () => [-0.12, 0.02, 0.15].map((x) => part(taper(0.09, 0.14, 0.09, 0.3, 0.42), shade(CRUST, 0.85), { p: [x, 0.045, 0.12], r: [0, x * 2.4, 0] }));
  return [
    twoLegs(rig, { body, hip: [0.17, -0.06, 0], foot: [0.27, 0], shoe: foot, leg: [0.13, 0.1, 0.075], color: MUD, shin: CRUST, step: 0.75, lift: 0.2, bend: [0.1, 0.02, 0.16], rear: 0.22, twist: 0.5, fall: 'sink' }),
    pose(chest, { rest: [0.12], wind: [-0.25, 0.35], strike: [0.35, -0.45], hit: [-0.25], death: [0.5] }), swing(chest, [0.02], 2),
    pose(head, { rest: [-0.72], wind: [-0.1, -0.3], strike: [0.75, 0.3], hit: [-0.2], guard: [0.6], death: [-0.2, 0.8, 0.5, 0.3, -0.2, 0.3] }), glance(head, { wide: 0.2, speed: 0.5 }), inStep(head, [0.06], { twice: true, lag: 1 }),
    pose(throat, { tense: [0, 0, 0, 0, 0, 0, 0.7] }),
    trail(tongue, { sway: [0.08, 0, 0.12], speed: 1.6, drag: -0.15, whip: [-0.45, 0, 0] }),
    crust,
    pose(right, { rest: [0.12, 0, -0.1], wind: [-1.0, 0, -0.5, 0.25, 0.75, -0.6], strike: [1.7, 0, 0.35, -0.75, 0.05, 0.55], guard: [0, 0, 1.2, -0.4, 0.3, 0.2], death: [1.3, 0, -0.6, 0.35, -0.3, 0.3] }), swing(right, [0.03, 0, 0.03, 0, 0.02], 1.3), above(right, [0, 1.4, 0.36], 0.38),
    pose(left, { wind: [0, 0, 0, -0.1, 0.35, 0.1], strike: [0, 0, 0, -0.35, 0.1, -0.7], guard: [-0.6, 0, 0, 0.3, 0.5], death: [0.5, 0, 0, -0.25, -0.3, 0.2] }), swing(left, [0.1, 0, 0, 0, 0.03], 1.7, 1),
    rags.map((rag, i) => [swing(rag, [0.08, 0, 0.05], 2.1, i), inStep(rag, [0.25], { twice: true, lag: i * 3 }), pose(rag, { go: [i ? 0.35 : -0.1], burst: [i ? 0.5 : -0.2] })]),
    eyes(rig, head, [0.16, 0.27, 0.3], { look: 'sad', r: 0.085, color: '#ffb04a', socket: '#3a1618', turn: 0.15, tilt: 0 }),
  ];
}, { size: 1.08, light: 1.5, rough: 0.9 });

/** It carries the only water on the floor, it leaks, and it has noticed who is looking at it. */
export const runawayWaterskin = creature((rig) => {
  const body = rig.joint(null, 0, 0.62, 0);
  const neck = rig.joint(body, 0, 0.62, -0.1);
  const cork = rig.joint(neck, 0, 0.36, -0.06);
  const hide = grade('#8a4f2c', '#f0bb78', -0.35, 0.5);
  // Bottom-heavy, like everything that is full.
  rig.put(body, [
    part(turned([[-0.36, 0.2], [-0.28, 0.46], [-0.04, 0.58], [0.22, 0.5], [0.46, 0.3], [0.66, 0.17]], 10), hide, { s: [1, 1, 0.92] }),
    // A patch, and the hole beside it.
    part(plate(disc(0.24, 5), 0.06), BLUE, { p: [0.12, 0.26, -0.44], r: [0.5, 0, 0.3] }),
    ...[0, 1, 2, 3, 4].map((i) => part(taper(0.05, 0.05, 0.13, 0.04, 0.04), '#fff0cf', { p: [0.12 + Math.sin(i * 1.257 + 0.3) * 0.23, 0.27 + Math.cos(i * 1.257 + 0.3) * 0.2, -0.46 + Math.cos(i * 1.257 + 0.3) * 0.11], r: [0.5, 0, -i * 1.257] })),
    // Tide marks: this much was in it, and this much.
    part(torus(0.53, 0.035, 10), '#fff0cf', { p: [0, 0.16, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.93, 1] }),
  ]);
  rig.put(neck, [
    part(turned([[-0.04, 0.17], [0.1, 0.13], [0.26, 0.15], [0.36, 0.2]], 8), hide),
    part(torus(0.15, 0.05, 8), BLUE, { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0] }),
  ]);
  rig.put(cork, [part(turned([[-0.06, 0.12], [0.12, 0.15], [0.17, 0.11]], 7), '#fff0cf')]);
  // The strap somebody wore it by; it streams behind.
  const strap = [0, 1, 2].reduce((list, i) => [...list, rig.joint(list[i - 1] ?? neck, 0, i ? -0.04 : 0.1, i ? -0.27 : -0.14)], []);
  for (const j of strap) rig.put(j, [part(taper(0.13, 0.13, 0.3, 0.05, 0.05), BLUE, { p: [0, -0.02, -0.13], r: [-Math.PI / 2 + 0.1, 0, 0] })]);
  const leak = rig.joint(body, -0.2, 0.16, -0.46);
  rig.shine(leak, [
    lit(tube([[0, 0, 0], [-0.08, 0.14, -0.2], [-0.16, 0.06, -0.42], [-0.22, -0.3, -0.56]], (t) => 0.035 + t * 0.03, { sides: 5, steps: 6 }), WATER),
  ]);
  const drops = Array.from({ length: 11 }, (_, i) => {
    const a = i * 0.571;
    const r = 0.8 + (i % 3) * 0.22;
    return part(turned([[-0.12, 0], [-0.04, 0.1], [0.16, 0]], 5), i % 2 ? WATER : '#c9f4ff', { p: [Math.sin(a) * r, (i % 3) * 0.16, Math.cos(a) * r] });
  });
  const pool = (k, y, color) => part(plate([[-0.95, 0.3], [-0.6, 0.86], [0.1, 0.75], [0.7, 1.0], [1.05, 0.3], [0.85, -0.5], [0.3, -0.8], [-0.6, -0.75]].map(([x, z]) => [x * k, z * k]), 0.03), color, { p: [0, y, 0.12], r: FLAT, ao: 0 });
  return [
    twoLegs(rig, { body, hip: [0.2, -0.26, 0], foot: [0.25, 0.02], leg: [0.13, 0.1, 0.08], color: '#8a4f2c', shin: '#c98c55', step: 0.6, lift: 0.24, bend: [0.05, 0, 0.12], bob: 0.1, roll: 0.17, rear: 0.4, sink: 0.24, fall: 'sink', shoe: () => [part(hull([[-0.14, 0.06, 0.09, 0.06], [0.06, 0.07, 0.14, 0.07], [0.26, 0.05, 0.1, 0.05]], 6), '#f0c088')] }),
    // It fills up, then folds over and lets go.
    stretch(body, { draw: [0.22, 0.1], rise: [0.14, 0.05], loose: [-0.22, -0.1], death: [0.02, -0.68] }),
    above(body, [0, -0.1, 0.2], 0.42),
    pose(neck, { rest: [-0.15], rise: [-0.45], slam: [0.7], draw: [-0.55, 0, 0, 0, 0.05], loose: [1.5, 0, 0, 0, -0.05, 0.12], go: [0.2], hit: [-0.5], death: [0.9, 0, 0.6] }), swing(neck, [0.05, 0, 0.07], 2.3), inStep(neck, [0, 0, 0.22], { lag: 0.8 }),
    pose(cork, { loose: [0, 0, 0, 0, 1.0, 0.2, -0.3], slam: [0, 0, 0, 0, 0.3], death: [2, 0, 1, 0.3, 0.5, 0.2] }),
    trail(strap, { sway: [0.12, 0.2, 0], speed: 3, drag: -0.12, whip: [-0.2, 0, 0], limp: [-0.6, 0.3, 0] }),
    pose(leak, { rise: [1], draw: [0.7], go: [0.2], tense: [0, 0, 0, 0, 0, 0, 0.35], death: [0, 0, 0, 0, 0, 0, -1] }), swing(leak, [0.1, 0.25, 0], 6),
    eyes(rig, body, [0.2, 0.3, 0.44], { look: 'wide', r: 0.1, color: '#e8fbff', turn: 0.35, tilt: -0.75 }),
    spray(rig, drops, { at: [0, 0.3, 0.1], to: [0, 0.2, 0.5], light: true, heavy: true }),
    remains(rig, [pool(1, 0.02, '#3f93b8'), pool(0.72, 0.035, '#79cfe8')], { from: 0.1, till: 0.7 }),
  ];
}, { size: 1.05, light: 0.95, rough: 0.6, throws: { tint: WATER, spark: '#c9f4ff', size: 1, trail: 2, mouth: [1.2, 0.5], lands: 'splash' } });

/** Let down into the well ten thousand times and pulled up empty ten thousand times. The pail is its mouth. */
export const wellRope = creature((rig) => {
  const spine = [[0.95, 0.62], [0.66, 0.3], [0.17, 0.02], [0.15, -0.36], [0.15, -0.74], [0.15, -1.12], [0.12, -1.5]];
  const snake = slither(rig, { spine, wave: 1.3, amp: 0.26, rear: 0.6, lunge: 0.8, low: 0.15 });
  const pail = rig.joint(snake.joints[0], 0, 0, 0.04);
  const bail = rig.joint(pail, 0, 0.02, 0.44);
  // Two strands laid round each other, one pale and one dark.
  const middle = new CatmullRomCurve3(spine.map(([y, z]) => new Vector3(0, y, z)));
  for (const k of [0, 1]) {
    const strand = Array.from({ length: 37 }, (_, i) => {
      const c = middle.getPointAt(i / 36);
      const a = k * Math.PI + (i / 36) * TAU * 5;
      return [Math.sin(a) * 0.075, c.y + Math.cos(a) * 0.075, c.z];
    });
    rig.soft(snake.base, [part(tube(strand, 0.085, { sides: 5, steps: 44 }), k ? '#ffe3ae' : '#b0703a', { ao: 0.1 })], snake.weigh);
  }
  const fray = rig.joint(snake.joints.at(-1));
  rig.put(fray, [
    part(torus(0.13, 0.05, 7), BLUE, { p: [0, 0, 0.04] }),
    ...[-0.6, 0, 0.6].map((a) => part(tube([[0, 0, 0], [a * 0.2, 0.03, -0.18], [a * 0.42, 0, -0.42]], (t) => 0.075 * (1 - t * 0.6), { sides: 4, steps: 3 }), '#ffe3ae')),
  ]);
  // The pail looks along +z: staves, two hoops, darkness, a row of splinters for teeth.
  const LIE = [Math.PI / 2, 0, 0];
  const ring = (r, z, color, thick = 0.045) => part(torus(r, thick, 10), color, { p: [0, 0, z] });
  rig.put(pail, [
    part(turned([[-0.06, 0.3], [0.52, 0.42]], 10), grade('#a8683a', '#e0a468', -0.4, 0.4), { r: LIE }),
    ring(0.33, 0.08, '#6d7f96'), ring(0.4, 0.38, '#6d7f96'), ring(0.41, 0.53, '#ffdf9f', 0.055),
    part(plate(disc(0.38, 10), 0.03), '#22101a', { p: [0, 0, 0.53], ao: 0 }),
    ...Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU;
      return part(taper(0.13, 0.02, 0.17, 0.05, 0.03), '#ffdf9f', { p: [Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0.56], r: [0, 0, Math.PI - a] });
    }),
  ]);
  rig.put(bail, [part(torus(0.46, 0.035, 9, Math.PI), '#93a6bd')]);
  return [
    snake.move, pose(fray, { death: [0, 0, -2.6] }),
    pose(pail, { rest: [-0.62], wind: [-0.35, 0, 0.3], strike: [0.75], rise: [-0.5, 0, 0, 0, 0.1], slam: [1.5], hit: [-0.4], guard: [0.5], death: [0.5, 0.5, 0] }), swing(pail, [0.05, 0.12, 0.06], 1.5), inStep(pail, [0, 0.2, 0]), above(pail, [0, 0, 0.5], 0.44),
    pose(bail, { rest: [2.5], tense: [-2.6], burst: [-0.6], death: [-0.4] }), swing(bail, [0.12], 3),
    eyes(rig, pail, [0.15, 0.06, 0.56], { look: 'angry', r: 0.095, color: '#ffc24a', socket: '#22101a', turn: 0, tilt: 0 }),
  ];
}, { size: 1, light: 1.5, height: 1.5 });
