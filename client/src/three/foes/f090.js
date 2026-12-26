import {
  SIDES, TAU, above, along, arm, cloth, creature, cyl, dodeca, eyes, float, folds, glance, grade, ico, inStep, lit, march, part, plate, pose, remains, roll, rough, shade, stretch, swing, taper, torus, trail, tube, turned,
} from './kit.js';

const SCARLET = '#c02a3c';
const ERMINE = '#f6ecd8';
const OAK = '#b9743c';
const BRASS = '#f0bf5c';

/**
 * The judge is nobody: a robe, a wig, and where a head should be the gavel itself. It passes sentence by striking
 * the block in its own hands with its own forehead.
 */
export const finalVerdict = creature((rig) => {
  const base = rig.joint();
  const robe = rig.joint(base);
  const chest = rig.joint(base, 0, 1.62, 0);
  const neck = rig.joint(chest, 0, 0.36, 0.02);
  const head = rig.joint(neck, 0, 0.98, 0);
  const cloak = grade('#5c1230', SCARLET, 0, 1.5);

  rig.put(robe, [
    part(folds(9, [[1.72, 0.5], [1.1, 0.62], [0.5, 0.82], [0.04, 1.02]], 0.1), cloak, { s: [1, 1, 0.9], ao: 0 }),
    // Ermine all round the hem and down the front.
    part(folds(9, [[0.26, 0.96], [0.0, 1.08]], 0.09), ERMINE, { s: [1, 1, 0.9], ao: 0.1 }),
    ...SIDES.map((s) => part(taper(0.24, 0.16, 1.5, 0.08, 0.08), ERMINE, { p: [s * 0.17, 0.9, 0.72], r: [-0.27, 0, s * 0.05] })),
    part(taper(0.3, 0.16, 1.5, 0.05, 0.05), '#1d1026', { p: [0, 0.88, 0.68], r: [-0.27, 0, 0] }),
  ]);
  rig.put(chest, [
    part(turned([[-0.26, 0.84], [-0.12, 0.86], [0.16, 0.66], [0.36, 0.34], [0.44, 0.2]], 12), ERMINE, { s: [1, 1, 0.8] }),
    // The black tips in the ermine.
    ...Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * TAU;
      const far = i % 2;
      return part(taper(0.03, 0.08, 0.17, 0.05, 0.05), '#2a1a30', { p: [Math.sin(a) * (far ? 0.79 : 0.57), far ? 0 : 0.23, Math.cos(a) * (far ? 0.63 : 0.46)], r: [-Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85], ao: 0 });
    }),
    // Two white bands at the throat.
    ...SIDES.map((s) => part(taper(0.13, 0.2, 0.46, 0.05, 0.05), '#fffaf0', { p: [s * 0.1, 0.08, 0.64], r: [-0.4, 0, s * 0.14] })),
  ]);
  rig.span(neck, [0, 0, 0], head, [0, -0.2, 0], 0.12, 0.1, OAK, { seg: 8 });
  rig.put(neck, [part(torus(0.15, 0.06, 9), BRASS, { p: [0, 0.12, 0], r: [Math.PI / 2, 0, 0] })]);

  // The gavel, across.
  const LIE = [0, 0, Math.PI / 2];
  const band = (x, r) => part(turned([[-0.055, r], [0.055, r]], 12), BRASS, { p: [x, 0, 0], r: LIE });
  rig.put(head, [
    part(turned([[-0.98, 0.4], [-0.9, 0.47], [-0.62, 0.47], [-0.52, 0.36], [0.52, 0.36], [0.62, 0.47], [0.9, 0.47], [0.98, 0.4]], 12), grade(shade(OAK, 0.62), shade(OAK, 1.08), -0.45, 0.4), { r: LIE }),
    band(-0.56, 0.44), band(0.56, 0.44), band(-0.86, 0.5), band(0.86, 0.5),
    // The wig: a roof of hair, and curls in rows on both sides.
    part(rough(turned([[-0.4, 0.4], [-0.3, 0.46], [0.3, 0.46], [0.4, 0.4]], 10), 0.02, 7), '#efe6d4', { p: [0, 0.07, -0.05], r: LIE }),
    ...SIDES.flatMap((s) => [0, 1, 2, 3].map((i) => part(cyl(0.115, 0.115, 0.44, 8), i % 2 ? '#fffaf0' : '#dccfb8', { p: [s * (0.42 + i * 0.015), -0.06 - i * 0.2, 0.16], r: [Math.PI / 2, 0, 0] }))),
    ...[-0.24, 0, 0.24].map((x, i) => part(cyl(0.12, 0.12, 0.24, 7), i % 2 ? '#dccfb8' : '#fffaf0', { p: [x, 0.38, 0.22], r: [0, 0, Math.PI / 2] })),
    // The tail behind, with its black bow.
    ...[0, 1, 2].map((i) => part(rough(ico(0.17 - i * 0.025, 0), 0.02, i), '#efe6d4', { p: [0, -0.12 - i * 0.24, -0.42 - i * 0.03] })),
    ...SIDES.map((s) => part(taper(0.22, 0.06, 0.24, 0.06, 0.06), '#2a1a30', { p: [s * 0.13, -0.02, -0.56], r: [0, 0, s * 1.2] })),
    // The face it needs: the dark under the wig.
    part(taper(0.62, 0.66, 0.34, 0.06, 0.06), '#22121e', { p: [0, 0.03, 0.4], r: [-0.4, 0, 0] }),
  ]);

  const block = rig.joint(chest, 0, -0.36, 1.0);
  rig.put(block, [
    part(turned([[-0.12, 0.42], [-0.02, 0.46], [0.06, 0.4], [0.12, 0.4]], 12), grade(shade(OAK, 0.6), OAK, -0.1, 0.1)),
    part(torus(0.43, 0.045, 12), BRASS, { p: [0, -0.02, 0], r: [Math.PI / 2, 0, 0] }),
  ]);
  rig.shine(block, [lit(torus(0.27, 0.035, 10), '#ffb03a', { p: [0, 0.12, 0], r: [Math.PI / 2, 0, 0] })]);
  const hands = SIDES.map((s) => {
    const { hand, elbow } = arm(rig, { s, from: chest, shoulder: [0.62, 0.02, 0.1], hand: [0.5, -0.4, 0.98], r: [0.2, 0.22, 0.15], color: SCARLET, bend: [0.32, -0.18, -0.1] });
    rig.put(hand, [
      part(turned([[-0.14, 0.27], [0.02, 0.24], [0.1, 0.15]], 9), ERMINE, { p: [s * 0.02, 0, -0.12], r: [Math.PI / 2, 0, 0] }),
      part(taper(0.18, 0.16, 0.12, 0.2, 0.22), '#3a2140', { p: [-s * 0.02, 0, 0.1] }),
      ...[0, 1, 2].map((i) => part(taper(0.055, 0.06, 0.06, 0.22, 0.22), '#3a2140', { p: [-s * (i * 0.075 - 0.04), 0.02, 0.27 - i * 0.02], r: [0.2, -s * 0.5, 0] })),
    ]);
    return { hand, elbow };
  });

  return [
    march(rig, { base, w: 1.5, d: 1.3, step: 0.55, rock: 0.09, turn: 0.13, bow: 0.12, jump: 0.2, fall: 'none' }),
    pose(chest, { wind: [-0.3, 0.12], strike: [0.42, -0.1], rise: [-0.42], slam: [0.62], hit: [-0.2], guard: [0.2], death: [0.5, 0.5, 0, 0, -1.36, 0.1] }), swing(chest, [0.02, 0, 0, 0, 0.02], 1.6), inStep(chest, [0, 0, -0.06]),
    pose(neck, { rest: [-0.2], wind: [-0.65], strike: [1.25], rise: [-0.95], slam: [1.4], draw: [-0.5, 0, 0, 0, 0.12], loose: [1.05], hit: [-0.35], guard: [0.5], go: [0.06], death: [0.9, 0, 0.3, 0, -0.1] }), inStep(neck, [0.03, 0, 0.05], { lag: 0.8 }), glance(neck, { wide: 0.2, speed: 0.45 }),
    // In the end the gavel leaves the handle and rolls away.
    pose(head, { rise: [-0.2], slam: [0.25], death: [2.4, 0.4, 0, 0.5, 0.4, 0.35] }),
    pose(block, { wind: [0, 0, 0, 0, -0.1, 0.15], strike: [-0.2, 0, 0, 0, 0.12, 0.25], rise: [0, 0, 0, 0, -0.25, 0.25], slam: [-0.5, 0, 0, 0, -0.1, 0.4], draw: [-0.5, 0, 0, 0, 0.45, 0.25, 0.25], loose: [0.1, 0, 0, 0, 0.1, 0.3, 0.1], death: [0.6, 0, 0.4, -0.3, 0.5, 0.6] }),
    hands.map(({ hand }, i) => {
      const s = SIDES[i];
      return pose(hand, { wind: [0, 0, 0, s * 0.05, -0.1, 0.15], strike: [0, 0, 0, 0, 0.12, 0.25], rise: [0, 0, 0, s * 0.05, -0.25, 0.25], slam: [0, 0, 0, 0, -0.1, 0.4], draw: [-1, 0, 0, s * 0.75, 0.95, -0.35], loose: [0, 0, 0, s * 0.45, 0.1, 0.05], death: [0.3, 0, 0, s * 0.35, 0.1, 0.1] });
    }),
    stretch(robe, { rise: [-0.08, 0.06], draw: [0.08, 0], slam: [0.06, -0.06], death: [0.35, -0.86] }),
    eyes(rig, head, [0.17, 0.06, 0.45], { look: 'angry', r: 0.115, color: '#ffc24a', socket: '#22121e', turn: 0, tilt: -0.4 }),
  ];
}, { size: 1, light: 1.45, rough: 0.7, hardFloor: true, throws: { tint: '#ffb03a', spark: '#fff0c8', size: 1.1, trail: 2, mouth: [1.5, 1] } });

