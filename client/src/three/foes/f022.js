import { CatmullRomCurve3, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import {
  FLAT, SIDES, TAU, above, along, coat, cone, creature, cyl, disc, float, grade, hull, ico, inStep, lerp, lit, part, plate, pose, rough, shade, spray, stretch, swing, torus, tube, turned,
} from './kit.js';

const WINE = '#8c3a5e';
const PEACH = '#ffb48c';
const TOOTH = '#fff1d2';
const WARM = '#ffdc8c';

/** Weights along a bent line: each joint has full say at its own stop, 0..1 of the way through the points. */
const onLine = (points, joints, stops) => {
  const way = new CatmullRomCurve3(points.map((p) => new Vector3(...p))).getPoints(40);
  const at = new Vector3();
  return (x, y, z) => {
    at.set(x, y, z);
    const near = way.reduce((best, p, i) => (p.distanceToSquared(at) < way[best].distanceToSquared(at) ? i : best), 0) / 40;
    const next = stops.findIndex((s) => s > near);
    if (next === 0) return [[joints[0], 1]];
    if (next < 0) return [[joints.at(-1), 1]];
    const k = (near - stops[next - 1]) / (stops[next] - stops[next - 1]);
    return [[joints[next - 1], 1 - k], [joints[next], k]];
  };
};

/**
 * Down here somebody small and friendly stands with a lantern and waves. He is a lure. When he goes dark, the eyes behind
 * him open.
 */
export const kindLight = creature((rig) => {
  const body = rig.joint(null, 0, 1.42, -0.3);
  const head = rig.joint(body, 0, 0.1, 0.05);
  const jaw = rig.joint(body, 0, -0.12, 0.05);
  const skin = coat(PEACH, '#a84a62', shade(WINE, 0.78), -1.1, 1.0);
  const spot = (x, y, z, r) => part(ico(r, 0), PEACH, { p: [x, y, z], s: [1, 0.6, 1], ao: 0 });

  rig.put(body, [
    part(rough(hull([[-1.75, 0.12, 0.17, 0.24], [-1.3, 0.1, 0.5, 0.58], [-0.75, 0.04, 1.02, 1.0], [-0.15, 0, 1.24, 1.2], [0.12, 0, 1.18, 1.12]], 11), 0.03, 8), skin),
    // The dark it carries about with it.
    part(hull([[0.02, 0, 1.12, 1.04], [0.24, 0, 1.02, 0.9]], 10), '#2b0d24', { ao: 0 }),
    // A crest of soft spines down to the tail.
    ...[[1.16, -0.1, 0.62], [1.12, -0.42, 0.66], [0.96, -0.74, 0.56], [0.72, -1.04, 0.42]].map(([y, z, h]) => part(tube([[0, y - 0.1, z], [0, y + h * 0.6, z - h * 0.35], [0, y + h * 0.85, z - h * 0.9]], (t) => 0.1 * (1 - t * 0.7), { sides: 5, steps: 4 }), grade(WINE, PEACH, y, y + h * 0.8))),
    ...SIDES.flatMap((s) => [spot(s * 0.42, 1.1, -0.3, 0.1), spot(s * 0.6, 0.94, -0.68, 0.09), spot(s * 0.86, 0.84, -0.22, 0.12), spot(s * 0.5, 0.68, -1.06, 0.08), spot(s * 1.05, 0.5, -0.5, 0.09)]),
  ]);
  // Upper half of the head, short; lower half, long, full of needles.
  const rim = (rx, rz, n, spread) => Array.from({ length: n }, (_, i) => {
    const a = ((i / (n - 1)) * 2 - 1) * spread;
    return [Math.sin(a) * rx, Math.cos(a) * rz, a];
  });
  rig.put(head, [
    part(rough(hull([[-0.2, 0, 1.22, 1.08], [0.35, 0.02, 1.2, 0.98], [0.85, 0.04, 0.98, 0.72], [1.14, 0.06, 0.6, 0.4]], 12, 0.1), 0.025, 3), skin),
    part(plate(disc(1, 14), 0.04), '#5c1a3a', { p: [0, -0.1, 0.05], r: FLAT, s: [1.06, 1.02, 1], ao: 0 }),
    ...rim(1.02, 1.08, 9, 1.5).map(([x, z, a], i) => part(cone(0.085, 0.42 + (i % 2) * 0.22, 5), TOOTH, { p: [x, -0.24 - (i % 2) * 0.1, z + 0.02], r: [Math.PI + Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12], ao: 0 })),
    // Brows, heavy even when asleep.
    ...SIDES.map((s) => part(hull([[-0.22, 0, 0.1, 0.1], [0, 0.04, 0.24, 0.17], [0.24, 0, 0.12, 0.08]], 6), WINE, { p: [s * 0.62, 0.74, 0.52], r: [0.4, s * 0.5, -s * 0.3] })),
    spot(0, 1.0, 0.06, 0.11), spot(0.3, 0.9, 0.36, 0.08), spot(-0.3, 0.9, 0.36, 0.08),
  ]);
  rig.put(jaw, [
    part(rough(hull([[-0.2, 0, 1.2, 0.98], [0.45, 0, 1.26, 0.86], [1.05, 0, 1.04, 0.6], [1.48, 0, 0.62, 0.3]], 12, 0.1), 0.025, 5), coat('#8f3d58', '#cf7a72', PEACH, -0.9, 0.05), { r: [0, 0, Math.PI] }),
    part(plate(disc(1, 14), 0.04), '#4a1230', { p: [0, 0.12, 0.22], r: FLAT, s: [1.1, 1.14, 1], ao: 0 }),
    // A tongue like a doormat.
    part(hull([[-0.1, 0.12, 0.3, 0.08], [0.5, 0.18, 0.42, 0.1], [0.98, 0.16, 0.28, 0.07]], 8), '#d8607a'),
    ...rim(1.1, 1.36, 11, 1.62).map(([x, z, a], i) => part(cone(0.095, 0.5 + (i % 2) * 0.32, 5), TOOTH, { p: [x, 0.3 + (i % 2) * 0.14, z + 0.02], r: [Math.cos(a) * 0.14, 0, -Math.sin(a) * 0.14], ao: 0 })),
  ]);
  const lids = SIDES.map((s) => {
    const at = [s * 0.66, 0.68, 0.78];
    rig.put(head, [part(plate(disc(0.2, 8), 0.04), '#3a0f2a', { p: at, r: [-0.7, s * 0.4, 0], ao: 0 })]);
    const lid = rig.joint(head, at[0], at[1] + 0.02, at[2] + 0.02);
    rig.shine(lid, [lit(plate([[-0.17, 0.02], [0, 0.13], [0.17, 0.02], [0, -0.13]], 0.04), '#ff6a4a', { r: [-0.7, s * 0.4, s * 0.3] })]);
    return lid;
  });

  const ray = (n, r, wide) => plate([[0, 0], ...Array.from({ length: n * 2 + 1 }, (_, i) => {
    const a = ((i / (n * 2)) * 2 - 1) * wide;
    const k = i % 2 ? r * 0.8 : r;
    return [Math.sin(a) * k, Math.cos(a) * k];
  })], 0.07);
  const tail = rig.joint(body, 0, 0.12, -1.66);
  rig.put(tail, [part(ray(3, 1.05, 0.75), grade(PEACH, WINE, -0.2, 0.2), { r: [-Math.PI / 2, 0, Math.PI / 2], ao: 0 }), part(ray(2, 0.66, 0.5), WINE, { r: [-Math.PI / 2, 0, Math.PI / 2], s: [1, 1, 1.6], ao: 0 })]);
  const fins = SIDES.map((s) => {
    const j = rig.joint(body, s * 1.1, -0.15, -0.5);
    rig.put(j, [part(ray(3, 0.95, 0.62), (x, y, z) => grade(WINE, PEACH, 0.3, 0.9)(0, Math.hypot(x, z)), { r: [-Math.PI / 2, 0, -s * 1.95], ao: 0 })]);
    return j;
  });

  // The rod, and the friend at the end of it.
  const line = [[0, 1.0, -0.05], [0, 1.72, 0.12], [0, 2.02, 0.72], [0, 1.86, 1.5], [0, 1.3, 2.16], [0, 0.42, 2.46]];
  const rod = [0, 2, 4].reduce((list, i) => {
    const from = i ? line[i - 2] : [0, 0, 0];
    return [...list, rig.joint(list.at(-1) ?? body, ...line[i].map((n, k) => n - from[k]))];
  }, []);
  rig.soft(body, [part(tube(line, (t) => 0.1 - t * 0.055, { sides: 6, steps: 18 }), grade('#b8566a', PEACH, 0.6, 1.9), { ao: 0 })], onLine(line, rod, [0.05, 0.4, 0.8]));
  const friend = rig.joint(rod[2], 0, -0.96, 0.32);
  const wave = rig.joint(friend, -0.17, -0.38, 0.02);
  const lamp = rig.joint(friend, 0.44, -0.26, 0.16);
  const coatOf = grade('#c4683c', '#f7b35c', -0.95, -0.3);
  rig.put(friend, [
    part(turned([[-0.86, 0.3], [-0.76, 0.32], [-0.5, 0.21], [-0.26, 0.15]], 9), coatOf),
    ...SIDES.map((s) => part(hull([[-0.08, 0, 0.07, 0.05], [0.12, 0, 0.09, 0.06]], 6), '#6b3a34', { p: [s * 0.13, -0.86, 0.12] })),
    // Hat, with a brim that has been polite to many people.
    part(turned([[0.02, 0.3], [0.07, 0.29], [0.09, 0.2], [0.3, 0.15], [0.32, 0]], 9), '#7c3f4a', { p: [0, 0.02, -0.08], r: [-0.75, 0, 0] }),
    part(tube([[0.12, -0.42, 0.06], [0.3, -0.4, 0.14], [0.44, -0.2, 0.16]], 0.055, { sides: 5, steps: 3 }), '#f7b35c'),
  ]);
  rig.put(wave, [
    part(tube([[0, 0, 0], [-0.2, 0.08, 0.04], [-0.3, 0.34, 0.06]], 0.058, { sides: 5, steps: 3 }), '#f7b35c'),
    part(ico(0.085, 0), TOOTH, { p: [-0.31, 0.42, 0.06] }),
  ]);
  const face = rig.joint(friend, 0, -0.09, 0.02);
  rig.shine(face, [lit(ico(0.21, 1), WARM)]);
  // It looks up: that is where faces are.
  rig.put(face, [
    ...SIDES.map((s) => part(ico(0.04, 0), '#5c2a2a', { p: [s * 0.08, 0.14, 0.165], ao: 0 })),
    part(tube([[-0.11, 0.05, 0.19], [-0.06, -0.02, 0.215], [0.06, -0.02, 0.215], [0.11, 0.05, 0.19]], 0.026, { sides: 4, steps: 5 }), '#5c2a2a', { ao: 0 }),
  ]);
  rig.put(lamp, [
    part(turned([[0.12, 0.13], [0.17, 0.1], [0.24, 0]], 6), '#7c3f4a'), part(cyl(0.12, 0.12, 0.04, 6), '#7c3f4a', { p: [0, -0.14, 0] }),
  ]);
  rig.shine(lamp, [lit(turned([[-0.12, 0.09], [0, 0.12], [0.12, 0.09]], 6), '#ffc65a')]);

  return [
    float(rig, { body, bob: 0.06, lean: 0.04, rear: 0.24, push: 0.5, sink: 0.12, fall: 'none' }),
    pose(body, { strike: [0.05, 0, 0, 0, -0.1, 0.5], fly: [0, 0, 0, 0, 0, 0.3], crouch: [-0.1, 0, 0, 0, 0, -0.4], death: [0.1, 0.3, 1.85, 0, -0.3, 0.2] }), inStep(body, [0, 0.12, 0.05]),
    // Open wider than it is long, and shut.
    pose(head, { rest: [-0.42], wind: [-0.62], strike: [0.44], rise: [-0.7], slam: [0.42], draw: [-0.18], loose: [-0.4], guard: [0.3], hit: [-0.25], death: [-0.2] }), swing(head, [0.03], 1.7),
    pose(jaw, { rest: [0.02], wind: [0.42], strike: [-0.1], rise: [0.45], slam: [-0.1], draw: [0.1], loose: [0.38], guard: [-0.02], hit: [0.2], death: [0.35] }), swing(jaw, [-0.05], 1.7),
    swing(tail, [0, 0.3, 0], 2.2), inStep(tail, [0, 0.5, 0], { lag: 1 }), pose(tail, { wind: [0, 0.6], strike: [0, -0.6] }),
    fins.map((j, i) => [swing(j, [0.1, 0, SIDES[i] * 0.25], 2.2, 1), inStep(j, [0, SIDES[i] * 0.3, 0.2], { twice: true }), pose(j, { wind: [0, 0, SIDES[i] * 0.6], strike: [0, SIDES[i] * 0.6], draw: [0, 0, SIDES[i] * 0.4], guard: [0, -SIDES[i] * 0.4], death: [0, 0, SIDES[i] * 1.35, 0, 0, 0, -0.6] })]),
    // The rod whips him out of the way of the teeth, or holds him up for everybody to see.
    pose(rod[0], { wind: [-0.65], strike: [-0.35], rise: [-0.6], slam: [-0.4], draw: [-0.55], loose: [0.12], guard: [-0.3], hit: [-0.15], death: [0.3, 0.3] }), swing(rod[0], [0.03, 0.05], 1.3),
    pose(rod[1], { wind: [-0.7], strike: [-0.3], rise: [-0.6], slam: [-0.4], draw: [-0.45], loose: [0.1], guard: [-0.2], death: [0.2] }), swing(rod[1], [0.03, 0.06], 1.3, 0.8), inStep(rod[1], [0.04, 0.08], { twice: true }),
    pose(friend, { rest: [-0.28, 0, 0, 0, 0.12, 0, 0.18], wind: [1.2], strike: [0.7], rise: [1.0], slam: [0.6], draw: [0.95, 0, 0, 0, 0, 0, 0.35], loose: [-0.2, 0, 0, 0, 0, 0, 0.2], guard: [0.4], death: [0.9, 0.4, 0.6] }), swing(friend, [0.05, 0.12, 0.09], 2.6), inStep(friend, [0.1, 0, 0.14], { twice: true }), above(friend, [0, -0.9, 0], 0.1), above(friend, [0, -0.6, 0.3], 0.1),
    // Hello. Hello.
    (a) => { wave.rotation.z += (Math.sin(a.time * 7) * 0.45 + 0.1) * (1 - a.tense) * a.live - a.death * 0.9; },
    pose(lamp, { draw: [0, 0, 0, 0.05, 0.35, 0, 0.6], loose: [0, 0, 0, 0, 0, 0.1, 0.9], wind: [0, 0, 0, 0, -0.1, 0, -0.75], rise: [0, 0, 0, 0, -0.1, 0, -0.75] }), swing(lamp, [0.1, 0, 0.15], 2.6, 1),
    pose(face, { wind: [0, 0, 0, 0, 0, 0, -0.3], rise: [0, 0, 0, 0, 0, 0, -0.3] }),
    (a) => { const open = Math.max(a.wind, a.rise, a.strike, a.slam, a.crouch, a.fly, a.draw * 0.5, a.loose * 0.6) * a.live; for (const lid of lids) lid.scale.set(1, 0.06 + open * 1.1, 0.06 + open * 1.1); },
  ];
}, { size: 1, light: 1.45, rough: 0.6, height: 2.9, throws: { tint: '#ffd27a', spark: '#fff4cf', size: 1.1, trail: 2, mouth: [2.2, 1.4] } });

const SCALE = '#a9d8ec';

/** Fifteen lantern fish have learnt what people like to see in the dark. They still have to practise the teeth. */
export const smilingShoal = creature((rig) => {
  const MOUTH = 9;
  const fish = Array.from({ length: MOUTH + 6 }, (_, i) => {
    const eye = i >= MOUTH;
    const j = rig.joint(null, 0, 1.3, 0);
    const k = eye ? 0.9 : 1.08;
    rig.put(j, [
      part(hull([[-0.17, 0, 0.03, 0.05], [-0.06, 0.01, 0.075, 0.12], [0.08, 0.01, 0.09, 0.14], [0.2, 0, 0.05, 0.08], [0.25, 0, 0.02, 0.03]], 7), coat('#e8f6fa', SCALE, '#4f7fb8', -0.12, 0.13), { s: k, ao: 0 }),
      part(plate([[-0.14, 0], [-0.34, 0.14], [-0.28, 0], [-0.34, -0.14]], 0.035), '#6f9fd0', { r: [0, -Math.PI / 2, 0], s: k, ao: 0 }),
      part(plate([[-0.08, 0.1], [-0.12, 0.25], [0.08, 0.12]], 0.03), '#6f9fd0', { r: [0, -Math.PI / 2, 0], s: k, ao: 0 }),
      part(ico(0.026, 0), '#22304a', { p: [0.075 * k, 0.05 * k, 0.15 * k] }), part(ico(0.026, 0), '#22304a', { p: [-0.075 * k, 0.05 * k, 0.15 * k] }),
    ]);
    rig.shine(j, [lit(hull([[-0.1, -0.03, 0.085, 0.03], [0, -0.045, 0.105, 0.045], [0.12, -0.035, 0.09, 0.035]], 6), '#ffe272', { s: k })]);
    const flank = new Quaternion().setFromEuler(new Euler(0, i * 2.4, i % 2 ? 1.5 : -1.5, 'YXZ'));
    return { j, flank, eye, s: i < MOUTH + 3 ? -1 : 1, k: eye ? 0 : (i / (MOUTH - 1)) * 2 - 1, n: i, turn: (i % 3) / 3 };
  });
  const [d, n, up, m] = [new Vector3(), new Vector3(), new Vector3(), new Matrix4()];
  /** Where fish `f` is in the face, `e` further along its way: [across, up, ahead]. */
  const spot = ({ eye, s, k, n: i, turn }, a, e) => {
    const open = Math.max(a.wind, a.rise, a.crouch * 0.3, a.hit * 0.4);
    const oh = Math.max(a.draw, a.loose);
    const line = Math.max(a.fly, a.crouch * 0.7);
    if (eye) {
      // Three in a ring for each eye; they frown for a bite.
      const w = turn * TAU + a.time * 2.2 * s + e * 3;
      const [u, v] = [s * (0.42 - open * 0.08) + Math.sin(w) * 0.15, 0.42 - open * 0.02 + Math.cos(w) * (0.15 - open * 0.05) + (Math.sin(w) * s) * open * 0.12];
      return [lerp(u, s * 0.22 * (1 - turn), line), lerp(v, 0.05, line), line * (0.35 + turn * 0.5)];
    }
    const at = k + e;
    const smile = [at * 0.86, -0.52 + 0.52 * at * at];
    const w = ((i / MOUTH) + e * 0.5) * TAU;
    const jaws = [Math.sin(w) * 0.8, -0.3 + Math.cos(w) * 0.52];
    const small = [Math.sin(w) * (0.3 + a.loose * 0.35), -0.28 + Math.cos(w) * (0.3 + a.loose * 0.25)];
    const flat = Math.max(a.strike, a.slam);
    const u = lerp(lerp(smile[0], jaws[0], open), small[0], oh) * (1 - flat * 0.25);
    const v = lerp(lerp(lerp(smile[1], jaws[1], open), small[1], oh), -0.25, flat * 0.8);
    return [lerp(u, at * 0.55, line), lerp(v, 0, line), line * (0.5 - Math.abs(at) * 1.3)];
  };
  return [
    (a) => {
      a.turns = a.stride / 1.4;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const blow = Math.max(a.strike, a.slam);
      const tilt = 1.2 - blow * 0.95 + a.wind * 0.12 + a.fly * 0.5 + a.loose * -0.2;
      const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
      const mid = [a.shake + a.sway * 0.08, 1.3 + Math.sin(a.time * 1.6) * 0.07 * a.live + a.tense * 0.28 - blow * 0.35 - a.fly * 0.4 - a.guard * 0.3, a.wind * -0.35 - a.crouch * 0.4 + blow * 1.15 + a.fly * 0.5 + a.loose * 0.35 - a.hit * 0.3];
      const nod = Math.sin(a.time * 1.1) * 0.14 * a.calm + a.sway * 0.16;
      const grow = 1 + a.tense * 0.12 + a.hit * 0.35 - a.guard * 0.25;
      for (const f of fish) {
        const { j, n: i } = f;
        const at = (e) => {
          const [u, v, w] = spot(f, a, e);
          const [x, y] = [(u * Math.cos(nod) - v * Math.sin(nod)) * grow, (v * Math.cos(nod) + u * Math.sin(nod)) * grow];
          return [x, y * c + w * s * 0.2, w - y * s];
        };
        const [x, y, z] = at(0);
        const [x1, y1, z1] = at(0.08);
        d.set(x1 - x, y1 - y, z1 - z).lerp(up.set(0, 0, 0.12), Math.max(a.fly, a.crouch)).normalize();
        n.set(0, s, c);
        up.crossVectors(d, n).normalize();
        n.crossVectors(up, d);
        // Held the right way up as far as the way they swim allows.
        if (up.y < 0) { up.negate(); n.negate(); }
        j.quaternion.setFromRotationMatrix(m.makeBasis(n, up, d));
        const wriggle = Math.sin(a.time * 9 + i * 1.9);
        const drop = Math.min(1, a.death * (1.25 + (i % 4) * 0.15)) ** 2;
        j.position.set(mid[0] + x * (1 + drop * 0.45) + wriggle * 0.012, lerp(mid[1] + y, 0.13, drop), mid[2] + z * (1 + drop * 0.35) + Math.sin(i * 2.3) * drop * 0.3);
        j.rotateY(wriggle * 0.14 * a.live);
        j.quaternion.slerp(f.flank, drop);
      }
    },
  ];
}, { size: 1.12, light: 1.35, rough: 0.35, metal: 0.25, height: 2.1, throws: { tint: '#ffe272', spark: '#fff6cc', size: 0.9, trail: 1, mouth: [1.2, 0.5] } });

const CORAL = '#ee6a4e';

/** Come here, it says. It has said so for a very long time, and everybody who came has been given a hand. */
export const beckoningHand = creature((rig) => {
  const foot = rig.joint();
  const stem = rig.joint(foot, 0, 0.16, 0);
  const wrist = rig.joint(stem, 0, 0.46, 0);
  const flesh = grade('#a83a48', CORAL, 0, 0.9);
  const pale = (x, y, z) => (z > 0.1 ? grade('#ffb995', '#ffd6b4', 0, 1) : grade(CORAL, '#ff9270', 0.2, 1.2))(x, y);
  // The foot it creeps on, with a frill.
  rig.soft(foot, [part(turned([[0, 0.62], [0.08, 0.6], [0.2, 0.42], [0.5, 0.3], [0.8, 0.31]], 11), flesh)], along(1, [foot, stem, wrist], [0.08, 0.3, 0.7]));
  const frill = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU + 0.35;
    const j = rig.joint(foot, Math.sin(a) * 0.5, 0.08, Math.cos(a) * 0.5);
    rig.put(j, [part(tube([[0, 0.02, 0], [Math.sin(a) * 0.2, 0.08, Math.cos(a) * 0.2], [Math.sin(a) * 0.34, 0.02, Math.cos(a) * 0.34]], (t) => 0.085 * (1 - t * 0.5), { sides: 5, steps: 3 }), '#ffb48c', { ao: 0 })]);
    return swing(j, [0, 0.3, 0], 2.4, i * 1.4);
  });
  // Seen from the front it is a palm, from the back it is still a hand.
  rig.put(wrist, [
    part(turned([[-0.02, 0.28], [0.2, 0.32], [0.55, 0.52], [0.86, 0.55], [1.04, 0.46], [1.1, 0.3]], 12), pale, { s: [1, 1, 0.5] }),
    ...SIDES.map((s) => part(hull([[-0.1, 0, 0.12, 0.1], [0, 0, 0.2, 0.2], [0.1, 0, 0.1, 0.1]], 7), '#ffc9a6', { p: [s * 0.22, s > 0 ? 0.42 : 0.5, 0.2], r: [0, 0, s * 0.3], ao: 0 })),
    // A life line, a long one.
    part(tube([[-0.34, 0.76, 0.27], [-0.05, 0.66, 0.3], [0.06, 0.4, 0.27]], 0.024, { sides: 4, steps: 5 }), '#b8483e', { ao: 0 }),
    part(tube([[0.36, 0.86, 0.26], [0.02, 0.8, 0.3], [-0.24, 0.9, 0.27]], 0.022, { sides: 4, steps: 5 }), '#b8483e', { ao: 0 }),
    part(torus(0.31, 0.06, 11), '#ffd6b4', { p: [0, 0.02, 0], r: FLAT, s: [1, 0.9, 1] }),
  ]);
  const digit = (x, y, len, r, turn, i) => {
    const step = len / 3;
    const joints = [0, 1, 2].reduce((list, k) => [...list, rig.joint(list[k - 1] ?? wrist, k ? 0 : x, k ? step : y, 0)], []);
    const part0 = part(turned([[-0.12, r * 0.9], [0, r * 1.12], [step * 0.5, r * 0.96], [step, r * 1.06], [step * 1.5, r * 0.86], [step * 2, r * 0.94], [step * 2.6, r * 0.7], [step * 2.85, r * 0.5]], 7), (px, py, pz) => (pz > 0.03 ? grade('#ffc09c', '#ffe2c6', 0, len) : grade(CORAL, '#ffb48c', 0, len))(px, py), { ao: 0 });
    rig.soft(joints[0], [part0], along(1, joints, [0, step, step * 2]));
    rig.shine(joints[2], [lit(ico(r * 0.92, 1), '#ffe79a', { p: [0, step * 1.02, 0.01] })]);
    return { joints, turn, i };
  };
  const fingers = [
    digit(-0.42, 0.98, 0.92, 0.125, 0.3, 3), digit(-0.15, 1.06, 1.14, 0.135, 0.09, 2), digit(0.14, 1.06, 1.08, 0.135, -0.1, 1), digit(0.41, 0.98, 0.84, 0.115, -0.34, 0),
    digit(-0.44, 0.42, 0.8, 0.14, 1.05, 4),
  ];
  // It has let go of these before.
  const sparks = Array.from({ length: 10 }, (_, i) => lit(ico(0.055, 0), '#ffe79a', { p: [Math.sin(i * 0.628) * (0.5 + (i % 3) * 0.2), (i % 4) * 0.2, Math.cos(i * 0.628) * 0.5] }));
  return [
    // On its foot like a snail: long, short, long.
    (a) => {
      a.turns = a.stride / 0.9;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      foot.scale.z *= 1 + a.sway * 0.14;
      foot.scale.x *= 1 - a.sway * 0.08;
      foot.position.x += a.shake;
      foot.position.z += a.strike * 0.35 + a.fly * 0.3 - a.wind * 0.2 - a.rise * 0.2 - a.hit * 0.15;
    },
    pose(stem, { rise: [-0.16], slam: [0.42, 0, 0, 0, 0, 0.1], wind: [-0.12], strike: [0.28], draw: [-0.1], loose: [0.15], hit: [-0.2], guard: [0.1], death: [0.2, 0, 1.15] }), stretch(stem, { rise: [-0.1, 0.35], slam: [0.1, -0.1], draw: [0.12, -0.2], loose: [-0.05, 0.15], guard: [0.1, -0.2] }),
    pose(wrist, { rest: [-0.3], wind: [-0.4, 0.3], strike: [0.85, -0.2], rise: [-0.45], slam: [1.3], draw: [0.15, 0.25], loose: [0.55], guard: [0.5], hit: [-0.45], go: [0.15], death: [0.35, 0.5] }), swing(wrist, [0.04, 0.1, 0.07], 1.5), inStep(wrist, [0.1, 0, 0.12], { lag: 0.8 }), above(wrist, [0, 0.6, 0.26], 0.06), above(wrist, [0, 2.05, 0], 0.2),
    frill,
    fingers.flatMap(({ joints, turn, i }) => {
      const thumb = i === 4;

      return [
        pose(joints[0], { rest: [0.08, 0, turn], tense: [-0.15, 0, thumb ? 0.25 : turn], death: [0.75, 0, -turn * 0.6] }),
        ...joints.map((j, k) => (a) => {
          // One finger after the other, from the little one on.
          const beck = Math.max(0, Math.sin(a.time * 2.4 - i * 0.75 - k * 0.3)) ** 4;
          // Flat for a slap, a fist for a grab.
          const fist = a.strike * 0.85 + a.guard * 0.8 + a.draw * 1.05 + a.death * 0.7 - a.loose * 0.12 - a.slam * 0.06 + a.hit * 0.3;
          j.rotation.x += beck * (thumb ? 0.2 : 0.62) * (a.calm + a.go * 0.6) + fist * (thumb ? 0.55 : 1);
        }),
      ];
    }),
    spray(rig, sparks, { at: [0, 1.2, 0.6], to: [0, 0, 1.2], light: true }),
  ];
}, { size: 1, light: 1.3, rough: 0.55, height: 2.6, throws: { tint: '#ffe79a', spark: '#fff6cc', size: 0.9, trail: 1, mouth: [1.6, 0.6] } });
