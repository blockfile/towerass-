import { ease } from '../kit.js';
import {
  SIDES, TAU, arm, belly, box, cone, creature, disc, eyes, flight, glance, grade, hull, ico, lit, loft, octa, part, plate, pose, remains, rough, shade, slab, spray, swing, taper, torus, trail, tube, turned, wingPair,
} from './kit.js';

const GOLD = '#f2b83c';
const SNOW = '#f6f9ff';
const ROCK = '#414a8f';
const HAIR = '#1e1844';
const SKIN = '#dcd3fa';
const ICE = '#a9ecff';
const RED = '#d8403f';

const clamp = (k) => Math.min(1, Math.max(0, k));
/** One colour, for a part that has several. */
const plain = (c) => grade(c, c, 0, 1)(0, 0);
const flat = [-Math.PI / 2, 0, 0];
const flake = (r, deep = 0.4) => Array.from({ length: 12 }, (_, i) => { const w = i % 2 ? r * deep : r; return [Math.sin((i / 12) * TAU) * w, Math.cos((i / 12) * TAU) * w]; });

/**
 * The year stopped when it came to her, because she took hold of its wheel and has not let go since. Her gown is a
 * mountain; people live on the hem and have never seen a spring.
 */
export const winterQueen = creature((rig) => {
  const base = rig.joint();
  rig.stay.push(base);

  // ---------------------------------------------------------------- the mountain
  const gown = rig.joint(base);
  const slope = [[2.08, 0.2], [1.86, 0.25], [1.52, 0.42], [1.12, 0.64], [0.72, 0.9], [0.34, 1.16], [0.02, 1.38]];
  const crag = (t, y) => (Math.sin(t * 7 + 0.6) * 0.6 + Math.sin(t * 4 + y * 3) * 0.4) * (2.1 - y) * 0.075;
  /** A point of the gown: `t` round it from the front, `y` up. It is longer behind. */
  const at = (t, y, out = 0) => {
    const i = Math.max(1, slope.findIndex(([h]) => h <= y));
    const [[y0, r0], [y1, r1]] = [slope[i - 1], slope[i]];
    const low = (2.08 - y) / 2.08;
    const r = (r0 + ((r1 - r0) * (y0 - y)) / (y0 - y1)) * (1 + crag(t, y)) + out;
    return [Math.sin(t) * r, y, Math.cos(t) * r * (1 + Math.max(0, -Math.cos(t)) * 0.32 * low * low)];
  };
  rig.put(gown, [
    part(loft(slope.map(([y]) => Array.from({ length: 32 }, (_, i) => at((i / 32) * TAU, y))), false), (x, y, z) => {
      const t = Math.atan2(x, z);
      return crag(t, y) < -0.02 && y > 0.2 && y < 1.75 ? plain(ROCK) : grade('#c9d8fb', SNOW, 0.05, 0.7)(x, y, z);
    }, { ao: 0.1 }),
    // A waterfall that did not get to the bottom in time.
    part(tube([[0, 1.95, 0.27], [0.02, 1.4, 0.55], [-0.04, 0.9, 0.86], [0.03, 0.45, 1.16], [0, 0.1, 1.42]], (t) => 0.09 + t * 0.15, { sides: 6, steps: 9, squash: 0.4 }), grade('#5cc6ea', '#d8f7ff', 0, 1.9), { ao: 0 }),
    ...[-0.22, -0.08, 0.07, 0.2].map((x, i) => part(cone(0.06, 0.34 + (i % 2) * 0.16, 4), '#d8f7ff', { p: [x, 0.24, 1.42 - Math.abs(x) * 0.2], r: [Math.PI, 0, 0], ao: 0 })),
    // The woods.
    ...[[0.5, 0.86, 1], [0.8, 0.5, 1.25], [1.15, 0.84, 0.95], [1.5, 0.36, 1.3], [1.95, 0.7, 1.1], [2.4, 0.3, 1.3], [2.75, 0.8, 1], [3.3, 0.45, 1.3], [3.75, 0.9, 1], [4.05, 0.35, 1.25], [4.45, 0.72, 1.1], [4.8, 0.3, 1.3], [5.15, 0.85, 1], [5.5, 0.46, 1.25], [5.85, 0.95, 0.85], [1.3, 1.2, 0.75], [4.7, 1.22, 0.75]].flatMap(([t, y, k]) => {
      const [x, h, z] = at(t, y, 0.02);
      return [part(cone(0.17 * k, 0.36 * k, 5), '#1f6b5e', { p: [x, h + 0.14 * k, z], ao: 0.2 }), part(cone(0.12 * k, 0.3 * k, 5), '#2f8a72', { p: [x, h + 0.34 * k, z], ao: 0 }), part(cone(0.065 * k, 0.16 * k, 5), SNOW, { p: [x, h + 0.47 * k, z], ao: 0 })];
    }),
  ]);
  const village = rig.joint(base);
  rig.put(village, [[0.42, 0.3, 0.3, 1.1], [0.72, 0.16, -0.2, 0.95], [-0.62, 0.22, 0.2, 1.05]].flatMap(([t, y, turn, k]) => {
    const [x, h, z] = at(t, y, 0.02);
    const r = [0, t + turn, 0];
    return [
      part(box(0.24 * k, 0.2 * k, 0.2 * k), '#8a4b3a', { p: [x, h + 0.08 * k, z], r, ao: 0 }), part(taper(0.03, 0.34 * k, 0.17 * k, 0.24 * k, 0.3 * k), '#e5483f', { p: [x, h + 0.26 * k, z], r, ao: 0 }),
      part(plate([[-0.07, -0.05], [0.07, -0.05], [0.07, 0.06], [-0.07, 0.06]], 0.02), '#ffd45e', { p: [x + Math.sin(t + turn) * 0.105 * k, h + 0.08 * k, z + Math.cos(t + turn) * 0.105 * k], r, ao: 0 }),
    ];
  }));

  // ---------------------------------------------------------------- herself
  const chest = rig.joint(base, 0, 2.0, 0);
  rig.put(chest, [
    part(turned([[-0.04, 0.22], [0.08, 0.19], [0.3, 0.25], [0.5, 0.31], [0.66, 0.27], [0.76, 0.12], [0.94, 0.1]], 10), (x, y) => (y > 0.72 ? plain(SKIN) : grade('#3a2a86', '#4a55c9', 0, 0.6)(x, y)), { s: [1.12, 1, 0.82], ao: 0.1 }),
    part(torus(0.215, 0.05, 10), GOLD, { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0], s: [1.12, 0.9, 1], ao: 0 }),
    part(octa(0.1), ICE, { p: [0, 0.03, 0.22], ao: 0 }),
    // A stole of the dusk at four in the afternoon.
    part(rough(torus(0.33, 0.13, 11), 0.05, 4), '#7a62de', { p: [0, 0.66, -0.02], r: [Math.PI / 2 + 0.12, 0, 0], s: [1.2, 0.95, 0.8], ao: 0.1 }),
    ...SIDES.map((s) => part(rough(taper(0.2, 0.06, 0.52, 0.12, 0.06), 0.03, 2), '#9c87f2', { p: [s * 0.14, 0.4, 0.29], r: [0.06, 0, s * 0.16], ao: 0 })),
  ]);
  const head = rig.joint(chest, 0, 1.12, 0.05);
  rig.put(head, [
    part(ico(0.29, 1), SKIN, { s: [0.9, 1.05, 0.92], ao: 0.08 }), part(cone(0.05, 0.14, 4), '#c4b6f2', { p: [0, -0.03, 0.27], r: [0.5, 0, 0], ao: 0 }),
    part(plate([[-0.07, 0.015], [0, 0.03], [0.07, 0.015], [0, -0.03]], 0.02), '#5a4fc4', { p: [0, -0.145, 0.25], r: [0.15, 0, 0], ao: 0 }),
    part(rough(ico(0.34, 1), 0.02, 3), HAIR, { p: [0, 0.07, -0.09], s: [1, 0.98, 0.92], ao: 0 }),
    ...SIDES.map((s) => part(tube([[s * 0.1, 0.32, 0.17], [s * 0.29, 0.14, 0.17], [s * 0.32, -0.2, 0.12], [s * 0.36, -0.56, 0.16]], (t) => 0.1 - t * 0.05, { sides: 5, steps: 6, squash: 0.7 }), HAIR, { ao: 0 })),
    part(torus(0.29, 0.055, 11), GOLD, { p: [0, 0.23, -0.05], r: [Math.PI / 2 - 0.12, 0, 0], ao: 0 }),
    ...[0.52, 1.57, 2.62, 3.67, 4.71, 5.76].map((t, i) => part(cone(0.06, 0.34 + (i % 2) * 0.1, 4), '#f4fcff', { p: [Math.sin(t) * 0.36, 0.4, Math.cos(t) * 0.36 - 0.05], r: [Math.cos(t) * 0.45, 0, -Math.sin(t) * 0.45], ao: 0 })),
  ]);
  const frost = rig.joint(head, 0, 0.23, -0.05);
  const spike = (t, h, w) => { const r = 0.3 + h * 0.17; return [cone(w, h, 4), { p: [Math.sin(t) * r, h * 0.45, Math.cos(t) * r], r: [Math.cos(t) * 0.36, 0, -Math.sin(t) * 0.36], ao: 0 }]; };
  rig.put(frost, [1.05, 3.14, 5.24].map((t) => { const [g, how] = spike(t, 0.66, 0.085); return part(g, '#8fdcf7', how); }));
  rig.shine(frost, [0, 2.09, 4.19].map((t, i) => { const [g, how] = spike(t, i ? 0.5 : 0.8, 0.06); return lit(g, ICE, how); }));
  // Hair like the longest night of the year, with the frost in it.
  const locks = [[0, 0.12, -0.32], [0, -0.56, -0.5], [0, -1.16, -0.86]];
  const hair = locks.reduce((all, p, i) => [...all, rig.joint(all[i - 1] ?? head, ...p.map((n, k) => n - (locks[i - 1]?.[k] ?? 0)))], []);
  const mane = (g, c) => rig.soft(head, [part(g, c, { ao: 0 })], (x, y) => { const k = clamp((0.12 - y) / 1.28) * 2; const i = Math.min(1, Math.floor(k)); return [[hair[i], 1 - k + i], [hair[i + 1], k - i]]; });
  mane(tube([[0, 0.2, -0.26], [0, -0.2, -0.42], [0, -0.7, -0.6], [0, -1.2, -0.94], [0, -1.5, -1.2]], (t) => 0.3 * Math.sin(0.75 + t * 2.25) + 0.02, { sides: 7, steps: 9, squash: 0.6 }), HAIR);
  for (const x of [-0.14, 0.02, 0.17]) mane(tube([[x * 0.6, 0.26, -0.42], [x * 1.2, -0.2, -0.6], [x * 1.3, -0.7, -0.76], [x * 0.7, -1.2, -1.06]], (t) => 0.045 - t * 0.02, { sides: 4, steps: 7 }), '#8f8be8');

  // ---------------------------------------------------------------- the wheel of the year
  const R = 1.32;
  const rim = rig.joint(base, 0, 3.1, 0);
  const wheel = rig.joint(rim);
  const HELD = -1.36;
  const quarter = (i) => Math.PI / 4 + (i * Math.PI) / 2;
  const seasons = ['#ff9fc4', '#e07a2c', '#6cbf4a', '#e9f4ff'];
  rig.put(wheel, [
    ...seasons.map((c, i) => part(tube(Array.from({ length: 6 }, (_, k) => { const t = quarter(i) + (k / 5 - 0.5) * (Math.PI / 2); return [Math.sin(t) * R, 0, Math.cos(t) * R]; }), 0.11, { sides: 5, steps: 7 }), c, { ao: 0 })),
    part(torus(R + 0.1, 0.055, 26), GOLD, { r: [Math.PI / 2, 0, 0], ao: 0 }), part(torus(R - 0.1, 0.045, 26), GOLD, { r: [Math.PI / 2, 0, 0], ao: 0 }),
    // Twelve pegs for twelve months, and a stud between two seasons.
    ...Array.from({ length: 12 }, (_, i) => { const t = ((i + 0.5) / 12) * TAU; return part(cone(0.055, 0.22, 4), GOLD, { p: [Math.sin(t) * (R + 0.2), 0, Math.cos(t) * (R + 0.2)], r: [Math.PI / 2, 0, -t], ao: 0 }); }),
    ...[0, 1, 2, 3].map((i) => part(octa(0.15), '#ffe08a', { p: [Math.sin(i * Math.PI / 2) * R, 0.05, Math.cos(i * Math.PI / 2) * R], ao: 0 })),
  ]);
  const plant = (i, parts) => { const j = rig.joint(wheel, Math.sin(quarter(i)) * R, 0.06, Math.cos(quarter(i)) * R); rig.put(j, [part(rough(ico(0.24, 0), 0.02, i), shade(seasons[i], 0.9), { s: [1.1, 0.4, 1.1], ao: 0 }), ...parts]); return j; };
  const trunk = (c, h = 0.5) => part(tube([[0, 0, 0], [0.04, h * 0.5, 0], [0, h, 0.02]], (t) => 0.075 - t * 0.03, { sides: 5, steps: 3 }), c, { ao: 0 });
  const puff = (r, c, p, s = [1, 1, 1], i = 0) => part(rough(ico(r, 1), r * 0.12, i), c, { p, s, ao: 0.15 });
  const trees = [
    plant(0, [trunk('#6a3f4a'), puff(0.29, '#ff9fc4', [0, 0.62, 0], [1.1, 0.85, 1.1], 1), part(rough(ico(0.2, 0), 0.03, 2), '#ffd0e2', { p: [0.2, 0.5, 0.12], ao: 0 }), part(rough(ico(0.18, 0), 0.03, 3), '#ff7fae', { p: [-0.2, 0.52, -0.06], ao: 0 }), part(rough(ico(0.15, 0), 0.03, 4), '#ffe6f0', { p: [0.02, 0.84, 0.08], ao: 0 })]),
    plant(1, [trunk('#5a3428', 0.4), puff(0.28, '#f08a2c', [0, 0.66, 0], [0.9, 1.35, 0.9], 5), part(rough(ico(0.18, 0), 0.03, 6), '#d8402c', { p: [0.16, 0.44, 0.1], ao: 0 }), part(rough(ico(0.16, 0), 0.03, 7), '#ffc23c', { p: [-0.12, 0.78, 0.14], ao: 0 })]),
    plant(2, [trunk('#6a4a2c', 0.4), puff(0.36, '#3fa84a', [0, 0.62, 0], [1.05, 0.95, 1.05], 8), ...[[0.2, 0.6, 0.27], [-0.22, 0.7, 0.2], [0.02, 0.9, 0.17], [-0.05, 0.48, 0.35], [0.3, 0.7, -0.12], [-0.1, 0.72, -0.32]].map((p) => part(octa(0.065), '#ff4a3c', { p, ao: 0 }))]),
    // The one she likes.
    plant(3, [trunk('#9fd6fa', 0.55), ...[[0.34, 0.86, 0.05], [-0.36, 0.8, 0.08], [0.06, 1.02, -0.12], [0.1, 0.74, 0.34], [-0.1, 0.78, -0.34]].flatMap(([x, y, z], i) => [part(tube([[0, 0.24 + i * 0.05, 0], [x * 0.6, 0.42 + i * 0.03, z * 0.6], [x, y, z]], (t) => 0.05 - t * 0.032, { sides: 4, steps: 3 }), '#9fd6fa', { ao: 0 }), part(tube([[x * 0.6, 0.42 + i * 0.03, z * 0.6], [x * 1.1 + z * 0.4, y * 0.78, z * 1.1 - x * 0.4]], 0.022, { sides: 3, steps: 1 }), '#6fb8ee', { ao: 0 })])]),
  ];
  const bud = rig.joint(trees[3], 0, 0.5, 0);
  rig.hidden.add(bud.userData.bone);
  rig.put(bud, [[0.28, 0.3, 0.05, 0.19], [-0.3, 0.26, 0.08, 0.2], [0.02, 0.44, -0.1, 0.22], [0.1, 0.2, 0.3, 0.18], [-0.08, 0.24, -0.3, 0.19]].map(([x, y, z, r], i) => part(rough(ico(r, 0), 0.03, i), i % 2 ? '#b4e07a' : '#8fd45c', { p: [x, y, z], ao: 0 })));

  // ---------------------------------------------------------------- her hands
  let left;
  rig.late.push((a) => {
    // The left one is wherever the rim is, as long as she holds it.
    const t = HELD + wheel.rotation.y;
    const p = left.hand.position.clone().set(Math.sin(t) * (R - 0.02), 0.06, Math.cos(t) * (R - 0.02)).applyEuler(rim.rotation).add(rim.position).sub(chest.position).applyQuaternion(chest.quaternion.clone().invert());
    left.hand.position.lerp(p, a.hold);
  });
  const sleeve = (j, down, s) => rig.put(j, [part(slab([[-0.17, 0.06], [0.17, 0.06], [0.1, -down * 0.7], [0, -down], [-0.12, -down * 0.6]], 0.1, 0.02), '#4a55c9', { p: [0, 0.02, 0], r: [0, s * 0.9, 0], ao: 0 }), part(plate([[-0.1, 0.0], [0.1, 0.0], [0.05, -down * 0.64], [0, -down * 0.84], [-0.06, -down * 0.54]], 0.13), '#cfe3ff', { p: [0, 0.02, 0], r: [0, s * 0.9, 0], ao: 0 })]);
  const glove = (j) => rig.put(j, [part(ico(0.115, 0), SKIN, { ao: 0 }), ...[-1, 0, 1].map((f) => part(tube([[f * 0.05, 0.02, 0.04], [f * 0.07, 0.03, 0.17], [f * 0.06, -0.07, 0.22]], 0.034, { sides: 4, steps: 2 }), SKIN, { ao: 0 })), part(rough(ico(0.15, 0), 0.03, 2), SNOW, { p: [0, -0.04, -0.12], s: [1, 1, 0.7], ao: 0 })]);
  left = arm(rig, { s: -1, from: chest, shoulder: [0.32, 0.62, 0], hand: [0.8, 0.5, 0.45], r: [0.14, 0.12, 0.085], color: '#4a55c9', bend: [0.16, -0.24, -0.05] });
  const right = arm(rig, { s: 1, from: chest, shoulder: [0.32, 0.62, 0], hand: [0.8, 0.26, 0.55], r: [0.14, 0.12, 0.085], color: '#4a55c9', bend: [0.2, -0.16, -0.12] });
  for (const { s, hand, elbow } of [left, right]) { glove(hand); sleeve(elbow, 0.75, s); }
  // The hand of the year: it points at whatever is to stop next.
  const staff = rig.joint(right.hand, 0, 0, 0.04);
  rig.put(staff, [
    part(tube([[0, 0, -0.62], [0, 0, 0.1], [0, 0, 0.92]], 0.045, { sides: 6, steps: 3 }), GOLD, { ao: 0 }), part(torus(0.13, 0.04, 9), GOLD, { p: [0, 0, -0.74], r: flat, ao: 0 }),
    part(torus(0.17, 0.045, 10), GOLD, { p: [0, 0, 0.62], r: flat, ao: 0 }),
    part(slab([[0, 0.5], [0.24, -0.06], [0.07, 0.03], [0.07, -0.1], [-0.07, -0.1], [-0.07, 0.03], [-0.24, -0.06]], 0.08, 0.02), GOLD, { p: [0, 0, 0.98], r: [Math.PI / 2, 0, 0], ao: 0 }),
  ]);
  rig.shine(staff, [lit(plate(flake(0.13), 0.06), ICE, { p: [0, 0.03, 0.62], r: flat }), lit(plate([[0, 0.36], [0.12, 0.03], [0, 0.08], [-0.12, 0.03]], 0.06), ICE, { p: [0, 0.03, 1.0], r: [Math.PI / 2, 0, 0] })]);

  // What was under it all the time.
  const meadow = remains(rig, [
    part(rough(turned([[0, 1.62], [0.09, 1.56], [0.15, 1.2], [0.17, 0]], 17), 0.05, 2), grade('#4c9a3c', '#86cf58', 0, 0.16), { ao: 0 }),
    ...Array.from({ length: 26 }, (_, i) => { const t = i * 2.4; const r = 0.35 + Math.sqrt(i / 26) * 1.12; return part(cone(0.12 + (i % 3) * 0.02, 0.09, 5), ['#ffd83c', '#ff7fae', '#ffffff', '#ff5a48', '#b98aff'][i % 5], { p: [Math.sin(t) * r, 0.24, Math.cos(t) * r], ao: 0 }); }),
    ...Array.from({ length: 12 }, (_, i) => { const t = i * 2.4 + 1.1; const r = 0.5 + (i % 4) * 0.27; return part(cone(0.06, 0.3, 3), i % 2 ? '#5fb544' : '#3f9040', { p: [Math.sin(t) * r, 0.24, Math.cos(t) * r], r: [0.2, i, 0.2], ao: 0 }); }),
  ], { from: 0.32, till: 0.8 });

  return [
    (a) => {
      a.turns = a.stride / 1.5;
      const step = Math.sin(a.turns * TAU);
      const gone = ease(clamp(a.death * 1.7 - 0.25));
      const lies = ease(clamp(a.death * 1.9 - 0.62));
      a.hold = a.live * (1 - clamp(Math.max(a.draw, a.loose, a.fly, a.crouch, a.slam, a.rise) * 1.6)) * (1 - clamp(a.death * 8));

      // The mountain comes along, first one flank and then the other.
      base.position.x += a.shake * 0.6;
      base.rotation.x += a.go * 0.05 - a.wind * 0.05 + a.strike * 0.05 - a.rise * 0.05 + a.slam * 0.05;
      base.rotation.z += step * 0.035 * a.go;
      gown.rotation.y += step * 0.1 * a.go + Math.sin(a.time * 0.9) * 0.02 * a.live;
      gown.scale.y = (1 + Math.abs(step) * 0.03 * a.go + a.breath * 0.006 + a.tense * 0.05 - a.burst * 0.06) * (1 - gone * 0.96);
      gown.scale.x = gown.scale.z = 1 + a.burst * 0.06 - a.tense * 0.04 + gone * 0.12;
      village.rotation.y = gown.rotation.y;
      village.scale.x = village.scale.z = gown.scale.x;
      village.position.y -= gone * 0.04;

      // She sinks into the grass, and is asleep before she gets there.
      chest.position.y += (gown.scale.y - 1) * 2.0 + gone * 0.36;
      chest.position.z += lies * 0.62;
      chest.rotation.x -= lies * 1.36;

      // It creeps on, and she pulls it back.
      const creep = (a.time * 0.42) % 1;
      wheel.rotation.y += (creep < 0.82 ? creep * 0.2 : (1 - ease((creep - 0.82) / 0.18)) * 0.164) * a.live * a.hold;
      wheel.rotation.y -= Math.max(a.draw, a.rise) * 1.9 + a.crouch * 0.8 - (a.loose + a.slam) * 2.4 - a.fly * 1.6 - a.hit * 0.35;
      wheel.rotation.y += ease(a.death) * (TAU + Math.PI / 2);
      rim.rotation.x += 0.2 + Math.sin(a.time * 1.1) * 0.02 * a.live - (a.draw + a.rise) * 0.16 + (a.loose + a.slam) * 0.16 - a.wind * 0.22 + a.strike * 0.16 + a.guard * 0.5 + a.crouch * 0.2;
      rim.rotation.z += Math.sin(a.time * 0.8) * 0.02 * a.live + a.wind * 0.12 - a.strike * 0.08 + a.hit * 0.22 + step * 0.03 * a.go + Math.sin(a.death * 16) * 0.12 * a.live;
      rim.rotation.x *= 1 - gone;
      rim.position.y += (a.draw + a.rise) * 0.4 - (a.loose + a.slam) * 0.75 - a.guard * 0.7 - a.crouch * 0.5 - a.fly * 0.2 + a.breath * 0.02 - gone * 2.93;
      rim.position.z += (a.loose + a.slam) * 0.2 + a.guard * 0.25;
      rim.scale.setScalar(1 + (a.loose + a.slam) * 0.16 + gone * 0.24);
      trees.forEach((j, i) => { j.rotation.z += Math.sin(a.time * 2 + i * 1.7) * 0.04 * a.live + a.burst * 0.12 * (i % 2 ? 1 : -1); });
      bud.scale.setScalar(Math.max(0.001, ease(clamp(a.death * 2.4 - 1.3))));
      frost.scale.setScalar(Math.max(0.001, 1 + a.tense * 0.3 - clamp(a.death * 1.5)));
    },
    pose(chest, { wind: [-0.16, 0.3], strike: [0.42, -0.42], rise: [-0.14], slam: [0.3], crouch: [0.3], fly: [0.35], draw: [-0.14], loose: [0.32], guard: [0.2], hit: [-0.3, 0.2] }), swing(chest, [0.015, 0.03, 0.02], 0.9),
    pose(head, { rest: [-0.1], wind: [0.05, -0.3], strike: [-0.3, 0.35], rise: [-0.25], slam: [-0.2], crouch: [-0.2], fly: [-0.3], draw: [-0.25], loose: [-0.2], guard: [0.2], hit: [-0.25, 0, 0.2], death: [0.12, 0, 0.2] }), glance(head, { wide: 0.3, speed: 0.5 }),
    trail(hair, { sway: [0.05, 0.03, 0.05], speed: 1.3, lag: 0.8, drag: 0.12 }), pose(hair[0], { fly: [0.4], loose: [0.25], wind: [-0.1], death: [-0.5, 0, 0.3] }), pose(hair[1], { death: [-0.45, 0, 0.35] }), pose(hair[2], { death: [-0.2, 0, 0.3] }),
    pose(left.hand, { rise: [0, 0, 0, -0.1, 0.95, -0.35], slam: [0, 0, 0, 0.1, -0.25, 0.4], crouch: [0, 0, 0, 0.3, 0.1, 0.1], fly: [0, 0, 0, -0.5, 0.3, -0.7], draw: [0, 0, 0, -0.1, 0.95, -0.35], loose: [0, 0, 0, 0.1, -0.05, 0.5], guard: [0, 0, 0, 0.5, 0.1, 0.1], death: [0, 0, 0, 0.55, -0.1, -0.05] }),
    pose(right.hand, { rest: [0.02, 0.5, 0], wind: [-1.5, 0.2, 0, 0.0, 0.9, -0.6], strike: [0.42, -0.95, 0, -0.45, 0.0, 0.55], rise: [-1.45, -0.3, 0, 0.1, 0.95, -0.45], slam: [0.6, -0.3, 0, -0.1, -0.1, 0.45], crouch: [0.4, 0, 0, 0, 0.1, -0.2], fly: [0, -0.4, 0, -0.3, 0.1, 0.5], draw: [-1.4, 0, 0, 0.1, 0.95, -0.5], loose: [0.1, -0.45, 0, -0.3, 0.1, 0.6], guard: [-0.9, -1.5, 0, -0.5, 0.1, 0.05], hit: [0.2, 0.3], death: [1.3, -0.3, 0, 0.2, -0.25, -0.33] }), swing(right.hand, [0.03, 0.03, 0, 0, 0.02, 0], 1.3),
    eyes(rig, head, [0.115, 0.01, 0.245], { look: 'angry', r: 0.082, color: '#c4f6ff', socket: '#2c2470', turn: 0.32, tilt: -0.14 }),
    meadow,
    spray(rig, Array.from({ length: 12 }, (_, i) => part(plate(flake(0.13 + (i % 3) * 0.04), 0.03), i % 3 ? '#ffffff' : '#bfe6ff', { p: [Math.sin(i * 0.52) * (1.5 + (i % 3) * 0.4), (i % 4) * 0.3 - 0.4, Math.cos(i * 0.52) * (1.5 + (i % 2) * 0.4)], r: [i * 0.7 - 1.5, i, 0], ao: 0 })), { at: [0, 1.9, 0.4], to: [0, 0.2, 0.7], heavy: true }),
  ];
}, { size: 1.03, light: 1.05, rough: 0.6, metal: 0.05, height: 4.35, throws: { tint: ICE, spark: '#ffffff', size: 1.2, trail: 2, mouth: [2.3, 1.7] } });

