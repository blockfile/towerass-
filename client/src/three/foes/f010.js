import * as THREE from 'three';
import {
  FLAT, SIDES, TAU, arm, coat, cone, creature, disc, eyes, float, glance, grade, hand, hull, ico, inStep, lit, manyLegs, octa, part, plate, pose, remains, rough, shade, slab, spray, stretch, swing, taper, torus, trail, tube, turned, twoLegs,
} from './kit.js';

const RIND = '#6b4a3c';
const BLOOM = '#fff6dc';
const POLLEN = '#efae4a';
const VOICE = '#b4ffe2';

/**
 * The first voice in the world was a small bird. The oldest tree grew round it, out of love, and shut it in: its trunk is
 * the cage. It strikes with everything but that; and when it falls, the bird flies.
 */
export const eldergrove = creature((rig) => {
  const body = rig.joint(null, 0, 1.0, 0);
  const wood = grade(shade(RIND, 0.55), '#a27a5c', -0.4, 1.7);
  rig.put(body, [
    part(rough(turned([[-0.5, 0.3], [-0.25, 0.72], [0.02, 0.84], [0.16, 0.68]], 10), 0.05, 4), grade(shade(RIND, 0.5), RIND, -0.5, 0.2)),
    part(plate(disc(0.7, 10), 0.05), '#7fa650', { p: [0, 0.15, 0], r: FLAT }),
  ]);

  // The bars. Those behind carry the head; those in front stand by themselves.
  const spine = rig.joint(body, 0, 0.1, -0.4);
  const bar = (w, thick) => tube([[0, 0.6], [0.4, 0.86], [0.9, 0.95], [1.4, 0.82], [1.86, 0.4]].map(([y, r], i) => [Math.sin(w + i * 0.09) * r - Math.sin(w) * 0.6, y, Math.cos(w + i * 0.09) * r - Math.cos(w) * 0.6]), (t) => thick * (1.15 - t * 0.5), { sides: 5, steps: 8 });
  const flower = (p, r, k = 1) => [
    part(plate(Array.from({ length: 10 }, (_, i) => { const w = (i / 10) * TAU; const d = (i % 2 ? 0.1 : 0.22) * k; return [Math.sin(w) * d, Math.cos(w) * d]; }), 0.03), '#ffffff', { p, r, ao: 0 }),
    part(octa(0.06 * k), '#ff9d3a', { p: p.map((n, i) => n + [0, 0.03, 0.02][i] * k), ao: 0 }),
  ];
  rig.put(spine, [
    ...[2.05, Math.PI, -2.05].map((w) => part(bar(w, 0.2), wood, { p: [Math.sin(w) * 0.6, 0, Math.cos(w) * 0.6 + 0.4] })),
    // What the arms hang from.
    part(tube([[0.95, 1.28, 0.45], [0.72, 1.34, -0.1], [0, 1.3, -0.46], [-0.72, 1.34, -0.1], [-0.95, 1.28, 0.45]], 0.17, { sides: 6, steps: 10 }), wood),
  ]);
  const bars = [0.6, -0.6, 1.32, -1.32].map((w, i) => {
    const j = rig.joint(body, Math.sin(w) * 0.6, 0.1, Math.cos(w) * 0.6);
    rig.put(j, [
      part(bar(w, i < 2 ? 0.125 : 0.16), wood),
      ...flower([Math.sin(w) * 0.42, [0.5, 1.25, 1.1, 0.7][i], Math.cos(w) * 0.42 + 0.02], [-0.6, w * 0.6, 0], 0.8),
    ]);
    return { j, axis: new THREE.Vector3(Math.cos(w), 0, -Math.sin(w)) };
  });

  // The bird.
  const bird = rig.joint(body, 0, 0.84, 0.26);
  rig.shine(bird, [
    lit(hull([[-0.34, -0.06, 0.06, 0.05], [-0.16, -0.03, 0.17, 0.16], [0.06, 0.02, 0.21, 0.2], [0.24, 0.14, 0.16, 0.17], [0.38, 0.24, 0.15, 0.15], [0.5, 0.27, 0.07, 0.08]], 8), grade('#35c49a', VOICE, -0.2, 0.3)),
    ...[-0.12, 0, 0.12].map((x) => lit(taper(0.04, 0.09, 0.46, 0.03, 0.02), '#6fe8c0', { p: [x * 1.3, -0.08, -0.5], r: [-1.75, 0, x * 1.8] })),
  ]);
  rig.put(bird, [
    part(cone(0.055, 0.24, 4), '#ff9d3a', { p: [0, 0.3, 0.6], r: [1.25, 0, 0], ao: 0 }),
    ...SIDES.map((s) => part(octa(0.04), '#1d3a38', { p: [s * 0.12, 0.34, 0.42], ao: 0 })),
  ]);
  const wings = SIDES.map((s) => {
    const j = rig.joint(bird, s * 0.14, 0.1, 0.06);
    rig.shine(j, [lit(plate([[0, 0.14], [0.26, 0.2], [0.62, 0.06], [0.5, -0.08], [0.36, -0.2], [0.14, -0.2], [0, -0.12]].map(([x, z]) => [s * x, z]), 0.04), VOICE, { r: [Math.PI / 2, 0, 0] })]);
    return j;
  });

  const head = rig.joint(spine, 0, 1.92, 0.42);
  rig.put(head, [
    part(rough(ico(0.6, 1), 0.05, 7), coat(shade(RIND, 0.6), RIND, '#a27a5c', -0.3, 0.35), { p: [0, 0, 0.02], s: [1.12, 0.62, 0.95] }),
    // Brows, a broken branch for a nose.
    ...SIDES.map((s) => part(tube([[s * 0.06, 0.18, 0.6], [s * 0.3, 0.32, 0.54], [s * 0.6, 0.3, 0.26]], (t) => 0.1 - t * 0.03, { sides: 5, steps: 5 }), '#a27a5c')),
    part(cone(0.12, 0.34, 5), '#8a634c', { p: [0, 0.02, 0.66], r: [1.1, 0, 0.1] }),
  ]);
  const cloud = ([x, y, z, r], i) => part(rough(ico(r, 1), 0.08, i + 1), grade(['#e08a4a', POLLEN, '#c9803f'][i % 3], [BLOOM, '#ffe2a4', '#fff0c8'][i % 3], y - r * 0.55, y + r * 0.7), { p: [x, y, z], s: [1, 0.78, 1] });
  const twig = (pts, r) => part(tube(pts, (t) => r * (1 - t * 0.7), { sides: 5, steps: 5 }), '#a27a5c');
  const crown = rig.joint(head, 0, 0, 0);
  rig.put(crown, [
    ...[[0, 0.52, -0.66, 0.68], [0.26, 0.4, -0.2, 0.36], [-0.3, 0.42, -0.22, 0.38], [0, 0.16, -1.26, 0.62]].map(cloud),
    twig([[0, 0.2, -0.2], [-0.12, 0.9, -0.3], [0.06, 1.42, -0.62]], 0.12), twig([[-0.1, 0.86, -0.3], [-0.42, 1.2, -0.26]], 0.07),
    ...flower([0.2, 1.05, -0.5], [-1.2, 0, 0.2]), ...flower([-0.3, 0.76, -0.12], [-0.8, -0.3, 0], 0.9), ...flower([0.1, 0.64, -1.42], [-1.9, 0, 0], 1.1), ...flower([0.07, 1.46, -0.6], [-0.9, 0, 0.3], 0.8),
  ]);
  const puffs = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.46, 0.22, -0.56);
    rig.put(j, [
      ...[[0.35, 0.18, 0.02, 0.6], [0.1, 0.38, -0.5, 0.58], [0.55, -0.1, -0.42, 0.5]].map(([x, y, z, r], i) => cloud([s * x, y, z, r], i + (s > 0 ? 4 : 8))),
      twig([[s * 0.2, 0.2, 0], [s * 0.72, 0.72, -0.05], [s * 0.86, 1.2, -0.3]], 0.11), twig([[s * 0.7, 0.7, -0.05], [s * 1.12, 0.84, 0.06]], 0.07), ...flower([s * 1.14, 0.88, 0.08], [-0.9, 0, -s * 0.3], 0.8), ...flower([s * 0.87, 1.24, -0.28], [-0.9, 0, 0], 0.8),
      ...flower([s * 0.42, 0.66, 0.12], [-1.0, 0, -s * 0.35]), ...flower([s * 0.84, 0.28, -0.2], [-1.2, 0, -s * 0.8], 0.9), ...flower([s * 0.2, 0.84, -0.62], [-1.7, 0, -s * 0.2]),
    ]);
    return j;
  });
  // Strings of blossom down the back, and one before each shoulder.
  const strings = [[puffs[0], 0.62, -0.42, 0.18], [puffs[1], -0.62, -0.42, 0.18], [crown, 0, -0.14, -1.68]].map(([from, x, y, z]) => {
    const top = rig.joint(from, x, y, z);
    const low = rig.joint(top, 0, -0.62, 0);
    const wide = from === crown ? [-0.5, -0.17, 0.17, 0.5] : [-0.12, 0.14];
    [top, low].forEach((j, k) => rig.put(j, wide.flatMap((u, i) => [
      part(taper(0.035, 0.035, 0.62, 0.035, 0.035), '#8a9a4a', { p: [u, -0.31, 0] }),
      ...[-0.16, -0.46].map((v, n) => part(octa(0.13 - k * 0.025), (i + n + k) % 2 ? BLOOM : POLLEN, { p: [u + (n ? 0.03 : -0.03), v, 0], s: [1, 1.3, 1] })),
    ])));
    return [top, low];
  });

  const arms = SIDES.map((s) => {
    const a = arm(rig, { s, from: spine, shoulder: [0.95, 1.26, 0.45], hand: [1.5, -0.5, 1.25], r: [0.2, 0.17, 0.12], color: '#8a634c', sleeve: RIND, bend: [0.38, 0.14, -0.12] });
    rig.put(a.hand, hand(s, '#a27a5c', { r: 0.22, fingers: 4, long: 1.5, curl: -0.7 }));
    rig.put(a.elbow, [part(rough(ico(0.3, 1), 0.05, 5), grade(POLLEN, BLOOM, -0.2, 0.1)), ...flower([s * 0.1, 0.27, 0.12], [-1.1, 0, 0], 0.8)]);
    return a;
  });

  const petal = (x, y, z, turn, i) => part(plate([[0, -0.13], [0.09, 0.02], [0, 0.13], [-0.09, 0.02]], 0.025), i % 3 ? BLOOM : POLLEN, { p: [x, y, z], r: [-Math.PI / 2 + (y > 0.1 ? 0.5 : 0), 0, turn], ao: 0 });
  const ring = (n, r, y) => Array.from({ length: n }, (_, i) => { const w = i * 2.4; const d = r * (0.45 + ((i * 7) % 10) * 0.055); return petal(Math.sin(w) * d, y + (y > 0.1 ? (i % 4) * 0.22 : (i % 2) * 0.01), Math.cos(w) * d, w, i); });
  const turn = new THREE.Quaternion();
  return [
    manyLegs(rig, { body, ring: 6, hip: [0.56, -0.12], foot: 1.42, leg: [0.3, 0.2, 0.07], color: RIND, shin: shade(RIND, 0.8), bend: [0.1, 0.3, 0], step: 0.5, lift: 0.16, bob: 0.04, rear: 0.1, push: 0.36, sink: 0.22, fall: 'none', shoe: () => part(ico(0.15, 0), shade(RIND, 0.7), { p: [0, 0.05, 0], s: [1.3, 0.6, 1.3] }) }),
    pose(body, { wind: [0, -0.4], strike: [0, 0.5], death: [0, 0, 0, 0, -0.6] }),
    // Held tight, and then not quite tight enough.
    bars.map(({ j, axis }, i) => (a) => j.quaternion.premultiply(turn.setFromAxisAngle(axis, a.burst * 0.3 - a.tense * 0.07 + Math.sin(a.time * 1.4 + i) * 0.012 * a.live + a.death * [1.0, 0.8, 1.1, 1.2][i]))),
    pose(spine, { wind: [-0.06], rise: [-0.12], slam: [0.05], hit: [-0.12], death: [-1.3, 0, 0.1] }),
    pose(head, { rest: [-0.3], wind: [-0.05, 0.25], strike: [0.1, -0.3], rise: [-0.15], slam: [0.15, 0, 0, 0, -0.1, 0.15], draw: [0.2], loose: [-0.2], hit: [-0.15, 0.25, 0.15], guard: [0.35], death: [0.1, 0.35] }), glance(head, { wide: 0.3, speed: 0.4 }), inStep(head, [0.03, 0, 0.06], { lag: 0.6 }),
    // Most of the blossom is on the ground in the end.
    [crown, ...puffs].map((j) => stretch(j, { death: [-0.5, -0.55] })), strings.map(([top]) => stretch(top, { death: [-0.9, -0.9] })),
    puffs.map((j, i) => [swing(j, [0.02, 0, 0.03], 1.3, i * 1.6), inStep(j, [0, 0, 0.05], { lag: 1 }), pose(j, { rise: [0, 0, SIDES[i] * 0.3, 0, 0.12], slam: [0, 0, SIDES[i] * -0.2], burst: [0, 0, 0, SIDES[i] * 0.12, 0.05], hit: [0, 0, SIDES[i] * 0.2] })]),
    strings.map((list, i) => trail(list, { sway: [0.05, 0, 0.05], speed: 1.5, lag: 0.7 + i * 0.2, drag: 0.1, whip: [0.3, 0, 0], limp: [0.9, 0, 0] })),
    arms.map(({ s, hand: j }) => [
      pose(j, {
        wind: s > 0 ? [-0.6, 0, 0, 0.35, 2.0, -0.9] : [0, 0, 0, 0.1, 0.35, 0.1], strike: s > 0 ? [0.5, -0.8, 0, -1.5, 0.3, 0.95] : [0, 0, 0, -0.15, 0.3, -0.5],
        rise: [-1.0, 0, 0, s * 0.1, 2.75, -0.5], slam: [0.3, 0, 0, -s * 0.7, 0.42, 1.0], draw: [-0.4, -s * 0.8, 0, -s * 0.75, 1.1, 0.35], loose: [-0.9, 0, 0, s * 0.4, 1.35, 0.3],
        guard: [-0.6, -s * 0.9, 0, -s * 1.0, 1.35, 0.45], hit: [-0.3, 0, 0, s * 0.2, 0.5, -0.1], death: [0.9, 0, 0, s * 0.45, 0.8, -1.65],
      }), swing(j, [0.05, 0, 0.05, 0, 0.05, 0], 1.3, s), inStep(j, [0, 0, 0, 0, 0.12, s * 0.22]),
    ]),
    pose(bird, { rest: [0, 0.1], tense: [-0.3, 0.5], burst: [-0.5, 0.5, 0, 0, 0.1], hit: [0, 1.2, 0.3], guard: [0, 0, 0, 0, -0.35] }), stretch(bird, { burst: [0.45, 0.45], tense: [0.12, 0.12] }), glance(bird, { wide: 1.1, jerky: true, speed: 0.9 }),
    (a) => {
      const beat = Math.min(1, a.tense * 0.4 + a.burst + a.hit + a.death * 6);
      bird.position.y += Math.abs(Math.sin(a.time * 2.1)) * 0.12 * a.calm + a.death * 4;
      bird.position.z += a.death ** 2 * 1.6;
      bird.position.x += a.death ** 2 * 1.5;
      bird.scale.multiplyScalar(Math.max(0.001, Math.min(1, (0.85 - a.death) * 4)));
      wings.forEach((j, i) => { j.rotation.z += SIDES[i] * (-1.05 + beat * (1.1 + Math.sin(a.time * 22) * 0.6)); j.rotation.y += SIDES[i] * (1 - beat) * 0.9; });
    },
    eyes(rig, head, [0.27, 0.12, 0.52], { look: 'angry', r: 0.13, color: '#ffd36a', socket: '#2c1a1c', turn: 0.4, tilt: -0.6 }),
    spray(rig, ring(14, 2.2, 0.4), { at: [0, 1.6, 0.2], to: [0, 0.4, 0.2], heavy: true }),
    remains(rig, ring(34, 2.3, 0.03), { from: 0.25, till: 0.9 }),
  ];
}, { size: 0.98, light: 0.95, rough: 0.9, throws: { tint: '#ffd98a', spark: BLOOM, size: 1.1, trail: 2, mouth: [2.0, 1.0] } });

