import * as THREE from 'three';
import { ease } from '../kit.js';
import {
  SIDES, TAU, above, arm, box, coat, cone, creature, cyl, eyes, glance, grade, hop, hull, ico, inStep, lerp, lit, march, part, pose, remains, rough, shade, slab, spray, swing, torus, tube, turned, twoLegs,
} from './kit.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const plain = (c) => grade(c, c, 0, 1)(0, 0);
const flat = [-Math.PI / 2, 0, 0];

const MOON = '#ffdd7c';
const FRESH = '#fffbe6';
const STRAW = '#f2bb4a';

/**
 * A moon that is not pruned drifts off, so he pruned: first the hedges of them, then the big ones, and in the end what he
 * had on his own shoulders. He says it will grow back.
 */
export const gardener = creature((rig) => {
  const [GREEN, SHIRT, RED, STEEL] = ['#2f8f5b', '#f0653a', '#e23b34', '#dfe9f2'];
  const body = rig.joint(null, 0, 0.92, 0);
  const clothes = rig.joint(body);
  rig.put(clothes, [
    part(turned([[-0.34, 0.42], [-0.16, 0.7], [0.14, 0.84], [0.44, 0.82], [0.72, 0.7]], 12), grade(shade(GREEN, 0.75), GREEN, -0.3, 0.4), { s: [1, 1, 0.9] }),
    part(turned([[0.5, 0.79], [0.8, 0.74], [1.06, 0.56], [1.2, 0.3], [1.24, 0.2]], 12), SHIRT, { s: [1, 1, 0.88], ao: 0.1 }),
    // The bib, its pocket, and braces that go over his shoulders and cross on his back.
    part(slab([[-0.44, 0], [0.44, 0], [0.36, 0.52], [-0.36, 0.52]], 0.14, 0.03), GREEN, { p: [0, 0.52, 0.65], r: [-0.3, 0, 0], ao: 0 }), part(slab([[-0.24, 0], [0.24, 0], [0.24, 0.24], [-0.24, 0.24]], 0.08, 0.02), shade(GREEN, 1.25), { p: [0, 0.56, 0.75], r: [-0.3, 0, 0], ao: 0 }),
    ...SIDES.flatMap((s) => [
      part(tube([[s * 0.34, 0.98, 0.56], [s * 0.4, 1.2, 0.16], [s * 0.3, 1.12, -0.34], [-s * 0.26, 0.6, -0.76]], 0.085, { sides: 5, steps: 8, squash: 0.5 }), GREEN, { ao: 0 }), part(cyl(0.1, 0.1, 0.06, 7), '#ffd04a', { p: [s * 0.32, 0.96, 0.6], r: [1.2, 0, 0], ao: 0 }),
    ]),
  ]);

  // ---------------------------------------------------------------- what he left of his head
  const head = rig.joint(body, 0.2, 2.06, 0.02);
  const OPEN = 1.02;
  const on = (t, r) => [Math.sin(OPEN + Math.PI + t) * r, Math.cos(OPEN + Math.PI + t) * r];
  const ends = 2.2;
  rig.put(head, [
    part(tube(Array.from({ length: 11 }, (_, i) => [...on(lerp(-ends, ends, i / 10), 0.66 + 0.08 * Math.abs(i / 5 - 1)), 0]), (t) => 0.02 + 0.44 * Math.sin(t * Math.PI) ** 0.85, { sides: 10, steps: 20 }), (x, y) => plain(Math.hypot(x, y) < 0.44 ? FRESH : MOON), { ao: 0.06 }),
    ...[[-1.05, 0.86, 0.17, 0.14], [1.05, 0.72, 0.19, 0.13], [1.5, 0.76, 0.08, 0.09], [-1.55, 0.72, 0.1, 0.09], [0.55, 0.98, 0.22, 0.09]].flatMap(([t, r, z, w]) => SIDES.map((f) => { const [x, y] = on(t, r); return part(cyl(w, w, 0.05, 7), '#e3bd66', { p: [x, y, f * (z + 0.12)], r: [Math.PI / 2, 0, 0], ao: 0 }); })),
    part(rough(ico(0.17, 1), 0.01, 2), '#ff9d6e', { p: [on(0, 0.66)[0] + 0.02, on(0, 0.66)[1] - 0.03, 0.54], ao: 0 }),
    // Moustache, not pruned at all.
    ...SIDES.map((s) => part(tube([[0, 0, 0], [s * 0.26, -0.03, 0.02], [s * 0.46, 0.1, -0.08]], (t) => 0.13 - t * 0.09, { sides: 6, steps: 5 }), '#ffffff', { p: [on(0, 0.66)[0] + 0.02, on(0, 0.66)[1] - 0.2, 0.47], ao: 0 })),
  ]);
  // The hat has nothing to sit on any more; it hangs on the upper horn.
  const [tx, ty] = on(ends, 0.74);
  const hat = rig.joint(head, tx, ty, 0);
  rig.put(hat, [
    part(rough(turned([[-0.02, 0], [-0.02, 0.62], [0.05, 0.6], [0.09, 0.32], [0.34, 0.27], [0.4, 0.16], [0.41, 0]], 12), 0.015, 3), STRAW, { p: [0, -0.12, 0], ao: 0.1 }), part(cyl(0.315, 0.33, 0.1, 12), RED, { p: [0, 0.03, 0], ao: 0 }),
  ]);

  // ---------------------------------------------------------------- moons that are not ripe yet, on strings
  const peg = rig.joint(body, 0, 0.72, -0.72);
  rig.put(peg, [part(rough(turned([[-0.26, 0.24], [0.16, 0.34], [0.2, 0.3], [0.18, 0]], 9), 0.02, 5), '#a8683a', { ao: 0.2 }), part(torus(0.33, 0.05, 9), '#d59a54', { p: [0, 0.16, 0], r: [Math.PI / 2, 0, 0], ao: 0 })]);
  const moons = [[-0.98, 1.55, -0.2, 0.31], [-0.34, 2.12, -0.55, 0.25], [0.86, 1.22, -0.45, 0.27]].map(([x, y, z, r], i) => {
    const j = rig.joint(peg, x, y, z);
    rig.span(peg, [x * 0.2, 0.16, 0], j, [0, -r * 0.9, 0], 0.03, 0.03, '#fff3cf', { seg: 4, ao: 0 });
    rig.put(j, [part(ico(r, 1), '#ffe07e', { ao: 0.1 }), ...[[0.5, 0.5, 0.65], [-0.6, 0.2, 0.7], [0.1, 0.9, 0.1], [-0.3, 0.6, -0.7]].map(([a, b, c], k) => { const n = Math.hypot(a, b, c); return part(ico(r * (0.24 + (k % 2) * 0.1), 0), '#d99a3a', { p: [(a / n) * r * 0.84, (b / n) * r * 0.84, (c / n) * r * 0.84], ao: 0 }); })]);
    return { j, i };
  });

  // ---------------------------------------------------------------- the shears
  const grip = rig.joint(body, -0.05, 0.34, 1.2);
  const halves = SIDES.map((s) => {
    const j = rig.joint(grip, 0, s * 0.03, 0);
    const sheet = (points, h) => part(slab(points.map(([x, z]) => [x * s, -z]), h, 0.02), STEEL, { r: flat, ao: 0 });
    rig.put(j, [
      sheet([[-0.1, -0.2], [0.14, -0.16], [0.26, 0.3], [0.3, 0.9], [0.18, 1.4], [0.0, 1.62], [-0.04, 1.2], [-0.05, 0.2]], 0.08),
      part(slab([[-0.045, 0.24], [0.02, 0.24], [0.04, 1.2], [0.0, 1.6], [-0.04, 1.2]].map(([x, z]) => [x * s, -z]), 0.1, 0.02), '#ffffff', { r: flat, ao: 0 }),
      part(tube([[0, 0, -0.1], [-s * 0.14, 0, -0.34], [-s * 0.34, 0, -0.62]], 0.055, { sides: 5, steps: 3 }), '#8794ab', { ao: 0 }),
      part(tube([[-s * 0.26, 0, -0.5], [-s * 0.44, 0, -0.78], [-s * 0.5, 0, -1.06]], (t) => 0.085 + t * 0.035, { sides: 7, steps: 4 }), RED, { ao: 0 }),
    ]);
    return { s, j };
  });
  rig.put(grip, [part(cyl(0.12, 0.12, 0.2, 8), '#ffd04a', { ao: 0 })]);

  // His hands are where the handles are, for as long as he is there.
  const hands = {};
  const [P, E] = [new THREE.Vector3(), new THREE.Euler()];
  rig.late.push((a) => {
    for (const { s, j } of halves) {
      const { hand: palm } = hands[-s];
      P.set(-s * 0.45, 0, -0.84).applyEuler(E.set(0, j.rotation.y, 0)).applyEuler(grip.rotation).add(grip.position);
      palm.position.lerp(P, 1 - clamp(a.death * 5));
    }
  });
  for (const s of SIDES) {
    hands[s] = arm(rig, { s, from: body, shoulder: [0.62, 0.9, 0.08], hand: [0.7, 0.4, 0.5], r: [0.24, 0.19, 0.15], color: MOON, sleeve: SHIRT, bend: [0.36, -0.12, -0.22] });
    rig.put(hands[s].hand, [part(rough(ico(0.24, 1), 0.02, 4), '#e8b45c', { s: [1, 0.85, 1.15], ao: 0 }), part(cyl(0.2, 0.17, 0.1, 8), '#c98a3a', { p: [0, 0, -0.2], r: [Math.PI / 2, 0, 0], ao: 0 })]);
  }

  return [
    twoLegs(rig, {
      body, hip: [0.36, -0.2, 0], foot: [0.44, 0.05], leg: [0.3, 0.26, 0.23], color: shade(GREEN, 0.8), step: 0.62, lift: 0.2, roll: 0.1, bob: 0.06, rear: 0.14, push: 0.2, fall: 'none',
      shoe: () => [part(cyl(0.29, 0.25, 0.34, 8), '#7a4a34', { p: [0, 0.24, -0.02], ao: 0.1 }), part(torus(0.29, 0.06, 8), '#c98a5a', { p: [0, 0.41, -0.02], r: [Math.PI / 2, 0, 0], ao: 0 }), part(hull([[-0.28, 0.12, 0.2, 0.12], [0.1, 0.13, 0.26, 0.15], [0.42, 0.12, 0.24, 0.13], [0.52, 0.1, 0.12, 0.08]], 8), '#7a4a34', { ao: 0.2 })],
    }),
    (a) => {
      // Snip. It is a habit.
      const snip = Math.max(0, Math.sin(a.time * 1.9)) ** 8 * a.calm;
      const open = 0.34 + a.wind * 0.62 + (a.draw + a.rise) * 0.55 + a.crouch * 0.3 - (a.strike + a.loose + a.slam) * 0.33 - snip * 0.22 + a.hit * 0.3 + a.guard * 0.2 + Math.sin((a.turns ?? 0) * TAU) * 0.06 * a.go + a.death * 0.35;
      for (const { s, j } of halves) j.rotation.y += s * open;
      // He falls out of his clothes; what is left of the moon and all the others are free to go.
      const down = ease(clamp(a.death * 1.7));
      const off = ease(clamp(a.death * 1.35 - 0.18));
      clothes.scale.set(1 + down * 0.22, 1 - down * 0.6, 1 + down * 0.22);
      body.position.y -= down * 0.72;
      head.position.y += off * 1.55;
      head.position.x -= off * 0.35;
      head.rotation.z += off * 0.4;
      for (const { j, i } of moons) {
        const w = a.time * 1.1 + i * 2;
        j.position.x += Math.sin(w) * 0.07 * a.live + off * [-0.8, 0.2, 0.9][i];
        j.position.y += Math.cos(w * 1.3) * 0.06 * a.live + off * [1.3, 1.0, 1.9][i] + a.draw * 0.25 - a.loose * 0.35;
        j.position.z += Math.cos(w * 0.8) * 0.05 * a.live - a.go * 0.3 - a.strike * 0.3 + a.wind * 0.2 + a.hit * 0.3 - off * 0.3;
        j.scale.setScalar(1 + a.draw * 0.25);
      }
      const lies = ease(clamp(a.death * 2.2 - 0.3));
      grip.position.y -= lies * 0.36;
      grip.position.z += lies * 0.35;
      grip.rotation.x -= grip.rotation.x * lies;
    },
    pose(body, { wind: [0, 0.75, 0], strike: [0.1, -0.35, 0], draw: [-0.1], loose: [0.12], rise: [-0.1], slam: [0.2] }),
    pose(grip, { rest: [0.16, 0, 0], wind: [-0.5, 0.35, 0, 0.15, 0.4, -0.15], strike: [0.1, -0.1, 0, 0, -0.12, 0.35], draw: [-1.65, 0, 0, 0, 1.15, -0.3], loose: [0.1, 0, 0, 0, 0.1, 0.35], rise: [-1.5, 0, 0, 0, 1.1, -0.3], slam: [0.2, 0, 0, 0, -0.1, 0.3], guard: [-0.7, 0, 0.7, 0, 0.35, -0.2], hit: [-0.3, 0.2, 0, 0, 0.1] }), swing(grip, [0.04, 0.06, 0], 0.95), inStep(grip, [0.04, 0.1, 0]),
    pose(head, { rest: [-0.42, 0, -0.06], wind: [0, -0.5, 0.14], strike: [0.3, 0.3, 0], draw: [-0.25], loose: [0.4], guard: [0.3], hit: [-0.35, 0, 0.3] }), glance(head, { wide: 0.3, speed: 0.6 }), inStep(head, [0, 0, 0.07]),
    pose(hat, { rest: [0.1, 0, -0.62], wind: [0, 0, 0.3], strike: [0.4, 0, -0.4], draw: [-0.3], loose: [0.5], hit: [0, 0, 0.6] }), swing(hat, [0.06, 0.1, 0.1], 1.4), inStep(hat, [0, 0, 0.16], { lag: 0.8 }),
    SIDES.map((s) => pose(hands[s].hand, { death: [0, 0, 0, s * 0.35, -0.2, 0.1] })),
    // At the height of the eyes the crescent is thickest.
    eyesOn(rig, head, on),
    spray(rig, Array.from({ length: 12 }, (_, i) => part(slab([[-0.14, -0.06], [0.15, -0.08], [0.1, 0.1], [-0.08, 0.1]], 0.07, 0.02), i % 3 ? FRESH : MOON, { p: [Math.sin(i * 0.52) * (1.1 + (i % 3) * 0.3), (i % 4) * 0.25, Math.cos(i * 0.52) * (1.1 + (i % 2) * 0.35)], r: [i, i * 2, 0], ao: 0 })), { at: [0, 1.1, 0.6], to: [0, 0.3, 0.7], heavy: true }),
  ];
}, { size: 1.02, light: 1.1, rough: 0.85, height: 4.2, throws: { tint: '#fff0b8', spark: '#ffffff', size: 1.2, trail: 2, mouth: [2.6, 1.0] } });

