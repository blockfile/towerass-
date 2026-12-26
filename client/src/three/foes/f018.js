import { Euler, Vector3 } from 'three';
import {
  FLAT, SIDES, TAU, above, arm, cloth, creature, cyl, disc, eyes, glance, grade, hull, ico, inStep, limb, manyLegs, part, plate, pose, rough, shade, slab, stretch, swing, taper, torus, tube, turned, twoLegs,
} from './kit.js';

const IRON = '#4c4866';
const GOLD = '#f0b84c';
const BONE = '#fbeed2';
const RED = '#d23a30';
const BLUE = '#4189c4';

/** Keeps a hand on something held elsewhere: `at` in the space of the last of `joints`, which lead there from what carries the arm. */
const holds = (palm, joints, at) => {
  const v = new Vector3();
  return () => {
    v.set(...at);
    for (const j of [...joints].reverse()) v.multiply(j.scale).applyQuaternion(j.quaternion).add(j.position);
    palm.position.copy(v);
  };
};
const arrow = (p, r) => {
  const shaft = part(cyl(0.028, 0.028, 0.6, 4), '#e8c890', { p, r });
  const up = new Vector3(0, 0.3, 0).applyEuler(new Euler(...r));
  return [shaft, part(taper(0.13, 0.13, 0.2, 0.03, 0.03), '#ffffff', { p: p.map((n, i) => n + up.getComponent(i)), r })];
};

/**
 * He won, and took the banner; and the next one, and the one after. He wears them all like a peacock, and carries under
 * his arm what he opened the last gate with. Nobody has told him that there is nobody left.
 */
