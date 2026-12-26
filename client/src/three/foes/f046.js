import { ease } from '../kit.js';
import { mesh } from '../shapes.js';
import {
  FLAT, SIDES, TAU, above, arm, box, creature, cyl, disc, dodeca, eyes, glance, grade, ico, inStep, lit, loft, manyLegs, octa, part, plate, pose, remains, rough, shade, slab, spray, stretch, swing, taper, torus, tube, turned,
} from './kit.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const GONE = 0.001;

const [COPPER, SOOT, STAR, HOT, MITT, STEEL] = ['#d8683a', '#3b2430', '#ffe48a', '#ffab35', '#1f9d96', '#cfd6e6'];

/** Five points in a circle, thick in the middle. `from` to `to`: which of them. */
const [TIP, DENT, DEEP, EDGE] = [1.42, 0.68, 0.46, 0.1];
const corner = (k, r) => [Math.sin((k / 10) * TAU) * r, Math.cos((k / 10) * TAU) * r];
/** One point of the star; without `tip`, the flat place where it will be. */
function starPoint(i, tip = true) {
  const [a, b, c] = [corner(i * 2 - 1, DENT), tip ? corner(i * 2, TIP) : null, corner(i * 2 + 1, DENT)];
  const rim = [a, b, c].filter(Boolean);
  const v = [];
  for (let k = 0; k < rim.length - 1; k++) {
    const [p, q] = [rim[k], rim[k + 1]];
    v.push(0, 0, DEEP, ...q, EDGE, ...p, EDGE, 0, 0, -DEEP * 1.5, ...p, -EDGE, ...q, -EDGE);
    v.push(...p, EDGE, ...q, EDGE, ...q, -EDGE, ...p, EDGE, ...q, -EDGE, ...p, -EDGE);
  }
  return mesh(v);
}
const glowing = (x, y) => grade('#fff0a0', '#ffa51c', 0.2, 1.4)(0, Math.hypot(x, y));
const plain = (c) => grade(c, c, 0, 1);

