import { BufferAttribute, BufferGeometry } from 'three';
import {
  SIDES, TAU, arm, belly, coat, creature, disc, eyes, float, folds, fourLegs, glance, grade, hand, hull, ico, inStep, lit, manyLegs, octa, part, plate, pose, rough, shade, stretch, swing, taper, torus, trail, tube, turned,
} from './kit.js';

const BONE = belly('#a8703f', '#fbeccb', 0.05, 0.75);
const SKULL = '#f3e2bf';
const MOSS = '#6f8f45';

/** The side of a ball of radius r that looks along `way`: what the sun still finds of a moon. */
function phase(r, way, from) {
  const ball = ico(r, 3).attributes.position.array;
  const kept = [];
  for (let i = 0; i < ball.length; i += 9) {
    const middle = [0, 1, 2].map((k) => (ball[i + k] + ball[i + 3 + k] + ball[i + 6 + k]) / (3 * r));
    if (middle[0] * way[0] + middle[1] * way[1] + middle[2] * way[2] > from) kept.push(...ball.slice(i, i + 9));
  }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(kept), 3));
}

/**
 * When the moon fell, it fell on him. He has carried it in his antlers ever since and says what it would have said. He
 * strikes with it, too: a bow, and a long swing of the head.
 */
export const antlerPriest = creature((rig) => {
  const body = rig.joint(null, 0, 1.3, 0);
  const robe = rig.joint(body, 0, -1.16, 0);
  const chest = rig.joint(body, 0, 0.42, 0);
  const neck = rig.joint(chest, 0, 0.42, 0.16);
  const head = rig.joint(neck, 0, 0.16, 0.16);

  const cloth = grade('#1d3a3a', MOSS, 0, 1.75);
  rig.put(robe, [
    part(folds(9, [[1.72, 0.36], [1.2, 0.52], [0.6, 0.72], [0.05, 0.98]], 0.12), cloth, { ao: 0 }),
    part(folds(9, [[0.24, 0.9], [0.02, 1.02]], 0.11), '#d9b45c', { ao: 0.1 }),
    part(taper(0.3, 0.5, 1.5, 0.06, 0.06), '#142a30', { p: [0, 0.86, 0.68], r: [-0.27, 0, 0] }),
    // The moon as it used to be: full, half, nearly gone.
    ...[[1.3, 0.12, 0], [0.92, 0.15, 0.09], [0.5, 0.18, 0.16]].flatMap(([y, r, dark]) => {
      const z = 0.68 + (0.86 - y) * 0.277 + 0.05;
      return [part(plate(disc(r, 9), 0.03), SKULL, { p: [0, y, z], r: [-0.27, 0, 0], ao: 0 }), ...(dark ? [part(plate(disc(r * 1.02, 9), 0.03), '#142a30', { p: [dark, y + 0.02, z + 0.02], r: [-0.27, 0, 0], ao: 0 })] : [])];
    }),
  ]);
  // Last year's leaves for a mantle, in two rows.
  const leaf = (k) => [[0, 0.06], [-0.13, -0.1], [-0.17, -0.32], [0, -0.62], [0.17, -0.32], [0.13, -0.1]].map(([x, y]) => [x * k, y * k]);
  const leaves = (n, r, y, k, out, colors, turn) => Array.from({ length: n }, (_, i) => part(plate(leaf(k), 0.06), colors[i % colors.length], { r: [-out, 0, 0] })
    .translate(0, 0, r).rotateY(((i + turn) / n) * TAU).scale(1, 1, 0.88).translate(0, y, 0));
  rig.put(chest, [
    part(turned([[-0.4, 0.42], [0, 0.6], [0.3, 0.46], [0.46, 0.24]], 9), shade(MOSS, 0.6), { s: [1, 1, 0.85] }),
    ...leaves(11, 0.6, 0.14, 1.05, 0.62, ['#b5622f', '#d99a3e', '#8f9f48'], 0.5),
    ...leaves(9, 0.4, 0.36, 0.92, 0.95, ['#e0a94a', '#c4733a', '#a9b45a'], 0),
  ]);

  rig.span(neck, [0, -0.1, -0.08], head, [0, 0, -0.12], 0.2, 0.17, '#6a4a3a', { seg: 7 });
  rig.put(head, [
    part(hull([[-0.32, 0.08, 0.28, 0.24], [0.0, 0.1, 0.4, 0.3], [0.32, 0.02, 0.29, 0.23], [0.74, -0.08, 0.17, 0.15], [1.06, -0.12, 0.15, 0.11]], 9), coat('#a8845f', '#e0c79c', SKULL, -0.2, 0.25)),
    ...SIDES.map((s) => part(plate(disc(0.045, 6, 1.6), 0.04), '#3a2430', { p: [s * 0.07, -0.02, 1.0], r: [-1.1, 0, 0], ao: 0 })),
    ...SIDES.map((s) => part(taper(0.05, 0.16, 0.5, 0.04, 0.1), '#8a5f45', { p: [s * 0.44, 0.1, -0.2], r: [-0.4, 0, -s * 1.25] })),
  ]);
  const horn = (s, pts, r, steps) => part(tube(pts.map(([x, y, z]) => [s * x, y, z]), (t) => r * (1 - t * 0.75), { sides: 5, steps }), grade('#8a5a3a', '#fbeccb', 0.3, 1.5));
  rig.put(head, SIDES.flatMap((s) => [
    horn(s, [[0.12, 0.22, -0.1], [0.5, 0.5, -0.26], [0.82, 0.98, -0.32], [0.84, 1.5, -0.2], [0.62, 1.94, -0.02]], 0.12, 10),
    horn(s, [[0.24, 0.32, -0.14], [0.4, 0.42, 0.16], [0.4, 0.68, 0.42]], 0.075, 4),
    horn(s, [[0.68, 0.74, -0.3], [1.08, 0.82, -0.22], [1.32, 1.14, -0.1]], 0.08, 5),
    horn(s, [[0.84, 1.16, -0.3], [1.2, 1.34, -0.24], [1.34, 1.74, -0.12]], 0.075, 5),
    horn(s, [[0.8, 1.6, -0.18], [1.02, 1.82, -0.1], [1.02, 2.14, 0]], 0.06, 4),
  ]));

  const moon = rig.joint(head, 0, 1.12, -0.22);
  const way = [0.55, 0.5, 0.67];
  rig.put(moon, [
    part(rough(ico(0.6, 2), 0.012, 9), '#a59cab', { ao: 0 }),
    ...[[-0.8, 0.25, 0.45, 0.16], [-0.55, 0.75, -0.35, 0.13], [0.1, 0.5, -0.86, 0.2], [-0.62, 0.2, -0.7, 0.12], [-0.5, -0.35, 0.75, 0.1], [0.62, 0.2, -0.75, 0.11]].map(([x, y, z, r]) => {
      const n = Math.hypot(x, y, z);
      const g = part(plate(disc(r, 7), 0.05), '#766d86', { ao: 0 });
      return g.rotateX(-Math.asin(y / n)).rotateY(Math.atan2(x, z)).translate((x / n) * 0.585, (y / n) * 0.585, (z / n) * 0.585);
    }),
  ]);
  rig.shine(moon, [lit(phase(0.622, way, 0.3), '#ffeeb0')]);
  rig.put(moon, [
    // Where it broke.
    part(tube([[0.02, 0.62, 0.12], [0.16, 0.5, 0.4], [0.1, 0.36, 0.54], [0.28, 0.18, 0.56], [0.26, -0.06, 0.6]], 0.03, { sides: 4, steps: 8 }), '#7a5a3a', { ao: 0 }),
    ...[[0.36, 0.42, 0.34, 0.1], [0.52, 0.08, 0.36, 0.075]].map(([x, y, z, r]) => {
      const n = Math.hypot(x, y, z);
      return part(plate(disc(r, 7), 0.05), '#d9b45c', { ao: 0 }).rotateX(-Math.asin(y / n)).rotateY(Math.atan2(x, z)).translate((x / n) * 0.61, (y / n) * 0.61, (z / n) * 0.61);
    }),
  ]);

  const hands = SIDES.map((s) => {
    const { hand: palm } = arm(rig, { s, from: chest, shoulder: [0.42, 0.1, 0.08], hand: [0.56, -0.36, 0.62], r: [0.17, 0.2, 0.24], color: MOSS, sleeve: shade(MOSS, 0.75), bend: [0.26, -0.14, -0.08] });
    rig.put(palm, [part(torus(0.22, 0.05, 8), '#d9b45c', { r: [0.2, 0, 0] }), ...hand(s, SKULL, { r: 0.15, long: 1.5, curl: 0.5 }).map((g) => g.translate(0, 0, 0.12))]);
    return palm;
  });
  return [
    float(rig, { body, bob: 0.05, lean: 0.06, rear: 0.1, push: 0.26, sink: 0.1, fall: 'none' }),
    stretch(robe, { draw: [0.1, 0], rise: [0.06, 0], burst: [0.06, -0.05], death: [0.35, -0.86] }), inStep(robe, [0.03, 0.08, 0]), pose(robe, { go: [0.04], death: [0, 0, 0, 0, -0.05] }),
    pose(chest, { wind: [-0.2, 0.35], strike: [0.35, -0.5], draw: [-0.25], loose: [0.3], hit: [-0.2], death: [0.4, 0.3, 0, 0, -1.12, 0.1] }), swing(chest, [0.02, 0, 0, 0, 0.02], 1.6),
    pose(neck, { rest: [-0.1], wind: [-0.4, 0.5, 0.25], strike: [1.05, -0.6, -0.2, 0, -0.1, 0.25], draw: [-0.35, 0, 0, 0, 0.12], loose: [0.55], hit: [-0.3], guard: [0.6], death: [0.35, 0.5, 0.3] }), inStep(neck, [0.04, 0, 0.04], { lag: 1 }), glance(neck, { wide: 0.22, speed: 0.5 }),
    pose(head, { rest: [-0.12], strike: [0.2], death: [0.2, 0.2, 0.3] }),
    // The moon rises for a spell. When he falls, it falls a second time.
    pose(moon, { draw: [0, 0, 0, 0, 0.5, 0.1, 0.2], loose: [0, 0, 0, 0, 0.15, 0.25, 0.1], hit: [0, 0, 0.3, 0, 0.1], death: [2.4, 0.4, 1.2, 0.5, 0.45, 0.9] }), swing(moon, [0.05, 0.3, 0.06], 0.8),
    hands.map((j, i) => {
      const s = SIDES[i];
      return [pose(j, { wind: [0, 0, 0, s * 0.2, 0.2, -0.2], strike: [0.4, 0, 0, s * 0.1, -0.1, -0.5], draw: [-0.9, 0, 0, s * 0.4, 1.15, -0.25], loose: [0.5, 0, 0, s * 0.35, 0.35, 0.35], guard: [-0.4, 0, 0, -s * 0.3, 0.4], death: [0.4, 0, 0, s * 0.3, -0.1, 0.1] }), swing(j, [0.06, 0, 0, 0, 0.04], 1.4, i * 1.5)];
    }),
    eyes(rig, head, [0.24, 0.22, 0.24], { look: 'angry', r: 0.11, color: '#ffe48a', socket: '#3a2430', turn: 0.5, tilt: -0.95 }),
  ];
}, { size: 1, light: 1.05, rough: 0.85, throws: { tint: '#ffe9a0', spark: '#fff8dc', size: 1.1, trail: 2, mouth: [2.8, 0.6] } });

