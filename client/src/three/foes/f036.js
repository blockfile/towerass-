import * as THREE from 'three';
import {
  SIDES, TAU, arm, belly, box, coat, cone, creature, cyl, eyes, glance, grade, hull, ico, inStep, part, pose, rough, shade, slab, spray, swing, taper, torus, tube, turned, twoLegs,
} from './kit.js';

const SNOW = '#eef4fb';
const DRIFT = '#8fb4e0';
const FIR = '#2f7a5a';
const RED = '#d8403c';

const UP = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);

const fir = (h, w) => [
  part(cyl(w * 0.14, w * 0.2, h * 0.4, 5), '#7a4a30', { p: [0, h * 0.1, 0] }),
  ...[0, 1, 2].flatMap((i) => {
    const [y, r] = [h * (0.36 + i * 0.24), w * (1 - i * 0.27)];
    return [
      part(cone(r, h * 0.42, 7), shade(FIR, 0.85 + i * 0.16), { p: [0, y, 0], r: [0, i, 0], ao: 0.35 }),
      part(cone(r * 0.62, h * 0.25, 7), SNOW, { p: [0, y + h * 0.1, 0], r: [0, i, 0], ao: 0 }),
    ];
  }),
];
const ski = (x, turn, color) => [
  part(slab([[-0.09, -0.3], [0.09, -0.3], [0.09, 1.0], [0, 1.2], [-0.09, 1.0]], 0.06, 0.015), color, { p: [x, 0, 0], r: [0, 0, turn], ao: 0 }),
  part(box(0.22, 0.12, 0.12), '#3a2c3c', { p: [x - Math.sin(turn) * 0.45, Math.cos(turn) * 0.45, 0.06], r: [0, 0, turn], ao: 0 }),
];

/**
 * It started before anyone now living was born and has taken everything along that stood in its way. The one with the
 * boots has been in there since Tuesday.
 */
