import * as THREE from 'three';
import { ease } from '../kit.js';
import {
  FLAT, SIDES, TAU, above, along, arm, box, cloth, cone, creature, cyl, disc, dodeca, eyes, glance, grade, hull, ico, inStep, lit, loft, march, part, plate, pose, remains, rough, shade, slab, spray, swing, taper, tip, torus, trail, tube, turned,
} from './kit.js';

const SALT = '#fff1ea';
const ROSE = '#e59a8c';
const DEEP = '#a4525a';
const DARK = '#3f1a2c';
const CAP = '#35182f';

/** Crystals of salt are cubes: [x, y, z, size, turn] each. */
const cubes = (list, color = SALT) => list.map(([x, y, z, k, a], i) => part(box(k, k, k), i % 3 === 1 ? '#f7c9bd' : color, { p: [x, y, z], r: [((i * 7) % 5) * 0.09 - 0.15, a, ((i * 3) % 5) * 0.1 - 0.2] }));

/**
 * Three judges who sat so long over one case that they and their bench are one block of salt. Each has put on the black
 * cap, which is worn for one kind of sentence only, and the finger they share has already found somebody.
 */
export const tribune = creature((rig) => {
  const base = rig.joint();
  const stone = grade(shade(ROSE, 0.6), ROSE, 0, 1.1);
  // Left, middle, right: a fat one, a long one with a beard, a thin one.
  const seats = [
    { x: -1.12, top: 0.95, w: 1.12, h: 0.98, d: 0.92, look: 'sad', eye: [0.24, 0.55, 0.15] },
    { x: 0, top: 1.4, w: 1.0, h: 1.42, d: 0.92, look: 'angry', eye: [0.23, 0.84, 0.18] },
    { x: 1.1, top: 0.95, w: 0.84, h: 1.3, d: 0.84, look: 'slit', eye: [0.2, 0.78, 0.17] },
  ].map(({ x, top, w, h, d, look, eye }, i) => {
    const s = i - 1;
    const block = rig.joint(base, x, 0, 0);
    rig.put(block, [
      part(taper(1.08, 1.16, top, 1.5, 1.72), stone, { p: [0, top / 2, 0] }),
      part(box(1.12, 0.2, 0.2), SALT, { p: [0, top, 0.72] }), part(box(1.18, 0.2, 0.2), SALT, { p: [0, 0.1, 0.84] }),
      // Behind they have kept count: one stroke a year, and salt running over the edge.
      part(box(1.12, 0.18, 0.2), SALT, { p: [0, top, -0.7] }),
      ...[[-0.42, 0.42], [-0.16, 0.24], [0.12, 0.5], [0.4, 0.3]].map(([dx, long]) => part(taper(0.2, 0.06, long, 0.13, 0.05), dx < 0 ? SALT : '#f7c9bd', { p: [dx, top - long / 2, -0.8], r: [-0.05, 0, 0] })),
      ...(s ? [0.36] : [0.72, 0.28]).flatMap((y, row) => [...[-0.33, -0.17, -0.01, 0.15].map((dx, n) => [dx, 0, n % 2 ? 0.05 : -0.04]), [-0.09, 0, 1.15]].map(([dx, , turn], n) => part(box(0.065, n === 4 ? 0.72 : 0.36, 0.05), DARK, { p: [dx + (row ? 0.06 : 0), y, -0.86 + y * 0.08], r: [0.08, 0, turn], ao: 0 }))),
      ...cubes(s ? [[s * 0.5, 0.34, 0.86, 0.5, 0.5], [s * 0.62, 0.26, 0.36, 0.36, 1]] : [[0.12, 0.24, 0.98, 0.34, 0.6]]),
    ]);
    const head = rig.joint(block, 0, top + 0.05, -0.2);
    const flat = [-0.16, 0, 0];
    rig.put(head, [
      part(taper(w * 1.05, w * 1.12, 0.3, d * 0.9, d * 1.1), DEEP, { p: [0, 0.02, 0] }),
      part(taper(w * 0.84, w, h, d * 0.82, d), grade('#eebbb0', SALT, -0.1, h * 0.6), { p: [0, h / 2 + 0.06, 0], r: flat }),
      // A frown in two pieces, a nose to look down, and a mouth that has said it.
      ...SIDES.map((k) => part(box(w * 0.54, 0.17, 0.26), SALT, { p: [k * w * 0.25, eye[1] + eye[2] + 0.1, d * 0.38], r: [0.1, 0, k * (i === 1 ? 0.24 : i ? -0.02 : -0.2)] })),
      part(taper(0.15, 0.34, h * 0.42, 0.12, 0.46), SALT, { p: [0, h * 0.46, d * 0.48], r: flat }),
      part(box(w * 0.46, i === 1 ? 0.2 : 0.09, 0.08), DARK, { p: [0, h * 0.19, d * 0.5], ao: 0 }),
      // The black cap: a square of cloth, laid on.
      part(taper(w * 0.7, w * 1.18, 0.2, d * 0.7, d * 1.12), CAP, { p: [0, h + 0.12, -0.14], r: [-0.2, 0, 0], ao: 0.3 }),
      part(taper(w * 0.58, w * 0.72, 0.06, d * 0.58, d * 0.72), '#57284c', { p: [0, h + 0.24, -0.16], r: [-0.2, 0, 0], ao: 0 }),
      part(taper(w * 1.24, w * 1.3, 0.09, d * 1.18, d * 1.24), SALT, { p: [0, h + 0.03, -0.12], r: [-0.2, 0, 0], ao: 0 }),
      ...cubes([[-w * 0.4, h + 0.2, d * 0.2 - 0.14, w * 0.3, 0.5], [w * 0.36, h + 0.24, -d * 0.42 - 0.1, w * 0.36, 1], [w * 0.12, h + 0.26, -d * 0.5 - 0.1, w * 0.2, 0.3], [-w * 0.44, h + 0.22, -d * 0.36 - 0.1, w * 0.2, 0.8]]),
      ...(i === 1 ? [[-0.2, 0.66], [0, 0.95], [0.2, 0.66]].map(([bx, long]) => part(taper(0.24, 0.12, long, 0.2, 0.1), bx ? '#f6cfc5' : SALT, { p: [bx, 0.16 - long / 2, d * 0.6], r: [-0.34, 0, bx * 0.4] })) : []),
    ]);
    return { s, block, head, eye, look, front: d * 0.5 };
  });

  // The two hands belong to all of them.
  const hands = SIDES.map((s) => {
    const { hand } = arm(rig, { s, from: base, shoulder: [1.5, 0.95, -0.2], hand: s > 0 ? [1.3, 1.55, 1.05] : [1.35, 1.2, 0.95], r: [0.34, 0.3, 0.22], color: ROSE, bend: [0.5, 0.05, -0.1] });
    const fold = (x, y) => part(box(0.17, 0.22, 0.36), '#f6cfc5', { p: [x, y, 0.38] });
    rig.put(hand, [
      part(turned([[-0.14, 0.4], [0.08, 0.34]], 6), SALT, { p: [0, 0, -0.16], r: [Math.PI / 2, 0, 0] }),
      part(taper(0.56, 0.5, 0.36, 0.5, 0.5), SALT, { p: [0, 0, 0.16] }),
      // Only one of them points; its other fingers are folded away.
      ...(s > 0 ? [
        part(taper(0.2, 0.26, 0.74, 0.2, 0.26), SALT, { p: [-0.15, 0.09, 0.74], r: [Math.PI / 2, 0, 0] }), part(taper(0.1, 0.2, 0.26, 0.1, 0.2), '#f6cfc5', { p: [-0.15, 0.09, 1.22], r: [Math.PI / 2, 0, 0] }),
        fold(0.05, -0.04), fold(0.23, -0.04),
      ] : [-0.2, 0, 0.2].map((x) => part(box(0.18, 0.2, 0.5), x ? SALT : '#f6cfc5', { p: [x, -0.02, 0.6], r: [0.3, x * 0.7, 0] }))),
      part(box(0.18, 0.18, 0.4), SALT, { p: [-s * 0.34, -0.02, 0.32], r: [0, -s * 0.5, 0] }),
    ]);
    return hand;
  });
  const [open, finger] = hands;
  const crumbs = Array.from({ length: 14 }, (_, i) => {
    const a = i * 0.41 * Math.PI;
    const k = 0.18 + (i % 4) * 0.08;
    return part(box(k, k, k), i % 3 ? '#f2d5cb' : ROSE, { p: [Math.sin(a) * (0.6 + (i % 5) * 0.3), k * 0.4, Math.cos(a) * (0.5 + (i % 3) * 0.35)], r: [0, i, 0.2] });
  });
  return [
    march(rig, { base, w: 3.2, d: 1.7, step: 0.7, rock: 0.06, turn: 0.12, bow: 0.2, jump: 0.3, fall: 'none' }),
    seats.map(({ s, block, head }, i) => [
      pose(head, { rest: [-0.42, s * -0.12], wind: [-0.1, -0.4, -0.12], strike: [0.6, 0.35, 0.1], rise: [-0.25, 0, 0, 0, 0.25], slam: [0.95, 0, 0, 0, -0.1, 0.15], draw: [-0.25, 0, 0, 0, 0.4], loose: [0.6, 0, 0, 0, -0.05], hit: [-0.2, 0, s * -0.2], guard: [0.5, 0, 0, 0, -0.2] }),
      // They confer. They never disagree.
      (a) => { head.rotation.y += (s ? -s * 0.5 * Math.max(0, Math.sin(a.time * 0.9 + s)) : Math.sin(a.time * 0.6) * 0.3) * a.calm; head.position.y += Math.sin(a.time * 1.7 + i * 2) * 0.03 * a.live; },
      inStep(head, [0, 0, 0.06], { lag: i }),
      // In the end the bench comes apart between them.
      (a) => {
        const k = ease(Math.min(1, a.death * 1.5));
        if (s) tip(block, 0, -s * k * 1.3, 1.62, 1.7);
        else tip(block, -k * 1.2, 0, 1.16, 1.7);
        block.position.y += Math.sin(k * Math.PI) * 0.35;
      },
    ]),
    pose(finger, { wind: [-0.5, 1.1, 0.3, 0.85, 0.95, -0.7], strike: [0.25, -0.6, 0, -0.95, -0.35, 0.75], rise: [-1.2, 0, 0, 0.2, 1.9, -0.5], slam: [0.4, 0, 0, 0, -1.15, 0.75], draw: [-1.0, 0.3, 0, 0.55, 1.7, -0.2], loose: [0.1, -0.1, 0, -0.4, 0.2, 0.9], hit: [-0.4, 0, 0, 0.2, 0.2, -0.2], guard: [-0.6, -1.1, 0, -0.5, 0.6, 0], death: [0.2, 0.4, 0, 0.7, -1.3, 0.3] }),
    pose(open, { wind: [0, 0, 0, 0, -0.05, 0.1], strike: [0, 0, 0, -0.1, 0.1, -0.2], rise: [-1.2, 0, 0, -0.2, 2.2, -0.4], slam: [0.3, 0, 0, 0, -0.8, 0.85], draw: [-1.1, -0.4, 0, -0.6, 2.0, -0.2], loose: [0.1, 0.2, 0, 0, 0, 0.5], guard: [-0.6, 1.1, 0, 0.5, 0.8, 0.2], death: [0.2, -0.4, 0, -0.7, -0.95, 0.3] }),
    // You. You. You.
    (a) => { finger.rotation.x -= Math.max(0, Math.sin(a.time * 3.4)) * 0.25 * a.calm; finger.position.z += Math.sin(a.time * 3.4) * 0.05 * a.calm; },
    above(finger, [-0.15, 0, 0.9], 0.24), above(finger, [0, 0, -0.2], 0.4), above(open, [0, 0, 0.6], 0.24), above(open, [0, 0, -0.2], 0.4),
    seats.map(({ head, eye: [x, y, r], look, front }) => eyes(rig, head, [x, y, front - 0.1 * y + 0.03], { look, r, color: '#ffad35', socket: DARK, turn: 0.08, tilt: -0.16 })),
    remains(rig, crumbs, { from: 0.25, till: 0.7 }),
  ];
}, { size: 1, light: 1.3, rough: 0.6, throws: { tint: '#ffd9cc', spark: '#fff1ea', size: 1.1, trail: 1, mouth: [2.2, 1.2] } });

