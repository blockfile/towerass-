import { Vector3 } from 'three';
import {
  FLAT, SIDES, above, along, arm, belly, coat, creature, cyl, disc, eyes, glance, grade, hand, hull, ico, inStep, lit, part, plate, pose, remains, rough, shade, slab, spray, stretch, swing, torus, tube, turned, twoLegs,
} from './kit.js';

const LEATHER = '#eec388';
const FOLD = '#6e4636';
const SKIN = '#f3b184';
const BRASS = '#e6b04c';
const IRON = '#6f7488';
const SKY = '#58b4ee';
const HOT = '#ff8a2a';

/** A splinter of the sky, taller than a man, standing on its lower point: weather on both sides, and two birds that have not noticed. */
const cloudOn = (x, y, k, z) => [[-0.27, 0, 0.17], [-0.06, 0.09, 0.24], [0.2, 0.03, 0.19], [0.4, -0.03, 0.12]].map(([u, v, r]) => part(plate(disc(r * k, 8, 0.8), 0.04), '#ffffff', { p: [x + u * k, y + v * k, z], ao: 0 }));
const birdOn = (x, y, z) => SIDES.map((s) => part(plate([[0, 0], [s * 0.13, 0.08], [s * 0.2, 0.05], [s * 0.13, 0.045], [0, -0.05]], 0.03), '#27465f', { p: [x, y, z], ao: 0 }));
const splinter = [
  part(slab([[-0.1, -0.2], [0.42, 0.42], [0.95, 0.72], [0.72, 1.36], [0.5, 1.62], [0.14, 2.35], [-0.16, 1.9], [-0.62, 1.66], [-0.86, 0.94], [-0.42, 0.5]].map(([x, y]) => [x * 1.22, y]), 0.24, 0.08), grade('#d3f1ff', '#2c86dc', 0.2, 2.1), { ao: 0 }),
  ...[-0.13, 0.13].flatMap((z) => [...cloudOn(0.22, 0.94, 1.15, z), ...cloudOn(-0.3, 1.42, 0.85, z), ...cloudOn(0.18, 1.8, 0.5, z), ...birdOn(0.42, 1.44, z), ...birdOn(-0.42, 0.96, z)]),
];
/** Keeps a hand on something held elsewhere: `at` in the space of the last of `joints`, which lead there from what carries the arm. */
const holds = (palm, joints, at) => {
  const v = new Vector3();
  return () => {
    v.set(...at);
    for (const j of [...joints].reverse()) v.multiply(j.scale).applyQuaternion(j.quaternion).add(j.position);
    palm.position.copy(v);
  };
};

/**
 * He blew the sky in one breath and dropped it: a piece of it is still in his back. His chest is the bellows, the
 * cheeks are full, and on the end of the pipe the next sky is already round.
 */
