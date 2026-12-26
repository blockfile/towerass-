import { CatmullRomCurve3, Vector3 } from 'three';
import {
  FLAT, SIDES, TAU, above, arm, box, cloth, creature, cyl, eyes, grade, hand, ico, inStep, lit, loft, manyLegs, march, part, plate, pose, remains, rough, shade, spray, stretch, swing, taper, torus, trail, tube, turned,
} from './kit.js';

const FOAM = '#f3fbf4';
const BRONZE = '#d99a45';
const STONE = '#b9b3a4';

const curve = (points) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
/** A body that bends in the plane of its own back: [[y, z, half width, half depth], ...] from the ground to the tip; its inner side is hollow. */
const bow = (list, seg = 10, steps = 15) => {
  const [line, girth] = [curve(list.map(([y, z]) => [0, y, z])), curve(list.map(([, , w, h]) => [w, h, 0]))];
  return loft(Array.from({ length: steps + 1 }, (_, i) => {
    const [p, d, g] = [line.getPoint(i / steps), line.getTangent(i / steps), girth.getPoint(i / steps)];
    return Array.from({ length: seg }, (_, k) => {
      const [x, out] = [Math.sin((k / seg) * TAU), Math.cos((k / seg) * TAU)];
      const h = out * g.y * (out < 0 ? 0.55 : 1);
      return [x * g.x, p.y + h * d.z, p.z - h * d.y];
    });
  }));
};
/** Weights for it: each joint has full say at its own stop, 0..1 of the way from the first point to the last. */
const bent = (list, joints, stops) => {
  const way = curve(list.map(([y, z]) => [0, y, z])).getPoints(40);
  return (x, y, z) => {
    const near = way.reduce((best, p, i) => (Math.hypot(p.y - y, p.z - z) < Math.hypot(way[best].y - y, way[best].z - z) ? i : best), 0) / 40;
    const next = stops.findIndex((s) => s > near);
    if (next === 0) return [[joints[0], 1]];
    if (next < 0) return [[joints.at(-1), 1]];
    const k = (near - stops[next - 1]) / (stops[next] - stops[next - 1]);
    return [[joints[next - 1], 1 - k], [joints[next], k]];
  };
};
const V = new Vector3();
const place = (j, at) => {
  V.set(...at);
  for (let o = j; o.userData.at; o = o.parent) V.multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);
  return V;
};
/** A chain of `n` links between two points on two joints, wherever they go; it sags by `sag`. */
function chain(rig, [A, a], [B, b], n, { sag = 0.3, r = 0.11, colors }) {
  const from = A.userData.rest.clone().add(new Vector3(...a));
  const to = B.userData.rest.clone().add(new Vector3(...b));
  const dip = from.clone().add(to).multiplyScalar(0.5).add(new Vector3(0, -sag * 2, 0));
  const ends = [from, dip, to].map((p) => rig.joint(null, ...p.toArray()));
  const shares = (t) => [(1 - t) ** 2, 2 * t * (1 - t), t * t];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const s = shares(t);
    const at = from.clone().multiplyScalar(s[0]).addScaledVector(dip, s[1]).addScaledVector(to, s[2]);
    const way = to.clone().sub(from);
    const own = ends[0].userData.rest;
    rig.soft(ends[0], [part(torus(r, r * 0.34, 7), colors[i % 2], { p: at.sub(own).toArray(), r: [0.5 + (i % 2) * 1.4, Math.atan2(-way.z, way.x), 0], s: [1.35, 1, 1] })], () => ends.map((j, k) => [j, s[k]]));
  }
  rig.late.push((a2) => {
    ends[0].position.copy(place(A, a));
    ends[2].position.copy(place(B, b));
    ends[1].position.copy(ends[0].position).add(ends[2].position).multiplyScalar(0.5);
    ends[1].position.y = Math.max(0.1, ends[1].position.y - sag * 2 * (1 - a2.tense * 0.9));
  });
}

/**
 * A mooring bollard that was told to hold the sea, and does: by a collar, on a short chain. The sea has got used to it
 * and bites whoever comes to the gate.
 */
