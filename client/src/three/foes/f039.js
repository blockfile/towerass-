import { ease } from '../kit.js';
import {
  SIDES, TAU, above, along, belly, box, coat, cone, creature, cyl, disc, eyes, fourLegs, glance, grade, hull, ico, inStep, lit, manyLegs, octa, part, plate, pose, rough, shade, slab, spray, swing, taper, torus, trail, tube, turned,
} from './kit.js';

const COAT = '#f3e3c4';
const COCOA = '#4a2c34';
const GOLD = '#f0b545';
const NIGHT = '#2a3fa8';
const RED = '#d9423c';
const CREAM = '#fff0d2';
const SNOW = '#f3f8ff';

const star = (r) => Array.from({ length: 10 }, (_, i) => { const w = i % 2 ? r * 0.44 : r; return [Math.sin((i / 10) * TAU) * w, Math.cos((i / 10) * TAU) * w]; });

/**
 * There has never been anything above it but the ceiling, and it takes that personally. A piece of the painted heaven of
 * the floor above is still stuck on its horns.
 */
export const skyrend = creature((rig) => {
  // The body turns about its hips, so that it can stand up.
  const body = rig.joint(null, 0, 1.72, -0.85);
  const chest = rig.joint(body, 0, 0.1, 1.35);
  const neck = rig.joint(chest, 0, 0.32, 0.42);
  const head = rig.joint(neck, 0, 0.72, 0.42);
  const fur = coat(shade(COAT, 0.72), COAT, '#fff6e2', -0.5, 0.45);
  const both = along(2, [body, chest], [0.35, 1.0]);
  rig.soft(body, [
    part(rough(hull([[-0.72, 0.12, 0.2, 0.22], [-0.58, 0.06, 0.56, 0.55], [-0.1, 0.0, 0.68, 0.66], [0.55, 0.02, 0.62, 0.62], [1.2, 0.16, 0.72, 0.78], [1.7, 0.26, 0.56, 0.66], [2.0, 0.3, 0.2, 0.28]], 10), 0.04, 4), fur, { ao: 0.1 }),
    // A dark stripe along the back.
    part(tube([[0, 0.66, -0.5], [0, 0.68, 0], [0, 0.66, 0.6], [0, 0.96, 1.2], [0, 0.98, 1.6]], 0.13, { sides: 5, steps: 8 }), '#9a6a4c', { ao: 0 }),
  ], both);
  // The winter coat hangs in locks to its knees.
  rig.soft(body, SIDES.flatMap((s) => Array.from({ length: 8 }, (_, i) => {
    const z = -0.62 + i * 0.32;
    return part(taper(0.2, 0.04, 0.78 + (i % 3) * 0.14, 0.38, 0.1), i % 2 ? COAT : '#e2c79e', { p: [s * (0.6 - (i > 6 ? 0.1 : 0)), -0.42 + (i > 4 ? 0.12 : 0), z], r: [0.06, 0, s * 0.12], ao: 0.3 });
  })), both);
  const tail = rig.joint(body, 0, 0.4, -0.66);
  rig.put(tail, [part(rough(hull([[0.06, 0, 0.1, 0.1], [-0.18, 0.1, 0.17, 0.13], [-0.46, 0.3, 0.05, 0.05]], 6), 0.02, 2), COCOA)]);
  rig.span(chest, [0, 0.3, 0.3], neck, [0, 0.2, 0.1], 0.58, 0.44, COAT, { seg: 9 });
  rig.span(neck, [0, 0.1, 0.05], head, [0, -0.02, -0.12], 0.44, 0.3, COAT, { seg: 9 });
  rig.put(neck, [0, 1, 2, 3, 4].map((i) => part(taper(0.3, 0.05, 0.7, 0.16, 0.08), i % 2 ? '#fff6e2' : '#e2c79e', { p: [(i - 2) * 0.19, -0.2 - (i % 2) * 0.1, 0.42 - Math.abs(i - 2) * 0.09], r: [-0.3, 0, (i - 2) * 0.12], ao: 0.25 })));
  rig.put(head, [
    part(hull([[-0.34, 0.08, 0.2, 0.2], [-0.16, 0.1, 0.33, 0.33], [0.14, 0.05, 0.33, 0.3], [0.46, -0.08, 0.23, 0.22], [0.74, -0.16, 0.2, 0.17], [0.86, -0.17, 0.09, 0.09]], 9), (x, y, z) => belly(COAT, COCOA, 0.02, 0.36)(x, y, z)),
    // A white blaze from the brow to the nose.
    part(slab([[-0.09, -0.36], [0.09, -0.36], [0.15, 0.3], [-0.15, 0.3]], 0.06, 0.02), '#fff6e2', { p: [0, 0.18, 0.4], r: [-1.12, 0, 0], ao: 0 }),
    part(hull([[0, 0, 0.12, 0.06], [0.1, 0, 0.14, 0.09], [0.16, -0.02, 0.05, 0.04]], 6), '#e89a8c', { p: [0, -0.1, 0.76], ao: 0 }),
    ...SIDES.map((s) => part(taper(0.05, 0.17, 0.46, 0.05, 0.1), '#b98a68', { p: [s * 0.48, 0.12, -0.14], r: [0.3, 0, -s * 1.75], ao: 0 })),
    // The beard of somebody who is always right.
    ...[-0.08, 0.08, 0].map((x, i) => part(taper(0.16, 0.03, 0.66 + i * 0.2, 0.18, 0.05), i === 2 ? '#fff6e2' : '#d9bb90', { p: [x, -0.56 - i * 0.08, 0.36 + (i === 2 ? 0.05 : 0)], r: [0.12, 0, x], ao: 0 })),
  ]);
  const horn = (s) => [[s * 0.15, 0.2, -0.1], [s * 0.26, 0.86, 0.0], [s * 0.44, 1.5, -0.36], [s * 0.66, 1.84, -1.05], [s * 0.82, 1.76, -1.8], [s * 0.9, 1.32, -2.35], [s * 0.92, 0.86, -2.5]];
  const thick = (t) => 0.235 - t * 0.17;
  const gild = (x, y, z) => grade('#9a4a1c', '#ffb52e', 0.2, 1.6)(0, y - z * 0.25);
  rig.put(head, SIDES.flatMap((s) => {
    const line = horn(s);
    const at = (t) => { const k = t * (line.length - 1); const i = Math.min(line.length - 2, Math.floor(k)); return line[i].map((n, c) => n + (line[i + 1][c] - n) * (k - i)); };
    return [
      part(tube(line, thick, { sides: 7, steps: 18 }), gild, { ao: 0 }),
      // One ridge for every winter.
      ...Array.from({ length: 11 }, (_, i) => {
        const t = 0.08 + i * 0.076;
        const [a, b] = [at(t - 0.02), at(t + 0.02)];
        const tilt = Math.atan2(b[2] - a[2], b[1] - a[1]);
        return part(torus(thick(t) + 0.02, 0.05 - i * 0.002, 8), '#ffd064', { p: at(t), r: [Math.PI / 2 + tilt, 0, 0], ao: 0 });
      }),
    ];
  }));
  // The piece of heaven: painted plaster, laths, a gilded moulding, five stars, and a crack that will get longer.
  const crack = [[0.2, -0.3], [0.0, 0.02], [0.28, 0.36]];
  const west = [[-1.02, -0.34], [-0.7, -0.6], [-0.3, -0.5], [0.04, -0.66], ...crack, [0.26, 0.86], [-0.12, 0.68], [-0.56, 0.84], [-0.92, 0.6], [-0.86, 0.16]];
  const east = [[0.1, -0.66], [0.48, -0.52], [0.86, -0.6], [1.06, -0.2], [0.94, 0.22], [1.08, 0.52], [0.62, 0.62], [0.34, 0.86], ...crack.map(([x, y]) => [x + 0.06, y]).reverse()];
  const flat = [-Math.PI / 2, 0, 0];
  const [skyWest, skyEast] = [
    [west, [-0.42, 0.95, -0.3], [[-0.96, 0.2, 0.4], [-0.5, -0.75, 1.8]], [[-0.52, 0.16, 0.27, 0.2], [-0.02, 0.34, 0.17, 0.7], [-0.62, -0.46, 0.17, 0.5]]],
    [east, [0.56, 0.74, -0.3], [[1.0, -0.2, -0.3], [0.5, 0.6, 1.3]], [[0.66, 0.14, 0.24, 1.1], [0.66, -0.42, 0.14, 0.1]]],
  ].map(([torn, [mx, ml, mz], laths, stars]) => {
    const j = rig.joint(head, 0, 1.52, -0.5);
    rig.put(j, [
      part(plate(torn, 0.16), '#f7ead0', { r: flat, ao: 0.1 }),
      part(plate(torn.map(([x, y]) => [x * 0.9 + (torn === east ? 0.05 : 0), y * 0.88]), 0.06), NIGHT, { p: [0, 0.1, 0], r: flat, ao: 0 }),
      part(box(ml, 0.09, 0.13), GOLD, { p: [mx, 0.14, mz], ao: 0 }),
      ...laths.map(([x, z, t]) => part(box(0.5, 0.06, 0.08), '#a8734a', { p: [x, -0.04, z], r: [0, t, 0.05], ao: 0 })),
      ...stars.map(([x, z, r, t]) => part(plate(star(r * 1.22), 0.04), GOLD, { p: [x, 0.14, z], r: [-Math.PI / 2, 0, t], ao: 0 })),
    ]);
    rig.shine(j, stars.map(([x, z, r, t]) => lit(plate(star(r), 0.04), '#ffd45e', { p: [x, 0.165, z], r: [-Math.PI / 2, 0, t] })));
    return j;
  });
  const hoof = () => [part(taper(0.2, 0.27, 0.24, 0.22, 0.34), '#2a1a28', { p: [0, 0.12, 0.03] }), part(rough(taper(0.3, 0.2, 0.2, 0.3, 0.2), 0.02, 3), CREAM, { p: [0, 0.32, 0], ao: 0 })];
  return [
    // A spell is a blow at the ceiling: up on its hind legs, and down again with all it weighs.
    (a) => {
      a.rise = Math.max(a.rise, a.draw);
      a.slam = Math.max(a.slam, a.loose);
      a.draw = a.loose = 0;
    },
    fourLegs(rig, {
      body, chest, gait: 'amble', step: 0.9, lift: 0.3, duty: 0.6, rear: 1.5, push: 0.4, sink: 0.3, bob: 0.05, roll: 0.03, fall: 'side',
      front: { hip: [0.36, -0.15, 0.1], foot: [0.36, 0.72] }, back: { hip: [0.38, -0.15, -0.1], foot: [0.42, -0.95] },
      bend: [0.02, 0.1, 0.12, -1.8], leg: [0.27, 0.17, 0.12], color: '#e2c79e', shin: COCOA, shoe: hoof,
    }),
    pose(body, { rise: [-0.28, 0, 0, 0, 0.16], slam: [0.04, 0, 0, 0, -0.12], crouch: [0.05, 0, 0, 0, 0, -0.25], fly: [0.05] }),
    pose(chest, { rise: [-0.12], slam: [0.1], crouch: [0.1, 0, 0, 0, -0.15] }), swing(chest, [0.02], 1.4),
    pose(neck, { rest: [-0.1], wind: [-0.4], strike: [0.7], rise: [-0.12, 0, 0, 0, 0.05], slam: [0.72, 0, 0, 0, -0.1, 0.1], crouch: [0.55, 0, 0, 0, -0.1], fly: [0.75, 0, 0, 0, -0.1, 0.15], hit: [-0.3, 0.3], guard: [0.5], death: [0.3] }), inStep(neck, [0.05, 0, 0], { twice: true }),
    // Ears up, chin in: the horns go first.
    pose(head, { rest: [0.12], wind: [-0.2], strike: [0.6], rise: [0.35], slam: [0.62], crouch: [0.35], fly: [0.75], hit: [-0.2, 0, 0.2], guard: [0.6], death: [-0.2, 0.3] }), glance(head, { wide: 0.3, speed: 0.4 }), inStep(head, [0, 0, 0.05]),
    pose(tail, { tense: [0.7], hit: [0.5] }), swing(tail, [0.1, 0.3, 0], 3),
    pose(skyWest, { rest: [0.18, 0, 0.05], slam: [0.1, 0, 0.12, -0.05], hit: [0, 0, 0.12], death: [0.1, 0, 0.1] }), swing(skyWest, [0.03, 0, 0.03], 2.1),
    pose(skyEast, { rest: [0.2, -0.03, -0.04], slam: [0.1, 0, -0.16, 0.06], hit: [0, 0, -0.16], death: [0.3, -0.9, -0.3, 1.0, 0.2, -0.3] }), swing(skyEast, [0.03, 0, 0.04], 2.1, 0.5),
    above(head, [0.3, 1.5, 0.1], 0.3), above(head, [0, -0.17, 0.86], 0.15),
    eyes(rig, head, [0.255, 0.19, 0.17], { look: 'angry', r: 0.115, color: '#ffe48a', socket: '#1f1220', turn: 0.75, tilt: -0.5 }),
    spray(rig, Array.from({ length: 12 }, (_, i) => part(rough(taper(0.1, 0.2, 0.08, 0.1, 0.2), 0.03, i), i % 3 ? '#f7ead0' : NIGHT, { p: [Math.sin(i * 0.52) * (1.2 + (i % 3) * 0.4), (i % 4) * 0.25, Math.cos(i * 0.52) * (0.9 + (i % 2) * 0.4)], r: [i, i * 2, 0], ao: 0 })), { at: [0, 0.4, 2.0], to: [0, 0.6, 0.5], heavy: true }),
  ];
}, { size: 0.98, light: 1.4, rough: 0.8, height: 4.4, throws: { tint: '#ffd45e', spark: '#f7ead0', size: 1.2, trail: 2, mouth: [2.4, 2.0] } });