export const avalanche = creature((rig) => {
  const r = 1.42;
  // As high as its lumps are.
  const mid = 1.6;
  const base = rig.joint();
  const body = rig.joint(base, 0, mid, 0);
  const ball = rig.joint(body);
  const load = rig.joint(base, 0, mid, 0);
  const patch = (x, y, z) => Math.sin(x * 2.7 + 1) * Math.sin(y * 3.1) * Math.cos(z * 2.9 + 2);
  const skin = grade(DRIFT, SNOW, -0.35, 0.2);
  rig.put(ball, [
    part(rough(ico(r, 3), 0.07, 5), (x, y, z) => skin(0, patch(x, y, z)), { ao: 0 }),
    // Lumps, so that it is seen to roll.
    ...Array.from({ length: 22 }, (_, i) => {
      const y = 1 - (i + 0.5) / 11;
      const w = Math.sqrt(1 - y * y);
      return part(rough(ico(0.27 + (i % 3) * 0.05, 1), 0.04, i), i % 3 ? SNOW : '#93b8e4', { p: [Math.sin(i * 2.4) * w * r * 0.88, y * r * 0.88, Math.cos(i * 2.4) * w * r * 0.88], ao: 0 });
    }),
  ]);

  // What it met on the way: { at: which way it sticks out, tall }.
  const legs = [];
  const found = [
    { at: [0.12, 0.95, -0.3], tall: 1.4, make: (j) => rig.put(j, fir(1.45, 0.52)) },
    { at: [-0.74, 0.62, 0.26], tall: 0.95, make: (j) => rig.put(j, fir(1.0, 0.4)) },
    { at: [-0.5, 0.42, -0.78], tall: 1.25, make: (j) => rig.put(j, [...ski(-0.16, -0.3, '#f0b43c'), ...ski(0.16, 0.26, '#f0b43c')]) },
    { at: [0.52, 0.3, -0.8], tall: 0.5, make: (j) => rig.put(j, [
      part(turned([[-0.3, 0.26], [0, 0.35], [0.3, 0.27]], 9), '#b5713c', { p: [0, 0.16, 0] }), part(torus(0.33, 0.04, 9), '#4a3a4a', { p: [0, 0.3, 0], r: [Math.PI / 2, 0, 0], ao: 0 }), part(torus(0.35, 0.04, 9), '#4a3a4a', { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0], ao: 0 }),
    ]) },
    { at: [0.76, -0.5, -0.42], tall: 0.95, make: (j) => rig.put(j, fir(1.0, 0.42)) },
    { at: [-0.72, -0.62, 0.3], tall: 0.9, make: (j) => rig.put(j, fir(0.95, 0.4)) },
    { at: [0.76, 0.6, 0.24], tall: 1.3, make: (j) => {
      for (const s of SIDES) {
        const hip = rig.joint(j, s * 0.17, 0, 0);
        const knee = rig.joint(hip, 0, 0.4, 0);
        rig.span(hip, [0, -0.2, 0], knee, [0, 0, 0], 0.16, 0.14, '#4b5bb0', { seg: 6 });
        rig.put(knee, [
          part(cyl(0.12, 0.13, 0.36, 6), '#4b5bb0', { p: [0, 0.16, 0], ao: 0 }),
          part(cyl(0.17, 0.14, 0.26, 7), RED, { p: [0, 0.4, 0], ao: 0 }), part(cyl(0.18, 0.18, 0.08, 7), '#fff3dc', { p: [0, 0.27, 0], ao: 0 }),
          part(hull([[-0.17, 0, 0.15, 0.12], [0.1, 0.0, 0.17, 0.13], [0.34, -0.02, 0.15, 0.1], [0.42, -0.02, 0.05, 0.05]], 6), RED, { p: [0, 0.56, 0], ao: 0 }), part(box(0.3, 0.06, 0.6), '#3a2434', { p: [0, 0.7, 0.1], ao: 0 }),
        ]);
        legs.push({ s, hip, knee });
      }
    } },
  ].map(({ at, tall, make }) => {
    const way = new THREE.Vector3(...at).normalize();
    // The joint stays in line with the ball; a second one inside it is tilted to stand out of the snow.
    const j = rig.joint(load, ...way.clone().multiplyScalar(r * 0.97).toArray());
    make(j);
    return { j, way, tall, turn: new THREE.Quaternion().setFromUnitVectors(UP, way) };
  });

  // The face does not roll: an old one, under half a hill of eyebrow.
  const face = rig.joint(body, 0, 0.86, 1.0);
  rig.put(face, [
    part(rough(ico(1, 2), 0.05, 9), grade('#9dbfe6', SNOW, -0.6, 0.25), { s: [1.0, 0.76, 0.42], ao: 0 }),
    part(rough(ico(0.21, 1), 0.02, 3), '#e9a9a4', { p: [0, -0.06, 0.52], s: [1.15, 1, 0.9], ao: 0 }),
    ...SIDES.map((s) => part(tube([[s * 0.06, -0.2, 0.5], [s * 0.42, -0.24, 0.46], [s * 0.74, -0.42, 0.3], [s * 0.98, -0.72, 0.16]], (t) => 0.19 - t * 0.13, { sides: 6, steps: 6 }), '#ffffff', { ao: 0 })),
  ]);
  const mouth = rig.joint(face, 0, -0.42, 0.36);
  rig.put(mouth, [
    part(ico(1, 1), '#1b2c52', { s: [0.42, 0.3, 0.12], ao: 0 }),
    ...[-0.24, -0.08, 0.08, 0.24].map((x, i) => part(cone(0.07, 0.2 + (i % 2) * 0.06, 5), '#bfeaf5', { p: [x, 0.14, 0.1], r: [Math.PI, 0, 0], ao: 0 })),
  ]);
  const lids = SIDES.map((s) => {
    const j = rig.joint(face, s * 0.43, 0.37, 0.43);
    rig.put(j, [part(rough(ico(0.34, 1), 0.03, 6 + s), SNOW, { s: [1.15, 0.52, 0.55], r: [0, 0, -s * 0.28], ao: 0.25 })]);
    return { s, j };
  });

  // Powder it pushes along in front of itself.
  const powder = Array.from({ length: 11 }, (_, i) => {
    const t = (i / 11) * TAU;
    const j = rig.joint(base, Math.sin(t) * r * 0.78, 0.37, Math.cos(t) * r * 0.78);
    rig.put(j, [part(rough(ico(0.42 - (i % 3) * 0.06, 1), 0.06, 20 + i), i % 2 ? '#d6e5f6' : '#a9c8ea', { s: [1.15, 0.8, 1.15], ao: 0.15 })]);
    return { j, t, i };
  });

  const [p, q, qi] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion()];
  return [
    (a) => {
      a.turns = a.stride / (r * TAU);
      a.sway = Math.sin(a.stride * 1.4) * a.go;
      const roll = a.stride / r - a.wind * 0.5 - a.crouch * 0.75 - a.draw * 0.95 - a.rise * 0.3 + a.strike * 0.75 + a.fly * 1.3 + a.loose * 0.45 + a.slam * 0.2 - a.hit * 0.2;
      const fall = a.death * a.death * (3 - 2 * a.death);
      const flat = a.slam * 0.24 + a.crouch * 0.16 + a.guard * 0.12 + a.strike * 0.05 - a.rise * 0.1 - a.fly * 0.05 - a.draw * 0.16 - a.breath * 0.008 + fall * 0.74;
      const [wide, high] = [1 + flat * 0.42, 1 - flat];
      base.position.x += a.shake + a.sway * 0.05;
      base.position.y += a.rise * 0.95 + (a.fly + a.slam) * 0.1;
      base.position.z += a.strike * 0.45 - a.wind * 0.4 - a.crouch * 0.4 - a.hit * 0.25 + a.slam * 0.1;
      base.rotation.z += a.sway * 0.05;
      body.scale.set(wide, high, wide);
      body.position.y = mid * high;
      ball.rotation.x += roll;
      q.setFromAxisAngle(X, roll);
      qi.copy(q).invert();
      for (const { j, way, tall, turn } of found) {
        p.copy(way).applyQuaternion(q);
        // The ground presses it into the snow, and nothing sticks out of its face.
        const down = Math.max(0.01, -p.y);
        const deep = (down * (high * r * 0.97 + tall * 1.08) + 0.5 * Math.sqrt(1 - p.y * p.y) - mid * high) / (down * high);
        const front = p.y * 0.55 + p.z * 0.83;
        const before = Math.abs(p.x) < 0.6 ? Math.max(0, (front - 0.35) * 4) * tall : 0;
        const sunk = Math.min(tall * 1.1, Math.max(0, p.y < 0 ? deep : 0, before));
        j.scale.setScalar(p.y < 0.2 ? Math.max(0.01, 1 - fall) : 1);
        p.multiplyScalar(r * 0.97 - sunk);
        p.set(p.x * wide, (p.y + mid) * high - mid, p.z * wide).applyQuaternion(qi);
        load.rotation.x = roll;
        j.position.copy(p);
        j.quaternion.copy(turn);
        if (a.death) j.rotation.z += Math.sin(way.x * 9) * 0.4 * a.death;
      }
    },
    legs.map(({ s, hip, knee }) => (a) => {
      // Not even its end stops him.
      const k = Math.sin(a.time * 7 + s * 1.5) * (0.35 + a.tense * 0.5 + a.hit * 0.4);
      hip.rotation.x += k;
      hip.rotation.z -= s * 0.2;
      knee.rotation.x -= 0.5 + k * 0.9;
    }),
    pose(face, { rest: [-0.66], wind: [-0.2, 0, 0, 0, 0.1], strike: [0.25, 0, 0, 0, -0.15, 0.12], rise: [-0.15, 0, 0, 0, 0.1], slam: [0.2, 0, 0, 0, -0.1, 0.1], draw: [-0.25, 0, 0, 0, 0.12, 0.05, 0.08], loose: [0.15, 0, 0, 0, 0, 0.12], hit: [0, 0, 0.2], guard: [0.3, 0, 0, 0, -0.1], death: [-0.35] }), swing(face, [0.03, 0.05, 0.03], 0.8), inStep(face, [0.05, 0, 0.09]),
    (a) => {
      const open = Math.max(a.tense, a.burst * 0.75, a.hit * 0.4);
      mouth.scale.set(0.7 + open * 0.55, 0.16 + open * 1.25 + a.calm * (0.05 + a.breath * 0.05), 1);
      mouth.position.y -= open * 0.12;
    },
    // Asleep, until it is not.
    lids.map(({ s, j }) => pose(j, { tense: [-0.5, 0, s * 0.1, 0, 0.2, -0.05], burst: [-0.3, 0, -s * 0.35, 0, 0.1], hit: [0.2, 0, 0, 0, -0.12], guard: [0.2, 0, 0, 0, -0.1], death: [0.2, 0, 0, 0, -0.2] })),
    powder.map(({ j, t, i }) => (a) => {
      const churn = Math.sin(a.stride * 3.2 + i * 1.9) * a.go;
      const out = a.slam * 0.75 + a.strike * 0.25 + a.fly * 0.2 + a.death * 0.35 - a.rise * 0.25;
      j.position.x += Math.sin(t) * out;
      j.position.z += Math.cos(t) * out;
      j.position.y += Math.abs(churn) * 0.14 + a.slam * 0.12 - a.rise * 0.9;
      j.rotation.x += churn * 0.4;
      j.rotation.y += a.stride * 0.8;
      j.scale.setScalar(1 + churn * 0.16 + a.go * 0.12 + a.breath * 0.03 + a.slam * 0.25 - a.death * 0.2);
    }),
    eyes(rig, face, [0.42, 0.13, 0.46], { look: 'round', r: 0.2, color: '#8ff0ff', socket: '#17264a', turn: 0.36, tilt: -0.22 }),
    spray(rig, Array.from({ length: 16 }, (_, i) => part(rough(ico(0.12 + (i % 4) * 0.05, 0), 0.03, i), i % 2 ? '#ffffff' : '#d3e3f4', { p: [Math.sin(i * 0.4) * (2 + (i % 3) * 0.25), (i % 4) * 0.28, Math.cos(i * 0.4) * (2 + (i % 2) * 0.3)], ao: 0 })), { at: [0, 0.25, 0], to: [0, 0.3, 0], heavy: true }),
  ];
}, { size: 1.06, light: 1.4, rough: 0.9, metal: 0, height: 3.7, throws: { tint: '#bfeaff', spark: '#ffffff', size: 1.25, trail: 2, mouth: [1.7, 1.5] } });