const HONEY = '#ff9a1f';
const SOOT = '#3a2230';

/** Too good a hive to leave behind, so they took it along. They use it on whoever comes near, and pick it up again. */
export const borneHive = creature((rig) => {
  const hive = rig.joint(null, 0, 1.05, 0);
  const coils = [0.52, 0.66, 0.72, 0.71, 0.64, 0.52, 0.35, 0.17];
  rig.put(hive, [
    part(turned(coils.flatMap((r, i) => [[-0.6 + i * 0.165, r - 0.06], [-0.545 + i * 0.165, r], [-0.475 + i * 0.165, r]]), 11), grade('#8f4a18', '#ffb347', -0.6, 0.6)),
    part(torus(0.17, 0.055, 9), '#8a4a26', { p: [0, 0.76, 0], r: FLAT }),
    // The way in, and what runs out of it.
    part(plate(disc(0.21, 9, 0.85), 0.05), SOOT, { p: [0, -0.07, 0.71], r: [-0.05, 0, 0], ao: 0 }),
    part(tube([[-0.13, -0.1, 0.72], [-0.15, -0.3, 0.76], [-0.14, -0.56, 0.7]], (t) => 0.055 + t * 0.03, { sides: 6, steps: 5 }), HONEY),
    part(tube([[0.05, -0.16, 0.73], [0.06, -0.3, 0.76], [0.07, -0.74, 0.62]], (t) => 0.07 + t * 0.035, { sides: 6, steps: 6 }), HONEY),
    // Somebody was at it with a spoon: the comb lies open.
    ...[[-0.36, 0.34, -0.46], [-0.1, 0.42, -0.52], [-0.24, 0.13, -0.63], [0.03, 0.2, -0.68]].flatMap(([x, y, z]) => {
      const lean = -1.05 - (0.4 - y) * 0.7;
      return [
        part(turned([[-0.08, 0.15], [0.05, 0.15]], 6), '#ffe9ab', { p: [x, y, z], r: [lean, 0, 0] }),
        part(turned([[-0.02, 0.1], [0.02, 0.1]], 6), HONEY, { p: [x, y + 0.055 * Math.cos(lean), z + 0.055 * Math.sin(lean)], r: [lean, 0, 0], ao: 0 }),
      ];
    }),
  ]);

  const crew = rig.joint(null, 0, 2.25, 0);
  const bees = Array.from({ length: 6 }, (_, i) => {
    // They leave the front free.
    const w = 0.85 + (i / 5) * (TAU - 1.7);
    const at = [Math.sin(w) * 1.06, (i % 2) * 0.16, Math.cos(w) * 0.95 - 0.12];
    const bee = rig.joint(crew, ...at);
    rig.put(bee, [
      part(hull([[-0.4, -0.03, 0.02, 0.02], [-0.24, 0, 0.19, 0.18], [0.02, 0.01, 0.26, 0.24], [0.2, 0.02, 0.2, 0.2], [0.28, 0.03, 0.12, 0.12]], 6), '#ffd23a'),
      part(hull([[-0.43, -0.03, 0.01, 0.01], [-0.3, -0.01, 0.16, 0.15]], 6), SOOT),
      part(hull([[-0.17, 0, 0.235, 0.22], [-0.04, 0.01, 0.268, 0.25]], 6), SOOT),
      part(hull([[0.1, 0.01, 0.262, 0.245], [0.2, 0.02, 0.21, 0.21]], 6), SOOT),
      part(ico(0.16, 0), SOOT, { p: [0, 0.04, 0.33] }),
      ...SIDES.map((s) => part(octa(0.07), '#fff3cf', { p: [s * 0.09, 0.13, 0.4], ao: 0 })),
    ]);
    const wings = SIDES.map((s) => {
      const wing = rig.joint(bee, s * 0.07, 0.24, 0.06);
      rig.put(wing, [part(plate([[0, 0.02], [0.12, 0.11], [0.34, 0.09], [0.4, -0.03], [0.28, -0.13], [0.08, -0.1]].map(([x, z]) => [s * x, z]), 0.02), '#e6f4f2', { r: [Math.PI / 2, s * 0.35, 0], ao: 0 })]);
      return wing;
    });
    // The end of the rope: held by the bee as long as there is something to hold.
    const knot = rig.joint(crew, at[0], at[1] - 0.17, at[2]);
    rig.span(hive, [Math.sin(w) * 0.15, 0.78, Math.cos(w) * 0.15], knot, [0, 0, 0], 0.038, 0.038, '#8a4a26', { seg: 4 });
    rig.put(knot, [part(octa(0.08), '#8a4a26')]);
    return { bee, wings, knot, w, i };
  });

  const pool = (k, y, color) => part(plate([[-0.9, 0.3], [-0.45, 0.82], [0.2, 0.7], [0.62, 0.95], [1.0, 0.2], [0.78, -0.55], [0.15, -0.72], [-0.65, -0.6]].map(([x, z]) => [x * k, z * k]), 0.03), color, { p: [0, y, 0.2], r: FLAT, ao: 0 });
  return [
    float(rig, { body: hive, bob: 0.05, lean: 0.12, rear: 0.3, push: 0.3, sink: 0.12, fall: 'none' }),
    swing(hive, [0.05, 0, 0.07], 1.6), inStep(hive, [0.14, 0, 0.08]),
    // Up with it, and let go.
    pose(hive, { rise: [0, 0.4, 0, 0, 0.75], slam: [-0.24, 0, 0, 0, -0.36], draw: [-0.45, 0, 0, 0, 0.1, -0.1], loose: [0.55, 0, 0, 0, 0.05, 0.15], hit: [-0.2, 0, 0.35], death: [0.35, 0.5, 0.75, 0, -0.46] }),
    stretch(hive, { slam: [0.22, -0.26], draw: [0.1, -0.1], loose: [-0.08, 0.12], death: [0.12, -0.16] }),
    pose(crew, { rise: [0, 0.6, 0, 0, 0.7], slam: [0, 0, 0, 0, 0.25, 0.1], draw: [0, 0.35, 0, 0, 0.1], loose: [0, -0.2], strike: [0.1, 0, 0, 0, -0.1, 0.3], hit: [0, -0.4, 0, 0, 0.1], go: [0, 0, 0, 0, 0, 0.14] }),
    bees.map(({ bee, wings, knot, w, i }) => (a) => {
      const hum = Math.sin(a.time * 3.1 + i * 2.1) * 0.06 * a.live;
      const wide = a.slam * 0.45 - a.rise * 0.3 + a.draw * 0.12 + a.hit * 0.15;
      const leave = Math.max(0, a.death * 1.5 - 0.2 - i * 0.04);
      const out = [Math.sin(w) * wide, hum, Math.cos(w) * wide];
      bee.position.x += out[0] + Math.sin(w + leave) * leave * 1.1;
      bee.position.y += out[1] + leave * 0.9;
      bee.position.z += out[2] + Math.cos(w + leave) * leave * 1.1;
      bee.rotation.y += leave * (w + 1) - a.rise * 0.5;
      bee.rotation.x += a.rise * -0.5 + a.slam * 0.4 + a.go * 0.15;
      bee.rotation.z += Math.sin(a.time * 2.3 + i) * 0.14;
      knot.position.x += out[0] + Math.sin(w) * a.death * 0.35;
      knot.position.y += out[1] * (1 - a.death) - Math.min(1, a.death * 1.6) ** 2 * 2.03;
      knot.position.z += out[2] + Math.cos(w) * a.death * 0.35;
      wings.forEach((wing, k) => { wing.rotation.z += SIDES[k] * (0.25 + Math.sin(a.time * 38 + i) * 0.5); });
    }),
    eyes(rig, hive, [0.29, 0.31, 0.6], { look: 'angry', r: 0.15, color: '#fff2b8', socket: SOOT, turn: 0.4, tilt: -0.55 }),
    remains(rig, [pool(1.3, 0.02, '#c96a14'), pool(1.18, 0.035, HONEY)], { from: 0.3, till: 0.85 }),
  ];
}, { size: 1.0, light: 1.3, rough: 0.7, throws: { tint: HONEY, spark: '#ffe08a', size: 0.9, trail: 2, mouth: [1.1, 0.9], lands: 'splash' } });

