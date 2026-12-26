import { Color, Quaternion, Vector3 } from 'three';
import {
  FLAT, SIDES, TAU, above, box, creature, cyl, disc, dodeca, eyes, fourLegs, grade, hop, hull, ico, inStep, lit, octa, part, plate, pose, rough, shade, slab, spray, stretch, swing, taper, torus, trail, tube, turned, twoLegs,
} from './kit.js';

const STEEL = '#f1f5f8';
const IRON = '#66748f';
const RUST = '#c65a2c';
const HOT = '#ffb03a';

const Y = new Vector3(0, 1, 0);
const P = new Vector3();
const D = new Vector3();
const Q = new Quaternion();
const place = (j, at, out) => {
  out.set(...at);
  for (let o = j; o.userData.at; o = o.parent) out.multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);
  return out;
};
/** A neck of `n` rings on a pipe, between a point of one joint and a point of another: pressed together when they are close, wide apart when they are not. */
function neck(rig, [A, a], [B, b], n, ring, r, color) {
  rig.span(A, a, B, b, r, r * 0.9, color, { seg: 7 });
  const [from, to] = [[A, a], [B, b]].map(([j, at]) => j.userData.rest.clone().add(new Vector3(...at)));
  const rings = Array.from({ length: n }, (_, i) => {
    const t = (i + 0.6) / n;
    const j = rig.joint(null, ...from.clone().lerp(to, t).toArray());
    rig.put(j, ring(t));
    return { j, t };
  });
  rig.late.push(() => {
    place(A, a, P);
    place(B, b, D).sub(P);
    const long = D.length();
    Q.setFromUnitVectors(Y, D.clone().divideScalar(long));
    for (const { j, t } of rings) {
      j.position.copy(P).addScaledVector(D, t);
      j.quaternion.copy(Q);
    }
  });
}

/**
 * A hammerhead that lived too deep. The water pressed its body into a crushed can and its head into an anvil, and on the
 * anvil it carries what it is working on: a sword, red-hot, and every blow against the floor makes it a little better.
 */