const FUR = '#c08f5e';
const CREAM = '#f2e2c6';

/** One loud word and the whole slope comes down. It has been keeping watch on that for years, and on you since the door. */
export const shushingMarmot = creature((rig) => {
  const body = rig.joint(null, 0, 0.16, 0);
  const head = rig.joint(body, 0, 1.0, 0.06);
  rig.put(body, [
    part(turned([[-0.06, 0.3], [0.08, 0.5], [0.36, 0.58], [0.66, 0.5], [0.8, 0.44], [0.92, 0.36], [1.06, 0.26]], 16), belly(shade(FUR, 0.8), FUR, -0.3, 0.2), { s: [1, 1, 0.92] }),
    part(turned([[0.02, 0.28], [0.34, 0.44], [0.62, 0.38], [0.9, 0.24]], 9), CREAM, { p: [0, 0, 0.15], s: [1, 1, 0.92], ao: 0.12 }),
    // A dark stripe down the back.
    part(tube([[0, 1.05, -0.24], [0, 0.7, -0.44], [0, 0.35, -0.54], [0, 0.08, -0.48]], 0.13, { sides: 5, steps: 5 }), '#6a4638', { ao: 0 }),
  ]);
  const tail = rig.joint(body, 0, 0.12, -0.46);
  rig.put(tail, [part(rough(hull([[0, 0, 0.1, 0.1], [-0.24, 0.08, 0.19, 0.17], [-0.5, 0.2, 0.2, 0.18], [-0.72, 0.34, 0.06, 0.06]], 7), 0.03, 4), (x, y, z) => grade('#4a3038', FUR, -0.6, -0.2)(0, z))]);
  rig.put(head, [
    part(hull([[-0.34, 0.16, 0.16, 0.18], [-0.2, 0.2, 0.36, 0.34], [0.08, 0.2, 0.4, 0.36], [0.3, 0.12, 0.31, 0.25], [0.48, 0.04, 0.2, 0.15], [0.54, 0.03, 0.09, 0.07]], 9), coat(CREAM, FUR, '#8a5c40', -0.02, 0.36)),
    ...SIDES.map((s) => part(rough(ico(0.17, 1), 0.015, 2), CREAM, { p: [s * 0.18, -0.02, 0.36], ao: 0 })),
    part(ico(0.085, 0), '#3b2434', { p: [0, 0.12, 0.54], s: [1.3, 0.8, 0.8], ao: 0 }),
    ...SIDES.map((s) => part(box(0.085, 0.2, 0.05), '#fffaf0', { p: [s * 0.048, -0.14, 0.48], r: [-0.08, 0, 0], ao: 0 })),
    // Earmuffs, knitted for something larger.
    part(torus(0.54, 0.06, 10, Math.PI), '#fff0d0', { p: [0, 0.2, -0.04], ao: 0 }),
    ...SIDES.flatMap((s) => [
      part(rough(cyl(0.35, 0.4, 0.22, 10), 0.03, 5), RED, { p: [s * 0.53, 0.18, -0.02], r: [0, 0, -s * Math.PI / 2], ao: 0.15 }),
      part(rough(cyl(0.18, 0.29, 0.13, 10), 0.02, 6), '#ff8a6a', { p: [s * 0.7, 0.18, -0.02], r: [0, 0, -s * Math.PI / 2], ao: 0 }),
    ]),
  ]);
  const paw = (hand, s, pointing) => rig.put(hand, [
    part(ico(0.16, 0), '#4a3038', { ao: 0 }),
    pointing ? part(tube([[0, 0.04, 0.02], [0, 0.24, 0.03], [0, 0.46, 0.0]], 0.07, { sides: 5, steps: 2 }), '#4a3038', { ao: 0 }) : null,
    ...(pointing ? [-0.07, 0.07] : [-0.08, 0, 0.08]).map((x) => part(ico(0.075, 0), '#4a3038', { p: [x * 1.2, pointing ? 0.02 : -0.02, 0.14], ao: 0 })),
  ].filter(Boolean));
  const right = arm(rig, { s: 1, from: body, shoulder: [0.38, 0.8, 0.1], hand: [0.03, 1.0, 0.7], r: [0.16, 0.14, 0.11], color: '#a87448', bend: [0.32, -0.16, 0.05] }).hand;
  const left = arm(rig, { s: -1, from: body, shoulder: [0.38, 0.8, 0.1], hand: [0.62, 0.4, 0.22], r: [0.16, 0.14, 0.11], color: '#a87448', bend: [0.14, 0, -0.1] }).hand;
  paw(right, 1, true);
  paw(left, -1, false);
  return [
    twoLegs(rig, { body, hip: [0.26, 0.1, 0.04], foot: [0.27, 0.08], leg: [0.17, 0.15, 0.12], color: FUR, step: 0.34, lift: 0.12, roll: 0.13, rear: 0.24, fall: 'side', shoe: () => [part(hull([[-0.12, 0.07, 0.12, 0.07], [0.12, 0.08, 0.18, 0.08], [0.38, 0.06, 0.15, 0.05]], 7), '#4a3038')] }),
    pose(head, { rest: [-0.3], wind: [-0.45], strike: [0.5, 0, 0, 0, -0.06, 0.2], draw: [-0.25, 0, 0.12], loose: [0.25, 0, 0, 0, 0, 0.12], hit: [-0.3, 0.3], guard: [0.2], death: [-0.2, 0.3] }), glance(head, { wide: 0.3, jerky: true, speed: 0.6 }), inStep(head, [0, 0, 0.08]),
    // Shh. Not one more sound. You, there.
    pose(right, { wind: [-0.4, 0, 0, 0.6, 0.35, -0.35], strike: [1.3, 0, 0, 0.1, -0.05, 0.3], draw: [-0.2, 0, -0.1, 0.36, 0.95, -0.35, 0.35], loose: [1.4, 0, 0, 0.04, 0.02, 0.42, 0.2], hit: [0, 0, 0, 0.3, 0.1], guard: [0, 0, 0, 0.2, 0.2, -0.1], death: [-0.6, 0, 0, 0.5, 0.2, -0.3] }), swing(right, [0, 0, 0.06, 0, 0.02], 2.2),
    pose(left, { wind: [-0.4, 0, 0, -0.1, 0.65, -0.05], strike: [0.6, 0, 0, 0.3, 0.2, 0.55], draw: [0, 0, 0, -0.05, 0.1, -0.15], loose: [0, 0, 0, -0.1, 0.05], hit: [0, 0, 0, -0.15, 0.4], guard: [0, 0, 0, 0.3, 0.6, 0.4], death: [-0.5, 0, 0, -0.2, 0.5, -0.2] }), inStep(left, [0, 0, 0, 0, 0, 0.16]),
    pose(tail, { wind: [0.6], strike: [-0.3], draw: [0.4], hit: [0.7], death: [2.6, 0, 0, 0, 0, 0.2, -0.5] }), swing(tail, [0.08, 0.2, 0], 2.6), inStep(tail, [0, 0.3, 0]),
    eyes(rig, head, [0.2, 0.28, 0.27], { look: 'angry', r: 0.105, color: '#ffd45a', socket: '#2a1c2e', turn: 0.4, tilt: -0.45 }),
  ];
}, { size: 1.12, light: 1.3, rough: 0.9, throws: { tint: '#ffd9a0', spark: '#ffffff', size: 0.9, trail: 1, mouth: [1.4, 0.6] } });

