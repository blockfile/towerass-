import { ease } from '../kit.js';
import { footfall } from '../monsters/rig.js';
import {
  FLAT, SIDES, TAU, above, along, creature, cyl, dodeca, eyes, grade, ico, lit, loft, march, part, plate, pose, rough, shade, slab, spray, swing, taper, tip, torus, trail, tube, turned,
} from './kit.js';

/** Its trunk from snout to tail: [z, top, bottom, half as wide]. */
const TRUNK = [
  [1.86, 0.86, 0.5, 0.26], [1.62, 1.1, 0.36, 0.5], [1.2, 1.36, 0.36, 0.62], [0.92, 1.42, 0.5, 0.56], [0.62, 1.86, 0.5, 0.88], [0.12, 2.0, 0.46, 1.0],
  [-0.42, 1.72, 0.48, 0.86], [-0.92, 1.58, 0.5, 0.82], [-1.34, 1.18, 0.62, 0.5], [-1.74, 0.92, 0.66, 0.24], [-2.08, 0.8, 0.7, 0.08],
];

/**
 * The desert cracked, and this got up out of the crack. It never closed again: two halves of one beast that keep step
 * with each other, and what shines between them is the inside of the stone. It fights by clapping itself shut.
 */
export const sunder = creature((rig) => {
  const CRUST = '#f4e2bb';
  const CLAY = '#7a4a4c';
  const GLINT = '#8ff5e4';
  const DEEP = '#2b9a98';
  const body = rig.joint();
  const halves = SIDES.map((s) => {
    const half = rig.joint(body, s * 0.5, 0, 0);
    const X = (x) => s * (x - 0.5);
    // Its cut side leans away from the other one, so that one can look down into it.
    const outline = ([z, top, low, w]) => {
      const h = top - low;
      return [[X(0.06), low, z], [X(0.06 + w * 0.62), low + h * 0.06, z], [X(0.06 + w * 0.98), low + h * 0.38, z], [X(0.06 + w * 0.86), low + h * 0.76, z], [X(0.08 + w * 0.56), low + h * 0.97, z], [X(0.08 + Math.min(0.24, w * 0.4)), top, z]];
    };
    const rings = TRUNK.map(outline);
    rig.put(half, [part(loft(rings), grade(shade(CLAY, 0.7), CLAY, 0.4, 1.6))]);
    // The cut itself: another stone altogether.
    rig.put(half, [part(loft([...TRUNK.slice(1, -2)].map(([z, top, low, w]) => {
      const lean = Math.min(0.24, w * 0.4);
      const [y0, y1] = [low + 0.05, top - 0.05];
      return [[X(0.045), y0, z], [X(0.055 + lean), y1, z], [X(0.12 + lean), y1, z], [X(0.12), y0, z]];
    })), grade(shade(DEEP, 0.55), DEEP, 0.4, 1.8), { ao: 0 })]);
    // A crust of dried mud, broken as the ground is.
    const tiles = [];
    for (let i = 0; i < rings.length - 2; i++) for (const k of i < 2 ? [2, 3, 4] : [1, 2, 3, 4]) {
      const quad = [rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]];
      const mid = quad.reduce((m, p) => m.map((n, c) => n + p[c] / 4), [0, 0, 0]);
      const out = [mid[0] - X(0.1), mid[1] - (TRUNK[i][1] + TRUNK[i][2]) / 2 + 0.1, 0];
      const far = Math.hypot(...out) || 1;
      const skin = (shrink, lift) => quad.map((p) => p.map((n, c) => mid[c] + (n - mid[c]) * shrink + (out[c] / far) * lift));
      tiles.push(part(loft([skin(0.96, -0.02), skin(0.8, 0.075)]), shade(CRUST, k === 1 ? 0.62 : k === 2 ? 0.82 : 1 - ((i * 3 + k) % 3) * 0.06), { vary: 0.12 }));
    }
    rig.put(half, tiles);
    const crystal = (z, y, long, thick, up) => [turned([[0, thick * 0.7], [long * 0.6, thick], [long, 0]], 5), { p: [X(0.07 + (y - 0.4) * 0.14), y, z], r: [0.3 * Math.sin(z * 7), 0, s * (Math.PI / 2 - up)] }];
    const row = [[1.3, 0.95, 0.24, 0.1, 0.5], [0.98, 1.05, 0.3, 0.11, 0.7], [0.66, 1.4, 0.34, 0.14, 0.8], [0.3, 1.6, 0.4, 0.15, 0.7], [0.02, 1.15, 0.3, 0.13, 0.3], [-0.24, 1.55, 0.36, 0.14, 0.8], [-0.62, 1.25, 0.34, 0.13, 0.6], [-0.98, 1.2, 0.26, 0.11, 0.8]];
    row.forEach(([z, y, long, thick, up], i) => {
      const [g, o] = crystal(z + s * 0.07, y, long, thick, up);
      if (i % 3 === 1) rig.put(half, [part(g, '#dffcf2', { ...o, ao: 0 })]);
      else rig.shine(half, [lit(g, i % 2 ? GLINT : '#d8fff6', o)]);
    });
    // One horn each.
    rig.put(half, [
      part(tube([[X(0.34), 1.02, 1.52], [X(0.42), 1.34, 1.84], [X(0.56), 1.72, 2.0], [X(0.66), 2.12, 1.94]], (t) => 0.17 * (1 - t * 0.86), { sides: 6, steps: 7 }), grade('#fff4d6', '#5a3040', 1.35, 2.05)),
      ...[[0.3, 0.52, 1.72], [0.5, 0.5, 1.5]].map(([x, y, z]) => part(turned([[-0.2, 0], [0, 0.07]], 5), '#fff4d6', { p: [X(x), y, z] })),
    ]);
    const legs = [[0.52, 1], [-0.92, -1]].map(([z, front]) => {
      const leg = rig.joint(half, s * 0.16, 0, z);
      rig.put(leg, [
        part(rough(turned([[0, 0.31], [0.14, 0.3], [0.34, 0.23], [0.7, 0.27], [1.0, 0.3]], 8), 0.02, 4 + z), grade(shade(CRUST, 0.6), shade(CLAY, 1.05), 0.1, 0.8)),
        ...[-0.55, 0.05, 0.65].map((a) => part(dodeca(0.12), CRUST, { p: [Math.sin(a) * 0.27, 0.09, Math.cos(a) * 0.27], s: [1, 0.8, 1.25] })),
      ]);
      return { leg, z, front, phase: (s > 0 ? 0.5 : 0) + (front > 0 ? 0.1 : 0.6) };
    });
    return { s, half, legs, look: rig.joint(half, X(0.44), 1.29, 1.36) };
  });

  const STEP = 0.7;
  const DUTY = 0.62;
  const chips = Array.from({ length: 12 }, (_, i) => part(rough(dodeca(0.1 + (i % 3) * 0.05), 0.03, i), i % 3 ? CRUST : DEEP, { p: [Math.sin(i * 2.4) * (0.8 + (i % 4) * 0.35), 0.1 + (i % 4) * 0.16, Math.cos(i * 2.4) * (0.8 + (i % 4) * 0.35)] }));
  return [
    (a) => {
      a.turns = (a.stride * DUTY) / STEP;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      body.position.x += a.shake * 1.4;
      body.position.y += a.breath * 0.015 + a.guard * -0.05;
      body.position.z += a.strike * 0.6 + a.slam * 0.3 - (a.wind + a.crouch) * 0.35 - a.hit * 0.2;
      tip(body, -a.rise * 0.5 + a.slam * 0.04 - a.wind * 0.08 + a.strike * 0.12 + a.crouch * 0.12 - a.hit * 0.12, a.sway * 0.03, 1.2, 1.9);
      const over = ease(Math.min(1, a.death / 0.72));
      halves.forEach(({ s, half, legs }) => {
        // Apart, and together. In a charge they run side by side, now one ahead, now the other.
        half.position.x += s * (a.breath * 0.025 + (a.wind + a.crouch) * 0.62 + a.rise * 0.3 - a.strike * 0.07 + a.slam * 0.42 + a.fly * 0.3 + a.hit * 0.22 - a.guard * 0.14 + over * 0.35);
        half.position.z += s * (a.sway * 0.07 + a.fly * 0.36);
        half.position.y += Math.abs(Math.sin(a.turns * TAU + (s > 0 ? 0 : 1.6))) * 0.05 * a.go + a.slam * 0.32 + over * 0.42;
        half.rotation.y += s * (a.wind * 0.26 - a.strike * 0.1);
        half.rotation.z -= s * (a.wind * 0.12 - a.strike * 0.05 + a.rise * 0.2 + a.slam * 0.95 + a.hit * 0.14 + over * 1.42);
        for (const { leg, z, front, phase } of legs) {
          const [ahead, up] = footfall(a.turns + phase, STEP, DUTY);
          leg.position.z += ahead * a.go + a.fly * front * 0.3;
          leg.position.y += up * 0.2 * a.go + a.fly * 0.12;
          leg.rotation.x -= (ahead * a.go + a.fly * front * 0.3) * 0.6 + a.rise * (front > 0 ? 0.4 : -0.4);
        }
      });
    },
    halves.map(({ look, s }) => eyes(rig, look, [0, 0, 0], { look: 'round', one: true, r: 0.15, color: '#ffffff', socket: '#4a2a38', tilt: -0.85, turn: s * 0.4 })),
    spray(rig, chips, { at: [0, 0.2, 0.2], to: [0, 0.3, 0.2], heavy: true }),
  ];
}, { size: 1.0, light: 1.15, rough: 0.92, height: 2.2 });