export const warlordKesh = creature((rig) => {
  const body = rig.joint(null, 0, 1.12, 0);
  const chest = rig.joint(body, 0, 0.3, 0);
  const head = rig.joint(chest, 0, 0.82, 0.24);
  const iron = grade(shade(IRON, 0.7), shade(IRON, 1.12), -0.4, 0.7);

  rig.put(body, [
    part(turned([[-0.22, 0.34], [0, 0.46], [0.2, 0.42]], 8), shade(IRON, 0.75), { s: [1.05, 1, 0.8] }),
    part(torus(0.44, 0.08, 9), GOLD, { p: [0, 0.1, 0], r: FLAT, s: [1.05, 0.82, 1] }),
    ...[-0.75, 0, 0.75, 2.4, Math.PI, -2.4].map((a, i) => part(slab([[-0.17, 0], [0.17, 0], [0.22, -0.4], [0, -0.52], [-0.22, -0.4]], 0.07, 0.02), i % 2 ? RED : IRON, { p: [Math.sin(a) * 0.46, 0.08, Math.cos(a) * 0.36], r: [Math.cos(a) * -0.2, a, 0] })),
  ]);
  rig.put(chest, [
    part(turned([[-0.18, 0.4], [0.1, 0.64], [0.42, 0.78], [0.68, 0.6], [0.8, 0.3]], 9), iron, { s: [1, 1, 0.76] }),
    part(torus(0.62, 0.05, 9), GOLD, { p: [0, 0.1, 0], r: FLAT, s: [1, 0.77, 1] }),
    part(plate(disc(0.2, 8), 0.06), GOLD, { p: [0, 0.32, 0.57], r: [0.1, 0, 0] }),
    // A collar of somebody's best fur, and everything that was shot at him.
    part(rough(torus(0.46, 0.2, 11), 0.05, 6), BONE, { p: [0, 0.74, 0.02], r: [Math.PI / 2 + 0.14, 0, 0], s: [1.15, 0.92, 1] }),
    ...arrow([-0.5, 0.98, -0.1], [0.2, 0, 0.5]), ...arrow([-0.7, 0.92, 0.2], [0.5, 0, 0.75]), ...arrow([0.5, 1.0, 0.12], [0.55, 0, -0.3]),
  ]);
  for (const s of SIDES) rig.put(chest, [
    part(turned([[-0.14, 0.4], [0.02, 0.42], [0.2, 0.3], [0.3, 0]], 8), iron, { p: [s * 0.84, 0.5, 0], r: [0, 0, -s * 0.42], s: [1, 1, 1.05] }),
    part(torus(0.41, 0.06, 8), GOLD, { p: [s * 0.8, 0.42, 0], r: [Math.PI / 2, -s * 0.42, 0] }),
  ]);
  rig.put(head, [
    part(turned([[-0.26, 0.24], [-0.06, 0.3], [0.16, 0.29], [0.32, 0.17], [0.38, 0]], 8), iron),
    part(slab([[-0.24, 0.12], [0.24, 0.12], [0.2, -0.14], [0, -0.32], [-0.2, -0.14]], 0.1, 0.03), GOLD, { p: [0, 0, 0.27], r: [-0.2, 0, 0] }),
    part(plate([[-0.19, 0.07], [0.19, 0.07], [0.17, -0.06], [-0.17, -0.06]], 0.04), '#1c1426', { p: [0, 0.03, 0.33], r: [-0.2, 0, 0], ao: 0 }),
    // A brush of red horsehair, from the brow to the neck.
    part(hull([[-0.52, 0.02, 0.05, 0.1], [-0.36, 0.26, 0.11, 0.2], [-0.02, 0.42, 0.13, 0.22], [0.24, 0.34, 0.1, 0.16], [0.34, 0.24, 0.03, 0.05]], 6), grade(shade(RED, 0.8), '#f2604a', 0.1, 0.6)),
  ]);

  // Seven armies, seven banners, each on its own pole and crossbar, stuck into his back.
  const colors = [[BONE, '#8a4a86'], [BLUE, BONE], ['#f2a83a', '#7a2f5c'], [RED, GOLD], [BONE, BLUE], ['#8a4a86', GOLD], ['#f2a83a', BONE]];
  const tail = colors.map(([field, sign], i) => {
    const k = (i - 3) / 3;
    const j = rig.joint(chest, k * 0.22, 0.36, -0.5);
    const long = 2.1 - Math.abs(k) * 0.42;
    rig.put(j, [
      part(cyl(0.035, 0.05, long, 5), '#7c4a34', { p: [0, long / 2, 0] }),
      part(turned([[0, 0.05], [0.08, 0.09], [0.26, 0]], 5), GOLD, { p: [0, long - 0.02, 0] }),
      part(cyl(0.045, 0.045, 0.8, 5), GOLD, { p: [0, long - 0.12, 0], r: [0, 0, Math.PI / 2] }),
      part(slab([[-0.34, long - 0.12], [0.34, long - 0.12], [0.27, 0.78], [0.2, 0.5], [0, 0.74], [-0.2, 0.5], [-0.27, 0.78]], 0.06, 0.01), field, { ao: 0.12 }),
      ...[-1, 1].flatMap((f) => (i % 2
        ? [0.32, 0.6].map((y) => part(taper(0.6 - y * 0.14, 0.58 - y * 0.14, 0.13, 0.03, 0.03), sign, { p: [0, long - y, f * 0.04], ao: 0 }))
        : [part(plate(disc(0.2, 8), 0.03), sign, { p: [0, long - 0.5, f * 0.04], ao: 0 })])),
    ]);
    return [
      pose(j, { rest: [-0.05 + Math.abs(k) * 0.04, 0, -k * 0.95], tense: [0.06, 0, -k * 0.62], burst: [-0.6, 0, k * 0.4], fly: [-0.3, 0, k * 0.3], guard: [0.3, 0, k * 0.3], hit: [-0.2, 0, -k * 0.2], go: [-0.06, 0, k * 0.12], death: [0.04 + (i % 2) * 0.06, 0, -k * 0.55] }),
      swing(j, [0.05, 0.1, 0.03], 1.9, i * 0.8), inStep(j, [0.05, 0, 0.04], { twice: true, lag: i * 0.4 }),
    ];
  });

  // A tree with a ram's head on it.
  const ram = rig.joint(chest, 0.74, -0.28, 0.1);
  const LIE = [Math.PI / 2, 0, 0];
  const horn = (s) => tube([[s * 0.12, 0.2, 0.2], [s * 0.34, 0.36, 0.02], [s * 0.52, 0.18, -0.18], [s * 0.54, -0.12, -0.08], [s * 0.5, -0.18, 0.2], [s * 0.56, -0.02, 0.36]], (t) => 0.125 - t * 0.075, { sides: 6, steps: 12 });
  rig.put(ram, [
    part(cyl(0.2, 0.23, 2, 8), grade('#7a4a34', '#b87a4c', -0.2, 0.2), { p: [0, 0, 0], r: LIE }),
    part(cyl(0.17, 0.17, 0.03, 8), '#f0cf94', { p: [0, 0, -1.01], r: LIE }),
    ...[-0.72, 0.42, 0.86].map((z) => part(cyl(0.245, 0.245, 0.12, 8), GOLD, { p: [0, 0, z], r: LIE })),
  ]);
  const skull = rig.joint(ram, 0, 0, 0.98);
  rig.put(skull, [
    part(hull([[-0.06, 0, 0.24, 0.25], [0.14, 0.06, 0.3, 0.31], [0.42, 0, 0.24, 0.24], [0.66, -0.12, 0.15, 0.15], [0.74, -0.14, 0.08, 0.08]], 8), grade('#b8742c', '#ffd27a', -0.25, 0.32)),
    ...SIDES.map((s) => part(horn(s), grade('#c8b48c', BONE, -0.2, 0.35))),
  ]);
  const [left, right] = SIDES.map((s) => arm(rig, { s, from: chest, shoulder: [0.84, 0.36, 0.04], hand: s > 0 ? [0.8, -0.1, -0.12] : [-0.5, -0.1, 0.75], r: [0.18, 0.16, 0.13], color: GOLD, sleeve: IRON, bend: s > 0 ? [0.34, -0.1, -0.3] : [0.2, -0.24, 0.2] }).hand);
  for (const [palm, s] of [[left, -1], [right, 1]]) rig.put(palm, [part(ico(0.2, 0), shade(IRON, 1.15)), part(torus(0.16, 0.055, 7), GOLD, { p: [-s * 0.02, 0.06, -0.08], r: [0.9, 0, 0] })]);

  return [
    twoLegs(rig, { body, hip: [0.24, -0.1, 0], foot: [0.36, 0.02], leg: [0.2, 0.17, 0.15], color: shade(IRON, 0.8), shin: IRON, step: 0.95, lift: 0.26, bend: [0.06, 0, 0.16], bob: 0.07, roll: 0.09, rear: 0.2, twist: 0.42, push: 0.34, sink: 0.24, fall: 'front', shoe: () => [part(hull([[-0.2, 0.11, 0.17, 0.12], [0.1, 0.13, 0.21, 0.13], [0.4, 0.08, 0.14, 0.08]], 7), IRON), part(torus(0.17, 0.06, 7), GOLD, { p: [0, 0.3, -0.02], r: FLAT })] }),
    pose(chest, { wind: [-0.1, 0.2], strike: [0.16, -0.3], rise: [-0.3], slam: [0.42], crouch: [0.3], hit: [-0.2], guard: [0.2], death: [0.1] }), swing(chest, [0.02], 1.8),
    pose(head, { rest: [-0.25], wind: [0, -0.25], strike: [0, 0.35], rise: [-0.2], slam: [-0.35], crouch: [-0.3], guard: [0.3], death: [-0.3, 0.4, 0.2] }), glance(head, { wide: 0.25, speed: 0.5 }),
    tail,
    pose(ram, { rest: [0.1, -0.14], wind: [-0.12, 0.1, 0, 0.05, 0.12, -0.75], strike: [-0.12, 0.1, 0, -0.35, 0.1, 0.85], rise: [-1.2, 0.1, 0, -0.6, 1.15, -0.05], slam: [0.62, 0.1, 0, -0.55, 0.1, 0.72], crouch: [-0.3, 0.1, 0, -0.1, 0.1, -0.5], fly: [-0.1, 0.1, 0, -0.55, 0.1, 0.75], guard: [-0.5, -0.9, 0, -0.35, 0.2, 0.2], death: [-1.75, 0.1, 0, 0.45, 0.35, -0.05] }), inStep(ram, [0.06, 0, 0, 0, 0.03], { twice: true }), above(ram, [0, 0, 1.3], 0.42), above(ram, [0, 0, -0.9], 0.3),
    holds(right, [ram], [0.02, 0.2, -0.24]), holds(left, [ram], [-0.12, 0.16, 0.62]),
    eyes(rig, head, [0.1, 0.04, 0.36], { look: 'slit', r: 0.085, color: '#ff9a4a', socket: '#1c1426', turn: 0.1, tilt: -0.2 }),
    eyes(rig, skull, [0.19, 0.17, 0.36], { look: 'angry', r: 0.07, color: '#ff6a3a', socket: '#5a2c1c', turn: 0.6, tilt: -0.5 }),
  ];
}, { size: 1.12, light: 1.5, rough: 0.55, metal: 0.18, height: 2.6 });