export const tidewarden = creature((rig) => {
  const base = rig.joint(null, 0.62, 0, 0.42);
  const top = rig.joint(base, 0, 1.0, 0);

  // The warden: a block of the quay, and the bollard on it.
  rig.put(base, [
    part(rough(taper(1.36, 1.5, 0.34, 1.16, 1.3), 0.03, 5), STONE, { p: [0, 0.17, 0] }),
    part(taper(1.3, 1.34, 0.06, 1.1, 1.14), shade(STONE, 1.12), { p: [0, 0.35, 0] }),
    ...SIDES.flatMap((s) => SIDES.map((f) => part(cyl(0.09, 0.1, 0.1, 6), '#6b5a5c', { p: [s * 0.54, 0.42, f * 0.44] }))),
    part(turned([[0.36, 0.56], [0.48, 0.54], [0.6, 0.4], [1.02, 0.36]], 10), grade('#6e3f2c', BRONZE, 0.3, 1.1)),
    ...[0.66, 0.84].map((y, i) => part(torus(0.43, 0.085, 11), i ? '#8b93a6' : '#6c7388', { p: [0, y, 0], r: [Math.PI / 2 + (i ? 0.1 : -0.08), 0, i] })),
  ]);
  rig.put(top, [
    part(turned([[-0.06, 0.36], [0.06, 0.44], [0.16, 0.74], [0.32, 0.8], [0.52, 0.62], [0.64, 0.3], [0.67, 0]], 11), grade('#9c5e30', '#f0bd66', 0, 0.62)),
    part(torus(0.79, 0.05, 11), '#ffdf97', { p: [0, 0.26, 0], r: FLAT }),
    // Rope has worn it bright on top.
    part(plate(Array.from({ length: 8 }, (_, i) => [Math.sin((i / 8) * TAU) * 0.27, Math.cos((i / 8) * TAU) * 0.27]), 0.03), '#ffe9b4', { p: [0, 0.67, 0], r: FLAT, ao: 0 }),
    // A jaw that has not opened since the gate was hung.
    part(taper(0.62, 0.42, 0.24, 0.2, 0.2), '#7a4629', { p: [0, 0.06, 0.52], r: [-0.25, 0, 0] }),
  ]);
  const [left, right] = SIDES.map((s) => arm(rig, {
    s, from: top, shoulder: [0.42, -0.12, 0], hand: s > 0 ? [0.98, -0.34, 0.5] : [0.86, 0.42, -0.1], r: [0.15, 0.15, 0.13], color: BRONZE, sleeve: '#8c5230', bend: [0.22, -0.2, -0.05],
  }).hand);
  rig.put(left, [...hand(-1, '#f0bd66', { r: 0.2, fingers: 3, curl: 1 }), part(torus(0.17, 0.06, 7), '#6c7388', { p: [0, 0, -0.12] })]);
  rig.put(right, [...hand(1, '#f0bd66', { r: 0.2, fingers: 3 }), part(torus(0.17, 0.06, 7), '#6c7388', { p: [0, 0, -0.12] })]);

  // The sea: a wave with the manners of a dog.
  const sea = rig.joint(null, -0.42, 0, -0.5);
  const waist = rig.joint(sea, 0, 0.75, -0.12);
  const neck = rig.joint(waist, 0, 0.95, -0.32);
  const head = rig.joint(neck, 0, 0.68, 0.14);
  const spine = [[0.03, 0.02, 1.16, 0.94], [0.42, 0.02, 1.0, 0.82], [1.1, -0.34, 0.76, 0.6], [1.72, -0.46, 0.6, 0.48], [2.3, -0.3, 0.84, 0.56], [2.72, 0.16, 0.96, 0.5], [2.74, 0.72, 0.82, 0.32], [2.42, 1.06, 0.5, 0.1]];
  const weigh = bent(spine, [sea, waist, neck, head], [0.06, 0.26, 0.43, 0.58]);
  const deep = grade('#2c7fae', '#5fc9dc', 0, 1.6);
  const high = grade('#5fc9dc', '#c4f6ee', 1.6, 2.9);
  const lump = (x, y, z, r, i, flat = 0.8) => part(rough(ico(r, 1), r * 0.1, i + 1), i % 3 ? FOAM : '#d8f4ef', { p: [x, y, z], s: [1, flat, 1], ao: 0.16, vary: 0.04 });
  rig.soft(sea, [
    part(bow(spine), (x, y, z) => (y < 1.6 ? deep : high)(x, y, z), { ao: 0 }),
    // Lines of light running up its back.
    ...[-0.5, 0, 0.5].map((k) => part(tube(spine.slice(0, 5).map(([y, z, w, h], i) => [k * w * 1.1, y + 0.04 + (i === 4 ? h * 0.5 : 0), z - h * (1 - Math.abs(k) * 0.28)]), 0.05, { sides: 4, steps: 8 }), '#d8fbf4', { ao: 0 })),
    // The mane: foam from the nape to the brow, and down both sides of the lip.
    ...[[0, 2.1, -0.86, 0.3], [-0.24, 2.5, -0.76, 0.32], [0.28, 2.62, -0.7, 0.34], [-0.1, 2.88, -0.52, 0.4], [0.36, 3.02, -0.3, 0.34], [-0.42, 3.04, -0.24, 0.36], [0.02, 3.2, -0.12, 0.4], [-0.86, 2.86, -0.02, 0.32], [0.88, 2.86, 0, 0.32], [-0.96, 2.76, 0.4, 0.26], [0.96, 2.76, 0.42, 0.26]].map(([x, y, z, r], i) => lump(x, y, z, r, i)),
  ], weigh);
  // The lip breaks into claws.
  rig.put(head, [-0.74, -0.45, -0.15, 0.15, 0.45, 0.74].map((x, i) => {
    const [y, z] = [0.12 - Math.abs(x) * 0.08, 1.4 - Math.abs(x) * 0.2];
    return part(tube([[x, y + 0.2, z - 0.36], [x * 1.08, y + 0.12, z], [x * 1.12, y - 0.2, z + 0.22], [x * 1.08, y - 0.5 - (i % 2) * 0.12, z + 0.12]], (t) => 0.16 * (1 - t * 0.85), { sides: 5, steps: 5 }), FOAM, { ao: 0 });
  }));
  const skirt = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * TAU;
    const j = rig.joint(sea, Math.sin(a) * 1.08, 0.2, 0.02 + Math.cos(a) * 0.88);
    rig.put(j, [lump(0, 0, 0, 0.4 + (i % 3) * 0.06, i, 0.38)]);
    return [swing(j, [0, 0, 0, Math.sin(a) * 0.07, 0.03, Math.cos(a) * 0.07], 2.6, i * 1.3), pose(j, { slam: [0, 0, 0, Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], loose: [0, 0, 0, Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], death: [0, 0, 0, Math.sin(a) * 0.42, -0.05, Math.cos(a) * 0.42, -0.5] })];
  });
  // The collar, with a tag in case it gets lost.
  rig.put(neck, [
    part(torus(0.62, 0.115, 12), '#a5522f', { p: [0, 0.02, -0.03], r: [Math.PI / 2 - 0.12, 0, 0], s: [1, 0.84, 1] }),
    ...Array.from({ length: 9 }, (_, i) => part(cyl(0, 0.085, 0.2, 5), '#ffdf97', { p: [Math.sin((i / 9) * TAU) * 0.72, 0.02 - Math.cos((i / 9) * TAU) * 0.07, -0.03 + Math.cos((i / 9) * TAU) * 0.6], r: [Math.PI / 2, 0, -(i / 9) * TAU, 'YXZ'].slice(0, 3) })),
    part(cyl(0.17, 0.17, 0.05, 9), '#f0bd66', { p: [0, -0.24, 0.52], r: [Math.PI / 2 - 0.3, 0, 0] }),
  ]);
  chain(rig, [neck, [0.46, 0, 0.32]], [left, [0, 0, 0]], 8, { sag: 0.16, r: 0.105, colors: ['#8b93a6', '#5c6276'] });

  const splash = Array.from({ length: 14 }, (_, i) => part(rough(ico(0.13 + (i % 3) * 0.05, 0), 0.03, i), i % 2 ? FOAM : '#8fe3e8', { p: [Math.sin(i * 0.449) * (1.1 + (i % 3) * 0.3), (i % 4) * 0.2, Math.cos(i * 0.449) * (0.9 + (i % 3) * 0.3)] }));
  const pool = (k, y, color) => part(plate(Array.from({ length: 16 }, (_, i) => {
    const r = k * (1.75 + Math.sin(i * 2.3) * 0.17 + Math.sin(i * 1.2) * 0.16);
    return [Math.sin((i / 16) * TAU) * r, Math.cos((i / 16) * TAU) * r];
  }), 0.03), color, { p: [0, y, 0], r: FLAT, ao: 0 });
  return [
    march(rig, { base, w: 1.4, d: 1.2, step: 0.5, rock: 0.13, turn: 0.18, bow: 0.16, jump: 0.5, fall: 'back' }),
    pose(base, { rise: [0, 0, 0, 0, 0.35], death: [0, -0.15, 0, 0.2, 0.12] }),
    pose(top, { rest: [-0.2, -0.12], wind: [-0.1, 0.35], strike: [0.1, -0.35], hit: [-0.1], guard: [0.1] }),
    // Slack for a moment, then the whole length of the chain.
    pose(left, { wind: [0, 0, 0, 0.35, 0.2, -0.5], strike: [0, 0, 0, -0.1, 0.1, 1.0], rise: [0, 0, 0, 0.2, 0.7, -0.3], slam: [0, 0, 0, -0.1, -0.5, 0.6], draw: [0, 0, 0, 0.1, 0.8, -0.1], loose: [0, 0, 0, -0.3, 0.1, 0.4], guard: [0, 0, 0, 0.4, 0, 0.3], death: [0, 0, 0, -0.1, 0.1, 0.2] }), swing(left, [0, 0, 0, 0, 0.04], 2),
    pose(right, { wind: [0, 0, 0, 0.1, 0.3, -0.3], strike: [-0.3, 0, 0, 0, 0.45, 0.5], rise: [0, 0, 0, 0.1, 0.8, -0.2], slam: [0.4, 0, 0, 0, -0.2, 0.3], draw: [-0.8, 0, 0, 0.1, 0.9, 0], guard: [0, 0, 0, -0.4, 0.5, 0.2], death: [0, 0, 0, 0.3, 0.2] }), swing(right, [0.1, 0, 0, 0, 0.03], 1.6, 1), above(right, [0, 0, 0.2], 0.12),
    pose(sea, { wind: [0, 0, 0, 0, 0, -0.3], strike: [0, 0.12, 0, 0.1, 0, 0.75], slam: [0, 0, 0, 0, 0, 0.1], fly: [0, 0, 0, 0.2, 0, 0.9], crouch: [0, 0, 0, 0, 0, -0.35], hit: [0, 0, 0, 0, 0, -0.15] }),
    pose(waist, { rest: [-0.14], wind: [-0.24], strike: [0.5], rise: [-0.12, 0, 0, 0, 0.3], slam: [0.5, 0, 0, 0, -0.3], crouch: [-0.4, 0, 0, 0, -0.2], fly: [0.75], draw: [-0.2, 0, 0, 0, 0.1], loose: [0.25], guard: [-0.2, 0, 0, 0, -0.15], hit: [-0.2] }), swing(waist, [0.03, 0, 0.05], 1.5), inStep(waist, [0.05, 0, 0.09]),
    pose(neck, { rest: [-0.2, 0.12], wind: [-0.28, 0.1], strike: [0.62], rise: [-0.25, 0, 0, 0, 0.35], slam: [0.6], crouch: [0.3], fly: [0.4], draw: [-0.4, 0, 0, 0, 0.15], loose: [0.5], guard: [0.3], hit: [-0.2] }), swing(neck, [0.04, 0.05, 0.05], 1.5, 0.8), inStep(neck, [0, 0, 0.07], { lag: 0.8 }),
    pose(head, { rest: [-0.1, 0.1], wind: [-0.3, 0, 0, 0, 0, 0, 0.1], strike: [0.5], rise: [-0.5, 0, 0, 0, 0.1, 0, 0.15], slam: [0.55], crouch: [0.3], fly: [-0.2], draw: [-0.5, 0, 0, 0, 0, 0, 0.25], loose: [0.4], guard: [0.4], hit: [-0.35], death: [0.6] }), swing(head, [0.07, 0.1, 0.05], 1.5, 1.6), inStep(head, [0.05, 0, 0.07], { lag: 1.6 }),
    skirt,
    // Nobody holds it any more: it runs out over the floor.
    stretch(sea, { draw: [0.08, 0], loose: [0.12, -0.1], slam: [0.14, -0.05], death: [0.3, -0.93] }),
    eyes(rig, head, [0.36, 0.68, 0.92], { look: 'angry', r: 0.2, color: '#ffe27a', socket: '#174468', turn: 0.25, tilt: -1.05 }),
    eyes(rig, top, [0.28, 0.42, 0.7], { look: 'slit', r: 0.15, color: '#ffb84a', socket: '#4a2418', turn: 0.3, tilt: -0.7 }),
    spray(rig, splash, { at: [-0.2, 0.3, 0.5], to: [0, 0.4, 0.3], heavy: true }),
    remains(rig, [pool(1, 0.02, '#3d9cc0'), pool(0.74, 0.035, '#7fd8e2')], { at: [-0.3, -0.1], from: 0.25, till: 0.8 }),
  ];
}, { size: 1.05, light: 1.3, rough: 0.5, height: 3.3, throws: { tint: '#8fe3e8', spark: FOAM, size: 1.2, trail: 2, mouth: [2.4, 0.8], lands: 'splash' } });

