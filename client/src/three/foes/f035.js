import { ease } from '../kit.js';
import {
  SIDES, TAU, above, along, box, cone, creature, disc, eyes, fourLegs, glance, grade, hop, hull, ico, inStep, lerp, lit, loft, manyLegs, octa, part, plate, pose, rough, shade, slab, spray, stretch, swing, taper, trail, tube, turned,
} from './kit.js';

const HAIR = ['#8a4a28', '#b4682f', '#6e3a24'];
const TURF = ['#c6e66a', '#93c94e', '#6aa843'];
const WOOD = '#d9a35c';
const PAINT = '#d8432e';
const IVORY = '#fff3d8';
const LAMP = '#ffc24a';

const lock = (from, to, r, color) => part(tube([from, from.map((n, i) => (n + to[i]) / 2 + (i === 1 ? 0.04 : 0)), to], (t) => r * (1 - t) ** 0.7 + 0.015, { sides: 4, steps: 3 }), color, { ao: 0.1 });
/** A flower that lies on a roof falling away to the side `s` by `slope`. */
const flower = (p, r, color, s, slope) => {
  const flat = (g) => g.rotateX(-Math.PI / 2).rotateZ(-s * slope);
  return [part(flat(plate(Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * r * (i % 2 ? 0.55 : 1), Math.cos((i / 10) * TAU) * r * (i % 2 ? 0.55 : 1)]), 0.03)), color, { p, ao: 0 }), part(octa(r * 0.36), color === '#ffd23c' ? '#c8642a' : '#ffd23c', { p, ao: 0 })];
};
/** A window with light behind it, facing ahead: [what is solid, what shines]. */
const pane = (w, h) => [
  [part(box(w + 0.14, h + 0.14, 0.08), '#5a2f22', { ao: 0 }), part(box(0.055, h, 0.05), '#5a2f22', { p: [0, 0, 0.065], ao: 0 }), part(box(w, 0.055, 0.05), '#5a2f22', { p: [0, 0.02, 0.065], ao: 0 }), part(box(w + 0.22, 0.09, 0.16), WOOD, { p: [0, -h / 2 - 0.07, 0.03], ao: 0 })],
  [lit(box(w, h, 0.05), LAMP, { p: [0, 0, 0.03] })],
];

/**
 * It stood still for one long summer, and grass came up on it. Then somebody built under the grass. It has not lain down
 * since, for it is somebody's house now, and the goat on the roof has never been told what it is standing on.
 */
