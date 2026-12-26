import { ease } from '../kit.js';
import {
  SIDES, TAU, arm, belly, box, cone, creature, cyl, disc, eyes, glance, grade, hop, hull, ico, inStep, lerp, lit, manyLegs, part, plate, pose, rough, shade, slab, spray, swing, taper, torus, tube, turned,
} from './kit.js';

const BRONZE = '#dc8f3c';
const BRASS = '#f4c25c';
const ICE = '#a6e6f5';
const SNOW = '#f1f7ff';
const COAT = '#cf4148';

/**
 * He pulled once, and the frost was quicker than the sound. The bell hangs in its own note, and he hangs on the bell: if
 * he lets go it will strike again, and he has had a long time to think about where he is standing.
 */
export const bellringer = creature((rig) => {
  const hung = 3.8;
  const base = rig.joint();
  const bell = rig.joint(base, 0, hung, -0.55);
  const wall = [[0, 0], [-0.03, 0.26], [-0.14, 0.47], [-0.42, 0.58], [-0.86, 0.68], [-1.14, 0.84], [-1.34, 1.04], [-1.44, 1.04]];
  const radius = (y) => { const i = Math.max(1, wall.findIndex(([h]) => h <= y)); const [[y0, r0], [y1, r1]] = [wall[i - 1], wall[i]]; return lerp(r0, r1, (y - y0) / (y1 - y0)); };
  const on = (turn, y, out = 0.02) => [Math.sin(turn) * (radius(y) + out), y, Math.cos(turn) * (radius(y) + out)];
  rig.put(bell, [
    part(turned(wall, 16), grade('#8e4a2c', BRONZE, -1.4, -0.2), { ao: 0 }),
    part(turned([[-1.28, 1.02], [-1.33, 1.09], [-1.4, 1.09], [-1.46, 1.02]], 16), BRASS, { ao: 0 }),
    ...[-0.22, -0.98].map((y) => part(torus(radius(y) + 0.02, 0.045, 16), BRASS, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], ao: 0 })),
    // The green of age, running down from the band.
    ...[1.9, 2.5, 3.4, 4.1, 4.9].map((t, i) => part(plate([[-0.1, 0.12], [0.1, 0.12], [0.06, -0.12], [0, -0.3 - (i % 2) * 0.12], [-0.05, -0.1]], 0.03), '#5cb39a', { p: on(t, -0.42, 0.01), r: [-0.2, t, 0, 'YXZ'], ao: 0 })),
    ...[0, 1.57].map((t) => part(torus(0.2, 0.065, 8), '#b06a30', { p: [0, 0.14, 0], r: [0, t, 0], ao: 0 })),
    // Snow on its shoulders and icicles at its lip.
    part(rough(turned([[-0.08, 0.36], [0.0, 0.34], [0.08, 0.2], [0.1, 0.1]], 11), 0.04, 4), SNOW, { ao: 0.1 }),
    part(plate(disc(0.92, 14), 0.04), '#3a1a24', { p: [0, -1.47, 0], r: [Math.PI / 2, 0, 0], ao: 0 }),
  ]);
  const drips = rig.joint(bell, 0, -1.4, 0);
  rig.put(drips, Array.from({ length: 9 }, (_, i) => part(cone(0.085, 0.34 + (i % 3) * 0.16, 5), ICE, { p: [Math.sin(i * 0.698 + 0.4) * 1.0, -0.16 - (i % 3) * 0.08, Math.cos(i * 0.698 + 0.4) * 1.0], r: [Math.PI, 0, 0], ao: 0 })));
  // The first stroke is still in there, and it wants out.
  rig.shine(bell, [
    lit(plate(disc(0.66, 12), 0.03), '#ffb347', { p: [0, -1.5, 0], r: [Math.PI / 2, 0, 0] }),
    lit(tube([on(0.2, -0.3), on(0.42, -0.46), on(0.16, -0.62), on(0.5, -0.8), on(0.24, -0.98), on(0.42, -1.14)], (t) => 0.02 + 0.045 * Math.sin(t * Math.PI), { sides: 4, steps: 15 }), '#ffc95e'),
    lit(tube([on(0.42, -0.46), on(0.72, -0.5), on(0.86, -0.64)], (t) => 0.04 - t * 0.025, { sides: 4, steps: 5 }), '#ffc95e'), lit(tube([on(0.5, -0.8), on(0.76, -0.86), on(0.84, -1.0)], (t) => 0.035 - t * 0.02, { sides: 4, steps: 5 }), '#ffc95e'),
  ]);
  const tongue = rig.joint(bell, 0, -0.6, 0);
  rig.put(tongue, [part(cyl(0.06, 0.08, 0.9, 6), '#4b4558', { p: [0, -0.5, 0], ao: 0 }), part(rough(ico(0.27, 1), 0.015, 3), '#5b556c', { p: [0, -1.06, 0], s: [1, 1.1, 1], ao: 0.1 })]);
  // The sound: rings of ice, standing in the air where they were when it froze.
  const rings = [1.36, 1.72, 2.06].map((r, i) => {
    const j = rig.joint(base, 0, hung - 0.95 + i * 0.07, -0.35);
    rig.put(j, [part(tube(Array.from({ length: 28 }, (_, k) => { const t = (k / 28) * TAU; return [Math.sin(t) * r, Math.sin(t * (4 + i)) * (0.05 + i * 0.015), Math.cos(t) * r]; }), 0.085 - i * 0.017, { sides: 5, steps: 40, closed: true }), [ '#d6f6ff', ICE, '#8fd3ee'][i], { ao: 0 })]);
    return { j, i };
  });

  const chest = rig.joint(base, 0, 1.47, 1.08);
  const head = rig.joint(chest, 0, 0.46, 0.06);
  rig.put(chest, [
    part(taper(0.42, 0.5, 0.62, 0.3, 0.36), grade(shade(COAT, 0.66), COAT, -0.3, 0.3), { p: [0, 0.1, 0] }),
    part(box(0.08, 0.6, 0.05), '#f0dcb0', { p: [0, 0.1, 0.18], r: [-0.05, 0, 0], ao: 0 }), ...[0.28, 0.08, -0.12].map((y) => part(ico(0.045, 0), BRASS, { p: [0, y, 0.22], ao: 0 })),
    part(turned([[0.3, 0.2], [0.38, 0.25], [0.46, 0.18]], 8), '#f2c04e', { ao: 0 }),
  ]);
  // Coat tails and the end of the scarf, for something to swing.
  const tails = SIDES.map((s) => {
    const j = rig.joint(chest, s * 0.14, -0.2, -0.12);
    rig.put(j, [part(slab([[-0.14, 0.04], [0.14, 0.04], [0.17, -0.5], [0, -0.66], [-0.15, -0.5]], 0.07, 0.02), shade(COAT, 0.86), { p: [0, 0, -0.04], r: [0.2, 0, s * 0.08], ao: 0.1 })]);
    return { s, j };
  });
  const scarf = rig.joint(chest, 0.14, 0.38, -0.16);
  rig.put(scarf, [part(tube([[0, 0, 0], [0.12, -0.06, -0.22], [0.1, -0.24, -0.42], [0.2, -0.42, -0.5]], 0.085, { sides: 5, steps: 6, squash: 0.45 }), '#f2c04e', { ao: 0 })]);
  rig.put(head, [
    part(hull([[-0.28, 0.12, 0.14, 0.16], [-0.12, 0.16, 0.27, 0.28], [0.1, 0.12, 0.26, 0.27], [0.24, 0.04, 0.17, 0.18], [0.3, 0.0, 0.06, 0.07]], 9), grade('#d99a8c', '#ffdcc2', -0.1, 0.2)),
    // Hair in two frozen wings, and wool in both ears.
    ...SIDES.flatMap((s) => [
      part(tube([[s * 0.2, 0.18, -0.08], [s * 0.42, 0.26, -0.14], [s * 0.66, 0.22, -0.2]], (t) => 0.15 * (1 - t) + 0.02, { sides: 5, steps: 4 }), '#ffffff', { ao: 0 }), part(tube([[s * 0.2, 0.08, -0.12], [s * 0.4, 0.08, -0.2], [s * 0.56, 0.0, -0.26]], (t) => 0.13 * (1 - t) + 0.02, { sides: 5, steps: 4 }), '#dfe8f6', { ao: 0 }),
      part(rough(ico(0.12, 0), 0.02, 3), '#fff6d8', { p: [s * 0.3, 0.06, 0.04], ao: 0 }),
    ]),
    // A nose with its own icicle.
    part(hull([[0, 0.02, 0.07, 0.07], [0.18, 0.02, 0.075, 0.075], [0.34, -0.02, 0.05, 0.05], [0.4, -0.03, 0.02, 0.02]], 6), '#f0644c', { p: [0, 0.04, 0.22], ao: 0 }), part(cone(0.04, 0.26, 4), '#d6f6ff', { p: [0, -0.14, 0.52], r: [Math.PI, 0, 0], ao: 0 }),
    part(box(0.22, 0.1, 0.05), '#4a1a2a', { p: [0, -0.1, 0.27], r: [0.35, 0, 0], ao: 0 }), ...[-0.06, 0.01, 0.07].map((x) => part(box(0.05, 0.05, 0.05), '#fff6e0', { p: [x, -0.07, 0.29], r: [0.35, 0, 0], ao: 0 })),
  ]);
  const hands = SIDES.map((s) => {
    const { hand } = arm(rig, { s, from: chest, shoulder: [0.22, 0.3, 0], hand: [0.03, s > 0 ? 1.12 : 0.9, 0.04], r: [0.1, 0.085, 0.065], color: COAT, bend: [0.24, 0, 0.12] });
    rig.put(hand, [part(ico(0.115, 0), '#ffdcc2', { ao: 0 }), part(cyl(0.1, 0.115, 0.1, 7), '#f0dcb0', { p: [s * 0.02, -0.12, 0], ao: 0 })]);
    return { s, hand };
  });
  // The rope, and the woolly grip that ringers call a sally.
  rig.span(tongue, [0, -1.2, 0], hands[1].hand, [0, 0.06, 0], 0.045, 0.045, '#e8cf9c', { seg: 5, ao: 0 });
  const line = rig.joint(hands[0].hand);
  rig.put(line, [
    part(cyl(0.045, 0.045, 0.42, 5), '#e8cf9c', { p: [0.03, 0.12, 0], ao: 0 }),
    ...[0, 1, 2, 3].map((i) => part(turned([[-0.075, 0.085], [0, 0.11], [0.075, 0.085]], 7), i % 2 ? '#fff6e0' : '#d8343c', { p: [0.04, -0.12 - i * 0.14, 0.16], r: [0.12, 0, 0], ao: 0 })),
    part(tube([[0.04, -0.62, 0.17], [0.0, -0.9, 0.2], [0.08, -1.1, 0.14]], 0.04, { sides: 5, steps: 4 }), '#e8cf9c', { ao: 0 }),
  ]);
  const legs = SIDES.map((s) => {
    const hip = rig.joint(chest, s * 0.13, -0.2, 0);
    const knee = rig.joint(hip, s * 0.03, -0.44, 0.05);
    const foot = rig.joint(knee, 0, -0.38, -0.04);
    rig.span(hip, [0, 0, 0], knee, [0, 0, 0], 0.11, 0.08, '#3f3a66', { seg: 6 });
    rig.span(knee, [0, 0, 0], foot, [0, 0, 0], 0.08, 0.075, '#f0dcb0', { seg: 6 });
    rig.put(foot, [part(cyl(0.13, 0.12, 0.18, 7), '#6a3a2a', { p: [0, 0.03, 0], ao: 0 }), part(hull([[-0.12, 0, 0.11, 0.09], [0.08, 0.0, 0.14, 0.1], [0.3, 0.0, 0.14, 0.09], [0.42, 0.03, 0.06, 0.05]], 7), '#8a4c30', { p: [0, -0.06, 0], ao: 0.2 })]);
    return { s, hip, knee, foot };
  });

  // However he dies, the bell comes down on the floor and not through it.
  rig.stay.push(base);
  const drop = (a) => ease(Math.min(1, Math.max(0, (a.death - 0.22) / 0.4))) ** 1.6;
  return [
    (a) => {
      a.turns = a.stride / 1.5;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const float = Math.sin(a.time * 1.3) * 0.07 * a.live;
      base.position.x += a.shake;
      base.position.z += a.strike * 0.15 - a.wind * 0.12 - a.hit * 0.18;
      const down = drop(a);
      // When the bell comes down he goes up, and the other way round.
      bell.position.y += float + a.rise * 0.42 - a.slam * (hung - 1.47) - a.draw * 0.2 + a.loose * 0.12 + a.crouch * 0.2 - a.guard * 0.35 - down * (hung - 1.47);
      bell.position.z += a.slam * 0.2 - a.go * 0.3 + down * 0.55;
      // It hangs a little forward, so that its mouth is seen.
      bell.rotation.x += -0.42 * (1 - a.slam) * (1 - down) + Math.sin(a.time * 1.3 + 0.6) * 0.06 * a.live + a.wind * 0.95 - a.strike * 0.8 + a.rise * 0.14 - a.draw * 0.5 + a.loose * 0.42 + a.hit * 0.3 + a.go * 0.22 + a.sway * 0.05;
      bell.rotation.z += a.sway * 0.12 + Math.sin(a.time * 26) * 0.03 * a.draw + Math.sin(Math.max(0, a.death - 0.55) * 22) * 0.12 * (1 - a.death) * (a.death > 0.55 ? 1 : 0);
      tongue.rotation.x += a.wind * 0.35 - a.strike * 0.5 + a.sway * 0.12 - a.draw * 0.3 + a.loose * 0.5;
      tongue.position.y += Math.max(down, a.slam) * 0.45;
      drips.scale.setScalar(Math.max(0.001, 1 - Math.max(down, a.slam) * 1.1));
    },
    rings.map(({ j, i }) => (a) => {
      const k = i + 1;
      const beat = Math.sin(a.time * 2 - i * 0.9) * 0.02 * a.live;
      const out = 1 + beat - (a.tense) * 0.12 * k + (a.loose * 0.14 + a.slam * 0.1) * (4 - k);
      j.scale.set(out, 1 + a.tense * 1.2, out);
      j.position.y += Math.sin(a.time * 1.3 - i * 0.5) * 0.07 * a.live + a.rise * 0.42 - a.slam * (hung - 1.12 + i * 0.03) - a.guard * 0.35 - a.draw * 0.2;
      j.rotation.x += -0.34 * (1 - a.slam) * a.live + Math.sin(a.time * 1.1 + i) * 0.05 * a.live + a.wind * 0.5 - a.strike * 0.7 + a.go * 0.12 - a.draw * 0.3 + a.loose * 0.25;
      j.rotation.y += a.time * (i % 2 ? 0.3 : -0.3);
      // They come down like hoops.
      const fall = ease(Math.min(1, a.death * (1.7 - i * 0.15)));
      j.position.y -= fall * (hung - 1.06 + i * 0.07);
      j.position.z += fall * 0.35;
      j.rotation.z += Math.sin(fall * Math.PI) * (i % 2 ? 0.5 : -0.5);
    }),
    // Hanging, tiptoeing after it, flying up and coming down.
    pose(chest, { rest: [0, 0, 0, 0, 0, 0, 0.15], wind: [0.55, 0, 0, 0, 0.1, -0.6], strike: [-0.75, 0, 0, 0, 0.36, 0.5], rise: [0.2, 0, 0, 0, -0.34, 0.12], slam: [-0.45, 0, 0, 0, 0.95, 0.5], crouch: [0.3, 0, 0, 0, -0.2], fly: [-0.5, 0, 0, 0, 0.3, 0.2], draw: [0.1, 0, 0, 0, -0.3, 0.12], loose: [-0.3, 0, 0, 0, 0.5, 0.3], hit: [-0.3, 0.6, 0.2, 0, 0.1, 0.15], guard: [0.3, 0, 0, 0, 0.1], go: [0.22, 0, 0, 0, -0.03, 0.3] }), swing(chest, [0.07, 0.16, 0.05], 1.3), inStep(chest, [0, 0.22, 0.05, 0, 0.0, 0]),
    // Down on his back first; then the bell.
    (a) => {
      const k = ease(Math.min(1, a.death * 1.9));
      chest.rotation.x -= k * 1.42;
      chest.position.y += Math.sin(k * Math.PI) * 0.3 - k * 1.08;
      chest.position.z -= k * 0.7;
    },
    pose(head, { rest: [-0.3], wind: [-0.4], strike: [0.5], rise: [-0.45], slam: [0.5], draw: [-0.35, 0, 0], loose: [0.3], hit: [-0.4, 0.4], guard: [0.4], death: [0.6] }), glance(head, { wide: 0.5, jerky: true, speed: 0.7 }),
    // The hands stay on the rope: what the body does, they do not.
    hands.map(({ s, hand }) => pose(hand, { wind: [0, 0, 0, 0, -0.05, -0.15], strike: [0, 0, 0, 0, -0.35, -0.55], rise: [0, 0, 0, 0, -0.05], slam: [0, 0, 0, 0, -0.62, -0.1], draw: [0, 0, 0, 0, -0.1], loose: [0, 0, 0, 0, -0.1, -0.1], hit: [0, 0, 0, s * 0.05, -0.1], death: [0, 0, 0, s * 0.3, -0.7, 0.15] })),
    pose(line, { strike: [0.5], slam: [0.3], go: [0.2], death: [0, 0, 0, 0, 0, 0.3, -0.4] }), swing(line, [0.08, 0, 0.1], 1.7),
    legs.map(({ s, hip, knee, foot }) => [
      (a) => {
        // Long steps on the tips of his toes; otherwise he feels for the floor.
        const step = Math.sin(a.turns * TAU + (s > 0 ? 0 : Math.PI));
        const feel = Math.sin(a.time * 2.1 + s) * 0.22 * a.calm;
        hip.rotation.x += -step * 0.75 * a.go + feel;
        knee.rotation.x += Math.max(0, Math.cos(a.turns * TAU + (s > 0 ? 0 : Math.PI))) * 0.9 * a.go + 0.12 + feel * 0.4;
        foot.rotation.x += 0.35 - a.go * 0.1;
      },
      pose(hip, { wind: [0.5, 0, s * 0.1], strike: [-1.0, 0, s * 0.22], rise: [-1.2, 0, s * 0.4], slam: [-0.2, 0, s * 0.75], draw: [-1.2, 0, s * 0.4], loose: [-0.3, 0, s * 0.5], hit: [s * 0.5, 0, s * 0.3], guard: [-1.2], death: [-0.05, 0, s * 0.16] }),
      pose(knee, { wind: [0.9], strike: [-0.1], rise: [1.9], slam: [0.4], draw: [1.9], loose: [0.6], hit: [0.4], guard: [1.5], death: [-0.12] }),
      pose(foot, { strike: [-0.9], slam: [0.2], death: [-0.4] }),
    ]),
    tails.map(({ s, j }) => [pose(j, { wind: [0.2, 0, 0], strike: [0.9], rise: [0.2], slam: [-0.5, 0, s * 0.4], go: [0.3], loose: [-0.3], death: [0.2, 0, 0, 0, 0, 0.1, -0.9] }), swing(j, [0.14, 0, s * 0.05], 1.9, s), inStep(j, [0.2, 0, 0], { twice: true })]),
    pose(scarf, { strike: [0.6], slam: [-0.6], go: [-0.4], death: [0, 0, 0, 0, 0, 0.1, -0.9] }), swing(scarf, [0.2, 0.2, 0], 2.3),
    eyes(rig, head, [0.125, 0.19, 0.215], { look: 'wide', r: 0.088, color: '#fff0a8', socket: '#3a1838', turn: 0.4, tilt: -0.42 }),
  ];
}, { size: 1, light: 1.45, rough: 0.5, metal: 0.18, height: 3.9, throws: { tint: '#ffc060', spark: '#d6f6ff', size: 1.1, trail: 2, mouth: [2.2, 0.9] } });