export const anvilhead = creature((rig) => {
  const body = rig.joint(null, 0, 1.0, -0.15);
  const can = rig.joint(body);
  // Pressed in folds, front to back.
  const folds = [[-1.5, 0.52, 0.36], [-1.02, 0.86, 0.5], [-0.6, 1.1, 0.6], [-0.16, 1.24, 0.66], [0.28, 1.2, 0.64], [0.68, 0.98, 0.54]];
  const skin = folds.flatMap(([z, w, h], i) => [[z - 0.12, 0.02, w * 0.84, h * 0.84], [z, 0.03, w, h], [z + 0.14, 0.03, w * 0.99, h * 0.98], ...(i === 5 ? [[z + 0.34, 0, w * 0.7, h * 0.72]] : [])]);
  const [edge, crease] = ['#ee8a4a', '#7c3226'].map((c) => grade(shade(RUST, 0.5), c, -0.35, 0.4));
  const near = (z) => Math.min(...folds.map(([f]) => Math.abs(z - f - 0.07)));
  rig.put(can, [
    part(rough(hull(skin, 13, 0.6), 0.03, 7), (x, y, z) => (near(z) < 0.1 ? edge : crease)(x, y)),
    // Rivets that have not given way yet.
    ...[1, 3, 4].flatMap((i) => [-0.85, 0.85].map((a) => part(ico(0.085, 0), '#ffd9a0', { p: [Math.sin(a) * folds[i][1], 0.03 + Math.cos(a) * folds[i][2] * 1.02, folds[i][0] + 0.07], ao: 0 }))),
    // The fin has been folded over once, and straightened by somebody with a hammer.
    part(slab([[-0.5, 0], [-0.1, 0.5], [0.16, 0.92], [0.62, 1.12], [0.5, 0.62], [0.6, 0]], 0.24, 0.05), grade(IRON, STEEL, 0.1, 1.0), { p: [0, 0.56, -0.2], r: [0, Math.PI / 2, 0] }),
    ...SIDES.flatMap((s) => [0.12, 0.42].map((z) => part(ico(0.07, 0), STEEL, { p: [s * 0.14, 0.76, -0.18 - z], ao: 0 }))),
  ]);
  const tails = [rig.joint(body, 0, 0.02, -1.5)];
  tails.push(rig.joint(tails[0], 0, 0.02, -0.5));
  rig.put(tails[0], [part(hull([[-0.6, 0.02, 0.13, 0.16], [-0.3, 0.01, 0.24, 0.22], [-0.24, 0.01, 0.32, 0.27], [-0.06, 0, 0.36, 0.3], [0.1, 0, 0.3, 0.26]], 9), (x, y, z) => (z > -0.27 && z < 0.02 ? edge : crease)(x, y + 0.3))]);
  rig.put(tails[1], [part(slab([[-0.1, -0.06], [0.3, 0.44], [0.78, 0.86], [0.5, 0.3], [0.42, 0.02], [0.62, -0.4], [0.2, -0.22]], 0.17, 0.04), grade(IRON, STEEL, -0.1, 0.7), { r: [0, Math.PI / 2, 0] })]);

  const head = rig.joint(body, 0, 0.02, 1.74);
  neck(rig, [body, [0, 0.12, 0.6]], [head, [0, 0.52, -0.2]], 5, (t) => [part(turned([[-0.1, 0.36], [-0.05, 0.52 - t * 0.08], [0.05, 0.52 - t * 0.08], [0.1, 0.36]], 10), t * 5 % 2 < 1 ? '#ee8a4a' : '#b04c2a')], 0.34, '#5a2a2c');
  rig.put(head, [
    // Foot, waist, block, table and horn, as in every smithy. It lies crosswise, like the head it used to be.
    part(taper(0.94, 1.76, 0.34, 0.6, 1.1), grade(shade(IRON, 0.78), '#8896b0', 0, 0.34), { p: [0, 0.17, 0] }),
    part(taper(1.2, 0.74, 0.4, 0.74, 0.5), grade(shade(IRON, 0.8), shade(IRON, 0.62), 0.3, 0.72), { p: [0.05, 0.52, 0] }),
    part(taper(1.8, 1.7, 0.36, 0.94, 0.88), grade(IRON, '#aab7cb', 0.7, 1.02), { p: [0.3, 0.86, 0] }),
    part(box(1.72, 0.07, 0.88), STEEL, { p: [0.31, 1.07, 0], ao: 0 }),
    part(taper(0.36, 0.34, 0.26, 0.8, 0.76), '#93a1b8', { p: [-0.76, 0.85, 0] }),
    part(hull([[0, 0, 0.39, 0.22], [0.36, 0.02, 0.35, 0.2], [0.76, 0.07, 0.22, 0.14], [1.06, 0.14, 0.05, 0.04]], 9), grade('#8b98b0', STEEL, 0.7, 1.06), { p: [-0.9, 0.84, 0], r: [0, -Math.PI / 2, 0] }),
    // Hardy hole.
    part(box(0.17, 0.02, 0.17), '#2a2f45', { p: [0.98, 1.11, -0.2], ao: 0 }),
    // It still has its own teeth.
    ...Array.from({ length: 7 }, (_, i) => part(taper(0.19, 0.02, 0.22, 0.09, 0.05), '#fffaf0', { p: [(i - 3) * 0.2, 0.17 - (i % 2) * 0.02, 0.5], r: [-0.5, 0, 0], ao: 0 })),
    part(box(1.4, 0.07, 0.08), '#20243a', { p: [0, 0.29, 0.41], r: [-0.5, 0, 0], ao: 0 }),
  ]);
  const sword = rig.joint(head, 0.12, 1.16, 0.02);
  rig.shine(sword, [lit(slab([[-1.5, 0], [-1.2, 0.15], [0.55, 0.17], [0.55, -0.17], [-1.2, -0.15]], 0.1, 0.03), '#ff8426', { r: [-Math.PI / 2, 0, 0] }), lit(slab([[-1.25, 0], [0.5, 0.05], [0.5, -0.05]], 0.05, 0.01), '#fff0a8', { p: [0, 0.06, 0], r: [-Math.PI / 2, 0, 0] })]);
  rig.put(sword, [part(box(0.12, 0.13, 0.62), '#4a3340', { p: [0.6, 0, 0], ao: 0 }), part(box(0.44, 0.1, 0.12), '#7a4636', { p: [0.86, 0, 0], ao: 0 })]);

  const sparks = Array.from({ length: 16 }, (_, i) => {
    const a = i * 2.4;
    const r = 0.7 + (i % 4) * 0.28;
    return lit(octa(0.07 + (i % 3) * 0.03), i % 2 ? '#fff0a8' : HOT, { p: [Math.sin(a) * r * 1.3, 0.1 + (i % 5) * 0.28, Math.cos(a) * r], r: [i, i, 0], s: [0.7, 1.7, 0.7] });
  });
  return [
    fourLegs(rig, {
      body, front: { hip: [0.86, -0.14, 0.42], foot: [1.18, 0.5] }, back: { hip: [0.74, -0.12, -0.9], foot: [1.08, -1.15] }, gait: 'amble',
      leg: [0.36, 0.3, 0.27], color: '#a1452b', shin: '#c9622f', step: 0.75, lift: 0.22, bend: [0.16, 0.06, 0.06], bob: 0.05, roll: 0.05, rear: 0.32, push: 0.3, sink: 0.26, fall: 'none',
      shoe: () => [part(taper(0.5, 0.72, 0.26, 0.5, 0.76), grade(IRON, '#a9b6c9', 0, 0.26), { p: [0, 0.13, 0.06] }), ...[-1, 0, 1].map((x) => part(taper(0.13, 0.17, 0.14, 0.1, 0.2), STEEL, { p: [x * 0.22, 0.07, 0.46], ao: 0 }))],
    }),
    pose(body, { death: [0, 0, 0, 0, -0.74] }), stretch(can, { tense: [0.04, 0.05], burst: [0.03, -0.12], death: [0.42, -0.78] }),
    trail(tails, { sway: [0, 0.26, 0], speed: 1.6, lag: 0.8, whip: [0, 0.5, 0] }), pose(tails[0], { rest: [0.12], rise: [0.35], slam: [-0.3], hit: [0.2] }), pose(tails[1], { rise: [0.2], death: [0, 0, 1.3] }),
    above(tails[1], [0, -0.4, -0.6], 0.1),
    pose(head, {
      rest: [-0.42, 0, 0, 0, 0.1], wind: [-0.25, -0.5, 0.15, 0, 0.6, -0.3], strike: [0.6, 0.35, 0, 0, -0.7, 0.6], rise: [-0.1, 0, 0, 0, 1.15, -0.35], slam: [0.5, 0, 0, 0, -1.1, 0.55],
      crouch: [0.55, 0, 0, 0, -0.45, -0.55], fly: [-0.1, 0, 0, 0, -0.05, 0.85], draw: [-0.4, 0, 0, 0, 0.7, -0.2], loose: [0.3, 0, 0, 0, -0.7, 0.4],
      guard: [0.6, 0, 0, 0, -0.1, -0.4], hit: [-0.4, 0.2, 0.2, 0, 0.2, -0.3], death: [0.42, 0.35, 0.05, 0.1, -0.32, 0.15],
    }), swing(head, [0.02, 0.05, 0, 0, 0.02], 1.3), inStep(head, [0, 0.06, 0.05], { lag: 0.5 }), inStep(head, [0.04, 0, 0, 0, 0.05, 0], { twice: true }),
    SIDES.map((s) => above(head, [s * 0.75, 0, 0.5], 0.05)), above(head, [0, 0, -0.5], 0.05),
    // With every blow the sword jumps, and lands where it was.
    pose(sword, { burst: [0, 0.1, 0, 0, 0.12], slam: [0, 0.3, 0.12, 0, 0.3], death: [0.14, 0.9, 0.3, -0.9, -0.78, 0.75], hit: [0, 0.2, 0.1, 0, 0.15] }),
    eyes(rig, head, [0.6, 0.87, 0.48], { r: 0.16, look: 'angry', color: '#ffd23e', socket: '#20243a', turn: 0.12, tilt: -0.3 }),
    spray(rig, sparks, { at: [0, 0.1, 2.0], to: [0, 0.35, 0.3], light: true, heavy: true }),
  ];
}, { size: 1, light: 1.5, rough: 0.5, metal: 0.18, height: 2.7, throws: { tint: '#ff8a2e', spark: '#ffe39a', size: 1.1, trail: 1.2, mouth: [1.6, 1.8] } });