/** Lives under the altar. Its antlers are its own; the moon on its back is all that is left of the one in the sky. */
export const altarHare = creature((rig) => {
  const body = rig.joint(null, 0, 0.5, -0.22);
  const chest = rig.joint(body, 0, 0.0, 0.42);
  const head = rig.joint(chest, 0, 0.26, 0.26);
  const fur = coat('#fff6e6', '#ecd2ae', '#b87a50', -0.18, 0.34);
  const cream = '#fff4e0';

  rig.put(body, [
    part(hull([[-0.42, 0.02, 0.12, 0.14], [-0.22, 0.06, 0.32, 0.32], [0.08, 0.08, 0.34, 0.32], [0.4, 0.03, 0.22, 0.24]], 9), fur),
    part(rough(ico(0.17, 0), 0.02, 3), cream, { p: [0, 0.14, -0.5] }),
    ...SIDES.map((s) => part(rough(ico(0.25, 1), 0.02, 5), fur, { p: [s * 0.25, -0.06, -0.1], s: [0.62, 1.05, 1.2] })),
  ]);
  // The moon, half sunk into its back.
  rig.shine(body, [lit(torus(0.2, 0.055, 9, Math.PI * 1.25), '#ffe9a8', { p: [0, 0.44, -0.04], r: [Math.PI / 2 - 0.2, 0, 2.2] })]);
  rig.put(chest, [
    part(hull([[-0.24, 0.02, 0.2, 0.22], [0.06, 0.05, 0.25, 0.27], [0.26, 0.14, 0.14, 0.17]], 8), fur),
    part(rough(ico(0.19, 0), 0.02, 9), cream, { p: [0, -0.04, 0.22], s: [1, 1.1, 0.7] }),
  ]);
  rig.put(head, [
    part(hull([[-0.16, 0.06, 0.13, 0.14], [0.02, 0.08, 0.19, 0.18], [0.2, 0.02, 0.12, 0.12], [0.3, 0, 0.05, 0.05]], 8), coat(cream, '#ecd2ae', '#b87a50', -0.05, 0.26)),
    part(octa(0.045), '#c2616a', { p: [0, 0.03, 0.3] }),
    ...SIDES.flatMap((s) => [[[0, 0, 0], [0.1, 0.2, -0.04], [0.22, 0.38, 0.02], [0.24, 0.58, 0.12]], [[0.09, 0.18, -0.03], [0.05, 0.3, 0.1], [0.07, 0.4, 0.17]], [[0.2, 0.35, 0.01], [0.33, 0.44, -0.02], [0.38, 0.56, 0.02]]]
      .map((pts, i) => part(tube(pts.map(([x, y, z]) => [s * (x + 0.07), y + 0.2, z + 0.02]), (t) => (i ? 0.03 : 0.045) * (1 - t * 0.75), { sides: 5, steps: i ? 3 : 6 }), (x, y) => BONE(x, y, y - 0.05)))),
  ]);
  const ears = SIDES.map((s) => {
    const ear = rig.joint(head, s * 0.1, 0.17, -0.1);
    const leaf = [[-0.05, 0], [0.05, 0], [0.105, 0.28], [0.07, 0.5], [0, 0.62], [-0.07, 0.5], [-0.105, 0.28]];
    const lie = { r: [-1.05, s * 0.35, -s * 0.22] };
    rig.put(ear, [part(plate(leaf, 0.05), '#b87a50', lie), part(plate(leaf.map(([x, y]) => [x * 0.6, y * 0.86 + 0.03]), 0.07), '#e59a94', lie)]);
    return ear;
  });
  const paw = (s, front) => part(taper(0.1, 0.13, 0.09, front > 0 ? 0.16 : 0.3, front > 0 ? 0.2 : 0.4), cream, { p: [0, 0.045, front > 0 ? 0.03 : 0.09] });
  return [
    fourLegs(rig, {
      body, chest, gait: 'bound', step: 0.55, bob: 0.26, lift: 0.2, arch: 0.45, rear: 0.5, shoe: paw, leg: [0.09, 0.06, 0.05], color: '#d9b48c', shin: cream,
      front: { hip: [0.13, -0.06, 0.06], foot: [0.15, 0.3] }, back: { hip: [0.22, -0.12, -0.02], foot: [0.27, -0.26] }, bend: [0.03, 0, 0.12, -1],
    }),
    glance(head, { wide: 0.5, jerky: true }), swing(head, [0.05], 9),
    pose(head, { wind: [-0.35, 0, 0, 0, 0.05, -0.05], strike: [0.75, 0, 0, 0, -0.08, 0.1], fly: [-0.1] }),
    // Alert it lifts them; in full flight they lie flat.
    ears.map((ear, i) => [pose(ear, { wind: [0.75, 0, (i - 0.5) * 0.5], strike: [-0.3], draw: [0.7, 0, (i - 0.5) * 0.9], guard: [-0.4], go: [-0.2], death: [-0.3] }), inStep(ear, [0.25], { twice: true, lag: 1 }), swing(ear, [0.06, 0, 0.05], 1.3, i * 2)]),
    eyes(rig, head, [0.155, 0.1, 0.12], { r: 0.05, color: '#ffd98a', turn: 1.05 }),
  ];
}, { size: 1.05, light: 1.25 });