const ENAMEL = '#a6e6ae';

/** It was set for this morning, and this morning has not come. It would have liked to be the second stroke. */
export const fiveMoreMinutes = creature((rig) => {
  const base = rig.joint();
  const body = rig.joint(base, 0, 0.86, 0);
  const AHEAD = [Math.PI / 2, 0, 0];
  rig.put(body, [
    part(turned([[-0.32, 0.4], [-0.26, 0.6], [0.0, 0.7], [0.24, 0.7], [0.3, 0.64]], 14), belly(shade(ENAMEL, 0.72), ENAMEL, -0.3, 0.1), { r: AHEAD, ao: 0.2 }),
    part(turned([[-0.36, 0.3], [-0.3, 0.42]], 10), '#c98f3c', { r: AHEAD, ao: 0 }),
    // Legs like those of a small dog that has been told off.
    ...SIDES.flatMap((s) => [part(taper(0.2, 0.15, 0.3, 0.22, 0.16), '#c98f3c', { p: [s * 0.4, -0.66, 0], r: [0, 0, s * 0.42], ao: 0 }), part(ico(0.15, 1), BRASS, { p: [s * 0.47, -0.76, 0.04], s: [1.1, 0.68, 1.35], ao: 0 })]),
  ]);
  const key = rig.joint(body, 0, 0, -0.34);
  rig.put(key, [part(cyl(0.05, 0.05, 0.26, 5), BRASS, { p: [0, 0, -0.1], r: AHEAD, ao: 0 }), ...SIDES.map((s) => part(torus(0.12, 0.05, 7), BRASS, { p: [s * 0.16, 0, -0.24], ao: 0 }))]);
  // The two bells, as large as ears, and the hammer that has not reached either of them.
  const bells = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.4, 0.62, 0);
    rig.put(j, [
      part(cyl(0.05, 0.05, 0.2, 5), '#c98f3c', { p: [s * 0.03, 0.06, 0], r: [0, 0, -s * 0.5], ao: 0 }),
      part(turned([[0, 0.34], [0.06, 0.37], [0.2, 0.32], [0.32, 0.17], [0.36, 0]], 11), grade('#c98f3c', '#ffd980', 0.05, 0.5), { p: [s * 0.09, 0.14, 0], r: [0, 0, -s * 0.52], ao: 0 }),
      part(rough(turned([[0.22, 0.27], [0.33, 0.2], [0.4, 0.06]], 8), 0.03, 6), SNOW, { p: [s * 0.09, 0.14, 0], r: [0, 0, -s * 0.52], ao: 0 }), part(ico(0.06, 0), BRASS, { p: [s * 0.3, 0.52, 0], ao: 0 }),
    ]);
    return { s, j };
  });
  const hammer = rig.joint(body, 0, 0.64, -0.02);
  rig.put(hammer, [part(cyl(0.035, 0.045, 0.34, 5), '#6a4a50', { p: [0, 0.17, 0], ao: 0 }), part(cyl(0.085, 0.085, 0.24, 7), '#d8343c', { p: [0, 0.38, 0], r: [0, 0, Math.PI / 2], ao: 0 })]);
  rig.put(body, [part(tube([[-0.18, 0.62, -0.12], [-0.22, 1.12, -0.12], [0, 1.3, -0.12], [0.22, 1.12, -0.12], [0.18, 0.62, -0.12]], 0.05, { sides: 5, steps: 12 }), '#c98f3c', { ao: 0 })]);

  // Behind the dial there is a spring.
  const coil = rig.joint(body, 0, 0, 0.14);
  rig.hidden.add(coil.userData.bone);
  rig.put(coil, [part(tube(Array.from({ length: 37 }, (_, i) => [Math.sin(i * 0.9) * 0.24, Math.cos(i * 0.9) * 0.24, i / 36]), 0.05, { sides: 4, steps: 60 }), '#8a8fa8', { ao: 0 })]);
  const dial = rig.joint(body, 0, 0, 0.29);
  const mark = (i) => { const t = (i / 12) * TAU; return part(box(i % 3 ? 0.04 : 0.07, i % 3 ? 0.09 : 0.14, 0.03), '#4a2c44', { p: [Math.sin(t) * 0.49, Math.cos(t) * 0.49, 0.045], r: [0, 0, -t], ao: 0 }); };
  rig.put(dial, [
    part(plate(disc(0.61, 14), 0.07), '#fff4da', { ao: 0 }), part(torus(0.62, 0.075, 14), BRASS, { ao: 0 }), ...Array.from({ length: 12 }, (_, i) => mark(i)),
    part(tube([[-0.15, -0.3, 0.05], [0, -0.22, 0.06], [0.15, -0.3, 0.05]], 0.035, { sides: 4, steps: 5 }), '#4a2c44', { ao: 0 }),
    ...[-0.42, 0.24, 0.5].map((x, i) => part(cone(0.055, 0.2 + (i % 2) * 0.1, 5), '#c9f3ff', { p: [x, -Math.sqrt(0.36 - x * x) - 0.12, 0.05], r: [Math.PI, 0, 0], ao: 0 })),
  ]);
  // Ten past ten, which on a clock is a frown.
  const pointers = SIDES.map((s) => {
    const j = rig.joint(dial, 0, -0.02, 0.085);
    const long = s > 0 ? 0.5 : 0.4;
    rig.put(j, [part(slab([[-0.045, -0.06], [0.045, -0.06], [0.065, long * 0.7], [0, long], [-0.065, long * 0.7]], 0.05, 0.012), '#4a2c44', { r: [0, 0, -s * 1.02], ao: 0 })]);
    return { s, j };
  });
  rig.put(dial, [part(ico(0.075, 0), '#d8343c', { p: [0, -0.02, 0.12], ao: 0 })]);

  const ring = (a) => Math.max(a.slam, a.loose, a.rise > 0.55 ? (a.rise - 0.55) * 1.4 : 0, a.fly * 0.6);
  return [
    hop(rig, { base, w: 0.8, d: 0.5, far: 0.95, high: 0.24, squash: 0.12, pound: 0.62, lean: 0.12, rear: 0.24, fall: 'back' }),
    pose(body, { rest: [-0.42], wind: [-0.1], strike: [0.3], rise: [-0.12], slam: [0.2], death: [0.42] }), inStep(body, [0, 0, 0.1]),
    // Tick, tock, and then all at once.
    (a) => {
      const k = ring(a);
      const rattle = Math.sin(a.time * 58) * k;
      body.position.x += rattle * 0.035;
      body.rotation.z += Math.sin(a.time * 47) * k * 0.05 + (Math.sin(a.time * 3.14) > 0 ? 1 : -1) * 0.025 * a.calm;
      hammer.rotation.z += Math.sin(a.time * 58) * (k * 0.5) + (Math.sin(a.time * 3.14) > 0 ? 1 : -1) * 0.12 * a.calm;
      for (const { s, j } of bells) {
        j.rotation.z -= s * (a.tense * 0.2 - k * 0.22) + Math.sin(a.time * 51 + s) * k * 0.16;
        j.scale.multiplyScalar(1 + a.tense * 0.1 + k * 0.16);
        j.position.y += k * 0.05;
      }
      for (const { s, j } of pointers) {
        // The frown gets deeper; it is surprised only once.
        j.rotation.z += s * (a.tense * 0.28 + a.guard * 0.3 - a.hit * 0.5) - (s > 0 ? Math.floor(a.time * 1) % 2 : 0) * 0.05 * a.calm + a.death * s * 6;
      }
      key.rotation.z += a.time * 0.6 + a.tense * 3;
      key.position.z += a.death * 0.22;
      // Boing.
      const out = ease(Math.min(1, Math.max(0, (a.death - 0.34) / 0.36)));
      const reach = out * (1.15 + Math.sin(a.death * 26) * 0.18 * (1 - a.death));
      coil.scale.set(1, 1, Math.max(0.03, reach * 1.02));
      if (!out) coil.scale.setScalar(0.03);
      dial.position.z += reach;
      dial.rotation.x += Math.sin(a.death * 21) * 0.4 * out * (1.2 - a.death);
      dial.rotation.z += out * 0.5;
    },
    eyes(rig, dial, [0.235, -0.03, 0.055], { look: 'round', r: 0.115, color: '#ffcf5a', socket: '#4a2c44', turn: 0, tilt: 0 }),
  ];
}, { size: 1.04, light: 1.35, rough: 0.45, metal: 0.12, height: 2.1 });

