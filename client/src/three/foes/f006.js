import { Euler, Vector3 } from 'three';
import { ease } from '../kit.js';
import {
  FLAT, SIDES, above, along, arm, coat, creature, cyl, dodeca, eyes, glance, grade, hull, ico, inStep, lit, manyLegs, part, plate, pose, remains, rough, shade, slither, spray, stretch, swing, torus, trail, tube, turned, twoLegs,
} from './kit.js';

const RED = '#ee3d36';

/** Where the knots of her string lie, between her hands at -1 and 1: one figure for each thing she is about to do. */
const FIGURES = {
  // Two diamonds, and nothing meant by it.
  calm: [[-0.42, 0.42], [0.42, 0.42], [-0.42, -0.42], [0.42, -0.42], [0, 0.12], [0, -0.12]],
  // All drawn into one cord: this one cuts.
  cord: [[-0.4, 0.06], [0.4, -0.06], [-0.4, -0.06], [0.4, 0.06], [0.05, 0.05], [-0.05, -0.05]],
  // A wide open net: she comes with it.
  net: [[-0.6, 0.95], [0.6, 0.95], [-0.6, -0.95], [0.6, -0.95], [0, 0.95], [0, -0.95]],
  // A star: from each of its points something will fly.
  star: [[-0.75, 0.9], [0.75, 0.9], [-0.75, -0.9], [0.75, -0.9], [0, 0.16], [0, -0.16]],
};
const hold = new Vector3();

/**
 * She strung the whole hollow and has kept the last of the string for herself. What she makes of it between her hands
 * says what comes next. In the end she is the one who gets tied up in it.
 */