/** The last one down left at five. It is still on the way, without the mountain, the cable or the passengers. */
export const lastGondola = creature((rig) => {
  const grip = rig.joint(null, 0, 2.86, 0);
  const arm = rig.joint(grip);
  const wheels = SIDES.map((f) => {
    const j = rig.joint(grip, 0, 0.12, f * 0.38);
    const LIE = [0, 0, Math.PI / 2];
    rig.put(j, [part(turned([[-0.12, 0.31], [-0.04, 0.22], [0.04, 0.22], [0.12, 0.31]], 10), GOLD, { r: LIE, ao: 0 }), part(cyl(0.11, 0.11, 0.3, 6), RED, { r: LIE, ao: 0 }), ...[0, 1].map((k) => part(box(0.25, 0.46, 0.08), '#b9772f', { r: [k * 1.57, 0, 0], ao: 0 }))]);
    return { f, j };
  });
  rig.put(grip, SIDES.map((s) => part(box(0.08, 0.16, 1.1), '#3b3853', { p: [s * 0.2, 0.08, 0] })));
  // What is left of the cable, frayed at both ends.
  const cable = SIDES.map((f) => {
    const list = [[0, -0.17, f * 0.2], [0, -0.16, f * 0.86], [0, -0.06, f * 1.4]];
    const js = list.reduce((all, p, i) => [...all, rig.joint(all[i - 1] ?? grip, ...p.map((n, k) => n - (list[i - 1]?.[k] ?? 0)))], []);
    rig.soft(grip, [
      part(tube([...list, [0, 0.12, f * 1.8]], 0.085, { sides: 6, steps: 9 }), '#59607e', { ao: 0 }),
      ...Array.from({ length: 7 }, (_, i) => {
        const [x, y] = [Math.cos(i * 0.9) * 0.2, Math.sin(i * 0.9) * 0.2];
        return part(tube([[x * 0.2, 0.08 + y * 0.2, f * 1.72], [x * 0.5, 0.2 + y * 0.5, f * 1.92], [x * 1.5, 0.22 + y * 1.4, f * (1.98 + (i % 3) * 0.06)]], (k) => 0.036 - k * 0.018, { sides: 3, steps: 3 }), i % 2 ? '#aeb6d2' : '#e3e8f5', { ao: 0 });
      }),
    ], along(2, js, list.map((p) => p[2])));
    return { f, js };
  });
  rig.put(arm, [part(tube([[0, 0.08, 0], [0.34, 0.02, 0], [0.5, -0.24, 0], [0.42, -0.62, 0], [0.12, -0.84, 0], [0, -0.98, 0]], 0.1, { sides: 6, steps: 12 }), GOLD, { ao: 0 })]);
  const cabin = rig.joint(arm, 0, -0.98, 0);
  const glass = '#241a38';
  const corners = SIDES.flatMap((s) => SIDES.map((f) => [s, f]));
  rig.put(cabin, [
    // The windows lean out under a small roof, so that one can see the valley. There used to be one.
    part(taper(1.0, 1.42, 0.6, 1.0, 1.42), glass, { p: [0, -0.36, 0], ao: 0 }),
    ...corners.map(([s, f]) => part(tube([[s * 0.72, -0.68, f * 0.72], [s * 0.5, -0.06, f * 0.5]], 0.075, { sides: 4, steps: 1 }), CREAM, { ao: 0 })),
    ...SIDES.map((s) => part(tube([[s * 0.72, -0.68, 0], [s * 0.5, -0.06, 0]], 0.045, { sides: 4, steps: 1 }), CREAM, { ao: 0 })),
    part(tube([[0, -0.68, -0.72], [0, -0.06, -0.5]], 0.045, { sides: 4, steps: 1 }), CREAM, { ao: 0 }),
    part(taper(0.98, 1.2, 0.16, 0.98, 1.2), RED, { p: [0, 0.0, 0], ao: 0 }),
    part(rough(hull([[-0.5, 0.06, 0.3, 0.05], [-0.36, 0.1, 0.46, 0.13], [0, 0.12, 0.5, 0.17], [0.22, 0.08, 0.34, 0.1], [0.34, 0.06, 0.12, 0.03]], 9), 0.04, 5), SNOW, { p: [-0.04, 0, -0.04], ao: 0 }),
    part(box(1.5, 0.13, 1.5), CREAM, { p: [0, -0.7, 0], ao: 0.1 }),
    part(taper(1.42, 1.08, 0.72, 1.42, 1.08), grade('#a02638', '#f0503f', -1.5, -0.8), { p: [0, -1.12, 0], ao: 0.1 }),
    part(box(0.98, 0.12, 0.98), '#3b3853', { p: [0, -1.52, 0], ao: 0.2 }),
    part(box(0.9, 0.5, 0.06), '#3a0f24', { p: [0, -1.06, 0.64], r: [0.23, 0, 0], ao: 0 }),
    ...[-0.32, -0.11, 0.11, 0.32].map((x) => part(cone(0.085, 0.24, 4), CREAM, { p: [x, -0.86, 0.75], r: [Math.PI, 0, 0], ao: 0 })),
    // The rack behind, with a pair of skis nobody came back for.
    ...SIDES.map((s) => part(slab([[-0.09, -0.8], [0.09, -0.8], [0.09, 0.6], [0, 0.8], [-0.09, 0.6]], 0.06, 0.012), s > 0 ? '#49c2b8' : '#3aa7ac', { p: [s * 0.18, -0.5, -0.94], r: [-0.3, 0, s * -0.1], ao: 0 })),
    part(box(0.8, 0.12, 0.2), '#3b3853', { p: [0, -0.9, -0.8], ao: 0 }),
  ]);
  // The door opens downwards. It is not for getting out.
  const jaw = rig.joint(cabin, 0, -1.38, 0.62);
  rig.put(jaw, [
    part(taper(0.98, 0.86, 0.52, 0.1, 0.12), '#f0503f', { p: [0, 0.24, 0.07], r: [0.2, 0, 0], ao: 0 }), part(box(0.8, 0.09, 0.05), GOLD, { p: [0, 0.2, 0.14], r: [0.2, 0, 0], ao: 0 }),
    ...[-0.4, -0.2, 0, 0.2, 0.4].map((x) => part(cone(0.085, 0.22, 4), CREAM, { p: [x, 0.58, 0.13], r: [0.2, 0, 0], ao: 0 })),
  ]);
  // Somebody's scarf is still caught in the side.
  const scarf = [0, 1, 2, 3].reduce((all, i) => [...all, i ? rig.joint(all[i - 1], 0, -0.26, 0) : rig.joint(cabin, 0.72, -0.78, -0.2)], []);
  scarf.forEach((j, i) => rig.put(j, [part(box(0.07, 0.28, 0.26), i % 2 ? CREAM : '#3aa7ac', { p: [0.04, -0.13, 0], ao: 0 })]));
  return [
    (a) => {
      // It runs on a cable that is no longer there, and everything below hangs behind.
      a.turns = a.stride / 1.6;
      grip.position.x += a.shake;
      grip.position.y += Math.sin(a.time * 1.4) * 0.05 * a.live + a.rise * 0.6 - a.slam * 0.22 + a.crouch * 0.12 - a.fly * 0.1 - a.guard * 0.06 - ease(Math.min(1, a.death * 1.4)) * 1.12;
      grip.position.z += a.strike * 0.2 - a.wind * 0.25 - a.crouch * 0.3 - a.hit * 0.2 + a.slam * 0.1 - a.death * 0.3;
      grip.rotation.x += a.wind * -0.16 + a.strike * 0.2 + a.fly * 0.12;
      arm.rotation.x += a.go * 0.2 + Math.sin(a.turns * TAU * 2) * 0.1 * a.go + Math.sin(a.time * 1.4 - 0.8) * 0.06 * a.live + a.wind * 0.42 - a.strike * 0.2 + a.rise * 0.34 - a.slam * 0.1 + a.crouch * 0.9 - a.fly * 0.8 - a.hit * 0.5 + a.guard * 0.2;
      arm.rotation.z += Math.sin(a.time * 1.1) * 0.07 * a.live + Math.sin(a.turns * TAU) * 0.14 * a.go;
      // It comes down, tips over on its side, and the wheels go on without it.
      const over = ease(Math.min(1, Math.max(0, a.death * 1.8 - 0.45)));
      cabin.rotation.z += over * 1.3;
      cabin.position.x += over * 0.75;
      cabin.position.y += Math.sin(over * Math.PI) * 0.46;
      grip.rotation.z += over * 0.5;
      for (const { f, j } of wheels) {
        j.rotation.x += a.stride / 0.31 + a.tense * -3 + a.fly * 6;
        j.position.x -= over * 0.7;
        j.position.z += over * f * 0.85;
        j.position.y -= over * (f > 0 ? 1.2 : 1.02);
        j.rotation.z += over * (f > 0 ? 1.0 : 0.2);
      }
    },
    pose(jaw, { rest: [0.3], tense: [0.95], burst: [-0.12], hit: [0.5], death: [1.1] }), swing(jaw, [0.08], 1.4, 1),
    pose(cabin, { crouch: [0.15], fly: [-0.1] }),
    // The front end is a whip.
    cable.flatMap(({ f, js }) => [
      ...js.map((j, i) => pose(j, f > 0
        ? { rest: [i ? 0.12 : -0.1], wind: [-0.75], strike: [i ? 0.35 : 0.3, 0, 0, 0, 0, 0.2 + i * 0.2], rise: [-0.3], slam: [0.2], crouch: [-0.3], fly: [-0.35], death: [i ? 0.2 : 0.3] }
        : { rest: [i ? -0.12 : 0.1], wind: [0.2], strike: [-0.2], fly: [0.3], death: [i ? -0.12 : -0.2] })),
      trail(js, { sway: [0.09, 0.05, 0], speed: 2.2, lag: 0.8 }),
    ]),
    trail(scarf, { sway: [0.12, 0, 0.1], speed: 2.4, lag: 0.7, drag: 0.35 }), pose(scarf[0], { rest: [0, 0, 0.35], crouch: [-0.5], fly: [0.9], strike: [0.6], death: [0, 0, 0.6] }),
    eyes(rig, cabin, [0.3, -0.38, 0.63], { look: 'round', r: 0.185, color: '#ffe27a', socket: glass, turn: 0, tilt: -0.34 }),
  ];
}, { size: 0.92, light: 1.4, rough: 0.55, height: 2.95 });