/** Somebody put a star on, a very long time ago, and left the lid off. The pot has looked after it ever since. */
export const stoker = creature((rig) => {
  const body = rig.joint(null, 0, 0.8, 0);
  // The pot, in two halves: it will not hold for ever. Up the outside, over the rim and down the inside.
  const wall = [[-0.36, 0.01], [-0.34, 0.6], [-0.1, 1.02], [0.36, 1.3], [0.84, 1.26], [1.2, 1.1], [1.3, 1.28], [1.46, 1.26], [1.44, 1.02], [1.0, 0.96], [0.7, 0.01]];
  const metal = (x, y, z) => {
    const r = Math.hypot(x, z);
    if (y > 0.6 && r < 1.05) return grade('#ff8a2a', '#8a3a24', 0.9, 1.44)(0, y);
    return y > 1.22 ? plain('#f3a468')(0, y) : grade(SOOT, COPPER, -0.3, 0.55)(0, y);
  };
  const halves = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.45, -0.36, 0);
    const shift = (g) => g.translate(-s * 0.45, 0.36, 0);
    const quarter = (from) => loft(Array.from({ length: 4 }, (_, i) => {
      const w = s * (from + (i / 3) * (TAU / 4));
      return wall.map(([y, r]) => [Math.sin(w) * r, y, Math.cos(w) * r]);
    }));
    rig.put(j, [
      part(quarter(0), metal, { ao: 0 }), part(quarter(TAU / 4), metal, { ao: 0 }),
      // A handle, and what has boiled over.
      part(torus(0.27, 0.075, 8, Math.PI), '#7a3a34', { p: [s * 1.27, 0.72, 0], r: [0, 0, -s * Math.PI / 2] }),
      ...[[0.32, 0.62, 0.17], [0.95, 0.34, 0.13], [2.3, 0.5, 0.16], [2.85, 0.28, 0.12]].map(([w, long, r]) => part(tube([[1.12, 1.42], [1.3, 1.38], [1.27, 1.1], [1.36, 1.2 - long]].map(([out, y]) => [Math.sin(s * w) * out, y, Math.cos(s * w) * out]), (t) => r * (0.75 + t * 0.45), { sides: 5, steps: 5 }), grade('#ffb53a', STAR, 0.4, 1.4), { ao: 0 })),
    ].map(shift));
    return { s, j };
  });
  const broth = rig.joint(body, 0, 1.12, 0);
  rig.put(broth, [part(cyl(0.95, 0.95, 0.06, 11), '#ffc545', { ao: 0 }), ...Array.from({ length: 6 }, (_, i) => part(ico(0.16 + (i % 3) * 0.05, 0), i % 2 ? '#fff0b0' : HOT, { p: [Math.sin(i * 1.05) * 0.74, 0.03, Math.cos(i * 1.05) * 0.74], ao: 0 }))]);

  // The star. One of its points is only a frame so far.
  const star = rig.joint(body, 0, 2.02, 0.02);
  rig.put(star, [
    ...[0, 2, 3, 4].map((i) => part(starPoint(i), glowing, { ao: 0, vary: 0.04 })), part(starPoint(1, false), glowing, { ao: 0 }),
    part(slab([[-0.2, 0], [-0.1, 0.1], [0.12, 0.09], [0.21, -0.02], [0.1, -0.13], [-0.12, -0.12]], 0.08), '#8a3414', { p: [0, -0.24, 0.36], ao: 0 }),
  ]);
  const [near, tip, far] = [corner(1, DENT * 0.98), corner(2, TIP), corner(3, DENT * 0.98)];
  const mid = (p, k) => [p[0] + (tip[0] - p[0]) * k, p[1] + (tip[1] - p[1]) * k];
  const rod = (a, b, r = 0.045) => part(tube([a, b], r, { sides: 5, steps: 1 }), '#8a4a36', { ao: 0 });
  rig.put(star, [
    ...[near, far].flatMap((p) => [rod([...p, 0.09], [...tip, 0]), rod([...p, -0.09], [...tip, 0])]),
    rod([...mid(near, 0.35), 0.05], [...mid(far, 0.35), 0.05]), rod([...mid(near, 0.68), 0.02], [...mid(far, 0.68), 0.02]), rod([0.42, 0.14, 0.3], [...tip, 0]),
    part(dodeca(0.09), '#8a4a36', { p: [...tip, 0], ao: 0 }),
  ]);
  const last = rig.joint(star);
  rig.hidden.add(last.userData.bone);
  rig.put(last, [part(starPoint(1), glowing, { ao: 0, vary: 0.04 })]);

  // Oven gloves: one for the shovel, one for the lid.
  const mitt = (s) => [
    part(rough(ico(0.36, 1), 0.03, 4), MITT, { s: [0.95, 0.85, 1.15] }), part(ico(0.17, 0), shade(MITT, 1.15), { p: [-s * 0.3, 0.1, 0.12], s: [1, 1, 1.4] }),
    part(turned([[-0.12, 0.33], [0.04, 0.37], [0.1, 0.27]], 9), '#fff0d2', { p: [s * 0.06, -0.06, -0.34], r: [Math.PI / 2, 0, 0] }), part(torus(0.36, 0.045, 9), '#e8493a', { p: [0, 0.02, 0.06], r: [0.2, 0, 0], ao: 0 }),
  ];
  const [left, right] = [-1, 1].map((s) => arm(rig, { s, from: halves[s < 0 ? 0 : 1].j, shoulder: [0.75, 1.08, 0], hand: s < 0 ? [1.57, 0.98, 0.1] : [1.17, 1.06, 0.75], r: [0.19, 0.16, 0.15], color: '#7a3a34', bend: s < 0 ? [0.1, 0.35, -0.1] : [0.3, -0.12, -0.1] }).hand);
  rig.put(left, mitt(-1));
  rig.put(right, mitt(1));
  rig.put(right, [
    part(cyl(0.075, 0.085, 2.2, 7), '#c98f4e', { p: [0, 0.35, 0.05] }), part(torus(0.17, 0.05, 7), '#7a4a36', { p: [0, -0.86, 0.05] }), part(cyl(0.12, 0.1, 0.3, 7), '#6a5a70', { p: [0, 1.42, 0.05] }),
    part(slab([[-0.42, 0], [0.42, 0], [0.47, 0.5], [0.3, 0.86], [0, 1.0], [-0.3, 0.86], [-0.47, 0.5]], 0.09, 0.03), grade('#7c87a4', '#ff9a4a', 0.35, 0.95), { p: [0, 1.5, 0.03], ao: 0 }),
    ...SIDES.map((s) => part(box(0.07, 0.62, 0.17), STEEL, { p: [s * 0.44, 1.8, 0.06], r: [0, 0, -s * 0.06], ao: 0 })),
  ]);
  const lid = rig.joint(left, 0, 0, 0);
  rig.put(lid, [
    part(turned([[-0.62, 1.2], [-0.52, 1.26], [-0.4, 1.12], [-0.24, 0.72], [-0.16, 0.2]], 12), (x, y) => (y > -0.5 ? grade(COPPER, '#f3a468', -0.45, -0.18)(0, y) : plain('#ffc890')(0, y)), { ao: 0 }),
    part(plate(disc(1.12, 12), 0.03), '#5a2a30', { p: [0, -0.63, 0], r: FLAT, ao: 0 }), part(cyl(0.13, 0.1, 0.2, 7), SOOT, { p: [0, -0.1, 0] }),
    ...[0, 1, 2, 3, 4, 5].map((i) => part(ico(0.07, 0), '#ffd9a0', { p: [Math.sin((i / 6) * TAU) * 1.0, -0.33, Math.cos((i / 6) * TAU) * 1.0], ao: 0 })),
  ]);
  const swept = (a) => ease(clamp(a.death * 1.75 - 0.25));

  return [
    manyLegs(rig, { body, ring: 3, hip: [0.78, -0.1], foot: 1.05, leg: [0.34, 0.25, 0.2], color: SOOT, bend: [0.22, 0.06, 0], step: 0.75, lift: 0.26, bob: 0.06, rear: 0.16, push: 0.3, sink: 0.24, fall: 'none', shoe: () => [part(rough(dodeca(0.27), 0.03, 2), COPPER, { p: [0, 0.16, 0], s: [1, 0.75, 1.1] })] }),
    inStep(body, [0, 0.06, 0.07]),
    pose(body, { death: [0, 0, 0, 0, -0.42] }),
    // It ducks when the lid comes.
    pose(star, { rest: [-0.52], wind: [-0.2, 0.35, 0, 0, 0.1], strike: [0.35, -0.3, 0, 0, 0.05, 0.1], rise: [-0.25, 0, 0, 0, 0.28, 0, 0.12], slam: [0.3, 0, 0, 0, -1.0, 0, -0.26], draw: [0.35, 0, 0, 0, -1.05, 0, -0.28], loose: [0.12, 0, 0, 0, 0.42, 0.1, 0.22], guard: [0.3, 0, 0, 0, -0.35], hit: [-0.35, 0.2] }),
    inStep(star, [0.05, 0, -0.1, 0, 0.05], { lag: 0.7 }), swing(star, [0.03, 0, 0.05, 0, 0.05], 1.9), glance(star, { wide: 0.25, speed: 0.5 }),
    (a) => {
      // It rattles under the lid.
      star.position.x += Math.sin(a.time * 31) * 0.04 * a.draw;
      lid.rotation.z += Math.sin(a.time * 27) * 0.06 * a.draw;
      lid.position.y += Math.abs(Math.sin(a.time * 27)) * 0.09 * a.draw;
      // Done at last: the pot breaks in two, and there it lies with all five points.
      const k = swept(a);
      last.scale.setScalar(Math.max(GONE, ease(clamp(a.death * 2.6 - 0.3))));
      star.position.y += Math.sin(k * Math.PI) * 0.9 - k * 1.78;
      star.position.z += k * 0.15;
      star.rotation.x -= k * 1.0;
      star.scale.multiplyScalar(1 + k * 0.12);
      broth.scale.setScalar(Math.max(GONE, 1 - k * 1.4));
      for (const { s, j } of halves) {
        j.rotation.z -= s * k * 1.42;
        j.position.x += s * k * 0.75;
        j.position.y += k * 0.7;
      }
    },
    pose(right, { rest: [-0.12, 0, -0.14], wind: [-0.65, 0, -0.55, 0.05, 0.75, -0.55], strike: [2.1, 0, 0.35, -0.75, -0.1, 0.75], rise: [-0.35, 0, 0.3, -0.35, 1.25, -0.2], slam: [2.1, 0, 0.14, -0.9, -0.15, 0.8], draw: [0.1, 0, -0.35, 0.1, 0.25, -0.1], loose: [0.1, 0, -0.5, 0.15, 0.9, 0.1], guard: [0.5, 0, 0.7, -0.5, 0.2, 0.3], hit: [-0.3, 0, -0.2], death: [0.4, 0, 0.2, -0.45, 0.35, 0.3] }),
    inStep(right, [0.12, 0, 0.05, 0, 0.08]), above(right, [0, 2.45, 0.05], 0.12), above(right, [0, -0.95, 0.05], 0.1),
    pose(left, { rest: [0, 0, 1.3], wind: [0, 0.3, -0.25, 0, 0.2, -0.4], strike: [0, -0.3, 0.1, 0, 0.1, 0.2], rise: [-0.2, 0, -0.75, 0.35, 1.9, -0.2], slam: [0, 0, -1.3, 2.02, 1.42, -0.1], draw: [0, 0, -1.3, 2.02, 1.42, -0.1], loose: [-0.2, 0, -0.65, 0.15, 1.75, -0.2], guard: [0.9, 0.5, -0.2, 0.9, 0.2, 1.1], hit: [0.2, 0, 0.3] }),
    inStep(left, [0.05, 0, 0.1, 0, 0.1], { lag: 1 }),
    (a) => {
      // The lid goes over the edge in an arc, not through the floor.
      const k = swept(a);
      const up = Math.sin(k * Math.PI) * 0.8;
      left.rotation.z -= k * 2.75;
      left.position.x += k * 1.5 + up * Math.sin(k * 1.42);
      left.position.y += up * Math.cos(k * 1.42) - k * 0.3;
      left.position.z += k * 1.35;
    },
    eyes(rig, star, [0.27, 0.06, 0.36], { look: 'angry', r: 0.17, color: '#fffbe0', socket: '#8a3414', turn: 0.35, tilt: -0.05 }),
    spray(rig, Array.from({ length: 12 }, (_, i) => part(octa(0.14 + (i % 3) * 0.05), i % 2 ? '#fff3c0' : HOT, { p: [Math.sin((i / 12) * TAU) * 1.7, (i % 3) * 0.35, Math.cos((i / 12) * TAU) * 1.7], ao: 0 })), { at: [0, 2.5, 0], to: [0, 0.5, 0.2] }),
  ];
}, { size: 1.02, light: 1.5, rough: 0.55, metal: 0.12, height: 3.9, throws: { tint: '#ffcf5a', spark: '#fff6cc', size: 1.2, trail: 2, mouth: [2.6, 0.6] } });