const BUOY = '#d8413a';

/** Nobody told it that the sea has come inside. It still marks the spot, and lies down on whoever is standing there. */
export const slippedBuoy = creature((rig) => {
  const R = 0.56;
  const body = rig.joint(null, 0, R, 0);

  rig.put(body, [
    part(turned([[-R, 0], [-R * 0.86, 0.3], [-R * 0.5, 0.52], [-0.02, 0.62]], 12), grade('#6d2430', '#b8343a', -R, 0)),
    // The float, with a rubbing strake, and weed below the water line.
    part(turned([[-0.12, 0.66], [-0.04, 0.76], [0.1, 0.76], [0.2, 0.6]], 12), '#fbf0dc'),
    part(torus(0.75, 0.055, 14), '#3c4660', { p: [0, 0.03, 0], r: FLAT }),
    ...Array.from({ length: 4 }, (_, i) => part(turned([[0.18 + i * 0.3, 0.54 - i * 0.09], [0.48 + i * 0.3, 0.45 - i * 0.09]], 9), i % 2 ? '#fbf0dc' : BUOY, { ao: 0.1 })),
    // Cage for the lamp.
    part(turned([[1.34, 0.2], [1.4, 0.32], [1.46, 0.32]], 9), '#3c4660'),
    ...[0, 1, 2, 3].map((i) => part(box(0.05, 0.46, 0.05), '#3c4660', { p: [Math.sin(i * 1.571 + 0.785) * 0.27, 1.66, Math.cos(i * 1.571 + 0.785) * 0.27] })),
    part(turned([[1.86, 0.33], [1.94, 0.3], [2.08, 0.08], [2.12, 0]], 9), BUOY),
    part(torus(0.1, 0.035, 8), '#3c4660', { p: [0, 2.18, 0] }),
    // Handholds on both sides of the float.
    ...SIDES.map((s) => part(torus(0.16, 0.04, 7, Math.PI), '#3c4660', { p: [s * 0.62, 0.2, 0], r: [0, Math.PI / 2, 0] })),
  ]);
  const lamp = rig.joint(body, 0, 1.66, 0);
  rig.shine(lamp, [lit(turned([[-0.2, 0.12], [-0.1, 0.2], [0.1, 0.2], [0.2, 0.12]], 8), '#ffc53a')]);
  // What it was moored with.
  const tail = [0, 1, 2, 3].reduce((list, i) => [...list, rig.joint(list[i - 1] ?? null, 0, i ? 0 : 0.09, i ? -0.24 : -0.5)], []);
  tail.forEach((j, i) => rig.put(j, [part(torus(0.12, 0.042, 7), i % 2 ? '#8b93a6' : '#5c6276', { p: [0, 0, -0.12], r: [i % 2 ? Math.PI / 2 : 1.05, 0, i % 2 ? 0 : 0.2], s: [1, 1.3, 1] })]));
  return [
    // It cannot fall and it cannot stand still: always leaning, and the lean goes round.
    (a) => {
      a.turns = a.stride / 1.5;
      const w = a.turns * TAU + a.time * 1.5;
      const lean = (0.1 * a.calm + 0.4 * a.go) * a.live;
      body.rotation.x += Math.cos(w) * lean + a.go * 0.1;
      body.rotation.z += Math.sin(w) * lean;
      body.position.x += a.shake;
    },
    pose(body, { wind: [-0.75], strike: [1.35, 0, 0, 0, 0.1, 0.3], rise: [-1.05, 0, 0, 0, 0.1, -0.2], slam: [1.5, 0, 0, 0, 0.12, 0.25], draw: [-0.7], loose: [1.0], crouch: [-0.6], fly: [0.9], guard: [-0.35], hit: [-0.55], death: [0.2, 1.0, 1.5, -0.4, 0.2, 0.1] }),
    pose(lamp, { tense: [0, 0, 0, 0, 0, 0, 0.35], death: [0, 0, 0, 0, 0, 0, -0.3] }),
    trail(tail, { sway: [0, 0.2, 0], speed: 2, whip: [0, 0.3, 0] }),
    eyes(rig, body, [0.2, 0.36, 0.45], { look: 'wide', r: 0.13, color: '#ffd45a', socket: '#3a1c2a', turn: 0.4, tilt: -0.3 }),
  ];
}, { size: 1, light: 1.3, rough: 0.6, throws: { tint: '#8fe3e8', spark: FOAM, size: 0.9, trail: 1, mouth: [1.2, 0.5], lands: 'splash' } });

