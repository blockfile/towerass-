import { moth } from '../monsters/wilds.js';
import { keep } from './keep.js';
import {
  FLAT, SIDES, TAU, above, along, arm, creature, cyl, disc, eyes, folds, fourLegs, glance, grade, hand, hull, inStep, lit, part, plate, pose, remains, rough, shade, spray, stretch, swing, taper, torus, tube, turned, twoLegs,
} from './kit.js';

export const lampMoth = keep(moth);

const BRASS = '#edb650';
const COLD = '#62c2ff';
const COAT = '#c2571f';
const LIE = [Math.PI / 2, 0, 0];
const FLAME = [[0, 0.05], [0.09, 0.15], [0.24, 0.12], [0.5, 0]];

/**
 * Nobody is in the coat. What walks up and down the stair is a snuffer with one flame under it that should have gone
 * out, and it carries the lamps it could not bring itself to put out on its back.
 */
export const lampkeeper = creature((rig) => {
  const body = rig.joint(null, 0, 1.2, 0);
  const chest = rig.joint(body, 0, 0.42, 0.02);
  const head = rig.joint(chest, 0, 0.66, 0.42);
  const cloth = grade('#4c1c2c', COAT, -0.9, 0.7);

  rig.put(body, [
    part(folds(8, [[0.5, 0.42], [0.1, 0.5], [-0.35, 0.62], [-0.85, 0.8]], 0.12, 0.35, TAU - 0.35), cloth, { ao: 0 }),
    part(turned([[-0.3, 0.3], [0.5, 0.4]], 8), '#2e1826'),
    part(torus(0.47, 0.07, 10), '#3a1f28', { p: [0, 0.16, 0], r: LIE }),
    part(taper(0.2, 0.2, 0.16, 0.08, 0.08), BRASS, { p: [0, 0.16, 0.5] }),
  ]);
  // A back bent by what it carries, and a cape over it.
  rig.put(chest, [
    part(hull([[-0.55, 0.3, 0.3, 0.3], [-0.3, 0.32, 0.56, 0.5], [0.1, 0.26, 0.6, 0.46], [0.4, 0.26, 0.4, 0.34], [0.52, 0.3, 0.2, 0.2]], 9), grade(shade(COAT, 0.7), COAT, 0, 0.7)),
    part(torus(0.36, 0.13, 10), '#f0dcae', { p: [0, 0.52, 0.34], r: [1.1, 0, 0] }),
  ]);

  // The snuffer looks up at you like the mouth of a bell.
  rig.put(head, [
    part(turned([[-0.62, 0.07], [-0.5, 0.17], [-0.05, 0.3], [0.2, 0.46], [0.3, 0.6]], 10), grade(shade(BRASS, 0.68), shade(BRASS, 1.08), -0.5, 0.5), { r: LIE }),
    part(torus(0.59, 0.065, 12), shade(BRASS, 1.12), { p: [0, 0, 0.32] }),
    part(plate(disc(0.55, 10), 0.03), '#241226', { p: [0, 0, 0.31], ao: 0 }),
    part(tube([[0, 0, -0.58], [0, 0.18, -0.86], [0, 0.5, -0.84], [0, 0.56, -0.56], [0, 0.4, -0.42]], 0.05, { sides: 5, steps: 8 }), shade(BRASS, 0.85)),
  ]);
  const face = rig.joint(head, 0, -0.3, 0.37);
  rig.shine(face, [lit(plate([[0, 0], [0.2, 0.05], [0.32, 0.24], [0.24, 0.42], [0.13, 0.5], [0.1, 0.8], [-0.03, 0.56], [-0.16, 0.62], [-0.28, 0.4], [-0.31, 0.2], [-0.19, 0.04]], 0.05), COLD)]);
  rig.put(face, [
    ...SIDES.map((s) => part(plate([[-0.075, -0.04], [0.07, -0.02], [0.085, 0.1], [-0.05, 0.07]].map(([x, y]) => [x * s, y]), 0.05), '#1a2348', { p: [s * 0.13, 0.27, 0.03], ao: 0 })),
    part(plate(disc(0.045, 6, 1.4), 0.05), '#1a2348', { p: [0, 0.12, 0.03], ao: 0 }),
  ]);

  // Five lamps, spread like a tail.
  const rack = rig.joint(chest, 0, 0.42, -0.46);
  rig.put(rack, [part(turned([[-0.16, 0.2], [0, 0.26], [0.16, 0.2]], 8), shade(BRASS, 0.8), { r: LIE })]);
  const lamps = [-1.5, -0.78, 0, 0.78, 1.5].map((a, i) => {
    const long = i === 2 ? 1.36 : i % 2 ? 1.34 : 1.26;
    const branch = rig.joint(rack);
    const end = [Math.sin(a) * long, Math.cos(a) * long + 0.1, 0];
    rig.put(branch, [part(tube([[0, 0, 0], [Math.sin(a * 1.35) * long * 0.5, Math.cos(a * 1.35) * long * 0.5, -0.05], [end[0], end[1] - 0.22, 0], end], (t) => 0.085 - t * 0.035, { sides: 5, steps: 6 }), shade(BRASS, 0.72))]);
    rig.put(branch, [part(turned([[-0.06, 0.07], [0.02, 0.2], [0.12, 0.23]], 8), BRASS, { p: end }), part(torus(0.22, 0.035, 8), shade(BRASS, 1.15), { p: [end[0], end[1] + 0.12, 0], r: LIE })]);
    const flame = rig.joint(branch, end[0], end[1] + 0.08, 0);
    rig.shine(flame, [lit(turned(FLAME, 6), i % 2 ? COLD : '#8fd6ff')]);
    return { a, branch, flame, lag: Math.abs(i - 2) };
  });

  const [left, right] = SIDES.map((s) => arm(rig, {
    s, from: chest, shoulder: [0.52, 0.3, 0.12], hand: s > 0 ? [0.86, -0.12, 0.5] : [0.66, -0.2, 0.72], r: [0.2, 0.2, 0.17], color: COAT, bend: [0.26, -0.16, -0.16],
  }).hand);
  const cuff = () => part(torus(0.16, 0.06, 8), '#f0dcae', { r: [0.4, 0, 0] });
  rig.put(left, [...hand(-1, '#6a4a5c', { r: 0.17, long: 1.1, curl: 1 }), cuff()]);
  // The long snuffer, for the lamps that are out of reach.
  rig.put(right, [
    ...hand(1, '#6a4a5c', { r: 0.17, long: 0.8, curl: -1 }), cuff(),
    part(cyl(0.055, 0.06, 2.9, 6), '#6b3a2c', { p: [0, 0.62, 0.1] }),
    part(tube([[0, 2.0, 0.1], [0, 2.3, 0.14], [0, 2.38, 0.36], [0, 2.22, 0.5]], 0.05, { sides: 5, steps: 6 }), BRASS),
    part(turned([[-0.34, 0.27], [-0.2, 0.2], [0.02, 0.06]], 8), BRASS, { p: [0, 2.2, 0.5] }),
    part(torus(0.26, 0.045, 9), shade(BRASS, 1.15), { p: [0, 1.87, 0.5], r: LIE }),
  ]);

  const boot = () => [part(hull([[-0.2, 0.12, 0.13, 0.13], [0.05, 0.13, 0.17, 0.13], [0.3, 0.1, 0.17, 0.1], [0.42, 0.08, 0.1, 0.07]], 7, 0.8), '#3b2233'), part(turned([[0.1, 0.16], [0.34, 0.19]], 7), '#5a3344', { p: [0, 0, -0.05] })];
  return [
    twoLegs(rig, { body, hip: [0.22, -0.3, 0], foot: [0.3, 0.04], shoe: boot, leg: [0.15, 0.13, 0.12], color: '#3b2233', step: 0.7, lift: 0.18, bend: [0.05, 0, 0.12], rear: 0.16, twist: 0.45, fall: 'none' }),
    pose(body, { death: [0.1, 0, 0, 0, -0.75] }), stretch(body, { death: [0.3, -0.45] }),
    pose(chest, { rest: [0.12], wind: [-0.25, 0.35], strike: [0.4, -0.5], rise: [-0.35], slam: [0.5], draw: [-0.32], loose: [0.3], hit: [-0.25], death: [0.5] }), swing(chest, [0.02, 0, 0, 0, 0.02], 1.7), inStep(chest, [0, 0, -0.06]),
    // In the end it does its duty by itself.
    pose(head, { rest: [-0.62], wind: [-0.2, -0.3], strike: [0.4, 0.4], draw: [-0.3], loose: [0.5], hit: [-0.3], guard: [0.7], death: [1.75, 0, 0, 0, -0.2, 0.55] }), glance(head, { wide: 0.25, speed: 0.6 }), inStep(head, [0.05, 0, 0.05], { lag: 1 }),
    pose(face, { tense: [0, 0, 0, 0, 0, 0, 0.18], death: [0, 0, 0, 0, 0, 0, -1] }), swing(face, [0, 0, 0.09], 7),
    pose(rack, { rest: [-0.3], wind: [0, 0.3], strike: [0.3, -0.35], draw: [0.1], loose: [0.65], guard: [0.3], death: [-0.5] }), inStep(rack, [0.03, 0, -0.06], { lag: 1 }),
    lamps.map(({ a, branch, flame, lag }) => [
      pose(branch, { draw: [0, 0, -a * 0.12, 0, 0.12], loose: [0, 0, a * 0.1], guard: [0, 0, a * 0.3], death: [-0.4 * lag, 0, -a * 0.2] }), swing(branch, [0.02, 0, 0.03], 1.9, lag),
      // They lean towards whoever is climbing.
      pose(flame, { rest: [0.45], tense: [-0.5, 0, 0, 0, 0, 0, 0.3], burst: [0.9, 0, 0, 0, 0, 0, 0.2], go: [-0.5], death: [0, 0, 0, 0, 0, 0, -1] }), swing(flame, [0.1, 0, 0.12], 6.3, a * 3),
    ]),
    pose(right, { rest: [0.1, 0, -0.06], wind: [-0.9, 0, -0.5, 0.2, 0.75, -0.55], strike: [1.65, 0, 0.55, -0.7, 0.2, 0.5], rise: [-0.5, 0, 0, -0.1, 0.9, -0.3], slam: [1.5, 0, 0.2, -0.4, 0.1, 0.4], draw: [-0.2, 0, -0.35, 0.1, 0.55], loose: [0.7, 0, 0.1, 0, 0, 0.3], guard: [0, 0, 1.1, -0.4, 0.2, 0.2], death: [1.35, 0, -0.5, 0.2, -0.3, 0.3] }), swing(right, [0.02, 0, 0.03, 0, 0.02], 1.3), above(right, [0, 2.2, 0.5], 0.42),
    pose(left, { wind: [0, 0, 0, -0.15, 0.3], strike: [0, 0, 0, -0.35, 0.1, -0.7], draw: [-0.7, 0, 0, -0.25, 1.0, -0.1], loose: [0.4, 0, 0, 0, 0.3, 0.45], guard: [-0.6, 0, 0, 0.3, 0.45], death: [0.5, 0, 0, -0.2, -0.3, 0.2] }), swing(left, [0.08, 0, 0, 0, 0.04], 1.5, 1),
  ];
}, { size: 1.02, light: 1.15, rough: 0.7, throws: { tint: COLD, spark: '#e2f7ff', size: 1.1, trail: 2, mouth: [2.4, 0.7] } });