export const glasswright = creature((rig) => {
  const body = rig.joint(null, 0, 0.92, 0);
  const lungs = rig.joint(body, 0, 0.1, 0);
  const chest = rig.joint(body, 0, 1.4, -0.04);
  const head = rig.joint(chest, 0, 0.4, 0.42);
  const pipe = rig.joint(head, 0, -0.12, 0.62);
  const bubble = rig.joint(pipe, 0, 0, 1.36);

  rig.put(body, [
    part(turned([[-0.34, 0.5], [-0.16, 0.86], [0.08, 0.94], [0.16, 0.8]], 10), '#5b3444', { s: [1, 1, 0.86] }),
    part(torus(0.92, 0.09, 12), BRASS, { p: [0, 0.08, 0], r: FLAT, s: [1, 0.86, 1] }),
  ]);
  // Four pleats of leather: it is dark where they fold in.
  const pleats = [[0, 0.82], [0.17, 1.12], [0.34, 0.84], [0.51, 1.2], [0.68, 0.88], [0.85, 1.2], [1.02, 0.86], [1.19, 1.06], [1.3, 0.8]];
  rig.put(lungs, pleats.slice(1).map(([y, r], i) => {
    const [y0, r0] = pleats[i];
    const out = r > r0;
    return part(turned([[y0, r0], [y, r]], 12), out ? grade(FOLD, LEATHER, y0, y) : grade(LEATHER, FOLD, y0, y), { s: [1, 1, 0.86], ao: 0 });
  }));
  rig.put(chest, [
    part(turned([[-0.12, 0.9], [0, 1.02], [0.22, 0.86], [0.42, 0.46]], 11), grade('#6b3a48', '#a65a4a', -0.1, 0.4), { s: [1, 1, 0.84] }),
    part(torus(0.98, 0.08, 12), BRASS, { p: [0, 0, 0], r: FLAT, s: [1, 0.84, 1] }),
  ]);
  // The largest piece that came down is still where it came down.
  const sky = rig.joint(chest, 0.1, -0.1, -0.62);
  rig.put(sky, splinter);
  rig.put(head, [
    part(hull([[-0.42, 0.12, 0.3, 0.3], [-0.2, 0.12, 0.46, 0.46], [0.14, 0.06, 0.48, 0.46], [0.42, -0.06, 0.34, 0.3], [0.6, -0.1, 0.13, 0.12]], 10), grade(shade(SKIN, 0.78), SKIN, -0.4, 0.3)),
    part(torus(0.12, 0.07, 8), '#c4573e', { p: [0, -0.12, 0.6] }),
    // A cap, scorched, with the ears under it.
    part(hull([[-0.46, 0.2, 0.3, 0.26], [-0.22, 0.26, 0.5, 0.4], [0.08, 0.28, 0.46, 0.32], [0.2, 0.3, 0.3, 0.2]], 10), '#4a2c40'),
    part(torus(0.47, 0.055, 10), BRASS, { p: [0, 0.22, -0.04], r: [Math.PI / 2 - 0.14, 0, 0], s: [1, 0.86, 1] }),
    ...SIDES.map((s) => part(ico(0.13, 0), shade(SKIN, 0.9), { p: [s * 0.5, 0.02, -0.1], s: [0.7, 1.2, 0.8] })),
    ...SIDES.map((s) => part(torus(0.17, 0.05, 9), BRASS, { p: [s * 0.2, 0.26, 0.33], r: [-0.62, s * 0.3, 0] })),
  ]);
  const cheeks = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.33, -0.12, 0.22);
    rig.put(j, [part(ico(0.3, 1), grade('#e2714e', '#ffb58c', -0.2, 0.26), { ao: 0.1 })]);
    return pose(j, { draw: [0, 0, 0, s * 0.1, 0, 0.02, 0.5], rise: [0, 0, 0, s * 0.08, 0, 0, 0.4], loose: [0, 0, 0, 0, 0, 0, -0.3], slam: [0, 0, 0, 0, 0, 0, -0.2], death: [0, 0, 0, 0, 0, 0, -0.4] });
  });

  const LIE = [Math.PI / 2, 0, 0];
  rig.put(pipe, [
    part(cyl(0.065, 0.075, 1.5, 7), grade(IRON, '#c3c6d4', -0.08, 0.08), { p: [0, 0, 0.64], r: LIE }),
    ...[0.2, 0.86].map((z) => part(cyl(0.1, 0.1, 0.2, 7), '#f6e3bd', { p: [0, 0, z], r: LIE })),
  ]);
  // Hot where it leaves the pipe, and sky by the time it is cold.
  const warm = belly('#ff9a3c', '#ffd98a', -0.7, -0.35);
  const cold = belly('#ffe9c0', SKY, -0.35, 0.12);
  rig.put(bubble, [part(ico(0.68, 1), (x, y, z) => (z < 0.17 ? warm : cold)(x, y, z - 0.52), { p: [0, 0, 0.52], ao: 0, vary: 0.05 })]);
  rig.put(bubble, [[0.05, 1.05, 0.2, 0.24], [0.32, 0.8, 0.25, 0.2], [-0.24, 0.72, 0.62, 0.2], [0.02, 0.62, 0.95, 0.17]].map(([x, , z, r]) => {
    const dir = new Vector3(x, 0.6, z - 0.3).normalize();
    return part(ico(r, 0), '#ffffff', { p: [dir.x * 0.6, dir.y * 0.6, 0.52 + dir.z * 0.6], s: [1.2, 0.5, 0.9], ao: 0 });
  }));
  rig.shine(bubble, [lit(torus(0.16, 0.075, 9), HOT, { p: [0, 0, -0.06] }), lit(torus(0.3, 0.05, 11), '#ffc04a', { p: [0, 0, 0.0] })]);

  const [left, right] = SIDES.map((s) => arm(rig, { s, from: chest, shoulder: [0.84, 0.06, 0.12], hand: s > 0 ? [0.1, 0.2, 1.9] : [0.1, 0.2, 1.2], r: [0.2, 0.19, 0.14], color: SKIN, sleeve: '#a65a4a', bend: [0.42, -0.3, -0.1] }).hand);
  rig.put(left, [part(ico(0.19, 0), SKIN), part(torus(0.17, 0.06, 8), BRASS, { p: [-0.1, -0.04, -0.1], r: [0, 0.6, 0] })]);
  rig.put(right, [part(ico(0.19, 0), SKIN), part(torus(0.17, 0.06, 8), BRASS, { p: [0.1, -0.04, -0.1], r: [0, -0.6, 0] })]);

  const shards = Array.from({ length: 13 }, (_, i) => {
    const a = i * 0.483;
    const r = 0.45 + (i % 4) * 0.24;
    return part(slab([[-0.14, -0.1], [0.16, -0.14], [0.1, 0.18], [-0.06, 0.24]], 0.05, 0.01), i % 3 ? (i % 2 ? SKY : '#a9e2ff') : '#ffffff', { p: [Math.sin(a) * r, 0.05 + (i % 3) * 0.04, Math.cos(a) * r], r: [Math.PI / 2 + Math.sin(i) * 0.5, 0, a], ao: 0 });
  });
  return [
    twoLegs(rig, { body, hip: [0.42, -0.2, 0], foot: [0.56, 0.02], leg: [0.3, 0.24, 0.2], color: '#5b3444', step: 0.7, lift: 0.2, bend: [0.1, 0, 0.16], bob: 0.07, roll: 0.13, rear: 0.16, push: 0.3, sink: 0.25, fall: 'none', shoe: () => [part(hull([[-0.26, 0.13, 0.2, 0.13], [0.06, 0.15, 0.27, 0.15], [0.42, 0.1, 0.2, 0.1]], 7), '#7a4436'), part(hull([[0.24, 0.12, 0.26, 0.13], [0.46, 0.1, 0.2, 0.11]], 7), BRASS)] }),
    // The breath goes in slowly and comes out all at once.
    stretch(lungs, { rise: [0.06, 0.22], draw: [0.16, 0.3], wind: [0.04, 0.14], slam: [0.04, -0.32], loose: [-0.08, -0.36], strike: [0, -0.2], guard: [0.05, -0.2], death: [0.22, -0.86] }),
    pose(chest, { rise: [-0.24, 0, 0, 0, 0.28], draw: [-0.16, 0, 0, 0, 0.38], wind: [-0.2, 0, 0, 0, 0.18], slam: [0.4, 0, 0, 0, -0.42, 0.1], loose: [0.3, 0, 0, 0, -0.46, 0.1], strike: [0.35, 0, 0, 0, -0.26], guard: [0.1, 0, 0, 0, -0.26], death: [0.25, 0.3, 0.1, 0, -1.66, 0.1] }),
    pose(body, { death: [0, 0, 0, 0, -0.5] }),
    (a) => { const k = Math.sin(a.time * 1.7) * a.calm; lungs.scale.y *= 1 + k * 0.05; chest.position.y += k * 0.065; },
    pose(sky, { rest: [-0.12, 0, 0.16], tense: [-0.14, 0, 0.1], burst: [-0.3], hit: [-0.2, 0, -0.12], death: [-1.35, 0, -0.1, 0, -0.1, -0.3] }), swing(sky, [0.02, 0, 0.03], 1.7), inStep(sky, [0, 0, 0.06], { lag: 0.7 }),
    pose(head, { rise: [-0.35], slam: [0.35], draw: [-0.2], loose: [0.25], wind: [-0.3], strike: [0.35], hit: [-0.3], guard: [0.3], death: [0.3, 0.5, 0.3] }), glance(head, { wide: 0.16, speed: 0.5 }), inStep(head, [0, 0, 0.06]),
    cheeks,
    pose(pipe, { rest: [-0.06], rise: [-0.95], slam: [0.62], draw: [-0.35], loose: [0.1], wind: [-0.8], strike: [0.5], guard: [-0.9], hit: [-0.4], death: [0.12, -0.4, 0] }), swing(pipe, [0.05, 0.06], 1.3), above(pipe, [0, 0, 1.9], 0.86),
    pose(bubble, { draw: [0, 0, 0, 0, 0, 0.05, 0.42], rise: [0, 0, 0, 0, 0, 0, 0.22], loose: [0, 0, 0, 0, 0, 0, -0.72] }), stretch(bubble, { slam: [0.22, -0.2] }), (a) => { bubble.scale.multiplyScalar((1 + Math.sin(a.time * 1.7) * 0.05 * a.calm) * Math.max(0.001, 1 - Math.max(0, a.death - 0.12) * 5)); },
    holds(left, [head, pipe], [0, -0.05, 0.22]), holds(right, [head, pipe], [0, -0.05, 0.88]),
    eyes(rig, head, [0.2, 0.26, 0.36], { look: 'round', r: 0.12, color: '#ffc45a', socket: '#2a1626', turn: 0.3, tilt: -0.62 }),
    spray(rig, shards, { at: [0, 0.3, 2.2], to: [0, 0.3, 0.2], heavy: true }),
    remains(rig, shards.map((g) => g.clone()), { at: [0.1, 1.7], from: 0.1, till: 0.35 }),
  ];
}, { size: 1.05, light: 1.5, rough: 0.5, height: 3.1, throws: { tint: '#8ad4ff', spark: '#ffffff', size: 1.2, trail: 1, mouth: [2.1, 2.2] } });

