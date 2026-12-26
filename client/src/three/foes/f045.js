import { ease } from '../kit.js';
import {
  SIDES, TAU, above, box, cone, creature, cyl, dodeca, eyes, glance, grade, hop, hull, ico, inStep, lerp, lit, march, part, plate, pose, remains, rough, shade, slab, spray, swing, taper, torus, tube, turned,
} from './kit.js';

const clamp = (k) => Math.min(1, Math.max(0, k));
const across = [0, Math.PI / 2, 0];

const BRASS = '#ffc04a';
const IRON = '#43405a';
const COAL = '#5b4a5c';
const EMBER = '#ff7a2e';

const heart = (r) => Array.from({ length: 16 }, (_, i) => {
  const t = (i / 16) * TAU;
  return [Math.sin(t) ** 3 * r, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.08) * r];
});

/**
 * Forty years out in the cold and it has not cooled. It comes in on time, it does not stop for anybody, and what drives
 * it is behind the grate for all to see.
 */
export const coalheart = creature((rig) => {
  // Hung on its rear axle, so that it can rear up.
  const body = rig.joint(null, 0, 0.72, -0.65);
  const Y = 0.64;
  const on = (turn, z, r) => [Math.sin(turn) * r, Y + Math.cos(turn) * r, z];
  rig.put(body, [
    part(rough(hull([[-0.62, Y, 0.5, 0.5], [-0.42, Y, 0.84, 0.84], [0.1, Y, 0.99, 0.97], [0.7, Y, 1.0, 1.0], [1.3, Y, 0.96, 0.96], [1.66, Y, 0.88, 0.88]], 13), 0.07, 5), grade('#3b2f47', '#8a7486', Y - 0.7, Y + 1.05), { ao: 0.1 }),
    ...[[0.75, 0.0, 0.3], [-0.95, 0.25, 0.34], [0.3, 0.72, 0.26], [-0.5, 0.95, 0.3], [1.25, 0.8, 0.3], [-1.5, 0.7, 0.32], [0.95, -0.35, 0.24], [1.6, 0.2, 0.3]].map(([t, z, r], i) => part(rough(dodeca(r), 0.05, i), i % 2 ? '#75607a' : COAL, { p: on(t, z, 0.86), r: [i, i * 1.7, 0], ao: 0.1 })),
    ...[-0.22, 0.52, 1.24].map((z) => part(torus(1.02, 0.07, 22), BRASS, { p: [0, Y, z], ao: 0 })),
    // Under it, the frame that carries the axles.
    part(box(1.3, 0.22, 2.3), IRON, { p: [0, -0.08, 0.6], ao: 0.2 }), ...[0, 1.15].map((z) => part(cyl(0.09, 0.09, 2.1, 7), IRON, { p: [0, 0, z], r: [0, 0, Math.PI / 2], ao: 0 })),
    part(turned([[0, 0.33], [0.2, 0.32], [0.36, 0.24], [0.46, 0.08], [0.47, 0]], 10), BRASS, { p: [0, Y + 0.92, 0.12], ao: 0 }), part(torus(0.35, 0.05, 12), shade(BRASS, 0.75), { p: [0, Y + 0.95, 0.12], r: [Math.PI / 2, 0, 0], ao: 0 }),
  ]);
  // Where the crust has cracked one can see how hot it still is.
  rig.shine(body, [[0.45, 0.05, 0.9], [-0.3, 0.0, 0.42], [-0.62, 0.5, 1.2], [0.25, 0.6, 1.15], [1.15, 0.1, 0.5], [-1.2, 0.0, 0.5], [1.4, 0.65, 1.15], [-1.35, 0.95, 1.25]].map(([t, z0, z1], i) => lit(
    tube([0, 1, 2, 3, 4].map((k) => on(t + (k % 2 ? 0.1 : -0.1) + k * 0.03, lerp(z0, z1, k / 4), 0.985)), (k) => 0.05 * Math.sin(k * Math.PI) + 0.018, { sides: 4, steps: 4 }), i % 2 ? '#ff8a35' : '#ffb347', {},
  )));

  // The grate, tilted up like a face.
  const door = rig.joint(body, 0, Y + 0.05, 1.64);
  rig.put(door, [
    part(cyl(0.86, 0.94, 0.34, 16), IRON, { p: [0, 0, 0], r: [Math.PI / 2, 0, 0], ao: 0.1 }), part(plate(Array.from({ length: 16 }, (_, i) => [Math.sin((i / 16) * TAU) * 0.8, Math.cos((i / 16) * TAU) * 0.8]), 0.04), '#2b1726', { p: [0, 0, 0.18], ao: 0 }), part(torus(0.84, 0.11, 18), BRASS, { p: [0, 0, 0.2], ao: 0 }),
    ...Array.from({ length: 8 }, (_, i) => part(ico(0.06, 0), '#fff0c0', { p: [Math.sin((i + 0.5) / 8 * TAU) * 0.84, Math.cos((i + 0.5) / 8 * TAU) * 0.84, 0.31], ao: 0 })),
    ...[[-0.46, 1.32], [0, 1.64], [0.46, 1.32]].map(([x, h]) => part(cyl(0.035, 0.035, h, 5), IRON, { p: [x, 0, 0.44], ao: 0 })),
  ]);
  const seat = rig.joint(door, 0, -0.02, 0.27);
  const coal = rig.joint(null, 0, 1.4, 1.3);
  rig.put(coal, [part(slab(heart(0.7), 0.2, 0.05), '#d4452c', { ao: 0 })]);
  rig.shine(coal, [lit(plate(heart(0.6), 0.04), '#ff9a3c', { p: [0, 0, 0.12] }), lit(plate(heart(0.32), 0.04), '#ffe9a0', { p: [0, 0.02, 0.15] })]);

  // It does not brake, so there is a jaw in front to clear the way.
  const jaw = rig.joint(body, 0, -0.02, 1.6);
  const foot = (x) => [x, -0.55, 0.2 + 0.78 * (1 - Math.abs(x) / 1.05)];
  const lip = (x) => [x * 0.72, -0.02, 0.28 + 0.24 * (1 - Math.abs(x) / 1.05)];
  rig.put(jaw, [
    part(tube([foot(-1.05), foot(0), foot(1.05)], 0.075, { sides: 5, steps: 6 }), BRASS, { ao: 0 }), part(tube([lip(-1.05), lip(0), lip(1.05)], 0.09, { sides: 5, steps: 6 }), IRON, { ao: 0 }),
    ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => part(tube([lip(i * 0.25), foot(i * 0.25)], 0.055, { sides: 5, steps: 1 }), '#ffe2a4', { ao: 0 })),
  ]);

  const lamps = rig.joint(body, 0, Y + 0.93, 1.42);
  rig.put(lamps, SIDES.flatMap((s) => [part(cyl(0.27, 0.2, 0.36, 9), BRASS, { p: [s * 0.44, 0.02, 0], r: [Math.PI / 2, 0, 0], ao: 0 }), part(box(0.12, 0.3, 0.12), IRON, { p: [s * 0.44, -0.24, -0.06], ao: 0 })]));
  const stack = rig.joint(body, 0, Y + 0.86, 1.0);
  rig.put(stack, [part(turned([[0, 0.27], [0.12, 0.22], [0.56, 0.2], [0.74, 0.4], [0.98, 0.5], [1.06, 0.42]], 11), grade(COAL, '#3b3346', 0.1, 0.9), { ao: 0 }), part(torus(0.48, 0.06, 13), BRASS, { p: [0, 1.0, 0], r: [Math.PI / 2, 0, 0], ao: 0 }), part(torus(0.24, 0.05, 10), BRASS, { p: [0, 0.48, 0], r: [Math.PI / 2, 0, 0], ao: 0 })]);
  const fire = rig.joint(stack, 0, 0.98, 0);
  rig.shine(fire, [lit(cone(0.36, 0.75, 6), EMBER, { p: [0, 0.32, 0] }), lit(cone(0.2, 0.5, 5), '#ffd257', { p: [0.16, 0.24, 0.14], r: [0.1, 0, -0.2] }), lit(cone(0.18, 0.44, 5), '#ffd257', { p: [-0.18, 0.2, 0.1], r: [0.1, 0, 0.3] })]);
  const smoke = [0, 1, 2, 3].map((i) => {
    const j = rig.joint(null, 0, 3, 0);
    rig.hidden.add(j.userData.bone);
    rig.put(j, [part(rough(ico(0.34, 1), 0.05, i), i % 2 ? '#b9aecb' : '#9a8fb2', { ao: 0 })]);
    return j;
  });

  // And a tail, because it is a comet for all that.
  const flames = [[0, 0.1, 1.0, 0.36], [0.4, 0, 0.8, 0.28], [-0.4, 0, 0.8, 0.28], [0.2, -0.3, 0.6, 0.26], [-0.2, -0.3, 0.6, 0.26], [0, 0.42, 0.75, 0.26]].map(([x, y, l, r], i) => {
    const j = rig.joint(body, x, Y + y, -0.45);
    rig.shine(j, [
      lit(tube([[0, 0, 0.1], [0, 0.12, -0.35 * l], [0, 0.5 * l, -0.8 * l], [0, 1.25 * l, -1.05 * l]], (t) => r * (1 - t) ** 0.8 * (0.85 + Math.sin(t * 3) * 0.4) + 0.012, { sides: 6, steps: 6 }), grade(i % 2 ? '#ffc04a' : '#ff9a3c', i % 2 ? '#ff5a3c' : '#e23f5a', 0.1, 1.1 * l), {}),
    ]);
    return { j, i, x };
  });

  const wheels = SIDES.flatMap((s) => [0, 1.15].map((z) => {
    const axle = rig.joint(body, s * 1.1, 0, z);
    const wheel = rig.joint(axle);
    const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.25 : 0.58; return [Math.sin((i / 10) * TAU) * r, Math.cos((i / 10) * TAU) * r]; });
    rig.put(wheel, [part(torus(0.59, 0.105, 18), '#66638a', { r: across, ao: 0 }), part(slab(star, 0.1, 0.02), BRASS, { r: across, ao: 0 }), part(cyl(0.16, 0.16, 0.26, 8), EMBER, { r: [0, 0, Math.PI / 2], ao: 0 })]);
    return { s, z, axle, wheel };
  }));
  const rods = SIDES.map((s) => {
    const j = rig.joint(body, s * 1.26, 0, 0.575);
    rig.put(j, [part(box(0.09, 0.13, 1.35), '#d8d3e6', { ao: 0 }), ...[-0.575, 0.575].map((z) => part(cyl(0.12, 0.12, 0.14, 7), BRASS, { p: [0, 0, z], r: [0, 0, Math.PI / 2], ao: 0 }))]);
    return { s, j };
  });

  rig.late.push((a) => {
    // The heart sits in its grate until nothing holds it there.
    const out = clamp(a.death * 1.7 - 0.35);
    seat.updateWorldMatrix(true, false);
    const up = coal.parent.matrixWorld.clone().invert().multiply(seat.matrixWorld);
    up.decompose(coal.position, coal.quaternion, coal.scale);
    coal.scale.setScalar(1 + (Math.max(0, Math.sin(a.time * 4.4)) ** 6 * 0.12 + a.tense * 0.14 + a.burst * 0.2) * a.live);
    if (!out) return;
    const k = ease(out);
    const { x, y, z } = coal.position;
    coal.position.set(lerp(x, 1.2, k), lerp(y, 0.16, k * k) + Math.sin(Math.min(1, out * 1.25) * Math.PI) * 0.35, lerp(z, 1.95, k));
    coal.rotation.set(lerp(coal.rotation.x, -Math.PI / 2, k), 0, lerp(0, -TAU + 0.5, k));
  });

  return [
    (a) => {
      const R = 0.69;
      const turn = a.stride / R + a.crouch * 9 + a.fly * 5 - a.wind * 0.6 + a.strike * 1.4 + a.slam * 1.2;
      a.turns = a.stride / (R * TAU);
      const chug = Math.sin(a.turns * TAU * 2);
      body.position.x += a.shake * 1.5;
      body.position.y += Math.abs(chug) * 0.035 * a.go + a.breath * 0.012 + a.hit * 0.08;
      body.rotation.z += chug * 0.02 * a.go + a.hit * 0.09;
      for (const { wheel } of wheels) wheel.rotation.x += turn;
      for (const { j } of rods) {
        j.position.y += Math.sin(turn) * 0.33;
        j.position.z += Math.cos(turn) * 0.33 * 0.4;
      }
      stack.scale.set(1 + a.draw * 0.25 - a.loose * 0.12, 1 - a.draw * 0.22 + a.loose * 0.35 + Math.abs(chug) * 0.06 * a.go, 1 + a.draw * 0.25 - a.loose * 0.12);
      const roar = 1 + a.tense * 0.5 + a.burst * 0.9 + a.go * 0.2;
      fire.scale.set(1, (roar + Math.sin(a.time * 17) * 0.15) * a.live + 0.02, 1);
      for (const { j, i, x } of flames) {
        const f = 1 + Math.sin(a.time * 11 + i * 2.1) * 0.12 + a.go * 0.18 + a.crouch * 0.35 + a.fly * 0.45;
        j.scale.set(f * a.live + 0.02, (0.9 + Math.sin(a.time * 7 + i) * 0.12 - a.fly * 0.25 - a.go * 0.15) * a.live + 0.02, f * a.live + 0.02);
        j.rotation.y += -x * 0.5 + Math.sin(a.time * 3 + i) * 0.14;
        j.rotation.z += Math.sin(a.time * 2.3 + i * 1.4) * 0.12;
      }
      smoke.forEach((j, i) => {
        const t = (a.time * 0.55 + i / 4) % 1;
        j.position.set(Math.sin(i * 2.4 + a.time) * 0.12 * t, 3.05 + t * 1.15 + a.rise * 0.8, 0.35 - t * (0.5 + a.go * 0.9) - a.rise * 0.5);
        j.scale.setScalar(Math.max(0.001, Math.sin(t * Math.PI) * (0.55 + t * 0.6) * a.live));
        j.rotation.y += t * 2 + i;
      });

      // The wheels go first, then the rest sits down.
      const off = ease(clamp(a.death * 2.6 - 0.2));
      const sit = clamp(a.death * 2.6 - 0.35) ** 2;
      body.position.y -= sit * 0.36;
      body.rotation.z += Math.sin(sit * Math.PI) * 0.08 + sit * 0.05;
      for (const { s, axle, z } of wheels) {
        axle.rotation.z -= s * off * (Math.PI / 2 - 0.05);
        axle.position.x += s * off * 0.55;
        axle.position.y += off * -0.26 - s * sit * 0.08;
        axle.position.z += off * (z ? 0.12 : -0.2);
      }
      for (const { s, j } of rods) {
        j.position.x += s * off * 0.5;
        j.position.y -= off * 0.1 + s * sit * 0.08;
        j.rotation.y += s * off * 0.3;
      }
    },
    pose(body, { wind: [-0.2, 0, 0, 0, 0, -0.35], strike: [0.0, 0, 0, 0, 0.02, 0.8], rise: [-0.78, 0, 0, 0, 0.1, -0.1], slam: [0.0, 0, 0, 0, 0, 0.45], crouch: [-0.06, 0, 0, 0, 0, -0.55], fly: [-0.05, 0, 0, 0, 0, 0.3], draw: [-0.14, 0, 0, 0, 0, -0.2], loose: [0, 0, 0, 0, 0, 0.12] }),
    pose(door, { rest: [-0.42], tense: [-0.12], burst: [0.1] }),
    pose(jaw, { wind: [-0.35], strike: [-0.12, 0, 0, 0, 0.05, 0.1], rise: [0.3], slam: [0, 0, 0, 0, 0.02], crouch: [-0.15], guard: [-0.75, 0, 0, 0, 0.42, 0.1], hit: [0, 0.12], death: [-0.05, 0.1, 0, 0, 0.3, 0.1] }), inStep(jaw, [0.03, 0, 0], { twice: true }),
    pose(lamps, { rest: [-0.5], tense: [-0.15], burst: [0.2], hit: [0, 0, 0.12], death: [0.35, 0, 0.12] }), glance(lamps, { wide: 0.1, speed: 0.8 }),
    pose(stack, { rest: [-0.06], draw: [-0.25], loose: [0.22], strike: [-0.2], slam: [0.25], crouch: [-0.18], fly: [-0.35], hit: [0, 0, 0.2], death: [0.35, 0, 0.5] }), swing(stack, [0.015, 0, 0.02], 4),
    eyes(rig, lamps, [0.44, 0.02, 0.2], { look: 'angry', r: 0.17, color: '#fff3b4', socket: '#4a2436', turn: 0.1, tilt: 0 }),
    spray(rig, Array.from({ length: 12 }, (_, i) => lit(ico(0.09 + (i % 3) * 0.03, 0), i % 2 ? '#ffb347' : EMBER, { p: [Math.sin(i * 0.53) * (1.3 + (i % 3) * 0.3), (i % 4) * 0.22, Math.cos(i * 0.53) * (1.2 + (i % 2) * 0.4)] })), { at: [0, 0.3, 0.6], to: [0, 0.7, 0.2], light: true, heavy: true }),
  ];
}, { size: 1.06, light: 1.4, rough: 0.7, metal: 0.05, height: 3.6, throws: { tint: '#ff9a3c', spark: '#ffe08a', size: 1.3, trail: 2, mouth: [2.6, 0.6] } });

