import { ease } from '../kit.js';
import {
  SIDES, TAU, above, along, arm, box, coat, cone, creature, cyl, eyes, float, folds, glance, grade, hull, ico, inStep, lerp, lit, part, plate, pose, rough, shade, slab, spray, swing, taper, torus, trail, tube, turned,
} from './kit.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const flat = [-Math.PI / 2, 0, 0];

/** Lifts a body until these points of something it carries are off the ground. */
const clear = (body, j, points, r = 0.04) => (a) => {
  j.updateWorldMatrix(true, false);
  const low = r - Math.min(...points.map((p) => j.localToWorld(j.position.clone().set(...p)).y));
  if (low > 0 && !a.death) body.position.y += low;
};

const IVORY = '#fff2d8';
const TEAL = '#12827c';
const SEA = '#0a4f58';
const GOLD = '#ffc247';

/**
 * She does not believe in the ground. She has preached against it for so long that she stands on the ceiling's side of
 * things now: what you see is an old lady the right way up, and yourself hanging from her floor.
 */
export const abbessNil = creature((rig) => {
  // Built the right way up, as she sees it, and turned over for good at the waist.
  const body = rig.joint(null, 0, 2.5, 0);
  const cloth = rig.joint(body);
  const stops = [0.1, -0.55, -1.05, -1.5];
  const tail = [[0, 0.1, 0], [0, -0.55, 0], [0, -1.05, 0], [0, -1.5, 0]].reduce((all, p, i, list) => [...all, rig.joint(all[i - 1] ?? cloth, ...p.map((n, k) => n - (list[i - 1]?.[k] ?? 0)))], []);
  const weigh = along(1, tail, stops);
  rig.soft(cloth, [
    part(folds(9, [[1.06, 0.2], [0.94, 0.4], [0.5, 0.46], [0.16, 0.42], [-0.35, 0.56], [-0.85, 0.74], [-1.3, 0.92]], 0.14), grade('#25bcab', TEAL, -1.4, -0.1), { ao: 0 }),
    part(folds(9, [[-1.26, 0.9], [-1.42, 0.98]], 0.14), GOLD, { ao: 0 }), part(folds(9, [[-1.38, 0.95], [-1.56, 0.93]], 0.2), IVORY, { ao: 0 }), part(cyl(0.86, 0.86, 0.03, 12), SEA, { p: [0, -1.44, 0], ao: 0 }),
    part(folds(9, [[0.24, 0.49], [0.08, 0.49]], 0.1), GOLD, { ao: 0 }),
  ], weigh);
  // Sensible shoes, as worn on a ceiling.
  const legs = SIDES.map((s) => {
    const j = rig.joint(tail[3], s * 0.32, 0.12, 0);
    rig.put(j, [
      ...[0, 1, 2, 3].map((i) => part(cyl(0.125, 0.12, 0.13, 7), i % 2 ? IVORY : '#ff8a5c', { p: [0, -0.1 - i * 0.12, 0], ao: 0 })), part(cyl(0.13, 0.17, 0.16, 7), '#5a2f58', { p: [0, -0.6, 0], ao: 0 }),
      part(hull([[-0.2, -0.68, 0.14, 0.1], [0.02, -0.68, 0.18, 0.12], [0.24, -0.71, 0.15, 0.09], [0.46, -0.7, 0.05, 0.05]], 7), '#5a2f58', { ao: 0 }), part(box(0.2, 0.12, 0.14), '#3c1f40', { p: [0, -0.8, -0.12], ao: 0 }), part(box(0.2, 0.05, 0.16), GOLD, { p: [0, -0.58, 0.18], r: [0.35, 0, 0], ao: 0 }),
    ]);
    return { s, j };
  });
  rig.put(cloth, [
    // A cape over the shoulders.
    part(folds(8, [[1.14, 0.2], [0.98, 0.52], [0.62, 0.78]], 0.09), IVORY, { ao: 0 }), part(folds(8, [[0.68, 0.76], [0.58, 0.83]], 0.09), GOLD, { ao: 0 }),
  ]);
  const head = rig.joint(body, 0, 1.42, 0.12);
  rig.put(head, [
    part(ico(0.36, 1), '#f3dcc4', { s: [0.92, 1.05, 0.92], ao: 0.05 }), part(cone(0.075, 0.2, 4), '#e5bd9c', { p: [0, -0.02, 0.36], r: [0.35, 0, 0], ao: 0 }),
    // She has a good deal to say.
    ...SIDES.map((s) => part(box(0.17, 0.045, 0.05), '#6a5560', { p: [s * 0.14, 0.2, 0.31], r: [-0.2, s * 0.3, s * 0.35], ao: 0 })),
    part(cyl(0.36, 0.3, 0.2, 10), IVORY, { p: [0, -0.34, 0], ao: 0 }), part(ico(0.4, 1), TEAL, { p: [0, 0.08, -0.14], s: [1, 1.05, 0.8], ao: 0 }),
  ]);
  const mouth = rig.joint(head, 0, -0.18, 0.31);
  rig.put(mouth, [part(ico(1, 0), '#4a2032', { s: [0.11, 0.07, 0.05], ao: 0 })]);
  // Her hood is a nought, and there is nothing in it but her.
  const nought = rig.joint(head, 0, 0.06, -0.12);
  const oval = (rx, ry, r, seg = 20) => tube(Array.from({ length: seg }, (_, i) => [Math.sin((i / seg) * TAU) * rx, Math.cos((i / seg) * TAU) * ry, 0]), r, { sides: 6, steps: seg, closed: true });
  rig.put(nought, [part(oval(0.72, 0.9, 0.17), IVORY, { ao: 0 }), part(oval(0.93, 1.11, 0.055), GOLD, { ao: 0 })]);
  rig.shine(nought, [lit(oval(0.545, 0.72, 0.04), '#b8fff0', {})]);
  const veil = [0, 1, 2].reduce((all, i) => [...all, i ? rig.joint(all[i - 1], 0, -0.5, -0.06) : rig.joint(head, 0, 0.3, -0.36)], []);
  rig.soft(veil[0], [part(tube([[0, 0.4, 0.06], [0, 0, -0.1], [0, -0.5, -0.22], [0, -1.1, -0.3], [0, -1.62, -0.36]], (t) => 0.32 + 0.16 * Math.sin(t * Math.PI) - t * 0.14, { sides: 8, steps: 8, squash: 0.35 }), grade(SEA, TEAL, -1.5, 0), { ao: 0 })], along(1, veil, [0, -0.5, -1.0]));

  // After the poses and before the arms are drawn out to the hands.
  rig.late.push((a) => {
    // In the end the ground is there after all, and she lies on it like anybody else.
    const fall = ease(clamp(a.death * 2.3 - 0.35));
    const flop = ease(clamp(a.death * 2.4 - 0.45));
    body.position.y -= fall * 1.96;
    body.position.z += fall * 0.25;
    body.rotation.x += (-Math.PI / 2 - body.rotation.x) * fall;
    cloth.scale.set(1 + flop * 0.12, 1, 1 - flop * 0.5);
    veil[0].scale.set(1, 1, 1 - fall * 0.75);
    veil[0].position.z += fall * 0.16;
    for (const { s, j } of legs) j.rotation.z += s * flop * 0.45;
    for (const { hand: j, s } of arms) {
      j.position.x += (s * 1.3 - j.position.x) * fall;
      j.position.y += (1.35 - j.position.y) * fall;
      j.position.z += (-0.24 - j.position.z) * flop;
      j.rotation.z -= s * fall * 0.7;
    }
  });

  // She goes on the tips of her fingers, because one has to go on something.
  const arms = SIDES.map((s) => {
    const a = arm(rig, { s, from: body, shoulder: [0.46, 0.86, 0.04], hand: [0.86, 2.12, 0.42], r: [0.19, 0.2, 0.1], color: TEAL, sleeve: '#17988e', bend: [0.34, -0.1, 0.02] });
    rig.put(a.elbow, [part(folds(6, [[0.12, 0.16], [-0.2, 0.3], [-0.52, 0.42]], 0.16), TEAL, { r: [0, 0, 0], ao: 0 }), part(folds(6, [[-0.47, 0.41], [-0.56, 0.45]], 0.16), GOLD, { ao: 0 })]);
    rig.put(a.hand, [
      part(rough(ico(0.17, 1), 0.01, 3), '#f3dcc4', { s: [1, 1.1, 0.7], ao: 0 }), part(cyl(0.13, 0.12, 0.14, 7), GOLD, { p: [0, -0.18, 0], ao: 0 }),
      ...[-0.12, -0.04, 0.04, 0.12].map((x, i) => part(tube([[x, 0.08, 0], [x * 1.5, 0.27, 0.05], [x * 1.65, 0.46 - Math.abs(i - 1.5) * 0.03, 0]], (t) => 0.05 - t * 0.018, { sides: 5, steps: 3 }), '#f3dcc4', { ao: 0 })), part(tube([[-s * 0.13, -0.02, 0.02], [-s * 0.27, 0.1, 0.06], [-s * 0.29, 0.26, 0.04]], (t) => 0.05 - t * 0.016, { sides: 5, steps: 3 }), '#f3dcc4', { ao: 0 }),
    ]);
    return a;
  });

  // Pieces of the floor that have been convinced.
  const tiles = [[1.05, 0.55, -0.55, 0.34], [-1.2, 0.95, -0.3, 0.27], [-0.5, 0.4, -1.1, 0.3], [0.45, 1.5, -1.2, 0.2]].map(([x, y, z, r], i) => {
    const j = rig.joint(null, x, y, z);
    const shape = Array.from({ length: 5 + (i % 2) }, (_, k) => { const n = 5 + (i % 2); const w = r * (0.85 + ((k * 7 + i * 3) % 5) * 0.07); return [Math.sin((k / n) * TAU) * w, Math.cos((k / n) * TAU) * w]; });
    rig.put(j, [part(slab(shape, 0.13, 0.03), '#a9a4dc', { r: flat, ao: 0.4 }), part(plate(shape.map(([a, b]) => [a * 0.8, b * 0.8]), 0.03), '#cfcaf4', { p: [0, 0.07, 0], r: flat, ao: 0 })]);
    return { j, i, x, y, z };
  });

  return [
    float(rig, { body, bob: 0.09, lean: -0.1, speed: 1.3, rear: 0, push: 0.1, sink: 0.35, fall: 'none' }),
    (a) => {
      a.turns = a.stride / 1.1;
      const step = Math.sin(a.turns * TAU);
      body.rotation.z += step * 0.07 * a.go;
      body.rotation.y += step * 0.1 * a.go;
      body.position.y += Math.abs(step) * 0.05 * a.go + a.breath * 0.02;
      // Spells turn her once about herself.
      if (!a.past) body.rotation.y += a.loose * TAU;
      mouth.scale.set(1, 1 + Math.max(a.tense, a.burst) * 2.2 + (Math.sin(a.time * 7) + Math.sin(a.time * 4.3)) * 0.35 * a.calm, 1);

      for (const { s, j } of legs) {
        j.rotation.x += Math.cos(a.turns * TAU) * s * 0.6 * a.go + Math.sin(a.time * 1.6 + s) * 0.12 * a.calm - a.wind * 0.35 + a.strike * 0.25;
        j.position.y += Math.max(0, Math.sin(a.turns * TAU) * s) * 0.16 * a.go;
      }

      for (const { j, i, x, y } of tiles) {
        const lift = a.draw * 0.9 + a.rise * 0.7 - a.loose * 0.1;
        j.position.x += x * (a.draw * 0.25 + a.loose * 0.6);
        j.position.y = lerp(y + Math.sin(a.time * 0.8 + i * 2) * 0.12 + lift, 0.07, ease(clamp(a.death * 2.6 - 0.3)));
        j.rotation.x += (Math.sin(a.time * 0.5 + i) * 0.35 + lift * 0.5) * a.live;
        j.rotation.y += a.time * 0.25 * (i % 2 ? 1 : -1);
        j.rotation.z += Math.cos(a.time * 0.6 + i * 1.3) * 0.3 * a.live;
      }
    },
    // The blow comes from above, with both heels.
    pose(body, { rest: [-0.72, 0, Math.PI, 0, -0.12, -0.3], wind: [-0.3, 0, 0, 0, 0.35, -0.2], strike: [2.2, 0, 0, 0, -1.35, -0.25], rise: [0.1, 0, 0, 0, 0.75, -0.1], slam: [0.3, 0, 0, 0, -0.4, 0.1], draw: [0.1, 0, 0, 0, 0.5, 0], loose: [0.1, 0, 0, 0, -0.1, 0], guard: [0.3], hit: [-0.4, 0, 0.35] }), above(body, [0, 2.6, 0.1], 0.08),
    trail(tail.slice(1), { sway: [0.06, 0, 0.14], speed: 1.5, lag: 0.8, drag: 0.16, whip: [-0.22, 0, 0] }), trail(veil, { sway: [0.04, 0, 0.05], speed: 1.5, lag: 0.8 }),
    pose(head, { rest: [-0.05], wind: [-0.4], strike: [0.9], rise: [-0.2], slam: [-0.3], draw: [-0.3], loose: [-0.1], hit: [0.2, 0, 0.35], guard: [0.3] }), glance(head, { wide: 0.35, speed: 0.6 }), inStep(head, [0, 0, 0.06]),
    pose(nought, { draw: [0, 0, 0, 0, 0, 0, 0.12], loose: [0, 0, 0, 0, 0, 0, 0.3], strike: [0, 0, 0, 0, 0, 0, 0.1] }),
    clear(body, nought, [[0, 1.2, 0], [0, 1.1, 0.2], [0, 1.1, -0.2], [0.75, 0.75, 0], [-0.75, 0.75, 0]]), clear(body, veil[2], [[0, -0.7, -0.12]]),
    arms.map(({ s, hand: j }) => pose(j, { wind: [0, 0, -s * 0.5, s * 0.1, -0.75, 0.25], strike: [0, 0, 0, s * 0.15, 0.1, -0.7], rise: [0, 0, -s * 0.6, s * 0.35, -0.5, 0], slam: [0, 0, -s * 0.5, s * 0.5, -0.12, 0.1], draw: [0, 0, -s * 1.15, s * 0.95, -0.95, 0], loose: [0, 0, -s * 0.7, s * 0.7, -0.25, 0.1], guard: [0.3, 0, s * 0.4, -s * 0.55, -0.5, 0.3], hit: [0, 0, -s * 0.5, s * 0.2, -0.4] })),
    arms.map(({ s, hand: j }) => inStep(j, [0, 0, 0, 0, 0, s * 0.3])), arms.map(({ s, hand: j }) => (a) => { j.position.y -= Math.max(0, Math.cos((a.turns ?? 0) * TAU) * s) * 0.26 * a.go; }), arms.map(({ s, hand: j }) => swing(j, [0, 0, 0.05, 0, 0.03, 0.03], 1.3, s)),
    arms.map(({ hand: j }) => [-0.22, 0, 0.22].map((x) => above(j, [x, 0.44, 0], 0.03))),
    eyes(rig, head, [0.135, 0.07, 0.31], { look: 'slit', r: 0.105, color: '#eafff8', socket: '#3a2c48', turn: 0.3, tilt: -0.05 }),
    spray(rig, Array.from({ length: 10 }, (_, i) => part(slab([[-0.12, -0.1], [0.14, -0.08], [0.1, 0.12], [-0.1, 0.1]], 0.09, 0.02), i % 2 ? '#cfcaf4' : '#a9a4dc', { p: [Math.sin(i * 0.63) * (1.5 + (i % 3) * 0.3), (i % 4) * 0.2, Math.cos(i * 0.63) * (1.5 + (i % 2) * 0.3)], r: [i, i * 2, 0], ao: 0 })), { at: [0, 0.35, 0], to: [0, 0.8, 0], heavy: true }),
  ];
}, { size: 0.98, light: 1.35, rough: 0.8, height: 4.4, throws: { tint: '#c8fff2', spark: '#ffffff', size: 1.1, trail: 2, mouth: [1.2, 0.9] } });