export const broodmother = creature((rig) => {
  const PALE = '#efe3ea';
  const SKIN = '#b9a6c4';
  const TEAL = '#2fa39a';
  const body = rig.joint(null, 0, 1.12, 0.1);
  rig.put(body, [
    part(rough(hull([[-0.5, 0, 0.2, 0.2], [-0.25, 0.04, 0.5, 0.36], [0.15, 0.06, 0.62, 0.42], [0.45, 0.02, 0.5, 0.36], [0.66, -0.02, 0.24, 0.22]], 10), 0.015, 2), coat(shade(SKIN, 0.7), PALE, '#ffffff', -0.4, 0.4)),
  ]);

  // The rest of her is wool.
  const ball = rig.joint(body, 0, 0.42, -1.2);
  const R = 0.98;
  rig.put(ball, [
    part(rough(ico(R, 1), 0.02, 6), shade(TEAL, 0.9)),
    // Wound in bands of three, one across the other.
    ...[['#f07d5e', 0, 0.5], ['#f6e6c4', 0.5, 1.9], ['#f2b437', -0.7, 2.7], ['#f07d5e', 1.25, 0.6], ['#f2b437', 0.2, 1.25]].flatMap(([color, x, y], i) => [-0.15, 0, 0.15].map((off, n) => {
      const r = [x, y, 0];
      return part(torus(Math.sqrt(R * R - off * off) + i * 0.035 - 0.03, 0.08, 15), n === 1 ? color : shade(color, 0.86), { r, p: hold.set(0, 0, off).applyEuler(new Euler(...r)).toArray(), ao: 0.1 });
    })),
  ]);
  const needles = SIDES.map((s) => {
    const j = rig.joint(ball, s * 0.3, 0.6, -0.1);
    rig.put(j, [
      part(tube([[0, -0.3, 0], [s * 0.3, 0.55, -0.12], [s * 0.72, 1.35, -0.2]], (t) => 0.075 - t * 0.02, { sides: 5, steps: 5 }), '#7a4a32'),
      part(tube([[s * 0.42, 0.8, -0.14], [s * 0.42, 1.1, 0.04]], 0.04, { sides: 4, steps: 2 }), '#7a4a32'),
      ...[[0.78, 1.4, -0.2, 0.5], [0.42, 1.18, 0.06, -0.4]].map(([x, y, z, r]) => part(plate([[0, -0.12], [0.13, 0.04], [0, 0.32], [-0.13, 0.04]], 0.03), '#a9cf4e', { p: [s * x, y, z], r: [-0.7, 0, -s * r] })),
    ]);
    return j;
  });

  const head = rig.joint(body, 0, 0.1, 0.62);
  rig.put(head, [
    part(rough(hull([[-0.24, 0.02, 0.3, 0.26], [0, 0.05, 0.46, 0.38], [0.24, 0, 0.38, 0.3], [0.38, -0.06, 0.2, 0.16]], 9), 0.01, 3), coat(SKIN, PALE, '#ffffff', -0.3, 0.3)),
    // A curved chitin hood above the eyes and two pairs of smaller ocelli.
    ...SIDES.flatMap(s => [
      part(tube([[0,.285,.26],[s*.21,.334,.165],[s*.391,.218,.04],[s*.469,.07,-.07]],
        t=>.071-.044*t,{sides:7,steps:7}),TEAL),
      part(ico(.061), '#3a2440', {p:[s*.374,.066,.217]}),
      part(ico(.048), '#3a2440', {p:[s*.397,.176,.138]}),
    ]),
    part(ico(.081),'#d2584b',{p:[0,.289,.29],s:[.82,1.31,.77]}),
    // A cheek for each side, and what she bites the thread off with.
    ...SIDES.map((s) => part(tube([[s * 0.13, -0.18, 0.34], [s * 0.2, -0.34, 0.42], [s * 0.07, -0.44, 0.46]], (t) => 0.075 * (1 - t * 0.75), { sides: 5, steps: 4 }), '#5a3a5e')),
  ]);
  rig.shine(head, SIDES.flatMap(s => [
    lit(ico(.027), '#ffcc66', {p:[s*.406,.078,.26]}),
    lit(ico(.021), '#ffcc66', {p:[s*.425,.187,.171]}),
  ]));
  rig.shine(head, SIDES.flatMap((s) => [lit(plate([[0, 0.055], [0.05, 0], [0, -0.055], [-0.05, 0]], 0.03), '#ffd45a', { p: [s * 0.1, 0.36, 0.12], r: [-1.2, s * 0.2, 0] }), lit(plate([[0, 0.05], [0.045, 0], [0, -0.05], [-0.045, 0]], 0.03), '#ffd45a', { p: [s * 0.4, 0.2, 0.12], r: [-0.8, s * 1, 0] })]));

  // The string, held up where everyone can see it.
  const cradle = rig.joint(body, 0, 1.12, 0.95);
  const arms = SIDES.map((s) => arm(rig, { s, from: body, shoulder: [0.42, 0.16, 0.42], hand: [1, 1.12, 0.95], r: [0.12, 0.1, 0.07], color: '#f2b437', sleeve: PALE, bend: [0.62, 0.1, 0.12] }));
  arms.forEach(({ hand, s }) => rig.put(hand, [
    part(rough(ico(0.15, 0), 0.01, 5), TEAL), part(torus(0.12, 0.04, 8), '#f6e6c4', { p: [s * 0.08, -0.12, 0], r: FLAT }),
    ...[1, -1].map((up) => part(tube([[0, up * 0.06, 0.02], [-s * 0.02, up * 0.22, 0.05], [-s * 0.08, up * 0.36, 0.03]], 0.05, { sides: 5, steps: 3 }), TEAL)),
  ]));
  const knots = FIGURES.calm.map(([x, y]) => rig.joint(cradle, x, y, 0));
  const [ends] = [arms.map(({ hand, s }) => [[hand, [-s * 0.08, 0.32, 0.03]], [hand, [-s * 0.08, -0.32, 0.03]]])];
  const K = (i) => [knots[i], [0, 0, 0]];
  const string = (p, q) => rig.span(...p, ...q, 0.042, 0.042, RED, { seg: 4, ao: 0 });
  [
    [ends[0][0], K(0)], [K(0), K(4)], [K(4), K(1)], [K(1), ends[1][0]], [ends[0][1], K(2)], [K(2), K(5)], [K(5), K(3)], [K(3), ends[1][1]],
    [ends[0][0], K(2)], [ends[0][1], K(0)], [K(1), ends[1][1]], [K(3), ends[1][0]], [K(0), K(5)], [K(1), K(5)], [K(2), K(4)], [K(3), K(4)],
  ].forEach(([p, q]) => string(p, q));
  knots.forEach((j) => rig.put(j, [part(ico(0.07, 0), RED, { ao: 0 })]));

  // A parcel, neatly.
  const parcel = [
    part(rough(hull([[-1.1, 0.5, 0.5, 0.4], [-0.95, 0.56, 0.82, 0.56], [0, 0.6, 0.94, 0.6], [0.8, 0.56, 0.8, 0.56], [0.95, 0.5, 0.5, 0.4]], 10), 0.03, 8), grade('#c9b48e', '#f6e8cb', 0, 1.1)),
    ...[-0.62, 0.0, 0.55].map((z, i) => part(torus(0.92 - Math.abs(z) * 0.1, 0.045, 12), RED, { p: [0, 0.6, z], r: [0, (i - 1) * 0.35, 0], s: [1, 0.68, 1], ao: 0 })),
    ...SIDES.map((s) => part(tube([[0, 1.22, 0], [s * 0.36, 1.58, 0.16], [s * 0.8, 1.42, 0.2], [s * 0.5, 1.22, 0.06], [0, 1.22, 0]], 0.075, { sides: 5, steps: 10 }), RED, { ao: 0 })),
    ...SIDES.map((s) => part(tube([[0, 1.22, 0], [s * 0.2, 1.18, 0.3], [s * 0.42, 0.98, 0.66]], 0.065, { sides: 4, steps: 5 }), RED, { ao: 0 })),
    part(ico(0.12, 0), RED, { p: [0, 1.24, 0], ao: 0 }),
    ...[[-0.86, 0.3, 0.5, 1.2], [0.9, 0.36, 0.2, -1.1], [-0.8, 0.4, -0.4, 1.3], [0.7, 0.3, 0.75, -0.8]].map(([x, y, z, r]) => part(turned([[0, 0.1], [0.34, 0.08], [0.42, 0.14], [0.62, 0.13], [0.74, 0]], 7), grade('#f2b437', TEAL, 0.34, 0.42), { p: [x, y, z], r: [0, 0, r] })),
  ];

  const sock = () => [
    part(hull([[-0.16, 0.12, 0.13, 0.12], [0.06, 0.14, 0.19, 0.14], [0.34, 0.1, 0.15, 0.1], [0.42, 0.08, 0.07, 0.06]], 7, 0.9), TEAL),
    part(turned([[0.1, 0.14], [0.5, 0.13], [0.52, 0.19], [0.68, 0.19], [0.7, 0.12]], 7), grade(TEAL, '#f2b437', 0.42, 0.52)),
  ];
  const at = (a) => {
    const [cord, net, star] = [Math.max(a.wind, a.strike), Math.max(a.crouch, a.fly), Math.max(a.draw, a.loose)];
    const calm = Math.max(0, 1 - cord - net - star);
    knots.forEach((j, i) => {
      const mix = (n) => FIGURES.calm[i][n] * calm + FIGURES.cord[i][n] * cord + FIGURES.net[i][n] * net + FIGURES.star[i][n] * star;
      j.position.set(mix(0), mix(1), Math.sin(a.time * 2 + i * 2) * 0.03 * a.live);
    });
    const wide = 1 + cord * 0.35 - net * 0.05 + star * 0.12 + a.breath * 0.03;
    for (const { s, hand } of arms) {
      hand.position.copy(hold.set(s * wide, 0, 0).applyEuler(cradle.rotation).add(cradle.position));
      hand.rotation.copy(cradle.rotation);
    }
    const tied = 1 - ease(Math.min(1, Math.max(0, a.death - 0.2) / 0.45)) * 0.75;
    body.scale.setScalar(tied);
  };
  return [
    manyLegs(rig, { body, hips: [[0.44, -0.02, 0.3], [0.5, 0, -0.05], [0.42, 0.02, -0.4]], foot: [1.05, 3.2], leg: [0.14, 0.11, 0.08], color: PALE, shin: PALE, shoe: sock, step: 0.85, lift: 0.34, bend: [0.26, 0.86, 0], bob: 0.05, rear: 0.16, push: 0.45, sink: 0.42, fall: 'none' }),
    pose(body, { death: [0, 0, 0, 0, -0.8, 0.1] }),
    pose(ball, { wind: [0.22], strike: [-0.2], crouch: [0.3], fly: [-0.3], draw: [0.35, 0, 0, 0, 0.1], loose: [-0.2], hit: [0.3] }), stretch(ball, { draw: [0.08, 0.06], loose: [-0.05, -0.05] }), swing(ball, [0.03, 0, 0.05], 1.4), inStep(ball, [0, 0.08, 0.05], { lag: 0.8 }),
    needles.map((j, i) => [swing(j, [0, 0, 0.05], 1.4, 1 + i), pose(j, { wind: [0, 0, -SIDES[i] * 0.15], strike: [0.25], hit: [-0.3], fly: [-0.25] })]),
    pose(head, { rest: [-0.3], wind: [-0.2], strike: [0.35, 0, 0, 0, 0, 0.1], crouch: [0.15], draw: [-0.2], loose: [0.25], hit: [-0.3], guard: [0.3] }), glance(head, { wide: 0.4, jerky: true }),
    pose(cradle, { rest: [-1.0, 0, 0, 0, 0.42, -0.12], wind: [0.4, 0.75, 0.5, -0.2, 0.0, -0.7], strike: [0.9, -0.7, -0.3, 0.1, -1.45, 0.85], crouch: [0.2, 0, 0, 0, 0.1, -0.35], fly: [0, 0, 0, 0, -0.5, 0.9], draw: [0.45, 0, 0, 0, 0.35, -0.45], loose: [0, 0, 0, 0, -0.75, 0.75], guard: [0.4, 0, 0, 0, -0.35, 0], hit: [-0.3, 0, 0.3, 0, 0.1, -0.2], death: [0.3, 0, 0, 0, -0.7, -0.4] }), swing(cradle, [0.05, 0, 0.06, 0, 0.05], 1.6), inStep(cradle, [0, 0.1, 0.06], { lag: 0.5 }),
    at,
    remains(rig, parcel, { from: 0.1, till: 0.6 }),
    eyes(rig, head, [0.2, 0.12, 0.29], { look: 'round', r: 0.115, color: '#ffd45a', socket: '#3a2440', turn: 0.4, tilt: -0.6 }),
  ];
}, { size: 1.02, light: 1.3, rough: 0.8, throws: { tint: '#ff6a5a', spark: '#ffd0c4', size: 1.1, trail: 1.4, mouth: [2.1, 1.0] } });