/** Two eyes on the thick part of the crescent, one a little higher than the other. */
function eyesOn(rig, head, on) {
  const [x, y] = on(0, 0.66);
  const face = rig.joint(head, x + 0.02, y + 0.17, 0.43);
  return eyes(rig, face, [0.18, 0, 0], { look: 'angry', r: 0.135, color: '#fff7c0', socket: '#4a3557', turn: 0.3, tilt: -0.3 });
}

/** It had the whole of a small moon to itself and has made a home of it: six front doors, one mole. */
export const moonMole = creature((rig) => {
  const [FUR, PINK, CHEESE, HOLE] = ['#75507c', '#ff9aa6', '#fbe28c', '#6d4a3c'];
  const R = 0.7;
  const base = rig.joint();
  const moon = rig.joint(base, 0, R + 0.05, 0);
  const holes = [[0, 0.99, 0.12], [-0.8, 0.52, -0.28], [0.72, 0.66, -0.3]].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
  const doors = [...holes, new THREE.Vector3(-0.72, 0.05, 0.7).normalize(), new THREE.Vector3(0.86, -0.05, 0.5).normalize(), new THREE.Vector3(0.05, 0.05, -1).normalize()];
  const turnTo = (v) => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v)); return [e.x, e.y, e.z]; };
  // Two halves, so that it can come apart.
  const halves = SIDES.map((s) => {
    const j = rig.joint(moon);
    rig.put(j, [
      part(turned([[0, R], [R * 0.34, R * 0.94], [R * 0.64, R * 0.77], [R * 0.87, R * 0.5], [R * 0.98, R * 0.2], [R, 0]], 14), CHEESE, { r: [0, 0, -s * Math.PI / 2], ao: 0 }), part(cyl(R * 0.9, R * 0.9, 0.02, 14), '#e8ac3c', { p: [-s * 0.005, 0, 0], r: [0, 0, -s * Math.PI / 2], ao: 0 }),
      ...[[0.3, 0.2, 0.12], [-0.25, -0.3, 0.16], [-0.3, 0.3, 0.1], [0.3, -0.25, 0.1]].map(([y, z, w]) => part(cyl(w, w, 0.02, 7), '#b97722', { p: [-s * 0.018, y, z], r: [0, 0, Math.PI / 2], ao: 0 })),
    ]);
    return { s, j };
  });
  const front = rig.joint(moon);
  doors.forEach((v, i) => {
    const w = [0.4, 0.28, 0.26, 0.17, 0.2, 0.24][i];
    const place = (out) => ({ p: v.clone().multiplyScalar(R + out).toArray(), r: turnTo(v), ao: 0 });
    rig.put(i ? halves[v.x < 0 ? 0 : 1].j : front, [part(cyl(w, w, 0.03, 9).rotateX(Math.PI / 2), HOLE, place(0)), part(torus(w, 0.09, 9), '#dfb552', place(-0.035 - w * w * 0.35))]);
  });

  // The mole. Its long body is inside; how much of it comes out is up to it.
  const mole = rig.joint(moon);
  const head = rig.joint(mole, 0, 0, 0.12);
  rig.put(mole, [part(hull([[-0.42, 0, 0.16, 0.16], [-0.2, 0, 0.23, 0.22], [0.16, 0, 0.22, 0.21]], 9), FUR, { ao: 0 })]);
  rig.put(head, [
    part(hull([[-0.12, 0, 0.2, 0.2], [0.04, 0.02, 0.285, 0.27], [0.2, 0, 0.24, 0.22], [0.36, -0.03, 0.12, 0.11], [0.42, -0.03, 0, 0]], 9), coat('#a87c98', FUR, '#54365c', -0.2, 0.2), { ao: 0 }),
    // A nose like a star.
    part(ico(0.085, 0), PINK, { p: [0, -0.03, 0.44], ao: 0 }), ...Array.from({ length: 7 }, (_, i) => { const w = (i / 7) * TAU; return part(cone(0.04, 0.17, 4), PINK, { p: [Math.sin(w) * 0.13, -0.03 + Math.cos(w) * 0.13, 0.44], r: [0, 0, -w], ao: 0 }); }),
    ...SIDES.map((s) => part(box(0.07, 0.13, 0.04), '#ffffff', { p: [s * 0.04, -0.19, 0.31], r: [-0.2, 0, 0], ao: 0 })),
  ]);
  const paws = SIDES.map((s) => {
    const j = rig.joint(mole, s * 0.27, 0.02, 0.2);
    rig.put(j, [
      part(rough(ico(0.15, 0), 0.01, 3), PINK, { s: [1.05, 0.6, 1.2], ao: 0 }),
      ...[-0.11, -0.04, 0.04, 0.11].map((x, i) => part(cone(0.042, 0.23 + (i % 3 ? 0.05 : 0), 4), '#fff6e6', { p: [x * 1.15, 0, 0.23], r: [Math.PI / 2, 0, -x * 2.2], ao: 0 })),
    ]);
    return { s, j };
  });
  const [Q0, Q1, Z] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(0, 0, 1)];
  let door = 0;
  return [
    // Up there everything falls slowly.
    hop(rig, { base, far: 1.35, high: 0.62, squash: 0.07, pound: 0.4, lean: 0.2, rear: 0.3, w: 0.7, fall: 'none' }),
    (a) => {
      // While nothing happens it tries one door after the other.
      const t = a.time / 2.6;
      const u = t % 1;
      const hidden = Math.max(clamp(1 - u * 7), clamp((u - 0.86) * 7)) * a.calm;
      const duck = Math.max(a.wind, a.crouch, a.guard, a.draw, a.rise) * live(a);
      // It can only change doors while it is inside.
      if (Math.max(hidden, duck) > 0.8) door = duck > hidden ? 0 : [0, 1, 0, 2][Math.floor(t) % 4];
      const at = holes[door];
      const out = R * (1.36 + a.strike * 0.4 + a.loose * 0.4 + a.fly * 0.3 + a.go * 0.06 + a.breath * 0.03 - hidden * 1.2 - duck * 1.24 - a.hit * 0.3);
      Q0.setFromUnitVectors(Z, at);
      mole.quaternion.copy(Q0);
      mole.position.set(0, 0, out).applyQuaternion(Q0);
      mole.scale.setScalar(1.3 - Math.max(hidden, duck) * 0.75);
      // The door he shoots out of turns to you first.
      moon.rotation.x += a.strike * 1.2 + a.fly * 0.9 + a.loose * 0.4 - duck * 0.3 + a.go * 0.15;
      moon.position.y += a.crouch * 0.06 + a.wind * 0.32;

      // Out of doors for good.
      const crack = ease(clamp(a.death * 2 - 0.35));
      front.scale.setScalar(Math.max(0.001, 1 - crack * 1.4));
      for (const { s, j } of halves) {
        j.position.x += s * crack * 0.72;
        j.position.y -= crack * (R - 0.05);
        j.rotation.z -= s * crack * 1.45;
      }
      if (a.death) {
        mole.position.y = lerp(mole.position.y, -R + 0.2, crack);
        mole.position.z = lerp(mole.position.z, 0.3, crack);
        mole.quaternion.slerp(Q1.setFromEuler(new THREE.Euler(-0.15, 0.2, Math.PI)), crack);
        mole.scale.setScalar(1.3);
      }
    },
    paws.map(({ s, j }) => pose(j, { rest: [0.5, s * 0.2, 0], strike: [-0.6, -s * 0.5, 0, s * 0.12, 0.05, 0.25], fly: [-0.3, s * 0.5, 0, s * 0.1, 0, 0.1], hit: [-0.6], death: [0.9, s * 0.7, 0, s * 0.1, 0, 0.1] })), paws.map(({ s, j }) => swing(j, [0.12, 0, 0], 2.6, s)),
    pose(head, { rest: [1.25, 0, 0, 0, 0, 0.06], strike: [-1.4, 0, 0, 0, 0, 0.06], fly: [-1.0], loose: [-0.7], hit: [-0.6, 0.3], death: [-1.1, 0, 0, 0, 0, -0.06] }), glance(head, { wide: 0.45, jerky: true }),
    eyes(rig, head, [0.125, 0.13, 0.22], { look: 'round', r: 0.075, color: '#fff2a0', socket: '#24142c', turn: 0.4, tilt: -0.6 }),
    remains(rig, Array.from({ length: 7 }, (_, i) => part(rough(ico(0.07 + (i % 3) * 0.03, 0), 0.02, i), i % 2 ? CHEESE : '#e8ac3c', { p: [Math.sin(i * 2.4) * 0.75, 0.05, Math.cos(i * 2.4) * 0.6], ao: 0 })), { from: 0.3, till: 0.6 }),
  ];
}, { size: 0.95, light: 1.4, rough: 0.9, height: 1.75 });
const live = (a) => (a.death ? 0 : 1);