const YARN = '#f4b13e';

const tangled = grade('#d98a2c', '#f9cf7c', -0.8, 0.8);

/** One thread nobody tied off. It has two needles left, and it would like to be finished with somebody. */
export const looseEnd = creature((rig) => {
  const r = 0.56;
  const body = rig.joint(null, 0, r, 0);
  const wheel = rig.joint(body);
  rig.put(wheel, [
    part(rough(ico(r * 0.94, 1), 0.02, 3), '#a8621f', { ao: 0 }),
    ...Array.from({ length: 11 }, (_, i) => {
      const turn = [Math.sin(i * 2.4) * 1.5, i * 1.1, Math.cos(i * 1.9) * 1.4];
      const out = ((i % 3) - 1) * 0.16;
      return part(torus(Math.sqrt(1 - (out / r) ** 2) * r * 0.97, 0.058, 13), [YARN, shade(YARN, 1.12), '#d98a2c'][i % 3], { r: turn, ao: 0 });
    }),
  ]);
  const face = rig.joint(body, 0, 0.24, 0.52);
  const needles = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.1, 0.12, -0.06);
    rig.put(j, [
      part(tube([[0, 0, 0], [s * 0.34, 0.6, -0.16], [s * 0.66, 1.18, -0.3]], 0.05, { sides: 5, steps: 2 }), '#e9f3f0'),
      part(dodeca(0.14), '#e4506a', { p: [s * 0.68, 1.22, -0.31] }),
    ]);
    return j;
  });
  // The end itself, dragged along the floor.
  const line = [[0, 0.16, -0.36], [0.1, 0.06, -0.72], [-0.12, 0.06, -1.06], [0.12, 0.06, -1.4], [-0.04, 0.06, -1.74]];
  const floor = rig.joint();
  const thread = line.reduce((list, p, i) => [...list, rig.joint(list[i - 1] ?? floor, ...p.map((n, k) => n - (line[i - 1]?.[k] ?? 0)))], []);
  rig.soft(floor, [part(tube(line, 0.05, { sides: 5, steps: 14 }), shade(YARN, 1.08), { ao: 0 })], along(2, thread, line.map((p) => p[2])));
  // All of it, once nothing holds it together.
  const tangle = Array.from({ length: 90 }, (_, i) => {
    const a = i * 0.71;
    const w = 0.5 + 0.34 * Math.sin(i * 0.43) + i * 0.003;
    return [Math.sin(a) * w + Math.sin(i * 0.19) * 0.25, 0.05 + (i % 4) * 0.045, Math.cos(a) * w + Math.cos(i * 0.13) * 0.2];
  });
  return [
    roll(rig, { body, wheel, r }),
    needles.map((j, i) => {
      const s = SIDES[i];
      return [
        pose(j, { wind: [-0.65, 0, s * 0.3], strike: [1.75, 0, s * 0.42, 0, 0, 0.35], crouch: [-0.3, 0, s * 0.55], fly: [-0.75, 0, s * 0.3], hit: [-0.3, 0, -s * 0.3], death: [0.2, 0, s * 0.55, 0, -0.2, s * 0.3] }),
        // Click, click.
        (a) => { j.rotation.z += s * Math.max(0, Math.sin(a.time * 6)) * 0.14 * a.calm; },
        inStep(j, [0, 0, s * 0.14], { twice: true }), above(j, [s * 0.68, 1.22, -0.31], 0.15),
      ];
    }),
    trail(thread, { sway: [0, 0.22, 0], speed: 2.2, whip: [0, 0.35, 0] }),
    stretch(wheel, { crouch: [0.06, -0.1], death: [-0.9, -0.9] }), pose(wheel, { death: [0, 0, 0, 0, -0.45] }),
    pose(face, { death: [0, 0, 0, 0, 0, -0.4, -1] }), eyes(rig, face, [0.19, 0, 0], { look: 'round', r: 0.12, color: '#fff3c9', socket: '#3a1c22', turn: 0.35, tilt: -0.45 }),
    remains(rig, [part(tube(tangle, 0.045, { sides: 4, steps: 110 }), (x, y, z) => tangled(0, x + z), { ao: 0.2 })], { from: 0.05, till: 0.7 }),
  ];
}, { size: 1, light: 1.1, rough: 0.95, height: 1.4 });