/** No two of them are alike, and it says so to everybody. There is always more than one of it. */
export const oneOfAKind = creature((rig) => {
  const R = 1.06;
  const body = rig.joint(null, 0, R, 0);
  const wheel = rig.joint(body);
  const LILAC = '#8a5cf0';
  const arms = Array.from({ length: 6 }, (_, k) => {
    const t = (k / 6) * TAU;
    const j = rig.joint(wheel, Math.sin(t) * 0.28, Math.cos(t) * 0.28, 0);
    /** Along the arm: x across it, y outwards. */
    const on = (x, y, rz, z = 0) => ({ p: [x * Math.cos(t) + y * Math.sin(t), y * Math.cos(t) - x * Math.sin(t), z], r: [0, 0, rz - t], ao: 0 });
    rig.put(j, [
      part(taper(0.12, 0.2, 0.66, 0.14, 0.2), k % 2 ? '#f4fbff' : '#dff0ff', on(0, 0.3, 0)),
      part(plate([[0, 0.24], [0.13, 0.02], [0, -0.16], [-0.13, 0.02]], 0.17), LILAC, on(0, 0.62, 0)),
      ...SIDES.flatMap((s) => [
        part(taper(0.06, 0.12, 0.36, 0.1, 0.14), '#c5a8ff', on(s * 0.19, 0.33, -s * 0.95)), part(octa(0.09), LILAC, on(s * 0.36, 0.45, 0)),
        part(taper(0.05, 0.1, 0.22, 0.09, 0.12), '#f4fbff', on(s * 0.13, 0.57, -s * 0.95)),
      ]),
    ]);
    return { t, j };
  });
  const hex = (r) => Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * TAU) * r, Math.cos((i / 6) * TAU) * r]);
  const face = rig.joint(body, 0, 0, 0);
  rig.put(face, [
    part(plate(hex(0.42), 0.26), LILAC, { ao: 0 }), part(plate(hex(0.34), 0.32), '#e9dcff', { r: [0, 0, Math.PI / 6], ao: 0 }),
    // Very pleased with itself.
    part(tube([[-0.1, -0.13, 0.18], [0.0, -0.175, 0.18], [0.13, -0.09, 0.18]], 0.022, { sides: 4, steps: 4 }), '#4a2a9c', { ao: 0 }),
    ...SIDES.map((s) => part(box(0.17, 0.035, 0.04), '#4a2a9c', { p: [s * 0.13, 0.17 + (s > 0 ? 0.03 : 0), 0.18], r: [0, 0, -s * 0.25], ao: 0 })),
  ]);
  // First prize. All the others have one too.
  const prize = rig.joint(face, 0.27, -0.24, 0.2);
  rig.put(prize, [
    part(plate(Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 0.15 : 0.19; return [Math.sin((i / 16) * TAU) * r, Math.cos((i / 16) * TAU) * r]; }), 0.05), '#ff4a5c', { ao: 0 }), part(plate(disc(0.105, 8), 0.08), '#ffd04a', { ao: 0 }), part(box(0.035, 0.12, 0.1), '#a8481c', { ao: 0 }),
    ...SIDES.map((s) => part(plate([[-0.05, 0], [0.05, 0], [0.055, -0.36], [0, -0.3], [-0.055, -0.36]], 0.03), '#e0304a', { p: [s * 0.05, -0.1, -0.02], r: [0.05, 0, s * 0.22], ao: 0 })),
  ]);
  return [
    (a) => {
      // It goes on two arms and turns by one at every step, so that each of them gets to be admired at the top.
      const u = a.stride / 0.95;
      const roll = (Math.floor(u) + ease(u % 1)) * (TAU / 6);
      const gone = ease(clamp(a.death * 1.8));
      const apart = ease(clamp(a.death * 1.9 - 0.55));
      const fold = a.wind * 0.95 + a.crouch * 0.8 + a.draw * 0.75 + a.guard * 1.1 - a.strike * 0.2 - a.loose * 0.12 + a.breath * 0.02 + a.hit * 0.35;
      wheel.rotation.z += TAU / 12 + roll - (a.wind + a.crouch + a.draw + a.rise) * 1.3 + (a.strike + a.slam) * 2.6 + a.fly * 5 + a.loose * 3 + Math.sin(a.time * 1.6) * 0.07 * a.calm;
      const lean = -0.92 - a.go * 0.16 - a.wind * 0.2 + a.strike * 0.4 - a.rise * 0.4 - a.slam * 0.58 - a.crouch * 0.4 - a.fly * 0.55 - a.draw * 0.15 + a.loose * 0.2 - a.hit * 0.4 + a.guard * 0.2;
      body.rotation.x += lean + (-1.52 - lean) * gone;
      body.rotation.z += Math.sin(a.time * 1.6) * 0.05 * a.calm;
      const long = 1 + a.loose * 0.22 + a.strike * 0.12 - a.tense * 0.08;
      const lowest = Math.max(...arms.map(({ t }) => -Math.cos(t - wheel.rotation.z))) * R * long;
      body.position.x += a.shake;
      body.position.y = 0.05 + lowest * Math.cos(body.rotation.x) * (1 - Math.max(0, fold) * 0.35) + Math.abs(Math.sin(body.rotation.x)) * 0.13 + a.rise * 1.0 + a.draw * 0.5 + a.fly * 0.3 + a.crouch * 0.12 + Math.sin(u * Math.PI) ** 2 * 0.1 * a.go;
      body.position.z += (a.strike + a.slam) * 0.25 - (a.wind + a.crouch) * 0.22 - a.hit * 0.2;
      arms.forEach(({ t, j }, k) => {
        const f = fold * 1.05;
        j.rotation.x += Math.cos(t) * f;
        j.rotation.y -= Math.sin(t) * f;
        j.rotation.z += apart * [0.5, -0.35, 0.25, -0.6, 0.4, -0.3][k];
        const out = apart * (0.34 + (k % 3) * 0.16);
        j.position.x += Math.sin(t) * out;
        j.position.y += Math.cos(t) * out;
        j.scale.setScalar(long);
      });
    },
    pose(face, { rest: [0, 0, -0.06], hit: [0, 0, 0.4], strike: [0, 0, 0.2], death: [0, 0, 0.7] }), swing(face, [0, 0, 0.09], 1.3), glance(face, { wide: 0.12, speed: 0.6 }),
    swing(prize, [0.06, 0, 0.16], 2.6), pose(prize, { strike: [-0.4], tense: [0.3], death: [0, 0, 0.8, 0.5, -0.5, -0.12] }),
    eyes(rig, face, [0.135, 0.045, 0.175], { look: 'round', r: 0.092, color: '#ffe27a', socket: '#3a1f80', turn: 0, tilt: 0 }),
    spray(rig, Array.from({ length: 9 }, (_, i) => part(octa(0.08 + (i % 3) * 0.03), i % 2 ? '#ffffff' : '#c5a8ff', { p: [Math.sin(i * 0.7) * 1.1, (i % 3) * 0.2, Math.cos(i * 0.7) * 1.0], r: [i, i, 0], ao: 0 })), { at: [0, 0.7, 0.4], to: [0, 0.2, 0.6], heavy: true }),
  ];
}, { size: 0.94, light: 1.4, rough: 0.35, metal: 0.05, height: 2.1, throws: { tint: '#d8c2ff', spark: '#ffffff', size: 0.9, trail: 1, mouth: [1.1, 0.8] } });