const COPPER = '#e07a3c';

/** Every lamp of the stair was filled from it. It would rather pour itself out than let one of them go dark. */
export const oilCan = creature((rig) => {
  const body = rig.joint(null, 0, 0.5, -0.06);
  const skin = grade(shade(COPPER, 0.55), shade(COPPER, 1.05), -0.2, 0.6);
  rig.put(body, [
    part(turned([[-0.2, 0.4], [-0.14, 0.52], [0.06, 0.54], [0.12, 0.47], [0.4, 0.25], [0.46, 0.25], [0.52, 0.16]], 12), skin),
    part(torus(0.52, 0.05, 12), BRASS, { p: [0, 0.09, 0], r: LIE }),
    part(torus(0.24, 0.05, 9), BRASS, { p: [0, 0.44, 0], r: LIE }),
    part(turned([[0.5, 0.1], [0.6, 0.13], [0.68, 0.06]], 7), BRASS),
    // The loop it was carried by.
    part(tube([[0, 0.4, -0.16], [0, 0.78, -0.42], [0, 0.7, -0.84], [0, 0.32, -0.8], [0, 0.1, -0.5]], 0.075, { sides: 5, steps: 10 }), BRASS),
    // It has run down the side.
    ...[[0.36, 0.3, 0.15], [0.46, 0.12, 0.09]].map(([x, h, w]) => part(taper(w * 0.6, w, h, 0.06, 0.06), '#33203e', { p: [x, 0.08 - h * 0.15, 0.32 - x * 0.3], r: [-0.12, 0.85, 0] })),
  ]);
  const line = [[0, 0.02, 0.4], [0, 0.22, 0.74], [0, 0.66, 0.86], [0, 1.08, 0.94], [0, 1.24, 1.2]];
  const spout = line.reduce((list, p, i) => [...list, rig.joint(list[i - 1] ?? body, ...p.map((n, k) => n - (line[i - 1]?.[k] ?? 0)))], []);
  rig.soft(body, [part(tube(line, (t) => 0.17 - t * 0.1, { sides: 7, steps: 14 }), grade(shade(COPPER, 0.75), '#ffcf7e', 0, 1), { ao: 0 })], along(2, spout, line.map((p) => p[2])));
  const tip = rig.joint(spout[4], 0, 0.02, 0.05);
  rig.put(tip, [part(torus(0.1, 0.045, 8), BRASS)]);
  rig.shine(tip, [lit(turned(FLAME.map(([y, r]) => [y * 0.9, r * 0.95]), 6), COLD, { p: [0, 0.06, 0.02] })]);
  const paw = () => [part(turned([[0, 0.14], [0.1, 0.13], [0.16, 0.08]], 8), BRASS)];
  const drops = Array.from({ length: 7 }, (_, i) => part(turned([[-0.1, 0], [-0.03, 0.09], [0.14, 0]], 5), '#33203e', { p: [Math.sin(i * 2.1) * 0.28, Math.cos(i * 1.7) * 0.22, 0.3 + (i % 3) * 0.22] }));
  const pool = (k, y, color) => part(plate([[-0.9, 0.3], [-0.5, 0.8], [0.15, 0.7], [0.65, 0.95], [1.0, 0.25], [0.8, -0.5], [0.2, -0.7], [-0.6, -0.65]].map(([x, z]) => [x * k, z * k]), 0.03), color, { p: [0, y, 0.2], r: FLAT, ao: 0 });
  return [
    fourLegs(rig, { body, gait: 'amble', step: 0.4, lift: 0.14, bob: 0.05, roll: 0.09, rear: 0.35, leg: [0.12, 0.1, 0.09], color: shade(COPPER, 0.7), shoe: paw, bend: [0.05, 0, 0.03], front: { hip: [0.3, -0.12, 0.26], foot: [0.36, 0.3] }, back: { hip: [0.3, -0.12, -0.26], foot: [0.36, -0.36] } }),
    // Pressed in at the bottom, clunk, and it squirts.
    stretch(body, { draw: [0.16, -0.24], loose: [-0.1, 0.22], death: [0.05, -0.1] }), inStep(body, [0, 0.12, 0]),
    spout.map((j, i) => [pose(j, { wind: [-0.42], strike: [i ? 0.36 : 0.06], draw: [-0.36], loose: [0.3], guard: [-0.2], hit: [-0.2], death: [0.24, 0.16] }), swing(j, [0.05, 0.1, 0], 1.9, i * 0.8), inStep(j, [0, 0.12, 0], { lag: i })]),
    pose(tip, { death: [0, 0, 0, 0, 0, 0, -0.2] }), swing(tip, [0, 0, 0.14], 7),
    eyes(rig, body, [0.23, 0.26, 0.36], { look: 'sad', r: 0.105, color: '#fff0c0', turn: 0.5, tilt: -0.75 }),
    spray(rig, drops, { at: [0, 0.75, 1.0], to: [0, 0, 0.6] }),
    remains(rig, [pool(1.35, 0.02, '#3a2350'), pool(0.95, 0.035, '#6a4a9a'), pool(0.5, 0.05, '#7fc0d8')], { from: 0, till: 0.5 }),
  ];
}, { size: 1.06, light: 1.25, rough: 0.5, metal: 0.25, throws: { tint: '#7a5ac0', spark: COLD, size: 1, trail: 2, mouth: [1.6, 1], lands: 'splash' } });
