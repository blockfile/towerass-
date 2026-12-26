import { Matrix4, Vector3 } from 'three';
import { ease } from '../kit.js';
import { seraph } from '../monsters/lords.js';
import { footfall } from '../monsters/rig.js';
import { mesh } from '../shapes.js';
import { keep } from './keep.js';
import {
  FLAT, SIDES, TAU, creature, disc, eyes, float, fourLegs, glance, grade, hull, ico, inStep, lerp, lit, part, plate, pose, remains, shade, slab, spray, stretch, swing, tube,
} from './kit.js';

export const regentOfNothing = keep(seraph, { size: 1.45, colors: ['#e0a890', '#7a4a66', '#ffe0a8', '#ffc890'], adorn: ['crown', 'wings'] });

const clamp = (k) => Math.min(1, Math.max(0, k));
const smooth = (k) => ease(clamp(k));
const GONE = 0.001;

const [PALE, STORM, NIGHT, BOLT, AMBER] = ['#fff3f0', '#9a70d8', '#3a2878', '#ffd23a', '#f08a1c'];
const [HERE, DOWN, X, Y, Z, M] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Matrix4()];

/** The other eight were let in. It has kept its number, and its temper. */
export const cloudNine = creature((rig) => {
  const body = rig.joint(null, 0, 1.42, 0);
  const [under, over] = [grade(NIGHT, STORM, -0.42, -0.02), grade(STORM, PALE, -0.02, 0.4)];
  const skin = (x, y, z) => (y < -0.02 ? under : over)(x, y, z);
  const puff = (x, y, z, r) => part(ico(r, 1), skin, { p: [x, y, z], s: [1, 0.86, 1], ao: 0 });
  rig.put(body, [puff(0, 0.08, 0, 0.6), puff(0.02, -0.02, 0.38, 0.44), puff(-0.27, -0.1, 0.4, 0.27), puff(0.3, -0.1, 0.38, 0.27)]);
  // Never quite at rest anywhere.
  const puffs = [[[-0.55, 0.02, 0.02], [[0, 0, 0, 0.42], [-0.2, -0.08, -0.3, 0.27]]], [[0.56, 0.04, -0.02], [[0, 0, 0, 0.4], [0.18, -0.1, -0.28, 0.26]]], [[0, 0, -0.46], [[0, 0.02, 0, 0.43], [0.34, 0.16, 0.08, 0.28]]], [[-0.06, 0.38, -0.12], [[0, 0, 0, 0.42], [-0.3, -0.06, -0.14, 0.3]]]].map(([at, list]) => {
    const j = rig.joint(body, ...at);
    rig.put(j, list.map(([x, y, z, r]) => part(ico(r, 1), (px, py, pz) => skin(px, py + at[1], pz), { p: [x, y, z], s: [1, 0.86, 1], ao: 0 })));
    return j;
  });
  // The sulk.
  const face = rig.joint(body, 0.02, -0.02, 0.38);
  rig.put(face, SIDES.map((s) => part(tube([[s * 0.07, 0.17, 0.4], [s * 0.2, 0.28, 0.34], [s * 0.36, 0.3, 0.2]], (t) => 0.065 - t * 0.02, { sides: 5, steps: 4 }), NIGHT, { ao: 0 })));
  const mouth = rig.joint(face, 0, -0.12, 0.42);
  rig.put(mouth, [part(plate(disc(0.12, 9), 0.05), NIGHT, { r: [0.15, 0, 0], ao: 0 })]);

  // Its number.
  const nine = rig.joint(null, 0.05, 2.5, -0.12);
  rig.put(nine, [part(tube([[0.23, 0.06, 0.02], [0.13, 0.25, 0.02], [-0.07, 0.27, 0.01], [-0.23, 0.12, 0], [-0.2, -0.09, 0], [-0.02, -0.18, 0], [0.16, -0.1, 0], [0.24, 0.04, 0], [0.25, -0.18, 0], [0.18, -0.42, 0], [0.02, -0.6, 0], [-0.14, -0.68, 0]], 0.085, { sides: 4, steps: 20 }), BOLT, { ao: 0 })]);

  // Four bolts to stand on, each from its hip to its foot, wherever those are.
  const zig = [[-0.16, 0.1], [0.17, 0.12], [0.08, -0.3], [0.27, -0.27], [0.0, -1.0], [0.0, -0.5], [-0.19, -0.54]];
  const core = zig.map(([x, y]) => [lerp(0.03, x, 0.66), lerp(-0.33, y, 0.8)]);
  const bolts = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f], i) => {
    const j = rig.joint(null, s * 0.45, 1.17, f * 0.34);
    const live = rig.joint(j);
    rig.put(j, [part(slab(zig, 0.1), AMBER, { ao: 0 }), part(slab(core, 0.13), BOLT, { ao: 0 })]);
    rig.shine(live, [lit(slab(core, 0.16), BOLT)]);
    return { j, live, s, f, hip: [s * 0.45, -0.25, f * 0.34], at: [s * 0.86, f * 0.62], phase: i === 0 || i === 3 ? 0 : 0.5 };
  });

  // What is left in it.
  const showers = [0, 1].map((n) => {
    const j = rig.joint(null, 0, 0.5, 0);
    rig.hidden.add(j.userData.bone);
    rig.put(j, Array.from({ length: 7 }, (_, i) => part(hull([[-0.18, 0, 0.005, 0.005], [0.1, 0, 0.05, 0.05]], 4), '#8fd4ff', { p: [Math.sin(i * 2.4 + n) * (0.16 + (i % 3) * 0.2), ((i * 5 + n * 3) % 7) * 0.08, Math.cos(i * 2.4 + n) * (0.16 + (i % 3) * 0.2)], r: FLAT, ao: 0 })));
    return j;
  });
  const [step, duty] = [0.62, 0.6];
  return [
    float(rig, { body, bob: 0.05, lean: 0.12, rear: 0.22, push: 0.3, sink: 0.32, fall: 'none' }),
    stretch(body, { wind: [-0.06, 0.16], strike: [0.14, -0.16], rise: [-0.1, 0.25], slam: [0.25, -0.25], draw: [0.16, 0.2], loose: [-0.1, -0.2], crouch: [0.12, -0.2], fly: [-0.08, 0.12], guard: [0.1, -0.15] }),
    pose(body, { wind: [0, 0, 0, 0, 0.12], rise: [0, 0, 0, 0, 0.3], slam: [0, 0, 0, 0, -0.35], draw: [0.12, 0, 0, 0, 0.34], loose: [-0.1, 0, 0, 0, -0.34, 0.1], fly: [0, 0, 0, 0, 0.35] }),
    puffs.map((j, i) => (a) => {
      const w = Math.sin(a.time * (1.5 + i * 0.23) + i * 2) * 0.05 * a.live + Math.sin(a.time * 31 + i * 2) * 0.03 * a.tense;
      j.scale.set(1 + w + a.tense * 0.1, 1 - w + a.tense * 0.12, 1 + w + a.tense * 0.1);
      j.position.y += w * 0.6 + a.sway * (i % 2 ? 0.05 : -0.05);
    }),
    pose(face, { rest: [-0.42], wind: [-0.2], draw: [-0.25, 0, 0, 0, 0.03], loose: [0.15, 0, 0, 0, -0.03, 0.05], strike: [0.15], hit: [-0.3, 0.3] }), glance(face, { wide: 0.12 }),
    (a) => mouth.scale.set(1.15 - a.tense * 0.5 + a.burst * 0.5, 0.28 + a.tense * 0.35 + a.burst * 1.1 + a.hit * 0.6, 1),
    (a) => {
      const out = smooth(a.death * 1.25 - 0.12);
      const flat = smooth(a.death * 2 - 0.5);
      a.turns = (a.stride * duty) / step;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      body.position.y += Math.abs(a.sway) * 0.06 - out * 0.25;
      body.rotation.z += a.sway * 0.05;
      body.scale.multiplyScalar(Math.max(GONE, 1 - out));
      // The number goes where the cloud goes, as long as there is one.
      HERE.set(0.05, 1.12, -0.14).multiply(body.scale).applyQuaternion(body.quaternion).add(body.position);
      nine.position.lerpVectors(HERE, DOWN.set(0.0, 0.17, -0.12), flat);
      nine.position.y += Math.sin(flat * Math.PI) * 0.25;
      nine.rotation.set(lerp(-0.35 + body.rotation.x - a.tense * 0.15 + a.burst * 0.35, -Math.PI / 2, flat), Math.sin(a.time * 1.3) * 0.12 * a.live, body.rotation.z * 1.5 + flat * 0.4 + Math.sin(a.time * 26) * a.tense * 0.08);
      for (const { j, live, s, f, hip, at, phase } of bolts) {
        live.scale.setScalar(Math.max(GONE, 1 - flat * 1.2));
        const [ahead, up] = footfall(a.turns + phase, step, duty);
        HERE.set(...hip).multiply(body.scale).applyQuaternion(body.quaternion).add(body.position);
        DOWN.set(
          at[0] - s * (a.fly * 0.4 + a.rise * 0.2 + a.draw * 0.22 - (a.loose + a.slam + a.strike) * 0.16 - a.crouch * 0.12),
          0.02 + up * 0.3 * a.go + a.fly * (f > 0 ? 0.5 : 0.3) + (f > 0 && s > 0 ? a.wind * 0.75 + a.strike * 0.1 : 0),
          at[1] - f * (a.fly * 0.2 + a.draw * 0.12) + ahead * a.go + (f > 0 && s > 0 ? a.wind * 0.15 + a.strike * 0.75 : 0),
        );
        // Without a cloud, lightning is a zigzag on the floor.
        HERE.lerp(X.set(s * 0.32, 0.1, f * 0.42), flat);
        DOWN.lerp(X.set(s * 1.22, 0.07, f * 0.8), flat);
        Y.subVectors(HERE, DOWN);
        const long = Y.length();
        Y.divideScalar(long);
        X.set(lerp(s, -s * 0.5, flat), 0, lerp(f * 0.35, f, flat)).addScaledVector(Y, -X.dot(Y)).normalize();
        Z.crossVectors(X, Y);
        j.position.copy(HERE);
        j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
        j.scale.set((1 + Math.sin(a.time * 23 + s * 2 + f) * 0.1 * a.live) * (1 + a.tense * 0.35), long, 1 + a.tense * 0.3);
      }
      showers.forEach((j, n) => {
        const t = (a.death * 5 + n / 2) % 1;
        const on = a.death > 0.05 ? Math.min(1, (1 - out) * 1.6, a.death * 6) : 0;
        j.scale.set(Math.max(GONE, on), Math.max(GONE, on * 0.9), Math.max(GONE, on));
        j.position.y = 0.16 + (1 - t) * 0.75;
      });
    },
    remains(rig, [
      part(plate(Array.from({ length: 14 }, (_, i) => [Math.sin((i / 14) * TAU) * (0.85 + (i % 3) * 0.1), Math.cos((i / 14) * TAU) * (0.68 + (i % 4) * 0.07)]), 0.04), '#5a9ae0', { p: [0, 0.03, 0], r: FLAT, ao: 0 }),
      part(plate(Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * (0.5 + (i % 3) * 0.06), Math.cos((i / 10) * TAU) * 0.4]), 0.04), '#a8e0ff', { p: [-0.05, 0.05, 0.02], r: FLAT, ao: 0 }),
    ], { from: 0.12, till: 0.7 }),
    eyes(rig, face, [0.18, 0.12, 0.39], { look: 'angry', r: 0.115, color: '#fff2a0', socket: NIGHT, turn: 0.35, tilt: -0.3 }),
    spray(rig, Array.from({ length: 8 }, (_, i) => part(ico(0.1 + (i % 3) * 0.05, 0), i % 2 ? PALE : STORM, { p: [Math.sin((i / 8) * TAU) * 1.15, (i % 3) * 0.12, Math.cos((i / 8) * TAU) * 1.0], ao: 0 })), { at: [0, 1.15, 0], to: [0, -0.35, 0.1], heavy: true }),
  ];
}, { size: 0.92, light: 1.15, rough: 0.9, height: 2.6, throws: { tint: '#ffd84a', spark: '#fff6c0', size: 1, trail: 1, mouth: [1.4, 0.8] } });