/**
 * It meant to leave for the south in September, but there was the packing. By the time the case would close there was
 * nowhere left that was not winter.
 */
export const lateSwallow = creature((rig) => {
  const INDIGO = '#262063';
  const SKY = '#6fd0f5';
  const CREAM = '#ffeccb';
  const body = rig.joint(null, 0, 1.95, -0.1);
  rig.put(body, [
    part(rough(hull([[-0.72, 0.04, 0.06, 0.05], [-0.5, 0.03, 0.17, 0.13], [-0.1, 0, 0.28, 0.25], [0.24, 0.02, 0.29, 0.28], [0.44, 0.08, 0.2, 0.2]], 9), 0.01, 2), belly(INDIGO, CREAM, -0.06, 0.05), { ao: 0.1 }),
    ...SIDES.map((s) => part(tube([[s * 0.06, 0.03, -0.62], [s * 0.2, 0.05, -1.05], [s * 0.46, 0.1, -1.62]], (t) => 0.105 - t * 0.085, { sides: 4, steps: 4, squash: 0.35 }), INDIGO, { ao: 0 })),
    part(slab([[-0.2, 0], [0.2, 0], [0.12, 0.34], [0, 0.22], [-0.12, 0.34]], 0.05, 0.01), CREAM, { p: [0, 0.02, -0.62], r: flat, ao: 0 }),
  ]);
  const wings = wingPair(rig, body, [0.18, 0.14, 0.12], 0.72);
  for (const { s, arm: root, tip } of wings) {
    const sheet = (points, y, thick = 0.05) => plate(points.map(([x, z]) => [s * x, -z]), thick);
    const lay = (y) => ({ p: [0, y, 0], r: flat, ao: 0 });
    rig.put(root, [part(sheet([[-0.06, 0.24], [0.4, 0.34], [0.76, 0.22], [0.76, -0.2], [0.36, -0.32], [-0.06, -0.36]]), SKY, lay(-0.01)), part(sheet([[-0.06, 0.26], [0.4, 0.37], [0.77, 0.25], [0.77, 0.0], [0.36, -0.06], [-0.06, -0.12]], 0, 0.08), INDIGO, lay(0.02))]);
    rig.put(tip, [part(sheet([[0, 0.22], [0.4, 0.04], [0.8, -0.34], [1.06, -0.86], [0.62, -0.62], [0.28, -0.38], [0, -0.2]]), SKY, lay(-0.01)), part(sheet([[0, 0.25], [0.42, 0.07], [0.83, -0.32], [1.08, -0.88], [0.7, -0.5], [0.36, -0.18], [0, 0.0]], 0, 0.08), INDIGO, lay(0.02)), ...[[0.16, -0.32], [0.42, -0.5], [0.72, -0.7]].map(([x, z]) => part(plate(disc(0.07, 5), 0.07), CREAM, { p: [s * x, 0.0, z], r: flat, ao: 0 }))]);
  }
  const head = rig.joint(body, 0, 0.16, 0.5);
  rig.put(head, [
    part(rough(ico(0.27, 1), 0.01, 1), (x, y, z) => plain(z > 0.1 && y < 0.02 ? '#f0793c' : INDIGO), { ao: 0 }),
    part(cone(0.085, 0.24, 4), '#ffc23c', { p: [0, -0.03, 0.34], r: [Math.PI / 2 + 0.1, 0, 0], ao: 0 }),
    // A bobble hat, over where the ears would be.
    part(rough(turned([[0, 0.29], [0.1, 0.28], [0.26, 0.19], [0.33, 0.06], [0.34, 0]], 9), 0.01, 2), RED, { p: [0, 0.07, -0.04], r: [-0.25, 0, 0], ao: 0 }),
    part(torus(0.275, 0.06, 9), CREAM, { p: [0, 0.08, -0.04], r: [Math.PI / 2 - 0.25, 0, 0], ao: 0 }), part(rough(ico(0.13, 0), 0.03, 4), '#ffffff', { p: [0, 0.44, -0.14], ao: 0 }),
  ]);
  rig.put(body, [part(torus(0.215, 0.085, 10), RED, { p: [0, 0.1, 0.4], r: [0.35, 0, 0], ao: 0 })]);
  const scarf = [0, 1, 2].reduce((all, i) => [...all, i ? rig.joint(all[i - 1], 0, 0, -0.3) : rig.joint(body, -0.12, 0.3, 0.3)], []);
  scarf.forEach((j, i) => rig.put(j, [part(box(0.2 - i * 0.02, 0.05, 0.32), i % 2 ? CREAM : RED, { p: [0, 0, -0.15], ao: 0 })]));

  // The case, on a strap, with everything one needs at the seaside.
  const strap = rig.joint(body, 0, -0.18, 0.05);
  const bag = rig.joint(strap, 0, -0.66, 0.1);
  const LEATHER = '#d98b45';
  const [W, H, D] = [1.04, 0.68, 0.17];
  const half = (z) => [
    part(taper(W, W, H, D, D), grade(shade(LEATHER, 0.82), '#f0a65c', -0.7, 0), { p: [0, -H / 2, z], ao: 0 }), ...SIDES.map((s) => part(box(0.13, H + 0.03, D + 0.03), '#7a4128', { p: [s * 0.3, -H / 2, z], ao: 0 })),
    ...SIDES.flatMap((s) => [0, 1].map((k) => part(box(0.15, 0.15, D + 0.04), '#ffd98a', { p: [s * (W / 2 - 0.06), -0.06 - k * (H - 0.12), z], ao: 0 }))),
  ];
  rig.put(strap, SIDES.map((s) => part(tube([[s * 0.1, 0.02, 0], [s * 0.13, -0.3, 0.05], [s * 0.12, -0.62, 0.1]], 0.035, { sides: 4, steps: 3 }), '#f0793c', { ao: 0 })));
  rig.put(bag, [...half(-D / 2), part(tube([[-0.2, 0, 0], [-0.16, 0.12, 0], [0.16, 0.12, 0], [0.2, 0, 0]], 0.04, { sides: 4, steps: 5 }), '#7a4128', { ao: 0 })]);
  const lid = rig.joint(bag, 0, -H, 0);
  rig.put(lid, half(D / 2).map((g) => g.translate(0, H, 0)));
  rig.put(lid, [
    part(plate(disc(0.13, 8), 0.04), '#ff5a6a', { p: [0, H * 0.62, D + 0.01], ao: 0 }), part(plate(disc(0.07, 6), 0.06), '#ffe27a', { p: [0, H * 0.62, D + 0.01], ao: 0 }),
    part(plate([[-0.1, -0.08], [0.1, -0.08], [0, 0.11]], 0.04), '#3fbf8a', { p: [0.02, H * 0.26, D + 0.01], r: [0, 0, 0.2], ao: 0 }), part(plate([[-0.09, -0.07], [0.09, -0.07], [0.09, 0.07], [-0.09, 0.07]], 0.04), '#4a8cff', { p: [-0.43, H * 0.34, D + 0.01], r: [0, 0, 0.3], ao: 0 }),
  ]);
  const ball = rig.joint(bag, 0, -H * 0.5, 0.04);
  rig.hidden.add(ball.userData.bone);
  rig.put(ball, [part(turned([[-0.3, 0], [-0.21, 0.21], [0, 0.3], [0.21, 0.21], [0.3, 0]], 12), (x, y, z) => plain([RED, '#ffd04a', '#3a8cf0', RED, '#ffd04a', '#3a8cf0'][Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * 5.999)]), { ao: 0 })]);
  const towel = rig.joint(bag, 0, -H * 0.5, 0.0);
  rig.hidden.add(towel.userData.bone);
  rig.put(towel, [-2, -1, 0, 1, 2].map((i) => part(box(0.17, 0.62, 0.05), i % 2 ? CREAM : '#3fc0b0', { p: [i * 0.17, 0, Math.abs(i) * -0.01], ao: 0 })));
  return [
    flight(rig, { body, wings, beat: 2.1, spread: 0.55, dive: 0.42, fold: 0.85, bob: 0.13 }),
    (a) => {
      const down = ease(clamp(a.death * 1.7));
      const burst = ease(clamp(a.death * 2.2 - 1.0));
      body.position.y -= down * 1.72;
      body.rotation.y -= a.death * (2 - a.death) * 1.1;
      // Whatever it does the case does a moment later, with more weight.
      strap.rotation.x += Math.sin(a.time * 2.6 - 0.9) * 0.1 * a.live + a.go * 0.1 + a.wind * 0.6 - a.strike * 1.1 - a.rise * 2.5 - a.slam * 1.3 + a.crouch * 0.5 + a.fly * 0.95 + a.draw * 0.5 - a.loose * 0.9 - a.hit * 0.7;
      strap.rotation.z += Math.sin(a.time * 1.9) * 0.1 * a.live;
      strap.position.y += a.rise * 0.2;
      // It lands on its back in front of the bird, and gives up.
      strap.rotation.x += down * (-1.45 - strap.rotation.x);
      strap.position.y += down * 0.1;
      strap.position.z += down * 0.34;
      bag.rotation.x += down * -0.12;
      lid.rotation.x += burst * 2.7;
      ball.scale.setScalar(Math.max(0.001, burst));
      ball.position.x += burst * 0.55;
      ball.position.z += burst * 0.22;
      ball.rotation.x += burst * 2;
      ball.rotation.z += burst;
      towel.scale.setScalar(Math.max(0.001, burst));
      towel.position.x -= burst * 0.24;
      towel.position.z += burst * 0.12;
      towel.rotation.z += burst * 0.5;
    },
    pose(body, { rest: [-0.12], crouch: [-0.5], fly: [0.55], rise: [-0.35], slam: [0.12], death: [0.12] }),
    pose(head, { rest: [0.12], wind: [-0.3], strike: [0.3], crouch: [0.3], fly: [-0.4], rise: [0.4], slam: [-0.1], hit: [-0.3, 0, 0.3], guard: [0.5], death: [0.2, 0.5, 0.2] }), glance(head, { wide: 0.5, jerky: true, speed: 1 }),
    trail(scarf, { sway: [0.16, 0.2, 0], speed: 4, lag: 0.8 }), pose(scarf[0], { rest: [0.1, 0.25], fly: [0.4], death: [-0.05] }),
    eyes(rig, head, [0.17, 0.02, 0.2], { look: 'sad', r: 0.085, color: '#ffe9a0', socket: '#120e33', turn: 0.75, tilt: -0.2 }),
  ];
}, { size: 0.86, light: 1.3, rough: 0.7, height: 2.75 });