const [BLUE, WOOD, HEAD] = ['#2f8fe0', '#f2d7a2', '#ff4a30'];
/** A match along +y, its head at the top. */
const match = (long, r, o = {}, burnt = false) => [
  part(box(r * 2, long, r * 2), burnt ? '#3a2a34' : WOOD, { ...o, ao: 0 }),
  part(ico(r * 2.1, 0).scale(1, 1.3, 1).translate(0, long / 2, 0), burnt ? '#1c141e' : HEAD, { ...o, ao: 0 }),
];

/** Says so on the box. It does not mean the walls. */
export const strikeAnywhere = creature((rig) => {
  const body = rig.joint(null, 0, 0.6, -0.1);
  const [w, h, d] = [0.98, 0.5, 1.2];
  rig.put(body, [
    part(box(w, 0.07, d), BLUE, { p: [0, h / 2, 0], ao: 0 }), part(box(w, 0.07, d), '#1c5a9e', { p: [0, -h / 2, 0], ao: 0 }),
    ...SIDES.map((s) => part(box(0.07, h, d), '#6b3040', { p: [s * (w / 2 - 0.035), 0, 0], ao: 0 })),
    // The label, with the star it was meant for.
    part(box(w * 0.86, 0.02, d * 0.88), '#fff2cf', { p: [0, h / 2 + 0.045, 0], ao: 0 }), part(box(w * 0.76, 0.02, d * 0.78), BLUE, { p: [0, h / 2 + 0.056, 0], ao: 0 }),
    part(plate(Array.from({ length: 10 }, (_, i) => corner(i, i % 2 ? 0.13 : 0.31)), 0.03), '#ffd23f', { p: [0, h / 2 + 0.075, -0.17], r: [-Math.PI / 2, 0, 0], ao: 0 }),
  ]);
  const tray = rig.joint(body, 0, -0.02, 0.42);
  rig.put(tray, [
    part(box(w - 0.18, 0.05, 1.1), WOOD, { p: [0, -0.17, -0.42], ao: 0 }), part(box(w - 0.16, 0.36, 0.07), '#fff2cf', { p: [0, 0, 0.13], ao: 0 }), ...SIDES.map((s) => part(box(0.05, 0.34, 1.1), shade(WOOD, 0.85), { p: [s * (w / 2 - 0.1), 0, -0.42], ao: 0 })),
  ]);
  const crest = rig.joint(tray, 0, 0.06, -0.02);
  const fan = [-0.62, -0.3, 0.3, 0.62];
  rig.put(crest, fan.flatMap((k, i) => match(0.78, 0.045, { p: [k * 0.42 + Math.sin(k) * 0.36, Math.cos(k) * 0.38, (i % 2) * 0.05], r: [0, 0, -k] })));
  // The one in the middle is always alight.
  const torch = rig.joint(crest, 0, 0, 0);
  rig.put(torch, match(0.95, 0.055, { p: [0, 0.48, 0] }));
  const flame = rig.joint(torch, 0, 1.02, 0);
  rig.shine(flame, [lit(octa(0.17), '#ffc247', { s: [0.8, 1.7, 0.8], p: [0, 0.13, 0] })]);
  const burnt = rig.joint(tray, 0, -0.1, -0.02);
  rig.hidden.add(burnt.userData.bone);
  rig.put(burnt, [...fan, 0].flatMap((k, i) => match(0.6, 0.04, { p: [k * 0.42 + Math.sin(k) * 0.3, Math.cos(k) * 0.28, (i % 2) * 0.06], r: [0.5 * (i % 2), 0, -k * 1.3] }, true)));
  const smoke = spray(rig, Array.from({ length: 7 }, (_, i) => part(octa(0.07 + (i % 3) * 0.025), i % 2 ? '#ffd86a' : HEAD, { p: [Math.sin(i * 0.9 - 2.7) * 0.5, (i % 3) * 0.15, 0.2 + (i % 2) * 0.25], ao: 0 })), { at: [0, 0.8, 0.7], to: [0, 0.1, 0.6], heavy: true });
  return [
    manyLegs(rig, { body, hips: [[0.4, -0.2, 0.42], [0.4, -0.2, 0], [0.4, -0.2, -0.42]], foot: [0.42, 1.5], leg: [0.06, 0.06, 0.06], color: WOOD, bend: [0.16, 0.34, 0], step: 0.55, lift: 0.2, rear: 0.42, push: 0.24, sink: 0.2, fall: 'none', shoe: () => [part(ico(0.13, 0), HEAD, { p: [0, 0.1, 0], ao: 0 })] }),
    inStep(body, [0, 0.08, 0.05]),
    pose(tray, { wind: [0, 0, 0, 0, 0, -0.38], strike: [0, 0, 0, 0, 0, 0.42], rise: [0, 0, 0, 0, 0, -0.42], slam: [0, 0, 0, 0, 0, 0.5], draw: [0, 0, 0, 0, 0, 0.2], loose: [0, 0, 0, 0, 0, 0.35], guard: [0, 0, 0, 0, 0, -0.4], hit: [0, 0, 0, 0, 0, 0.2], death: [0, 0, 0, 0, 0, 0.3] }),
    pose(crest, { rest: [0.95], rise: [-1.3], slam: [0.3], draw: [-1.35], loose: [0.3], guard: [-0.9], hit: [-0.7] }), swing(crest, [0.06, 0, 0.05], 2.6), inStep(crest, [0.1, 0, 0.08], { lag: 1, twice: true }),
    pose(torch, { draw: [0, 0, 0, 0, 0.18], loose: [0, 0, 0, 0, 0.05] }),
    pose(flame, { tense: [0, 0, 0, 0, 0.06, 0, 0.5], burst: [0, 0, 0, 0, 0.05, 0, 0.7] }),
    (a) => {
      flame.scale.y *= 1 + Math.sin(a.time * 13) * 0.14 + Math.sin(a.time * 7.3) * 0.1;
      flame.rotation.z += Math.sin(a.time * 5) * 0.12 - a.go * 0.2;
      // One goes up after the other, then the box folds.
      const out = clamp(a.death * 2.4 - 0.1);
      flame.scale.multiplyScalar(Math.max(GONE, 1 + Math.sin(out * Math.PI) * 1.8 - out));
      crest.scale.setScalar(out > 0.75 ? GONE : 1);
      burnt.scale.setScalar(out > 0.75 ? 1 : GONE);
      const k = ease(clamp(a.death * 1.8 - 0.35));
      body.position.y -= k * 0.36;
      body.rotation.z += k * 0.12;
      body.rotation.y += k * 0.4;
      burnt.rotation.x += k * 0.9;
    },
    stretch(body, { death: [0.12, -0.45] }), above(body, [0.42, -0.24, 1.15], 0.07), above(body, [-0.42, -0.24, 1.15], 0.07),
    eyes(rig, body, [0.23, h / 2 + 0.1, 0.33], { look: 'angry', r: 0.12, color: '#fff0a8', socket: '#14304e', turn: 0, tilt: -1.15 }),
    smoke,
  ];
}, { size: 1, light: 1.35, rough: 0.85, height: 1.75, throws: { tint: '#ff8a3a', spark: '#ffe08a', size: 1, trail: 2, mouth: [1.2, 0.7] } });