/** Two for a shilling at the garden gate. This one was never paid for, and it has caught something. */
export const gardenGnome = creature((rig) => {
  const [RED, BLUE, BEARD, SKIN] = ['#e8352f', '#2f6fd8', '#ffffff', '#ffc6a0'];
  const base = rig.joint();
  rig.put(base, [
    part(rough(turned([[0, 0.52], [0.1, 0.54], [0.17, 0.44], [0.18, 0]], 10), 0.015, 2), '#4fae4a', { ao: 0.2 }),
    ...SIDES.map((s) => part(hull([[-0.12, 0.26, 0.13, 0.11], [0.16, 0.26, 0.17, 0.12], [0.36, 0.25, 0.14, 0.1], [0.44, 0.27, 0.05, 0.05]], 7), '#4a2f3a', { p: [s * 0.2, 0, 0.04], ao: 0 })),
  ]);
  const body = rig.joint(base, 0, 0.3, 0);
  rig.put(body, [
    part(turned([[0, 0.42], [0.16, 0.49], [0.4, 0.45], [0.62, 0.34], [0.74, 0.22]], 11), BLUE, { ao: 0.25 }), part(torus(0.475, 0.055, 11), '#3a2434', { p: [0, 0.22, 0], r: [Math.PI / 2, 0, 0], ao: 0 }), part(box(0.2, 0.17, 0.07), '#ffd04a', { p: [0, 0.2, 0.5], ao: 0 }),
    ...SIDES.map((s) => part(tube([[s * 0.33, 0.58, 0], [s * 0.52, 0.42, 0.12], [s * 0.42, 0.36, 0.42]], (t) => 0.15 - t * 0.03, { sides: 7, steps: 4 }), shade(BLUE, 1.12), { ao: 0 })),
    ...SIDES.map((s) => part(ico(0.13, 1), SKIN, { p: [s * 0.4, 0.38, 0.5], ao: 0 })),
  ]);
  const head = rig.joint(base, 0, 1.1, 0.04);
  rig.put(head, [
    part(ico(0.34, 1), SKIN, { ao: 0 }), part(ico(0.13, 1), '#ff8d6e', { p: [0, -0.03, 0.38], ao: 0 }), ...SIDES.map((s) => part(ico(0.09, 0), '#ffa58c', { p: [s * 0.23, -0.07, 0.27], ao: 0 })),
    // The beard comes down to the buckle.
    part(rough(hull([[-0.72, 0.2, 0.03, 0.03], [-0.4, 0.18, 0.2, 0.13], [-0.1, 0.12, 0.36, 0.2], [0.06, 0.02, 0.36, 0.24], [0.14, 0, 0.2, 0.1]], 9), 0.02, 4), BEARD, { p: [0, 0, 0.32], r: [-Math.PI / 2, 0, 0], ao: 0 }),
    ...SIDES.map((s) => part(tube([[0, 0, 0], [s * 0.16, -0.03, 0.0], [s * 0.3, 0.05, -0.07]], (t) => 0.085 - t * 0.055, { sides: 5, steps: 4 }), BEARD, { p: [0, -0.1, 0.4], ao: 0 })),
  ]);
  const hat = rig.joint(head, 0, 0.18, -0.07);
  rig.put(hat, [part(turned([[0, 0.43], [0.09, 0.42], [0.36, 0.3], [0.72, 0.15], [1.0, 0.055], [1.1, 0]], 11), RED, { r: [-0.2, 0, 0], s: [0.94, 1, 0.94], ao: 0.12 }), part(torus(0.38, 0.06, 11), shade(RED, 0.75), { p: [0, 0.02, 0], r: [Math.PI / 2 - 0.2, 0, 0], ao: 0 })]);

  // The rod, and what is on it.
  const rod = rig.joint(body, 0.4, 0.4, 0.52);
  const tipAt = [0.2, 1.36, 0.82];
  rig.put(rod, [part(tube([[-0.02, -0.34, -0.22], [0, 0, 0], [0.05, 0.76, 0.32], tipAt], (t) => 0.065 - t * 0.026, { sides: 6, steps: 9 }), '#d08a44', { ao: 0 }), part(cyl(0.1, 0.1, 0.12, 8), '#ffd04a', { p: [0.0, 0.12, 0.13], r: [0, 0, Math.PI / 2], ao: 0 })]);
  const line = rig.joint(rod, ...tipAt);
  const catchIt = rig.joint(line, 0, -0.72, 0);
  rig.span(line, [0, 0, 0], catchIt, [0, 0.1, 0], 0.024, 0.024, '#ffffff', { seg: 4, ao: 0 });
  const crescent = Array.from({ length: 9 }, (_, i) => { const t = lerp(-2.15, 2.15, i / 8); return [Math.sin(t + 2.6) * 0.25, Math.cos(t + 2.6) * 0.25 - 0.15, 0]; });
  rig.shine(catchIt, [lit(tube(crescent, (t) => 0.015 + 0.145 * Math.sin(t * Math.PI), { sides: 7, steps: 12 }), '#ffcb3e')]);
  rig.put(catchIt, [part(torus(0.05, 0.02, 6), '#cfd6e4', { p: [0, 0.09, 0], ao: 0 })]);
  const shard = (c, x, z, r, k = 1) => [part(slab([[-0.2 * k, -0.16 * k], [0.18 * k, -0.2 * k], [0.24 * k, 0.1 * k], [0, 0.22 * k], [-0.22 * k, 0.12 * k]], 0.07, 0.02), c, { p: [x, 0.07, z], r: [-Math.PI / 2 + 0.25, r * 0.12, r], ao: 0 }), part(slab([[-0.2 * k, -0.16 * k], [0.18 * k, -0.2 * k], [0.24 * k, 0.1 * k], [0, 0.22 * k], [-0.22 * k, 0.12 * k]].map(([a, b]) => [a * 0.92, b * 0.92]), 0.04, 0.01), '#c8633c', { p: [x, 0.1, z], r: [-Math.PI / 2 + 0.25, r * 0.12, r], ao: 0 })];
  return [
    march(rig, { base, w: 0.8, d: 0.8, step: 0.5, rock: 0.2, turn: 0.32, bow: 0.42, fall: 'none' }),
    (a) => {
      base.rotation.y += (a.past ? 0 : a.slam * TAU) - a.rise * 0.8;
      base.rotation.x += a.rise * 0.2;
      // The line pays out with a throw.
      const far = a.strike * 1.15 + a.slam * 0.75 + a.rise * 0.2;
      catchIt.position.y -= far;
      // It goes over backwards and is six pieces.
      const k = ease(clamp(a.death * 2.1 - 0.12));
      const apart = ease(clamp(a.death * 2.2 - 0.75));
      base.rotation.x -= k * 0.35 * (1 - apart);
      body.scale.setScalar(Math.max(0.001, 1 - apart * 0.999));
      head.position.y += Math.sin(apart * Math.PI) * 0.35 - apart * 0.72;
      head.position.z -= apart * 0.5;
      head.rotation.x -= apart * 1.2;
      rod.position.y -= apart * 0.6;
    },
    pose(body, { wind: [-0.1, 0.5, 0], strike: [0.15, -0.35, 0], rise: [0], slam: [0] }),
    // It does not move. Only its eyes do, and you were not looking at them.
    pose(head, { rest: [-0.42], wind: [-0.12, 0.2, 0, 0, 0, -0.06], strike: [0.35, 0, 0, 0, 0, 0.12], hit: [0, 0.4], guard: [0.2] }),
    pose(rod, { wind: [-1.05, 0.1, -0.2, 0, 0.15, -0.1], strike: [0.68, 0, 0, 0, 0, 0.1], rise: [-0.35, 0, -0.75], slam: [0.5, 0, -0.85], guard: [-0.6, 0, 0.6], hit: [-0.4, 0, -0.2] }),
    above(rod, tipAt, 0.35),
    pose(line, { wind: [1.0], strike: [-1.8], rise: [0.1, 0, 1.6], slam: [-0.5, 0, 1.75], hit: [0.6] }), swing(line, [0.16, 0, 0.13], 1.8), inStep(line, [0.2, 0, 0.3], { lag: 1 }),
    above(line, [0, -1.0, 0], 0.1), above(catchIt, [0, -0.15, 0], 0.45), swing(catchIt, [0, 0.6, 0], 1.1),
    eyes(rig, head, [0.135, 0.075, 0.31], { look: 'wide', r: 0.075, color: '#fff6c8', socket: '#33243a', turn: 0.35, tilt: -0.15 }),
    remains(rig, [...shard(BLUE, 0.4, 0.35, 0.4, 1.2), ...shard(BLUE, -0.45, 0.28, 2.2, 1.1), ...shard(BEARD, 0.05, 0.62, 1.2), ...shard(BLUE, 0.55, -0.25, 3.6, 1), ...shard('#ffd04a', -0.2, 0.75, 0.9, 0.5), ...shard(BLUE, -0.55, -0.2, 5, 1.05), ...shard(SKIN, 0.3, 0.8, 2.4, 0.6)], { from: 0.34, till: 0.62 }),
  ];
}, { size: 0.98, light: 1.3, rough: 0.28, metal: 0.02, height: 2.2 });
