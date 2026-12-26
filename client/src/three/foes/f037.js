import * as THREE from 'three';
import { ease } from '../kit.js';
import { footfall } from '../monsters/rig.js';
import {
  SIDES, TAU, above, along, arm, cloth, coat, creature, cyl, disc, eyes, folds, fourLegs, glance, grade, hull, ico, inStep, lerp, lit, part, plate, pose, rough, shade, stretch, swing, taper, torus, trail, tube, turned,
} from './kit.js';

const MINT = '#7df5bd';
const TEAL = '#4fc9d8';
const VIOLET = '#9a6cf0';
const PINK = '#f08ad0';
const BIRCH = '#f3d9a8';
const PLUM = '#5b2a66';
const GOLD = '#f2bd55';

/** The northern lights, from their lower edge (0) to the sky (1). */
const aurora = (() => {
  const steps = [MINT, TEAL, VIOLET, PINK].map((c) => new THREE.Color(c));
  const out = new THREE.Color();
  return (k) => {
    const at = Math.min(2.999, Math.max(0, k * 3));
    return out.copy(steps[Math.floor(at)]).lerp(steps[Math.floor(at) + 1], at % 1);
  };
})();

/**
 * Somebody weaves the lights every night. She sits underneath with the seam ripper and takes them apart again, and what
 * comes off goes on the spool she has grown together with. When she stops, the sky gets it back.
 */