const VIOLET = '#a855a8';
const CREAM = '#f7e6c6';

/** The guest left it by the door, open, in a high wind. It has turned inside out over it. */
export const insideOutUmbrella = creature((rig) => {
  const N = 8;
  const body = rig.joint(null, 0, 1.0, 0);
  const pole = rig.joint(body, 0, -0.02, 0);
  const face = rig.joint(body, 0, 0.05, 0.62);
  const before = rig.joints.length;
  const walk = manyLegs(rig, { body, ring: N, hip: [0.1, 0], foot: 1.12, step: 0.42, lift: 0.2, leg: [0.045, 0.045, 0.035], color: '#e3bd6c', bend: [0.24, 0.42, 0], rear: 0.12, push: 0.15, sink: 0.25, fall: 'none', shoe: () => [part(turned([[0, 0.03], [0.05, 0.075], [0.12, 0]], 6), '#fff0c4')] });
  const ribs = Array.from({ length: N }, (_, i) => ({ foot: rig.joints[before + i * 2], knee: rig.joints[before + i * 2 + 1], a: ((i + 0.5) / N) * TAU }));

  // Its cloth hangs on the ribs and goes where they go: `u` round, `v` from the crown to the rim.
  const profile = curve([[0, 1.04, 0], [0.42, 1.12, 0], [0.86, 0.94, 0], [1.08, 0.5, 0], [1.14, 0.12, 0]]);
  const at = (u, v) => {
    const p = profile.getPoint(v);
    const between = Math.sin((u % 1) * Math.PI);
    const a = ((u + 0.5) / N) * TAU;
    const r = p.x * (1 - between * 0.1 * v);
    return [Math.sin(a) * r, p.y + between * v * v * 0.2 - 1.0, Math.cos(a) * r];
  };
  const reach = profile.getPoints(24);
  const weigh = (x, y, z) => {
    const u = ((Math.atan2(x, z) / TAU) * N - 0.5 + N * 2) % N;
    const [i, k] = [Math.floor(u + 1e-4) % N, Math.max(0, u - Math.floor(u + 1e-4))];
    const r = Math.hypot(x, z);
    const v = reach.reduce((best, p, n) => (Math.hypot(p.x - r, p.y - 1 - y) < Math.hypot(reach[best].x - r, reach[best].y - 1 - y) ? n : best), 0) / 24;
    const pair = (key, share) => [[ribs[i][key], share * (1 - k)], [ribs[(i + 1) % N][key], share * k]];
    return v < 0.5 ? [[body, 1 - v * 2], ...pair('knee', v * 2)] : [...pair('knee', 2 - v * 2), ...pair('foot', v * 2 - 1)];
  };
  rig.soft(body, Array.from({ length: N }, (_, i) => part(cloth((u, v) => at(i + u, v), 2, 6), i % 2 ? CREAM : grade(shade(VIOLET, 0.7), VIOLET, -0.9, 0), { ao: 0 })), weigh);
  rig.put(body, [part(turned([[-0.02, 0.2], [0.1, 0.16], [0.16, 0]], 8), '#e3bd6c')]);
  // The stick and the hook, on the side where nobody can hold it.
  rig.put(pole, [
    part(cyl(0.05, 0.055, 0.9, 6), '#e3bd6c', { p: [0, 0.5, 0] }),
    part(turned([[0.78, 0.07], [0.82, 0.1], [0.92, 0.1], [0.96, 0.07]], 7), '#fff0c4'),
    part(tube([[0, 0.9, 0], [0, 1.3, 0], [0, 1.54, 0.12], [0, 1.6, 0.34], [0, 1.44, 0.54], [0, 1.2, 0.56]], 0.095, { sides: 6, steps: 12 }), grade('#9a5428', '#d98a48', 1, 1.6)),
    part(ico(0.13, 0), '#fff0c4', { p: [0, 1.16, 0.56] }),
  ]);
  // In the end somebody has folded it at last.
  rig.late.push((a) => {
    const k = Math.min(1, a.death * 1.4);
    if (k) for (const { foot, knee, a: way } of ribs) {
      const [x, z] = [Math.sin(way), Math.cos(way)];
      foot.position.lerp(place(body, [x * 0.13, -1.06, z * 0.13]), k);
      knee.position.lerp(place(body, [x * 0.26, -0.42, z * 0.26]), k);
    }
  });
  return [
    walk,
    // Shuts, turning; and opens with a clap.
    (a) => {
      const shut = a.rise * 0.62 + a.crouch * 0.4 + a.wind * 0.12 + a.draw * 0.5 + a.guard * 0.2;
      const k = 1 - shut + a.slam * 0.38 + a.loose * 0.2;
      const turn = -a.rise * 0.9 + a.slam * 1.6 - a.draw * 0.7 + a.loose * 0.9;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      body.position.y += shut * 0.55 - a.slam * 0.3 - a.death * 0.75;
      body.rotation.x += a.death * 1.5;
      for (const { foot } of ribs) {
        const { x, z } = foot.position;
        foot.position.x = (x * c + z * s) * k;
        foot.position.z = (z * c - x * s) * k;
        foot.position.y += a.slam * 0.25;
      }
      body.rotation.y += turn;
    },
    pose(pole, { rest: [-0.16], wind: [-0.75], strike: [1.72, 0, 0, 0, 0.12, 0.2], rise: [0.1], slam: [0.2], draw: [-0.2], loose: [0.4], hit: [-0.4], guard: [0.3], death: [0.16] }), swing(pole, [0.08, 0, 0.06], 2.2), inStep(pole, [0.1, 0, 0.12]), above(pole, [0, 1.6, 0.3], 0.14),
    pose(face, { rise: [0.4, 0, 0, 0, -0.06, -0.3], draw: [0.35, 0, 0, 0, -0.05, -0.24], death: [0, 0, 0, 0, 0, -0.4, -1] }),
    eyes(rig, face, [0.2, 0, 0], { look: 'slit', r: 0.15, color: '#fff0a8', socket: '#3a1d4a', turn: 0.2, tilt: -1.05 }),
  ];
}, { size: 1, light: 1.4, rough: 0.8, height: 2.2, throws: { tint: '#8fe3e8', spark: FOAM, size: 0.9, trail: 1, mouth: [1, 0.5], lands: 'splash' } });