const ASH = '#e0a150';
const HORN = '#fbeccb';

/** Whoever sat on it got off a long time ago. It has not found the bottom of the hill yet. */
export const riderlessSledge = creature((rig) => {
  const base = rig.joint();
  const deck = rig.joint(base, 0, 0.5, 0);
  const wood = grade(shade(ASH, 0.7), ASH, -0.2, 0.1);
  rig.put(base, [
    ...SIDES.map((s) => part(tube([[s * 0.5, 0.2, -1.16], [s * 0.5, 0.08, -0.95], [s * 0.5, 0.07, -0.2], [s * 0.5, 0.07, 0.55], [s * 0.5, 0.2, 0.86]], 0.085, { sides: 6, steps: 9 }), grade('#c9a878', HORN, 0, 0.2), { ao: 0 })),
    ...SIDES.flatMap((s) => [-0.72, 0.02, 0.6].map((z) => part(taper(0.1, 0.14, 0.42, 0.1, 0.16), wood, { p: [s * 0.46, 0.28, z], r: [0, 0, s * 0.14] }))),
  ]);
  rig.put(deck, [
    ...[-0.72, 0.02, 0.6].map((z) => part(box(1.0, 0.09, 0.12), shade(ASH, 0.7), { p: [0, -0.03, z] })),
    ...[-0.36, -0.12, 0.12, 0.36].map((x, i) => part(box(0.2, 0.07, 1.86), i % 2 ? ASH : '#f0bb6c', { p: [x, 0.05, -0.12], ao: 0 })),
    part(rough(box(0.86, 0.17, 0.86), 0.02, 3), RED, { p: [0, 0.17, -0.42], ao: 0.1 }),
    ...SIDES.flatMap((s) => SIDES.map((f) => part(ico(0.085, 0), '#ffe0a0', { p: [s * 0.43, 0.2, -0.42 + f * 0.43], ao: 0 }))),
    part(ico(0.08, 0), '#ffe0a0', { p: [0, 0.27, -0.42], s: [1, 0.6, 1], ao: 0 }),
    // A low back to lean on.
    part(slab([[-0.5, 0], [0.5, 0], [0.56, 0.4], [0.3, 0.56], [0, 0.44], [-0.3, 0.56], [-0.56, 0.4]], 0.09, 0.02), wood, { p: [0, 0.08, -0.98], r: [-0.34, 0, 0], ao: 0.2 }),
  ]);
  // The board in front, which has become a face.
  const head = rig.joint(deck, 0, 0.16, 0.8);
  rig.put(head, [
    part(slab([[-0.42, 0.46], [0.42, 0.46], [0.5, 0.12], [0.33, -0.36], [0.2, -0.56], [-0.2, -0.56], [-0.33, -0.36], [-0.5, 0.12]], 0.2, 0.05), '#f0bb6c', { ao: 0.2 }),
    part(slab([[-0.24, -0.26], [0.24, -0.26], [0.19, -0.55], [-0.19, -0.55]], 0.14, 0.04), shade(ASH, 0.66), { p: [0, 0, 0.11], ao: 0 }),
    ...SIDES.map((s) => part(ico(0.06, 0), '#4a2a28', { p: [s * 0.1, -0.4, 0.19], ao: 0 })),
    part(slab([[-0.15, 0.42], [0.15, 0.42], [0, 0.0]], 0.08, 0.02), RED, { p: [0, 0, 0.11], ao: 0 }),
  ]);
  // A curl lies open to the sky, so that it is seen from above: round and round in a slanting plane.
  const curl = (s, t, k = 1) => {
    const [turn, w] = [Math.PI - t * 1.32 * TAU, 0.46 * (1 - t * 0.66)];
    return [s * (0.44 + Math.cos(turn) * w * k), 0.92 + Math.sin(turn) * w * 0.66 * k + t * 0.1, 0.2 - Math.sin(turn) * w * 0.75 * k + t * 0.14];
  };
  const horns = SIDES.map((s) => {
    const j = rig.joint(base, s * 0.5, 0.2, 0.84);
    rig.put(j, [
      part(tube([[0, 0, 0], [0, 0.22, 0.28], [-s * 0.01, 0.6, 0.36], ...Array.from({ length: 12 }, (_, i) => curl(s, i / 11))], (t) => 0.1 + 0.07 * Math.sin(Math.min(1, t * 1.7) * Math.PI * 0.6) - t * 0.09, { sides: 6, steps: 30 }), grade(shade(HORN, 0.8), HORN, 0, 0.9), { ao: 0 }),
      // Rings, as on a ram.
      ...[0.06, 0.18, 0.3, 0.42, 0.54, 0.66].map((t, i) => {
        const [a, b] = [new THREE.Vector3(...curl(s, t)), new THREE.Vector3(...curl(s, t + 0.02))];
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.sub(a).normalize()));
        return part(torus(0.15 - i * 0.013, 0.035, 7), '#b88a54', { p: a.toArray(), r: [e.x, e.y, e.z], ao: 0 });
      }),
    ]);
    return { s, j };
  });
  const rope = [[-0.42, 0.02, 0.06], [-0.5, -0.3, 0.4], [0, -0.5, 0.62], [0.5, -0.3, 0.4], [0.42, 0.02, 0.06]];
  const rein = rig.joint(head);
  rig.put(rein, [part(tube(rope, 0.04, { sides: 5, steps: 12 }), RED, { ao: 0 })]);
  return [
    (a) => {
      // It rides the bumps of a slope that is not there.
      a.turns = a.stride / 1.7;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const buck = a.wind * 0.34 + a.crouch * 0.3 + a.rise * 0.5 + a.draw * 0.3 - a.strike * 0.2 - a.fly * 0.1 - a.slam * 0.2 + a.hit * 0.22;
      const nose = -buck + Math.sin(a.turns * TAU * 2) * 0.09 * a.go;
      base.position.x += a.shake;
      base.position.y += Math.abs(Math.sin(nose)) * 1.0 + Math.abs(Math.sin(a.turns * TAU)) * 0.07 * a.go + a.fly * 0.16;
      base.position.z += (a.strike + a.slam) * 0.4 - a.wind * 0.3 - a.crouch * 0.45 - a.hit * 0.2;
      base.rotation.x += nose;
      base.rotation.y += a.sway * 0.12;
      const over = Math.min(1, a.death * 1.5) ** 1.7;
      base.rotation.z += a.sway * 0.06 + over * Math.PI * 0.98;
      base.position.y += Math.sin(over * Math.PI) * 1.2;
    },
    pose(head, { rest: [-0.62], wind: [-0.3, 0, 0, 0, 0.1], strike: [0.5, 0, 0, 0, -0.04, 0.14], crouch: [0.5, 0, 0, 0, -0.06, -0.05], fly: [0.35, 0, 0, 0, 0, 0.1], hit: [-0.4, 0.3], guard: [0.4] }), glance(head, { wide: 0.25, speed: 0.6 }), inStep(head, [0.12, 0, 0], { twice: true }),
    // The curls open, and shut on whoever stands between them.
    horns.map(({ s, j }) => pose(j, { wind: [-0.3, s * 0.75, 0], strike: [0.42, -s * 0.72, 0, 0, 0, 0.2], crouch: [-0.35, s * 0.2, 0], fly: [0.4, 0, 0], hit: [-0.2, s * 0.3], death: [1.1, s * 0.2, 0, 0, 0, 0, -0.25] })), horns.map(({ s, j }) => swing(j, [0.03, s * 0.03, 0], 2, s)),
    pose(rein, { wind: [-0.4], strike: [-1], crouch: [0.3], fly: [-1.5], hit: [-0.8] }), swing(rein, [0.12, 0.05, 0.1], 2.4), inStep(rein, [0.35, 0, 0], { twice: true, lag: 1 }),
    eyes(rig, head, [0.25, 0.2, 0.125], { look: 'angry', r: 0.13, color: '#ffe27a', socket: '#4a2028', turn: 0.05, tilt: 0 }),
  ];
}, { size: 1, light: 1.3, rough: 0.7, height: 1.6 });