export const loomMother = creature((rig) => {
  const base = rig.joint();
  const spool = rig.joint(base);
  const wound = rig.joint(spool, 0, 0.3, 0);
  const wood = grade(shade(BIRCH, 0.62), BIRCH, 0, 0.3);
  rig.put(spool, [
    part(turned([[0, 1.16], [0.07, 1.34], [0.2, 1.34], [0.34, 1.02]], 16), wood),
    part(turned([[0.2, 0.42], [1.3, 0.42]], 10), shade(BIRCH, 0.75)),
    part(turned([[1.2, 0.56], [1.28, 0.74], [1.42, 0.74], [1.52, 0.5]], 14), grade(shade(BIRCH, 0.72), '#ffe9c0', 1.2, 1.45)),
    // Notches in the rim, so that it is seen to turn.
    ...Array.from({ length: 8 }, (_, i) => part(taper(0.12, 0.18, 0.05, 0.3, 0.34), i % 2 ? '#c8603f' : PLUM, { p: [Math.sin((i / 8) * TAU) * 1.13, 0.26, Math.cos((i / 8) * TAU) * 1.13], r: [Math.cos((i / 8) * TAU) * 0.42, (i / 8) * TAU, 0], ao: 0 })),
  ]);
  const rows = Array.from({ length: 9 }, (_, i) => i / 8);
  rig.put(wound, rows.flatMap((k, i) => {
    const r = 0.86 + Math.sin(0.35 + k * 2.3) * 0.27 - k * 0.12;
    const y = 0.06 + k * 0.84;
    const c = aurora(k).getStyle();
    return [part(torus(r, 0.095, 20), shade(c, i % 2 ? 0.86 : 1), { p: [0, y, 0], r: [Math.PI / 2 + (i % 2 ? 0.05 : -0.05), 0, 0], ao: 0.15 })];
  }).concat(part(turned([[0, 0.8], [0.3, 1.04], [0.6, 0.98], [0.9, 0.66]], 12), grade('#2c7a8c', '#6a3fa8', 0, 0.9), { ao: 0 })));

  const chest = rig.joint(base, 0, 1.44, 0);
  const head = rig.joint(chest, 0, 0.82, 0.34);
  rig.put(chest, [
    part(turned([[-0.06, 0.44], [0.2, 0.48], [0.56, 0.5], [0.8, 0.34], [0.9, 0.16]], 10), grade(shade(PLUM, 0.75), PLUM, 0, 0.7), { s: [1.1, 1, 0.9] }),
    // A shawl over the round back, crossed in front.
    part(folds(9, [[0.96, 0.2], [0.78, 0.46], [0.5, 0.66], [0.2, 0.74]], 0.07), grade('#b8364f', '#e25a5c', 0.2, 0.9), { s: [1.05, 1, 0.92], ao: 0 }),
    part(folds(9, [[0.22, 0.72], [0.1, 0.78]], 0.12), '#ffe6b8', { s: [1.05, 1, 0.92], ao: 0 }),
    part(ico(0.1, 0), GOLD, { p: [0, 0.62, 0.52], ao: 0 }),
  ]);
  rig.put(head, [
    part(rough(ico(0.46, 1), 0.02, 3), '#f6dcc0', { s: [0.98, 1, 0.92], ao: 0.12 }),
    part(hull([[0, 0, 0.1, 0.09], [0.24, -0.05, 0.1, 0.1], [0.36, -0.09, 0.05, 0.06]], 6), '#e8a98c', { p: [0, -0.04, 0.34], ao: 0 }),
    part(tube([[-0.13, -0.24, 0.37], [0, -0.2, 0.42], [0.13, -0.24, 0.37]], 0.025, { sides: 4, steps: 4 }), '#8a3a44', { ao: 0 }),
    // White hair, pinned up in a bun as big as a second head.
    part(rough(ico(0.5, 1), 0.03, 8), '#e9e2f6', { p: [0, 0.1, -0.12], s: [1, 0.96, 0.9], ao: 0.1 }),
    part(rough(ico(0.33, 1), 0.02, 2), '#ffffff', { p: [0, 0.52, -0.24], ao: 0.2 }), part(torus(0.24, 0.055, 9), '#e25a5c', { p: [0, 0.34, -0.18], r: [Math.PI / 2 - 0.35, 0, 0], ao: 0 }),
    ...SIDES.map((s) => part(rough(ico(0.17, 0), 0.02, 4), '#e9e2f6', { p: [s * 0.42, -0.02, 0.06], ao: 0 })),
    // The needle she always loses is in there.
    part(cyl(0.03, 0.02, 1.15, 5), GOLD, { p: [0.05, 0.56, -0.24], r: [0, 0.3, 1.2], ao: 0 }),
    ...SIDES.map((s) => part(torus(0.205, 0.045, 9), GOLD, { p: [s * 0.215, 0.05, 0.42], r: [-0.08, s * 0.24, 0], ao: 0 })), part(cyl(0.03, 0.03, 0.12, 4), GOLD, { p: [0, 0.07, 0.45], r: [0, 0, Math.PI / 2], ao: 0 }),
  ]);

  // Two arms hold the sky up, two take it apart.
  const skin = '#e8bfa4';
  const grip = (hand, s, ahead) => rig.put(hand, [part(ico(0.15, 0), skin, { ao: 0 }), ...[-1, 0, 1].map((f) => part(tube([[f * 0.07, 0, 0.04], [f * 0.1, ahead * 0.02, 0.22], [f * 0.09, -0.12, 0.32]], 0.045, { sides: 4, steps: 3 }), skin, { ao: 0 })), part(cyl(0.19, 0.15, 0.12, 8), '#ffe6b8', { p: [0, -0.02, -0.14], r: [Math.PI / 2, 0, 0], ao: 0 })]);
  const high = SIDES.map((s) => {
    const { hand } = arm(rig, { s, from: chest, shoulder: [0.46, 0.66, -0.1], hand: [1.46, 1.5, -0.3], r: [0.17, 0.14, 0.1], color: PLUM, sleeve: '#7a3b86', bend: [0.26, -0.34, 0.1] });
    grip(hand, s, 1);
    return hand;
  });
  const [picks, rips] = SIDES.map((s) => {
    const { hand } = arm(rig, { s, from: chest, shoulder: [0.5, 0.42, 0.14], hand: s > 0 ? [0.92, 0.2, 0.86] : [0.62, 0.36, 0.92], r: [0.16, 0.14, 0.1], color: PLUM, sleeve: '#7a3b86', bend: [0.3, -0.12, -0.06] });
    grip(hand, s, 1);
    return hand;
  });
  // The seam ripper: a hook, a point, and the red bead on it.
  const ripper = rig.joint(rips, 0, 0.02, 0.12);
  rig.put(ripper, [
    part(turned([[-0.5, 0.06], [-0.44, 0.11], [0, 0.09], [0.26, 0.12], [0.34, 0.06]], 7), '#c8603f', { r: [Math.PI / 2, 0, 0], ao: 0 }),
    part(tube([[0, 0, 0.3], [0, 0, 0.62], [0.02, 0.05, 1.2]], (t) => 0.055 - t * 0.035, { sides: 5, steps: 4 }), '#f4f7ff', { ao: 0 }),
    part(tube([[0, 0, 0.56], [-0.14, 0, 0.7], [-0.17, 0, 0.94]], (t) => 0.05 - t * 0.01, { sides: 5, steps: 4 }), '#f4f7ff', { ao: 0 }), part(ico(0.085, 0), '#ff4a48', { p: [-0.17, 0, 1.0], ao: 0 }),
  ]);

  // The piece of sky: a curtain in folds that leans back, bright along its lower edge.
  const span = 1.46;
  const mids = [-0.75, 0, 0.75].map((x) => rig.joint(chest, x, 1.5 + 0.55 * (1 - x * x), -0.42));
  // Its corners go where her hands go, until she lets go of them.
  const ends = SIDES.map((s) => rig.joint(chest, s * span, 1.5, -0.3));
  const hold = [ends[0], ...mids, ends[1]];
  const spots = [-span, -0.75, 0, 0.75, span];
  const share = along(0, hold, spots);
  const crest = (x) => 1.5 + 0.55 * (1 - (x / span) ** 2);
  const veil = (u, v) => {
    const x = (u * 2 - 1) * (span + 0.12);
    const fold = Math.sin(u * TAU * 2.5) * 0.17;
    // Over the top of her, and down again behind.
    return [x, crest(x) - 0.22 + (0.72 + 0.12 * Math.sin(u * 9)) * Math.sin(v * 2.3), -0.12 - v * 1.0 + fold];
  };
  rig.soft(chest, [part(cloth((u, v) => veil(u, 1 - v), 22, 5), (x, y, z) => aurora((-0.12 - z) / 1.05 + 0.06), { ao: 0, vary: 0.05 })], share);
  const hem = Array.from({ length: 23 }, (_, i) => veil(i / 22, 0));
  rig.soft(chest, [lit(tube(hem, 0.045, { sides: 4, steps: 34 }), '#b8ffdf')], share, rig.glow);
  // Where it has been picked already, the ends hang down.
  rig.soft(chest, [0.12, 0.2, 0.3, 0.42, 0.55, 0.68, 0.78, 0.9].map((u, i) => {
    const [x, y, z] = veil(u, 0);
    const long = 0.3 + (i % 3) * 0.14;
    return part(tube([[x, y, z], [x + 0.03, y - long * 0.5, z + 0.05], [x - 0.02, y - long, z + 0.02]], (t) => 0.045 - t * 0.02, { sides: 4, steps: 3 }), i % 2 ? MINT : '#c8ffe6', { ao: 0 });
  }), share);
  // Threads on their way from the sky to the spool, through her fingers.
  const snag = rig.joint(chest, -0.75, 1.81, -0.42);
  rig.span(snag, [0.1, -0.2, 0.22], picks, [0, 0.03, 0.16], 0.028, 0.028, '#b8ffdf', { seg: 4, ao: 0 });
  rig.span(picks, [0, -0.03, 0.16], spool, [-0.3, 1.0, 0.95], 0.028, 0.028, '#b8ffdf', { seg: 4, ao: 0 });

  // The spool stays on its foot whatever becomes of her.
  rig.stay.push(base);

  // What the sky gets back.
  const rings = [0, 1, 2, 3].map((i) => {
    const j = rig.joint(null, 0, 0.7, 0);
    rig.hidden.add(j.userData.bone);
    rig.put(j, [part(torus(0.95, 0.075, 18), aurora(i / 3).getStyle(), { r: [Math.PI / 2 + 0.12 * (i % 2 ? 1 : -1), 0, 0], ao: 0 })]);
    return { j, i };
  });
  // Up it goes, back where it came from.
  const freed = (j) => (a) => {
    const up = ease(Math.min(1, a.death * 1.25));
    j.position.y += up * 2.3;
    j.position.z -= up * 2.6;
    j.position.x *= 1 - up * 0.35;
    j.scale.multiplyScalar(1 - up * 0.6);
  };
  const wave = (a, k) => Math.sin(a.time * 1.5 - k * 1.3) * a.live;
  return [
    (a) => {
      // It turns as it goes, and leans round like a top.
      a.turns = a.stride / 2.2;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const lean = 0.06 * a.go;
      base.position.x += a.shake;
      base.position.y += Math.abs(lean) * 1.1 + a.fly * 0.5 + a.crouch * -0.02;
      base.position.z += a.strike * 0.3 - a.wind * 0.2 - a.crouch * 0.25 - a.hit * 0.2;
      base.rotation.x += Math.cos(a.turns * TAU) * lean - a.crouch * 0.05 + a.fly * 0.08 - a.hit * 0.08;
      base.rotation.z += Math.sin(a.turns * TAU) * lean;
      spool.rotation.y += a.time * 0.5 + a.stride * 1.6 + a.draw * 2.4 + a.crouch * 1.2 + a.fly * 3 - a.death * 5;
    },
    stretch(wound, { crouch: [0.05, -0.06], draw: [0.07, 0], death: [-0.52, 0] }),
    pose(chest, { wind: [-0.2, -0.3], strike: [0.35, 0.3], crouch: [0.26, 0, 0, 0, -0.16], fly: [0.12, 0, 0, 0, 0.12], draw: [-0.28, 0, 0, 0, 0.14, -0.05], loose: [0.5, 0, 0, 0, -0.08, 0.16], hit: [-0.28, 0.2], guard: [0.3, 0, 0, 0, -0.12], death: [0.95, 0.2, 0.1, 0, -0.26, 0.3] }), swing(chest, [0.03, 0.05, 0.03], 1.1), inStep(chest, [0, 0.1, -0.07]),
    pose(head, { rest: [-0.42], draw: [-0.3], loose: [-0.1, 0, 0, 0, 0.02, 0.1], crouch: [-0.1], fly: [-0.3], hit: [-0.3, 0, 0.2], guard: [0.25], death: [0.5, 0.3, 0.2] }), glance(head, { wide: 0.3, speed: 0.5 }), inStep(head, [0, 0, 0.08]),
    [...high, ...ends].map((j, i) => {
      const s = SIDES[i % 2];
      return [
        pose(j, { wind: [0, 0, 0, s * 0.1, 0.25, -0.3], strike: [0.4, 0, 0, 0, -0.3, 0.7], crouch: [0, 0, 0, -s * 0.5, -0.5, 0.1], fly: [0, 0, 0, s * 0.35, 0.35, -0.25], draw: [-0.3, 0, 0, s * 0.42, 0.62, -0.35], loose: [0.6, 0, 0, s * 0.05, -0.75, 1.35], hit: [0, 0, 0, -s * 0.1, -0.35, 0.1], guard: [0, 0, 0, -s * 0.75, -0.6, 0.9], death: i < 2 ? [0.3, 0, 0, s * 0.1, -0.55, 0.7] : [0, 0, 0, -s * 0.5] }),
        (a) => { j.position.y += wave(a, (i % 2) * 2) * 0.09; },
        i < 2 ? null : freed(j),
      ];
    }),
    [...mids, snag].map((j, i) => [
      pose(j, { wind: [0, 0, 0, 0, 0.25, -0.35], strike: [0.4, 0, 0, 0, -0.35, 0.8], crouch: [0, 0, 0, 0, -0.35, 0.1], fly: [0.2, 0, 0, 0, 0.5, -0.25], draw: [-0.25, 0, 0, 0, 0.75 - (i % 3 === 1 ? 0 : 0.12), -0.4], loose: [0.75, 0, 0, 0, -0.5, 1.75 - (i % 3 === 1 ? 0 : 0.2)], hit: [0, 0, 0, 0, -0.4, 0.2], guard: [0.3, 0, 0, 0, -0.5, 1.1], death: j === snag ? [0, 0, 0, 0, -1.3, 1.3] : [0] }),
      (a) => {
        j.position.z += wave(a, i % 3) * 0.16;
        j.position.y += wave(a, (i % 3) + 2) * 0.07;
      },
      j === snag ? null : freed(j),
    ]),
    pose(rips, { wind: [0, 0, 0, 0.2, 0.5, -0.5], strike: [0.2, 0, 0, -0.5, 0.05, 0.6], crouch: [-0.6, 0, 0, 0, 0.35, -0.4], fly: [0.5, 0, 0, -0.35, 0.2, 0.5], draw: [-1.1, 0, 0, 0.15, 0.7, -0.35], loose: [0.35, 0, 0, -0.35, 0.02, 0.62], hit: [-0.4, 0, 0, 0.2, 0.2], guard: [0, -0.9, 0, -0.5, 0.4, 0.1], death: [-0.9, 0.5, 0, 0.3, 0.45, 0.1] }), swing(rips, [0.08, 0.12, 0.05, 0, 0.03, 0.03], 1.7),
    // Pick, pick, pull.
    pose(picks, { draw: [-0.5, 0, 0, -0.4, 0.5, -0.3], loose: [0.2, 0, 0, 0.1, 0, 0.4], crouch: [0, 0, 0, 0, 0.2, -0.2], fly: [0, 0, 0, -0.3, 0.4], hit: [0, 0, 0, -0.2, 0.3], guard: [0, 0, 0, 0.3, 0.4], death: [-0.6, 0, 0, -0.3, 0.35, 0.05] }),
    (a) => {
      const pull = Math.max(0, Math.sin(a.time * 2.6)) ** 3 * (1 - a.tense) * a.live;
      picks.position.y += pull * 0.3 + Math.sin(a.time * 5.2) * 0.04 * a.calm;
      picks.position.z += pull * 0.12;
      picks.rotation.x -= pull * 0.5;
    },
    above(rips, [0, 0, 1.2], 0.1),
    rings.map(({ j, i }) => (a) => {
      const k = Math.min(1, Math.max(0, (a.death * 1.5 - i * 0.14)));
      j.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, k) * Math.PI) * (1 + k * 0.5)));
      j.position.y += k * (2.2 + i * 0.3);
      j.rotation.y += a.time * 2;
    }),
    eyes(rig, head, [0.215, 0.05, 0.42], { look: 'round', r: 0.165, color: '#9dffd2', socket: '#2a1838', turn: 0.24, tilt: -0.08 }),
  ];
}, { size: 1, light: 1.35, rough: 0.7, height: 3.9, throws: { tint: '#8dffd0', spark: '#d6b0ff', size: 1.1, trail: 3, mouth: [2.1, 1.1] } });