/**
 * Two branches tied to each other, like all branches here, and nobody to hold it: so it does the shooting by itself.
 */
export const thornling = creature((rig) => {
  const BARK = '#f0e8dc';
  const INK = '#4a3a44';
  const THORN = '#7a2b4a';
  const body = rig.joint(null, 0, 0.5, 0);
  const birch = grade('#9c7d78', BARK, -0.1, 0.4);
  const scar = (x, y, z, w, r = 0) => part(plate([[-w, 0], [0, 0.025], [w, 0], [0, -0.025]], 0.04), INK, { p: [x, y, z], r: [0, r, 0], ao: 0 });
  rig.put(body, [
    part(rough(turned([[-0.12, 0.12], [0.02, 0.23], [0.3, 0.2], [0.5, 0.25], [0.66, 0.2], [0.72, 0]], 8), 0.012, 4), birch, { s: [1.1, 1, 0.86] }),
    scar(-0.06, -0.0, 0.2, 0.09), scar(0.08, 0.1, 0.18, 0.07, 0.3),
    scar(0.02, 0.1, -0.18, 0.12, Math.PI), scar(-0.07, 0.36, -0.18, 0.09, Math.PI), scar(0.08, 0.5, -0.2, 0.07, Math.PI),
  ]);
  const prongs = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.1, 0.52, 0);
    const way = [[0, 0, 0], [s * 0.22, 0.2, 0], [s * 0.44, 0.52, 0.01], [s * 0.47, 1.0, 0]];
    rig.put(j, [
      part(tube(way, (t) => 0.155 - t * 0.055, { sides: 7, steps: 8 }), grade(BARK, '#fff8ea', 0, 0.8)),
      ...[[0.24, 0.24, 0.5], [0.45, 0.56, -0.3], [0.47, 0.76, 0.2]].flatMap(([x, y, r]) => [part(torus(0.125 - y * 0.02, 0.018, 7, 3.6), INK, { p: [s * x, y, 0], r: [Math.PI / 2 + r * 0.4, s * 0.3, r], ao: 0 })]),
      // Where the thread is tied on.
      part(torus(0.11, 0.04, 8), RED, { p: [s * 0.475, 0.88, 0], r: FLAT, ao: 0 }),
      ...[[0.5, 0.36, 0.9], [0.62, 0.7, 1.2]].map(([x, y, r]) => part(turned([[0, 0.06], [0.24, 0]], 5), THORN, { p: [s * (x - 0.03), y, 0], r: [0, 0, -s * r] })),
      ...[[0.06, 0.6, 0.1], [-0.16, 0.2, -0.1], [0.24, 0.1, 0.05]].map(([x, r, z], n) => part(plate([[0, -0.03], [0.1, 0.12], [0, 0.34], [-0.1, 0.12]], 0.03), n % 2 ? '#d8cf4a' : '#a8cc4a', { p: [s * (0.47 + x * 0.4), 0.98, z * 0.4], r: [-0.5, 0, -s * (x * 3)] })),
    ]);
    return j;
  });
  // The thread, and what it is about to send.
  const pouch = rig.joint(body, 0, 1.2, -0.12);
  const thorn = rig.joint(pouch, 0, 0, 0);
  rig.put(thorn, [part(turned([[-0.16, 0.0], [-0.12, 0.09], [0.12, 0.07], [0.52, 0]], 6), THORN, { r: [Math.PI / 2, 0, 0] }), part(torus(0.09, 0.03, 7), RED, { ao: 0 })]);
  rig.put(pouch, [part(plate([[-0.14, -0.08], [0.14, -0.08], [0.14, 0.08], [-0.14, 0.08]], 0.05), shade(RED, 0.75), { p: [0, 0, -0.13] })]);
  prongs.forEach((j, i) => rig.span(j, [SIDES[i] * 0.475, 0.88, 0], pouch, [SIDES[i] * 0.1, 0, -0.12], 0.036, 0.036, RED, { seg: 4, ao: 0 }));

  const root = (s) => [
    part(rough(turned([[0, 0.17], [0.08, 0.15], [0.24, 0.1]], 6), 0.01, 3 + s), '#8a6a62', { s: [1, 1, 1.3], p: [0, 0, 0.04] }),
    ...[-0.6, 0.1, 0.75].map((a) => part(tube([[Math.sin(a) * 0.08, 0.07, 0.08], [Math.sin(a) * 0.24, 0.07, 0.1 + Math.cos(a) * 0.16], [Math.sin(a) * 0.32, 0.02, 0.1 + Math.cos(a) * 0.3]], (t) => 0.06 * (1 - t * 0.7), { sides: 5, steps: 3 }), '#8a6a62')),
  ];
  const darts = [-0.4, 0, 0.4].map((w) => part(turned([[-0.12, 0.05], [0.3, 0]], 5), THORN, { p: [Math.sin(w) * 0.6, 0, Math.cos(w) * 0.6], r: [Math.PI / 2, 0, -w] }));
  return [
    twoLegs(rig, { body, hip: [0.13, -0.04, 0], foot: [0.2, 0.02], leg: [0.12, 0.1, 0.085], color: '#a88a80', shoe: root, step: 0.5, lift: 0.2, bob: 0.06, roll: 0.2, bend: [0.06, 0, 0.1], rear: 0.3, push: 0.2, fall: 'back' }),
    pose(body, { rest: [-0.2], draw: [-0.28], loose: [0.2] }),
    prongs.map((j, i) => {
      const s = SIDES[i];
      return [
        pose(j, { wind: [-0.1, 0, s * 0.12], strike: [0.35, 0, -s * 0.16], draw: [-0.3, 0, s * 0.2], loose: [0.42, 0, -s * 0.22], hit: [-0.2, 0, -s * 0.2], guard: [0.3, 0, s * 0.3], death: [-0.15 * (i + 0.4), s * 0.4, -s * 1.15, s * 0.22, 0.02, 0] }),
        swing(j, [0, 0, 0.03], 2, i * 2), inStep(j, [0.04, 0, 0.05], { lag: 0.8 + i }),
      ];
    }),
    // Back as far as it goes; and it never has to look for another thorn.
    pose(pouch, { rest: [-0.1], wind: [-0.2, 0, 0, 0, -0.18, -0.62], strike: [0.6, 0, 0, 0, -0.35, 1.25], draw: [-0.5, 0, 0, 0, -0.5, -0.95], loose: [-0.2, 0, 0, 0, 0.1, 0.62], hit: [0, 0, 0, 0, -0.1, -0.2], death: [0, 0, 0, 0, -1.0, 0.25] }), swing(pouch, [0, 0, 0, 0, 0.03, 0.02], 2.6),
    (a) => {
      thorn.scale.setScalar(Math.max(0.001, 1 - Math.max(a.loose, a.death) + a.draw * 0.35));
    },
    spray(rig, darts, { at: [0, 1.5, 0.2], to: [0, 0.8, 0.9] }),
    eyes(rig, body, [0.115, 0.4, 0.195], { look: 'angry', r: 0.072, color: '#ffd45a', socket: '#3a2440', turn: 0.35, tilt: -0.15 }),
  ];
}, { size: 1.12, light: 1.3, rough: 0.85, throws: { tint: '#ff7a5a', spark: '#ffd9b0', size: 1, trail: 1, mouth: [1.6, 0.6] } });