const COPPER = '#dd8648';
const BRASS = '#f4bd45';
const DIAL = '#fff6df';

/** It has been counting the water above the halls since they were built, and has been in the red ever since. It takes that personally. */
export const needleInTheRed = creature((rig) => {
  const body = rig.joint(null, 0, 1.62, 0);
  const on = (a, r) => [-Math.sin(a) * r, Math.cos(a) * r];
  rig.put(body, [
    part(turned([[-0.42, 0.24], [-0.3, 0.52], [-0.06, 0.7]], 14), grade('#a5522f', COPPER, -0.4, 0), { r: [Math.PI / 2, 0, 0] }),
    part(turned([[-0.08, 0.72], [0.0, 0.79], [0.16, 0.79], [0.22, 0.72]], 14), BRASS, { r: [Math.PI / 2, 0, 0] }),
    part(plate(disc(0.67, 16), 0.05), DIAL, { p: [0, 0, 0.21], ao: 0 }),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = -2.2 + i * 0.55;
      const [x, y] = on(a, 0.52);
      return part(box(i % 2 ? 0.035 : 0.055, i % 2 ? 0.1 : 0.17, 0.03), '#2d2440', { p: [x, y, 0.24], r: [0, 0, a], ao: 0 });
    }).slice(0, 6),
    // Eight bolts round the rim.
    ...Array.from({ length: 8 }, (_, i) => part(ico(0.06, 0), '#fff0b8', { p: [...on((i + 0.5) * TAU / 8, 0.755), 0.2], ao: 0 })),
    // A maker's plate on the back, so far as it can be read.
    part(box(0.4, 0.2, 0.06), DIAL, { p: [0, 0.12, -0.4], r: [0.35, 0, 0], ao: 0 }), ...[0.05, -0.03].map((y) => part(box(0.28, 0.03, 0.03), '#5a3a3a', { p: [0, 0.13 + y, -0.44], r: [0.35, 0, 0], ao: 0 })),
    // T-piece below, and the stem of the valve above.
    part(cyl(0.17, 0.2, 0.34, 8), COPPER, { p: [0, -0.8, -0.06] }), part(cyl(0.18, 0.18, 0.7, 8), COPPER, { p: [0, -0.94, -0.06], r: [0, 0, Math.PI / 2] }), ...SIDES.map((s) => part(cyl(0.24, 0.24, 0.1, 8), BRASS, { p: [s * 0.32, -0.94, -0.06], r: [0, 0, Math.PI / 2] })),
    part(cyl(0.1, 0.16, 0.34, 7), BRASS, { p: [0, 0.88, -0.06] }),
  ]);
  const red = Array.from({ length: 7 }, (_, i) => 0.95 + (i / 6) * 1.25);
  rig.shine(body, [lit(plate([...red.map((a) => on(a, 0.63)), ...red.toReversed().map((a) => on(a, 0.34))], 0.03), '#ff1a12', { p: [0, 0, 0.245] })]);
  const needle = rig.joint(body, 0, 0, 0.29);
  rig.put(needle, [part(slab([[-0.075, -0.2], [0.075, -0.2], [0.05, 0.3], [0, 0.6], [-0.05, 0.3]], 0.05, 0.01), '#2d2440', { ao: 0 }), part(cyl(0.12, 0.12, 0.08, 9), BRASS, { r: [Math.PI / 2, 0, 0], ao: 0 })]);
  const wheel = rig.joint(body, 0, 1.08, -0.06);
  rig.put(wheel, [
    part(torus(0.4, 0.085, 11), '#e0382f', { r: FLAT }), ...[0, 1, 2].map((i) => part(box(0.74, 0.07, 0.09), '#b82a2c', { r: [0, (i * Math.PI) / 3, 0] })), part(cyl(0.12, 0.14, 0.14, 7), BRASS, { p: [0, 0.03, 0] }),
  ]);
  const steam = Array.from({ length: 11 }, (_, i) => part(ico(0.13 + (i % 3) * 0.07, 0), i % 2 ? '#ffffff' : '#dcefee', { p: [Math.sin(i * 2.4) * (0.2 + i * 0.05), Math.cos(i * 1.7) * 0.25, i * 0.12], r: [i, i, 0], ao: 0 }));
  const before = rig.joints.length;
  const walk = twoLegs(rig, {
    body, hip: [0.34, -0.94, -0.06], foot: [0.46, 0.04], leg: [0.15, 0.15, 0.15], color: COPPER, step: 0.52, lift: 0.2, bend: [0.24, 0.02, 0.06], bob: 0.06, roll: 0.16, rear: 0.26, push: 0.24, sink: 0.16, fall: 'back',
    shoe: () => [part(cyl(0.28, 0.3, 0.09, 8), BRASS, { p: [0, 0.045, 0] }), part(cyl(0.17, 0.19, 0.12, 8), COPPER, { p: [0, 0.14, 0] }), ...[0, 1, 2, 3].map((i) => part(ico(0.05, 0), '#fff0b8', { p: [Math.sin(i * 1.571 + 0.8) * 0.22, 0.1, Math.cos(i * 1.571 + 0.8) * 0.22], ao: 0 }))],
  });
  // Elbows in the pipes; the kit adds foot and knee for each leg.
  rig.joints.slice(before).filter((_, i) => i % 2).forEach((knee) => rig.put(knee, [part(dodeca(0.2), BRASS)]));
  return [
    walk,
    pose(body, { rest: [-0.5], wind: [-0.1, 0.25], strike: [0.25, -0.1, 0, 0, -0.16, 0.2], rise: [-0.1, 0, 0, 0, 0.2, 0, 0.2], slam: [0.12, 0, 0, 0, -0.5, 0, -0.05], draw: [-0.12, 0, 0, 0, 0.08, 0, 0.14], loose: [0.2, 0, 0, 0, -0.1, 0.1], guard: [0.3], death: [0.5, 0.2] }),
    // Trembles in the last of the green; with every wind-up it climbs, and stands in the red when the blow comes.
    pose(needle, { rest: [0, 0, -1.3], tense: [0, 0, 2.95], burst: [0, 0, 3.3], hit: [0, 0, 1.6], go: [0, 0, 0.7], death: [0, 0, 15] }), swing(needle, [0, 0, 0.12], 5.3), swing(needle, [0, 0, 0.1], 3.1),
    (a) => { needle.rotation.z += Math.sin(a.time * 47) * 0.1 * a.tense; wheel.rotation.y += a.time * 0.5 * a.live + (a.wind + a.rise + a.draw) * 3.2; },
    pose(wheel, { tense: [0, 0, 0, 0, 0.1], burst: [0, 0, 0, 0, -0.06], death: [0.9, 0, 0.6, 0.95, 0.1, 0.5] }), inStep(wheel, [0, 0, -0.08], { lag: 1 }),
    spray(rig, steam, { at: [0, 0.9, 0.6], to: [0, 0.35, 0.7], heavy: true }),
  ];
}, { size: 0.76, light: 1.15, rough: 0.45, metal: 0.15, throws: { tint: '#ffffff', spark: '#ff6a4a', size: 0.9, trail: 1.4, mouth: [1.3, 0.6] } });