/** The battle it called for is lost and long over. It got the beating, and it keeps it up. */
export const beatenDrum = creature((rig) => {
  const body = rig.joint(null, 0, 0.98, 0);
  const barrel = rig.joint(body, 0, 0, 0);
  const skin = rig.joint(barrel, 0, 0.44, 0);
  const [r, h] = [0.6, 0.42];
  rig.put(barrel, [
    part(turned([[-h, r * 0.86], [0, r], [h, r * 0.94]], 12), grade('#2c5c96', '#58a4dc', -h, h)),
    ...[-h, h * 0.94].map((y, i) => part(turned([[y - 0.06, r * 0.98], [y + 0.06, r * (i ? 1.08 : 1)]], 12), i ? '#f4c25c' : '#c98a36')),
    // The cord that keeps the skin tight, up and down all round.
    ...Array.from({ length: 12 }, (_, i) => {
      const at = (k, y) => [Math.sin((k / 12) * TAU) * r * 1.02, y, Math.cos((k / 12) * TAU) * r * 1.02];
      return limb(at(i, i % 2 ? h * 0.8 : -h * 0.8), at(i + 1, i % 2 ? -h * 0.8 : h * 0.8), 0.036, 0.036, '#fff3d6', { seg: 4 });
    }),
  ]);
  rig.put(skin, [
    part(turned([[-0.02, r * 0.99], [0.03, r * 0.9], [0.05, r * 0.5], [0.05, 0]], 12), '#fbe6bd', { ao: 0.05 }),
    // Every stroke it was given on the same side.
    part(plate(disc(0.21, 8), 0.02), '#7d4f86', { p: [-0.22, 0.065, -0.05], r: FLAT, ao: 0 }),
    // A mouth where the skin has split, sewn up again.
    part(plate([[-0.27, 0.04], [0, -0.02], [0.26, 0.08], [0.25, 0.14], [0, 0.05], [-0.26, 0.11]], 0.02), '#4a2430', { p: [0, 0.07, 0.22], r: FLAT, ao: 0 }),
    ...[-0.17, -0.04, 0.09, 0.2].map((x, i) => part(taper(0.035, 0.035, 0.03, 0.17, 0.17), '#4a2430', { p: [x, 0.075, 0.27 + i * 0.012], r: [0, 0.2 - i * 0.12, 0], ao: 0 })),
  ]);
  const arms = SIDES.map((s) => {
    const { hand } = arm(rig, { s, from: body, shoulder: [0.56, -0.02, 0.02], hand: [0.86, 0.3, 0.14], r: [0.1, 0.09, 0.08], color: '#f4c25c', sleeve: '#c98a36', bend: [0.2, -0.24, -0.12] });
    const mallet = rig.joint(hand);
    rig.put(hand, [part(ico(0.12, 0), '#f4c25c')]);
    rig.put(mallet, [
      part(cyl(0.05, 0.055, 0.86, 5), '#c08a58', { p: [0, 0.32, 0] }),
      part(rough(ico(0.22, 1), 0.012, 4), grade('#b3282c', '#f05a44', 0.5, 1), { p: [0, 0.82, 0], ao: 0 }),
      part(torus(0.17, 0.045, 8), '#fff3d6', { p: [0, 0.67, 0], r: FLAT }),
    ]);
    return { s, hand, mallet };
  });
  const roll = (a, i) => Math.max(0, Math.sin(a.time * 6.5 + i * Math.PI)) ** 2 * a.calm + Math.max(0, Math.sin((a.turns ?? 0) * TAU + i * Math.PI)) ** 2 * a.go;
  return [
    twoLegs(rig, { body, hip: [0.26, -0.36, 0], foot: [0.31, 0.02], leg: [0.13, 0.11, 0.1], color: '#8f3038', shin: RED, step: 0.55, lift: 0.2, bend: [0.05, 0, 0.1], bob: 0.07, roll: 0.16, rear: 0.22, push: 0.24, sink: 0.2, fall: 'back', shoe: () => [part(hull([[-0.15, 0.1, 0.12, 0.1], [0.08, 0.11, 0.16, 0.11], [0.3, 0.07, 0.11, 0.07]], 6), '#4c3448')] }),
    pose(body, { rest: [0.42], slam: [-0.1, 0, 0, 0, -0.18], death: [-0.5, 0.7] }),
    arms.map(({ s, hand, mallet }, i) => [
      pose(hand, { wind: [0, 0, 0, s * 0.12, 0.62, -0.1], strike: [0, 0, 0, -s * 0.42, 0.42, 0.42], rise: [0, 0, 0, s * 0.18, 0.72, -0.18], slam: [0, 0, 0, -s * 0.12, 0.48, -0.02], draw: [0, 0, 0, s * 0.2, 0.5], loose: [0, 0, 0, -s * 0.12, 0.42], guard: [0, 0, 0, -s * 0.3, 0.3, 0.3], hit: [0, 0, 0, s * 0.1, 0.2], death: [0, 0, 0, s * 0.35, -0.35, -0.5] }),
      // At rest over its own head; high for the blow; and down on the skin, never on anybody else.
      pose(mallet, { rest: [0.1, 0, s * 0.4], wind: [-0.4, 0, -s * 0.75], strike: [1.35, 0, 0], rise: [-0.5, 0, -s * 0.85], slam: [0.1, 0, s * 0.85], draw: [-0.2, 0, -s * 0.6], loose: [0, 0, s * 0.7], guard: [0, 0, s * 0.5], death: [-0.1, 0, -s * 1.7] }),
      (a) => { const k = roll(a, i); hand.position.y += k * 0.16; mallet.rotation.z -= s * (0.55 - k * 0.9) * (a.calm + a.go); hand.position.y += 0.16 * (a.calm + a.go); },
    ]),
    // It gives where it is hit.
    (a) => { skin.position.y -= Math.max(roll(a, 0), roll(a, 1)) * 0.03 + a.slam * 0.06; barrel.scale.y *= 1 - Math.max(roll(a, 0), roll(a, 1)) * 0.05; },
    stretch(barrel, { rise: [-0.05, 0.12], slam: [0.14, -0.26], wind: [-0.03, 0.06], strike: [0.05, -0.1] }),
    eyes(rig, skin, [0.21, 0.065, -0.05], { look: 'sad', r: 0.095, color: '#ffb23c', socket: '#4a2430', turn: 0, tilt: -Math.PI / 2 }),
  ];
}, { size: 1.05, light: 1.3, rough: 0.7, height: 2.3 });

