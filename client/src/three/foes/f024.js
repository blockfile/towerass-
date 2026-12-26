import {
  FLAT, SIDES, TAU, above, box, coat, creature, cyl, disc, glance, grade, hop, hull, ico, inStep, lit, manyLegs, part, plate, pose, rough, shade, slab, spray, stretch, swing, taper, torus, trail, tube, turned, twoLegs,
} from './kit.js';

const MUD = '#c08a3c';
const SPOT = '#7fe0ea';
const PALE = '#ffe7b4';
const GOLD = '#f2b84a';
const RED = '#cf3f3a';
const LIE = [Math.PI / 2, 0, 0];

/**
 * He comes out of the mud with whatever you lost in it, and he has never yet given any of it back. It all goes on the
 * heap on his back: the chair, the carpet, the clock, somebody's boot.
 */
export const mudlark = creature((rig) => {
  const body = rig.joint(null, 0, 0.98, 0);
  const jaw = rig.joint(body, 0, -0.2, 0.35);
  const skin = coat(PALE, MUD, shade(MUD, 0.62), -0.7, 0.85);
  rig.put(body, [
    part(rough(hull([[-1.75, -0.2, 0.2, 0.28], [-1.2, -0.16, 0.5, 0.5], [-0.6, -0.02, 0.86, 0.74], [0, 0.06, 1.06, 0.84], [0.55, 0.12, 1.18, 0.8], [1.0, 0.1, 1.12, 0.62], [1.32, 0.06, 0.9, 0.42], [1.5, 0.02, 0.5, 0.22]], 12, 0.72), 0.03, 4), skin),
    // The upper lip goes all the way round to the cheeks.
    part(tube([[-1.14, -0.24, 0.5], [-1.06, -0.12, 1.06], [-0.62, -0.02, 1.42], [0, 0.02, 1.56], [0.62, -0.02, 1.42], [1.06, -0.12, 1.06], [1.14, -0.24, 0.5]], 0.14, { sides: 6, steps: 14 }), '#ffd68a', { ao: 0 }),
    part(plate(disc(1, 14), 0.05), '#43131e', { p: [0, -0.2, 0.62], r: FLAT, s: [1.05, 0.86, 1], ao: 0 }),
    // Blue freckles, brightest where he likes himself best.
    ...[[0.62, 0.62, 1.04, 0.11], [-0.62, 0.62, 1.04, 0.11], [0.88, 0.6, 0.55, 0.15], [-0.88, 0.6, 0.55, 0.15], [0.98, 0.34, 0.12, 0.13], [-0.98, 0.34, 0.12, 0.13], [0.28, 0.5, 1.3, 0.1], [-0.28, 0.5, 1.3, 0.1], [0.72, 0.42, -0.6, 0.1], [-0.72, 0.42, -0.6, 0.1], [0.4, 0.28, -1.2, 0.08], [-0.4, 0.28, -1.2, 0.08], [0, 0.84, 0.72, 0.08], [1.06, 0.2, 0.8, 0.09], [-1.06, 0.2, 0.8, 0.09]].map(([x, y, z, r]) => part(ico(r, 0), SPOT, { p: [x, y, z], s: [1, 0.55, 1], ao: 0 })),
  ]);
  rig.put(jaw, [
    part(rough(hull([[-0.35, 0, 0.96, 0.34], [0.2, 0, 1.12, 0.4], [0.75, 0, 1.0, 0.36], [1.1, 0, 0.62, 0.24]], 12, 0.12), 0.02, 6), grade('#fff2cf', '#e8bd74', -0.32, 0.1), { r: [0, 0, Math.PI], ao: 0.1 }),
    part(tube([[-1.08, 0.04, -0.1], [-0.98, 0.04, 0.6], [-0.56, 0.05, 1.0], [0, 0.06, 1.13], [0.56, 0.05, 1.0], [0.98, 0.04, 0.6], [1.08, 0.04, -0.1]], 0.13, { sides: 6, steps: 14 }), '#ffd68a', { ao: 0 }),
    part(hull([[-0.2, 0.08, 0.4, 0.1], [0.4, 0.12, 0.5, 0.13], [0.86, 0.1, 0.3, 0.08]], 8), '#e87f86', { ao: 0 }),
  ]);
  // Eyes on top like two lamps on a cart; they look each for itself.
  const balls = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.46, 0.98, 0.82);
    rig.put(j, [
      part(ico(0.42, 1), '#fff6dc', { ao: 0.1 }),
      part(turned([[-0.12, 0.49], [0.12, 0.49], [0.34, 0.35], [0.48, 0]], 11), '#d69a48', { p: [0, 0, -0.02], r: [-1.35, 0, 0], ao: 0 }),
    ]);
    const iris = rig.joint(j, s * 0.03, 0.25, 0.33);
    rig.shine(iris, [lit(plate(disc(0.2, 9), 0.05), '#ffb42e', { r: [-0.68, 0, 0] })]);
    rig.put(iris, [part(plate([[-0.15, 0.045], [0.15, 0.045], [0.15, -0.045], [-0.15, -0.045]], 0.05), '#2c1418', { p: [0, 0.016, 0.022], r: [-0.68, 0, 0], ao: 0 })]);
    return { j, iris, s };
  });
  const fan = (n, r, wide) => plate([[0, 0], ...Array.from({ length: n * 2 + 1 }, (_, i) => {
    const a = ((i / (n * 2)) * 2 - 1) * wide;
    const k = i % 2 ? r * 0.82 : r;
    return [Math.sin(a) * k, Math.cos(a) * k];
  })], 0.1);
  const tails = [0, 1].reduce((list, i) => [...list, rig.joint(list[i - 1] ?? body, 0, i ? 0 : -0.2, i ? -0.62 : -1.5)], []);
  rig.put(tails[0], [part(hull([[-0.66, 0, 0.12, 0.2], [0.1, 0, 0.24, 0.3], [0.3, 0, 0.16, 0.2]], 8), shade(MUD, 0.8))]);
  rig.put(tails[1], [part(fan(3, 0.95, 0.72), grade(SPOT, '#c47a36', -0.15, 0.15), { p: [0, 0, 0.2], r: [-Math.PI / 2, 0, Math.PI / 2 - 0.5], ao: 0 })]);

  // The heap. Each layer leans a moment later than the one it stands on.
  const pack = rig.joint(body, 0, 0.72, -0.42);
  const middle = rig.joint(pack, 0, 0.78, 0);
  const crown = rig.joint(middle, 0, 0.62, 0);
  const weave = (x, y, z) => grade('#8a5228', '#d99a52', 0, 1)(0, (Math.floor((Math.atan2(x, z) / TAU) * 16 + Math.floor(y * 7)) % 2 ? 0.9 : 0.35));
  rig.put(pack, [
    part(turned([[-0.12, 0.66], [0.2, 0.82], [0.58, 0.96], [0.66, 1.02], [0.74, 0.98]], 13), weave, { s: [1, 1, 0.8], ao: 0.2 }),
    part(torus(0.98, 0.09, 13), '#e8b46a', { p: [0, 0.7, 0], r: FLAT, s: [1, 0.8, 1] }),
    // Straps over the shoulders.
    ...SIDES.map((s) => part(tube([[s * 0.72, 0.4, 0.5], [s * 0.86, 0.02, 0.86], [s * 0.96, -0.4, 0.7]], 0.09, { sides: 4, steps: 5, squash: 1.8 }), '#7a3428')),
  ]);
  rig.put(middle, [
    // A carpet nobody came back for, longer than he is wide.
    part(cyl(0.29, 0.29, 2.5, 9), (x) => grade(RED, RED, 0, 1)(0, x), { p: [0, 0.18, 0.18], r: [0, 0.16, Math.PI / 2] }),
    ...[-1.02, -0.6, 0.6, 1.02].map((x) => part(cyl(0.305, 0.305, 0.12, 9), PALE, { p: [x * Math.cos(0.16), 0.18, 0.18 - x * Math.sin(0.16)], r: [0, 0.16, Math.PI / 2] })),
    // Bundles, tied.
    part(rough(ico(0.5, 1), 0.04, 3), '#4d86c6', { p: [-0.42, 0.14, -0.34], s: [1.1, 0.9, 0.9] }),
    part(rough(ico(0.44, 1), 0.04, 5), '#8c5aa8', { p: [0.46, 0.1, -0.36], s: [1, 0.9, 1] }),
    part(torus(0.5, 0.05, 10), PALE, { p: [-0.42, 0.14, -0.34], r: [0, 0.5, 0], s: [1.1, 0.95, 1] }),
    // A picture frame: some admiral, turned to the wall.
    part(box(0.92, 0.74, 0.09), GOLD, { p: [0.08, 0.42, -0.7], r: [0.35, 0.12, 0.2] }), part(box(0.68, 0.5, 0.06), '#7c5a44', { p: [0.08, 0.41, -0.75], r: [0.35, 0.12, 0.2] }),
  ]);
  const clock = rig.joint(middle, -0.4, 0.62, 0.3);
  rig.put(clock, [
    part(cyl(0.36, 0.36, 0.2, 12), GOLD, { r: [Math.PI / 2 - 0.5, 0, 0] }), part(cyl(0.29, 0.29, 0.03, 12), '#fffaf0', { p: [0, 0.05, 0.1], r: [Math.PI / 2 - 0.5, 0, 0], ao: 0 }),
    part(box(0.05, 0.22, 0.03), '#33202a', { p: [0.02, 0.14, 0.1], r: [-0.5, 0, 0.3], ao: 0 }), part(box(0.05, 0.16, 0.03), '#33202a', { p: [0.06, 0.06, 0.14], r: [-0.5, 0, -1.3], ao: 0 }),
    ...SIDES.map((s) => part(ico(0.12, 0), GOLD, { p: [s * 0.2, 0.36, -0.12] })),
  ]);
  // On top a chair, the wrong way up.
  rig.put(crown, [
    part(box(0.72, 0.1, 0.7), '#b8482f', { p: [0.2, 0.1, -0.1], r: [0.14, 0.4, -0.12] }),
    ...SIDES.flatMap((s) => SIDES.map((f) => {
      const [x, z] = [s * 0.3 * Math.cos(0.4) + f * 0.28 * Math.sin(0.4), f * 0.28 * Math.cos(0.4) - s * 0.3 * Math.sin(0.4)];
      return part(turned([[0, 0.055], [0.3, 0.075], [0.36, 0.05], [0.78, 0.045]], 6), '#e0703c', { p: [0.2 + x, 0.12 - s * 0.03, -0.1 + z], r: [f * 0.1, 0, -s * 0.12 - 0.1] });
    })),
    part(cyl(0.035, 0.035, 0.6, 5), '#e0703c', { p: [0.2, 0.42, 0.18], r: [0, 0.4, Math.PI / 2] }),
  ]);
  // What is tied to the sides swings.
  const boot = rig.joint(middle, 1.12, 0.08, 0.06);
  rig.put(boot, [part(cyl(0.02, 0.02, 0.3, 4), PALE, { p: [0, -0.14, 0] }), part(turned([[-0.66, 0.13], [-0.28, 0.17], [-0.24, 0.2]], 7), '#5c3a32'), part(hull([[-0.16, -0.68, 0.12, 0.09], [0.1, -0.68, 0.14, 0.1], [0.34, -0.7, 0.1, 0.07]], 7), '#5c3a32'), part(cyl(0.2, 0.2, 0.06, 7), GOLD, { p: [0, -0.25, 0] })]);
  const anchor = rig.joint(middle, -1.12, 0.08, 0.3);
  rig.put(anchor, [
    part(torus(0.11, 0.045, 7), '#93a3bd', { p: [0, -0.1, 0] }), part(cyl(0.055, 0.065, 0.8, 5), '#93a3bd', { p: [0, -0.58, 0] }), part(box(0.44, 0.08, 0.08), '#93a3bd', { p: [0, -0.32, 0] }),
    part(tube([[-0.4, -0.7, 0], [-0.26, -0.92, 0], [0, -1.0, 0], [0.26, -0.92, 0], [0.4, -0.7, 0]], 0.07, { sides: 5, steps: 8 }), '#93a3bd'),
    ...SIDES.map((s) => part(taper(0.02, 0.24, 0.24, 0.05, 0.08), '#b9c8dd', { p: [s * 0.42, -0.62, 0] })),
  ]);
  const coins = Array.from({ length: 12 }, (_, i) => {
    const a = i * 0.524;
    const p = [Math.sin(a) * (1.1 + (i % 3) * 0.3), (i % 4) * 0.24, Math.cos(a) * (1.1 + (i % 3) * 0.3)];
    return i % 3 ? part(cyl(0.13, 0.13, 0.05, 7), GOLD, { p, r: [i, i * 2, 0] }) : part(slab([[-0.05, -0.2], [0.05, -0.2], [0.05, 0.1], [0.12, 0.2], [0, 0.3], [-0.12, 0.2], [-0.05, 0.1]], 0.05, 0.01), '#dfe8f0', { p, r: [i, i, 0] });
  });
  return [
    twoLegs(rig, {
      body, hip: [0.88, -0.22, 0.5], foot: [1.46, 0.82], leg: [0.34, 0.27, 0.19], color: MUD, shin: '#d9a65a', step: 0.85, lift: 0.3, bend: [0.22, 0.4, -0.16], bob: 0.1, roll: 0.1, rear: 0.26, push: 0.4, sink: 0.3, fall: 'none',
      // Fins for hands, spread wide on the mud.
      shoe: (s) => [part(fan(4, 0.62, 0.95), (x, y, z) => grade('#d9a65a', SPOT, 0.3, 0.62)(0, Math.hypot(x, z)), { p: [s * 0.02, 0.09, -0.06], r: [-Math.PI / 2 + 0.12, 0, -s * 0.5 + Math.PI], s: [1, 1, 1.2], ao: 0 })],
    }),
    pose(body, { rest: [-0.26, 0, 0, 0, 0.12], rise: [-0.12, 0, 0, 0, 0.62], slam: [0.2, 0, 0, 0, -0.25], wind: [-0.05, 0.35, 0, 0, 0.3], hit: [0.08, 0, 0, 0, 0.16], strike: [0.05, -0.3, 0, 0, -0.1, 0.1], draw: [-0.1, 0, 0, 0, 0.25], fly: [-0.1, 0, 0, 0, 0.1], death: [0.16, 0.2, 0.1, -0.3, -0.4] }), inStep(body, [0.07, 0, 0], { twice: true }),
    pose(jaw, { rest: [0.3], wind: [0.55], strike: [-0.28], rise: [0.55], slam: [-0.25], draw: [0.2], loose: [0.6], crouch: [0.05], fly: [0.6], hit: [0.35], death: [0.2] }), swing(jaw, [0.06], 1.6), above(jaw, [0, -0.24, 0.95], 0.1),
    balls.map(({ j, iris, s }, i) => [
      (a) => { const t = Math.floor(a.time * 0.8 + i * 0.5) * 2.4 + i; iris.position.x += Math.sin(t) * 0.07 * a.calm; iris.position.y += Math.cos(t * 1.7) * 0.05 * a.calm; iris.rotation.z += s * a.tense * 0.5 + a.death * s * 2.2; },
      pose(j, { tense: [0, 0, 0, 0, 0.08, 0, 0.14], hit: [0.8, 0, 0, 0, -0.12], guard: [0.9, 0, 0, 0, -0.2], burst: [0, 0, 0, 0, -0.06], death: [0.2, 0, 0, s * 0.05, -0.1] }), swing(j, [0, 0, 0, 0, 0.02], 3, i),
    ]),
    trail(tails, { sway: [0, 0.22, 0], speed: 1.8, lag: 0.9, whip: [0, -0.5, 0] }),
    tails.map((j) => pose(j, { rest: [0.14], wind: [0.14], rise: [0.26], draw: [0.1], hit: [0.12], strike: [-0.1], slam: [-0.16], loose: [-0.1], death: [-0.18] })),
    above(tails[0], [0, 0, -0.6], 0.2), above(tails[1], [0, 0, -0.75], 0.12),
    // Everything on his back is about to fall off. One day it does.
    pose(pack, { rest: [0.24], wind: [-0.1, -0.2], strike: [0.24, 0.25], rise: [-0.12], slam: [0.3], draw: [-0.14, 0, 0, 0, 0.05], loose: [0.4], fly: [-0.2], hit: [-0.15, 0, 0.12], death: [-0.3, 0, -1.5, 1.3, -0.16, 0] }), swing(pack, [0.02, 0, 0.03], 1.7), inStep(pack, [0, 0, -0.1], { lag: 0.6 }),
    pose(middle, { wind: [-0.14], strike: [0.24], rise: [-0.16], slam: [0.34, 0, 0, 0, -0.08], draw: [-0.1, 0.3, 0, 0, 0.12], loose: [0.2, -0.3], fly: [-0.12], hit: [-0.15, 0, 0.15], death: [0.1, 0.5, 0.35, 0.25, 0.1, 0.35] }), swing(middle, [0.03, 0, 0.05], 1.7, 0.8), inStep(middle, [0, 0, -0.13], { lag: 1.2 }), stretch(pack, { draw: [0.1, 0.05], loose: [-0.06, -0.08], slam: [0.05, -0.1] }),
    pose(crown, { wind: [-0.2], strike: [0.35, 0, 0, 0, 0.05], rise: [-0.24, 0, 0, 0, 0.05], slam: [0.3, 0, 0.2, 0, 0.1], draw: [0, 0.5, 0, 0, 0.2], loose: [0.2, 0, 0, 0, -0.1], fly: [-0.1, 0, 0, 0, 0.25], hit: [-0.2, 0, 0.3], death: [1.2, 0.8, 0.7, 0.3, -0.35, 0.5] }), swing(crown, [0.05, 0, 0.07], 1.7, 1.6), inStep(crown, [0, 0, -0.18], { lag: 1.8 }),
    pose(clock, { death: [0, 0, 1.4, 0.35, 0.5, 1.0], hit: [0, 0, 0.4] }), swing(clock, [0, 0, 0.08], 6.3),
    [boot, anchor].map((j, i) => [swing(j, [0.12, 0, 0.14], 1.9, i * 2), inStep(j, [0.35, 0, 0.1], { twice: true, lag: 1 }), pose(j, { tense: [0.6], burst: [-0.8], death: [0.5, 0, i ? -0.4 : 0.6] })]),
    spray(rig, coins, { at: [0, 1.6, 0.2], to: [0, 0.3, 0.7] }),
  ];
}, { size: 0.98, light: 1.35, rough: 0.6, height: 3.2, throws: { tint: '#c9974e', spark: PALE, size: 1.1, trail: 1, mouth: [1.2, 1.4] } });