const BRASS = '#edb04a';
const WOOL = '#3f7fae';

/** The blindfold was new once. It walks on its two pans, and whichever comes down on you was the heavier. */
export const peekingScales = creature((rig) => {
  const [reach, high] = [0.88, 1.42];
  const beam = rig.joint(null, 0, high, 0);
  const pans = SIDES.map((s) => rig.joint(null, s * reach, 0, 0));
  const metal = grade(shade(BRASS, 0.7), shade(BRASS, 1.1), -0.3, 0.3);
  rig.put(beam, [
    part(tube([[-reach, 0, 0], [-0.5, 0.16, 0], [0, 0.1, 0], [0.5, 0.16, 0], [reach, 0, 0]], (t) => 0.075 + 0.05 * Math.sin(t * Math.PI), { sides: 6, steps: 10 }), metal),
    ...SIDES.flatMap((s) => [part(torus(0.11, 0.045, 7), BRASS, { p: [s * reach, -0.04, 0] }), part(ico(0.09, 0), shade(BRASS, 1.15), { p: [s * (reach + 0.1), 0.08, 0] })]),
  ]);
  // The needle, always a little to one side.
  const needle = rig.joint(beam, 0, 0.3, -0.24);
  rig.put(needle, [part(slab([[-0.1, 0], [0.1, 0], [0.06, 0.5], [0.17, 0.5], [0, 0.88], [-0.17, 0.5], [-0.06, 0.5]], 0.1, 0.02), SALT)]);
  // A face like a coin, turned up to the sky it answers to.
  const head = rig.joint(beam, 0, 0.12, 0.1);
  rig.put(head, [
    part(turned([[-0.2, 0.4], [-0.1, 0.55], [0.06, 0.52], [0.2, 0.36], [0.26, 0.16]], 12), metal, { r: [Math.PI / 2, 0, 0], s: [1, 1, 1.1] }),
    part(taper(0.1, 0.19, 0.34, 0.1, 0.2), shade(BRASS, 1.15), { p: [0, -0.06, 0.3], r: [-0.12, 0, 0] }),
    part(tube([[-0.21, -0.3, 0.2], [-0.02, -0.38, 0.22], [0.2, -0.29, 0.2], [0.26, -0.22, 0.17]], 0.04, { sides: 4, steps: 5 }), DARK, { ao: 0 }),
    // Slipped: it covers one eye and the forehead over the other.
    part(cloth((u, v) => {
      const x = (u - 0.5) * 1.16;
      return [x, 0.33 - x * 0.42 - v * 0.27, 0.07 + 0.3 * Math.sqrt(Math.max(0, 1 - (x / 0.62) ** 2)) + (v > 0.2 && v < 0.8 ? 0.03 : 0)];
    }, 7, 3), WOOL, { ao: 0 }),
    part(ico(0.13, 0), shade(WOOL, 1.15), { p: [-0.56, 0.52, -0.05] }),
  ]);
  const ends = SIDES.map((s) => {
    const a = rig.joint(head, -0.58 + s * 0.05, 0.54, -0.1);
    const b = rig.joint(a, s * 0.08, -0.04, -0.3);
    for (const [j, w] of [[a, 0.13], [b, 0.17]]) rig.put(j, [part(taper(w, w + 0.03, 0.32, 0.04, 0.04), WOOL, { p: [s * 0.04, -0.02, -0.15], r: [Math.PI / 2 - 0.1, 0, 0], ao: 0 })]);
    return [a, b];
  });
  pans.forEach((pan, i) => {
    const s = SIDES[i];
    rig.put(pan, [
      part(turned([[0.02, 0.2], [0.06, 0.34], [0.2, 0.46], [0.24, 0.47]], 10), metal),
      part(torus(0.46, 0.04, 10), shade(BRASS, 1.2), { p: [0, 0.23, 0], r: [Math.PI / 2, 0, 0] }),
      part(plate(disc(0.42, 10), 0.02), '#7a4a24', { p: [0, 0.225, 0], r: FLAT, ao: 0 }),
      ...(s < 0
        ? [part(rough(cone(0.36, 0.4, 8), 0.02, 3), SALT, { p: [0, 0.4, 0] }), ...cubes([[0.12, 0.42, 0.18, 0.15, 0.4], [-0.14, 0.38, 0.12, 0.12, 1]])]
        : [[-0.12, 0.04, 0.17], [0.16, -0.1, 0.13], [0.12, 0.18, 0.1]].flatMap(([x, z, r]) => [part(cyl(r * 0.9, r, r * 1.7, 7), '#55607a', { p: [x, 0.23 + r * 0.85, z] }), part(ico(r * 0.45, 0), '#7f8cab', { p: [x, 0.23 + r * 2, z] })])),
    ]);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + (s > 0 ? 0 : Math.PI);
      rig.span(beam, [s * reach, -0.1, 0], pan, [Math.sin(a) * 0.45, 0.23, Math.cos(a) * 0.45], 0.026, 0.026, '#c98a3a', { seg: 4 });
    }
  });
  const step = 0.8;
  return [
    (a) => {
      a.turns = a.stride / step;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const down = ease(Math.min(1, a.death * 1.6));
      const up = SIDES.map((s, i) => {
        const t = a.turns / 2 + (s > 0 ? 0.5 : 0);
        const k = t - Math.floor(t);
        const swinging = k > 0.5;
        const [ahead, lift] = swinging ? [step * (ease((k - 0.5) * 2) - 0.5), Math.sin((k - 0.5) * TAU)] : [step * (0.5 - k * 2), 0];
        const right = s > 0 ? 1 : 0;
        const pan = pans[i];
        const y = lift * 0.38 * a.go + (right ? (a.wind + a.rise) * 1.05 + a.strike * 0.12 + a.draw * 1.0 : a.loose * 0.95) + Math.max(0, Math.sin(a.time * 1.6) * s) * 0.12 * a.calm + a.fly * 0.3;
        pan.position.x += a.shake + s * down * 0.25;
        pan.position.z += ahead * a.go + (right ? a.strike * 1.15 + a.slam * 0.9 - (a.wind + a.rise) * 0.5 : -a.strike * 0.25) - a.hit * 0.15 + down * s * 0.2;
        pan.position.y += y;
        tip(pan, 0, -s * down * 0.6, 0.8, 0.8);
        return [y, pan.position.z];
      });
      const [[l, zl], [r, zr]] = up;
      beam.position.x += a.shake;
      beam.position.y += (l + r) / 2 - down * 1.16 - a.guard * 0.1;
      beam.position.z += (zl + zr) / 2;
      beam.rotation.z += Math.atan2(r - l, reach * 2) * a.live + down * 0.12;
      beam.rotation.y -= Math.atan2(zr - zl, reach * 2) * a.live - down * 0.3;
      // Whatever the beam does, the face stays level, as faces of justice should.
      head.rotation.z -= beam.rotation.z * 0.7;
      head.rotation.y -= beam.rotation.y * 0.8;
      for (const [end] of ends) end.rotation.x += down * 1.6;
      needle.rotation.z -= beam.rotation.z * 1.6 + 0.16;
      head.rotation.x += -0.72 - (a.wind + a.rise + a.draw) * 0.2 + (a.strike + a.slam + a.loose) * 0.45 - a.hit * 0.3 + a.guard * 0.4 - down * 0.8;
    },
    glance(head, { wide: 0.3, speed: 0.6 }),
    ends.map((e, i) => trail(e, { sway: [0.15, 0.2, 0], speed: 2.6 + i * 0.4, drag: 0.25, whip: [0.5, 0, 0] })),
    eyes(rig, peep(rig, head), [0, 0, 0], { look: 'round', one: true, r: 0.14, color: '#ff9d2e', socket: DARK, tilt: -0.1 }),
    remains(rig, [part(rough(cone(0.62, 0.2, 9), 0.03, 4), '#dfc3b8', { p: [0, 0.09, 0] })], { at: [-1.25, 0.1], from: 0.25, till: 0.7 }),
  ];
}, { size: 1, light: 1.4, rough: 0.5, metal: 0.25 });
/** The eye that should not be looking. */
function peep(rig, head) {
  return rig.joint(head, -0.23, 0.06, 0.27);
}