const PINK = '#fb8d92';
const DEEP = '#a83460';
const BLUSH = '#ffd0bf';
const TEAR = '#a9f0ff';

/** Where it comes from it is slim and rather handsome. Nobody up here has ever seen it like that, and it is sorry. Also about your leg. */
export const sorryFish = creature((rig) => {
  const base = rig.joint();
  const plain = (c) => { const k = new Color(c); return () => k; };
  rig.put(base, [
    part(rough(hull([[-1.1, 0.16, 0.24, 0.15], [-0.8, 0.28, 0.6, 0.3], [-0.35, 0.42, 0.9, 0.52], [0.1, 0.44, 1.02, 0.56], [0.5, 0.36, 1.04, 0.44], [0.86, 0.22, 0.98, 0.26], [1.1, 0.12, 0.8, 0.12]], 13, 0.5), 0.03, 11), grade(DEEP, PINK, 0, 0.66)),
    // What does not hold together lies round it.
    ...[[0.98, 0.32, 0.36, 0.34], [0.92, -0.24, 0.33, 0.27], [0.58, -0.72, 0.3, 0.22]].flatMap(([x, z, r, h]) => SIDES.map((s) => part(ico(r, 1), grade(DEEP, '#ee7486', 0, 0.36), { p: [s * x, h * 0.92, z], s: [1, h / r, 1.15], ao: 0 }))),
    // Pale blotches down the back.
    ...[[0.2, 0.98, -0.05, 0.17], [-0.28, 0.93, -0.3, 0.2], [0.3, 0.8, -0.55, 0.14], [-0.1, 0.68, -0.78, 0.13], [-0.58, 0.82, 0.02, 0.12], [0.64, 0.74, -0.14, 0.13]].map(([x, y, z, r]) => part(ico(r, 0), BLUSH, { p: [x, y - 0.03, z], s: [1, 0.35, 1], ao: 0 })),
  ]);
  // The mouth lies on the slope of the face, and its corners have only ever gone down.
  const lip = (k, y, z) => [[-0.74, -0.34, 0.24], [-0.6, -0.1, 0.12], [-0.32, 0.08, 0.02], [0, 0.13, 0], [0.32, 0.08, 0.02], [0.6, -0.1, 0.12], [0.74, -0.34, 0.24]].map(([a, b, c]) => [a * k, b + y, c + z]);
  const upper = rig.joint(base, 0, 0.42, 0.86);
  const lower = rig.joint(base, 0, 0.3, 0.98);
  const gape = rig.joint(base, 0, 0.36, 0.95);
  rig.put(upper, [part(tube(lip(1, 0, 0), (t) => 0.13 - Math.abs(t - 0.5) * 0.1, { sides: 6, steps: 14 }), BLUSH, { ao: 0 })]);
  rig.put(lower, [part(tube(lip(0.72, -0.04, 0.02).map(([x, y, z]) => [x, y < -0.15 ? y * 0.72 : y, z]), (t) => 0.15 - Math.abs(t - 0.5) * 0.12, { sides: 6, steps: 12 }), '#ee7486', { ao: 0 })]);
  rig.put(gape, [part(hull([[-0.2, 0, 0.2, 0.05], [-0.1, 0, 0.46, 0.09], [0.06, 0, 0.6, 0.1], [0.24, -0.02, 0.56, 0.08], [0.34, -0.02, 0.3, 0.05]], 10), '#4d1434', { r: [0.7, 0, 0], ao: 0 }), part(hull([[-0.02, 0.06, 0.16, 0.05], [0.14, 0.08, 0.28, 0.08], [0.28, 0.05, 0.18, 0.05]], 8), '#ff7f8c', { r: [0.7, 0, 0], ao: 0 })]);
  const nose = rig.joint(base, 0, 0.88, 0.36);
  rig.put(nose, [part(rough(hull([[-0.2, 0, 0.16, 0.12], [0.04, 0, 0.22, 0.18], [0.3, -0.1, 0.29, 0.23], [0.48, -0.2, 0.28, 0.21], [0.62, -0.28, 0.14, 0.11]], 9), 0.015, 3), grade('#d9486a', '#ff7f8c', -0.35, 0.05), { ao: 0 })]);
  const tail = rig.joint(base, 0, 0.18, -1.02);
  rig.put(tail, [part(plate([[0, 0], [0.42, 0.3], [0.3, 0.42], [0.12, 0.38], [0, 0.48], [-0.12, 0.38], [-0.3, 0.42], [-0.42, 0.3]], 0.09), '#ee7486', { r: [-Math.PI / 2 + 0.25, 0, Math.PI], p: [0, 0, 0.05] })]);
  const flippers = SIDES.map((s) => {
    const j = rig.joint(base, s * 1.08, 0.34, 0.1);
    const [pale, dark] = [BLUSH, '#ee7486'].map(plain);
    rig.put(j, [part(plate([[0, -0.16], [0.44, -0.26], [0.58, -0.1], [0.46, -0.02], [0.56, 0.1], [0.4, 0.2], [0, 0.16]].map(([x, y]) => [s * x, y]), 0.09), (x) => (Math.abs(x) > 0.42 ? pale : dark)(), { r: [Math.PI / 2, 0, 0], ao: 0 })]);
    return { j, s };
  });
  // Round eyes, and lids that hang down on the outside.
  const eyeballs = SIDES.map((s) => {
    const j = rig.joint(base, s * 0.52, 0.76, 0.46);
    rig.put(j, [part(ico(0.25, 1), '#fff8ea', { ao: 0 }), part(ico(0.15, 1), '#33142e', { p: [s * -0.03, 0.08, 0.15], ao: 0 })]);
    const lid = rig.joint(j);
    rig.put(lid, [part(turned([[0.05, 0.285], [0.13, 0.25], [0.23, 0.15], [0.28, 0]], 9), '#d9486a', { r: [-0.75, 0, s * -0.42], ao: 0 })]);
    return { j, lid, s };
  });
  const tears = SIDES.map((s) => {
    const j = rig.joint(base, s * 0.56, 0.62, 0.74);
    rig.shine(j, [lit(ico(0.12, 0), TEAR, { s: [0.85, 0.75, 1.5], r: [0.8, 0, 0] })]);
    return { j, s };
  });
  const drops = Array.from({ length: 12 }, (_, i) => lit(ico(0.07 + (i % 3) * 0.03, 0), TEAR, { p: [Math.sin(i * 2.4) * (0.4 + (i % 4) * 0.2), (i % 5) * 0.16, Math.cos(i * 2.4) * (0.4 + (i % 4) * 0.2)], s: [0.8, 1.5, 0.8] }));
  return [
    hop(rig, { base, w: 2, d: 2.1, far: 0.8, high: 0.3, squash: 0.34, pound: 0.4, lean: 0.12, rear: 0.16, fall: 'sink' }),
    stretch(base, { wind: [-0.06, 0.3], rise: [-0.12, 0.2], fly: [-0.1, 0.2], draw: [0.02, 0.36], loose: [0.12, -0.25], death: [0, -0.45] }),
    pose(base, { tense: [0, 0, 0, 0, 0.07], loose: [0, 0, 0, 0, 0.05] }),
    // Everything on it goes on moving after the rest has stopped.
    (a) => { const w = Math.sin(a.time * 11) * (a.go * 0.05 + a.hit * 0.1 + a.burst * 0.05); base.scale.x *= 1 + w; base.scale.z *= 1 - w; },
    pose(nose, { wind: [-1.0, 0, 0, 0, 0.05], strike: [0.4], crouch: [0.3], fly: [-0.9], draw: [-0.6], loose: [0.4], hit: [-0.6, 0, 0.5], death: [0.35, 0, 0, 0, -0.1], guard: [0.3] }), swing(nose, [0.05, 0, 0.08], 1.9), inStep(nose, [-0.35, 0, 0], { lag: 0.8 }),
    pose(upper, { wind: [0, 0, 0, 0, 0.1, -0.1], strike: [0, 0, 0, 0, 0, 0.14, 0.14], draw: [0, 0, 0, 0, 0.05, -0.05], loose: [0, 0, 0, 0, 0, 0.08], fly: [0, 0, 0, 0, 0.08, -0.05] }),
    pose(lower, { wind: [0, 0, 0, 0, -0.1, 0.24, 0.05], strike: [0, 0, 0, 0, 0.05, 0.17, 0.14], draw: [0, 0, 0, 0, -0.08, 0.17], loose: [0, 0, 0, 0, -0.02, 0.12], fly: [0, 0, 0, 0, -0.08, 0.12], hit: [0, 0, 0, 0, -0.05, 0.1] }), swing(lower, [0, 0, 0.03, 0, 0.014], 7),
    SIDES.map((s) => [above(upper, [s * 0.74, -0.34, 0.24], 0.08), above(lower, [s * 0.53, -0.28, 0.24], 0.1)]),
    pose(gape, { rest: [0, 0, 0, 0, -0.02, -0.05, -0.55], wind: [0, 0, 0, 0, 0.02, 0.22, 1.3], draw: [0, 0, 0, 0, 0.02, 0.16, 1.0], fly: [0, 0, 0, 0, 0.02, 0.16, 1.0], strike: [0, 0, 0, 0, 0, 0.15], hit: [0, 0, 0, 0, 0.02, 0.12, 0.8] }),
    flippers.map(({ j, s }, i) => [swing(j, [0, 0, s * 0.12], 2.4, i), inStep(j, [0, 0, s * 0.7]), pose(j, { wind: [0, 0, s * 0.6], strike: [0, -s * 0.4, -s * 0.2], fly: [0, 0, s * 0.9], draw: [0, 0, s * 0.8], loose: [0, 0, -s * 0.1], death: [0, 0, -s * 0.15] })]),
    swing(tail, [0, 0.3, 0], 2.1), pose(tail, { tense: [0.5], burst: [-0.1], fly: [0.6] }), above(tail, [0, 0, -0.45], 0.08),
    eyeballs.map(({ j, lid, s }) => [
      pose(j, { tense: [0, 0, 0, 0, 0.05, 0, 0.2], death: [0, 0, 0, s * 0.08, -0.05] }), pose(lid, { tense: [-0.3], burst: [0.4], hit: [0.8], guard: [0.8], death: [1.0] }),
      (a) => { const t = a.time % 3.7; lid.rotation.x += t < 0.3 ? Math.sin((t / 0.3) * Math.PI) * 1.1 * a.live : 0; },
    ]),
    // One tear after the other runs down past the mouth.
    tears.map(({ j, s }) => (a) => {
      const t = (a.time * 0.45 + (s > 0 ? 0.5 : 0)) % 1;
      const k = Math.min(1, t * 1.6);
      j.position.x += s * k * 0.2;
      j.position.y -= k * k * 0.46;
      j.position.z += k * 0.3;
      j.scale.setScalar(Math.max(0.001, Math.min(1, t * 5) * (t > 0.7 ? (1 - t) / 0.3 : 1) * a.live));
    }),
    spray(rig, drops, { at: [0, 0.5, 0.6], to: [0, 0.35, 0.5], light: true }),
  ];
}, { size: 0.86, light: 1.3, rough: 0.4, throws: { tint: TEAR, spark: '#ffffff', size: 0.9, trail: 0.6, mouth: [0.8, 0.8], lands: 'splash' } });