export const hallfather = creature((rig) => {
  const body = rig.joint(null, 0, 1.6, -1);
  const walls = rig.joint(body);
  const head = rig.joint(body, 0, 0.6, 1.72);
  const at = (z) => (z + 0.85) / 2.65;
  const ridge = (z) => lerp(1.2, 1.98, at(z));
  const eave = (z) => lerp(0.34, 0.58, at(z));
  const wide = (z) => lerp(1.12, 1.34, at(z));

  // The house is its body: hair down to the knees instead of walls.
  rig.put(walls, [
    part(rough(hull([[-0.78, 0.05, 0.6, 0.42], [-0.5, 0, 0.92, 0.66], [0.3, 0.02, 1.02, 0.74], [1.3, 0.1, 1.04, 0.72], [1.72, 0.2, 0.72, 0.52]], 10), 0.03, 3), grade('#3f2220', '#6e3a24', -0.7, 0.4)),
    ...SIDES.flatMap((s) => [-0.55, -0.25, 0.05, 0.35, 0.65, 0.95, 1.25, 1.52].flatMap((z, i) => [
      lock([s * (0.86 + at(z) * 0.1), 0.0, z], [s * (1.0 + (i % 2) * 0.06), -0.86 + (i % 3) * 0.1, z - 0.08], 0.21, HAIR[(i + 2) % 3]),
      ...(i === 3 || i === 6 ? [] : [lock([s * (0.92 + at(z) * 0.12), 0.5, z + 0.12], [s * (1.12 + (i % 2) * 0.05), -0.3 - (i % 2) * 0.14, z + 0.06], 0.2, HAIR[i % 3])]),
    ])),
    ...[-0.6, -0.2, 0.2, 0.6].map((x, i) => lock([x, 0.3, -0.72], [x * 1.1, -0.72 + (i % 2) * 0.14, -0.96], 0.22, HAIR[i % 3])),
  ]);
  for (const s of SIDES) for (const z of [0.36, 1.26]) {
    const [solid, light] = pane(0.3, 0.32);
    const turn = (g) => g.rotateY(s * Math.PI / 2).translate(s * (1.02 + at(z) * 0.08), 0.18, z);
    rig.put(walls, solid.map(turn));
    rig.shine(walls, light.map(turn));
  }
  const tail = rig.joint(body, 0, 0.25, -0.8);
  rig.put(tail, [part(tube([[0, 0, 0], [0, -0.12, -0.2], [0, -0.5, -0.26]], 0.075, { sides: 5, steps: 4 }), HAIR[0]), lock([0, -0.42, -0.26], [0, -0.92, -0.24], 0.15, HAIR[1])]);

  // The roof falls towards the tail, as the back of a mammoth does. Three courses of turf on each side, the upper over the lower.
  const MID = 0.5;
  const slope = 0.83;
  const roofs = SIDES.map((s) => {
    const j = rig.joint(body, 0, ridge(MID), MID);
    const on = (z, v, up) => {
      const [w, h] = [wide(z), ridge(z) - eave(z)];
      const long = Math.hypot(w, h);
      return [s * (w * v + (h / long) * up), ridge(z) - ridge(MID) - h * v + (w / long) * up, z - MID];
    };
    const zs = [-0.98, -0.62, -0.26, 0.1, 0.46, 0.82, 1.18, 1.54, 1.9];
    rig.put(j, [2, 1, 0].map((k) => part(loft(zs.map((z, i) => {
      const edge = (k + 1) / 3 + 0.05 + (Math.sin(i * 2.7 + k * 2 + s) * 0.5 + 0.5) * 0.09;
      return [on(z, k / 3 - (k ? 0.04 : 0), k ? 0 : 0.09), on(z, edge, 0.17), on(z, edge + 0.01, 0.0), on(z, k / 3, -0.08)];
    })), (x, y, z) => grade(TURF[k], shade(TURF[k], 1.08), 0, 1)(x, y, z), { ao: 0, vary: 0.14 })));
    // The beam that holds the turf, and what grows there.
    rig.put(j, [part(tube([on(-1.02, 1.03, -0.04), on(1.94, 1.03, -0.04)], 0.085, { sides: 6, steps: 1 }), WOOD, { ao: 0 })]);
    rig.put(j, [[-0.4, 0.8, 0], [0.2, 0.42, 1], [0.62, 0.86, 2], [0.95, 0.5, 0], [1.4, 0.76, 1]].flatMap(([z, v, c], i) => flower(on(z + s * 0.09, v, 0.17), 0.15 + (i % 2) * 0.03, ['#fff8ea', '#ff5a44', '#ffd23c'][c], s, slope)));
    const bloom = rig.joint(j);
    rig.hidden.add(bloom.userData.bone);
    rig.put(bloom, [[-0.6, 0.45, 1], [-0.1, 0.72, 2], [0.4, 0.62, 0], [0.75, 0.2, 1], [1.4, 0.6, 0]].flatMap(([z, v, c]) => flower(on(z, v, 0.2), 0.22, ['#fff8ea', '#ff5a44', '#ffd23c'][c], s, slope)));
    return { s, j, bloom };
  });

  // Gables of planks. The boards of the front one cross over the ridge and end in two horses' heads.
  const gable = rig.joint(body, 0, 0.5, 1.72);
  const back = rig.joint(body, 0, 0.4, -0.82);
  const planks = (w, h, z) => Array.from({ length: 6 }, (_, i) => {
    const [x0, x1] = [-w + (i / 3) * w, -w + ((i + 1) / 3) * w];
    const top = (x) => Math.max(0.02, h * (1 - Math.abs(x) / w));
    return part(slab([[x0, -0.1], [x1, -0.1], [x1, top(x1)], [x0, top(x0)]], 0.1, 0.012), i % 2 ? WOOD : '#c08845', { p: [0, 0, z], ao: 0 });
  });
  rig.put(gable, planks(1.16, 1.32, 0));
  rig.put(back, planks(0.92, 0.72, 0));
  const [solid, light] = pane(0.3, 0.3);
  rig.put(gable, solid.map((g) => g.translate(0, 0.66, 0.08)));
  rig.shine(gable, light.map((g) => g.translate(0, 0.66, 0.08)));
  for (const s of SIDES) {
    const board = slab([[-1.98, -0.12], [0.6, -0.12], [0.78, -0.02], [1.14, -0.16], [1.24, 0.02], [0.98, 0.22], [0.84, 0.46], [0.74, 0.22], [0.52, 0.13], [-1.98, 0.13]].map(([x, y]) => [x, y]), 0.12, 0.02);
    // Built along the slope, with the ridge at the origin.
    if (s > 0) board.rotateY(Math.PI);
    rig.put(gable, [part(board.rotateZ(-s * slope), (x, y, z) => grade(PAINT, '#ff6a48', 0, 1.6)(x, y, z), { p: [0, 1.5, 0.2 + s * 0.05], ao: 0 })]);
  }

  // The head: a dome with a fringe.
  const skin = grade('#7a4228', '#a8602f', -0.5, 0.9);
  rig.put(head, [
    part(rough(ico(1, 2), 0.04, 5), skin, { p: [0, 0.12, 0.05], s: [0.78, 0.9, 0.72] }),
    ...SIDES.map((s) => part(ico(0.42, 1), skin, { p: [s * 0.4, -0.4, 0.3], s: [0.9, 1, 1] })),
    ...[-1.25, -0.8, -0.38, 0, 0.38, 0.8, 1.25].map((k, i) => lock([Math.sin(k) * 0.42, 0.98 - Math.abs(k) * 0.12, 0.12 + Math.cos(k) * 0.16], [Math.sin(k) * 0.86, 0.36 - Math.abs(k) * 0.12 + (i % 2) * 0.1, 0.3 + Math.cos(k) * 0.52], 0.2, HAIR[(i + 1) % 3])),
    ...SIDES.flatMap((s) => [lock([s * 0.62, 0.1, -0.1], [s * 0.8, -0.95, -0.08], 0.24, HAIR[0]), lock([s * 0.66, -0.1, 0.16], [s * 0.72, -0.85, 0.14], 0.18, HAIR[1])]),
  ]);
  const windows = SIDES.map((s) => {
    const eye = rig.joint(head, s * 0.4, 0.16, 0.7);
    const [frame, glass] = pane(0.32, 0.32);
    rig.put(eye, [...frame, part(taper(0.56, 0.5, 0.16, 0.12, 0.12), PAINT, { p: [0, 0.27, 0.06], r: [0, 0, s * 0.34], ao: 0 })]);
    rig.shine(eye, glass);
    // Its ears are the shutters.
    const shutter = rig.joint(eye, s * 0.25, 0, 0.06);
    rig.put(shutter, [part(slab([[0, -0.26], [0.42, -0.34], [0.5, 0], [0.42, 0.34], [0, 0.26]].map(([x, y]) => [x * s, y]), 0.08, 0.015), PAINT, { ao: 0 }), ...[-0.13, 0.13].map((y) => part(box(0.36, 0.06, 0.11), WOOD, { p: [s * 0.2, y, 0], ao: 0 }))]);
    return { s, eye, shutter };
  });
  for (const s of SIDES) rig.put(head, [
    part(tube([[s * 0.34, -0.42, 0.45], [s * 0.66, -0.86, 0.72], [s * 0.94, -0.9, 1.12], [s * 0.88, -0.56, 1.5], [s * 0.56, -0.2, 1.58]], (t) => 0.165 * (1 - t) ** 0.55 + 0.02, { sides: 7, steps: 9 }), grade('#e8bf82', IVORY, -1, -0.3), { ao: 0 }),
    part(turned([[-0.07, 0.17], [-0.05, 0.2], [0.05, 0.19], [0.07, 0.16]], 8), PAINT, { p: [s * 0.8, -0.93, 0.89], r: [1.1, s * 0.6, 0], ao: 0 }),
  ]);
  const trunk = [rig.joint(head, 0, -0.18, 0.6)];
  for (let i = 1; i < 5; i++) trunk.push(rig.joint(trunk[i - 1], 0, -0.4, 0));
  rig.soft(trunk[0], [
    part(tube([[0, 0.3, -0.2], [0, 0.02, -0.02], [0, -0.5, 0], [0, -1.0, 0], [0, -1.5, 0], [0, -1.92, 0]], (t) => 0.36 - t * 0.22, { sides: 8, steps: 12 }), grade('#c98a58', '#94522e', -1.9, -0.2), { ao: 0 }),
    ...[0.3, 0.8].map((y, i) => part(turned([[-0.05, 0.31 - i * 0.07], [0, 0.35 - i * 0.07], [0.05, 0.31 - i * 0.07]], 8), '#7a4228', { p: [0, -y, 0], ao: 0 })),
  ], along(1, trunk, [0, -0.4, -0.8, -1.2, -1.6]));

  // The goat.
  const goat = rig.joint(body, 0, ridge(0.1) + 0.12, 0.1);
  const nose = rig.joint(goat, 0, 0.56, 0.24);
  const coatOf = grade('#cfd4ee', '#fffaf0', 0.2, 0.5);
  rig.put(goat, [
    part(hull([[-0.36, 0.42, 0.08, 0.09], [-0.26, 0.42, 0.17, 0.17], [0.05, 0.41, 0.18, 0.18], [0.28, 0.45, 0.13, 0.17], [0.36, 0.5, 0.07, 0.1]], 7), coatOf, { ao: 0 }),
    ...SIDES.flatMap((s) => [-0.23, 0.24].map((z) => part(cone(0.07, 0.36, 4), '#efe9f2', { p: [s * 0.12, 0.16, z], r: [Math.PI, 0, 0], ao: 0 }))),
    part(cone(0.05, 0.18, 4), '#fffaf0', { p: [0, 0.58, -0.38], r: [-0.5, 0, 0], ao: 0 }),
  ]);
  rig.put(nose, [
    part(tube([[0, -0.12, -0.04], [0, 0.2, 0.08]], (t) => 0.12 - t * 0.03, { sides: 6, steps: 2 }), '#fffaf0', { ao: 0 }),
    part(hull([[-0.08, 0.24, 0.09, 0.09], [0.08, 0.23, 0.11, 0.1], [0.3, 0.14, 0.06, 0.06]], 6), '#fffaf0', { ao: 0 }), part(cone(0.05, 0.2, 4), '#cfd4ee', { p: [0, 0.02, 0.24], r: [Math.PI, 0, 0], ao: 0 }),
    ...SIDES.flatMap((s) => [
      part(tube([[s * 0.05, 0.3, 0], [s * 0.09, 0.48, -0.06], [s * 0.12, 0.52, -0.24]], (t) => 0.045 * (1 - t) + 0.008, { sides: 4, steps: 4 }), '#4a3340', { ao: 0 }),
      part(plate([[0, 0.04], [s * 0.2, 0], [0, -0.05]], 0.03), '#e8b8b0', { p: [s * 0.09, 0.25, -0.02], ao: 0 }), part(octa(0.032), '#33203a', { p: [s * 0.095, 0.26, 0.1], ao: 0 }),
    ]),
  ]);

  const post = () => [
    part(turned([[0, 0.38], [0.1, 0.44], [0.26, 0.4], [0.5, 0.33]], 8), '#7a4228', { ao: 0.15 }),
    ...[-0.6, 0, 0.6].map((k) => part(octa(0.15), IVORY, { p: [Math.sin(k) * 0.38, 0.1, Math.cos(k) * 0.38], s: [1, 0.9, 0.7], ao: 0 })),
  ];
  const clods = spray(rig, Array.from({ length: 16 }, (_, i) => {
    const w = (i / 16) * TAU;
    const r = 1.9 + (i % 3) * 0.3;
    return part(rough(ico(0.17 + (i % 2) * 0.07, 0), 0.03, i + 1), i % 3 ? '#e4eefb' : TURF[i % 2], { p: [Math.sin(w) * r, 0.2 + (i % 4) * 0.16, Math.cos(w) * r], ao: 0 });
  }), { at: [0, 0, 0], to: [0, 0.1, 0], heavy: true });
  rig.stay.push(rig.joints.at(-1));
  const settle = (a, from, till) => ease(Math.min(1, Math.max(0, (a.death - from) / (till - from))));
  return [
    fourLegs(rig, {
      body, gait: 'amble', step: 0.8, lift: 0.22, bob: 0.06, roll: 0.045, rear: 0.45, push: 0.22, sink: 0.24, fall: 'none', shoe: post, leg: [0.4, 0.34, 0.31], color: '#6e3a24', shin: '#7a4228',
      front: { hip: [0.6, -0.1, 1.36], foot: [0.68, 0.4] }, back: { hip: [0.58, -0.1, -0.12], foot: [0.68, -1.2] }, bend: [0.08, 0, 0.08, -1],
    }),
    pose(body, { slam: [-0.52, 0, 0, 0, -0.04], strike: [-0.2], crouch: [0.02, 0, 0, 0, 0, -0.2], fly: [0.12, 0, 0, 0, -0.05, 0.35], death: [0.04, 0, 0.05, 0, -1.02, 0] }),
    pose(head, { rest: [0, 0, 0], wind: [-0.3, 0.45], strike: [0.35, -0.35], rise: [-0.35, 0, 0, 0, 0.08], slam: [0.42, 0, 0, 0, -0.12, 0.06], crouch: [0.5, 0, 0, 0, -0.22, -0.1], fly: [0.2, 0, 0, 0, -0.1, 0.12], draw: [-0.35, 0, 0, 0, 0.05], loose: [0.35], guard: [0.35], hit: [-0.25, 0.25], death: [0.02, 0.1, 0.12, 0, 0.1, 0.1] }),
    glance(head, { wide: 0.22, speed: 0.5 }), inStep(head, [0.05, 0, 0.04], { lag: 1 }), SIDES.map((s) => above(head, [s * 0.9, -0.92, 1.1], 0.18)),
    trunk.map((j, i) => [pose(j, {
      rest: [[-0.25], [0.12], [0.05], [-0.45], [-0.75]][i],
      rise: [[-1.55], [-0.45], [-0.35], [0.2], [0.5]][i], slam: [[-0.35], [-0.3], [-0.2], [0.1], [0.4]][i],
      crouch: [[0.35], [0.4], [0.5], [0.7], [0.9]][i], fly: [[0.2], [0.35], [0.5], [0.7], [0.9]][i],
      wind: [[-0.9, 0.5], [-0.3], [-0.3], [-0.2], [0.2]][i], strike: [[-0.9, -0.5], [-0.2], [0], [0.3], [0.4]][i],
      guard: [[0.3], [0.3], [0.5], [0.6], [0.6]][i], hit: [[-0.4], [-0.2], [0], [0], [0.3]][i], death: [[-0.95], [-0.25], [-0.05], [0.25], [0.2]][i],
    }), swing(j, [0.03 + i * 0.015, 0, 0.05], 1.3, i * 0.7), inStep(j, [0, 0, 0.07], { lag: i * 0.6 })]),
    above(trunk[4], [0, -0.3, 0], 0.16),
    windows.map(({ s, eye, shutter }) => [pose(eye, { rest: [-0.36, s * 0.42] }), pose(shutter, { rest: [0, s * 0.45], tense: [0, -s * 0.5], burst: [0, s * 0.35], guard: [0, -s * 2.4], hit: [0, -s * 1.4], death: [0, -s * 3] }), swing(shutter, [0, s * 0.12, 0], 1.1), inStep(shutter, [0, s * 0.18, 0], { twice: true })]),
    swing(tail, [0.05, 0, 0.3], 1.6), pose(tail, { rise: [0.4], fly: [-0.7], death: [-0.6] }),
    clods,
    (a) => {
      // The house comes down, the turf settles over it, and it is a hill with flowers on it.
      const down = settle(a, 0.12, 0.62);
      walls.scale.y = 1 - down * 0.55;
      walls.position.y -= down * 0.1;
      for (const { s, j, bloom } of roofs) {
        j.position.y -= down * 1.12;
        j.rotation.z += s * down * (s > 0 ? 0.52 : 0.62) + Math.sin(a.time * 40) * 0.01 * a.slam;
        bloom.scale.setScalar(Math.max(0.001, settle(a, 0.45, 0.8)));
      }
      gable.rotation.x += down * 1.35;
      gable.position.y -= down * 0.25;
      back.rotation.x -= down * 1.5;
      back.position.y -= down * 0.62;
      // The goat takes no part in any of it.
      const jolt = a.slam * (a.past ? Math.sin(Math.min(1, a.past * 1.6) * Math.PI) : 0) * 0.5;
      const leap = Math.sin(settle(a, 0.1, 0.6) * Math.PI) * 0.7;
      goat.position.y += jolt + leap - down * 1.08 + a.fly * 0.12;
      goat.rotation.x -= body.rotation.x * 0.75;
      goat.rotation.z -= body.rotation.z;
      const graze = Math.max(0, Math.sin(a.time * 0.55)) ** 0.5 * a.calm;
      nose.rotation.x += graze * 1.25 + Math.sin(a.time * 9) * 0.04 * a.live + a.tense * 0.1 - a.death * 0.2;
      nose.rotation.y += Math.sin(a.time * 0.8) * 0.4 * (1 - graze) * a.live;
    },
    pose(goat, { rest: [0, 0.95], rise: [0, -0.5], fly: [0, -0.7] }),
  ];
}, { size: 0.98, light: 1.35, rough: 0.85, height: 3.9 });