const RUST = '#e8702c';

/**
 * Long before there was a loom it was foxes that made the lights, running over the snow with their tails. This one has not
 * been told that they are made by hand now.
 */
export const foxFire = creature((rig) => {
  const body = rig.joint(null, 0, 0.6, -0.1);
  const chest = rig.joint(body, 0, 0.02, 0.34);
  const head = rig.joint(chest, 0, 0.3, 0.26);
  const fur = coat('#fff0d8', RUST, '#a8401f', -0.14, 0.2);
  rig.soft(body, [part(hull([[-0.42, 0.02, 0.09, 0.1], [-0.3, 0.02, 0.21, 0.22], [0, 0, 0.2, 0.2], [0.3, 0.02, 0.25, 0.27], [0.5, 0.1, 0.18, 0.22], [0.6, 0.16, 0.06, 0.09]], 8), fur)], along(2, [body, chest], [-0.05, 0.3]));
  rig.put(chest, [part(rough(ico(0.22, 0), 0.03, 5), '#fff4e0', { p: [0, 0.02, 0.2], s: [0.9, 1.1, 0.7], ao: 0 })]);
  rig.put(head, [
    part(hull([[-0.18, 0.06, 0.12, 0.13], [-0.08, 0.08, 0.29, 0.24], [0.1, 0.06, 0.28, 0.2], [0.26, -0.01, 0.14, 0.11], [0.5, -0.05, 0.055, 0.05]], 8), coat('#fff4e0', RUST, '#c24f20', -0.02, 0.26)),
    ...SIDES.map((s) => part(taper(0.02, 0.2, 0.26, 0.04, 0.12), '#fff4e0', { p: [s * 0.29, -0.02, 0.0], r: [0.2, 0, -s * 2.0], ao: 0 })),
    part(ico(0.065, 0), '#2c1a2c', { p: [0, -0.03, 0.5], ao: 0 }),
  ]);
  const ears = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.18, 0.22, -0.06);
    rig.put(j, [part(taper(0.02, 0.22, 0.42, 0.02, 0.1), '#b8481f', { p: [s * 0.04, 0.17, 0], r: [0, 0, -s * 0.22], ao: 0 }), part(taper(0.01, 0.13, 0.28, 0.02, 0.04), '#ffc9a0', { p: [s * 0.035, 0.13, 0.05], r: [0, 0, -s * 0.22], ao: 0 })]);
    return { s, j };
  });
  // The tail: one plume and the flames that lick out of it, over four joints.
  const line = [[0, 0.06, -0.4], [0, 0.26, -0.86], [0, 0.78, -1.2], [0, 1.4, -1.16], [0, 1.92, -0.72], [0, 2.06, -0.3]];
  const tail = [0, 1, 2, 3].reduce((list, i) => [...list, rig.joint(list[i - 1] ?? body, ...line[i].map((n, k) => n - (list.length ? line[i - 1][k] : 0)))], []);
  const curve = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)));
  const spots = curve.getSpacedPoints(40);
  // Where along the tail a point is, 0 at the root.
  const far = (x, y, z) => spots.reduce((best, p, i) => { const d = (p.y - y) ** 2 + (p.z - z) ** 2; return d < best[0] ? [d, i / 40] : best; }, [9, 0])[1];
  const stops = [0, 0.24, 0.47, 0.7];
  const bend = (...p) => {
    const k = far(...p);
    const i = Math.max(0, stops.findLastIndex((s) => s <= k));
    if (i === 3) return [[tail[3], 1]];
    const t = (k - stops[i]) / (stops[i + 1] - stops[i]);
    return [[tail[i], 1 - t], [tail[i + 1], t]];
  };
  const fat = (t) => 0.1 + 0.42 * Math.sin(Math.min(1, t * 1.06) ** 0.8 * Math.PI) * (1 - t * 0.25);
  const flame = (s, k, out, up) => {
    const p = curve.getPointAt(k);
    const q = curve.getPointAt(Math.min(1, k + 0.16));
    return tube([[0, p.y, p.z], [s * fat(k) * 0.9, (p.y + q.y) / 2, (p.z + q.z) / 2], [s * (fat(k) + out), q.y + up, q.z]], (t) => 0.2 * (1 - t) + 0.015, { sides: 5, steps: 5, squash: 0.7 });
  };
  const sky = (x, y, z) => aurora(far(x, y, z) * 1.15 - 0.08);
  rig.soft(body, [
    part(tube(line, fat, { sides: 8, steps: 15 }), sky, { ao: 0, vary: 0.12 }),
    ...SIDES.flatMap((s) => [[0.22, 0.2, 0.1], [0.42, 0.26, 0.16], [0.6, 0.22, 0.2], [0.76, 0.12, 0.16]].map(([k, out, up]) => part(flame(s, k, out, up), sky, { ao: 0 }))),
  ], bend);
  // Light runs up inside it.
  rig.soft(body, [-1, 0, 1].map((s) => lit(tube([0.16, 0.34, 0.52, 0.7, 0.9].map((k) => { const p = curve.getPointAt(k); const w = fat(k); const t = curve.getTangentAt(k); return [s * w * 0.55, p.y + t.z * w * (s ? -0.86 : -1.02), p.z - t.y * w * (s ? -0.86 : -1.02)]; }), (t) => 0.05 * Math.sin(0.3 + t * 2.7), { sides: 4, steps: 10 }), s ? '#8affd0' : '#d0fff0')), bend, rig.glow);
  return [
    fourLegs(rig, {
      body, chest, gait: 'trot', step: 0.5, lift: 0.14, rear: 0.45, push: 0.24, sink: 0.14, bob: 0.04, fall: 'side',
      front: { hip: [0.14, -0.08, 0.12], foot: [0.15, 0.42] }, back: { hip: [0.15, -0.06, -0.24], foot: [0.17, -0.36] },
      bend: [0, 0, 0.05, -1.6], leg: [0.1, 0.075, 0.055], color: RUST, shin: '#3a2030', shoe: () => [part(hull([[-0.06, 0.045, 0.06, 0.045], [0.06, 0.045, 0.08, 0.045], [0.14, 0.035, 0.05, 0.03]], 6), '#3a2030')],
    }),
    // Once round itself with the whole sky behind it.
    (a) => { body.rotation.y += a.slam * TAU - a.rise * 0.6; },
    pose(chest, { wind: [-0.1], strike: [0.2], guard: [0.1] }),
    pose(head, { rest: [-0.14], wind: [-0.2], strike: [0.3, 0, 0, 0, 0, 0.12], slam: [-0.1, 0, 0, 0, 0.14, 0.1], crouch: [0.2, 0, 0, 0, -0.14], fly: [0.1, 0, 0, 0, 0, 0.1], draw: [0.35, 0, 0, 0, -0.18, 0.04], loose: [-0.2], hit: [-0.4, 0.4], guard: [0.35], death: [0.3, 0.4] }), glance(head, { wide: 0.45, jerky: true, speed: 0.8 }), inStep(head, [0.04, 0, 0], { twice: true }),
    ears.map(({ s, j }) => pose(j, { tense: [-0.5, 0, -s * 0.35], hit: [-0.6, 0, -s * 0.4], guard: [-0.7, 0, -s * 0.3], death: [-0.4, 0, -s * 0.5] })),
    // The tail does the talking: up before a leap, over the head for a throw, flat out for the turn.
    tail.map((j, i) => pose(j, {
      wind: [0.12, 0, 0], strike: [-0.16, 0, 0], rise: [0.24, 0, 0], slam: [i ? -0.24 : -0.35, 0, 0], crouch: [0.2, 0, 0], fly: [i ? -0.3 : -0.4, 0, 0], draw: [-0.14, 0, 0], loose: [i ? 0.42 : 0.5, 0, 0], hit: [0.15, 0, 0.2], guard: [0.3, 0, 0], death: [i ? 0.12 : -0.3, 0, i ? 0.5 : 0.2],
    })),
    trail(tail, { sway: [0.05, 0, 0.13], speed: 2.1, lag: 0.8, drag: -0.13, whip: [0, 0, 0] }),
    tail.map((j, i) => stretch(j, { tense: [i ? 0.07 : 0, i ? 0.04 : 0], death: [i ? -0.16 : 0, i ? -0.16 : 0] })),
    eyes(rig, head, [0.155, 0.13, 0.175], { look: 'slit', r: 0.105, color: '#d0fff0', socket: '#3a1420', turn: 0.5, tilt: -0.5 }),
  ];
}, { size: 1.16, light: 1.4, rough: 0.85, height: 2.6, throws: { tint: '#8dffd0', spark: '#f0a0e0', size: 1, trail: 3, mouth: [2.0, 0.5] } });