const GUM = '#f0748a';
const TOOTH = '#fff6de';

/** They fell out of somebody who laughed on the bridge. They are still laughing, and would like to know at what. */
export const somebodysTeeth = creature((rig) => {
  const base = rig.joint();
  const upper = rig.joint(base, 0, 0.46, -0.52);
  // Both rows stand on the same horseshoe.
  const arch = (a, k = 1) => [Math.sin(a) * 0.62 * k, Math.cos(a) * 0.72 * k + (Math.cos(a) < 0 ? Math.cos(a) * 0.12 : 0)];
  const row = (y, h, up, lift, back) => Array.from({ length: 12 }, (_, i) => {
    const a = ((i + 0.5) / 12 - 0.5) * 3.7;
    const [x, z] = arch(a);
    const front = Math.abs(i - 5.5) < 2;
    const wide = front ? 0.22 : 0.2;
    return { a, front, gold: up && i === 7, make: (color) => part(taper(up ? wide * 0.8 : wide * 0.72, wide, h * (front ? 1.12 : 0.92), 0.14, 0.2), color, { p: [x, y + lift, z + back], r: up ? [Math.PI, -a, 0] : [0, a, 0], ao: 0.12, vary: 0.04 }) };
  });
  const gum = (y, r, back) => tube(Array.from({ length: 11 }, (_, i) => {
    const [x, z] = arch(((i / 10) - 0.5) * 3.9);
    return [x, y, z + back];
  }), r, { sides: 7, steps: 18 });
  rig.put(base, [
    part(gum(0.15, 0.16, 0), grade(shade(GUM, 0.66), GUM, 0, 0.3), { ao: 0 }),
    ...row(0.4, 0.3, false, 0, 0).map((t) => t.make(TOOTH)),
    // Wires at the back where it folds.
    ...SIDES.map((s) => part(tube([[s * 0.57, 0.2, -0.26], [s * 0.57, 0.36, -0.44], [s * 0.52, 0.47, -0.52]], 0.055, { sides: 5, steps: 4 }), '#ffcf62')),
  ]);
  const top = row(0, 0.32, true, 0.12, 0.52);
  rig.put(upper, [
    ...SIDES.map((s) => part(tube([[s * 0.52, 0, 0], [s * 0.57, 0.14, 0.08], [s * 0.57, 0.32, 0.26]], 0.055, { sides: 5, steps: 4 }), '#ffcf62')),
    part(gum(0.36, 0.17, 0.52), grade(GUM, shade(GUM, 1.12), 0.2, 0.6), { ao: 0 }),
    // The palate, with the ridges a tongue knows.
    part(turned([[0.36, 0.62], [0.5, 0.56], [0.62, 0.36], [0.66, 0]], 11), grade(GUM, '#ff9dac', 0.36, 0.66), { p: [0, 0, 0.5], s: [1, 1, 1.12], ao: 0 }),
    ...[0.24, 0.46, 0.68].map((z, i) => part(tube([[-0.3 + i * 0.03, 0.61, z], [0, 0.67 - Math.abs(z - 0.46) * 0.1, z + 0.06], [0.3 - i * 0.03, 0.61, z]], 0.035, { sides: 4, steps: 4 }), '#d9566e', { ao: 0 })),
    part(plate(disc(0.55, 10), 0.03), '#7a2038', { p: [0, 0.33, 0.52], r: FLAT, ao: 0 }),
    ...top.filter((t) => !t.gold).map((t) => t.make(TOOTH)),
  ]);
  const gold = rig.joint(upper);
  rig.shine(gold, top.filter((t) => t.gold).map((t) => t.make('#ffc23a')));
  return [
    hop(rig, { base, w: 1.2, d: 1.4, far: 0.75, high: 0.34, squash: 0.06, lean: 0.12, rear: 0.24, pound: 0.35, fall: 'none' }),
    pose(base, { strike: [0, 0, 0, 0, 0.02, 0.3], slam: [0, 0, 0, 0, 0.04, 0.4], wind: [0, 0, 0, 0, 0, -0.2], fly: [-0.2], death: [0, -0.5, 0, -0.3] }),
    // Open for the blow until it cannot open further; and clack.
    pose(upper, { rest: [-0.46], wind: [-0.65], strike: [0.45], rise: [-1.15], slam: [0.45], crouch: [0.2], fly: [-0.8], draw: [-0.5], loose: [0.2], guard: [0.3], hit: [-0.7], go: [0.12], death: [0.7, 0.9, 2.75, 0.62, 0.42, 0.72] }),
    (a) => {
      // Chatters for a while, listens, chatters again.
      const talk = Math.max(0, Math.sin(a.time * 1.3)) > 0.35 ? Math.abs(Math.sin(a.time * 15)) : 0.9;
      upper.rotation.x += (0.32 - talk * 0.32) * a.calm - a.sway * 0.55;
      upper.position.x += a.shake * 0.6;
    },
    above(upper, [0, 0.66, 0.5], 0.02),
  ];
}, { size: 1, light: 1.5, rough: 0.35, height: 1.5, throws: { tint: TOOTH, spark: '#fff', size: 0.8, trail: 1, mouth: [0.6, 0.6] } });