const OCHRE = '#dc4f2a';
const SOOT = '#33181c';
const CHALK = '#ffedd0';

/**
 * Whoever painted it wanted it to look as if it ran, and gave it all of its legs at once. It worked. It still goes from
 * one picture to the next, and when it falls it is a picture again.
 */
export const cavePainting = creature((rig) => {
  const body = rig.joint(null, 0, 0.98, 0);
  const head = rig.joint(body, 0, 0.24, 0.66);
  // Drawn from the side, [ahead, up], with a rim of soot: a figure cut out of the wall and no rounder than that.
  const upright = (g) => g.rotateY(-Math.PI / 2);
  const drawn = (points, thick, rim, inner, outer = SOOT) => {
    const [cx, cy] = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
    const wider = points.map(([x, y]) => [x + ((x - cx) / Math.hypot(x - cx, y - cy)) * rim, y + ((y - cy) / Math.hypot(x - cx, y - cy)) * rim]);
    return [part(upright(slab(wider, thick * 0.6, 0.03)), outer, { ao: 0 }), part(upright(slab(points, thick, 0.05)), inner, { ao: 0, vary: 0.16 })];
  };
  const earth = grade('#f3a04a', OCHRE, -0.35, 0.3);
  rig.put(body, [
    ...drawn([[-0.98, 0.26], [-0.8, 0.42], [-0.42, 0.42], [-0.12, 0.66], [0.18, 0.88], [0.46, 0.86], [0.72, 0.6], [0.8, 0.2], [0.66, -0.2], [0.28, -0.36], [-0.3, -0.26], [-0.62, -0.28], [-0.92, -0.1]], 0.62, 0.075, earth),
    // The mane, in one go with a thick brush.
    ...SIDES.map((s) => part(upright(plate([[0.1, 0.8], [0.42, 0.8], [0.68, 0.52], [0.72, 0.2], [0.56, -0.14], [0.5, 0.16], [0.34, 0.02], [0.32, 0.3], [0.16, 0.2], [0.16, 0.5]], 0.03)), SOOT, { p: [s * 0.32, 0, 0], ao: 0 })),
    ...[[-0.86, 0.5], [-0.62, 0.52], [-0.38, 0.55], [-0.16, 0.71], [0.04, 0.86], [0.28, 0.95]].map(([z, y]) => part(ico(0.075, 0), CHALK, { p: [0, y, z], s: [1.2, 0.6, 1], ao: 0 })),
  ]);
  // Somebody signed it, on both sides.
  const signature = [part(plate(disc(0.13, 8, 1.1), 0.03), CHALK, { ao: 0 }), ...[[-0.5, 0.2], [-0.2, 0.26], [0.08, 0.27], [0.36, 0.22], [1.2, 0.18]].map(([k, long]) => part(plate(disc(0.042, 6, long / 0.084), 0.03).translate(0, 0.08 + long / 2, 0).rotateZ(-k), CHALK, { ao: 0 }))];
  for (const s of SIDES) rig.put(body, signature.map((g) => g.clone().rotateZ(0.25).rotateY(s * Math.PI / 2).translate(s * 0.335, -0.04, -0.42)));

  rig.put(head, [
    ...drawn([[-0.12, 0.3], [0.16, 0.3], [0.42, -0.02], [0.56, -0.34], [0.44, -0.46], [0.2, -0.4], [0.06, -0.72], [-0.08, -0.4], [-0.16, -0.05]], 0.46, 0.06, grade('#3a1a1c', '#7a2a20', -0.4, 0.3)),
    // Horns were always drawn from the front, whatever the rest was doing.
    ...SIDES.map((s) => part(tube([[s * 0.1, 0.26, 0.08], [s * 0.42, 0.3, 0.12], [s * 0.66, 0.5, 0.16], [s * 0.6, 0.86, 0.18]], (t) => 0.1 * (1 - t) ** 0.6 + 0.015, { sides: 6, steps: 7 }), grade(OCHRE, CHALK, 0.24, 0.42), { ao: 0 })),
    part(box(0.3, 0.07, 0.07), CHALK, { p: [0, -0.24, 0.55], r: [0.4, 0, 0], ao: 0 }),
  ]);
  const tail = rig.joint(body, 0, 0.3, -0.94);
  rig.put(tail, [part(tube([[0, 0, 0], [0, 0.26, -0.2], [0, 0.3, -0.46]], 0.05, { sides: 5, steps: 4 }), SOOT, { ao: 0 }), part(hull([[-0.8, 0.12, 0.02, 0.02], [-0.6, 0.22, 0.08, 0.1], [-0.42, 0.3, 0.04, 0.05]], 6), SOOT, { ao: 0 })]);

  // Eight legs: four of good red earth, and four pale ones where the paint ran short.
  const second = (z) => z < 0.42 && z > -0.8;
  const walk = manyLegs(rig, {
    body, hips: [[0.17, -0.2, 0.5], [0.15, -0.22, 0.26], [0.15, -0.16, -0.5], [0.17, -0.12, -0.74]], foot: [0.16, 1.5], step: 0.72, lift: 0.26, bob: 0.05, bend: [0.02, 0.02, 0.08], leg: [0.13, 0.1, 0.075], rear: 0.2, push: 0.3, sink: 0.16, fall: 'none',
    color: (x, y, z) => grade(second(z) ? '#ffd9a0' : '#e8603a', second(z) ? '#f3a04a' : OCHRE, 0.2, 0.8)(x, y, z), shin: (x, y, z) => grade(second(z) ? '#ffe6bd' : OCHRE, second(z) ? '#ffd9a0' : '#e8603a', 0, 0.6)(x, y, z),
    shoe: () => part(taper(0.13, 0.19, 0.12, 0.16, 0.22), SOOT, { p: [0, 0.06, 0.03], ao: 0 }),
  });
  const own = rig.joints.filter((j) => j.parent === body.parent);
  let behind = 0;
  rig.late.push((a) => {
    for (const j of own) {
      j.position.z -= behind;
      // Flat on the floor, legs and all.
      if (a.death) j.position.y = lerp(j.position.y, 0.03, a.death);
    }
  });
  return [
    // A few pictures in a second, and it stands still in each of them.
    (a) => {
      const now = Math.floor(a.stride / 0.24) * 0.24;
      behind = (a.stride - now) * a.go;
      a.stride = now;
      a.time = Math.floor(a.time * 6) / 6;
      for (const k of ['wind', 'strike', 'crouch', 'fly', 'draw', 'loose', 'hit', 'guard']) a[k] = Math.round(a[k] * 3) / 3;
      a.tense = Math.max(a.wind, a.crouch, a.draw);
      a.shake = 0;
    },
    walk,
    pose(body, { rest: [-0.04], wind: [-0.06, 0.4], strike: [0, -0.45, 0, 0, -0.05, 0.1], crouch: [0.12, 0, 0, 0, 0, -0.35], fly: [0.02, 0, 0, 0, -0.05, 0.35], draw: [-0.25], loose: [0.1] }), inStep(body, [0.09, 0, 0], { twice: true }),
    pose(head, { rest: [-0.12], wind: [0.55, 0.5, 0.4, 0, -0.1], strike: [-0.5, -0.6, -0.5, 0, 0.1, 0.16], crouch: [0.75, 0, 0, 0, -0.16, -0.06], fly: [0.7, 0, 0, 0, -0.12, 0.2], draw: [-0.75, 0, 0, 0, 0.12], loose: [0.5, 0, 0, 0, -0.05, 0.1], guard: [0.5], hit: [-0.3, 0.4], death: [0.12] }), glance(head, { wide: 0.3, speed: 0.8 }), above(head, [0, -0.72, 0.06], 0.05),
    pose(tail, { rest: [0.1], tense: [-0.5], burst: [0.4], death: [0.3] }), swing(tail, [0.1, 0, 0.35], 2.2),
    (a) => {
      // It goes over on its side and has no thickness left.
      const over = ease(Math.min(1, a.death * 1.6));
      body.rotation.z += over * Math.PI / 2;
      body.rotation.y += over * 0.12;
      body.scale.x *= 1 - over * 0.86;
    },
    eyes(rig, head, [0.2, 0.1, 0.28], { look: 'round', r: 0.085, color: '#fff2c8', socket: SOOT, turn: 0.95, tilt: -0.5 }),
    spray(rig, Array.from({ length: 16 }, (_, i) => {
      const w = (i / 16) * TAU;
      return part(octa(0.09 + (i % 3) * 0.035), [OCHRE, CHALK, '#f3a04a'][i % 3], { p: [Math.sin(w) * (0.5 + (i % 2) * 0.35), (i % 4) * 0.2, Math.cos(w) * (0.5 + (i % 2) * 0.35)], ao: 0 });
    }), { at: [0, 1.0, 1.0], to: [0, 0.3, 0.9] }),
  ];
}, { size: 1.05, light: 1.3, rough: 0.9, height: 2.2, throws: { tint: OCHRE, spark: CHALK, size: 1, trail: 1, mouth: [1.0, 1.1] } });

