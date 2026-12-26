import {
  FLAT, SIDES, TAU, along, box, coat, cone, creature, cyl, disc, eyes, glance, grade, hand, hull, ico, inStep, lit, manyLegs, part, plate, pose, remains, shade, slab, spray, stretch, swing, taper, torus, tube, turned, twoLegs,
} from './kit.js';

const BRASS = '#eeb044';
const COPPER = '#b9643a';
const DROWNED = '#c9d8c4';
const COLD = '#8ff4ff';
const SLEEVES = ['#b04a3c', '#c99a4a', '#5c7d50', '#76609a', '#ddd0b4', '#54789f'];

/** Everyone who carried it went into the water with it in the end. None of them has let go. */
export const lastLantern = creature((rig) => {
  const body = rig.joint(null, 0, 1.75, 0);
  const lamp = rig.joint(body, 0, 0, 0);
  const post = (w, r, y) => [Math.sin(w) * r, y, Math.cos(w) * r];
  rig.put(lamp, [
    part(turned([[-0.62, 0.12], [-0.52, 0.42], [-0.36, 0.5], [-0.3, 0.82], [-0.16, 0.86], [-0.12, 0.74]], 8), grade(shade(COPPER, 0.6), BRASS, -0.6, -0.14)),
    ...Array.from({ length: 8 }, (_, i) => part(tube([post((i / 8) * TAU + 0.39, 0.72, -0.16), post((i / 8) * TAU + 0.39, 0.82, 0.3), post((i / 8) * TAU + 0.39, 0.7, 0.78)], 0.045, { sides: 4, steps: 4 }), COPPER)),
    part(torus(0.72, 0.075, 8), BRASS, { p: [0, 0.8, 0], r: [Math.PI / 2, 0, 0] }),
  ]);
  const flame = rig.joint(lamp, 0, -0.14, 0);
  rig.shine(flame, [lit(turned([[0, 0.34], [0.22, 0.6], [0.5, 0.62], [0.78, 0.46], [1.12, 0.16], [1.34, 0]], 8), grade('#2b9cc9', '#a8f4ff', 0, 1.3))]);
  rig.put(flame, [
    ...SIDES.map((s) => part(plate([[-0.15, 0.13], [0.0, 0.19], [0.13, 0.06], [0.1, -0.17], [-0.07, -0.2]].map(([x, y]) => [-x * s, y]), 0.04), '#173048', { p: [s * 0.25, 0.58, 0.58], r: [-0.14, s * 0.38, 0], ao: 0 })),
    part(plate([[-0.13, 0.05], [0.13, 0.05], [0.1, -0.16], [0, -0.22], [-0.1, -0.16]], 0.04), '#173048', { p: [0, 0.27, 0.62], r: [0.1, 0, 0], ao: 0 }),
  ]);
  const lid = rig.joint(lamp, 0, 0.84, -0.3);
  rig.put(lid, [
    part(turned([[0, 0.82], [0.08, 0.8], [0.3, 0.46], [0.44, 0.32], [0.52, 0.37], [0.58, 0.33], [0.68, 0.12]], 8), grade(COPPER, '#ffcf6a', -0.05, 0.6), { p: [0, 0, 0.3] }),
    part(torus(0.27, 0.06, 10), BRASS, { p: [0, 0.9, 0.3] }),
    ...Array.from({ length: 8 }, (_, i) => part(ico(0.09, 0), BRASS, { p: [Math.sin((i / 8) * TAU) * 0.82, 0.02, 0.3 + Math.cos((i / 8) * TAU) * 0.82] })),
  ]);

  // The arms. Each came in a coat of its own.
  const first = rig.joints.length;
  let made = 0;
  const palm = () => {
    const i = made++;
    const w = ((i + 0.5) / 6) * TAU;
    return [
      ...hand(1, DROWNED, { r: 0.24, fingers: 4, long: 1.05, curl: -0.25 }).map((g) => g.rotateY(w).translate(0, 0.17, 0)),
      part(turned([[0.2, 0.15], [0.42, 0.17]], 7), DROWNED),
    ];
  };
  const HIP = [0.6, -0.32];
  const walk = manyLegs(rig, { body, ring: 6, hip: HIP, foot: 1.42, shoe: palm, bend: [0.42, 0.62, 0], step: 0.8, lift: 0.3, bob: 0.05, rear: 0.24, push: 0.34, sink: 0.4, fall: 'side' });
  const arms = SLEEVES.map((color, i) => {
    const [foot, elbow] = rig.joints.slice(first + i * 2);
    const w = ((i + 0.5) / 6) * TAU;
    rig.span(body, [Math.sin(w) * HIP[0], HIP[1], Math.cos(w) * HIP[0]], elbow, [0, 0, 0], 0.2, 0.19, shade(color, 0.8), { seg: 6 });
    rig.put(elbow, [part(ico(0.21, 0), color)]);
    rig.span(elbow, [0, 0, 0], foot, [0, 0.62, 0], 0.2, 0.26, color, { seg: 7 });
    rig.span(elbow, [0, 0, 0], foot, [0, 0.3, 0], 0.11, 0.13, DROWNED, { seg: 6 });
    return [foot, elbow];
  });
  // It rolls onto its left side, and the hands there come to lie under it.
  rig.late.push((a) => arms.slice(3).forEach(([foot, elbow], i) => {
    const k = Math.min(1, a.death * 1.8);
    foot.position.y += k * (i === 1 ? 0.46 : 0.34);
    elbow.position.y += k * 0.2;
  }));
  const [right, left] = [arms[0][0], arms[5][0]];
  return [
    walk, pose(body, { death: [0, 0, 0, 0, -0.55] }),
    [[right, 1], [left, -1]].map(([j, s]) => pose(j, { wind: [-0.7, 0, 0, s * 0.35, 1.7, -0.3], strike: [0.35, 0, 0, -s * 0.35, 0.25, 0.95], draw: [-1.1, 0, 0, s * 0.5, 2.1, -0.35], loose: [0.1, 0, 0, s * 0.6, 0.9, 0.5], rise: 0, slam: 0, guard: [-0.6, 0, 0, -s * 0.3, 1.5, -0.1], hit: [-0.4, 0, 0, s * 0.3, 0.7] })),
    pose(lamp, { rest: [-0.46], wind: [0.05], strike: [0.6, 0, 0, 0, -0.2, 0.2], draw: [0.05, 0, 0, 0, -0.1], loose: [0.1, 0, 0, 0, 0.15], hit: [-0.1, 0, 0.25], death: [0.2, 0.4] }), swing(lamp, [0.05, 0, 0.07], 1.5), inStep(lamp, [0.08, 0, 0.12], { lag: 0.6 }), glance(lamp, { wide: 0.5, speed: 0.6 }),
    stretch(flame, { draw: [0.1, 0.5], loose: [0.3, 0.9], wind: [0, 0.3], strike: [0.2, 0.25], guard: [-0.2, -0.3], hit: [-0.2, -0.2], death: [-0.9, -0.9] }), (a) => { flame.scale.y *= 1 + Math.sin(a.time * 7) * 0.05 * a.live; },
    // The lid lifts at the back.
    pose(lid, { draw: [-0.95, 0, 0, 0, 0.25, -0.1], loose: [-1.35, 0, 0, 0, 0.35, -0.2], wind: [-0.2], strike: [-0.4], hit: [-0.4], death: [-1.2, 0, 0.4, 0, 0.3, -0.2] }), swing(lid, [0.03], 4.2),
  ];
}, { size: 1.12, light: 1.05, rough: 0.45, metal: 0.3, throws: { tint: COLD, spark: '#e8ffff', size: 1.1, trail: 3, mouth: [2.4, 0.6] } });