const CORD = '#e23f86';

/** She has been at it for nine winters. It only pulls itself tighter, and it has begun to hold it against people. */
export const stubbornKnot = creature((rig) => {
  const [n, r, k] = [17, 0.168, 0.265];
  const mid = 1.3;
  // A trefoil knot, cut open below: the two ends are its legs.
  const at = (u) => {
    if (u < 0.14 || u > 0.86) {
      const s = u < 0.5 ? 1 : -1;
      const t = (u < 0.5 ? u : 1 - u) / 0.14;
      const [x, y, z] = at(0.14);
      return [s * lerp(0.36, x, t ** 0.7), lerp(0.05, y, t), (u < 0.5 ? 1 : -1) * lerp(-0.02, z, t)];
    }
    const t = lerp(Math.PI + 0.42, 3 * Math.PI - 0.42, (u - 0.14) / 0.72);
    return [(Math.sin(t) + 2 * Math.sin(2 * t)) * k * 1.06, mid + (Math.cos(t) - 2 * Math.cos(2 * t)) * k, -Math.sin(3 * t) * 0.2];
  };
  const V = (p) => new THREE.Vector3(...p);
  const points = Array.from({ length: 41 }, (_, i) => at(i / 40));
  const path = new THREE.CatmullRomCurve3(points.map(V)).getSpacedPoints(120);
  const tangent = (list, i) => list[Math.min(list.length - 1, i + 1)].clone().sub(list[Math.max(0, i - 1)]).normalize();
  const base = rig.joint();
  const spots = Array.from({ length: n }, (_, i) => Math.round((i / (n - 1)) * 120));
  const joints = spots.map((s) => rig.joint(base, ...path[s].toArray()));
  // Where the cord crosses itself nobody can tell from a point which strand it is on: the order of the corners can.
  const [sides, steps] = [9, 84];
  const inOrder = (what) => {
    let count = 0;
    return () => {
      const v = count++;
      const ring = Math.floor(v / (sides * 6));
      if (ring >= steps) return what(v < steps * sides * 6 + (sides - 2) * 3 ? 0 : steps, 0, 0);
      return what(ring, Math.floor((v % (sides * 6)) / 6), [2, 4, 5].includes(v % 6) ? 1 : 0);
    };
  };
  const weigh = inOrder((ring, side, next) => {
    const u = ((ring + next) / steps) * (n - 1);
    const i = Math.min(n - 2, Math.floor(u));
    return [[joints[i], 1 - (u - i)], [joints[i + 1], u - i]];
  });
  const [pink, gold, dark] = [CORD, '#ffd06a', '#b02a72'].map((c) => new THREE.Color(c));
  // Three strands laid round one another.
  const lay = inOrder((ring, side) => [pink, pink, pink, gold, gold, gold, dark, dark, dark][(side + ring) % 9]);
  rig.soft(base, [part(tube(points, r, { sides, steps }), lay, { ao: 0, vary: 0.06 })], weigh);
  // Capped ends, like those of a bootlace.
  const feet = [joints[0], joints[n - 1]];
  for (const j of feet) rig.put(j, [part(turned([[-0.05, 0.19], [0.05, 0.215], [0.26, 0.2], [0.32, 0.18]], 9), GOLD, { ao: 0.2 }), part(torus(0.2, 0.035, 9), '#fff0c0', { p: [0, 0.24, 0], r: [Math.PI / 2, 0, 0], ao: 0 })]);
  const face = rig.joint(base, 0, mid + 0.1, 0.36);
  rig.put(face, [part(plate(disc(0.31, 9, 0.8), 0.08), '#3a1038', { p: [0, 0, -0.05], ao: 0 })]);

  // Undone: one long line on the floor with a few old bends in it.
  const lies = spots.map((_, i) => { const u = i / (n - 1); return V([(u - 0.5) * 2.9 + Math.sin(u * 9) * 0.22, r + 0.01, Math.sin(u * 7.5 + 0.6) * 0.62]); });
  const turnsTo = spots.map((s, i) => new THREE.Quaternion().setFromUnitVectors(tangent(path, s), tangent(lies, i)));
  const still = new THREE.Quaternion();
  const heart = V([0, mid, 0]);
  const p = new THREE.Vector3();
  return [
    (a) => {
      a.turns = a.stride / 1.0;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const pull = a.tense * 0.13 - a.burst * 0.06 + a.guard * 0.14 + a.breath * 0.012;
      base.position.x += a.shake;
      const lean = a.go * 0.1 + a.strike * 0.12 + a.slam * 0.3 + a.loose * 0.2 - a.wind * 0.3 - a.rise * 0.28 - a.crouch * 0.1 + a.fly * 0.3 - a.hit * 0.3;
      const up = Math.abs(a.sway) * 0.05 + a.rise * 0.42 - a.slam * 0.42 - a.crouch * 0.38 + a.fly * 0.1 - a.guard * 0.2;
      const ahead = a.slam * 0.22 + a.strike * 0.1 - a.wind * 0.2 - a.crouch * 0.12 - a.hit * 0.16 + a.fly * 0.1;
      const loose = ease(Math.min(1, Math.max(0, (a.death - 0.04) / 0.6)));
      joints.forEach((j, i) => {
        const end = Math.min(i, n - 1 - i);
        // The knot moves as one, its ends stay where they stand.
        const own = Math.min(1, end / 2.2);
        p.copy(j.position).sub(heart).multiplyScalar(1 - pull * own);
        const [y, z] = [p.y, p.z];
        const [c, s] = [Math.cos(lean * own), Math.sin(lean * own)];
        p.y = y * c - z * s;
        p.z = y * s + z * c;
        const roll = (a.sway * 0.14 - a.breath * 0.01) * own;
        p.x += -p.y * roll;
        p.add(heart);
        p.y += up * own;
        p.z += ahead * own;
        // Wriggling, all along its length.
        p.x += Math.sin(a.time * 2 + i * 0.9) * 0.018 * own * a.live;
        if (loose) {
          p.lerp(lies[i], loose);
          p.y += Math.sin(loose * Math.PI) * 0.25;
        }
        j.position.copy(p);
        j.quaternion.copy(still).slerp(turnsTo[i], loose);
        if (!loose) j.rotation.x += lean * own;
      });
      for (const f of [0, 1]) {
        const s = f ? -1 : 1;
        const [foot, shin] = f ? [joints[n - 1], joints[n - 2]] : [joints[0], joints[1]];
        const [way, lift] = footfall(a.turns + (f ? 0.5 : 0), 0.5, 0.6);
        const fly = a.fly * 0.3 + a.rise * 0.12;
        foot.position.z += way * a.go * a.live + a.fly * -0.25;
        foot.position.y += (lift * 0.16 * a.go + fly) * a.live;
        foot.position.x += s * (a.crouch * 0.16 + a.slam * 0.2 + a.guard * 0.08) * a.live;
        shin.position.z += way * 0.6 * a.go * a.live + a.crouch * 0.12;
        shin.position.x += s * (a.crouch * 0.22 + a.slam * 0.2);
      }
      // One end leaves the ground, and cracks.
      const [whip, knee, hip] = joints;
      const [w, s] = [a.wind, a.strike];
      whip.position.x += w * 0.7 - s * 0.36;
      whip.position.y += w * 1.35 + s * 0.65;
      whip.position.z += -w * 0.85 + s * 2.75;
      whip.rotation.x += w * -0.9 - s * 1.5;
      knee.position.x += w * 0.62 - s * 0.1;
      knee.position.y += w * 0.6 + s * 0.42;
      knee.position.z += -w * 0.4 + s * 1.65;
      knee.rotation.x += -w * 0.5 - s * 1.4;
      hip.position.z += s * 0.5;
      hip.position.y += s * 0.05;
      hip.rotation.x -= s * 0.7;
      face.position.y += up;
      face.position.z += ahead + lean * 0.1;
      face.rotation.x += lean - 0.3;
      face.position.y = lerp(face.position.y, 0.3, loose);
      face.scale.setScalar(Math.max(0.001, 1 - loose * 2));
    },
    glance(face, { wide: 0.25, speed: 0.7 }),
    eyes(rig, face, [0.135, 0.02, 0.0], { look: 'angry', r: 0.115, color: '#fff2a8', socket: '#3a1038', turn: 0.1, tilt: 0 }),
  ];
}, { size: 1.18, light: 1.35, rough: 0.8, height: 2.1 });