/** A flat bar along a line of points [x, y], as wide as `w` of 0..1. */
const bar = (line, w, depth) => {
  const side = (f) => line.map(([x, y], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = (f * w(i / (line.length - 1))) / 2 / l;
    return [x + (b[1] - a[1]) * k, y - (b[0] - a[0]) * k];
  });
  return slab([...side(1), ...side(-1).reverse()], depth, 0.03);
};

/** The last piece they pulled from the fire was eaten. It has been hungry for the next one since. */
export const hungryTongs = creature((rig) => {
  const body = rig.joint(null, 0, 1.02, 0);
  const iron = grade('#5c6078', '#aab0c8', -0.3, 1.2);
  const gob = rig.joint(body, 0, 1.36, 0);
  // The bolt they turn on is what they see with.
  rig.put(body, [
    part(cyl(0.26, 0.26, 0.4, 9), BRASS, { r: [Math.PI / 2, 0, 0] }),
    part(torus(0.25, 0.055, 9), shade(BRASS, 1.2), { p: [0, 0, 0.2] }),
  ]);
  rig.shine(gob, [lit(ico(0.27, 1), (x, y) => HEAT(x, y))]);
  const jaws = SIDES.map((s) => {
    const j = rig.joint(body, 0, 0, s * 0.07);
    rig.put(j, [
      part(bar([[-s * 0.1, -0.14], [s * 0.2, 0.18], [s * 0.42, 0.5], [s * 0.5, 0.84], [s * 0.46, 1.12], [s * 0.36, 1.36]], (t) => 0.24 - t * 0.06, 0.15), iron),
      // Two halves of a mould, shut round what they caught.
      part(turned([[-0.09, 0.36], [0, 0.41], [0.08, 0.37], [0.2, 0.26], [0.26, 0]], 10), grade('#8f95ae', '#d5d9e6', -0.3, 0.35), { p: [s * 0.13, 1.36, -s * 0.07], r: [0, 0, -s * Math.PI / 2], ao: 0.1 }),
    ]);
    return j;
  });
  return [
    twoLegs(rig, {
      body, hip: [-0.12, 0.02, 0], foot: [0.5, 0], leg: [0.11, 0.105, 0.11], color: '#6b7088', shin: '#f4d6a4', step: 0.8, lift: 0.28, bend: [0.02, 0, 0.02], bob: 0.1, roll: 0.16, rear: 0.3, push: 0.3, sink: 0.24, fall: 'back',
      shoe: () => [part(torus(0.25, 0.085, 9), '#f4d6a4', { p: [0, 0.085, 0.2], r: FLAT, s: [0.95, 1.2, 1] })],
    }),
    pose(body, { wind: [-0.08, 0, 0, 0, 0.1], strike: [0.8, 0, 0, 0, -0.3, 0.12], draw: [-0.25, 0, 0, 0, -0.1], loose: [0.55], hit: [-0.15] }), inStep(body, [0, 0.3, 0]),
    jaws.map((j, i) => {
      const s = SIDES[i];
      return [pose(j, { rest: [0, 0, -s * 0.17], wind: [0, 0, -s * 0.5], strike: [0, 0, s * 0.2], draw: [0, 0, -s * 0.32], loose: [0, 0, -s * 0.36], hit: [0, 0, -s * 0.3], death: [0, 0, -s * 0.95] }),
        // It chews, so as not to forget how.
        (a) => { j.rotation.z -= s * (Math.max(0, Math.sin(a.time * 5)) * 0.13 * a.calm + Math.abs(a.sway) * 0.2); }];
    }),
    pose(gob, { draw: [0, 0, 0, 0, 0.12, 0, 0.6], loose: [0, 0, 0, 0, 0.1, 0.3, -0.9], strike: [0, 0, 0, 0, 0, 0, 0.15], death: [0, 0, 0, 0, 0, 0, -0.9] }), (a) => { gob.rotation.y += a.time * 1.5; gob.scale.multiplyScalar(1 + Math.sin(a.time * 7) * 0.05 * a.live); }, above(gob, [0, 0, 0], 0.42),
    eyes(rig, body, [0, 0, 0.22], { look: 'round', r: 0.16, color: '#fff0b0', socket: '#241a2c', tilt: 0, one: true }),
  ];
}, { size: 0.98, light: 1.35, rough: 0.5, metal: 0.25, throws: { tint: '#ff9a3c', spark: '#ffe0a0', size: 1, trail: 2, mouth: [1.9, 0.5] } });