const BARK = '#7a4e3a';
const WOOD = '#f3dcae';

/** Two logs that nobody came back for. It counts the rings in its own eyes and knows how old you will get. */
export const ringOwl = creature((rig) => {
  const body = rig.joint(null, 0, 0.62, 0);
  const strips = ['#4d3027', '#a8754f', '#7a4e3a', '#c08c60', '#5e3b2e', '#94623f'].map((c) => new THREE.Color(c));
  const bark = (x, y, z) => strips[(Math.floor((Math.atan2(x, z) / TAU + 1) * 18) + (y > 0.1 ? 1 : 0)) % 6];
  /** A piece of trunk: ridges of bark all round. */
  const log = (profile) => {
    const g = turned(profile, 18);
    const at = g.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i), at.getZ(i)];
      const k = Math.round((Math.atan2(x, z) / TAU + 1) * 18) % 2 ? 1.07 : 0.95;
      at.setXYZ(i, x * k, at.getY(i), z * k);
    }
    return g;
  };
  /** A sawn end, `up` or down. */
  const sawn = (y, r, up, s, n = 4) => [1, 0.8, 0.68, 0.42, 0.28].slice(0, n).map((k, i) => part(plate(Array.from({ length: 11 }, (_, m) => { const w = (m / 11) * TAU; const d = r * k * (1 + Math.sin(w * 2 + i * 0.4) * 0.05); return [Math.cos(w) * d + (1 - k) * 0.05, Math.sin(w) * d]; }), 0.03), i % 2 ? '#b97a3c' : WOOD, { p: [0, y + up * i * 0.012, 0], r: FLAT, s: [s[0], s[2], 1], ao: 0 }));
  rig.put(body, [
    part(log([[-0.42, 0.3], [-0.25, 0.52], [0.05, 0.6], [0.35, 0.54], [0.5, 0.47]]), bark, { s: [1.08, 1, 1] }),
    ...sawn(0.49, 0.45, 1, [1.08, 1, 1]),
    // A breast of pale chips, a tail like a split shingle.
    ...[[0, 0.26], [-0.2, 0.16], [0.2, 0.16], [0, 0.02], [-0.24, -0.1], [0.24, -0.1]].map(([x, y]) => part(taper(0.2, 0.07, 0.26, 0.05, 0.05), '#e8b777', { p: [x, y, 0.56 - Math.abs(x) * 0.25 - Math.max(0, y) * 0.2], r: [Math.PI - 0.15, 0, -x] })),
  ]);
  const tail = rig.joint(body, 0, -0.04, -0.46);
  rig.put(tail, [-0.17, 0, 0.17].map((x) => part(taper(0.12, 0.2, 0.5, 0.07, 0.05), x ? shade(BARK, 0.7) : BARK, { p: [x, -0.08, -0.2], r: [-2.0, 0, x * 1.2] })));

  const head = rig.joint(body, 0, 0.74, 0);
  const ROUND = [1.14, 1, 0.98];
  rig.put(head, [part(log([[-0.32, 0.5], [-0.2, 0.6], [0.2, 0.62], [0.36, 0.57]]), bark, { s: ROUND }), ...sawn(0.36, 0.56, 1, ROUND, 5), ...sawn(-0.32, 0.48, -1, ROUND)]);
  const TILT = -0.62;
  const rounds = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.37, 0.2, 0.36);
    const at = (d) => ({ p: [Math.sin(s * 0.24) * d * Math.cos(TILT), -Math.sin(TILT) * d, Math.cos(TILT) * d], ao: 0 });
    const ring = (r, d, color, seed) => part(plate(Array.from({ length: 11 }, (_, i) => { const w = (i / 11) * TAU; const k = r * (1 + Math.sin(w * 2 + seed) * 0.05 + Math.sin(w * 3 + s) * 0.035); return [Math.cos(w) * k, Math.sin(w) * k]; }), 0.03), color, { ...at(d), r: [TILT, s * 0.24, 0] });
    rig.put(j, [
      part(rough(turned([[-0.2, 0.36], [0.05, 0.43], [0.09, 0.42]], 12), 0.02, 3 + s), shade(BARK, 0.55), { r: [Math.PI / 2 + TILT, 0, -s * 0.2] }),
      ring(0.37, 0.1, WOOD, 0), ring(0.315, 0.115, '#c08848', 0.4), ring(0.275, 0.13, WOOD, 0.8), ring(0.22, 0.145, '#c08848', 1.2),
      ring(0.085, 0.185, SOOT, 0),
      // Where the wood has split in drying.
      part(plate([[s * 0.12, 0.05], [s * 0.36, 0.2], [s * 0.33, 0.27]], 0.03), SOOT, { ...at(0.165), r: [TILT, s * 0.24, 0] }),
    ]);
    rig.shine(j, [lit(plate(disc(0.17, 10), 0.03), '#ffae3a', { ...at(0.165), r: [TILT, s * 0.24, 0] })]);
    return j;
  });
  rig.put(head, [
    part(cone(0.12, 0.42, 5), '#ff8a2a', { p: [0, 0.02, 0.6], r: [2.5, 0, 0] }),
    // Broken branches for ears, one of them still in leaf.
    ...SIDES.map((s) => part(tube([[s * 0.42, 0.38, 0.1], [s * 0.62, 0.66, 0.0], [s * 0.66, 0.98, -0.14]], (t) => 0.13 - t * 0.05, { sides: 6, steps: 5 }), grade(shade(BARK, 0.6), '#b98258', 0.4, 1))),
    ...SIDES.map((s) => part(tube([[s * 0.6, 0.62, 0.0], [s * 0.86, 0.72, -0.04]], 0.055, { sides: 5, steps: 2 }), BARK)),
    ...[[0.95, 0.74, -0.04, 1.3], [0.72, 1.06, -0.12, 0.2], [0.6, 1.02, -0.22, -0.7]].map(([x, y, z, turn]) => part(slab([[0, -0.13], [0.09, 0], [0, 0.2], [-0.09, 0]], 0.04, 0.01), '#8fd05a', { p: [x, y, z], r: [-0.9, 0, -turn] })),
  ]);

  // Built as they hang; lifted, the outer side is what you see from above.
  const feather = (z, long, wide) => [[z - wide, -long + 0.12], [z, -long], [z + wide, -long + 0.12]];
  const outline = [[-0.3, 0.1], [-0.36, -0.3], ...feather(-0.24, 0.9, 0.1), ...feather(0.0, 1.04, 0.1), ...feather(0.24, 1.02, 0.1), ...feather(0.46, 0.86, 0.09), [0.42, -0.36], [0.26, 0.06]];
  const wings = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.52, 0.5, 0);
    const flat = (points, x, color) => part(slab(points, 0.07, 0.02), color, { p: [s * x, 0, 0], r: [0, Math.PI / 2, 0] });
    rig.put(j, [
      flat(outline, 0.08, (x, y, z) => strips[Math.floor((z + 1) * 9) % 6]),
      flat([[-0.26, 0.12], [-0.32, -0.34], [0.0, -0.5], [0.36, -0.36], [0.22, 0.1]], 0.12, BARK),
      ...[[-0.3, -0.52, 0.42], [-0.27, -0.7, 0.46]].map(([z, y, w]) => flat([[z, y], [z + w * 0.5, y - 0.1], [z + w * 1.5, y], [z + w * 1.5, y + 0.08], [z + w * 0.5, y - 0.02], [z, y + 0.08]], 0.13, WOOD)),
    ]);
    return j;
  });

  const claw = () => [-0.5, 0, 0.5].map((w) => part(cone(0.075, 0.34, 4), '#ff8a2a', { p: [Math.sin(w) * 0.15, 0.065, Math.cos(w) * 0.15], r: [Math.PI / 2, 0, -w], ao: 0 }));
  return [
    twoLegs(rig, { body, hip: [0.24, -0.3, 0.04], foot: [0.27, 0.1], leg: [0.14, 0.1, 0.09], color: BARK, shin: '#e0792a', shoe: claw, step: 0.42, lift: 0.14, bob: 0.09, roll: 0.2, rear: 0.3, push: 0.3, sink: 0.2, fall: 'none' }),
    pose(body, { crouch: [-0.2], fly: [0.75, 0, 0, 0, 0.25], strike: [0.15], death: [0.95, -0.25, 0, -0.25, -0.12] }), stretch(body, { tense: [0.04, 0.1], guard: [0.05, -0.15] }),
    pose(head, { wind: [-0.25], strike: [0.35, 0, 0, 0, -0.08, 0.12], draw: [-0.2], crouch: [0.2, 0, 0, 0, -0.1], fly: [-0.6], hit: [-0.2, 0.8], guard: [0.35, 0, 0, 0, -0.14], death: [-3.15, 0.35, 0.2, 1.15, -0.4, 0.2] }),
    pose(tail, { wind: [-0.4], strike: [0.4], fly: [0.3], death: [-1.1, 0, 0, 0, 0, 0.26, -0.5] }),
    // It looks behind itself without turning round.
    (a) => { const t = (a.time * 0.23) % 1; head.rotation.y += (t > 0.7 ? Math.min(1, (t - 0.7) * 12, (1 - t) * 12) * 2.6 : 0) * a.calm; }, glance(head, { wide: 0.5, jerky: true, speed: 0.5 }), inStep(head, [0, 0, -0.14]),
    rounds.map((j) => [pose(j, { tense: [0, 0, 0, 0, 0.03, 0.05, 0.16], hit: [0, 0, 0, 0, 0, 0, -0.2] })]),
    wings.map((j, i) => {
      const s = SIDES[i];
      return [pose(j, { wind: [0, s * 0.25, s * 1.72], strike: [0, s * -1.0, s * 1.1], crouch: [0, s * 0.35, s * 1.95], fly: [0, s * 0.35, s * 1.55], hit: [0, 0, s * 0.9], rest: [0, 0, s * 0.12], guard: [0, s * -0.5, s * 0.55], death: [0, s * -0.3, s * 1.45], go: [0, 0, s * 0.24] }), inStep(j, [0, 0, s * 0.16], { twice: true }), swing(j, [0, 0, s * 0.04], 2)];
    }),
  ];
}, { size: 1.0, light: 1.3, rough: 0.9 });
