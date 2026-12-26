import { Vector3 } from 'three';
import { footfall } from '../monsters/rig.js';
import {
  SIDES, TAU, above, arm, box, cloth, creature, cyl, disc, dodeca, eyes, folds, glance, grade, hand, hull, ico, inStep, lerp, lit, loft, march, part, plate, pose, slab, spray, stretch, swing, taper, torus, tube, turned,
} from './kit.js';

const IVORY = '#fbeed6';
const GOLD = '#f2b63e';
const ROBE = '#5b4cc0';
const SHELL = '#ffc7a6';
const PINK = '#f07f86';

const V = new Vector3();
/** Keeps a hand on something held: `at` in the space of `held`, a joint of the same parent as the hand. */
const grips = (palm, held, at) => () => { palm.position.copy(V.set(...at).multiply(held.scale).applyQuaternion(held.quaternion).add(held.position)); };

/**
 * It led the choir that told the city which way was up, and it has kept the last note ever since, in both arms, like
 * something that could be taken from it. Instead of a head it has the shell they all sang into.
 */
export const cantor = creature((rig) => {
  const base = rig.joint(null, -0.3, 0, 0);
  const robe = rig.joint(base);
  const chest = rig.joint(base, 0, 1.55, 0);
  const head = rig.joint(chest, 0, 0.52, -0.02);
  const cloth0 = grade('#2f2a78', ROBE, 0, 1.4);
  rig.put(robe, [
    part(folds(10, [[1.62, 0.36], [1.1, 0.5], [0.5, 0.74], [0.04, 0.98]], 0.12), cloth0, { ao: 0 }),
    part(folds(10, [[0.2, 0.93], [0.02, 1.02]], 0.12), GOLD, { ao: 0 }),
  ]);
  // The white over the robe, pleated, and a ruff wide enough to sing over.
  const smock = rig.joint(chest);
  rig.put(smock, [part(folds(11, [[0.28, 0.3], [0.1, 0.62], [-0.3, 0.72], [-0.72, 0.86]], 0.09), grade('#d9cbd8', IVORY, -0.8, 0), { ao: 0 })]);
  rig.put(chest, [
    part(cloth((u, v) => {
      const a = u * TAU;
      const r = 0.2 + v * 0.5;
      return [Math.sin(a) * r, 0.3 + (Math.round(u * 28) % 2 ? 0.1 : -0.06) * v + v * 0.05, Math.cos(a) * r];
    }, 28, 2), IVORY, { ao: 0 }),
    part(turned([[0.1, 0.24], [0.6, 0.17]], 8), PINK),
  ]);

  // A conch: whorls to the back, knobs on their shoulders, and a mouth that is all of the front.
  const LIE = [Math.PI / 2, 0, 0];
  const lip = (k, z, wide) => Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU;
    // Drawn out to one side and up, as conches are.
    const r = k * (1 + (0.12 + 0.18 * wide) * Math.cos(a - 0.6) + (i % 2 ? 0.07 : 0) * wide);
    return [Math.sin(a) * r, Math.cos(a) * r * 1.1, z + (Math.cos(a - 0.6) * 0.16 + (i % 2) * 0.07) * wide];
  });
  const shell = (x, y, z) => grade('#c9705e', SHELL, -1.25, 0.1)(0, z);
  rig.put(head, [
    part(turned([[-1.5, 0], [-1.3, 0.12], [-1.22, 0.24], [-1.0, 0.25], [-0.9, 0.42], [-0.62, 0.42], [-0.5, 0.64], [-0.2, 0.62], [-0.14, 0.5]], 10), shell, { p: [0, 0.34, 0], r: LIE, ao: 0.2 }),
    ...[[-0.9, 0.42, 6, 0.13], [-0.5, 0.64, 7, 0.19]].flatMap(([z, r, n, big]) => Array.from({ length: n }, (_, i) => {
      const a = ((i + 0.5) / n) * TAU;
      return part(turned([[-0.05, big * 0.75], [big * 1.5, 0]], 5), IVORY, { p: [Math.sin(a) * r * 0.94, 0.34 + Math.cos(a) * r * 0.94, z], r: [-0.4 * Math.cos(a), 0, -a], ao: 0 });
    })),
    // The mouth is a funnel, and as pink as a throat inside.
    ...[[0.5, -0.16, 0, 0.62, 0.14, 0.4], [0.62, 0.14, 0.4, 0.92, 0.42, 1]].map(([k0, z0, w0, k1, z1, w1]) => part(cloth((u, v) => {
      const i = Math.round(u * 12) % 12;
      const [a, b] = [lip(k0, z0, w0)[i], lip(k1, z1, w1)[i]];
      return [lerp(a[0], b[0], v), lerp(a[1], b[1], v) + 0.34, lerp(a[2], b[2], v)];
    }, 12, 1), (x, y, z) => grade('#8c2456', PINK, -0.1, 0.42)(0, z), { ao: 0 })),
    part(tube(lip(0.93, 0.42, 1).map(([x, y, z]) => [x, y + 0.34, z]), 0.075, { sides: 5, steps: 24, closed: true }), IVORY, { ao: 0 }),
    part(plate(disc(0.56, 10), 0.03), '#3a0c2c', { p: [0.03, 0.38, -0.12], ao: 0 }),
    part(hull([[-0.2, 0, 0.2, 0.05], [0.16, 0.04, 0.24, 0.09], [0.42, 0.02, 0.14, 0.05]], 7), '#ff9da0', { p: [0, -0.04, 0], ao: 0 }),
  ]);
  const stalks = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.3 + 0.2, 1.24, 0.42);
    rig.put(j, [part(tube([[0, 0.02, 0], [s * 0.06, 0.14, 0.05], [s * 0.18, 0.34, 0.1]], (t) => 0.1 - t * 0.03, { sides: 6, steps: 5 }), PINK, { ao: 0 }), part(ico(0.19, 1), '#fff4dc', { p: [s * 0.2, 0.44, 0.12], ao: 0 })]);
    rig.shine(j, [lit(ico(0.115, 1), '#ffd44a', { p: [s * 0.21, 0.49, 0.23] })]);
    return j;
  });

  // The last note.
  const note = rig.joint(chest, 1.12, -0.2, 0.62);
  const gold = grade('#c97f1e', '#ffd766', -1.2, 1.4);
  rig.put(note, [
    part(ico(0.56, 1), gold, { p: [-0.24, -0.84, 0], r: [0, 0, 0.42], s: [1.2, 0.84, 0.85], ao: 0.1 }),
    part(turned([[-0.9, 0.11], [1.75, 0.1]], 6), gold, { p: [0.3, 0, 0] }),
    // Its flag, the shape everybody knows.
    part(slab([[0, 1.75], [0.1, 1.36], [0.5, 1.0], [0.8, 0.5], [0.7, -0.12], [0.58, 0.32], [0.34, 0.6], [0, 0.84]], 0.22, 0.04), gold, { p: [0.35, 0, 0], ao: 0 }),
  ]);
  // It gleams, as something does that is polished every day.
  rig.shine(note, [lit(tube([[-0.52, -0.66, 0.26], [-0.34, -0.46, 0.33], [-0.08, -0.4, 0.34], [0.08, -0.46, 0.3]], (t) => 0.075 * Math.sin(Math.min(0.97, t + 0.06) * Math.PI) + 0.012, { sides: 5, steps: 7 }), '#fff3b4')]);

  const hands = SIDES.map((s) => {
    const { hand: palm } = arm(rig, { s, from: chest, shoulder: [0.5, 0.06, 0.04], hand: s > 0 ? [1.3, -0.3, 0.6] : [0.6, 0.2, 0.8], r: [0.15, 0.2, 0.17], color: IVORY, bend: s > 0 ? [0.22, -0.12, -0.2] : [-0.26, -0.24, 0.16] });
    rig.put(palm, [part(turned([[-0.16, 0.26], [0.02, 0.2]], 8), IVORY, { p: [0, 0, -0.1], r: LIE }), ...hand(s, PINK, { r: 0.13, fingers: 3, curl: 0.7 })]);
    return palm;
  });
  // What is sung goes round it in rings.
  const rings = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU;
    const at = [Math.sin(a) * 1.5, (i % 3) * 0.14, Math.cos(a) * 1.5];
    return [part(ico(0.13, 0), GOLD, { p: at, s: [1.2, 0.8, 0.8] }), part(box(0.05, 0.42, 0.05), GOLD, { p: [at[0] + 0.12, at[1] + 0.2, at[2]] })];
  }).flat();
  const loose = (a) => Math.max(a.draw, a.loose, Math.min(1, a.death * 1.5));
  return [
    march(rig, { base, w: 1.3, d: 1.2, step: 0.5, rock: 0.07, turn: 0.14, bow: 0.1, jump: 0.3, fall: 'none' }),
    stretch(robe, { rise: [-0.08, 0.08], draw: [0.12, 0], slam: [0.1, -0.08], death: [0.35, -0.9] }), stretch(smock, { death: [0.1, -0.75] }),
    pose(chest, { wind: [-0.16, 0.45], strike: [0.4, -0.4, 0, 0, -0.1, 0.15], rise: [-0.22, 0, 0, 0, 0.12], slam: [0.35, 0, 0, 0, -0.14, 0.1], draw: [-0.2], loose: [0.15], hit: [-0.2], guard: [0.2], death: [0.25, 0.3, 0, 0, -1.32, 0] }), swing(chest, [0.03, 0, 0.03, 0, 0.02], 1.4), inStep(chest, [0, 0.05, -0.05]),
    // It sings with its whole head.
    pose(head, { rest: [-0.72], wind: [-0.15, -0.3], strike: [0.45, 0.3], rise: [-0.3], slam: [0.5], draw: [-0.25, 0, 0, 0, 0.1, 0, 0.12], loose: [0.42, 0, 0, 0, 0, 0.1, 0.22], hit: [-0.3], guard: [0.5], death: [0.5, 0.6, 0.6, -0.4, 0.02, 0.35] }), swing(head, [0.05, 0.12, 0.06], 1.4, 0.6), glance(head, { wide: 0.15, speed: 0.4 }), inStep(head, [0.05, 0, 0.06], { twice: true }),
    stalks.map((j, i) => [swing(j, [0.1, 0.12, 0.08], 2.1, i * 2), pose(j, { tense: [-0.2, 0, -SIDES[i] * 0.35], hit: [0.5], guard: [0.5], death: [0.7] })]),
    // Lifted and brought down like an axe; or let go, for as long as a breath lasts. In the end it goes where notes go.
    pose(note, { rest: [-0.12, -0.1, -0.1], wind: [-0.75, 0.2, 0, 0, 0.75, -0.25], strike: [1.6, 0.15, 0, -0.6, 0.05, 0.55], rise: [0.1, 0, 0, -0.8, 1.35, 0.15], slam: [0.25, 0, 0, -0.75, -0.05, 0.75], draw: [0, 0.1, 0, -0.55, 2.3, -0.75, 0.15], loose: [0, 1.5, 0, -0.62, 1.9, -0.4, 0.3], guard: [0, 0, 0.9, -0.5, 0.35, 0.1], hit: [0, 0, 0.15, 0, 0, -0.1], death: [0, 2.6, 0, 0, 3.0, -0.4, -0.5] }), swing(note, [0.02, 0, 0.03, 0, 0.02], 1.4), above(note, [-0.24, -1.33, 0], 0.06), above(note, [0.3, 1.7, 0], 0.16),
    (a) => { note.rotation.y += Math.sin(a.time * 2) * 0.25 * a.draw; },
    hands.map((palm, i) => {
      const grip = grips(palm, note, i ? [0.28, 0, -0.02] : [0.26, 0.55, 0.04]);
      const s = SIDES[i];
      const free = new Vector3();
      return (a) => {
        free.copy(palm.position).add(V.set(i ? 0.1 : -0.75, a.draw * 0.75 - a.death * 0.5 + 0.1, -0.35 + a.loose * 0.3));
        grip();
        palm.position.lerp(free, loose(a));
        palm.rotation.x -= a.draw * 0.9;
        palm.rotation.z += s * a.draw * 0.3;
      };
    }),
    spray(rig, rings, { at: [0, 1.5, 0], to: [0, 0.4, 0.2] }),
  ];
}, { size: 1.08, light: 1.4, rough: 0.6, height: 3.2, throws: { tint: '#ffd766', spark: '#fff6cf', size: 1.1, trail: 2, mouth: [2.6, 0.7] } });