/** Nobody has sat still on it since the chapel lost its weight. It says its own name when it fires. */
export const pew = creature((rig) => {
  const [OAK, DARK, GREEN] = ['#dc9450', '#9a552e', '#1f9a62'];
  const body = rig.joint(null, 0, 0.62, 0);
  const W = 0.98;
  rig.put(body, [
    part(box(W * 2, 0.13, 0.66), grade(DARK, OAK, -0.06, 0.06), { p: [0, 0, 0.12], ao: 0 }), part(taper(W * 1.9, W * 1.8, 0.34, 0.08, 0.08), DARK, { p: [0, -0.22, 0.3], ao: 0.2 }), part(taper(W * 1.9, W * 1.8, 0.34, 0.08, 0.08), DARK, { p: [0, -0.22, -0.18], ao: 0.2 }),
  ]);
  // The cushion hangs over the edge, like a tongue.
  const cushion = rig.joint(body, 0, 0.1, 0.14);
  rig.put(cushion, [
    part(rough(hull([[-0.3, 0, 0.78, 0.05], [-0.26, 0.02, 0.86, 0.1], [0.2, 0.03, 0.86, 0.11], [0.34, 0, 0.84, 0.1]], 10), 0.012, 3), GREEN, { ao: 0 }), ...[-0.5, 0, 0.5].map((x) => part(ico(0.055, 0), GOLD, { p: [x, 0.12, -0.02], s: [1, 0.6, 1], ao: 0 })),
  ]);
  const flap = rig.joint(cushion, 0, 0.0, 0.32);
  rig.put(flap, [part(slab([[-0.8, 0.07], [0.8, 0.07], [0.72, -0.24], [0, -0.3], [-0.72, -0.24]], 0.12, 0.03), shade(GREEN, 0.85), { p: [0, 0, 0.0], ao: 0 }), ...[-0.62, 0.62].map((x) => part(cone(0.06, 0.2, 5), GOLD, { p: [x, -0.3, 0], r: [Math.PI, 0, 0], ao: 0 }))]);
  // Ends with a scroll on top, one wants something to hold on to.
  const ends = SIDES.map((s) => {
    const j = rig.joint(body, s * (W + 0.08), -0.1, 0.05);
    const side = [[-0.42, -0.36], [0.5, -0.36], [0.44, -0.12], [0.5, 0.18], [0.34, 0.42], [0.06, 0.52], [-0.08, 0.92], [-0.42, 1.12], [-0.6, 0.7], [-0.44, 0.2]];
    rig.put(j, [
      part(slab(side, 0.17, 0.035), OAK, { r: [0, -Math.PI / 2, 0], ao: 0.2 }), part(cyl(0.19, 0.19, 0.24, 9), OAK, { p: [0, 0.36, 0.4], r: [0, 0, Math.PI / 2], ao: 0 }), part(cyl(0.09, 0.09, 0.28, 7), GOLD, { p: [0, 0.36, 0.4], r: [0, 0, Math.PI / 2], ao: 0 }),
      part(cyl(0.26, 0.26, 0.26, 10), OAK, { p: [0, 1.06, -0.3], r: [0, 0, Math.PI / 2], ao: 0 }), part(cyl(0.13, 0.13, 0.3, 8), GOLD, { p: [0, 1.06, -0.3], r: [0, 0, Math.PI / 2], ao: 0 }),
    ]);
    return { s, j };
  });
  // The back is the upper jaw; the hymn books in its rack are the teeth.
  const back = rig.joint(body, 0, 0.12, -0.22);
  rig.put(back, [
    part(slab([[-W, 0.0], [W, 0.0], [W, 0.78], [0.62, 0.86], [0.34, 1.02], [0, 1.08], [-0.34, 1.02], [-0.62, 0.86], [-W, 0.78]], 0.12, 0.03), OAK, { ao: 0.12 }), part(tube([[-W, 0.8, 0], [-0.62, 0.89, 0], [-0.34, 1.05, 0], [0, 1.12, 0], [0.34, 1.05, 0], [0.62, 0.89, 0], [W, 0.8, 0]], 0.08, { sides: 6, steps: 10 }), DARK, { ao: 0 }),
    part(box(W * 1.86, 0.06, 0.18), DARK, { p: [0, 0.28, 0.12], ao: 0 }),
    ...[-0.78, -0.47, -0.16, 0.16, 0.47, 0.78].flatMap((x, i) => { const c = ['#e2453c', '#3a78d8', '#f2b63c', '#7a4ac0', '#e2453c', '#3a78d8'][i]; const h = 0.27 + (i % 3) * 0.05; return [part(box(0.24, h, 0.12), c, { p: [x, 0.25 - h / 2, 0.14], r: [0, 0, ((i % 3) - 1) * 0.08], ao: 0 }), part(box(0.19, h * 0.5, 0.13), IVORY, { p: [x, 0.17 - h / 2, 0.14], r: [0, 0, ((i % 3) - 1) * 0.08], ao: 0 })]; }),
    ...SIDES.map((s) => part(slab([[-0.3, 0], [0.3, 0.0], [0.26, 0.09], [-0.2, 0.12]].map(([x, y]) => [x * s, y]), 0.08, 0.02), DARK, { p: [s * 0.36, 0.78, 0.09], r: [0, 0, s * 0.22], ao: 0 })),
  ]);
  const throat = rig.joint(body, 0, 0.12, -0.1);
  rig.shine(throat, [lit(box(W * 1.7, 0.05, 0.16), '#ffbf5a', {})]);
  return [
    float(rig, { body, bob: 0.09, lean: 0.16, rear: 0.42, push: 0.3, sink: 0.24, fall: 'none' }),
    (a) => {
      a.turns = a.stride / 1.3;
      const tip = Math.sin(a.turns * TAU) * a.go;
      body.rotation.z += tip * 0.13 + Math.sin(a.time * 0.7) * 0.06 * a.calm;
      body.rotation.y += tip * 0.08 + Math.sin(a.time * 0.5) * 0.12 * a.calm;
      body.position.y += Math.abs(tip) * 0.08;
      throat.scale.set(1, 1, Math.max(0.01, clamp((Math.max(a.draw, a.wind, a.rise) + a.burst * 0.5) * 1.4) * 1.5));
      // It weighs something again, and it was only ever pegged together.
      const drop = clamp(a.death * 2.6) ** 2;
      const apart = ease(clamp(a.death * 2.1 - 0.62));
      body.position.y -= drop * 0.24 + apart * 0.26;
      back.rotation.x -= apart * 1.5;
      back.position.y -= apart * 0.36;
      back.position.z -= apart * 0.24;
      cushion.position.z += apart * 0.62;
      cushion.position.y -= apart * 0.22;
      cushion.rotation.y += apart * 0.35;
      for (const { s, j } of ends) {
        j.rotation.z -= s * apart * 1.48;
        j.position.x += s * apart * 0.34;
        j.position.y -= apart * 0.1;
      }
    },
    pose(body, { rise: [-0.35, 0, 0, 0, 0.9, -0.1], slam: [0.62, 0, 0, 0, -0.18, 0.2], draw: [-0.15, 0, 0, 0, 0.22], loose: [0.1, 0, 0, 0, 0, -0.18] }), SIDES.map((s) => [0.5, -0.36].map((z) => above(body, [s * 1.1, -0.46, z], 0.03))), above(body, [0, 0.3, 0.55], 0.05),
    pose(back, { rest: [-0.12], rise: [-0.5], slam: [0.4], draw: [-0.72], loose: [0.42], strike: [0.4], wind: [-0.6], hit: [-0.35], guard: [0.5] }), swing(back, [0.03, 0, 0], 1.8), inStep(back, [0.06, 0, 0], { twice: true }),
    pose(cushion, { draw: [-0.06, 0, 0, 0, 0.05], loose: [0.1, 0, 0, 0, 0, 0.12] }), pose(flap, { rest: [-0.2], tense: [-0.9], burst: [0.3] }), swing(flap, [0.13, 0, 0.03], 2.4), inStep(flap, [0.3, 0, 0], { twice: true }),
    eyes(rig, back, [0.36, 0.6, 0.085], { look: 'angry', r: 0.17, color: '#fff0b0', socket: '#4a2230', turn: 0, tilt: 0 }),
  ];
}, { size: 0.86, light: 1.35, rough: 0.6, metal: 0.03, throws: { tint: '#fff0c0', spark: '#ffffff', size: 1, trail: 2, mouth: [0.95, 0.6] } });