const TWIG = '#a86f3c';
const DOWN = '#e4dee8';

/**
 * They were meant to fly in spring. The food was good and the view was good, so they stayed, and grew, and now the nest
 * goes wherever all three of them are hungry at the same time.
 */
export const crowdedNest = creature((rig) => {
  const body = rig.joint(null, 0, 0.84, 0);
  const tones = [TWIG, '#7a4c30', '#cf9a5c', '#8f5c38'];
  rig.put(body, [
    part(rough(turned([[-0.34, 0.4], [-0.2, 0.68], [0.06, 0.88], [0.2, 0.86], [0.22, 0.7]], 13), 0.05, 6), grade('#5a3828', '#9a6538', -0.3, 0.2), { ao: 0.2 }),
    part(plate(disc(0.72, 12), 0.05), '#4a2c28', { p: [0, 0.22, 0], r: [Math.PI / 2, 0, 0], ao: 0 }),
    // Twigs all round, more or less in the same direction.
    ...Array.from({ length: 24 }, (_, i) => {
      const t = i * 0.698 + (i % 3) * 0.12;
      const y = -0.22 + (i % 5) * 0.115;
      const r = 0.72 + (y + 0.22) * 0.42;
      const out = 0.42 + (i % 4) * 0.07;
      const [x, z] = [Math.sin(t) * r, Math.cos(t) * r];
      const [dx, dz] = [Math.cos(t) * out, -Math.sin(t) * out];
      const tip = (i % 3) * 0.09;
      return part(tube([[x - dx * 0.96, y - tip, z - dz * 0.96], [x * 1.09, y, z * 1.09], [x + dx * 1.04, y + tip, z + dz * 1.04]], (k) => 0.06 - k * 0.03, { sides: 3, steps: 2 }), tones[i % 4], { ao: 0 });
    }),
  ]);
  // The one that has not hatched. It is in no hurry either.
  const egg = rig.joint(body, 0.04, 0.4, -0.08);
  rig.put(egg, [part(turned([[-0.22, 0], [-0.16, 0.15], [0, 0.22], [0.16, 0.15], [0.26, 0.05], [0.27, 0]], 8), '#8fe0cf', { ao: 0.1 }), ...[0.4, 1.5, 2.7, 3.9, 5.1].map((t, i) => part(octa(0.045), '#3f8f8c', { p: [Math.sin(t) * 0.19, (i % 3) * 0.07 - 0.03, Math.cos(t) * 0.19], ao: 0 }))]);
  const chicks = [[0.98, 1], [-0.86, 1.12], [3.3, 0.94]].map(([t, k], i) => {
    const [x, z] = [Math.sin(t) * 0.46, Math.cos(t) * 0.46];
    const root = rig.joint(body, x, 0.24, z);
    const neck = rig.joint(root, x * 0.12, 0.26, z * 0.12);
    const head = rig.joint(neck, 0, 0.44 * k, 0.05);
    rig.put(root, [part(rough(ico(0.3, 1), 0.035, i), DOWN, { p: [0, 0.06, 0], ao: 0.15 }), ...SIDES.map((s) => part(rough(taper(0.05, 0.2, 0.34, 0.05, 0.12), 0.02, i), '#c3b9cc', { p: [s * 0.27, 0.08, 0.02], r: [0.2, 0, s * 1.9], ao: 0 }))]);
    rig.span(root, [0, 0.12, 0], neck, [0, 0, 0], 0.17, 0.12, '#e8b0a8', { seg: 6 });
    rig.span(neck, [0, 0, 0], head, [0, 0, 0], 0.12, 0.12, '#e8b0a8', { seg: 6 });
    rig.put(neck, [part(rough(turned([[-0.04, 0.15], [0.04, 0.19], [0.1, 0.12]], 7), 0.02, i), DOWN, { ao: 0 })]);
    rig.put(head, [
      part(rough(ico(0.255, 1), 0.02, 4 + i), DOWN, { p: [0, 0.05, -0.03], ao: 0.1 }),
      ...[-1, 0, 1].map((f) => part(cone(0.045, 0.26, 4), '#ffffff', { p: [f * 0.09, 0.32, -0.08], r: [-0.4, 0, -f * 0.5], ao: 0 })),
      part(ico(0.15, 0), '#b8283a', { p: [0, 0.0, 0.14], ao: 0 }),
    ]);
    // A beak is mostly throat at that age.
    const bill = (up) => {
      const j = rig.joint(head, 0, 0.02 + up * 0.05, 0.12);
      const edge = [[-0.21, 0], [0.21, 0], [0.17, 0.2], [0, up > 0 ? 0.48 : 0.4], [-0.17, 0.2]];
      rig.put(j, [part(plate(edge, 0.09), '#ffb92e', { p: [0, up * 0.04, 0], r: [Math.PI / 2, 0, 0], ao: 0 }), part(plate(edge.map(([a, b]) => [a * 0.7, b * 0.76 + 0.03]), 0.03), '#e8384a', { p: [0, -up * 0.018, 0], r: [Math.PI / 2, 0, 0], ao: 0 })]);
      return j;
    };
    return { t, i, x, z, root, neck, head, top: bill(1), low: bill(-1) };
  });
  const claw = () => [-0.55, 0, 0.55].map((t) => part(tube([[0, 0.05, 0], [Math.sin(t) * 0.14, 0.055, Math.cos(t) * 0.14], [Math.sin(t) * 0.25, 0.025, Math.cos(t) * 0.25]], (k) => 0.06 - k * 0.03, { sides: 3, steps: 2 }), '#f08a2c', { ao: 0 }));
  return [
    manyLegs(rig, { body, ring: 6, hip: [0.36, -0.2], foot: 0.52, bend: [0.1, 0.06, 0], leg: [0.1, 0.07, 0.055], color: '#f08a2c', step: 0.42, lift: 0.2, rear: 0.26, push: 0.24, sink: 0.24, bob: 0.03, fall: 'none', shoe: claw }),
    // Three heads, three opinions about the way.
    pose(body, { hit: [0, 0, 0.12], death: [0.12, 0.3, 0.1, 0, -0.5] }), inStep(body, [0.04, 0.05, 0.1]),
    chicks.map(({ i, x, z, root, neck, head, top, low }) => {
      const s = Math.sign(x) || 1;
      const front = z > 0;
      return [
        (a) => {
          const beg = Math.max(0, Math.sin(a.time * 3.1 + i * 2.1));
          root.position.y += beg * 0.06 * a.live;
          neck.rotation.z += Math.sin(a.time * 1.7 + i * 2) * 0.13 * a.live - s * 0.1;
          neck.rotation.x += Math.sin(a.time * 2.3 + i * 1.3) * 0.12 * a.live;
          // They take turns to scream, and shut their beaks only on something.
          const wide = (0.42 + beg * 0.28) * (1 - Math.max(a.tense, a.burst, a.guard, a.death)) + a.tense * 0.95 + a.loose * 0.8 + a.fly * 0.8 + a.guard * 0.1 + a.hit * 0.3 + a.death * 0.3 + (a.strike + a.slam) * 0.08;
          top.rotation.x -= wide * 0.62;
          low.rotation.x += wide * 0.62;
        },
        pose(neck, { rest: [front ? 0.1 : 0.2], wind: [-0.55, 0, -s * 0.12, 0, 0.06, -0.08], strike: [front ? 1.0 : 0.62, 0, 0, -s * 0.05, front ? -0.02 : 0.2, front ? 0.34 : 0.4], draw: [-0.45, 0, -s * 0.2, 0, 0.16, -0.05], loose: [0.55, 0, 0, 0, 0.05, 0.22], hit: [-0.4, 0, -s * 0.4], guard: [0.5, 0, s * 0.4, 0, -0.28], death: [front ? 1.5 : -1.35, 0, -s * 0.45, x * 0.3, -0.05, z * 0.5] }),
        pose(head, { rest: [-0.42], wind: [-0.25], strike: [-0.35, 0, 0, 0, 0, 0.1], draw: [-0.4], loose: [0.05, 0, 0, 0, 0, 0.08], hit: [-0.4], guard: [0.6], death: [front ? 0.35 : -0.5] }),
        eyes(rig, head, [0.165, 0.17, 0.135], { look: 'round', r: 0.062, color: '#fff0b0', socket: '#33203a', turn: 0.75, tilt: -0.35 }),
      ];
    }),
    pose(egg, { slam: [0.2], hit: [0.3, 0, 0.3], death: [1.9, 0.4, 0.6, 0.75, -0.05, 0.85] }), swing(egg, [0.08, 0.1, 0.1], 1.9),
  ];
}, { size: 1.0, light: 1.2, rough: 0.9, height: 2.1, throws: { tint: '#ffd45e', spark: '#e4dee8', size: 0.9, trail: 1, mouth: [1.7, 0.8] } });