const BRASS = '#ffcb5e';

/** The ship went down, the captain went down with it, and nobody told the spyglass that the watch is over. */
export const lostLookout = creature((rig) => {
  const body = rig.joint(null, 0, 1.22, 0);
  const tube0 = rig.joint(body, 0, 0.16, 0);
  const second = rig.joint(tube0, 0, 0, 0.12);
  const barrel = rig.joint(second, 0, 0, 0.2);
  const lid = rig.joint(barrel, 0, 0.34, 0.86);
  const ring = (z, r, thick, color = BRASS) => part(turned([[-thick, r * 0.97], [0, r * 1.05], [thick, r * 0.97]], 11), color, { p: [0, 0, z], r: LIE, ao: 0.1 });
  const pipe = (z0, z1, r, color) => part(turned([[z0, r], [z1, r]], 10), color, { r: LIE, ao: 0.1 });
  rig.put(body, [part(turned([[-0.22, 0.12], [-0.08, 0.2], [0.02, 0.2], [0.06, 0.1]], 8), '#8f5a34'), ...SIDES.map((s) => part(taper(0.07, 0.07, 0.34, 0.16, 0.2), BRASS, { p: [s * 0.19, 0.12, 0] }))]);
  const brassy = grade('#c98a30', '#ffe08a', -0.2, 0.2);
  // Three draws: the eyepiece stays, the second slides, the barrel shoots out.
  rig.put(tube0, [pipe(-0.92, 0.42, 0.13, brassy), ring(-0.9, 0.2, 0.06), part(plate(disc(0.13, 8), 0.03), '#33202a', { p: [0, 0, -0.97], ao: 0 }), part(ico(0.1, 0), BRASS, { p: [0.17, 0, 0] })]);
  rig.put(second, [pipe(-0.66, 0.5, 0.185, brassy), ring(-0.64, 0.2, 0.05)]);
  rig.put(barrel, [
    pipe(-0.62, 0.62, 0.27, grade('#27437e', '#5b8fe0', -0.27, 0.27)), ring(-0.6, 0.29, 0.07), ring(0.02, 0.28, 0.035), ring(0.6, 0.3, 0.06),
    part(turned([[0.6, 0.29], [0.86, 0.4], [0.94, 0.4]], 11), brassy, { r: LIE, ao: 0.1 }),
    part(plate(disc(0.35, 11), 0.03), '#1f2a4c', { p: [0, 0, 0.94], ao: 0 }),
  ]);
  const lens = rig.joint(barrel, 0, 0, 0.965);
  rig.shine(lens, [lit(plate(disc(0.27, 11), 0.03), '#ffe59a')]);
  rig.put(lens, [part(plate(disc(0.1, 8), 0.03), '#2c1a3a', { p: [0, 0, 0.02], ao: 0 })]);
  // The cap, on its hinge, does what an eyelid does.
  rig.put(lid, [part(turned([[0, 0.38], [0.07, 0.38], [0.12, 0.24], [0.13, 0]], 11), BRASS, { p: [0, 0.36, 0.05], r: LIE, ao: 0.1 })]);
  return [
    manyLegs(rig, { body, ring: 3, hip: [0.12, -0.14], foot: 0.82, leg: [0.085, 0.07, 0.055], color: '#8f5a34', shin: '#d08a4e', step: 0.62, lift: 0.24, bend: [0.05, 0.08, 0], bob: 0.05, rear: 0.12, push: 0.2, sink: 0.35, fall: 'none', shoe: () => [part(turned([[0, 0.05], [0.05, 0.1], [0.14, 0.07]], 7), BRASS)] }),
    pose(body, { rise: [0, 0, 0, 0, 0.12], slam: [0, 0, 0, 0, -0.1], death: [0, 0.4, 0, 0, -1.02] }),
    // It looks for land in every direction there is.
    pose(tube0, { rest: [-0.3], wind: [-0.12], strike: [0.42], rise: [-0.5], slam: [0.55], draw: [-0.15], loose: [0.3], crouch: [-0.3], fly: [0.2], guard: [0.5], hit: [-0.35, 0, 0.3], death: [0.28, 0.5, 0.4] }), glance(tube0, { wide: 0.75, speed: 0.8 }), inStep(tube0, [0.06, 0.14, 0.05], { lag: 0.8 }),
    pose(second, { rest: [0, 0, 0, 0, 0, 0.2], wind: [0, 0, 0, 0, 0, -0.5], strike: [0, 0, 0, 0, 0, 0.42], rise: [0, 0, 0, 0, 0, -0.5], draw: [0, 0, 0, 0, 0, 0.3], loose: [0, 0, 0, 0, 0, -0.4], guard: [0, 0, 0, 0, 0, -0.4], death: [0, 0, 0, 0, 0, 0.35] }),
    pose(barrel, { rest: [0, 0, 0, 0, 0, 0.18], wind: [0, 0, 0, 0, 0, -0.55], strike: [0, 0, 0, 0, 0, 0.72], rise: [0, 0, 0, 0, 0, -0.55], draw: [0, 0, 0, 0, 0, 0.45], loose: [0, 0, 0, 0, 0, -0.5], guard: [0, 0, 0, 0, 0, -0.4], death: [0, 0, 0.6, 0, 0, 0.5] }), swing(barrel, [0, 0, 0.1, 0, 0, 0.06], 1.6),
    above(tube0, [0, 0, 2.0], 0.42), above(tube0, [0, 0, -0.95], 0.2),
    pose(lid, { rest: [-1.2], tense: [-0.7], hit: [1.0], guard: [1.05], death: [1.1] }), swing(lid, [0.08], 3), (a) => { const t = a.time % 3.7; if (t < 0.2) lid.rotation.x += Math.sin((t / 0.2) * Math.PI) * 1.15 * a.calm; },
    pose(lens, { tense: [0, 0, 0, 0, 0, 0, 0.12] }),
  ];
}, { size: 1.05, light: 1.25, rough: 0.4, metal: 0.25, height: 2, throws: { tint: '#ffe59a', spark: '#fffbe6', size: 0.9, trail: 2, mouth: [1.6, 1.2] } });
