import { ease } from '../kit.js';
import {
  FLAT, SIDES, TAU, above, box, cloth, creature, disc, dodeca, eyes, glance, grade, hop, hull, ico, lit, part, plate, pose, remains, rough, slab, spray, stretch, swing, taper, torus, tube, turned,
} from './kit.js';

const BONE = '#fbeed2';
const OLD = '#c9a074';
const SAND = '#eebc74';
const EMBER = '#ff7d26';
const DARK = '#3a1a20';

/**
 * The dunes are not lying on it, they are it: a hill of sand that wears its own ribs, rows itself along with them, and
 * keeps the last warm marrow in the desert between them.
 */
export const marrowwyrm = creature((rig) => {
  const base = rig.joint();
  const dune = rig.joint(base, 0, 0, -0.45);
  const sand = grade('#a3603a', SAND, 0, 0.95);
  rig.put(dune, [
    part(rough(turned([[0, 1.62], [0.12, 1.56], [0.2, 1.36], [0.42, 1.2], [0.5, 1.0], [0.72, 0.8], [0.8, 0.56], [0.92, 0.3], [0.94, 0]], 15), 0.035, 8), sand, { s: [0.98, 1, 1.26], ao: 0 }),
    // Drifts in front and behind, where it ploughs.
    part(rough(hull([[-0.7, 0.05, 0.3, 0.1], [0, 0.1, 0.66, 0.3], [0.5, 0.05, 0.3, 0.12]], 8, 0.2), 0.03, 3), sand, { p: [-0.85, 0.03, 1.2], r: [0, 0.5, 0], ao: 0 }),
    part(rough(hull([[-0.6, 0.05, 0.3, 0.1], [0, 0.1, 0.6, 0.26], [0.5, 0.05, 0.3, 0.12]], 8, 0.2), 0.03, 4), sand, { p: [0.95, 0.03, 1.05], r: [0, -0.6, 0], ao: 0 }),
    part(hull([[-1.35, 0.72, 0.2, 0.1], [-0.8, 0.86, 0.36, 0.14], [0.6, 0.9, 0.4, 0.14], [1.15, 0.74, 0.22, 0.12]], 8), '#3b3634', { ao: 0 }),
  ]);
  const marrow = rig.joint(dune, 0, 0.98, -0.1);
  rig.shine(marrow, [lit(rough(hull([[-1.1, -0.08, 0.1, 0.05], [-0.6, 0, 0.24, 0.12], [0, 0.03, 0.27, 0.16], [0.6, 0, 0.24, 0.12], [1.05, -0.08, 0.1, 0.05]], 7), 0.03, 5), EMBER)]);

  // Six pairs of ribs, the tallest behind the neck.
  const ribs = [[0.95, 0.82], [0.52, 1.02], [0.08, 1.1], [-0.36, 1.02], [-0.8, 0.84], [-1.2, 0.6]].flatMap(([z, k], i) => SIDES.map((s) => {
    const j = rig.joint(dune, s * 0.42 * (0.6 + k * 0.4), 0.72, z);
    const at = [[-0.1, -0.2, 0], [0.42, 0.28, -0.02], [0.74, 0.86, -0.04], [0.68, 1.5, 0], [0.28, 1.98, 0.08], [0.06, 2.06, 0.12]].map(([x, y, d]) => [s * x * k, y * k, d]);
    rig.put(j, [
      part(tube(at, (t) => (0.15 - t * 0.09) * (0.75 + k * 0.3), { sides: 6, steps: 9 }), grade(OLD, BONE, 0, 1.1), { ao: 0 }),
      part(ico(0.19 * k, 0), BONE, { p: [0, 0.02, 0] }),
    ]);
    return { j, s, i, k };
  }));

  // Neck and skull. From above it is a white wedge with two holes.
  const neck = rig.joint(base, 0, 0.92, 0.98);
  const skull = rig.joint(neck, 0, 0.72, 0.42);
  const jaw = rig.joint(skull, 0, -0.2, 0.0);
  rig.span(dune, [0, 0.55, 1.05], neck, [0, 0, 0], 0.3, 0.24, OLD, { seg: 7 });
  rig.span(neck, [0, 0, 0], skull, [0, -0.02, -0.2], 0.22, 0.18, OLD, { seg: 7 });
  rig.put(neck, [part(rough(dodeca(0.32), 0.03, 2), BONE), ...SIDES.map((s) => part(taper(0.06, 0.2, 0.42, 0.08, 0.22), BONE, { p: [s * 0.34, 0.12, -0.05], r: [0, 0, -s * 1.0] })), part(taper(0.06, 0.2, 0.42, 0.08, 0.24), BONE, { p: [0, 0.36, -0.12], r: [-0.5, 0, 0] })]);
  rig.put(skull, [
    part(rough(hull([[-0.42, 0.06, 0.3, 0.24], [-0.16, 0.12, 0.52, 0.34], [0.16, 0.1, 0.56, 0.32], [0.46, 0.02, 0.36, 0.24], [0.86, -0.04, 0.27, 0.18], [1.14, -0.08, 0.2, 0.13]], 9), 0.02, 6), grade(OLD, BONE, -0.2, 0.25), { ao: 0 }),
    // Cheek bones out, holes for a nose, teeth like tent pegs.
    ...SIDES.flatMap((s) => [
      part(tube([[s * 0.5, 0.0, 0.3], [s * 0.66, -0.06, 0.02], [s * 0.5, 0.0, -0.28]], 0.08, { sides: 5, steps: 4 }), BONE),
      part(tube([[s * 0.4, 0.24, -0.16], [s * 0.72, 0.44, -0.5], [s * 0.78, 0.5, -0.92], [s * 0.62, 0.66, -1.22]], (t) => 0.13 * (1 - t * 0.75), { sides: 6, steps: 6 }), grade(BONE, OLD, 0.3, 0.7), { ao: 0 }),
      part(plate(disc(0.06, 5, 1.5), 0.03), DARK, { p: [s * 0.09, 0.09, 0.98], r: [-1.35, 0, 0], ao: 0 }),
      ...[0.5, 0.74, 0.98].map((z, i) => part(taper(0.11, 0.03, 0.24 - i * 0.03, 0.12, 0.03), '#fffaec', { p: [s * (0.3 - i * 0.05), -0.24, z] })),
    ]),
  ]);
  rig.put(jaw, [
    part(hull([[-0.2, -0.02, 0.4, 0.09], [0.3, -0.06, 0.34, 0.1], [0.8, -0.06, 0.2, 0.09], [1.02, -0.04, 0.12, 0.06]], 7), OLD),
    ...SIDES.flatMap((s) => [0.42, 0.66, 0.88].map((z, i) => part(taper(0.03, 0.1, 0.2, 0.03, 0.1), '#fffaec', { p: [s * (0.26 - i * 0.05), 0.08, z] }))),
  ]);
  const gullet = rig.joint(skull, 0, -0.14, 0.42);
  rig.shine(gullet, [lit(ico(0.16, 1), EMBER, { s: [1, 0.6, 1.6] })]);
  // The last of its tail, out of the sand again behind it.
  const tail = [[0, 0.3, -1.62], [0, 0.34, -0.26], [0, 0.34, -0.12], [0, 0.3, 0.06]].reduce((list, p, i) => [...list, rig.joint(list[i - 1] ?? dune, ...p)], []);
  tail.forEach((j, i) => rig.put(j, [part(rough(dodeca(0.24 - i * 0.045), 0.02, i), BONE), part(taper(0.03, 0.13, 0.34 - i * 0.04, 0.05, 0.13), i % 2 ? OLD : BONE, { p: [0, 0.06, -0.24 + i * 0.03], r: [-1.2 + i * 0.3, 0, 0] })]));

  const heap = Array.from({ length: 8 }, (_, i) => part(rough(ico(0.5, 0), 0.06, i), i % 2 ? '#c98a50' : SAND, { p: [Math.sin(i * 0.785) * 1.5, 0, Math.cos(i * 0.785) * 1.7 - 0.4], s: [1.2, 0.36, 1.2], ao: 0 }));
  return [
    (a) => {
      a.turns = a.stride / 1.5;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      base.position.x += a.shake;
      base.position.y += a.fly * 0.35;
      base.position.z += a.slam * 0.4 + a.loose * 0.15 - (a.rise + a.draw) * 0.25 - a.hit * 0.25;
      base.rotation.z += a.sway * 0.05;
    },
    // Sand sinks before it springs.
    stretch(dune, { crouch: [0.14, -0.4], fly: [-0.14, 0.3], rise: [-0.08, 0.14], slam: [0.1, -0.2], draw: [0.04, 0.06], loose: [0.06, -0.12], hit: [0.08, -0.15], guard: [0.1, -0.2], death: [0.12, -0.72] }),
    (a) => { const k = Math.sin(a.turns * TAU * 2) * 0.04 * a.go + a.breath * 0.015; dune.scale.y *= 1 + k; dune.scale.x *= 1 - k; },
    ribs.map(({ j, s, i, k }) => [
      // Open like a trap, shut like one.
      pose(j, { rest: [-0.08 + i * -0.05, 0, s * 0.02], rise: [0.1, 0, -s * 0.5], slam: [0.3, 0, s * 0.3], crouch: [-0.5, 0, s * 0.24], fly: [-0.15, 0, -s * 0.75], draw: [0, 0, -s * 0.85], loose: [0.12, 0, s * 0.32], hit: [-0.3, 0, -s * 0.2], guard: [0.1, 0, s * 0.3] }),
      (a) => {
        // It rows.
        const w = a.turns * TAU - i * 0.75;
        j.rotation.x += Math.sin(w) * 0.42 * a.go;
        j.rotation.z -= s * (Math.max(0, Math.cos(w)) * 0.3 * a.go + Math.sin(a.time * 1.5 - i * 0.6) * 0.06 * a.calm);
        const down = ease(Math.min(1, Math.max(0, a.death * 1.7 - i * 0.05)));
        j.rotation.z -= s * down * 1.5;
        j.position.y -= down * 0.3 * k;
      },
    ]),
    pose(neck, { rise: [-0.5, 0, 0, 0, 0.35, -0.2], slam: [0.75, 0, 0, 0, -0.42, 0.25], crouch: [0.3, 0, 0, 0, -0.45, 0.1], fly: [-0.3, 0, 0, 0, 0.4, 0.2], draw: [-0.45, 0, 0, 0, 0.25, -0.25], loose: [0.35, 0, 0, 0, -0.1, 0.2], hit: [-0.3, 0.3], guard: [0.4, 0, 0, 0, -0.3], death: [0.4, 0.3, 0, 0, -0.66, 0.1] }), swing(neck, [0.03, 0.06, 0], 1.1), 
    (a) => { neck.rotation.y += Math.sin(a.turns * TAU) * 0.16 * a.go; },
    pose(skull, { rest: [-0.12], rise: [-0.5], slam: [0.35, 0, 0, 0, -0.25, 0.1], draw: [-0.55], loose: [0.25], crouch: [0.1], fly: [-0.2], hit: [-0.25, 0, 0.25], guard: [0.35], go: [0.06], death: [0.05, 0.25, 0.5, 0.15, -0.3, 0.1] }), glance(skull, { wide: 0.35, speed: 0.5 }),
    pose(jaw, { rest: [0.1], rise: [0.5], slam: [0.05], draw: [0.2], loose: [0.75], fly: [0.6], hit: [0.3], death: [0.35] }), swing(jaw, [0.06], 1.9), above(skull, [0, -0.3, 1.1], 0.14), above(skull, [0, -0.34, 0.3], 0.16),
    pose(marrow, { tense: [0, 0, 0, 0, 0.16, 0, 0.3], burst: [0, 0, 0, 0, 0.05, 0, 0.15], death: [0, 0, 0, 0, -0.1, 0, -0.6] }), pose(gullet, { tense: [0, 0, 0, 0, 0, 0.1, 0.4], burst: [0, 0, 0, 0, 0, 0.3, 0.8] }),
    tail.map((j, i) => [pose(j, { rest: [i ? -0.45 : -0.2], death: [i ? 0.4 : 0.2] }), swing(j, [0, 0.22, 0], 1.6, i * 0.7)]),
    eyes(rig, skull, [0.27, 0.35, 0.24], { look: 'slit', r: 0.19, color: '#ffa63a', socket: DARK, turn: 0.35, tilt: -1.0 }),
    remains(rig, heap, { from: 0.15, till: 0.7 }),
  ];
}, { size: 1.05, light: 1.35, rough: 0.9, height: 3, throws: { tint: '#ffab5a', spark: '#ffe6b8', size: 1.1, trail: 2, mouth: [1.6, 1.6] } });