const OILSKIN = '#e6ab2c';
const RUBBER = '#c2442e';
const POND = '#2f8f8c';
const FOAM = '#bfeadd';

/** Went in after a light, up to the waist and then further. The light is still in there. So are the eyes. */
export const emptyWaders = creature((rig) => {
  const body = rig.joint(null, 0, 1.34, 0);
  const cloth = grade(shade(OILSKIN, 0.42), OILSKIN, -0.3, 0.75);
  const OVAL = [1.12, 1, 0.9];
  // Cut low in front, and the back stands up behind.
  const CUT = 0.36;
  const sack = turned([[-0.26, 0.2], [-0.16, 0.44], [0.06, 0.54], [0.2, 0.47], [0.36, 0.55], [0.52, 0.52], [0.86, 0.6], [0.86, 0.54], [0.5, 0.47]], 11);
  const at = sack.attributes.position;
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) - at.getZ(i) * CUT * Math.min(1, Math.max(0, (at.getY(i) - 0.45) / 0.4)));
  rig.put(body, [
    part(sack, cloth, { s: OVAL }),
    part(torus(0.6, 0.07, 13), '#fbd676', { p: [0, 0.87, 0], r: [Math.PI / 2 + Math.atan(CUT), 0, 0], s: [OVAL[0], OVAL[2] * 1.05, 1] }),
    part(plate(disc(0.5, 11), 0.02), '#5a3a22', { p: [0, 0.5, 0], r: FLAT, s: [OVAL[0], OVAL[2], 1], ao: 0 }),
    // A pocket on the chest with somebody's supper in it, and a patch behind.
    part(box(0.44, 0.32, 0.09), shade(OILSKIN, 0.72), { p: [0, 0.26, 0.48], r: [-0.12, 0, 0] }),
    part(slab([[-0.05, -0.2], [0.06, -0.2], [0.09, 0.1], [0.25, 0.36], [0.03, 0.27], [-0.18, 0.4], [-0.09, 0.1]], 0.09, 0.02), '#d8e6ea', { p: [0.05, 0.46, 0.55], r: [-0.1, 0, -0.25] }),
    part(box(0.36, 0.34, 0.06), '#5f86a8', { p: [-0.18, 0.1, -0.49], r: [0.02, 0.3, 0.14] }),
  ]);

  const water = rig.joint(body, 0, 0.62, 0);
  const pond = (k, y, color) => part(plate(disc(0.53 * k, 12), 0.03), color, { p: [0, y, 0], r: FLAT, s: [OVAL[0], OVAL[2], 1], ao: 0 });
  rig.put(water, [pond(1, 0, FOAM), pond(0.9, 0.014, POND)]);
  rig.shine(water, [lit(plate(disc(0.22, 9), 0.03), '#a6ffc4', { p: [0.02, 0.035, -0.2], r: FLAT, s: [1.25, 0.85, 1] })]);
  const looks = SIDES.map((s) => {
    const j = rig.joint(water, s * 0.235, 0.13, 0.16);
    rig.put(j, [
      part(ico(0.2, 1), '#fff6e2', { ao: 0 }),
      part(plate(disc(0.115, 7), 0.03), '#2f6b4c', { p: [s * 0.015, 0.105, 0.165], r: [-0.55, s * 0.1, 0], ao: 0 }),
      part(plate(disc(0.065, 6), 0.03), '#1d1626', { p: [s * 0.018, 0.118, 0.182], r: [-0.55, s * 0.1, 0], ao: 0 }),
    ]);
    return j;
  });

  // The braces have slipped off the shoulders that are no longer there.
  const braces = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.5, 0.8, 0);
    rig.put(j, [
      part(tube([[-s * 0.14, -0.1, 0.44], [s * 0.08, -0.36, 0.36], [s * 0.26, -0.72, 0.14], [s * 0.28, -0.76, -0.12], [s * 0.1, -0.3, -0.36], [-s * 0.16, 0.14, -0.46]], 0.075, { sides: 4, steps: 12, squash: 0.55 }), RUBBER),
      ...[[-0.14, -0.12, 0.47], [-0.16, 0.14, -0.49]].map(([x, y, z]) => part(box(0.2, 0.2, 0.08), '#ffe9a0', { p: [s * x, y, z] })),
    ]);
    return j;
  });

  const boot = (s) => [
    part(hull([[-0.24, 0.15, 0.17, 0.15], [0.0, 0.17, 0.2, 0.17], [0.26, 0.15, 0.23, 0.15], [0.46, 0.11, 0.16, 0.1]], 8, 0.7), RUBBER, { r: [0, s * 0.42, 0] }),
    part(turned([[0.1, 0.19], [0.36, 0.235], [0.38, 0.3], [0.5, 0.3]], 9), grade(RUBBER, '#ef7a55', 0.3, 0.42)),
    part(box(0.36, 0.09, 0.66), '#3a2436', { p: [s * 0.02, 0.045, 0.08], r: [0, s * 0.42, 0] }),
  ];
  const drop = (i) => { const w = i * 2.4; const r = 0.25 + (i % 3) * 0.2; return part(turned([[-0.1, 0], [-0.02, 0.1], [0.17, 0]], 5), i % 2 ? POND : FOAM, { p: [Math.sin(w) * r, 0.5 - r * 0.35 + (i % 2) * 0.25, Math.cos(w) * r] }); };
  const pool = (k, y, color) => part(plate([[-0.95, 0.25], [-0.55, 0.8], [0.15, 0.68], [0.7, 0.9], [1.05, 0.2], [0.8, -0.55], [0.15, -0.72], [-0.65, -0.65]].map(([x, z]) => [x * k, z * k]), 0.03), color, { p: [0, y, 0.6], r: FLAT, ao: 0 });
  const first = rig.joints.length;
  const walk = twoLegs(rig, { body, hip: [0.26, -0.02, 0], foot: [0.44, 0.06], leg: [0.32, 0.26, 0.23], color: shade(OILSKIN, 0.62), shin: shade(OILSKIN, 0.85), shoe: boot, step: 0.6, lift: 0.26, bob: 0.1, roll: 0.16, bend: [0.07, 0, 0.14], rear: 0.3, push: 0.24, sink: 0.34, fall: 'front' });
  // Lying on its front it points its toes.
  const [right, , left] = rig.joints.slice(first);
  rig.late.push((a) => [right, left].forEach((foot) => { foot.rotateX(a.death * 1.2); foot.position.y += a.death * 0.2; }));
  return [
    walk,
    stretch(body, { rise: [-0.1, 0.24], slam: [0.2, -0.26], draw: [0.26, -0.34], loose: [-0.12, 0.36], crouch: [0.14, -0.18], fly: [-0.06, 0.16], guard: [0.12, -0.16] }),
    pose(body, { slam: [0, 0, 0, 0, -0.3], draw: [0, 0, 0, 0, -0.36], loose: [0, 0, 0, 0, 0.16], death: [0, 0.35] }),
    (a) => { body.scale.z *= 1 - a.death * 0.45; body.scale.x *= 1 + a.death * 0.15; },
    // It stays level and slops over.
    (a) => { water.rotation.x -= body.rotation.x * 0.7; water.rotation.z -= body.rotation.z * 0.8; }, inStep(water, [0.12, 0, 0, 0, 0.03], { twice: true, lag: 1 }), swing(water, [0.03, 0, 0.04], 1.7),
    (a) => { water.position.y -= Math.min(1, a.death * 3) * 0.25; },
    looks.map((j, i) => [
      swing(j, [0, 0, 0, 0, 0.035], 2.3, i * 1.9), inStep(j, [0, 0, 0, 0, 0.05], { twice: true, lag: i * 1.5 }), glance(j, { wide: 0.9, speed: 0.8 }),
      pose(j, { wind: [0, 0, 0, 0, 0.1], rise: [0, 0, 0, 0, 0.16], slam: [0, 0, 0, 0, -0.06], draw: [0, 0, 0, 0, -0.14], loose: [0, 0, 0, 0, 0.45], hit: [0.5, SIDES[i] * 1.2, 0, 0, 0.14], death: [-1.2, 0, 0, SIDES[i] * 0.2, 1.0 + i * 0.3, 0.1] }),
    ]),
    braces.map((j, i) => [pose(j, { rise: [0, 0, SIDES[i] * -0.1], slam: [0, 0, SIDES[i] * 0.5], fly: [0, 0, SIDES[i] * 0.6], loose: [0, 0, SIDES[i] * 0.4], hit: [-0.3, 0, SIDES[i] * 0.3], death: [0, 0, SIDES[i] * 0.45] }), swing(j, [0.03, 0, 0.05], 2.1, i), inStep(j, [0.06, 0, 0.1], { lag: 0.8 })]),
    spray(rig, Array.from({ length: 9 }, (_, i) => drop(i)), { at: [0, 1.95, 0.1], to: [0, 0.5, 0.1], heavy: true }),
    remains(rig, [pool(1.25, 0.02, FOAM), pool(1.13, 0.035, POND)], { at: [0, 0.95], from: 0.12, till: 0.65 }),
  ];
}, { size: 0.98, light: 1.1, rough: 0.55, throws: { tint: POND, spark: FOAM, size: 1.1, trail: 2, mouth: [1.8, 0.4], lands: 'splash' } });

