import { boar } from '../monsters/wilds.js';
import { keep } from './keep.js';
import {
  FLAT, SIDES, coat, cone, creature, disc, fourLegs, eyes, glance, grade, hull, ico, inStep, lit, manyLegs, octa, part, plate, pose, rough, shade, slab, stretch, swing, taper, torus, trail, tube, turned,
} from './kit.js';

export const rootboar = keep(boar);

const ASH = '#e3cfab';
const DUSK = '#4b3d58';
const CORD = '#cf3a30';

/**
 * Somebody tied its mouth shut so that the forest might have some peace. It grew three others, further back, and those
 * say over and over what went in last.
 */
export const howlback = creature((rig) => {
  const body = rig.joint(null, 0, 1.42, -0.6);
  const chest = rig.joint(body, 0, 0.1, 0.98);
  const head = rig.joint(chest, 0, 0.3, 0.74);
  const fur = coat(DUSK, '#7d6478', ASH, -0.45, 0.84);

  rig.put(body, [part(hull([[-0.82, -0.04, 0.2, 0.22], [-0.5, 0.04, 0.42, 0.44], [0.1, 0.04, 0.44, 0.46], [0.7, 0.1, 0.46, 0.5]], 9), fur)]);
  rig.put(chest, [part(hull([[-0.7, 0.04, 0.42, 0.46], [-0.2, 0.2, 0.68, 0.72], [0.28, 0.2, 0.64, 0.66], [0.7, 0.24, 0.38, 0.42]], 10), fur)]);
  /** A shock of hair that lies back over the shoulders. */
  const tuft = (x, y, z, turn, tilt, k = 1) => part(cone(0.19 * k, 0.86 * k, 4), grade(DUSK, shade(ASH, 1.05), y - 0.35, y + 0.35), { p: [x, y, z], r: [-1.05 + tilt, turn, -x * 0.9], ao: 0.3 });
  rig.put(chest, [
    ...[-0.62, -0.32, 0.32, 0.62].map((x) => tuft(x, 0.66 - Math.abs(x) * 0.5, 0.34, 0, 0.1)),
    ...[-0.74, -0.46, 0.46, 0.74].map((x) => tuft(x, 0.6 - Math.abs(x) * 0.45, -0.1, 0, -0.1, 1.1)),
    ...[-0.7, 0.7].map((x) => tuft(x, -0.06, 0.2, 0, -0.35)),
    tuft(0, 0.8, 0.52, 0, 0.2, 1.05),
  ]);
  rig.put(body, [-0.4, 0.4].flatMap((x) => [tuft(x, 0.32, 0.2, 0, -0.3, 0.85), tuft(x * 0.9, 0.22, -0.35, 0, -0.3, 0.8)]));

  rig.put(head, [
    part(hull([[-0.34, 0.08, 0.32, 0.3], [-0.05, 0.1, 0.4, 0.35], [0.26, 0, 0.27, 0.25], [0.62, -0.1, 0.18, 0.17], [0.96, -0.14, 0.13, 0.12]], 9), coat('#6a5668', '#b3a196', ASH, -0.2, 0.36)),
    part(octa(0.11), '#2a1c30', { p: [0, -0.06, 0.98], s: [1.2, 0.8, 0.9] }),
    ...SIDES.map((s) => part(taper(0.05, 0.3, 0.7, 0.05, 0.14, -0.12), grade('#6a5668', ASH, 0.3, 0.75), { p: [s * 0.31, 0.62, -0.16], r: [-0.2, 0, -s * 0.3] })),
    ...SIDES.map((s) => part(cone(0.13, 0.5, 4), shade(ASH, 0.92), { p: [s * 0.38, -0.02, -0.12], r: [-1.5, 0, -s * 0.6] })),
    // The cord, wound three times and knotted on top.
    ...[0.42, 0.54, 0.66].map((z, i) => part(torus(0.235 - i * 0.022, 0.05, 9), CORD, { p: [0, -0.07 - i * 0.018, z], r: [(i - 1) * 0.16, 0, 0] })),
    ...SIDES.map((s) => part(taper(0.2, 0.05, 0.3, 0.06, 0.06), CORD, { p: [s * 0.16, 0.2, 0.52], r: [-0.5, 0, s * 1.05] })),
  ]);

  // The mouths. Each is two lips on one hinge, with the way in between them.
  const mouth = (from, y, z, w, lean) => {
    const j = rig.joint(from, 0, y, z);
    const h = w * 0.66;
    const rim = (x) => h * Math.sqrt(1 - (x / w) ** 2);
    rig.put(j, [part(plate(disc(w * 0.86, 10), 0.03), '#2c0f1c', { p: [0, 0.05, 0], r: FLAT, s: [1, 0.8, 1], ao: 0 })]);
    rig.shine(j, [lit(plate(disc(w * 0.26, 8), 0.03), '#ff9d2e', { p: [0, 0.075, 0], r: FLAT, s: [1.3, 0.8, 1] })]);
    const lips = SIDES.map((s) => {
      const lip = rig.joint(j, 0, 0, 0);
      const arc = (k) => Array.from({ length: 9 }, (_, i) => -Math.cos((i / 8) * Math.PI) * w * k).map((x) => [x, rim(x / k) * k]);
      rig.put(lip, [
        part(ico(1, 1), grade('#8a7788', shade(ASH, 0.95), -0.1, h * 0.9), { p: [0, h * 0.12, s * h * 0.42], s: [w * 0.98, h * 0.82, h * 0.5] }),
        part(plate(arc(0.95), 0.02), '#4a1a2c', { p: [0, 0, -s * 0.01], ao: 0 }),
        part(tube(arc(1).map(([x, up]) => [x, up, 0.02 * s]), (t) => w * (0.1 + 0.05 * Math.sin(t * Math.PI)), { sides: 5, steps: 10 }), '#c8606a'),
        ...(s > 0 ? [-0.58, 0, 0.58] : [-0.3, 0.3]).map((x) => part(cone(w * 0.19, w * 0.78, 4), '#fff3d8', { p: [x * w, rim(x * w) + w * 0.22, -s * w * 0.12], r: [-s * 0.72, 0, -x * 0.35], ao: 0 })),
      ]);
      return lip;
    });
    return { j, lips, lean };
  };
  const mouths = [mouth(chest, 0.86, -0.12, 0.5, 0.12), mouth(body, 0.48, 0.14, 0.42, -0.06), mouth(body, 0.42, -0.44, 0.33, -0.3)];

  const tail = [[0, 0.06, -0.78], [0, 0.18, -0.46], [0, 0.02, -0.46]].reduce((list, p, i) => [...list, rig.joint(list[i - 1] ?? body, ...p)], []);
  tail.forEach((j, i) => rig.put(j, [part(hull([[0.08, 0, 0.09, 0.09], [-0.2, 0.04, [0.17, 0.23, 0.2][i], [0.17, 0.23, 0.2][i]], [i === 2 ? -0.75 : -0.56, 0.06, i === 2 ? 0.02 : 0.13, i === 2 ? 0.02 : 0.13]], 7), i === 2 ? ASH : coat(DUSK, '#8a7788', ASH, -0.2, 0.25))]));

  const paw = () => [
    part(hull([[-0.17, 0.1, 0.13, 0.1], [0.05, 0.12, 0.2, 0.12], [0.26, 0.09, 0.17, 0.09]], 7, 0.85), shade(DUSK, 1.05)),
    ...[-0.12, 0, 0.12].map((x) => part(cone(0.05, 0.2, 4), '#fff3d8', { p: [x, 0.07, 0.34], r: [1.7, 0, 0] })),
  ];
  return [
    fourLegs(rig, {
      body, chest, gait: 'trot', step: 1.05, lift: 0.26, bob: 0.07, roll: 0.05, rear: 0.34, push: 0.3, sink: 0.4, leg: [0.27, 0.17, 0.13], color: '#7a677c', shin: DUSK, shoe: paw, bend: [0.05, 0.05, 0.16, -1.5],
      front: { hip: [0.46, -0.1, 0.12], foot: [0.54, 0.6] }, back: { hip: [0.32, -0.04, -0.34], foot: [0.46, -1.12] },
    }),
    pose(chest, { wind: [-0.3, 0.3], strike: [0.2, -0.45], crouch: [0.2, 0, 0, 0, -0.1], fly: [-0.1] }), swing(chest, [0.015, 0, 0, 0, 0.02], 2),
    pose(head, { rest: [0.12], wind: [-0.4, 0.7, 0.3], strike: [0.35, -1.0, -0.3, 0, -0.1, 0.1], crouch: [0.35, 0, 0, 0, -0.2, 0.1], fly: [-0.35, 0, 0, 0, 0.1, 0.15], hit: [-0.2, 0.5], guard: [0.5], death: [0.4, 0.3] }), glance(head, { wide: 0.35, speed: 0.5 }), inStep(head, [0.06], { twice: true, lag: 1 }),
    // Drawn in, and then all of them at once.
    mouths.map(({ j, lips, lean }, i) => [
      pose(j, { rest: [lean] }), stretch(j, { tense: [0.18, 0.35], burst: [0.3, 0.1], hit: [0.1, -0.15], death: [0, -0.3] }),
      (a) => {
        const say = Math.max(0, Math.sin(a.time * 2.6 - i * 0.8)) * a.calm;
        const open = 0.1 + say * 0.2 + a.tense * 0.95 + a.burst * 0.7 + a.hit * 0.35 + a.death * 0.4;
        lips.forEach((lip, k) => { lip.rotation.x += SIDES[k] * open; });
      },
    ]),
    trail(tail, { sway: [0.04, 0.2, 0], speed: 1.8, drag: 0.08, whip: [-0.25, 0, 0], limp: [-0.3, 0.2, 0] }),
    eyes(rig, head, [0.22, 0.16, 0.2], { look: 'angry', r: 0.09, color: '#ffb84a', socket: '#2a1c30', turn: 0.55, tilt: -0.85 }),
  ];
}, { size: 1.06, light: 1.45, rough: 0.9 });