/** Shed antlers, tied up with red cord and left on the altar. Nobody came to take them. */
export const antlerOffering = creature((rig) => {
  const body = rig.joint(null, 0, 0.72, 0);
  const horn = (pts, r, steps = 5) => part(tube(pts, (t) => r * (1 - t * 0.8), { sides: 5, steps }), (x, y, z) => BONE(x, y, Math.hypot(x, z)));
  // Six antlers lean on each other, crowns outwards.
  const crown = rig.joint(body, 0, 0.06, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const [k, up] = [i % 2 ? 1 : 0.8, i % 2 ? 0 : 0.16];
    const at = (r, y, side = 0) => [Math.sin(a + side) * r * k, y * k + up, Math.cos(a + side) * r * k];
    rig.put(crown, [
      horn([at(0.05, -0.12), at(0.32, 0.1), at(0.6, 0.38, 0.12), at(0.62, 0.8, 0.3)], 0.075, 6),
      horn([at(0.3, 0.08), at(0.46, 0.18, -0.35), at(0.62, 0.36, -0.42)], 0.05, 3),
      horn([at(0.52, 0.3, 0.1), at(0.76, 0.36, 0.3), at(0.92, 0.54, 0.36)], 0.045, 3),
    ]);
  }
  rig.put(body, [
    part(rough(ico(0.3, 1), 0.04, 4), '#6a4a3a', { s: [1, 0.8, 1] }),
    ...[0.1, -0.02].map((y, i) => part(torus(0.31, 0.05, 11), '#c23a3f', { p: [0, y, 0], r: [Math.PI / 2 + (i ? 0.2 : -0.2), 0, 0] })),
    part(turned([[0, 0.11], [0.26, 0.09], [0.27, 0]], 7), '#f7ead0', { p: [0, 0.22, 0] }),
  ]);
  const flame = rig.joint(body, 0, 0.48, 0);
  rig.shine(flame, [lit(turned([[0, 0], [0.09, 0.075], [0.3, 0]], 5), '#ffc45a')]);
  // The ends of the cord.
  const cords = SIDES.map((s) => [0, 1].reduce((list, i) => [...list, rig.joint(list[0] ?? body, i ? 0 : s * 0.12, i ? -0.2 : -0.02, i ? 0.03 : 0.31)], []));
  for (const [i, pair] of cords.entries()) for (const [n, j] of pair.entries()) rig.put(j, [part(plate([[-0.035, 0], [0.035, 0], [0.06, -0.21], [n ? 0 : -0.06, n ? -0.15 : -0.21], [-0.06, -0.21]], 0.03), i ? '#d8484a' : '#b0323a', { p: [0, 0, 0] })]);
  return [
    manyLegs(rig, { body, ring: 6, hip: [0.18, -0.1], foot: 0.56, leg: [0.07, 0.055, 0.015], color: '#d9b98c', shin: '#f3e6c8', bend: [0.14, 0.24, 0], lift: 0.16, step: 0.36, rear: 0.35, fall: 'side', sink: 0.2 }),
    // It turns its crown like a wheel of blades, and throws its points with a jerk.
    pose(crown, { wind: [0, -1.1, 0, 0, 0.04, 0, 0.05], strike: [0, 1.6, 0, 0, -0.04, 0, 0.12], draw: [0, -0.5, 0, 0, -0.1, 0, -0.22], loose: [0, 0.4, 0, 0, 0.1, 0, 0.3], death: [0, 0.6, 0.2] }),
    swing(crown, [0.02, 0.05, 0.02], 1.4), inStep(crown, [0.05, 0, 0.05]),
    pose(flame, { tense: [0, 0, 0, 0, 0, 0, 0.7], go: [-0.5], death: [0, 0, 0, 0, 0, 0, -1] }), swing(flame, [0.12, 0, 0.1], 7),
    cords.map((pair, i) => trail(pair, { sway: [0.12, 0, 0.12], speed: 2 + i * 0.3, drag: -0.3, whip: [-0.5, 0, 0] })),
  ];
}, { size: 1.05, light: 1.7 });