const AMBER = '#ffb03a';
const RUST = '#c65a20';
const PLUSH = '#d43a9c';
const GOLD = '#ffd65a';

/** Raises a whole leg by its hip when a point of its foot would go into the ground. */
const lifted = (hip, foot, points) => points.map((point) => {
  const keepUp = above(foot, point, 0.03);
  return (a) => {
    const was = foot.position.clone();
    keepUp(a);
    const by = foot.position.distanceTo(was);
    foot.position.copy(was);
    hip.position.y += by;
  };
});

/** Every beast has fleas after its own size. This one was with a circus for a winter and has kept the cloth and the plume. */
export const mammothFlea = creature((rig) => {
  const base = rig.joint();
  const body = rig.joint(base, 0, 0.8, 0);
  const head = rig.joint(body, 0, -0.12, 0.62);
  // Plates that overlap towards the tail, each with a comb of bristles.
  const ring = [[0.62, 0.36, 0.2, 0.32], [0.38, 0.12, 0.28, 0.56], [0.12, -0.16, 0.32, 0.72], [-0.14, -0.42, 0.31, 0.7], [-0.4, -0.66, 0.26, 0.55], [-0.62, -0.88, 0.17, 0.34]];
  const back = (z) => 0.12 - (z + 0.05) ** 2 * 0.28;
  rig.put(body, ring.flatMap(([z0, z1, rx, ry], i) => [
    part(hull([[z1 - 0.05, back(z1), rx * 0.7, ry * 0.7], [z1, back(z1), rx * 1.06, ry * 1.06], [z0, back(z0), rx * 0.88, ry * 0.88], [z0 + 0.03, back(z0), rx * 0.5, ry * 0.5]], 10), grade(i % 2 ? RUST : '#e07f28', i % 2 ? '#f08a2c' : AMBER, 0.3, 1.4), { ao: 0.1 }),
    ...(i > 1 ? [-0.9, -0.3, 0.3, 0.9].map((k) => part(cone(0.045, 0.34, 4), '#fff0cc', { p: [Math.sin(k) * rx * 1.05, back(z1) + Math.cos(k) * ry * 1.05, z1 - 0.1], r: [-Math.PI / 2 + 0.45, 0, 0], ao: 0 })) : []),
  ]));
  // The cloth, with a border and a star on each side.
  const drape = (w, z0, z1, off, color) => part(loft([z0, (z0 + z1) / 2, z1].map((z) => {
    const arc = (r, list) => list.map((k) => [Math.sin(k) * (0.32 + r), back(z) + Math.cos(k) * (0.72 + r), z]);
    const ks = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((k) => k * w);
    return [...arc(off, ks), ...arc(off - 0.05, [...ks].reverse())];
  })), color, { ao: 0 });
  const star = (s) => plate(Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * (i % 2 ? 0.07 : 0.17), Math.cos((i / 10) * TAU) * (i % 2 ? 0.07 : 0.17)]), 0.03).rotateX(-0.42).rotateY(s * Math.PI / 2);
  rig.put(body, [drape(1.5, -0.33, 0.3, 0.05, GOLD), drape(1.4, -0.26, 0.23, 0.075, PLUSH), ...SIDES.map((s) => part(star(s), GOLD, { p: [s * 0.39, 0.38, -0.02], ao: 0 }))]);
  rig.put(head, [
    part(hull([[-0.12, 0.04, 0.2, 0.26], [0.08, 0.02, 0.24, 0.27], [0.28, -0.05, 0.17, 0.19], [0.38, -0.09, 0.08, 0.1]], 9), grade('#e07f28', AMBER, 0.5, 0.95), { ao: 0 }),
    part(tube([[0, -0.12, 0.3], [0, -0.32, 0.42], [0, -0.52, 0.42]], (t) => 0.075 * (1 - t) + 0.015, { sides: 5, steps: 4 }), '#8a3418', { ao: 0 }),
    part(turned([[-0.04, 0.09], [0.06, 0.12], [0.1, 0.06]], 7), GOLD, { p: [0, 0.27, 0.04], ao: 0 }),
  ]);
  const plume = rig.joint(head, 0, 0.34, 0.04);
  rig.put(plume, [
    part(tube([[0, -0.02, 0], [0, 0.34, -0.02]], 0.06, { sides: 5, steps: 1 }), GOLD, { ao: 0 }),
    ...Array.from({ length: 8 }, (_, i) => {
      const w = (i / 8) * TAU + 0.2;
      const [x, z] = [Math.sin(w), Math.cos(w)];
      return part(tube([[0, 0.3, 0], [x * 0.16, 0.66, z * 0.16], [x * 0.42, 0.68, z * 0.42], [x * 0.56, 0.4, z * 0.56]], (t) => 0.035 + Math.sin(Math.min(1, t * 1.05) * Math.PI) * 0.075, { sides: 4, steps: 4 }), i % 2 ? PLUSH : '#eadbc4', { ao: 0 });
    }),
  ]);

  // Hind legs: folded up higher than its back.
  const limbs = SIDES.map((s) => {
    const hip = rig.joint(base, s * 0.36, 0.62, -0.2);
    const knee = rig.joint(hip, s * 0.36, 1.02, 0.02);
    const heel = rig.joint(knee, s * 0.1, -1.26, -0.5);
    rig.put(hip, [part(tube([[0, -0.04, 0], [s * 0.24, 0.5, 0.1], [s * 0.36, 1.02, 0.02]], (t) => 0.22 - Math.abs(t - 0.4) * 0.16, { sides: 7, steps: 5 }), grade(RUST, AMBER, 0.6, 1.3), { ao: 0 })]);
    rig.put(knee, [part(ico(0.14, 0), GOLD, { ao: 0 }), part(tube([[0, 0, 0], [s * 0.06, -0.6, -0.32], [s * 0.1, -1.26, -0.5]], (t) => 0.12 - t * 0.05, { sides: 6, steps: 4 }), RUST, { ao: 0 }), ...[0.35, 0.6, 0.82].map((t) => part(cone(0.035, 0.26, 4), '#fff0cc', { p: [s * 0.1 * t, -1.26 * t + 0.02, -0.5 * t - 0.14], r: [-2.0, 0, 0], ao: 0 }))]);
    rig.put(heel, [part(tube([[0, 0.02, 0], [s * 0.04, -0.24, 0.34], [s * 0.05, -0.3, 0.78]], (t) => 0.085 - t * 0.03, { sides: 5, steps: 4 }), '#e07f28', { ao: 0 }), ...[-0.4, 0.4].map((k) => part(cone(0.05, 0.22, 4), SOOT, { p: [s * 0.05 + Math.sin(k) * 0.08, -0.3, 0.86], r: [Math.PI / 2, k, 0], ao: 0 }))]);
    return { s, hip, knee, heel };
  });
  const small = SIDES.flatMap((s) => [0.42, 0.18].map((z, i) => {
    const j = rig.joint(body, s * 0.22, -0.3, z);
    rig.put(j, [part(tube([[0, 0, 0], [s * 0.24, -0.1, 0.12], [s * 0.28, -0.44, 0.2]], (t) => 0.075 - t * 0.035, { sides: 5, steps: 4 }), RUST, { ao: 0 })]);
    return { s, i, j };
  }));
  return [
    hop(rig, { base, w: 0.5, d: 0.6, far: 1.5, high: 0.75, squash: 0.14, pound: 0.5, lean: 0.2, rear: 0.18, fall: 'side' }),
    pose(body, { rest: [0.06], wind: [-0.42, 0, 0, 0, 0.12, -0.14], strike: [0.2, 0, 0, 0, -0.1, 0.34], crouch: [0.1, 0, 0, 0, -0.18, -0.12], fly: [-0.15, 0, 0, 0, 0.12], guard: [0.3, 0, 0, 0, -0.12], hit: [-0.25, 0.2], death: [-0.1] }), swing(body, [0.02, 0, 0.015], 3),
    pose(head, { rest: [-0.2, 0, 0, 0, 0.06, 0.04, 0.22], wind: [-0.3], strike: [0.15, 0, 0, 0, 0, 0.12], crouch: [0.25], fly: [-0.3], guard: [0.5], hit: [-0.2, 0.3], death: [0.4] }), glance(head, { wide: 0.4, jerky: true, speed: 1.2 }),
    above(head, [0, -0.54, 0.42], 0.06),
    pose(plume, { rest: [-0.05], tense: [0.35], burst: [-0.5], death: [-0.5] }), swing(plume, [0.08, 0, 0.1], 3.4),
    limbs.map(({ s, hip, knee, heel }) => [
      pose(hip, { wind: [-0.1], strike: [0.12], crouch: [-0.3, 0, 0, 0, -0.1], fly: [-1.4, 0, 0, 0, 0.12], death: [0.2, 0, 0] }), pose(knee, { crouch: [0.25], fly: [2.35], strike: [0.1], death: [0.5] }), pose(heel, { crouch: [0.05], fly: [1.4], death: [0.9] }),
      (a) => {
        // Off the ground they are long, and in the air they fold again.
        const up = a.sway;
        hip.rotation.x -= up * 0.8;
        knee.rotation.x += up * 1.25;
        heel.rotation.x += up * 0.7;
        const kick = Math.sin(Math.max(0, a.death - 0.35) * 26 + s) * (a.death > 0.35 ? 1 - a.death : 0);
        hip.rotation.x += kick * 0.5;
        // It lies on its left side: that leg has to go under it.
        if (s < 0) {
          const under = Math.min(1, a.death * 3.5);
          hip.rotation.z -= under * 0.4;
          hip.position.x += under * 0.5;
          knee.rotation.z += under * 0.65;
        }
      },
      ...lifted(hip, heel, [[0, 0, 0], [s * 0.05, -0.32, 0.8]]),
    ]),
    small.map(({ s, i, j }) => [pose(j, { rest: [0, 0, s * 0.05], tense: [-0.6, 0, s * 0.3], burst: [-0.9], fly: [-0.6], death: [-0.4, 0, -s * 0.4] }), swing(j, [0.14, 0, 0.05], 5, i * 1.4 + s), above(j, [s * 0.28, -0.46, 0.2], 0.03)]),
    stretch(plume, { death: [-0.45, 0.1] }),
    eyes(rig, head, [0.185, 0.12, 0.17], { look: 'round', r: 0.11, color: '#fff6c0', socket: '#5a1f1c', turn: 0.75, tilt: -0.5 }),
  ];
}, { size: 1.0, light: 1.1, rough: 0.5, height: 1.85 });