const BRASS = '#ffd070';

/** The choir is long gone. Somebody forgot to stop the beat, and it has begun to look for people to keep to it. */
export const drownedMetronome = creature((rig) => {
  const base = rig.joint();
  const [w, d, h] = [1.16, 1.0, 1.62];
  const wood = grade('#6e3422', '#c87a44', 0.1, h);
  rig.put(base, [
    part(taper(w * 0.98, w * 1.08, 0.2, d * 0.98, d * 1.08), '#6b3322', { p: [0, 0.2, 0] }),
    part(taper(0.42, w * 0.92, h - 0.3, 0.36, d * 0.92), wood, { p: [0, 0.3 + (h - 0.3) / 2, 0], ao: 0 }),
    part(taper(0.5, 0.5, 0.09, 0.44, 0.44), BRASS, { p: [0, h, 0] }),
    ...SIDES.flatMap((s) => SIDES.map((f) => part(dodeca(0.13), BRASS, { p: [s * w * 0.44, 0.11, f * d * 0.44] }))),
    // Brass down all four edges.
    ...SIDES.flatMap((s) => SIDES.map((f) => part(tube([[s * w * 0.45, 0.32, f * d * 0.45], [s * 0.2, h, f * 0.17]], 0.045, { sides: 4, steps: 1 }), BRASS))),
  ]);
  // The front lies back like a face; everything on it leans with it.
  const lean = -Math.atan((d * 0.46 - 0.18) / (h - 0.3));
  const front = rig.joint(base, 0, 0.34, d * 0.46);
  const on = (y) => [0, y * Math.cos(lean), y * Math.sin(lean)];
  rig.put(front, [
    part(plate([[-0.36, 0.1], [0.36, 0.1], [0.19, 1.12], [-0.19, 1.12]], 0.06), '#fff0cc', { p: [0, 0, 0.02], r: [lean, 0, 0], ao: 0 }),
    ...[0.2, 0.32, 0.44, 0.56].map((y, i) => part(box(i % 2 ? 0.22 : 0.36, 0.045, 0.03), '#7c4630', { p: [0, on(y)[1], on(y)[2] + 0.06], r: [lean, 0, 0], ao: 0 })),
  ]);
  const beat = rig.joint(front, 0, 0.04, 0.12);
  rig.put(beat, [
    part(cyl(0.045, 0.055, 1.96, 6), '#e8eef2', { p: [0, 0.98, 0] }),
    part(dodeca(0.12), BRASS),
    // The weight: where it sits is how fast it goes. It sits high.
    part(slab([[-0.3, 0.24], [0.3, 0.24], [0.2, -0.22], [-0.2, -0.22]], 0.2, 0.04), grade('#d18a2c', BRASS, 1.1, 1.6), { p: [0, 1.42, 0] }),
    part(turned([[-0.02, 0.06], [0.06, 0.1], [0.16, 0]], 6), '#e8eef2', { p: [0, 1.94, 0] }),
  ]);
  const key = rig.joint(base, w * 0.4, 0.62, 0);
  rig.put(key, [part(cyl(0.05, 0.05, 0.3, 6), BRASS, { p: [0.12, 0, 0], r: [0, 0, Math.PI / 2] }), ...SIDES.map((s) => part(torus(0.12, 0.05, 8), BRASS, { p: [0.32, s * 0.14, 0], r: [0, Math.PI / 2, 0] }))]);
  // It is only seen once.
  const coil = rig.joint(base, 0, h, 0);
  rig.hidden.add(coil.userData.bone);
  rig.put(coil, [part(tube(Array.from({ length: 25 }, (_, i) => [Math.sin(i * 0.9) * (0.15 + i * 0.006), i * 0.05, Math.cos(i * 0.9) * (0.15 + i * 0.006)]), 0.035, { sides: 4, steps: 40 }), '#e8eef2'), part(dodeca(0.14), BRASS, { p: [0.1, 1.28, 0] })]);
  return [
    march(rig, { base, w: 1.05, d: 0.95, step: 0.42, rock: 0.24, turn: 0.1, bow: 0.3, jump: 0.35, fall: 'side' }),
    pose(base, { rise: [0, 0, 0, 0, 0.45], slam: [0, 0.3] }),
    // Tick, and it waits, and tock.
    (a) => {
      const t = Math.sin(a.time * 3.4);
      const beatOf = Math.sign(t) * Math.abs(t) ** 0.6;
      const own = beatOf * 0.52 * a.calm + a.sway * -0.62;
      beat.rotation.z += own * (1 - a.tense);
    },
    pose(beat, { rest: [lean], wind: [-0.55, 0, 0.95], strike: [2.05, 0, -0.35], rise: [-0.5, 0, 0.2], slam: [2.0, 0, 0], draw: [-0.3, 0, -0.9], loose: [0.7, 0, 0.6], guard: [0.1, 0, 0.7], hit: [-0.3, 0, -0.5], death: [0.4, 0, -0.9] }), above(beat, [0, 1.95, 0], 0.12), above(beat, [0, 1.42, 0.1], 0.24),
    (a) => { key.rotation.x += a.time * 1.6 * a.live + a.tense * 2; },
    (a) => { const k = Math.min(1, Math.max(0, a.death * 3 - 0.9)); coil.scale.set(Math.max(0.001, k), Math.max(0.001, k * (1.1 + Math.sin(a.death * 22) * 0.3 * a.live)), Math.max(0.001, k)); coil.rotation.x += Math.sin(a.death * 17) * 0.35 * a.live; },
    eyes(rig, front, [0.19, on(0.86)[1], on(0.86)[2] + 0.07], { look: 'angry', r: 0.15, color: '#ffd23c', socket: '#4a1f1c', turn: 0, tilt: lean }),
  ];
}, { size: 1.16, light: 1.4, rough: 0.55, height: 2.4 });