/** The ash bucket is the warmest place in the yard. It has been told to get out, and it has given its answer. */
export const yardCat = creature((rig) => {
  const [CREAM, INK, ENAMEL, PINK] = ['#fff1d6', '#3b3448', '#1fa3b4', '#ff9aa6'];
  const base = rig.joint(null);
  rig.put(base, [
    part(cyl(0.54, 0.38, 0.62, 14), grade(shade(ENAMEL, 0.7), ENAMEL, 0, 0.6), { p: [0, 0.32, 0], ao: 0 }), ...[[0.03, 0.39], [0.36, 0.475]].map(([y, r]) => part(torus(r, 0.03, 14), '#5fd0d8', { p: [0, y, 0], r: [Math.PI / 2, 0, 0], ao: 0 })), part(torus(0.55, 0.05, 16), '#fffaf0', { p: [0, 0.63, 0], r: [Math.PI / 2, 0, 0], ao: 0 }),
    ...SIDES.map((s) => part(box(0.06, 0.16, 0.14), '#fffaf0', { p: [s * 0.56, 0.52, 0], ao: 0 })), part(cyl(0.05, 0.05, 0.3, 7), '#d4482f', { p: [0, 0.14, 0.66], r: [0, 0, Math.PI / 2], ao: 0 }),
    part(tube([[0.58, 0.52, 0], [0.54, 0.3, 0.4], [0.14, 0.14, 0.66]], 0.022, { sides: 4, steps: 6 }), '#7f8da3', { ao: 0 }), part(tube([[-0.58, 0.52, 0], [-0.54, 0.3, 0.4], [-0.14, 0.14, 0.66]], 0.022, { sides: 4, steps: 6 }), '#7f8da3', { ao: 0 }),
  ]);
  const ash = rig.joint(base, 0, 0.62, 0);
  rig.shine(ash, [lit(cyl(0.5, 0.5, 0.04, 14), EMBER, {}), ...Array.from({ length: 9 }, (_, i) => lit(ico(0.085 + (i % 3) * 0.02, 0), i % 2 ? '#ffc04a' : '#ff5a2c', { p: [Math.sin(i * 0.7) * 0.4, 0.05, Math.cos(i * 0.7) * 0.4], r: [i, i, 0] }))]);
  const cat = rig.joint(base, 0, 0.56, -0.06);
  rig.put(cat, [part(turned([[-0.1, 0.32], [0.12, 0.35], [0.36, 0.28], [0.56, 0.18], [0.62, 0]], 9), CREAM, { s: [1, 1, 0.9], ao: 0 }), part(ico(0.26, 1), INK, { p: [0.12, 0.2, -0.16], s: [1, 1.1, 0.9], ao: 0 })]);
  const head = rig.joint(cat, 0, 0.66, 0.12);
  rig.put(head, [
    part(ico(0.37, 1), CREAM, { s: [1.14, 0.9, 0.92], ao: 0 }), part(ico(0.24, 1), INK, { p: [0.2, 0.12, 0.05], s: [0.95, 0.95, 1.05], ao: 0 }), ...SIDES.map((s) => part(ico(0.13, 1), '#ffffff', { p: [s * 0.09, -0.11, 0.3], s: [1.05, 0.8, 0.8], ao: 0 })), part(ico(0.05, 0), PINK, { p: [0, -0.03, 0.41], s: [1.2, 0.8, 0.8], ao: 0 }),
    ...SIDES.flatMap((s) => [0.05, -0.07].map((t) => part(tube([[s * 0.16, -0.1, 0.34], [s * 0.38, -0.07 + t, 0.38], [s * 0.56, -0.08 + t * 2.4, 0.3]], 0.012, { sides: 3, steps: 3 }), '#ffffff', { ao: 0 }))),
  ]);
  const ears = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.25, 0.24, 0.0);
    const point = (k) => [[-0.17 * k, -0.04], [0.17 * k, -0.04], [s * 0.05, 0.36 * k]];
    rig.put(j, [part(slab(point(1), 0.09, 0.03), s > 0 ? INK : CREAM, { ao: 0 }), part(plate(point(0.62), 0.04), PINK, { p: [0, 0.02, 0.05], ao: 0 })]);
    return { s, j };
  });
  // Both paws over the edge: this is where it lives.
  const paws = SIDES.map((s) => {
    const j = rig.joint(cat, s * 0.24, 0.24, 0.2);
    rig.put(j, [part(tube([[0, 0.02, -0.06], [s * 0.03, 0.02, 0.18], [s * 0.03, -0.08, 0.38]], (t) => 0.115 - t * 0.02, { sides: 7, steps: 4 }), s > 0 ? CREAM : INK, { ao: 0 }), part(ico(0.13, 1), '#ffffff', { p: [s * 0.03, -0.13, 0.42], s: [1.05, 0.85, 1.15], ao: 0 })]);
    return { s, j };
  });
  // It has been so close to the ashes for so long that the tip of its tail is alight. It has not noticed.
  const tail = rig.joint(cat, 0.1, 0.1, -0.26);
  rig.put(tail, [part(tube([[0, 0, 0], [0.12, 0.3, -0.2], [0.3, 0.62, -0.22], [0.26, 0.94, -0.16]], (t) => 0.095 - t * 0.02, { sides: 7, steps: 7 }), INK, { ao: 0 })]);
  const wick = rig.joint(tail, 0.26, 0.94, -0.16);
  rig.shine(wick, [lit(turned([[-0.06, 0], [0.04, 0.12], [0.16, 0.11], [0.4, 0]], 6), EMBER, {}), lit(turned([[0, 0], [0.06, 0.07], [0.24, 0]], 5), '#ffe08a', { p: [0, 0, 0.07] })]);
  return [
    hop(rig, { base, far: 0.85, high: 0.3, squash: 0, pound: 0.5, lean: 0.24, rear: 0.12, w: 0.76, fall: 'side' }),
    (a) => {
      // Before anything happens it goes down into the ashes, and only the ears are left.
      const duck = Math.max(a.wind, a.draw, a.crouch, a.rise, a.guard);
      cat.position.y -= duck * 0.42 + a.sway * -0.06 - a.breath * 0.012;
      ash.scale.set(1, 1 + a.tense * 1.5, 1);
      wick.scale.setScalar((1 + Math.sin(a.time * 13) * 0.14) * a.live + 0.02);
      const out = ease(clamp(a.death * 2.2 - 0.9));
      cat.position.y += out * 0.3;
      cat.position.x -= out * 0.12;
    },
    pose(cat, { strike: [0.62, 0, 0, 0, 0.12, 0.3], slam: [0.4, 0, 0, 0, 0.1, 0.1], loose: [-0.15, 0, 0, 0, 0.32], hit: [-0.3, 0, 0.15] }), swing(cat, [0.02, 0, 0.04], 1.6),
    pose(head, { rest: [-0.22], strike: [-0.55], loose: [-0.2], hit: [0, 0.4, 0.2], wind: [-0.25], draw: [-0.25], guard: [0.1], death: [0.3, 0, 0.3] }), glance(head, { wide: 0.35, speed: 0.5 }),
    ears.map(({ s, j }) => pose(j, { rest: [-0.08, 0, -s * 0.12], wind: [-0.4, 0, -s * 0.35], strike: [-0.7, 0, -s * 0.2], hit: [-0.6, 0, -s * 0.4], guard: [-0.5, 0, -s * 0.6], death: [0, 0, -s * 0.4] })), ears.map(({ s, j }) => swing(j, [0.05, 0, 0.05], 3.3, s * 2)),
    paws.map(({ s, j }) => pose(j, { rest: [0.12], wind: [-0.5, 0, 0, 0, 0.12], strike: [-0.75, -s * 0.1, 0, s * 0.02, 0.1, 0.3], draw: [-0.3], loose: [-1.7, 0, s * 0.3], hit: [-0.8, s * 0.3], death: [-0.6, s * 0.4] })), pose(paws[1].j, { strike: [0.3, 0, 0, 0, 0, 0.16] }), paws.map(({ s, j }) => above(j, [s * 0.03, -0.25, 0.46], 0.03)),
    pose(tail, { wind: [-0.1, 0, 0.3], strike: [-0.5, 0, 0.2], loose: [0, 0, -0.4], hit: [0.4], death: [-0.6] }), swing(tail, [0.08, 0.1, 0.2], 1.9),
    eyes(rig, head, [0.165, 0.05, 0.315], { look: 'slit', r: 0.105, color: '#b6ff7a', socket: '#1f1a2c', turn: 0.32, tilt: -0.1 }),
    spray(rig, Array.from({ length: 11 }, (_, i) => lit(ico(0.07 + (i % 3) * 0.025, 0), i % 2 ? '#ffc04a' : EMBER, { p: [Math.sin(i * 0.57) * (0.5 + (i % 3) * 0.2), (i % 4) * 0.15, Math.cos(i * 0.57) * (0.5 + (i % 2) * 0.25)] })), { at: [0, 0.9, 0.1], to: [0, 0.4, 0.5], light: true }),
    remains(rig, [part(rough(turned([[0, 0.5], [0.09, 0.4], [0.15, 0]], 11), 0.03, 4), '#6d6478', { s: [1.25, 1, 1], ao: 0 }), ...Array.from({ length: 7 }, (_, i) => part(ico(0.08, 0), i % 2 ? '#e8602c' : '#4c4358', { p: [Math.sin(i * 0.9) * 0.45, 0.08, Math.cos(i * 0.9) * 0.36], r: [i, i, 0], ao: 0 }))], { at: [-1.0, 0.1], from: 0.4, till: 0.8 }),
  ];
}, { size: 0.86, light: 1.35, rough: 0.75, metal: 0.05, throws: { tint: EMBER, spark: '#ffe08a', size: 0.9, trail: 2, mouth: [0.95, 0.4] } });