const [YELLOW, TYRE, GLOW] = ['#f7b916', '#3c3346', '#a8fff0'];

/** The shift ended ages ago. Nobody told the barrow, and it would not have listened. */
export const headstrongBarrow = creature((rig) => {
  const r = 0.44;
  const body = rig.joint(null, 0, r, 0.78);
  const wheel = rig.joint(body);
  const LIE = [0, 0, Math.PI / 2];
  rig.put(wheel, [
    part(turned([[-0.13, 0.3], [-0.1, r], [0.1, r], [0.13, 0.3]], 12), TYRE, { r: LIE, ao: 0 }), part(turned([[-0.15, 0.26], [0.15, 0.26]], 10), '#ffe9b0', { r: LIE, ao: 0 }), part(cyl(0.1, 0.1, 0.42, 6), '#e0483a', { r: LIE, ao: 0 }),
    // Lumps in the tyre, so that it can be seen turning.
    ...Array.from({ length: 6 }, (_, i) => part(box(0.22, 0.09, 0.13), '#5a4c66', { p: [0, Math.cos((i / 6) * TAU) * r, Math.sin((i / 6) * TAU) * r], r: [(i / 6) * TAU, 0, 0], ao: 0 })),
  ]);
  const shaft = '#b9743c';
  rig.put(body, [
    ...SIDES.flatMap((s) => [
      part(tube([[s * 0.24, 0.02, 0.06], [s * 0.36, 0.2, -0.75], [s * 0.46, 0.34, -1.5], [s * 0.52, 0.78, -1.95]], 0.075, { sides: 6, steps: 7 }), shaft, { ao: 0 }),
      part(tube([[s * 0.49, 0.6, -1.8], [s * 0.54, 0.94, -2.06]], 0.115, { sides: 6, steps: 1 }), '#e0483a', { ao: 0 }),
    ]),
    // The tub: narrow below, its front sloping to the wheel.
    part(loft([[[-0.3, 0.12, -1.25], [0.3, 0.12, -1.25], [0.3, 0.12, -0.72], [-0.3, 0.12, -0.72]], [[-0.62, 0.68, -1.5], [0.62, 0.68, -1.5], [0.62, 0.68, -0.28], [-0.62, 0.68, -0.28]]]), grade('#c4780c', YELLOW, 0.12, 0.6), { ao: 0 }),
    part(plate([[-0.55, -1.43], [0.55, -1.43], [0.55, -0.35], [-0.55, -0.35]], 0.03), '#4a3040', { p: [0, 0.69, 0], r: FLAT, ao: 0 }),
    part(tube([[-0.62, 0.7, -0.28], [-0.62, 0.7, -1.5], [0.62, 0.7, -1.5], [0.62, 0.7, -0.28]].flatMap((p, i, l) => (i < 3 ? [p, p.map((n, k) => n + (l[i + 1][k] - n) * 0.5)] : [p])), 0.07, { sides: 5, steps: 12 }), '#ffd95e', { ao: 0 }),
    // A brow over the wheel: the front board, bent up.
    part(slab([[-0.64, -0.2], [0.64, -0.2], [0.72, 0.12], [0.5, 0.26], [0, 0.16], [-0.5, 0.26], [-0.72, 0.12]], 0.1, 0.03), YELLOW, { p: [0, 0.76, -0.2], r: [-0.62, 0, 0], ao: 0 }),
  ]);
  const load = rig.joint(body, 0, 0.72, -0.9);
  rig.put(load, [
    [0, 0.14, 0.02, 0.4], [-0.32, 0.06, 0.24, 0.26], [0.34, 0.05, 0.16, 0.27], [-0.3, 0.06, -0.3, 0.27], [0.28, 0.08, -0.32, 0.29], [0.04, 0.36, -0.08, 0.25],
  ].map(([x, y, z, k], i) => part(rough(dodeca(k), 0.05, i + 2), ['#7a6a94', '#584a70', '#9a8ab4'][i % 3], { p: [x, y, z], r: [i, i * 2, 0], ao: 0 })));
  rig.shine(load, [[-0.12, 0.42, 0.2, 0.13], [0.26, 0.28, 0.02, 0.12], [-0.22, 0.28, -0.2, 0.12], [0.1, 0.24, 0.36, 0.1], [0.05, 0.6, -0.1, 0.1]].map(([x, y, z, k], i) => lit(octa(k), GLOW, { p: [x, y, z], r: [i, i, 0] })));
  // It has got itself boots.
  const legs = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.38, 0.2, -1.22);
    const sole = -0.2 - r;
    rig.put(j, [part(cyl(0.07, 0.07, 0.5, 6), '#5a4c66', { p: [0, -0.2, 0], ao: 0 }), part(taper(0.2, 0.24, 0.24, 0.22, 0.26), '#8a4a2c', { p: [0, sole + 0.24, -0.02], ao: 0 }), part(taper(0.22, 0.26, 0.14, 0.34, 0.46), '#8a4a2c', { p: [0, sole + 0.11, 0.09], ao: 0 }), part(box(0.28, 0.06, 0.5), '#3c2630', { p: [0, sole + 0.03, 0.09], ao: 0 })]);
    return { s, j, sole };
  });
  const lump = (i, k) => part(rough(dodeca(k), 0.04, i), ['#7a6a94', '#9a8ab4', '#c8fff4'][i % 3], { p: [0, 0, 0], ao: 0 });
  return [
    (a) => {
      a.turns = a.stride / 1.1;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      wheel.rotation.x += a.stride / r + a.fly * 5 - a.crouch * 1.2 + a.death * (2 - a.death) * 9;
      // It never stands quite still, it paws.
      wheel.rotation.x += Math.sin(a.time * 2.4) * 0.3 * a.calm;
      body.position.x += a.shake;
      body.rotation.x += Math.abs(a.sway) * 0.1 + a.breath * 0.012;
      body.rotation.z += a.sway * 0.05;
      const down = ease(clamp(a.death * 1.7 - 0.2));
      body.rotation.z += down * 1.75;
      body.position.x += down * 0.2;
      body.position.y += Math.sin(down * Math.PI) * 0.35 + down * 0.14;
      load.scale.setScalar(Math.max(GONE, 1 - down * 1.3));
      legs.forEach(({ s, j }) => { j.rotation.x += Math.sin(a.turns * TAU + (s > 0 ? Math.PI : 0)) * 0.55 * a.go + down * (0.4 + s * 0.3); });
    },
    pose(body, { crouch: [-0.2, 0, 0, 0, 0, -0.35], fly: [0.12, 0, 0, 0, 0, 0.2], rise: [1.3, 0, 0, 0, 0.2, -0.25], slam: [-0.08, 0, 0, 0, 0, 0.1], draw: [-0.24, 0, 0, 0, 0, -0.3], loose: [0.85, 0, 0, 0, 0.05, 0.25], guard: [0.35, 0, 0, 0, 0, -0.1], hit: [-0.12, 0.15, 0, 0, 0, -0.2] }),
    pose(load, { rise: [0, 0, 0, 0, 0.04], slam: [0, 0, 0, 0, 0.42, 0, 0.12], draw: [0, 0, 0, 0, -0.1], loose: [0.4, 0, 0, 0, 0.35, 0.75, -0.55] }), inStep(load, [0, 0, 0, 0, 0.05], { twice: true }),
    legs.map(({ s, j, sole }) => [pose(j, { crouch: [0.3 * s], fly: [-0.9], rise: [-0.5 - s * 0.2], loose: [-0.4], slam: [0, 0, s * 0.25] }), above(j, [0, sole, 0], 0), above(j, [0, sole, 0.32], 0)]),
    eyes(rig, body, [0.29, 0.83, -0.12], { look: 'angry', r: 0.15, color: '#fff6d8', socket: '#4a2418', turn: 0.05, tilt: -0.62 }),
    spray(rig, Array.from({ length: 9 }, (_, i) => lump(i, 0.1 + (i % 3) * 0.05).translate(Math.sin(i * 2.4) * 0.6, (i % 3) * 0.2, Math.cos(i * 2.4) * 0.5)), { at: [0, 0.9, 0.9], to: [0, 0.2, 0.9], heavy: true }),
    remains(rig, Array.from({ length: 12 }, (_, i) => lump(i, 0.12 + (i % 4) * 0.05).translate(-1.0 + Math.sin(i * 2.4) * (0.35 + (i % 3) * 0.14), 0.14, -0.15 + Math.cos(i * 2.4) * (0.4 + (i % 4) * 0.12))), { from: 0.3, till: 0.65 }),
  ];
}, { size: 0.92, light: 1.25, rough: 0.65, height: 1.7, throws: { tint: '#a8fff0', spark: '#ffffff', size: 1.3, trail: 1, mouth: [1.2, 0.8], lands: 'splash' } });