/** It makes the thread; the one in the middle of the hollow only strings it. On its head lies the shuttle of a loom. */
export const weaver = creature((rig) => {
  const spine = [[1.04, 0.74], [0.86, 0.46], [0.56, 0.22], [0.48, -0.14], [0.48, -0.52], [0.43, -0.88], [0.32, -1.2]];
  const worm = slither(rig, { spine, wave: 3.4, amp: 0.07, rear: 0.42, lunge: 0.75, low: 0.42 });
  const [head, ...rest] = worm.joints;
  const sizes = [0.37, 0.43, 0.45, 0.43, 0.37, 0.26];
  rest.forEach((j, i) => {
    const r = sizes[i];
    rig.put(j, [
      // Fat rolls, each a little cushion of its own.
      part(rough(ico(r, 1), 0.012, i + 2), coat('#c9607c', i % 2 ? '#e8a27e' : '#ecd0a4', i % 2 ? '#efb286' : '#f8e2ba', -r, r * 0.7), { s: [1.06, 1, 0.66], ao: 0.1 }),
      ...(i < 5 ? SIDES.map((s) => part(dodeca(0.085), '#a8527c', { p: [s * r * 0.52, r * 0.8, 0], s: [1, 0.6, 1] })) : []),
      ...SIDES.map((s) => part(turned([[0, 0.1], [0.14, 0.07]], 6), '#8a4a68', { p: [s * r * 0.62, -r - 0.02, 0], r: [0, 0, s * 0.3] })),
    ]);
  });
  rig.put(head, [
    part(hull([[-0.24, 0, 0.24, 0.24], [0, 0.02, 0.35, 0.33], [0.22, -0.03, 0.27, 0.25], [0.32, -0.06, 0.13, 0.12]], 9), coat('#b0567a', '#f2b48c', '#ffd9a8', -0.3, 0.3)),
    ...SIDES.map((s) => part(tube([[s * 0.12, -0.16, 0.26], [s * 0.2, -0.24, 0.42], [s * 0.05, -0.24, 0.52]], (t) => 0.06 * (1 - t * 0.7), { sides: 5, steps: 4 }), '#5a2a44')),
  ]);
  // The shuttle lies across its head like a boat, with the thread still running off it.
  const horn = rig.joint(head, 0, 0.36, -0.06);
  const WOOD = grade('#8a4f28', '#d99a55', -0.1, 0.1);
  rig.put(horn, [
    part(hull([[-0.72, 0.1, 0, 0], [-0.5, 0.05, 0.11, 0.08], [-0.24, 0, 0.19, 0.12], [0.24, 0, 0.19, 0.12], [0.5, 0.05, 0.11, 0.08], [0.72, 0.1, 0, 0]], 8), WOOD, { r: [0, Math.PI / 2, 0] }),
    part(cyl(0.135, 0.135, 0.48, 8), RED, { p: [0, 0.08, 0], r: [0, 0, Math.PI / 2] }),
    ...[-0.14, 0, 0.14].map((x) => part(torus(0.14, 0.022, 8), '#ff8a6a', { p: [x, 0.08, 0], r: [0, Math.PI / 2, 0], ao: 0 })),
  ]);
  const loose = [rig.joint(horn, 0.2, 0.06, -0.12)];
  for (let i = 0; i < 2; i++) loose.push(rig.joint(loose.at(-1), 0.06, -0.14, -0.42));
  rig.soft(loose[0], [part(tube([[0, 0, 0], [0.12, 0.02, -0.25], [0.02, -0.14, -0.5], [0.18, -0.22, -0.78], [0.1, -0.3, -1.1], [0.24, -0.3, -1.35]], 0.036, { sides: 4, steps: 8 }), RED, { ao: 0 })], along(2, loose, [0, -0.45, -0.9]));
  const strands = [-0.5, -0.2, 0.15, 0.45].map((a, i) => part(tube([[0, 0, 0], [a * 0.3, 0.12, 0.4], [a * 0.8, -0.02 + i * 0.05, 0.85], [a * 0.9, 0.16, 1.2]], 0.028, { sides: 4, steps: 5 }), '#ffffff', { ao: 0 }));
  // What a silkworm does in the end.
  const wound = Array.from({ length: 6 }, (_, i) => part(torus(0.52 - Math.abs(i - 2.5) * 0.07, 0.05, 10), i % 2 ? '#fff7e6' : '#d9b98c', { p: [0, 0.46, (i - 2.5) * 0.25], r: [0.35 * (i % 2 ? 1 : -1), 0.2, i], s: [1, 0.86, 1], ao: 0.1 }));
  return [
    worm.move,
    // The hump that carries it along runs from the tail to the head.
    rest.map((j, i) => (a) => {
      j.position.y += Math.max(0, Math.sin(a.stride * 5.4 + i * 1.25)) * 0.2 * a.go;
      j.position.z += Math.cos(a.stride * 5.4 + i * 1.25) * 0.05 * a.go;
      const full = Math.max(0, Math.sin(a.draw * 3 - i * 0.4)) * a.draw;
      j.scale.setScalar(1 + full * 0.22 + Math.sin(a.time * 2 - i * 0.7) * 0.025 * a.live);
    }),
    worm.joints.map((j, i) => [stretch(j, { death: [-0.55, -0.55] }), pose(j, { death: [0, 0, 0, 0, 0.1, (i - 3) * 0.2] })]),
    pose(head, { rest: [-0.38], wind: [-0.4], strike: [0.55, 0, 0, 0, 0.12, 0.1], draw: [-0.45], loose: [0.4], hit: [-0.3], guard: [0.5] }), glance(head, { wide: 0.5 }), swing(head, [0.05, 0, 0.09], 2.2), above(head, [0, -0.2, 0.45], 0.2),
    pose(horn, { rest: [0.1], wind: [-0.3, 0.5], strike: [0.4, -0.5], draw: [-0.25, 0, 0.2], guard: [0.3], hit: [-0.2, 0.4, 0.2], death: [0, 0.5, 0.2, 0.75, -0.2, 0.3] }), trail(loose, { sway: [0.05, 0.25, 0], drag: 0.15, whip: [0, 0.3, 0] }),
    eyes(rig, head, [0.17, 0.1, 0.25], { look: 'wide', r: 0.085, color: '#ffc65a', socket: '#3a1c34', turn: 0.4, tilt: -0.55 }),
    spray(rig, strands, { at: [0, 0.9, 0.9], to: [0, -0.1, 0.5] }),
    remains(rig, [part(rough(ico(0.5, 1), 0.015, 4), '#f6e8cb', { p: [0, 0.46, 0], s: [1, 0.86, 1.7] }), ...wound], { from: 0, till: 0.6 }),
  ];
}, { size: 1.1, light: 1.4, rough: 0.8, throws: { tint: '#fff1d6', spark: '#ffffff', size: 1, trail: 2, mouth: [1.1, 0.8] } });