const FLESH = '#f0a06c';

/** The forest has ears. This one grew on a dead stump, and whatever it hears comes out below, through the bark. */
export const woodEar = creature((rig) => {
  const body = rig.joint(null, 0, 0.62, 0);
  const bark = grade('#3f2a30', '#8a5f48', -0.4, 0.35);
  rig.put(body, [
    part(rough(turned([[-0.36, 0.36], [-0.2, 0.5], [0.1, 0.44], [0.32, 0.47]], 9), 0.03, 5), bark),
    part(plate(disc(0.43, 9), 0.05), '#e8c890', { p: [0, 0.33, 0], r: FLAT, ao: 0 }),
    part(torus(0.27, 0.03, 9), '#b98a5a', { p: [0, 0.35, 0], r: FLAT }),
  ]);
  // Ears, large and small.
  const edge = [[-0.1, 0], [0.14, 0.02], [0.24, 0.2], [0.22, 0.48], [0.34, 0.8], [0.36, 1.08], [0.2, 1.38], [-0.12, 1.54], [-0.48, 1.46], [-0.72, 1.18], [-0.74, 0.84], [-0.6, 0.48], [-0.36, 0.18]];
  const small = (x, y, z, k, turn, s) => part(slab(edge.map(([u, v]) => [u * s * k, v * k]), 0.09, 0.02), shade(FLESH, 0.82), { p: [x, y, z], r: [-0.5, turn, 0] });
  rig.put(body, [small(-0.3, -0.12, -0.34, 0.42, 2.5, 1), small(0.42, -0.16, -0.12, 0.34, 1.7, -1)]);
  const ear = rig.joint(body, 0.1, 0.3, 0.02);
  const LEAN = -0.42;
  const on = (z = 0) => ({ p: [0, z * -Math.sin(LEAN), z * Math.cos(LEAN)], r: [LEAN, 0, 0] });
  const ridge = (pts, r, color, z) => part(tube(pts.map(([x, y]) => [x, y, 0]), r, { sides: 6, steps: 16 }), color, on(z));
  rig.put(ear, [
    part(slab(edge, 0.16, 0.03), grade('#a8543f', '#dd8358', 0.1, 1.1), on()),
    // The rim, the fold inside it, and the way in.
    ridge([[0.06, 0.66], [0.26, 0.82], [0.32, 1.08], [0.16, 1.38], [-0.12, 1.5], [-0.46, 1.42], [-0.68, 1.16], [-0.69, 0.84], [-0.54, 0.5], [-0.32, 0.2], [-0.06, 0.08]], (t) => 0.13 - t * 0.02, '#ffc08e', 0.1),
    ridge([[0.06, 1.14], [-0.22, 1.14], [-0.4, 0.92], [-0.36, 0.62], [-0.14, 0.38], [0.1, 0.34]], (t) => 0.07 + Math.sin(t * Math.PI) * 0.03, FLESH, 0.12),
    part(plate(disc(0.2, 9, 1.35), 0.05), '#451a2c', { p: [-0.1, 0.74 * Math.cos(LEAN) + 0.05, 0.74 * Math.sin(LEAN) + 0.11], r: [LEAN, 0, 0.35], ao: 0 }),
  ]);
  // What says it all again.
  const mouth = rig.joint(body, 0, -0.02, 0.46);
  const lips = (k) => [[-0.27, 0.05], [-0.1, 0.14], [0.08, 0.12], [0.28, 0.07], [0.22, -0.1], [0.02, -0.17], [-0.2, -0.12]].map(([x, y]) => [x * 1.25, y * 1.35]).map(([x, y]) => [x * k, y * k]);
  rig.put(mouth, [
    part(plate(lips(1.25), 0.07), '#2a1620', { r: [-0.15, 0, 0], ao: 0 }),
    ...[-0.23, -0.07, 0.1, 0.25].map((x, i) => part(taper(0.12, 0.02, 0.17, 0.05, 0.03), '#e8c890', { p: [x, 0.14 - (i % 2) * 0.03, 0.05] })),
    ...[-0.12, 0.09].map((x) => part(taper(0.02, 0.12, 0.14, 0.03, 0.05), '#e8c890', { p: [x, -0.17, 0.05] })),
  ]);
  rig.shine(mouth, [lit(plate(lips(0.8), 0.04), '#ffd45a', { p: [0, 0, 0.03], r: [-0.15, 0, 0] })]);
  return [
    manyLegs(rig, { body, ring: 5, hip: [0.34, -0.24], foot: 0.68, leg: [0.15, 0.11, 0.05], color: '#6a4638', shin: '#4f3434', bend: [0.12, 0.14, 0], step: 0.34, lift: 0.12, rear: 0.4, push: 0.22, sink: 0.16, fall: 'side' }),
    pose(ear, { wind: [-0.2, -0.5], strike: [0.5, 0.2], rise: [-0.45, 0, 0.12], slam: [0.62, 0, 0, 0, 0.05, 0.1], hit: [-0.3, 0, 0.3], guard: [0.9], death: [1.25, 0, 0.3] }), stretch(ear, { tense: [0.12, 0.2], burst: [0.1, -0.16], death: [-0.15, -0.35] }),
    // It turns to every sound.
    glance(ear, { wide: 0.75, jerky: true, speed: 0.55 }), swing(ear, [0.03, 0, 0.05], 2.2), inStep(ear, [0.08, 0, 0.1], { lag: 1 }),
    stretch(mouth, { tense: [-0.3, -0.3], burst: [0.35, 0.3], death: [0, -0.7] }), (a) => { mouth.scale.y *= 1 + Math.sin(a.time * 9) * 0.25 * a.calm; },
  ];
}, { size: 1.0, light: 1.4, rough: 0.9 });