const STRAW = '#edc77a';
const TRIM = '#b5303a';
const DIRT = '#4a2622';

/** It lies in front of the red door. Two feet were wiped on it on the way in, and nobody ever wiped them on the way out. */
export const welcomeMat = creature((rig) => {
  const stops = [-0.95, -0.5, -0.1, 0.3, 0.65, 0.95];
  const base = rig.joint();
  const spin = rig.joint(base, 0, 0.09, -0.3);
  const line = stops.reduce((list, z, i) => [...list, rig.joint(list[i - 1] ?? spin, 0, 0, z - (stops[i - 1] ?? -0.3))], []);
  // Built flat on the ground; it bends over the line of joints.
  const zs = [-0.95, -0.72, -0.5, -0.3, -0.1, 0.1, 0.3, 0.48, 0.65, 0.8, 0.95];
  const strip = (x0, x1, y0, y1, along = zs) => loft(along.map((z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]));
  const maw = (k) => Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * 0.42 * k, Math.cos((i / 10) * TAU) * 0.5 * k]);
  const print = (s) => {
    const sole = [[-0.13, 0.1], [-0.15, 0.34], [-0.06, 0.5], [0.08, 0.5], [0.15, 0.34], [0.11, 0.1]].map(([x, z]) => [s * x, z]);
    const heel = [[-0.1, 0], [-0.1, -0.12], [0, -0.2], [0.1, -0.12], [0.1, 0]];
    return [sole, heel].map((o) => part(plate(o, 0.03), DIRT, { p: [s * 0.24, 0.165, -0.22], r: [Math.PI / 2, 0, s * 0.12], ao: 0 }));
  };
  rig.soft(base, [
    part(strip(-0.56, 0.56, 0.04, 0.16), STRAW, { ao: 0, vary: 0.16 }),
    // What you see when it stands up: most of its underside is a mouth.
    part(strip(-0.6, 0.6, 0.0, 0.05), '#94683a', { ao: 0, vary: 0.2 }),
    // Its hem goes round the edge: rolled up, both ends show it as a spiral.
    ...SIDES.map((s) => part(strip(s * 0.6 - 0.09, s * 0.6 + 0.03, -0.015, 0.19), TRIM, { ao: 0 })),
    part(plate(maw(1), 0.02), '#2a0f18', { p: [0, -0.005, 0.38], r: FLAT, ao: 0 }),
    ...maw(1).map(([x, z], i) => part(taper(0.17, 0.02, 0.2, 0.04, 0.02), '#fff1cf', { p: [x * 0.86, -0.02, 0.38 + z * 0.84], r: [Math.PI / 2, 0, i * -TAU / 10], ao: 0 })),
    ...SIDES.map((s) => part(strip(s * 0.52 - 0.1, s * 0.52 + 0.1, 0.03, 0.18), TRIM, { ao: 0 })),
    ...[-0.86, 0.84].map((z) => part(strip(-0.6, 0.6, 0.03, 0.185, [z - 0.1, z + 0.1]), TRIM, { ao: 0 })),
    ...SIDES.flatMap(print),
  ], along(2, line, stops));
  // Loose straw behind, teeth in front.
  const tail = rig.joint(line[0]);
  rig.put(tail, [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((x, i) => part(taper(0.09, 0.13, 0.24 + (i % 2) * 0.08, 0.05, 0.06), shade(STRAW, 0.85), { p: [x, 0, -0.11], r: [-Math.PI / 2, 0, x * -0.3], ao: 0 })));
  const lip = line.at(-1);
  const teeth = rig.joint(lip);
  rig.put(teeth, [-0.48, -0.29, -0.1, 0.1, 0.29, 0.48].map((x, i) => part(taper(0.15, 0.03, 0.26 + (i % 2) * 0.06, 0.07, 0.03), '#fff1cf', { p: [x, -0.04, 0.09], r: [-0.9, 0, 0], ao: 0 })));
  const brow = rig.joint(lip, 0, 0.12, -0.06);
  rig.put(brow, SIDES.map((s) => part(ico(0.19, 1), STRAW, { p: [s * 0.3, 0.06, -0.05], s: [1.05, 0.95, 0.9] })));

  const step = 0.8;
  /** A caterpillar's way: the back comes up to the front, then the front goes on. */
  const crawl = (a) => {
    a.turns = a.stride / step;
    const t = a.turns - Math.floor(a.turns);
    const h = (0.5 - 0.5 * Math.cos(t * TAU)) * 1.05 * a.go;
    line[0].rotation.x -= h;
    tail.rotation.x += h;
    line[2].rotation.x += h * 2;
    line[4].rotation.x -= h;
    base.position.z += (t < 0.5 ? 0.8 * (0.5 - 0.5 * Math.cos(t * TAU)) - step * t : step * (1 - t)) * a.go;
    base.position.x += a.shake;
  };
  const roll = [-0.5, -0.8, -1.0, -1.25, -1.35];
  return [
    crawl,
    // Rolled up it goes forward like a barrel, and a turn further than you think.
    (a) => {
      const shut = Math.min(1, Math.max(a.crouch * 1.6, a.fly * 4, a.death * 1.3));
      line.slice(0, 5).forEach((j, i) => { j.rotation.x += roll[i] * shut; });
      tail.rotation.x += 1.1 * shut;
      line[0].position.y -= 0.45 * shut;
      line[0].position.z += 0.45 * shut;
      spin.position.y += 0.44 * shut;
      if (!a.past) spin.rotation.x += Math.max(0, a.fly - 0.25) / 0.75 * TAU * 2;
    },
    pose(line[1], { wind: [-0.15], rise: [-0.35], crouch: 0 }),
    pose(line[2], { wind: [-0.6], rise: [-0.75], crouch: 0, draw: [-0.45] }),
    pose(line[3], { rest: [-0.3], wind: [-0.5], strike: [0.3], rise: [-0.45], slam: [0.32], loose: [0.32], crouch: 0, fly: 0, draw: [-0.4], guard: [0.2], hit: [-0.4] }),
    pose(line[4], { rest: [-0.5], wind: [0.25], strike: [0.5], rise: [0.2], slam: [0.5], loose: [0.5], crouch: 0, fly: 0, draw: [-0.3], guard: [0.4], hit: [-0.4] }),
    pose(teeth, { strike: [-0.7], slam: [-0.75], loose: [-0.7], guard: [-0.6], crouch: 0, fly: 0, death: [-1] }),
    pose(base, { strike: [0, 0, 0, 0, 0, 0.35], slam: [0, 0, 0, 0, 0, 0.45], rise: [0, 0, 0, 0, 0, -0.2], hit: [0, 0, 0, 0, 0, -0.2] }),
    // Beaten like a rug.
    (a) => line.slice(1, 5).forEach((j, i) => { j.rotation.x += Math.sin(a.time * 16 - i * 1.5) * 0.3 * a.draw + Math.sin(a.time * 1.8 - i) * 0.05 * a.calm; }),
    pose(brow, { rest: [0.6], wind: [0.8], rise: [0.9], strike: [-0.4], slam: [-0.4], crouch: 0, fly: 0, death: [0, 0, 0, 0, -0.1, 0, -1] }),
    eyes(rig, brow, [0.3, 0.12, 0.13], { look: 'round', r: 0.13, color: '#ffe27a', socket: '#3a1420', turn: 0.2, tilt: -0.6 }),
  ];
}, { size: 1.1, light: 1.4, rough: 0.95, throws: { tint: '#e8c48a', spark: '#fff1cf', size: 1, trail: 2, mouth: [0.8, 0.6], lands: 'spores' } });