const WET = '#c07a42';
const SEA = '#3cc4bd';

/** Whoever built it is not here any more. It has a gate, a flag and four towers, and no intention of being the first to fall. */
export const sandcastle = creature((rig) => {
  const base = rig.joint();
  const wall = grade(WET, '#f3c987', 0, 1.1);
  const walls = rig.joint(base, 0, 0.14, 0);
  rig.put(base, [part(rough(turned([[0, 1.0], [0.1, 0.98], [0.24, 0.76]], 11), 0.03, 4), '#d99a5c', { ao: 0.1 })]);
  rig.put(walls, [
    part(taper(1.0, 1.16, 0.62, 1.0, 1.2), wall, { p: [0, 0.31, 0] }),
    // The gate is open, and so it is a mouth.
    part(plate([[-0.27, -0.28], [0.27, -0.28], [0.27, 0.12], [0.16, 0.27], [0, 0.33], [-0.16, 0.27], [-0.27, 0.12]], 0.08), DARK, { p: [0, 0.32, 0.57], r: [-0.16, 0, 0], ao: 0 }),
    ...[[-0.17, 0.45, 0.17], [0, 0.5, 0.22], [0.17, 0.45, 0.17]].map(([x, y, long]) => part(taper(0.12, 0.03, long, 0.06, 0.03), '#fff3da', { p: [x, y, 0.6] })),
    // Shells pressed in on the walls.
    ...SIDES.map((s) => part(slab([[0, -0.15], [0.17, 0.02], [0.12, 0.15], [0, 0.19], [-0.12, 0.15], [-0.17, 0.02]], 0.09, 0.02), '#fff3da', { p: [s * 0.57, 0.36, 0], r: [0, s * Math.PI / 2, 0] })),
    part(slab([[0, -0.15], [0.17, 0.02], [0.12, 0.15], [0, 0.19], [-0.12, 0.15], [-0.17, 0.02]], 0.09, 0.02), '#fff3da', { p: [0, 0.36, -0.58] }),
  ]);
  /** A pail turned over: smooth sides, a rim, and battlements cut with a finger. */
  const pail = (r, h, n) => [
    part(turned([[0, r * 1.12], [h * 0.86, r * 0.88], [h * 0.87, r], [h, r], [h, r * 0.7]], 9), grade(WET, '#f7d596', -0.2, h), { ao: 0.1 }),
    part(plate(disc(r * 0.72, 9), 0.02), '#a8683a', { p: [0, h + 0.02, 0], r: FLAT, ao: 0 }),
    ...Array.from({ length: n }, (_, i) => part(box(r * 0.5, r * 0.45, r * 0.36), '#fbdca2', { p: [Math.sin((i / n) * TAU) * r * 0.82, h + r * 0.2, Math.cos((i / n) * TAU) * r * 0.82], r: [0, (i / n) * TAU, 0], ao: 0 })),
  ];
  const towers = [[-0.56, 0.56, 0.62], [0.56, 0.56, 0.62], [-0.56, -0.56, 0.86], [0.56, -0.56, 0.86]].map(([x, z, h], i) => {
    const j = rig.joint(base, x, 0.14, z);
    rig.put(j, pail(0.31, h, 5));
    // The last pail was never lifted off again.
    if (i === 3) {
      rig.put(j, [
        part(turned([[0.34, 0.47], [0.42, 0.47], [0.43, 0.42], [1.12, 0.31], [1.14, 0]], 10), grade('#1d5fa8', '#3f9be0', 0.3, 1.0), { ao: 0 }),
        part(torus(0.4, 0.035, 10), '#fff3da', { p: [0, 0.62, 0], r: FLAT, ao: 0 }),
        part(tube([[0.43, 0.46, 0.0], [0.4, 0.84, 0.3], [0, 1.0, 0.44], [-0.4, 0.84, 0.3], [-0.43, 0.46, 0.0]], 0.035, { sides: 4, steps: 8 }), '#f4c542', { ao: 0 }),
      ]);
    }
    return { j, x, z, i };
  });
  const keep = rig.joint(base, 0, 0.66, -0.08);
  rig.put(keep, pail(0.5, 0.86, 7));
  const pole = rig.joint(keep, 0, 0.86, -0.1);
  rig.put(pole, [part(tube([[0, 0, 0], [0.03, 0.4, 0], [-0.04, 0.85, 0], [-0.2, 1.12, 0]], (t) => 0.065 - t * 0.025, { sides: 5, steps: 6 }), BONE)]);
  const flag = rig.joint(pole, 0.0, 0.66, 0);
  // Two stripes and a swallow tail.
  const stripe = (v0, v1) => cloth((u, v) => { const k = v0 + (v1 - v0) * v; return [u * (0.92 - (u > 0.99 && k > 0.4 && k < 0.6 ? 0.26 : 0)), 0.3 - k * 0.56 + Math.sin(u * 5) * 0.05, Math.sin(u * 6) * 0.08]; }, 5, 1);
  rig.put(flag, [part(stripe(0, 0.5), SEA, { ao: 0 }), part(stripe(0.5, 1), '#fff3da', { ao: 0 })]);
  const bits = Array.from({ length: 12 }, (_, i) => part(rough(ico(0.12 + (i % 3) * 0.04, 0), 0.02, i), i % 2 ? '#f3c987' : '#d99a5c', { p: [Math.sin(i * 0.52) * (0.8 + (i % 3) * 0.3), (i % 4) * 0.16, Math.cos(i * 0.52) * (0.8 + (i % 3) * 0.3)], ao: 0 }));
  return [
    hop(rig, { base, far: 0.62, high: 0.22, squash: 0.2, pound: 0.7, lean: 0.06, rear: 0.16, w: 1.5, fall: 'none' }),
    // Towers up, then all of it down.
    towers.map(({ j, x, z, i }) => [
      stretch(j, { draw: [-0.12, 0.55], loose: [0.25, -0.45], rise: [-0.08, 0.3], slam: [0.3, -0.4], guard: [0.1, -0.35], hit: [0.12, -0.2], death: [0.7, -0.88] }),
      (a) => { j.scale.y *= 1 + Math.max(0, Math.sin(a.time * 2.2 + i * 1.6)) * 0.12 * a.calm; j.rotation.z += Math.sin((a.turns ?? 0) * TAU + i) * 0.06 * a.go - x * a.death * 0.5; j.rotation.x += z * a.death * 0.5; },
    ]),
    stretch(keep, { draw: [-0.12, 0.6], loose: [0.25, -0.5], rise: [-0.1, 0.35], slam: [0.3, -0.45], guard: [0.1, -0.35], hit: [0.12, -0.2], death: [0.6, -0.86] }), pose(keep, { death: [0, 0, 0, 0, -0.42] }),
    stretch(walls, { draw: [-0.04, 0.15], loose: [0.08, -0.2], slam: [0.1, -0.2], death: [0.2, -0.8] }),
    (a) => { base.scale.y *= 1 - ease(a.death) * 0.55; base.scale.x *= 1 + a.death * 0.25; base.scale.z *= 1 + a.death * 0.25; },
    pose(pole, { draw: [-0.2], loose: [0.4], slam: [0.3], death: [0.5, 0, -1.1] }), swing(pole, [0.03, 0, 0.05], 2.4),
    pose(flag, { rest: [0, 0.25] }), swing(flag, [0, 0.35, 0.05], 3.3),
    eyes(rig, keep, [0.21, 0.46, 0.44], { look: 'angry', r: 0.17, color: '#ffe07a', socket: DARK, turn: 0.4, tilt: -0.2 }),
    spray(rig, bits, { at: [0, 0.4, 0], to: [0, 0.35, 0.3], heavy: true }),
    remains(rig, [part(rough(turned([[0, 1.25], [0.1, 1.05], [0.2, 0.6], [0.26, 0]], 11), 0.05, 9), '#dfa562', { ao: 0.1 })], { from: 0.2, till: 0.75 }),
  ];
}, { size: 0.95, light: 1.35, rough: 0.95, throws: { tint: '#f3c987', spark: '#fff3da', size: 1.1, trail: 1, mouth: [1.2, 0.6], lands: 'spores' } });