/** Everybody in the chapel gave something to hold it down. The mouse had nothing, so it was lent a weight. */
export const churchMouse = creature((rig) => {
  const [FUR, DARK, PINK, IRON] = ['#d6d2dc', '#8f8796', '#ff9fae', '#4a5068'];
  const body = rig.joint(null, 0, 1.9, -0.5);
  rig.put(body, [part(hull([[-0.56, 0.02, 0.1, 0.1], [-0.44, 0, 0.36, 0.34], [-0.1, 0, 0.5, 0.48], [0.22, 0.02, 0.44, 0.42], [0.42, 0.04, 0.28, 0.28]], 10), coat('#ffffff', FUR, DARK, -0.36, 0.44), { ao: 0 }), part(slab([[-0.13, -0.12], [0.13, -0.12], [0.13, 0.12], [-0.13, 0.12]], 0.05, 0.01), '#e5704a', { p: [0.24, 0.4, -0.16], r: [-Math.PI / 2 + 0.06, 0.5, 0.2], ao: 0 })]);
  const head = rig.joint(body, 0, 0.12, 0.44);
  rig.put(head, [
    part(hull([[-0.14, 0.04, 0.26, 0.26], [0.04, 0.05, 0.33, 0.3], [0.28, 0, 0.22, 0.18], [0.46, -0.05, 0.1, 0.09], [0.52, -0.05, 0.05, 0.05]], 9), coat('#ffffff', FUR, DARK, -0.2, 0.32), { ao: 0 }), part(ico(0.08, 0), PINK, { p: [0, -0.04, 0.54], ao: 0 }), part(box(0.1, 0.13, 0.04), '#fffdf4', { p: [0, -0.18, 0.42], r: [-0.2, 0, 0], ao: 0 }),
    ...SIDES.flatMap((s) => [0.14, -0.1].map((t) => part(tube([[s * 0.08, -0.05, 0.42], [s * 0.3, -0.04 + t * 0.4, 0.46], [s * 0.5, -0.02 + t, 0.4]], 0.014, { sides: 3, steps: 3 }), '#ffffff', { ao: 0 }))),
  ]);
  // Ears for the smallest crumb falling in the last row.
  const ears = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.24, 0.26, -0.04);
    const round = (r) => Array.from({ length: 9 }, (_, i) => [Math.sin((i / 9) * TAU) * r, Math.cos((i / 9) * TAU) * r]);
    rig.put(j, [part(slab(round(0.34), 0.1, 0.03), FUR, { p: [s * 0.16, 0.24, 0], ao: 0 }), part(plate(round(0.23), 0.05), PINK, { p: [s * 0.16, 0.24, 0.05], ao: 0 })]);
    return { s, j };
  });
  const paws = [[0.28, -0.24, 0.3], [0.3, -0.26, -0.26]].flatMap(([x, y, z], i) => SIDES.map((s) => {
    const j = rig.joint(body, s * x, y, z);
    rig.put(j, [part(hull([[-0.03, 0, 0.09, 0.08], [0.13, -0.06, 0.08, 0.06], [0.27, -0.1, 0.09, 0.05], [0.34, -0.1, 0.04, 0.03]], 6), PINK, { ao: 0 })]);
    return { s, i, j };
  }));
  // The weight, and the knot in the tail.
  const weight = rig.joint(null, 0, 0, 0.2);
  rig.put(weight, [
    part(taper(0.5, 0.86, 0.56, 0.4, 0.66), grade(shade(IRON, 0.8), '#6b7392', 0, 0.56), { p: [0, 0.28, 0], ao: 0 }), part(cyl(0.14, 0.2, 0.12, 8), IRON, { p: [0, 0.61, 0], ao: 0 }), part(torus(0.17, 0.055, 9), '#8f98b8', { p: [0, 0.78, 0], ao: 0 }),
    // One ton, says the front, and the back as well.
    ...[1, -1].flatMap((f) => [part(box(0.07, 0.26, 0.04), GOLD, { p: [f * -0.13, 0.26, f * 0.285], r: [-f * 0.23, 0, 0], ao: 0 }), part(box(0.1, 0.05, 0.04), GOLD, { p: [f * -0.18, 0.34, f * 0.266], r: [-f * 0.23, 0, f * 0.7], ao: 0 }), part(box(0.2, 0.065, 0.04), GOLD, { p: [f * 0.1, 0.36, f * 0.262], r: [-f * 0.23, 0, 0], ao: 0 }), part(box(0.07, 0.24, 0.04), GOLD, { p: [f * 0.1, 0.26, f * 0.285], r: [-f * 0.23, 0, 0], ao: 0 })]),
  ]);
  const N = 5;
  const links = Array.from({ length: N }, (_, i) => rig.joint(null, 0, lerp(0.8, 1.5, (i + 1) / (N + 1)), lerp(-0.42, -0.4, (i + 1) / (N + 1))));
  const chainOf = [weight, ...links, body];
  const root = [0, 0.02, -0.54];
  chainOf.slice(1).forEach((j, i) => rig.span(chainOf[i], i ? [0, 0, 0] : [0, 0.9, 0], j, j === body ? root : [0, 0, 0], 0.055, 0.06, PINK, { seg: 5, ao: 0 }));
  rig.put(weight, [part(ico(0.1, 0), PINK, { p: [0, 0.95, 0], ao: 0 })]);
  rig.late.push((a) => {
    // The tail hangs between the two, wherever they are.
    const from = weight.position.clone().add({ x: 0, y: 0.95 * (1 - a.lying), z: 0 });
    const to = body.localToWorld(body.position.clone().set(...root)).applyMatrix4(body.parent.matrixWorld.clone().invert());
    links.forEach((j, i) => {
      const k = (i + 1) / (N + 1);
      const slack = Math.max(0, 1 - from.distanceTo(to) / 1.5);
      j.position.lerpVectors(from, to, k);
      j.position.x += Math.sin(k * TAU + a.time * 2) * 0.09 * (1 - a.swung) + Math.sin(k * Math.PI) * slack * 0.5;
      j.position.y = Math.max(0.06, j.position.y - Math.sin(k * Math.PI) * slack * 0.3);
      j.position.z -= Math.sin(k * Math.PI) * 0.12 * (1 - a.swung);
    });
  });
  return [
    float(rig, { body, bob: 0.1, lean: 0.2, speed: 1.6, rear: 0.5, push: 0.3, sink: 0.4, fall: 'none' }),
    (a) => {
      a.turns = a.stride / 1.1;
      const kick = Math.sin(a.turns * TAU * 2);
      body.rotation.z += kick * 0.08 * a.go + Math.sin(a.time * 0.8) * 0.12 * a.calm;
      body.position.y += a.go * 0.06;
      body.position.z += a.go * 0.42;
      body.position.x += Math.sin(a.time * 0.8) * 0.08 * a.calm;
      body.rotation.y += a.past ? 0 : a.slam * TAU;
      for (const { s, i, j } of paws) {
        // It has to swim to get anywhere.
        j.rotation.x += Math.sin(a.time * 5 + i * 2.2 + s) * (0.25 * a.calm + 0.75 * a.go) * a.live + a.wind * -0.9 + a.strike * 0.4 - a.death * 1.2;
        j.rotation.z += s * 0.3;
      }
      // Drag, stop, drag.
      const pull = Math.max(0, Math.sin(a.turns * TAU)) * a.go;
      weight.position.z -= (1 - pull) * 0.12 * a.go;
      weight.position.y += pull * 0.05;
      weight.rotation.x += pull * 0.14;
      // Up it goes, and round.
      a.swung = Math.max(a.rise, a.past ? a.slam * 0.6 : a.slam);
      const w = Math.PI + (a.past ? 0 : a.slam * TAU) - a.rise * 0.9;
      const far = lerp(0.42, 1.85, a.past ? a.slam * 0.35 : a.slam) + a.rise * 0.9;
      weight.position.x += (Math.sin(w) * far) * a.swung;
      weight.position.z = lerp(weight.position.z, Math.cos(w) * far, a.swung);
      weight.position.y += a.rise * 1.5 + (a.past ? 0 : a.slam * 0.45) + a.fly * 0.4;
      weight.rotation.x += a.rise * 1.2;
      weight.rotation.y += w * a.swung;
      body.position.y += a.rise * 0.35 - a.slam * 0.25;

      const drop = clamp(a.death * 2.1 - 0.1) ** 2;
      a.lying = ease(clamp(a.death * 2 - 0.6));
      body.position.y -= drop * 1.22;
      body.position.x -= drop * 0.45;
      body.rotation.z += ease(clamp(a.death * 1.9 - 0.1)) * Math.PI * 0.94;
      weight.rotation.z += a.lying * 1.35;
      weight.position.y += Math.sin(a.lying * Math.PI / 2) * 0.38;
      weight.position.x += a.lying * 0.45;
    },
    pose(body, { wind: [0, 0, 0, 0, 0.35, -0.1], strike: [0.35, 0, 0, 0, -0.95, 0.55] }), above(body, [0, -0.42, 0.3], 0.05), above(body, [0, -0.05, 0.98], 0.05), above(body, [0, -0.1, -0.5], 0.05),
    pose(head, { rest: [-0.05], wind: [-0.4], strike: [0.2], rise: [0, 0.4, 0.2], hit: [-0.4, 0.3], guard: [0.4], death: [-0.3] }), glance(head, { wide: 0.5, jerky: true, speed: 1 }),
    ears.map(({ s, j }) => pose(j, { rest: [-0.3, -s * 0.2, 0], wind: [0.35, 0, s * 0.1], strike: [-0.9, 0, -s * 0.2], rise: [-0.3], slam: [-0.7], hit: [-0.8], guard: [-1], death: [-0.4, 0, -s * 0.4] })), ears.map(({ s, j }) => swing(j, [0.05, 0.1, 0], 3.1, s)),
    eyes(rig, head, [0.19, 0.14, 0.27], { look: 'round', r: 0.09, color: '#ffd45a', socket: '#2a2034', turn: 0.55, tilt: -0.3 }),
  ];
}, { size: 0.8, light: 1.3, rough: 0.85, height: 2.1 });