const [LINEN, LINEN_LOW, GILT, HOLLOW] = ['#fff4de', '#b8957e', '#f2b23a', '#3a2444'];

/** Kept the dust off a throne for so long that it still has the shape by heart. The throne has been gone for years. */
export const dustSheet = creature((rig) => {
  const Y0 = 0.7;
  const body = rig.joint(null, 0, Y0, 0);
  const back = rig.joint(body, 0, 0.1, -0.36);
  const ears = SIDES.map((s) => rig.joint(back, s * 0.42, 0.95, -0.2));
  const arms = SIDES.map((s) => rig.joint(body, s * 0.5, 0.02, -0.12));

  // Two arms, a seat, a back with wings: from the front to the back, half of it, from the outside to the middle.
  const across = [1, 0.8, 0.58, 0.45, 0.15];
  const chair = [
    [1, [1.02, 1.12, 1.04, 0.7, 0.7]], [0.8, [1.08, 1.2, 1.14, 0.77, 0.78]], [0.3, [1.08, 1.2, 1.14, 0.78, 0.81]], [-0.12, [1.1, 1.24, 1.18, 0.76, 0.77]],
    [-0.36, [1.3, 1.5, 1.42, 0.84, 0.8]], [-0.72, [1.86, 2.02, 1.86, 1.74, 1.7]], [-0.88, [2.0, 2.34, 2.0, 1.86, 1.82]], [-1, [1.8, 1.98, 1.84, 1.72, 1.68]],
  ];
  const rows = chair.map(([z, h]) => [...across.map((x, i) => [-x, h[i]]), ...across.map((x, i) => [x, h[i]]).reverse()].map(([x, y]) => {
    const corner = Math.abs(x) === 1 && Math.abs(z) === 1 ? 0.92 : 1;
    return [x * 0.76 * corner, y - Y0, z * 0.72 * corner];
  }));
  const last = rows[0].length - 1;
  const brim = [...rows[0], ...rows.slice(1).map((r) => r[last]), ...rows.at(-1).slice(0, -1).reverse(), ...rows.slice(1, -1).reverse().map((r) => r[0])];
  const skirt = (out, y, wave) => brim.map(([x, h, z], i) => {
    const k = out + (i % 2 ? wave : -wave) * [1, 0.5, 0.9, 0.3, 0.7][i % 5];
    return [x * k, y === null ? h - 0.16 : y - Y0 + (i % 2) * 0.03, z * k];
  });
  const hems = [brim, skirt(1.05, null, 0.012), skirt(1.12, 0.45, 0.05), skirt(1.24, 0.17, 0.06)];
  const quad = (p, q, r, s) => [...p, ...q, ...r, ...p, ...r, ...s];
  const top = rows.slice(1).flatMap((row, k) => row.slice(1).flatMap((_, i) => quad(rows[k][i], rows[k][i + 1], row[i + 1], row[i])));
  const sides = hems.slice(1).flatMap((low, k) => low.flatMap((_, i) => quad(low[i], low[(i + 1) % low.length], hems[k][(i + 1) % low.length], hems[k][i])));
  // Where somebody would sit it is in its own shade.
  const seat = grade('#c79f7e', LINEN, 0.72 - Y0, 1.75 - Y0);
  const drape = grade(LINEN_LOW, LINEN, 0.15 - Y0, 0.85 - Y0);
  const inner = (x, y, z) => (Math.abs(x) < 0.4 && z < 0.5 ? seat : drape)(x, y, z);
  const weigh = (x, h, z) => {
    const b = smooth((h - 0.1) / 0.4) * smooth((-z - 0.1) / 0.2);
    const e = smooth((h - 1.05) / 0.45) * b;
    const m = smooth((h + 0.05) / 0.3) * smooth((Math.abs(x) - 0.34) / 0.09) * (1 - b);
    const s = x > 0 ? 1 : 0;
    return [[back, b - e], [ears[s], e], [arms[s], m], [body, 1 - b - m]];
  };
  rig.soft(body, [part(mesh(top), inner, { ao: 0 }), part(mesh(sides), drape, { ao: 0, vary: 0.06 })], weigh);
  // Moths have been at it. There is nothing in there.
  const hole = (r, n = 9) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * TAU) * r * (i % 2 ? 1.15 : 0.85), Math.cos((i / n) * TAU) * r * (i % 3 ? 1.1 : 0.85)]);
  rig.put(back, [part(plate(hole(0.15), 0.03), HOLLOW, { p: [0.16, 0.5, -0.4], r: [0.05, Math.PI, 0], ao: 0 }), part(plate(hole(0.09, 7), 0.03), HOLLOW, { p: [-0.2, 0.22, -0.42], r: [0.05, Math.PI, 0], ao: 0 })]);

  // Where one would sit down.
  const maw = rig.joint(body, 0, 0.1, -0.12);
  rig.put(maw, [part(plate([[-0.33, 0.0], [-0.24, -0.1], [0, -0.14], [0.24, -0.1], [0.33, 0.0], [0.26, 0.22], [0, 0.3], [-0.26, 0.22]].map(([x, y]) => [x, -y]), 0.04), HOLLOW, { r: FLAT, ao: 0 })]);

  const shoe = () => [part(ico(0.15, 0), GILT, { p: [0, 0.13, -0.03], s: [1, 0.9, 1.1], ao: 0 }), ...[-1, 0, 1].map((n) => part(ico(0.085, 0), n ? GILT : shade(GILT, 1.08), { p: [n * 0.11, 0.07, 0.13 - Math.abs(n) * 0.03], s: [0.85, 0.9, 1.2], ao: 0 }))];
  return [
    fourLegs(rig, { body, front: { hip: [0.6, -0.3, 0.55], foot: [0.84, 0.84] }, back: { hip: [0.6, -0.3, -0.5], foot: [0.82, -0.78] }, shoe, step: 0.6, lift: 0.22, bob: 0.07, roll: 0.07, rear: 0.06, push: 0.25, sink: 0.12, fall: 'none' }),
    stretch(body, { rise: [-0.12, 0.3], slam: [0.12, -0.12], wind: [-0.1, 0.24], strike: [0.08, -0.1], draw: [0.12, 0.16], loose: [-0.04, -0.18], crouch: [0.1, -0.15], guard: [0.06, -0.15] }),
    pose(body, { wind: [0, 0, 0, 0, 0.16], rise: [0, 0, 0, 0, 0.2], draw: [0, 0, 0, 0, 0.12], slam: [0, 0, 0, 0, 0.17], strike: [0, 0, 0, 0, 0.05] }),
    pose(back, { rest: [-0.06], wind: [-0.45, 0, 0, 0, 0.25], strike: [0.75, 0, 0, 0, 0, 0.2], rise: [-0.55, 0, 0, 0, 0.4], slam: [1.35, 0, 0, 0, 0.05, 0.3], draw: [-0.3, 0, 0, 0, 0.12], loose: [0.55], guard: [0.6], hit: [-0.4, 0, 0.2] }), swing(back, [0.03, 0, 0.02], 1.6), glance(back, { wide: 0.12 }),
    stretch(back, { wind: [0.05, 0.25], rise: [0.1, 0.4] }),
    ears.map((j, i) => {
      const s = SIDES[i];
      return [pose(j, { wind: [-0.3, 0, -s * 0.25], strike: [0.5], rise: [-0.35, 0, -s * 0.3, 0, 0.1], slam: [0.5], draw: [-0.2, 0, -s * 0.4], hit: [0.4], guard: [0.6] }), swing(j, [0.06, 0, s * 0.05], 2.1, 0.6 + i), inStep(j, [0.12, 0, 0], { lag: 0.8, twice: true })];
    }),
    arms.map((j, i) => {
      const s = SIDES[i];
      return [pose(j, { wind: [-0.7, 0, s * 0.45, s * 0.12, 0.42, 0.2], strike: [0.15, -s * 0.5, -s * 0.2, -s * 0.12, 0.08, 0.35], rise: [-0.9, 0, s * 0.5, s * 0.14, 0.62, 0.2], slam: [0.2, -s * 0.5, -s * 0.3, -s * 0.1, 0.05, 0.2], draw: [-0.3, 0, s * 0.4, s * 0.1, 0.22], loose: [0.1, 0, -s * 0.2, 0, -0.08, 0.1], hit: [-0.3, 0, s * 0.3, 0, 0.15] }), swing(j, [0.03, 0, 0], 1.6, 1)];
    }),
    (a) => {
      maw.scale.set(1 + Math.max(a.wind, a.rise, a.draw) * 0.15, 1, (0.42 + Math.max(a.wind, a.rise) * 1.0 + a.draw * 0.6 + a.breath * 0.05) * Math.max(GONE, 1 - a.death * 2));
      // Shaken out of the window, as it should have been long ago.
      body.rotation.z += Math.sin(a.time * 34) * 0.05 * a.draw;
      const k = smooth(a.death * 1.7 - 0.3);
      body.scale.y *= lerp(1, 0.05, k);
      body.scale.x *= 1 + k * 0.3;
      body.scale.z *= 1 + k * 0.42;
      body.position.y -= k * 0.6;
      body.rotation.y += k * 0.25;
      back.rotation.x -= Math.sin(k * Math.PI) * 0.5;
    },
    eyes(rig, back, [0.19, 0.6, -0.03], { look: 'sad', r: 0.1, color: '#ffe08a', socket: HOLLOW, turn: 0.05, tilt: -0.3 }),
    spray(rig, Array.from({ length: 9 }, (_, i) => part(ico(0.12 + (i % 3) * 0.06, 0), i % 2 ? '#e8d8bc' : '#bba68c', { p: [Math.sin((i / 9) * TAU) * 1.2, (i % 3) * 0.3, Math.cos((i / 9) * TAU) * 1.1], ao: 0 })), { at: [0, 0.6, 0], to: [0, 0.35, 0.3], heavy: true }),
  ];
}, { size: 0.95, light: 1.4, rough: 0.95, height: 2.3, throws: { tint: '#e8d8bc', spark: '#fff4de', size: 1.1, trail: 2, mouth: [1.2, 0.8] } });