const CRIMSON = '#d3344a';

/** It gave the choir its breath, and got none back. It takes a very deep one before it does anything at all. */
export const squeezebox = creature((rig) => {
  const root = rig.joint();
  const R = 0.62;
  const half = 0.5;
  const ends = SIDES.map((s) => rig.joint(root, s * half, 0.72, 0));
  const mid = rig.joint(root, 0, 0.72, 0);
  const six = (r) => Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * TAU) * r, Math.cos((i / 6) * TAU) * r]);
  // Folds, laid from one end to the other: ridges light, valleys dark.
  const N = 13;
  const fold = Array.from({ length: N }, (_, i) => {
    const x = lerp(-half, half, i / (N - 1));
    const r = i % 2 ? R * 1.02 : R * 0.76;
    return six(r).map(([z, y]) => [x, y, z]);
  });
  const ridge = grade('#6a1230', CRIMSON, R * 0.72, R * 0.86);
  rig.soft(mid, [
    part(loft(fold), (x, y, z) => ridge(0, Math.hypot(y, z)), { ao: 0 }),
    // Gilt along every ridge.
    ...Array.from({ length: (N - 1) / 2 }, (_, i) => {
      const x = lerp(-half, half, (i * 2 + 1) / (N - 1));
      return part(tube(six(R * 1.03).map(([z, y]) => [x, y, z]), 0.03, { sides: 4, steps: 6, closed: true }), '#ffd98a', { ao: 0 });
    }),
  ], (x) => {
    const k = Math.min(1, Math.max(0, x / half / 2 + 0.5));
    // The middle keeps to itself, so that it can sag.
    const m = 1 - Math.abs(k * 2 - 1);
    return [[mid, m], [k > 0.5 ? ends[1] : ends[0], 1 - m]];
  });
  ends.forEach((j, i) => {
    const s = SIDES[i];
    const face = (r, x, thick, color) => part(cyl(r, r, thick, 6), color, { p: [s * x, 0, 0], r: [0, 0, Math.PI / 2] });
    rig.put(j, [
      face(R * 1.12, 0.07, 0.16, '#4a63b8'), face(R * 1.04, 0.17, 0.08, IVORY), face(R * 0.68, 0.22, 0.05, GOLD),
      // Buttons, worn; and the strap for a hand that is not there.
      ...[0, 1, 2, 3, 4, 5].map((k) => part(cyl(0.055, 0.055, 0.08, 6), k % 2 ? '#4a2038' : '#fffaf0', { p: [s * 0.27, 0.12 - Math.floor(k / 3) * 0.2, (k % 3 - 1) * 0.18], r: [0, 0, Math.PI / 2] })),
      part(tube([[s * 0.2, 0.46, -0.1], [s * 0.42, 0.24, -0.12], [s * 0.42, -0.2, -0.12], [s * 0.2, -0.42, -0.1]], 0.055, { sides: 4, steps: 6, squash: 2 }), '#7a3b2a'),
      // It stands on two brass feet at each end.
      ...SIDES.map((f) => part(hull([[-0.16, 0, 0.1, 0.08], [0.04, 0.01, 0.13, 0.1], [0.22, -0.01, 0.09, 0.07]], 6), GOLD, { p: [s * 0.08, -0.63, f * 0.3] })),
    ]);
  });
  const face = rig.joint(mid, 0, 0.46, 0.5);
  const puff = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9 - 0.5) * 2.4;
    const at = [Math.sin(a) * (0.8 + (i % 2) * 0.3), (i % 3) * 0.22, Math.cos(a) * (0.7 + (i % 2) * 0.3)];
    return [part(ico(0.1, 0), '#ffe3a0', { p: at, s: [1.2, 0.8, 0.8] }), part(box(0.035, 0.32, 0.035), '#ffe3a0', { p: [at[0] + 0.09, at[1] + 0.16, at[2]] })];
  }).flat();
  return [
    (a) => {
      a.turns = a.stride / 1.0;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      // Breathing out takes longer than breathing in.
      const lung = Math.sin(a.time * 2.2 + Math.sin(a.time * 2.2) * 0.5) * 0.13 * a.live * (1 - a.tense);
      const wide = lung + a.wind * 0.5 + a.rise * 0.42 + a.draw * 0.62 + a.crouch * -0.2 + a.slam * 0.6 - a.strike * 0.28 - a.loose * 0.3 - a.guard * 0.26 + a.hit * 0.3 + a.death * 0.42;
      const arch = a.wind * 0.55 + a.draw * 0.6 + a.rise * 0.2 - a.slam * 0.1 + a.hit * 0.2;
      root.position.x += a.shake * 2;
      root.position.z += a.strike * 0.5 + a.loose * 0.15 - a.wind * 0.2 - a.hit * 0.15;
      root.rotation.y += -a.rise * 0.9 + a.slam * TAU * 0.9 + (a.past ? a.slam * TAU * 0.1 : 0);
      root.position.y += a.slam * 0.12;
      ends.forEach((j, i) => {
        const s = SIDES[i];
        const [ahead, up] = footfall(a.turns + (s > 0 ? 0.5 : 0), 0.5, 0.5);
        j.position.x += s * wide;
        j.position.y += up * 0.26 * a.go + arch * 0.1 + a.rise * 0.35;
        j.position.z += ahead * a.go - a.wind * 0.12;
        // Wide open it stands like a fan; shut it stands like a box.
        j.rotation.z += -s * arch * 0.75 * a.live - s * a.death * 1.5;
        j.rotation.x += -up * 0.25 * a.go;
        j.rotation.y += s * (a.wind * 0.3 - a.strike * 0.25);
        j.position.y -= a.death * 0.6;
      });
      mid.position.y += arch * 0.34 + a.rise * 0.35 - a.death * 0.5 - Math.max(0, wide) * 0.12 * a.live;
      mid.position.z += (ends[0].position.z + ends[1].position.z) / 2 + a.wind * 0.12;
      mid.scale.y *= 1 - a.death * 0.72;
      mid.scale.z *= 1 + a.strike * 0.14 + a.loose * 0.14 - a.wind * 0.08;
    },
    eyes(rig, face, [0.17, 0, 0], { look: 'sad', r: 0.15, color: '#ffe06a', socket: '#3a0f22', turn: 0.12, tilt: -0.75 }),
    pose(face, { tense: [0, 0, 0, 0, 0.04, 0, 0.2], death: [0, 0, 0, 0, 0.12, 0, -0.3] }),
    spray(rig, puff, { at: [0, 0.7, 0.4], to: [0, 0.3, 0.8] }),
  ];
}, { size: 1.05, light: 1.4, rough: 0.6, height: 1.6, throws: { tint: '#ffd98a', spark: '#fff6cf', size: 0.95, trail: 1, mouth: [0.9, 0.7] } });