/** Closed when you want to go through, and it comes down on whoever goes through all the same. */
export const levelCrossing = creature((rig) => {
  const [RED, WHITE, POST, STONE] = ['#f0402f', '#fffaf0', '#3c3f63', '#a7a2ba'];
  const base = rig.joint(null);
  rig.put(base, [
    part(taper(0.7, 0.86, 0.26, 0.7, 0.86), STONE, { p: [0, 0.12, 0], ao: 0.2 }), part(taper(0.4, 0.5, 1.02, 0.4, 0.5), grade('#2c2d4a', POST, 0.2, 1.1), { p: [0, 0.7, 0], ao: 0 }), ...[0, 1].map((i) => part(box(0.5 - i * 0.05, 0.1, 0.5 - i * 0.05), '#ffcf3f', { p: [0, 0.36 + i * 0.22, 0], ao: 0 })), part(box(0.98, 0.13, 0.16), POST, { p: [0, 1.32, 0.04], ao: 0 }),
  ]);
  // Two lamps, and only one of them is ever awake.
  const board = rig.joint(base, 0, 1.36, 0.1);
  const round = (r, n = 12) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r]);
  rig.put(board, SIDES.flatMap((s) => [
    part(slab(round(0.32), 0.07, 0.02), '#23233a', { p: [s * 0.32, 0, 0.04], ao: 0 }), part(torus(0.31, 0.035, 14), WHITE, { p: [s * 0.32, 0, 0.09], ao: 0 }), part(plate(round(0.2), 0.05), '#8e2435', { p: [s * 0.32, -0.01, 0.11], ao: 0 }), part(slab([[-0.25, -0.02], [0.25, -0.02], [0.23, 0.09], [-0.2, 0.09]].map(([x, y]) => [x * s, y]), 0.16, 0.02), '#23233a', { p: [s * 0.3, 0.21, 0.17], r: [0.1, 0, s * 0.38], ao: 0 }),
  ]));
  const lens = SIDES.map((s) => {
    const j = rig.joint(board, s * 0.32, -0.01, 0.15);
    rig.shine(j, [lit(plate(round(0.2), 0.03), '#ff4a30', {}), lit(plate(round(0.09, 8), 0.03), '#ffe0b0', { p: [0, 0, 0.02] })]);
    return { s, j };
  });
  const bell = rig.joint(base, 0, 1.44, 0);
  rig.put(bell, [part(cyl(0.05, 0.05, 0.16, 6), POST, { p: [0, 0.06, 0], ao: 0 }), part(turned([[0.12, 0.26], [0.16, 0.25], [0.3, 0.19], [0.4, 0.07], [0.41, 0]], 10), BRASS, { ao: 0 }), part(ico(0.055, 0), '#fff0c0', { p: [0, 0.44, 0], ao: 0 })]);

  // The arm is made in two halves, which will matter in the end.
  const near = rig.joint(base, 0.36, 1.02, 0.12);
  const far = rig.joint(near, 1.24, 0, 0);
  const bar = (j, first) => rig.put(j, Array.from({ length: 4 }, (_, i) => {
    const color = i % 2 ? WHITE : RED;
    return [part(box(0.31, 0.29 - (i + first * 4) * 0.012, 0.13), color, { p: [i * 0.31 + 0.155, 0, 0], ao: 0 }), part(box(0.05, 0.22, 0.04), i % 2 ? RED : WHITE, { p: [i * 0.31 + 0.155, -0.24, 0], ao: 0 })];
  }).flat());
  bar(near, 0);
  bar(far, 1);
  rig.put(near, [part(cyl(0.2, 0.2, 0.2, 10), '#ffcf3f', { r: [Math.PI / 2, 0, 0], ao: 0 }), part(box(0.34, 0.09, 0.09), POST, { p: [-0.2, 0, 0], ao: 0 }), part(box(0.26, 0.4, 0.26), '#6d6a88', { p: [-0.42, -0.04, 0], ao: 0 })]);
  rig.shine(far, [lit(ico(0.09, 1), '#ff4a30', { p: [1.3, 0.02, 0] })]);
  return [
    march(rig, { base, w: 0.86, d: 0.86, step: 0.5, rock: 0.16, turn: 0.26, bow: 0.12, jump: 0.6, fall: 'back' }),
    (a) => {
      const which = Math.sin(a.time * (5 + a.tense * 14));
      for (const { s, j } of lens) j.scale.setScalar(Math.max(0.02, a.tense > 0.7 || a.hit ? 1.1 : clamp(which * s * 4 + 0.5)));
      bell.rotation.z += Math.sin(a.time * 22) * (0.1 + a.tense * 0.35) * a.live * (a.tense || a.go ? 1 : Math.max(0, Math.sin(a.time * 1.4)));
      const down = ease(clamp(a.death * 2 - 0.5));
      near.position.z -= down * 0.42;
      far.rotation.z += down * 0.85;
      far.position.x += down * 0.12;
      bell.position.y += down * 0.3;
      bell.position.x -= down * 0.35;
    },
    pose(near, { rest: [0, -0.3, 0.72], wind: [0, 0.15, 0.62, 0, 0.05, -0.05], strike: [0, -1.24, -0.93, 0, 0, 0.1], rise: [0, -0.7, 0.8, 0, 0.12, 0], slam: [0, -1.24, -0.85, 0, 0, 0.16], guard: [0, 0.3, -0.72, -0.95, -0.1, 0.32], hit: [0, 0.4, 0.3], death: [0, 0.3, -0.85] }), swing(near, [0, 0.05, 0.035], 2.2), inStep(near, [0, 0, 0.1], { twice: true }),
    pose(far, { wind: [0, 0, 0.12], strike: [0, 0, -0.05], rise: [0, 0, 0.15] }),
    pose(board, { rest: [-0.55], wind: [-0.1], strike: [0.2], hit: [0, 0, 0.2] }), swing(board, [0.02, 0.06, 0.02], 1.3),
  ];
}, { size: 0.86, light: 1.4, rough: 0.6, metal: 0.05 });