const STRIPES = grade('#8f3a2e', '#ffce6a', -0.1, 0.1);

/** Two armies had one banner. This is who is left of them. Neither will let go first. */
export const tugOfWar = creature((rig) => {
  const body = rig.joint(null, 0, 0.5, 0);

  const men = SIDES.map((s) => {
    const red = s < 0;
    const cloak = red ? RED : BONE;
    const man = rig.joint(body, s * 1.08, 0, 0);
    const head = rig.joint(man, -s * 0.03, 0.46, 0.02);
    rig.put(man, [
      part(turned([[-0.16, 0.2], [-0.06, 0.34], [0.2, 0.3], [0.42, 0.17]], 8), grade(shade(cloak, 0.7), cloak, -0.2, 0.4)),
      part(torus(0.33, 0.05, 8), red ? GOLD : BLUE, { p: [0, -0.04, 0], r: FLAT }),
    ]);
    // One came in a tall helmet and one in a broad one.
    rig.put(head, red
      ? [part(turned([[-0.12, 0.28], [0.08, 0.33], [0.34, 0.24], [0.66, 0.07], [0.78, 0]], 8), grade('#c4862c', '#ffd98a', -0.1, 0.6)), part(torus(0.33, 0.055, 8), RED, { p: [0, 0.06, 0], r: FLAT }), part(rough(ico(0.16, 0), 0.03, 2), RED, { p: [0, 0.84, 0] })]
      : [part(turned([[-0.1, 0.28], [0.1, 0.3], [0.13, 0.48], [0.19, 0.46], [0.24, 0.31], [0.42, 0.26], [0.52, 0]], 9), grade('#7f93b4', '#e4ecf8', -0.1, 0.5)), part(torus(0.33, 0.045, 9), BLUE, { p: [0, 0.25, 0], r: FLAT })]);
    rig.put(head, [part(ico(0.27, 1), '#2a1c30', { p: [0, -0.04, 0.06], s: [1, 0.8, 1], ao: 0 })]);
    const face = rig.joint(head, 0, -0.03, 0.3);
    // Its half of the flag, torn as far as a flag can be.
    const half = rig.joint(body, s * 0.64, 0.42, 0.1);
    const edge = [0, 0.12, -0.08, 0.1, -0.12, 0.06, 0];
    rig.put(half, [
      part(cloth((u, v) => {
        const z = (v - 0.5) * 1.24;
        const inner = edge[Math.round(v * 6)] + s * 0.03;
        const x = red ? inner - (1 - u) * (0.64 + inner) : inner + u * (0.64 - inner);
        // Pulled at the corners, slack in the middle.
        return [x - s * 0.64 * (1 - (Math.abs(x) / 0.64) ** 2 * (1 - (z / 0.62) ** 2) * 0.22), -Math.sin((x / 1.28 + 0.5) * Math.PI) * 0.1, z * (1 - 0.1 * Math.sin((x / 1.28 + 0.5) * Math.PI))];
      }, 4, 6), (x, y, z) => STRIPES(0, Math.abs(z) > 0.38 ? -1 : 1), { ao: 0 }),
      part(plate(Array.from({ length: 7 }, (_, i) => [s * Math.sin((i / 6) * Math.PI) * 0.3, Math.cos((i / 6) * Math.PI) * 0.3]), 0.03), RED, { p: [-s * 0.6, -0.06, 0], r: [Math.PI / 2, 0, -s * 0.05], ao: 0 }),
    ]);
    const hands = [-0.52, 0.52].map((z) => {
      const palm = rig.joint(half, 0, 0.02, z);
      rig.put(palm, [part(ico(0.1, 0), red ? GOLD : BLUE)]);
      rig.span(man, [-s * 0.12, 0.22, z * 0.5], palm, [0, 0, 0], 0.1, 0.075, cloak);
      return palm;
    });
    return { s, man, head, face, half, hands };
  });

  const before = rig.joints.length;
  const walk = manyLegs(rig, {
    body, hips: [[0.95, -0.08, 0], [1.21, -0.08, 0]], foot: [0.02, 1], step: 0.5, lift: 0.18, leg: [0.1, 0.09, 0.08], color: '#4c3448', bend: [0.02, 0, 0.08], bob: 0.05, rear: 0.1, push: 0.2, sink: 0.12, fall: 'none',
    shoe: () => [part(hull([[-0.12, 0.08, 0.09, 0.08], [0.06, 0.09, 0.12, 0.09], [0.22, 0.05, 0.08, 0.05]], 6), '#4c3448')],
  });
  const feet = rig.joints.slice(before);
  // They swing each other round, and on round until they stand again.
  const round = (a) => {
    const turn = -a.rise * 1.1 - a.wind * 0.7 + (a.past ? 2 - a.slam : a.slam) * (a.slam ? TAU : 0) + a.strike * 0.9 + a.crouch * 0.5 + a.fly * 1.25;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    body.rotation.y += turn;
    for (const f of feet) {
      const { x, z } = f.position;
      f.position.x = x * c + z * s;
      f.position.z = z * c - x * s;
      f.rotation.y += turn;
    }
  };
  return [
    walk, round,
    men.map(({ s, man, head, half }) => [
      // Leaning out, heels in, each looking at the other.
      pose(man, { rest: [0, -s * 0.62, -s * 0.3], tense: [0, 0, s * 0.34, s * 0.02, -0.08], burst: [0, 0, -s * 0.42, s * 0.16], guard: [0, 0, s * 0.3], hit: [-0.2, 0, -s * 0.2], death: [-0.3, 0, -s * 1.15, s * 0.42, -0.24, 0.1] }),
      (a) => { const k = Math.sin(a.time * 2.6) * 0.1 * a.calm + a.sway * 0.12; man.position.x += k; man.rotation.z -= k * 0.9; half.position.x += k; },
      pose(head, { rest: [-0.1, 0, s * 0.2], tense: [-0.2], burst: [0.1], death: [0.2, 0, -s * 0.3] }), swing(head, [0.05, 0.1], 2.1, s),
      pose(half, { tense: [0, 0, -s * 0.12, 0, -0.06], burst: [0, 0, s * 0.1, s * 0.04, 0.12], fly: [0, 0, 0, 0, 0.15], death: [0.3, s * 0.35, s * 0.2, s * 0.5, -0.7, 0.1] }), swing(half, [0.05, 0, 0.05, 0, 0.02], 5, s),
    ]),
    men.map(({ face }) => eyes(rig, face, [0.1, 0, 0], { look: 'angry', r: 0.075, color: '#ffcf5a', socket: '#1c1220', turn: 0.3, tilt: -0.3 })),
  ];
}, { size: 1.05, light: 1.35, rough: 0.75, height: 1.9 });