const VELVET = '#b5386a';

/** It has come down after every last act. It comes down after this one too. */
export const lastCurtain = creature((rig) => {
  const body = rig.joint(null, 0, 1.75, 0);
  const inside = rig.joint(body);
  // Hung over a rail like a tent, so that the light finds it from above: `u` from the gap in front to the middle of the back.
  const hang = (s, k, deep) => (u, v) => {
    const tie = Math.exp(-(((v - 0.52) / 0.2) ** 2));
    const open = (0.1 + 0.55 * Math.min(1, v * 1.5)) * (deep ? 1 : 0);
    const a = open + (Math.PI - open) * u;
    const fold = 1 + (Math.round(u * 12) % 2 ? deep : -deep) * (0.4 + v);
    return [s * Math.min(1, Math.sin(a) * 1.25) * (0.92 + v * 0.14 - tie * 0.14) * k * fold, -v * 1.7, Math.cos(a) * (0.09 + v * 0.62 - tie * 0.05) * k * fold];
  };
  const upper = (at, from, to) => (u, v) => at(u, from + (to - from) * v);
  // The dark of an empty stage.
  rig.put(inside, SIDES.map((s) => part(cloth(hang(s, 0.86, 0), 6, 3), '#160f26', { ao: 0 })));
  const drapes = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.5, 0, 0);
    const at = hang(s, 1, 0.07);
    const shifted = (u, v) => { const [x, y, z] = at(u, v); return [x - s * 0.5, y, z]; };
    rig.put(j, [
      part(cloth(upper(shifted, 0, 0.94), 12, 5), grade('#661c4c', VELVET, -1.5, -0.4), { ao: 0 }),
      part(cloth(upper(shifted, 0.94, 1.02), 12, 1), BRASS, { ao: 0 }),
      // Tied back at the side.
      part(tube([[s * 0.02, -0.8, 0.5], [s * 0.3, -0.9, 0.36], [s * 0.46, -0.86, 0]], 0.055, { sides: 5, steps: 4 }), BRASS),
      part(turned([[-0.4, 0.13], [-0.1, 0.08], [0.02, 0.1], [0.12, 0]], 6), BRASS, { p: [s * 0.4, -0.95, 0.42] }),
    ]);
    return j;
  });
  // The rail, longer than it needs to be, and the pelmet under it.
  const rail = rig.joint(body);
  rig.put(rail, [
    part(cyl(0.075, 0.075, 2.5, 7), BRASS, { p: [0, 0.05, 0], r: [0, 0, Math.PI / 2] }),
    ...SIDES.map((s) => part(dodeca(0.17), shade(BRASS, 1.1), { p: [s * 1.3, 0.05, 0] })),
    ...SIDES.flatMap((f) => [-0.72, -0.24, 0.24, 0.72].map((x, i) => part(plate([[-0.27, 0.1], [0.27, 0.1], [0.22, -0.2], [0, -0.34], [-0.22, -0.2]], 0.05), i % 2 ? '#d8628f' : '#c4467c', { p: [x, 0, f * 0.17], r: [f * -0.55, 0, 0] }))),
  ]);
  return [
    float(rig, { body, bob: 0.05, lean: 0.1, rear: 0.3, push: 0.3, sink: 0.12, fall: 'none' }),
    drapes.map((j, i) => {
      const s = SIDES[i];
      return [
        // Open for the blow, shut with it.
        pose(j, { wind: [0, 0, s * 0.42, s * 0.22, 0.1], strike: [-0.25, 0, -s * 0.16, -s * 0.1, 0, 0.1], draw: [0, 0, s * 0.6, s * 0.2, 0.36], loose: [0, 0, -s * 0.12, -s * 0.08], guard: [0, 0, -s * 0.16, -s * 0.1], death: [0, s * 0.35, 0, s * 0.1] }),
        swing(j, [0.03, 0, 0.03], 1.8, i), inStep(j, [0.12, 0, 0]),
      ];
    }),
    [...drapes, inside].map((j) => stretch(j, { draw: [0, -0.06], guard: [0.05, -0.12], strike: [0, -0.1], loose: [0, -0.12], death: [0.25, -0.88] })), stretch(inside, { strike: [-0.2], loose: [-0.15] }),
    pose(rail, { wind: [0, 0.2, 0, 0, 0.16], strike: [0, -0.2, 0, 0, -0.06, 0.1], draw: [0, 0, 0, 0, 0.35], loose: [0, 0, 0, 0, -0.1], death: [0.6, 0.45, 0.2, 0.15, 0.1, 0.25] }), swing(rail, [0, 0.03, 0.04], 1.4), inStep(rail, [0, 0, 0.06]),
    eyes(rig, inside, [0.17, -0.66, 0.41], { look: 'slit', r: 0.14, color: '#fff0b8', socket: '#160f26', turn: 0.1, tilt: -0.36 }),
  ];
}, { size: 1, light: 1.5, rough: 0.85, hardFloor: true, throws: { tint: '#ff8ac0', spark: '#fff0b8', size: 1, trail: 1, mouth: [1.2, 0.5] } });