const PLUME = '#f4efe2';
const SLATE = '#56688f';
const HORN = '#ff8a2a';

/** Stood in the water and swallowed the lights as they went by. The last one was too big, and has not gone down. */
export const lampHeron = creature((rig) => {
  const body = rig.joint(null, 0, 1.12, -0.1);
  rig.put(body, [
    part(hull([[-0.72, 0.06, 0.16, 0.14], [-0.36, 0.04, 0.35, 0.3], [0.05, 0.04, 0.4, 0.36], [0.36, 0.14, 0.28, 0.28], [0.52, 0.24, 0.14, 0.15]], 9), coat('#b9bccb', PLUME, PLUME, -0.25, 0.35)),
    ...[-0.16, 0, 0.16].map((x) => part(slab([[-0.09, 0], [0.09, 0], [0.11, 0.42], [0, 0.6], [-0.11, 0.42]], 0.05, 0.015), x ? SLATE : shade(SLATE, 0.7), { p: [x, 0.12 - Math.abs(x) * 0.3, -0.58], r: [-1.75, 0, x * 1.4] })),
  ]);
  const wings = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.3, 0.24, 0.24);
    rig.put(j, [
      part(hull([[-0.98, -0.18, 0.02, 0.05], [-0.62, -0.1, 0.09, 0.19], [-0.15, -0.04, 0.13, 0.28], [0.1, 0, 0.1, 0.16]], 7), coat(shade(SLATE, 0.6), SLATE, shade(SLATE, 1.7), -0.3, 0.2), { p: [s * 0.08, 0, 0], r: [0, 0, s * 0.35] }),
      ...[0, 1, 2].map((i) => part(taper(0.12, 0.03, 0.42, 0.05, 0.03), i % 2 ? '#2f3856' : shade(SLATE, 0.7), { p: [s * (0.12 - i * 0.03), -0.22 + i * 0.05, -0.74 - i * 0.07], r: [-1.75, 0, 0] })),
    ]);
    return j;
  });

  const line = [[0, 0.14, 0.4], [0, 0.44, 0.74], [0, 0.96, 0.68], [0, 1.48, 0.42], [0, 1.86, 0.6]];
  const neck = line.reduce((list, p, i) => [...list, rig.joint(list[i - 1] ?? body, ...p.map((n, k) => n - (line[i - 1]?.[k] ?? 0)))], []);
  rig.soft(body, [part(tube(line, (t) => 0.2 - t * 0.075, { sides: 8, steps: 16 }), grade('#d5d3da', PLUME, 0.2, 1.2), { ao: 0 })], along(1, neck, line.map((p) => p[1])));
  const head = neck[4];
  rig.put(head, [
    part(hull([[-0.26, 0.04, 0.12, 0.1], [-0.08, 0.06, 0.2, 0.18], [0.12, 0.03, 0.17, 0.15], [0.26, -0.01, 0.1, 0.09]], 8), PLUME),
    part(hull([[0.18, -0.01, 0.11, 0.09], [0.6, -0.05, 0.075, 0.06], [1.12, -0.1, 0.015, 0.015]], 6), grade(shade(HORN, 0.8), HORN, -0.1, 0.02)),
    // The black brow and the long feathers behind it.
    ...SIDES.map((s) => part(tube([[s * 0.1, 0.13, 0.2], [s * 0.15, 0.18, -0.04], [s * 0.12, 0.2, -0.4], [s * 0.16, 0.06, -0.86]], (t) => 0.075 - t * 0.055, { sides: 5, steps: 8 }), '#2b2f4e')),
  ]);

  // The lantern in its throat.
  const lamp = rig.joint(body, 0, 0.96, 0.68);
  rig.shine(lamp, [lit(turned([[-0.2, 0.14], [-0.12, 0.24], [0.12, 0.24], [0.2, 0.14]], 8), '#ffb33c')]);
  rig.put(lamp, [
    part(turned([[-0.27, 0.13], [-0.2, 0.22], [-0.15, 0.19]], 8), '#3c3350'), part(turned([[0.15, 0.19], [0.2, 0.22], [0.3, 0.12]], 8), '#3c3350'),
    ...[0, 1, 2, 3, 4].map((i) => { const w = (i / 5) * TAU + 0.3; return part(cyl(0.025, 0.025, 0.36, 4), '#3c3350', { p: [Math.sin(w) * 0.25, 0, Math.cos(w) * 0.25] }); }),
  ]);
  /** It sits `k` neck joints up from the breast. */
  const swallow = (a) => {
    const k = Math.min(4, Math.max(0.4, 1.9 + Math.sin(a.time * 1.3) * 0.25 * a.calm - a.draw * 1.4 + a.loose * 2.1 + a.death * 2.1));
    const at = neck[0].position.clone();
    const turn = neck[0].quaternion.clone();
    for (let i = 1; i <= Math.ceil(k); i++) {
      at.addScaledVector(neck[i].position.clone().applyQuaternion(turn), Math.min(1, k - i + 1));
      turn.slerp(turn.clone().multiply(neck[i].quaternion), Math.min(1, k - i + 1));
    }
    lamp.position.copy(at);
    lamp.quaternion.copy(turn);
  };

  const foot = () => [-0.55, 0, 0.55, Math.PI].map((w) => part(cone(0.055, w > 3 ? 0.2 : 0.38, 4), HORN, { p: [Math.sin(w) * (w > 3 ? 0.09 : 0.17), 0.05, Math.cos(w) * (w > 3 ? 0.09 : 0.17)], r: [Math.PI / 2, 0, -w], ao: 0 }));
  return [
    twoLegs(rig, { body, hip: [0.2, -0.2, 0], foot: [0.25, 0.12], leg: [0.095, 0.06, 0.055], color: '#c96a2a', shin: HORN, shoe: foot, step: 0.8, lift: 0.4, bob: 0.06, roll: 0.05, bend: [0.02, 0, -0.26], rear: 0.32, push: 0.3, sink: 0.35, fall: 'side' }),
    pose(neck[0], { wind: [-0.35], strike: [0.5], draw: [-0.2], loose: [0.25], go: [0.1], guard: [-0.4], death: [0.3] }),
    pose(neck[1], { wind: [-0.5], strike: [0.75], draw: [-0.25], loose: [0.3], guard: [-0.4], hit: [-0.4], death: [0.3] }),
    pose(neck[2], { wind: [-0.25], strike: [0.35], draw: [-0.1], loose: [0.25], guard: [0.5], hit: [-0.3], death: [0.2, 0, 0.3] }),
    pose(neck[3], { wind: [0.5], strike: [-0.5], draw: [-0.2], loose: [-0.1], guard: [0.7], death: [-0.2, 0, 0.4] }),
    pose(head, { rest: [0.12], wind: [0.55], strike: [-0.75], draw: [-1.0], loose: [-0.25], guard: [0.5], hit: [-0.4, 0.5], death: [-0.3, 0.3] }),
    neck.map((j, i) => swing(j, [0.03, 0, 0.03], 1.5, i * 0.9)), glance(head, { wide: 0.6, jerky: true, speed: 0.6 }), inStep(neck[1], [0.12], { twice: true }), inStep(head, [-0.12], { twice: true }),
    wings.map((j, i) => [pose(j, { wind: [0, SIDES[i] * -0.75, SIDES[i] * 0.35], strike: [0, SIDES[i] * -0.2, 0], draw: [0, SIDES[i] * -0.5, SIDES[i] * 0.2], hit: [0, SIDES[i] * -0.7, SIDES[i] * 0.5], death: [0, SIDES[i] * -0.6, SIDES[i] * (i ? 0.7 : -0.1)] }), inStep(j, [0, 0.05, 0.05])]),
    swallow,
    eyes(rig, head, [0.17, 0.1, 0.1], { look: 'round', r: 0.07, color: '#fff0a8', socket: '#2b2f4e', turn: 1.1, tilt: -0.5 }),
  ];
}, { size: 1.0, light: 1.5, rough: 0.8, throws: { tint: '#ff9a2a', spark: '#ffd88a', size: 1, trail: 2, mouth: [2.5, 1.2] } });