const SCALES = '#3fb8a2';
const STRIPE = '#155a74';
const PALE = '#f1f4ea';
const FIN = '#f4e58a';
const TIN = '#2f6c9c';
const RIM = '#d9e4e6';
const skin = grade(PALE, SCALES, -0.02, 0.17);

/** They were sworn in, packed in and forgotten. All are looking at you, but for one, who went in the wrong way round. */
export const pickledJury = creature((rig) => {
  const base = rig.joint();
  const round = (w, d, c) => [[-w + c, -d], [-w, -d + c], [-w, d - c], [-w + c, d], [w - c, d], [w, d - c], [w, -d + c], [w - c, -d]];
  const wall = (k0, k1, y0, y1, color, more) => part(loft([[k0, y0], [k1, y1]].map(([k, y]) => round(0.98 * k, 0.72 * k, 0.2).map(([x, z]) => [x, y, z]))), color, more);
  rig.put(base, [
    wall(0.96, 1, 0.03, 0.44, TIN, { ao: 0.35 }), wall(1.02, 1.02, 0.16, 0.32, '#fff0d6', { ao: 0 }),
    wall(1.05, 1.05, 0.43, 0.52, RIM, { ao: 0 }), wall(1.0, 1.0, 0, 0.06, RIM, { ao: 0 }),
    part(plate(round(0.94, 0.68, 0.18), 0.02), '#1d4650', { p: [0, 0.525, 0], r: FLAT, ao: 0 }),
  ]);
  const [stripe, pale] = [STRIPE, PALE].map((c) => new THREE.Color(c));
  const fork = [[0, 0], [-0.24, 0.34], [0, 0.22], [0.24, 0.34]];
  // Side by side, noses over the edge.
  const fish = [[-0.72, 0.92, -0.16], [-0.37, 1, -0.07], [0, 1.22, 0], [0.38, 1, 0.07]].map(([x, k, turn], i) => {
    const j = rig.joint(base, x, 0.5, 0.18);
    const boss = i === 2;
    const at = (p) => p.map((n) => n * k);
    rig.put(j, [
      part(hull([[-0.75, 0.02, 0.08, 0.06], [-0.4, 0.06, 0.15, 0.13], [0, 0.1, 0.18, 0.19], [0.3, 0.12, 0.2, 0.21], [0.52, 0.1, 0.16, 0.16], [0.62, 0.09, 0.11, 0.11]], 8), (px, py) => skin(px, py), { s: k }),
      ...[[-0.52, 0.045, 0.125, 0.11], [-0.24, 0.078, 0.166, 0.156], [0.04, 0.1, 0.188, 0.197]].map(([z, y, w, h]) => part(hull([[z, y, w + 0.012, h + 0.012], [z + 0.13, y + 0.01, w + 0.024, h + 0.022]], 8), (px, py) => (py > 0.08 * k ? stripe : pale), { s: k, ao: 0 })),
      part(torus(0.105 * k, 0.045 * k, 8), PALE, { p: at([0, 0.09, 0.63]) }),
      part(plate(disc(0.09 * k, 8), 0.04), DARK, { p: at([0, 0.09, 0.65]), ao: 0 }),
      part(slab([[-0.3, 0], [0.1, 0], [-0.1, 0.13], [-0.3, 0.1]].map(at), 0.05, 0.012), STRIPE, { p: at([0, 0.25, -0.04]), r: [0, -Math.PI / 2, 0], ao: 0 }),
      part(slab(fork.map(at), 0.05, 0.012), FIN, { p: at([0, 0.06, -0.62]), r: [-Math.PI / 2, (i % 2 ? -1 : 1) * 0.45, 0], ao: 0 }),
      ...(boss ? [] : SIDES.flatMap((s) => [part(dodeca(0.135 * k), '#fffbe9', { p: at([s * 0.14, 0.27, 0.32]) }), part(ico(0.075 * k, 0), DARK, { p: at([s * 0.15, 0.345, 0.385]), ao: 0 })])),
    ]);
    return { j, i, turn };
  });
  const foreman = fish[2].j;
  const tail = rig.joint(base, 0.74, 0.52, 0.42);
  rig.put(tail, [
    part(hull([[-0.95, 0.04, 0.16, 0.13], [-0.4, 0.06, 0.16, 0.14], [0, 0.05, 0.09, 0.09], [0.14, 0.05, 0.05, 0.06]], 6), (px, py) => skin(px, py)),
    ...[-0.62, -0.3].map((z) => part(hull([[z, 0.05, 0.172, 0.148], [z + 0.13, 0.055, 0.172, 0.15]], 7), (px, py) => (py > 0.05 ? stripe : pale), { ao: 0 })),
    part(slab(fork.map(([x, y]) => [x * 1.2, y * 1.25]), 0.07, 0.02), FIN, { p: [0, 0.07, 0.08], r: [Math.PI / 2, 0.35, 0], ao: 0 }),
  ]);
  // What stirs in the brine before they come up.
  const stir = rig.joint(base, 0, 0.54, 0);
  rig.shine(stir, [lit(plate(round(0.8, 0.54, 0.16), 0.02), '#175f60', { r: FLAT }), lit(plate(round(0.5, 0.32, 0.12), 0.02), '#48b8a8', { p: [0, 0.012, 0], r: FLAT })]);
  // The lid, rolled back by the key that is still in it. Built shut.
  const stops = [-0.72, -0.42, -0.14, 0.14, 0.42, 0.7];
  const lid = stops.reduce((list, z, i) => [...list, rig.joint(list[i - 1] ?? base, 0, i ? 0 : 0.56, z - (stops[i - 1] ?? 0))], []);
  const sheet = (w, y0, y1) => loft(stops.map((z) => [[-w, y0, z], [w, y0, z], [w, y1, z], [-w, y1, z]]));
  rig.soft(base, [part(sheet(0.97, 0.57, 0.6), RIM, { ao: 0 }), part(sheet(0.7, 0.545, 0.62), '#fff0d6', { ao: 0 }), part(sheet(0.42, 0.535, 0.63), TIN, { ao: 0 })], along(2, lid, stops));
  const key = rig.joint(lid.at(-1));
  rig.put(key, [part(cyl(0.05, 0.05, 2.5, 6), '#f0b64c', { r: [0, 0, Math.PI / 2] }), part(torus(0.17, 0.05, 7), '#f0b64c', { p: [1.38, 0, 0], r: [Math.PI / 2, 0, 0] })]);
  const drops = Array.from({ length: 9 }, (_, i) => part(ico(0.07 + (i % 3) * 0.02, 0), i % 2 ? '#bfeaf0' : '#7fd0dc', { p: [Math.sin(i * 0.7) * (0.5 + (i % 3) * 0.2), (i % 4) * 0.14, Math.cos(i * 0.7) * (0.4 + (i % 3) * 0.2)], ao: 0 }));
  return [
    march(rig, { base, w: 2, d: 1.48, step: 0.5, rock: 0.15, turn: 0.26, bow: 0.3, jump: 0.3, fall: 'none' }),
    (a) => { base.position.y += a.rise * 0.55; },
    fish.map(({ j, i, turn }) => [
      // Up with the heads, then all of them at once.
      pose(j, { rest: [-0.22, turn], draw: [0.3, 0, 0, 0, -0.4, -0.2], loose: [-1.05, turn, 0, 0, 0.7 + (i % 3) * 0.24, 0.05, 0.2], rise: [-0.6, 0, 0, 0, 0.25], slam: [0.3, 0, 0, 0, 0, 0.2], hit: [0, 0, 0, 0, -0.1, -0.35], guard: [0.1, 0, 0, 0, -0.1, -0.35], death: [0.22, -turn, 0, 0, -0.32, -0.36, -0.45] }),
      (a) => { j.rotation.x -= Math.max(0, Math.sin(a.time * 2.2 + i * 1.9)) * 0.22 * a.calm; j.rotation.y += Math.sin(a.time * 1.3 + i * 2.3) * 0.1 * a.live; },
      inStep(j, [0.14], { lag: i, twice: true }),
    ]),
    pose(tail, { rest: [-0.5], draw: [0.4, 0, 0, 0, -0.36, -0.3], loose: [-0.5, 0, 0, 0, 0.35], death: [0.5, 0, 0, 0, -0.35, -0.42, -0.4] }), swing(tail, [0.12, 0.35, 0], 5),
    (a) => stir.scale.setScalar(Math.max(0.001, a.draw * (0.9 + Math.sin(a.time * 9) * 0.1))),
    // Rolled up while it lives. When it is over, the case is closed.
    (a) => {
      const open = 1 - ease(Math.min(1, Math.max(0, a.death * 1.7 - 0.15)));
      lid.slice(0, 5).forEach((j, i) => { j.rotation.x -= [1.15, 1.35, 1.5, 1.6, 1.7][i] * open; });
      lid[0].rotation.x -= (a.tense * 0.45 - a.burst * 0.25 + Math.sin(a.time * 2) * 0.04 * a.live) * open;
      key.rotation.x += (a.time * 0.8 + a.draw * 4) * a.live;
    },
    eyes(rig, foreman, [0.17, 0.33, 0.44], { look: 'round', r: 0.155, color: '#ffc23e', socket: DARK, turn: 0.3, tilt: -0.75 }),
    spray(rig, drops, { at: [0, 0.8, 0.8], to: [0, 0.3, 0.5] }),
  ];
}, { size: 1, light: 1.3, rough: 0.5, metal: 0.12, throws: { tint: '#7fd8e4', spark: '#e6fbff', size: 0.95, trail: 2, mouth: [0.9, 0.9], lands: 'splash' } });
