import { mesh, sheet } from '../shapes.js';
import { Matrix4, Vector3 } from 'three';
import { ease } from '../kit.js';
import { footfall } from '../monsters/rig.js';
import {
  FLAT, SIDES, TAU, along, box, creature, cyl, disc, eyes, float, fourLegs, glance, grade, hand, hull, ico, inStep, lerp, lit, octa, part, plate, pose, remains, shade, slab, spray, stretch, swing, torus, tube, turned,
} from './kit.js';

// <<regentOfNothing
const [RUBY, RUBY_LOW, ERMINE, CROWN, VOID, STARS] = ['#c81c46', '#7a1038', '#fff6ea', '#ffc23e', '#160c34', '#e6ecff'];

/** Heaven left in a hurry and forgot to appoint anyone. The robe took the chair, and rules exactly as well as nobody can. */
export const regentOfNothing = creature((rig) => {
  const body = rig.joint();
  const [hem, waist, chest] = [rig.joint(body, 0, 0.1, 0), rig.joint(body, 0, 0.8, 0), rig.joint(body, 0, 1.5, 0)];
  // Open in front, a train behind. a = 0 is in front; `open` is where the edges hang.
  const robe = (out, lift = 0) => (u, v) => {
    const k = v ** 1.15;
    const open = lerp(0.35, 0.62, v);
    const at = open + (TAU - open * 2) * u;
    const fold = 1 + (Math.round(u * 26) % 2 ? 1 : -1) * 0.075 * (0.15 + v);
    const r = (lerp(0.4, 1.12, k) + Math.sin(v * Math.PI) * -0.05) * fold + out;
    const back = Math.max(0, -Math.cos(at));
    return [Math.sin(at) * r, lerp(1.86, 0.04, v) + lift, Math.cos(at) * r * (1 + back * 0.32 * k)];
  };
  const weigh = along(1, [hem, waist, chest], [0.1, 0.8, 1.5]);
  const cloth = grade(RUBY_LOW, RUBY, 0.3, 1.3);
  rig.soft(body, [
    part(sheet(robe(0), 26, 6), cloth, { ao: 0, vary: 0.05 }),
    part(sheet((u, v) => robe(-0.03)(1 - u, v), 26, 4), VOID, { ao: 0 }),
    // Ermine along the ground and up both edges, with the little black tails.
    ...Array.from({ length: 27 }, (_, i) => part(ico(0.13, 0), ERMINE, { p: robe(0.02, 0.09)(i / 26, 1), s: [1.15, 0.95, 1.15], ao: 0.25 })),
    ...Array.from({ length: 13 }, (_, i) => { const [x, , z] = robe(0.15)((i * 2 + 1) / 26, 1); return part(ico(0.052, 0), '#2a1a2c', { p: [x, 0.13, z], s: [0.8, 1.4, 0.8], ao: 0 }); }),
    ...[0, 1].flatMap((u) => [0.12, 0.28, 0.44, 0.6, 0.76, 0.9].map((v) => part(ico(0.1, 0), ERMINE, { p: robe(0.02)(u, v), s: [1, 1.5, 1], ao: 0 }))),
  ], weigh);
  // Inside there is a night, and it goes on for a while.
  rig.soft(body, [part(turned([[0.05, 0.86], [0.5, 0.62], [1.2, 0.36], [1.8, 0.3]], 12), VOID, { ao: 0 })], weigh);
  rig.soft(body, [[-0.2, 1.35, 0.4, 0.05], [0.15, 1.12, 0.46, 0.035], [-0.02, 0.86, 0.56, 0.055], [0.28, 0.66, 0.6, 0.04], [-0.3, 0.6, 0.6, 0.045], [0.08, 0.44, 0.72, 0.035], [-0.12, 0.24, 0.8, 0.045], [0.34, 0.26, 0.78, 0.05]].map(([x, y, z, r]) => lit(octa(r), STARS, { p: [x, y, z] })), weigh, rig.glow);

  // A chain of office for the shoulders it does not have.
  const links = Array.from({ length: 11 }, (_, i) => { const at = -1.75 + (i / 10) * 3.5; return [Math.sin(at) * 0.6, 0.12 - Math.cos(at) * 0.16, Math.cos(at) * 0.52 + 0.02]; });
  rig.put(chest, [
    part(turned([[0.02, 0.66], [0.16, 0.6], [0.3, 0.42]], 12), RUBY, { ao: 0.1 }), part(tube(links, 0.05, { sides: 5, steps: 14 }), CROWN, { ao: 0 }), ...links.map((p, i) => part(ico(i === 5 ? 0.14 : 0.085, 0), i % 2 ? CROWN : ERMINE, { p, ao: 0 })),
  ]);
  // The collar: stiff, pleated, taller than any head it was made for.
  const collar = rig.joint(chest, 0, 0.3, 0);
  const fan = (grow) => (u, v) => {
    const at = 0.72 + (TAU - 1.44) * u;
    const back = (1 - Math.cos(at)) / 2;
    const r = (0.34 + v * (0.3 + back * 0.22)) * (1 + (Math.round(u * 18) % 2 ? 0.05 : -0.05) * v) + grow;
    return [Math.sin(at) * r, v * (0.22 + back * 0.72), Math.cos(at) * r * 0.95 - v * back * 0.06];
  };
  const edge = Array.from({ length: 19 }, (_, i) => fan(0.01)(i / 18, 1));
  rig.put(collar, [
    part(sheet(fan(0.02), 18, 2), RUBY, { ao: 0 }), part(sheet((u, v) => fan(-0.02)(1 - u, v), 18, 2), grade('#cbb6d8', ERMINE, 0.1, 0.7), { ao: 0 }), part(tube(edge, 0.042, { sides: 4, steps: 26 }), CROWN, { ao: 0 }),
  ]);
  // Where a face would be.
  const hole = rig.joint(collar, 0, 0.16, 0.16);
  const whirl = rig.joint(hole);
  rig.put(hole, [part(plate(disc(0.42, 14), 0.05), VOID, { ao: 0 })]);
  rig.shine(hole, [lit(torus(0.42, 0.028, 16), '#b9a4ff')]);
  rig.shine(whirl, [
    ...[0, 1, 2].flatMap((arm) => Array.from({ length: 6 }, (_, i) => {
      const [at, r] = [arm * (TAU / 3) + i * 0.42, 0.07 + i * 0.058];
      return lit(octa(0.03 + ((i * 7 + arm * 3) % 4) * 0.009), i < 2 ? '#fff6d0' : i % 2 ? '#bcd2ff' : '#ffffff', { p: [Math.sin(at) * r, Math.cos(at) * r, 0.05] });
    })), lit(ico(0.06, 0), '#fff6d0', { p: [0, 0, 0.04] }),
  ]);

  const crown = rig.joint(null, 0, 2.72, -0.1);
  const tilt = rig.joint(crown);
  const spin = rig.joint(tilt);
  const [CR, TIPS] = [0.44, 8];
  const rim = Array.from({ length: TIPS * 2 + 1 }, (_, i) => [i / (TIPS * 2), i % 2 ? 0.2 : 0.5]);
  const band = (r) => (u, v) => {
    const [i, k] = [Math.min(TIPS * 2 - 1, Math.floor(u * TIPS * 2)), (u * TIPS * 2) % 1];
    const y = lerp(-0.2, lerp(rim[i][1], rim[Math.min(TIPS * 2, i + 1)][1], u === 1 ? 1 : k), v);
    const w = r * (1 + Math.max(0, y) * 0.5);
    return [Math.sin(u * TAU) * w, y, Math.cos(u * TAU) * w];
  };
  rig.put(spin, [
    part(sheet(band(CR), TIPS * 2, 1), grade('#e08a24', CROWN, -0.2, 0.2), { ao: 0 }), part(sheet((u, v) => band(CR - 0.035)(1 - u, v), TIPS * 2, 1), '#b8641e', { ao: 0 }),
    part(torus(CR + 0.01, 0.055, 16), ERMINE, { p: [0, -0.2, 0], r: [Math.PI / 2, 0, 0], ao: 0 }), part(torus(CR + 0.02, 0.035, 16), CROWN, { p: [0, 0.02, 0], r: [Math.PI / 2, 0, 0], ao: 0 }),
    ...rim.filter((_, i) => i % 2 === 0 && i < TIPS * 2).map(([u]) => { const [x, y, z] = band(CR)(u, 1); return part(ico(0.072, 0), ERMINE, { p: [x, y + 0.03, z], ao: 0 }); }),
    ...Array.from({ length: 4 }, (_, i) => part(octa(0.085), i % 2 ? '#3ac0a8' : RUBY, { p: [Math.sin((i + 0.5) * TAU / 4) * (CR + 0.03), -0.08, Math.cos((i + 0.5) * TAU / 4) * (CR + 0.03)], s: [1, 1, 1], ao: 0 })),
  ]);

  // White gloves, buttoned. What moves them is not known.
  const gloves = SIDES.map((s) => {
    const j = rig.joint(null, s * 1.02, 1.28, 0.42);
    rig.put(j, [
      ...hand(s, '#ffffff', { r: 0.2, fingers: 3, long: 0.95, curl: s > 0 ? -0.75 : 0.35 }), part(turned([[0, 0.13], [0.12, 0.15], [0.3, 0.25], [0.31, 0.2]], 8), ERMINE, { p: [0, 0, -0.12], r: [-Math.PI / 2, 0, 0], ao: 0 }), part(torus(0.235, 0.04, 9), CROWN, { p: [0, 0, -0.4], ao: 0 }),
    ]);
    return { s, j };
  });
  const sceptre = rig.joint(gloves[1].j, 0.02, -0.1, 0.16);
  const bolt = [[0.1, 0], [0.26, 0.42], [0.1, 0.4], [0.3, 0.86], [0.12, 0.82], [0.2, 1.3], [-0.2, 0.68], [-0.02, 0.72], [-0.22, 0.28], [-0.04, 0.32], [-0.12, 0]];
  rig.put(sceptre, [
    part(cyl(0.045, 0.055, 0.8, 6), CROWN, { p: [0, 0, 0], ao: 0 }), part(ico(0.09, 0), CROWN, { p: [0, -0.42, 0], ao: 0 }), part(turned([[0.36, 0.05], [0.44, 0.19], [0.54, 0.2], [0.58, 0.1]], 8), CROWN, { ao: 0 }),
  ]);
  rig.shine(sceptre, [lit(slab(bolt, 0.1, 0.03), '#eaf0ff', { p: [0, 0.52, 0] })]);

  // The wings that go with the office. The feathers were never delivered.
  const wings = SIDES.map((s) => {
    const j = rig.joint(chest, s * 0.3, 0.18, -0.42);
    j.rotation.order = 'YXZ';
    const arm = [[0, 0], [0.4, 0.5], [0.95, 0.72], [1.5, 0.5]];
    const at = (k) => { const n = Math.min(2, Math.floor(k * 3)); return arm[n].map((c, i) => lerp(c, arm[n + 1][i], k * 3 - n)); };
    const feather = (k, turn, long, w) => {
      const [x0, y0] = at(k);
      const [c, n] = [Math.cos(turn), Math.sin(turn)];
      return tube([[0, 0], [w, -long * 0.35], [w * 0.8, -long * 0.75], [0, -long], [-w * 0.8, -long * 0.75], [-w, -long * 0.35]].map(([x, y]) => [s * (x0 + x * c - y * n), y0 + x * n + y * c, 0]), 0.034, { sides: 4, steps: 11, closed: true });
    };
    rig.put(j, [
      part(tube(arm.map(([x, y]) => [s * x, y, 0]), (t) => 0.085 - t * 0.04, { sides: 5, steps: 8 }), CROWN, { ao: 0 }),
      ...[[1, 1.05, 0.95, 0.13], [0.8, 0.78, 1.05, 0.14], [0.6, 0.5, 1.0, 0.14], [0.4, 0.26, 0.86, 0.13], [0.2, 0.05, 0.68, 0.11]].map(([k, turn, long, w], i) => part(feather(k, turn, long, w), i % 2 ? '#ffdc84' : CROWN, { ao: 0 })),
    ]);
    return { s, j };
  });

  const smooth = (k) => ease(Math.min(1, Math.max(0, k)));
  return [
    float(rig, { body, bob: 0.05, lean: 0.12, rear: 0.12, push: 0.2, sink: 0.12, fall: 'none' }),
    pose(chest, { wind: [-0.25, 0.35, 0, 0, 0.1, -0.1], strike: [0.6, -0.4, 0, 0, -0.18, 0.3], rise: [-0.3, 0, 0, 0, 0.2], slam: [0.7, 0, 0, 0, -0.25, 0.3], draw: [-0.22, 0, 0, 0, 0.22, -0.05], loose: [0.45, 0, 0, 0, -0.2, 0.2], guard: [0.3, 0, 0, 0, -0.15], hit: [-0.4, 0.3, 0, 0, 0, -0.15] }),
    pose(waist, { wind: [0, 0.15, 0, 0, 0, 0.02], strike: [0, -0.2, 0, 0, 0, 0.08] }), swing(waist, [0, 0, 0.03, 0.03], 1.4), swing(hem, [0, 0.06, 0, 0.03], 1.4, 0.9),
    (a) => {
      const k = smooth(a.death * 1.9 - 0.35);
      // The shoulders lean into a blow. The train slides along the floor.
      hem.rotation.x -= body.rotation.x * a.live;
      hem.rotation.z -= body.rotation.z * a.live;
      hem.position.y += Math.max(0, -body.position.y) * a.live;
      hem.position.z -= a.go * 0.14 + a.strike * 0.12;
      hem.scale.x = hem.scale.z = 1 + a.draw * 0.16 + a.loose * 0.06 - a.wind * 0.05;
      waist.scale.x = waist.scale.z = 1 + a.draw * 0.12;
      // Nothing holds it up any more. Nothing ever did.
      body.scale.set(1 + k * 0.12, lerp(1, 0.13, k), 1 + k * 0.12);
      collar.scale.set(1 + a.tense * 0.12, 1 + a.tense * 0.2, 1 + a.tense * 0.12);
      hole.rotation.x = -0.72 - a.tense * 0.1 + a.burst * 0.2;
      hole.scale.setScalar(Math.max(0.001, (0.92 + a.breath * 0.04 + a.tense * 0.42 - a.burst * 0.25 - a.hit * 0.3) * (1 - smooth(a.death * 2.2))));
      whirl.rotation.z = -a.time * 0.7 - a.tense * 2.4;

      const [drop, away] = [Math.min(1, a.death / 0.42) ** 2, smooth((a.death - 0.36) / 0.6)];
      crown.position.y = lerp(crown.position.y + body.position.y + Math.sin(a.time * 1.7 - 0.6) * 0.05 * a.live + a.tense * 0.26 - a.burst * 0.42 - a.guard * 0.2 + a.hit * 0.2, 0.47, drop) + Math.sin(away * Math.PI) * 0.22;
      crown.position.x += a.shake + body.position.x + Math.sin(a.time * 1.1) * 0.03 * a.calm + away * 1.35;
      crown.position.z += body.position.z + a.burst * 0.42 - a.wind * 0.12 - a.hit * 0.2 + away * 0.95;
      crown.rotation.y = -away * 0.62;
      tilt.rotation.x = -0.12 + chest.rotation.x * 0.5 * a.live + (drop * 1.45);
      tilt.rotation.z = Math.sin(a.time * 1.3) * 0.05 * a.live;
      spin.rotation.y = a.time * 0.25 * a.live + a.draw * 1.2 - away * 4.2;

      for (const { s, j } of gloves) {
        j.position.x += body.position.x;
        j.position.y += body.position.y + Math.sin(a.time * 1.7 - 1 - s * 0.5) * 0.06 * a.live;
        j.position.z += body.position.z - a.go * 0.12;
        j.position.y = lerp(j.position.y, 0.2, drop);
        j.rotation.x = lerp(j.rotation.x, 0, drop);
        j.position.x += s * drop * 0.35;
        j.rotation.z += s * drop * 2.6;
        j.rotation.y += s * drop * 0.7;
      }
      for (const { s, j } of wings) {
        j.rotation.x = lerp(-0.5 - a.tense * 0.15 + a.burst * 0.75, -1.2, k);
        j.rotation.y = s * (0.18 + a.go * 0.25 + a.burst * 0.35 - a.tense * 0.1) * (1 - k);
        j.rotation.z = s * (Math.sin(a.time * 1.6) * 0.06 * a.live + a.tense * 0.55 - a.burst * 0.55 - a.go * 0.18 - a.guard * 0.5 - 0.1 - k * 0.3);
      }
    },
    pose(gloves[0].j, { rest: [0, 0.35, 0, 0, 0, 0.02], wind: [-0.2, 0, 0, 0.2, 0.1, 0.35], strike: [0.2, 0, 0, -0.25, -0.2, -0.2], draw: [-1.1, 0, 0.3, -0.35, 1.05, 0], loose: [0.4, 0.3, 0, 0.35, -0.35, 0.65], guard: [-1, 0.8, 0, 0.5, 0.35, 0.3], hit: [-0.6, 0, 0.4, -0.3, 0.2] }),
    pose(gloves[1].j, { rest: [0, -0.2, -0.25], wind: [-0.9, 0.5, 0.2, 0.15, 1.05, -0.35], strike: [1.35, -0.6, 0, -0.65, -0.55, 0.75], rise: [-1, 0, 0.4, -0.3, 1.35, -0.2], slam: [1.45, 0, 0.2, -0.85, -0.65, 0.8], draw: [-0.5, 0, -0.1, 0.3, 1.15, 0.05], loose: [1.2, -0.3, 0, -0.55, -0.45, 0.75], guard: [-0.3, 0, 0.9, -0.5, 0.3, 0.35], hit: [-0.6, 0, -0.4, 0.3, 0.2] }),
    pose(sceptre, { rest: [0.15], death: [1.3] }),
  ];
}, { size: 1.02, light: 1.35, rough: 0.6, metal: 0.1, height: 3.2, hardFloor: true, throws: { tint: '#cfd8ff', spark: '#ffe9a8', size: 1.1, trail: 1, mouth: [1.95, 0.7] } });
// >>regentOfNothing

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
