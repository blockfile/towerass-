import { SIDES, arm, creature, cyl, dodeca, eyes, fourLegs, glance, grade, ico, lit, loft, part, pose, shade, slab, swing, taper, torus, tube } from './kit.js';
import { sculpture } from './stage.js';

const OAK = '#9a5f36';
const DARK = '#4d2f35';
const HAND = '#c98f5a';
const GOLD = '#d9ab55';
const VELVET = '#5b2f78';

/**
 * Seven chairs sit in council. This one was never carved, never voted in and never empty, whatever it looks like.
 * It walks on its own legs and lays its own hands on the table. The seven voting balls on its back are the others'.
 */
export const eighthChair = creature((rig) => {
  const body = rig.joint(null, 0, 1.28, 0);
  const back = rig.joint(body, 0, 0.16, -0.5);
  const oak = grade(shade(OAK, 0.7), shade(OAK, 1.1), -0.3, 0.3);

  // Seat: a frame, a cushion with a hollow where somebody sits, and tassels.
  rig.put(body, [
    part(taper(1.42, 1.3, 0.22, 1.22, 1.1), oak, { p: [0, -0.02, 0] }),
    part(taper(1.46, 1.46, 0.05, 1.26, 1.26), GOLD, { p: [0, 0.1, 0] }),
    part(loft([[1, 0.12], [1.05, 0.22], [0.86, 0.31], [0.42, 0.22]].map(([k, y]) => Array.from({ length: 8 }, (_, i) => {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      return [Math.sign(Math.sin(a)) * Math.min(0.56, Math.abs(Math.sin(a)) * 0.62) * k, y, Math.sign(Math.cos(a)) * Math.min(0.48, Math.abs(Math.cos(a)) * 0.54) * k + 0.04];
    }))), grade(shade(VELVET, 0.7), '#8d46b0', 0.1, 0.32)),
    ...SIDES.map((s) => part(cyl(0.02, 0.075, 0.22, 6), GOLD, { p: [s * 0.62, -0.18, 0.56] })),
    // Apron carved like a mouth that is shut.
    part(slab([[-0.6, 0], [0.6, 0], [0.42, -0.2], [0.16, -0.13], [0, -0.24], [-0.16, -0.13], [-0.42, -0.2]], 0.1), OAK, { p: [0, -0.1, 0.54] }),
    // Arm rests, on posts.
    ...SIDES.flatMap((s) => [
      part(taper(0.13, 0.17, 0.5, 0.13, 0.17), OAK, { p: [s * 0.66, 0.33, 0.34] }),
      part(tube([[s * 0.62, 0.72, -0.5], [s * 0.7, 0.62, -0.1], [s * 0.72, 0.6, 0.35]], 0.085, { sides: 6, steps: 5 }), shade(OAK, 1.1)),
    ]),
  ]);

  // The back leans away like a listener, tall and pointed, and its wings keep the light out.
  const arch = [[-0.56, 0], [0.56, 0], [0.74, 0.9], [0.72, 1.6], [0.42, 2.08], [0, 2.36], [-0.42, 2.08], [-0.72, 1.6], [-0.74, 0.9]];
  const inner = arch.map(([x, y]) => [x * 0.76, 0.1 + y * 0.84]);
  const lean = [-0.1, 0, 0];
  rig.put(back, [
    part(slab(arch, 0.2, 0.05), grade(shade(OAK, 0.75), shade(OAK, 1.15), 0, 2.3), { r: lean, vary: 0.05 }),
    part(slab(inner, 0.12, 0.03), grade('#33194a', '#1d1030', 0.2, 1.7), { p: [0, 0, 0.1], r: lean }),
    ...SIDES.map((s) => part(slab([[0, 0.34], [0.46, 0.5], [0.52, 1.0], [0.34, 1.5], [0.05, 1.72]], 0.1, 0.03), shade(OAK, 1.05), { p: [s * 0.68, 0, -0.02], r: [-0.1, -Math.PI / 2 + s * 0.24, 0] })),
    // A finial like an ear, and horns of carved leaf.
    part(dodeca(0.13), GOLD, { p: [0, 2.44, -0.25] }),
    ...SIDES.map((s) => part(tube([[s * 0.66, 1.6, -0.16], [s * 0.95, 1.8, -0.22], [s * 1.0, 2.12, -0.26], [s * 0.84, 2.24, -0.24]], (t) => 0.085 * (1 - t * 0.6), { sides: 6, steps: 7 }), GOLD)),
  ]);
  // Seven votes along the arch.
  const votes = Array.from({ length: 7 }, (_, i) => {
    const a = ((i - 3) / 3) * 1.18;
    const [x, y] = [Math.sin(a) * 0.68, 1.38 + Math.cos(a) * 0.68 + (i === 3 ? 0.08 : 0)];
    const seat = rig.joint(back, x, y, 0.06 - y * 0.1);
    rig.shine(seat, [lit(ico(0.085, 1), '#cfe9ff')]);
    return [
      pose(seat, { wind: [0, 0, 0, x * 0.12, 0.06, 0.05], draw: [0, 0, 0, x * 0.75, 0.42, 0.5, 0.7], loose: [0, 0, 0, x * 1.9, 0.1, 1.5, -0.4], death: [0, 0, 0, x * 0.3, -y * 0.35, 0.9] }),
      (a) => { seat.position.y += Math.sin(a.time * 9 + i * 1.7) * 0.05 * a.draw; },
    ];
  });

  // Its hands lie on the rests until they do not.
  const hands = SIDES.map((s) => {
    const it = arm(rig, { s, from: body, shoulder: [0.76, 0.66, -0.36], hand: [0.75, 0.72, 0.42], r: [0.1, 0.085, 0.07], color: HAND, sleeve: VELVET, bend: [0.16, 0.12, 0] });
    rig.put(it.hand, [
      part(taper(0.2, 0.24, 0.11, 0.16, 0.24), HAND, { p: [0, 0, 0.06] }),
      ...[-1.5, -0.5, 0.5, 1.5].map((f) => part(tube([[f * 0.055, 0.02, 0.15], [f * 0.075, 0.05, 0.3], [f * 0.085, -0.09, 0.4]], (t) => 0.038 - t * 0.014, { sides: 5, steps: 3 }), HAND)),
      part(torus(0.105, 0.035, 8), GOLD, { p: [0, 0, -0.03] }),
    ]);
    return it.hand;
  });

  return [
    fourLegs(rig, {
      body, gait: 'amble', step: 0.75, lift: 0.3, rear: 0.75, bob: 0.06, roll: 0.05, push: 0.3, sink: 0.35, fall: 'back',
      front: { hip: [0.56, -0.08, 0.46], foot: [0.72, 0.64] }, back: { hip: [0.54, -0.08, -0.46], foot: [0.68, -0.66] },
      leg: [0.15, 0.1, 0.055], color: OAK, shin: shade(OAK, 0.85), bend: [0.2, 0.16, 0.18, -1],
      shoe: () => [part(dodeca(0.13), GOLD, { p: [0, 0.11, 0.02] }), ...[-0.7, 0, 0.7].map((a) => part(taper(0.05, 0.06, 0.12, 0.05, 0.1), DARK, { p: [Math.sin(a) * 0.12, 0.06, 0.02 + Math.cos(a) * 0.12], r: [0.4, a, 0] }))],
    }),
    pose(back, { wind: [-0.22], strike: [0.3], draw: [-0.14], loose: [0.18], hit: [-0.2], guard: [0.35], death: [-0.12] }), swing(back, [0.02, 0, 0.015], 1.1),
    hands.map((hand, i) => {
      const s = SIDES[i];
      return [
        pose(hand, { wind: [-0.9, 0, 0, s * 0.18, 0.95, -0.1, 0.25], strike: [0.7, 0, 0, -s * 0.35, -0.2, 0.95, 0.35], draw: [-1.2, 0, s * 0.5, s * 0.45, 0.75, 0.1, 0.15], loose: [-0.2, 0, 0, s * 0.3, 0.25, 0.75, 0.2], guard: [-1.2, 0, 0, -s * 0.5, 0.6, 0.35], death: [0.5, 0, 0, s * 0.35, -0.3, 0.1] }),
        // Waiting, it drums its fingers.
        (a) => { hand.rotation.x += Math.max(0, Math.sin(a.time * 7 + i * 0.8)) * 0.22 * a.calm * (Math.sin(a.time * 0.8 + i * 2) > 0.3 ? 1 : 0); },
      ];
    }),
    eyes(rig, back, [0.2, 1.34, 0.06], { look: 'slit', r: 0.17, color: '#e8f4ff', socket: '#120a1f', turn: 0.05, tilt: -0.1 }),
    glance(back, { wide: 0.12, speed: 0.5 }),
  ];
}, { light: 1.35, rough: 0.6, size: 1.08, height: 3.7, throws: { tint: '#9a7ad8', spark: '#cfe9ff', size: 1.1, trail: 2, mouth: [2.4, 0.6] } });

/** The deciding vote hides in the box, while a whisper travels between ears. */
export const ballotBox = sculpture({ gait: 'crawl', size: 0.98, glow: 'sun', legs: 'oak' }, (p) => {
  p.box('bark', 0, 13, 0, 96, 73, 82);
  p.box('rust', 0, 15, 44, 77, 52, 8);
  p.eyes(21, 26, 50, 11, 'angry');
  p.hinge(0, 49, -39, 'lid', () => {
    p.box('gold', 0, 0, 39, 110, 13, 92);
    p.box('pitch', 0, 7, 39, 53, 3, 13);
    p.box('ivory', 6, 27, 36, 41, 42, 6, -8, 0, 11);
  });
});

export const gossip = sculpture({ gait: 'drift', size: 1.02, glow: 'pink', fall: 'back' }, (p) => {
  p.oval('blue', 0, 0, 0, 29, 39, 32);
  p.eyes(0, 14, 30, 12);
  p.pair((s) => {
    p.hinge(s * 16, 3, 0, p.flap(s), () => {
      p.oval('blush', s * 27, 14, 0, 23, 46, 17, 0, 0, s * -34);
      p.oval('coral', s * 30, 19, 11, 13, 29, 9, 0, 0, s * -34);
    });
  });
});