const COPPER = '#58a58a';
const WORN = '#f2c766';

/** It has been tried in every door on the way here. You look as if it might fit. */
export const illFittingKey = creature((rig) => {
  const base = rig.joint();
  const pivot = rig.joint(base, 0, 1.05, 0);
  const key = rig.joint(pivot);
  // Bent by all that trying: whichever way it turns, its eye looks up at you.
  const bow = rig.joint(key, 0, 0.48, 0);
  const green = grade(shade(COPPER, 0.62), shade(COPPER, 1.12), -1, 1);
  rig.put(key, [
    part(cyl(0.17, 0.17, 1.5, 8), green, { p: [0, -0.3, 0] }),
    // The bit: two teeth to one side, worn bright where they met the wrong locks.
    part(slab([[0.06, -0.98], [0.66, -0.98], [0.66, -0.76], [0.42, -0.76], [0.42, -0.6], [0.66, -0.6], [0.66, -0.32], [0.06, -0.32]], 0.32, 0.04), green),
    ...[-0.87, -0.46].map((y) => part(taper(0.1, 0.1, y < -0.6 ? 0.22 : 0.28, 0.36, 0.36), WORN, { p: [0.68, y, 0], ao: 0 })),
    part(turned([[-1.05, 0.21], [-0.98, 0.21], [-0.94, 0.15]], 8), WORN),
    part(turned([[0.28, 0.18], [0.33, 0.29], [0.44, 0.29], [0.5, 0.19]], 9), WORN),
    part(turned([[0.08, 0.16], [0.12, 0.23], [0.2, 0.23], [0.24, 0.16]], 9), green),
  ]);
  rig.put(bow, [
    // The ring somebody held it by.
    part(torus(0.46, 0.17, 12), green, { p: [0, 0.54, 0] }),
    part(torus(0.46, 0.09, 12), WORN, { p: [0, 0.54, 0.12], ao: 0 }), part(torus(0.46, 0.09, 12), WORN, { p: [0, 0.54, -0.12], ao: 0 }),
    ...[-1, 0, 1].map((k) => part(ico(0.16, 0), green, { p: [Math.sin(k * 0.9) * 0.66, 0.54 + Math.cos(k * 0.9) * 0.66, 0] })),
  ]);
  const tag = [rig.joint(key, -0.2, 0.36, 0.18)];
  tag.push(rig.joint(tag[0], 0, -0.26, 0));
  rig.put(tag[0], [part(tube([[0, 0.06, 0], [-0.04, -0.1, 0.04], [0, -0.28, 0]], 0.03, { sides: 4, steps: 3 }), '#d8453c')]);
  rig.put(tag[1], [part(slab([[-0.17, -0.1], [0, 0.04], [0.17, -0.1], [0.17, -0.55], [-0.17, -0.55]], 0.05, 0.015), '#fff0cc', { p: [0, 0, 0] }), part(slab([[-0.11, -0.27], [0.11, -0.2], [0.11, -0.27], [-0.11, -0.34]], 0.07, 0.01), '#d8453c')]);
  return [
    march(rig, { base, w: 0.34, d: 0.34, step: 0.42, rock: 0.14, turn: 0.75, bow: 0.12, jump: 0.3, fall: 'none' }),
    (a) => tip(base, 0, ease(Math.min(1, a.death * 1.6)) * (Math.PI / 2), 0.34, 0.34),
    // It turns end over end and goes in with the bit first.
    pose(pivot, { wind: [-0.85, 0, 0, 0, 0.35, -0.55], strike: [-1.5, 0, 0, 0, -0.1, 0.7], rise: [-0.15, 0, 0, 0, 0.6], slam: [0.05, 0, 0, 0, -0.05], hit: [-0.2] }),
    pose(key, { wind: [0, 0.2], strike: [0, 1.57], rise: [0, -1.8], slam: [0, TAU] }), swing(key, [0, 0.25, 0], 1.1), above(key, [0.72, -0.98, 0], 0.12), above(key, [0, -1.02, 0.12], 0.03),
    pose(bow, { rest: [-0.95], wind: [0.35], strike: [0.8], rise: [0.2], slam: [-0.35], hit: [-0.2], death: [0.85] }), swing(bow, [0.06], 1.6),
    trail(tag, { sway: [0.1, 0, 0.22], speed: 2.4, whip: [0.3, 0, 0.5] }),
    eyes(rig, bow, [0, 0.54, 0.02], { look: 'wide', one: true, r: 0.27, color: '#ffb52e', socket: '#2b1a24', tilt: 0 }),
  ];
}, { size: 1, light: 1.4, rough: 0.55, metal: 0.25 });