/** Two people once pulled at it, each with a wish, and it did not break. It has been wondering since then what it is owed. */
export const wishbone = creature((rig) => {
  const high = 1.86;
  const top = rig.joint(null, 0, high, 0);
  const pale = grade(OLD, BONE, 0.1, 0.9);
  const legs = SIDES.map((s) => {
    const j = rig.joint(top, s * 0.06, 0, 0);
    rig.put(j, [
      part(tube([[0, 0.05, 0], [s * 0.3, -0.22, 0], [s * 0.62, -0.78, 0.02], [s * 0.72, -1.3, 0], [s * 0.64, -high + 0.14, 0]], (t) => 0.2 - Math.sin(t * Math.PI) * 0.055 - t * 0.03, { sides: 7, steps: 10 }), (x, y, z) => pale(x, y + high, z), { ao: 0 }),
      part(rough(ico(0.2, 1), 0.02, 5 + s), BONE, { p: [s * 0.65, -high + 0.17, 0.05], s: [0.95, 0.85, 1.25] }),
    ]);
    return { s, j };
  });
  // The knob at the top, where the wish sits.
  const head = rig.joint(top, 0, 0.14, 0);
  rig.put(head, [
    part(rough(ico(0.33, 1), 0.02, 9), BONE, { s: [1, 1, 0.75] }),
    part(taper(0.2, 0.4, 0.62, 0.14, 0.24), BONE, { p: [0, 0.42, -0.05], r: [-0.12, 0, 0.06] }),
    // The crack. It is the first thing it would hide, if it had hands.
    part(tube([[0.02, 0.7, 0.03], [-0.07, 0.54, 0.09], [0.05, 0.4, 0.13], [-0.02, 0.24, 0.2]], 0.03, { sides: 4, steps: 5 }), DARK, { ao: 0 }),
  ]);
  // The ribbon of whoever kept it for luck.
  const ribbon = rig.joint(legs[1].j, 0.52, -0.6, 0.02);
  rig.put(ribbon, [
    part(torus(0.17, 0.07, 8), '#d8363f', { r: [Math.PI / 2 - 0.1, -0.4, 0] }),
    ...SIDES.map((s) => part(slab([[0, 0], [s * 0.34, 0.2], [s * 0.38, -0.12]], 0.09, 0.02), '#ea4b4f', { p: [0.06, 0.02, 0.2], r: [-0.35, 0.2, 0], ao: 0 })),
    part(ico(0.09, 0), '#ea4b4f', { p: [0.06, 0.02, 0.24] }),
  ]);
  const ends = SIDES.map((s) => {
    const j = rig.joint(ribbon, 0.06 + s * 0.05, -0.02, 0.22);
    rig.put(j, [part(taper(0.1, 0.15, 0.46, 0.04, 0.04), '#d8363f', { p: [s * 0.08, -0.22, 0.02], r: [0, 0, s * 0.3], ao: 0 })]);
    return j;
  });
  const step = 1.1;
  return [
    (a) => {
      a.turns = a.stride / (step * 2);
      const w = a.turns * TAU;
      a.sway = Math.sin(w) * a.go;
      const stride = Math.asin(step / 2 / high) * 1.1;
      const snap = ease(Math.min(1, Math.max(0, a.death * 1.9 - 0.25)));
      top.position.x += a.shake;
      top.position.y += a.breath * 0.01 + a.fly * 0.55 - snap * (high - 0.2);
      top.position.z += (a.strike + a.slam) * 0.25 - (a.wind + a.rise) * 0.2 - a.hit * 0.2;
      top.rotation.y += Math.cos(w) * 0.34 * a.go + a.wind * 0.3 - a.strike * 0.35;
      top.rotation.z += Math.sin(w) * 0.1 * a.go - a.wind * 0.12 - a.strike * 0.16;
      top.rotation.x += a.wind * 0.14 - a.strike * 0.3 - a.hit * 0.3 + a.go * 0.08;
      for (const { s, j } of legs) {
        const kick = s > 0 ? 1 : 0;
        // Before a blow it stands on one end; before a leap it does the splits.
        j.rotation.x += s * Math.cos(w) * stride * a.go + kick * (a.wind * 1.25 - a.strike * 1.5) - a.fly * s * 0.7;
        j.rotation.z += s * (a.crouch * 0.62 + a.guard * 0.25 - a.fly * 0.1);
        // Snap.
        j.position.x += s * snap * 0.42;
        j.position.z += s * snap * 0.3;
        j.rotation.z += s * snap * (s > 0 ? 1.08 : 1.12);
        j.rotation.y += s * snap * 0.4;
      }
      // Stiff legs: the top comes down as far as they spread.
      const lean = Math.max(stride * a.go * Math.abs(Math.cos(w)), 0);
      top.position.y -= high * (1 - Math.cos(lean)) + (a.crouch * 0.62 + a.guard * 0.25) * 0.85;
    },
    pose(head, { rest: [-0.12], wind: [-0.2, -0.2], strike: [0.3, 0.2], crouch: [-0.3], fly: [0.2], hit: [-0.4], guard: [0.3], death: [-0.9, 0, 0.5, -0.12, 0.16, 0.15] }), glance(head, { wide: 0.5, jerky: true }),
    swing(ribbon, [0.05, 0, 0.05], 2), ends.map((j, i) => swing(j, [0.2, 0, 0.18], 2.8, i * 1.5)), ends.map((j) => pose(j, { go: [0.5], strike: [0.8], fly: [1.2], wind: [-0.5] })),
    eyes(rig, head, [0.15, 0.02, 0.23], { look: 'sad', r: 0.11, color: '#ffc545', socket: DARK, turn: 0.25, tilt: -0.45 }),
  ];
}, { size: 1, light: 1.4, rough: 0.7 });