const HEAT = grade('#d8380c', '#ffa83c', -0.25, 0.3);

const GLASS = '#a8f0ea';

/** Somebody's first try, thrown back into the heap for the knot in its neck. It has not forgotten the heap. */
export const misblownSwan = creature((rig) => {
  const body = rig.joint(null, 0, 0.6, 0);
  const shell = rig.joint(body);
  // The colour that was meant for the inside went in first: the glass is drawn over it.
  const swirl = (k) => Array.from({ length: 15 }, (_, i) => [Math.sin(i * 0.9 + k) * 0.27 * Math.sin(((i + 1) / 16) * Math.PI), 0.04 + Math.cos(i * 0.9 + k) * 0.23 * Math.sin(((i + 1) / 16) * Math.PI) + (i < 4 ? (4 - i) * 0.05 : 0), -0.62 + i * 0.075]);
  rig.put(shell, [part(tube(swirl(0), 0.075, { sides: 4, steps: 26 }), '#ff5a3c', { ao: 0 }), part(tube(swirl(Math.PI), 0.06, { sides: 4, steps: 26 }), '#ffffff', { ao: 0 })]);
  rig.put(shell, [
    part(hull([[-0.8, 0.34, 0.03, 0.03], [-0.6, 0.18, 0.2, 0.15], [-0.36, 0.05, 0.38, 0.3], [0, -0.02, 0.46, 0.38], [0.32, 0.02, 0.36, 0.33], [0.5, 0.1, 0.18, 0.2]], 9), grade('#1f93ac', '#b4f6ee', -0.36, 0.36), { ao: 0 }),
  ]);
  // From the breast up: out, through its own loop, and a long way up again.
  const path = [[0, 0, 0.34], [0, 0.24, 0.68], [0.36, 0.5, 0.74], [0.4, 0.9, 0.36], [-0.08, 1.06, 0.12], [-0.46, 0.78, 0.36], [-0.26, 0.48, 0.9], [0.18, 0.56, 1.0], [0.26, 0.96, 0.7], [0.02, 1.34, 0.3], [0, 1.72, 0.2], [0, 2.12, 0.16], [0, 2.36, 0.28], [0, 2.38, 0.5]];
  const neck = rig.joint(body, 0, 0.12, 0.4);
  const upper = rig.joint(neck, 0, 0.86, -0.04);
  const head = rig.joint(upper, 0, 1.4, 0.12);
  rig.soft(neck, [part(tube(path.map(([x, y, z]) => [x, y - 0.12, z - 0.4]), (t) => 0.14 - t * 0.045 + 0.09 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.06) / 0.6))), { sides: 6, steps: 48 }), coat('#35b0c0', '#1c56b4', '#dcfffa', -0.3, 1.5), { ao: 0 })], along(1, [neck, upper], [0.62, 1.0]));
  rig.put(head, [
    part(hull([[-0.18, 0, 0.1, 0.1], [0, 0.03, 0.18, 0.17], [0.2, -0.01, 0.11, 0.1]], 8), '#dcfffa', { p: [0, 0.02, 0.06] }),
    part(hull([[0, 0, 0.1, 0.08], [0.22, -0.03, 0.105, 0.05], [0.4, -0.05, 0.035, 0.02]], 6), '#ff7a3c', { p: [0, 0, 0.22] }),
    part(ico(0.07, 0), '#3a2030', { p: [0, 0.1, 0.25] }),
  ]);
  const wings = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.3, 0.14, 0.12);
    rig.put(j, [[0.92, 0.3, 0], [0.8, 0.62, 1], [0.6, 0.95, 2]].map(([l, a, i]) => part(slab([[0, 0], [0.18, l * 0.35], [0.14, l * 0.8], [0, l], [-0.14, l * 0.75], [-0.14, l * 0.3]], 0.08, 0.025), grade('#35b0c0', '#f2fffd', 0, 0.8), { p: [s * i * 0.05, -i * 0.04, 0], r: [-1.0 + i * 0.1, 0, -s * a], ao: 0 })));

    return j;
  });
  const bits = Array.from({ length: 16 }, (_, i) => {
    const a = i * 2.4;
    const r = 0.2 + (i / 16) * 0.75;
    return part(slab([[-0.13, -0.1], [0.15, -0.12], [0.02, 0.2]], 0.05, 0.01), i % 5 === 1 ? '#ff5a3c' : i % 2 ? GLASS : '#eafffb', { p: [Math.sin(a) * r, 0.05 + (i % 3) * 0.05, Math.cos(a) * r - 0.1], r: [Math.PI / 2 + Math.sin(i * 3) * 0.6, 0, a], s: 1.1 - i * 0.025, ao: 0 });
  });
  return [
    twoLegs(rig, { body, hip: [0.18, -0.26, -0.04], foot: [0.24, 0], leg: [0.075, 0.065, 0.055], color: '#ff9a5a', step: 0.42, lift: 0.14, bend: [0.03, 0, 0.05], bob: 0.05, roll: 0.22, rear: 0.24, push: 0.26, sink: 0.14, fall: 'none', shoe: () => [part(plate([[-0.07, -0.08], [0.07, -0.08], [0.19, 0.24], [0, 0.3], [-0.19, 0.24]], 0.05), '#ff7a3c', { p: [0, 0.03, 0], r: FLAT })] }),
    pose(neck, { rest: [-0.2], wind: [-0.55, 0, 0, 0, 0, -0.06], strike: [1.25, 0, 0, 0, 0.05, 0.12], draw: [-0.4], loose: [0.55], hit: [-0.35], guard: [-0.5], death: [1.45, 0.5, 0.35, 0.1, -0.35, 0.1] }), swing(neck, [0.04, 0, 0.05], 1.6), inStep(neck, [0.1, 0, 0], { twice: true }),
    pose(upper, { wind: [0.35], strike: [-0.15], draw: [-0.2], loose: [0.5], guard: [0.9] }), swing(upper, [0.04, 0.08, 0], 1.6, 1), glance(upper, { wide: 0.35, jerky: true }),
    pose(head, { rest: [0.12], wind: [0.4], strike: [-0.85], guard: [0.4], draw: [-0.4] }),
    above(head, [0, -0.05, 0.5], 0.1),
    wings.map((j, i) => {
      const s = SIDES[i];
      return [pose(j, { rest: [-0.32, 0, s * 0.3], wind: [0.8, 0, -s * 0.8, 0, 0.1], strike: [0, 0, -s * 0.3], draw: [1.0, 0, -s * 1.0, 0, 0.12], loose: [-0.2, 0, -s * 0.5], guard: [0.6, 0, s * 0.3], hit: [0.3, 0, -s * 0.5], death: [-0.3, s, -s * 0.9, s * 0.35, -0.6, -0.1, -0.35] }), swing(j, [0.05, 0, -s * 0.05], 2.2), inStep(j, [0, 0, 0.08])];
    }),
    // One knock, and only the knot is still in one piece.
    (a) => { shell.scale.setScalar(Math.max(0.001, 1 - Math.max(0, a.death - 0.3) * 3.4)); },
    eyes(rig, head, [0.13, 0.09, 0.17], { look: 'angry', r: 0.065, color: '#ff8a3c', socket: '#17384a', turn: 0.9, tilt: -0.3 }),
    spray(rig, bits.map((g) => g.clone()), { at: [0, 0.6, 0.3], to: [0, 0.2, 0.7] }),
    remains(rig, bits, { from: 0.3, till: 0.55 }),
  ];
}, { size: 0.92, light: 1.3, rough: 0.3, metal: 0.05, clear: 0.68, tint: ['#3fb0b8', 0.1], throws: { tint: '#b8fff6', spark: '#ffffff', size: 0.9, trail: 1, mouth: [1.4, 0.6] } });