const TILE = '#d9603c';

/**
 * It hung over the street and heard everything. When the bell froze it did not want to miss the second stroke, so it came
 * down to listen from nearer by.
 */
export const eavesdropper = creature((rig) => {
  const body = rig.joint(null, 0, 1.06, 0);
  // The roof in its own space: x along the eaves, y up the slope, z out of the tiles. It leans well back.
  const roof = rig.joint(body, 0, -0.16, 0.56);
  const LEAN = -0.86;
  const [wide, long] = [2.05, 1.5];
  rig.put(roof, [
    part(box(wide, long, 0.1), '#6b3d2c', { p: [0, long / 2, -0.06], ao: 0 }),
    // The short side behind, and the ridge.
    part(box(wide, 0.72, 0.1), '#a8432e', { p: [0, long - 0.02, -0.42], r: [1.1, 0, 0], ao: 0.3 }),
    ...[0, 1].flatMap((k) => Array.from({ length: 7 }, (_, i) => part(taper(0.27, 0.27, 0.32, 0.06, 0.1), i % 2 === k ? '#c0512f' : '#a8432e', { p: [(i - 3) * 0.29, long + 0.14 - k * 0.16, -0.31 - k * 0.32], r: [1.1 + (k ? 0.1 : 0), 0, 0], ao: 0 }))),
    ...[-0.75, 0, 0.75].map((x) => part(taper(0.12, 0.1, 0.42, 0.12, 0.12), '#8a5638', { p: [x, 0.02, -0.16], ao: 0 })),
    // Laths where it was torn off the house.
    ...[[-1.06, 0.4, 0.2], [1.08, 0.8, -0.3], [-1.1, 1.1, -0.15]].map(([x, y, t]) => part(box(0.36, 0.09, 0.07), '#c08a58', { p: [x, y, -0.05], r: [0, 0, t], ao: 0 })),
  ]);
  const rows = [0, 1, 2, 3, 4].map((k) => {
    const j = rig.joint(roof, 0, 0.12 + k * 0.29, 0);
    rig.put(j, Array.from({ length: 7 }, (_, i) => {
      const x = (i - 3 + (k % 2 ? 0.25 : -0.25)) * 0.294;
      return part(plate([[-0.142, 0.2], [0.142, 0.2], [0.142, -0.1], [0.075, -0.19], [-0.075, -0.19], [-0.142, -0.1]], 0.07), [TILE, '#c4502f', '#ea7a50', '#d9603c'][(i * 3 + k * 5) % 4], { p: [x, 0, 0.045], r: [-0.14, 0, 0], ao: 0 });
    }));
    return j;
  });
  // The chimney, and the snow of several winters.
  const chimney = rig.joint(roof, 0.62, 1.22, 0.02);
  rig.put(chimney, [
    part(box(0.36, 0.72, 0.36), '#b5714a', { p: [0, 0.22, 0.24], r: [-LEAN, 0, 0], ao: 0.3 }), part(box(0.44, 0.1, 0.44), '#e0a070', { p: [0, 0.45, 0.51], r: [-LEAN, 0, 0], ao: 0 }),
    part(turned([[0, 0.13], [0.24, 0.1], [0.26, 0.13]], 8), TILE, { p: [0, 0.48, 0.55], r: [-LEAN, 0, 0], ao: 0 }), part(rough(ico(0.2, 0), 0.03, 5), SNOW, { p: [-0.02, 0.52, 0.52], s: [1.1, 0.5, 1.1], r: [-LEAN, 0, 0], ao: 0 }),
  ]);
  rig.put(roof, [
    part(rough(tube([[-1.0, 1.5, 0.0], [-0.5, 1.54, 0.04], [0.1, 1.5, 0.05], [0.44, 1.52, 0.02]], (t) => 0.15 + 0.05 * Math.sin(t * 9), { sides: 5, steps: 7 }), 0.03, 4), SNOW, { ao: 0 }),
    part(rough(tube([[-1.04, 0.02, 0.06], [-0.55, 0.05, 0.1], [0, 0.0, 0.12], [0.55, 0.05, 0.1], [1.04, 0.02, 0.06]], (t) => 0.15 + 0.035 * Math.sin(t * 21), { sides: 5, steps: 11 }), 0.03, 8), SNOW, { ao: 0.1 }),
    part(rough(ico(0.3, 1), 0.04, 3), SNOW, { p: [-0.82, 1.2, 0.06], s: [1, 1, 0.4], ao: 0 }), part(rough(ico(0.22, 1), 0.03, 2), SNOW, { p: [0.06, 1.12, 0.08], s: [1.2, 0.8, 0.4], ao: 0 }),
  ]);
  // Icicles for teeth. They hang down whatever the roof does.
  const teeth = rig.joint(body, 0, -0.18, 0.66);
  rig.put(teeth, Array.from({ length: 9 }, (_, i) => part(cone(0.085, 0.3 + (i % 2) * 0.17, 5), i % 2 ? ICE : '#d6f6ff', { p: [(i - 4) * 0.165, -0.14 - (i % 2) * 0.08, 0.0], r: [Math.PI, 0, 0], ao: 0 })));
  // Two dormers of the kind that have an eyelid.
  const lids = SIDES.map((s) => {
    const j = rig.joint(roof, s * 0.47, 0.7, 0.1);
    rig.put(j, [
      part(tube([[-0.42, -0.1, -0.02], [-0.24, 0.14, 0.16], [0, 0.22, 0.22], [0.24, 0.14, 0.16], [0.42, -0.1, -0.02]], 0.105, { sides: 5, steps: 7 }), '#a83c28', { ao: 0 }),
      part(rough(tube([[-0.28, 0.2, 0.17], [0, 0.31, 0.25], [0.28, 0.2, 0.17]], (t) => 0.05 + 0.06 * Math.sin(t * Math.PI), { sides: 5, steps: 6 }), 0.02, 3), SNOW, { ao: 0 }),
    ]);
    return { s, j };
  });
  rig.put(roof, SIDES.map((s) => part(hull([[-0.1, 0, 0.36, 0.24], [0.06, 0, 0.32, 0.2], [0.12, 0, 0.2, 0.12]], 9), '#3a1c2a', { p: [s * 0.47, 0.68, 0.06], ao: 0 })));
  const iceleg = (x, z) => [x, -0.12, z];
  return [
    manyLegs(rig, { body, hips: [iceleg(0.92, 0.6), iceleg(0.96, 0.02), iceleg(0.88, -0.52)], foot: [0.08, 1.12], bend: [0, 0, 0], leg: [0.17, 0.1, 0.025], color: ICE, shin: '#d6f6ff', step: 0.3, lift: 0.16, rear: 0.3, push: 0.3, sink: 0.3, fall: 'none' }),
    pose(roof, { rest: [LEAN] }),
    pose(body, { wind: [-0.32, 0, 0, 0, 0.32], strike: [0.3, 0, 0, 0, -0.36, 0.2], rise: [-0.15, 0, 0, 0, 0.5], slam: [-0.02, 0, 0, 0, -0.24], draw: [-0.3, 0, 0, 0, 0.36, -0.1], loose: [0.2, 0, 0, 0, -0.34, 0.1], hit: [0, 0, 0.14], death: [0.1, 0, 0.06, 0, -0.82, 0.1] }), inStep(body, [0, 0, 0.05]),
    // It cocks its head to hear better.
    glance(body, { wide: 0.2, speed: 0.8 }), swing(body, [0.02, 0, 0.05], 1.1),
    (a) => { body.rotation.z += Math.sin(a.time * 40) * 0.03 * Math.max(0, a.draw - 0.5) * 2; },
    pose(teeth, { wind: [0.2, 0, 0, 0, 0, 0, 0.25], strike: [-0.1, 0, 0, 0, 0.16, 0, -0.45], slam: [0, 0, 0, 0, 0.2, 0, -0.7], draw: [0, 0, 0, 0, -0.08, 0, 0.35], loose: [0, 0, 0, 0, 0.1, 0, -0.6], death: [0.9, 0, 0, 0, 0.12, 0.25] }), swing(teeth, [0.05, 0, 0], 1.7),
    // What was only held by frost comes off row by row.
    rows.map((j, k) => (a) => {
      const slide = ease(Math.min(1, Math.max(0, a.death * 1.7 - (4 - k) * 0.06 - 0.25)));
      j.position.y -= slide * (0.55 + k * 0.1);
      j.position.z += Math.sin(slide * Math.PI) * 0.16 + slide * 0.07 * (k + 1);
      j.rotation.z += slide * (k % 2 ? 0.16 : -0.2);
    }),
    pose(chimney, { slam: [0.1], hit: [0, 0, -0.1], death: [0.5, 0, -1.1, 0.1, -0.2, 0.1] }),
    lids.map(({ s, j }) => pose(j, { tense: [-0.2, 0, -s * 0.12, 0, 0.09, 0], hit: [0.2, 0, 0, 0, -0.2], guard: [0.2, 0, 0, 0, -0.17], death: [0.3, 0, 0, 0, -0.3, -0.04] })), lids.map(({ s, j }) => swing(j, [0, 0, 0, 0, 0.035], 0.9, s)),
    eyes(rig, roof, [0.47, 0.66, 0.2], { look: 'round', r: 0.13, color: '#ffd873', socket: '#3a1c2a', turn: 0, tilt: 0.06 }),
    spray(rig, Array.from({ length: 9 }, (_, i) => part(cone(0.07, 0.42, 5), i % 2 ? ICE : '#d6f6ff', { p: [(i - 4) * 0.3, (i % 3) * 0.16, 0.5 + (i % 2) * 0.35], r: [1.9, 0, 0], ao: 0 })), { at: [0, 0.8, 0.8], to: [0, 0.5, 0.9] }),
  ];
}, { size: 1, light: 1.4, rough: 0.7, height: 2.0, throws: { tint: '#a6e6f5', spark: '#ffffff', size: 1, trail: 1, mouth: [1.2, 0.8] } });
