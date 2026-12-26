import { Vector3 } from 'three';
import { ease } from '../kit.js';
import { hero, keep } from './keep.js';
import {
  SIDES, TAU, above, arm, box, coat, cone, creature, disc, eyes, glance, grade, hull, ico, inStep, loft, manyLegs, part, plate, pose, rough, shade, slab, spray, swing, tube, turned,
} from './kit.js';

export const lateSelf = keep(hero('warrior'), { size: 1.35, colors: ['#5a86b0', '#2c3f66', '#c8e0f0', '#7fc8ff'] });

const MINT = '#a5f0c4';
const MOSS = '#35a084';
const BOOT = '#e23a3f';
const STEEL = '#eef4ff';
const HIP = new Vector3();

/**
 * It has walked on this lake all its life and never got its feet wet. When the lake froze it did what anybody would: it
 * found two pairs of skates.
 */
export const pondSkater = creature((rig) => {
  const body = rig.joint(null, 0, 0.82, 0);
  const head = rig.joint(body, 0, 0.06, 0.62);
  const shell = coat('#e9fff0', MINT, '#4fc29a', -0.16, 0.24);
  rig.put(body, [
    part(hull([[-0.98, 0.06, 0.05, 0.05], [-0.7, 0.03, 0.2, 0.15], [-0.25, 0, 0.3, 0.2], [0.2, 0, 0.31, 0.21], [0.5, 0.02, 0.22, 0.17], [0.62, 0.03, 0.14, 0.12]], 8), shell, { ao: 0 }),
    // Wing cases, folded like a tailcoat.
    ...SIDES.map((s) => part(hull([[-1.12, 0.12, 0.03, 0.02], [-0.7, 0.17, 0.15, 0.05], [-0.2, 0.2, 0.2, 0.06], [0.22, 0.19, 0.17, 0.05], [0.32, 0.16, 0.08, 0.03]], 6), MOSS, { p: [s * 0.15, 0, 0], r: [0, -s * 0.05, 0], ao: 0 })),
    part(hull([[-0.72, 0.21, 0.025, 0.03], [-0.2, 0.26, 0.05, 0.03], [0.3, 0.23, 0.03, 0.03]], 5), '#fff3c8', { ao: 0 }),
  ]);
  rig.put(head, [
    part(hull([[-0.16, 0, 0.18, 0.16], [0.06, 0.03, 0.27, 0.22], [0.26, -0.02, 0.17, 0.15], [0.36, -0.05, 0.07, 0.07]], 8), shell, { ao: 0 }),
    ...SIDES.map((s) => part(ico(0.16, 1), shade(MINT, 1.1), { p: [s * 0.21, 0.12, 0.08], ao: 0 })),
    part(tube([[0, -0.06, 0.32], [0, -0.2, 0.42], [0, -0.34, 0.36]], (t) => 0.05 * (1 - t * 0.7), { sides: 5, steps: 4 }), MOSS, { ao: 0 }),
  ]);
  const feelers = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.09, 0.2, 0.2);
    rig.put(j, [part(tube([[0, 0, 0], [s * 0.14, 0.26, 0.1], [s * 0.34, 0.34, 0.32]], (t) => 0.04 - t * 0.015, { sides: 5, steps: 5 }), MOSS, { ao: 0 }), part(ico(0.07, 0), '#ffd24a', { p: [s * 0.34, 0.34, 0.32], ao: 0 })]);
    return j;
  });
  // A boot with a blade under it: as good as new, and twice the size it needs.
  const skate = [
    part(hull([[-0.2, 0.24, 0.1, 0.1], [0, 0.23, 0.11, 0.11], [0.2, 0.2, 0.1, 0.08], [0.32, 0.18, 0.05, 0.05]], 7), BOOT, { ao: 0 }), part(turned([[0.22, 0.12], [0.46, 0.13], [0.52, 0.15]], 7), BOOT, { p: [0, 0, -0.08], ao: 0 }), part(turned([[0.48, 0.17], [0.56, 0.16]], 7), '#fff3e0', { p: [0, 0, -0.08], ao: 0 }),
    part(slab([[-0.34, 0.07], [-0.3, 0], [0.4, 0], [0.54, 0.13], [0.44, 0.11], [0.36, 0.06]], 0.05, 0.012), STEEL, { r: [0, -Math.PI / 2, 0], ao: 0 }), ...[-0.2, 0.22].map((z) => part(box(0.05, 0.12, 0.06), STEEL, { p: [0, 0.1, z], ao: 0 })), ...[0.04, 0.12].map((z) => part(box(0.17, 0.03, 0.03), '#fff3e0', { p: [0, 0.31 - (z - 0.04) * 0.4, z], ao: 0 })),
  ];
  const legs = [[0.26, 0.98, 1, 0.32], [-0.2, 1.06, -1, -0.24]].flatMap(([hz, out, f, back]) => SIDES.map((s) => {
    const foot = rig.joint(null, s * out, 0, f > 0 ? 0.86 : -0.92);
    const knee = rig.joint(null, s * out * 0.66, 1.16, (f > 0 ? 0.6 : -0.62) + back * 0.1);
    const hip = [s * 0.2, 0.0, hz];
    rig.span(body, hip, knee, [0, 0, 0], 0.09, 0.075, MOSS, { seg: 5 });
    rig.span(knee, [0, 0, 0], foot, [0, 0.5, -0.08], 0.075, 0.06, '#e9fff0', { seg: 5 });
    rig.put(knee, [part(ico(0.1, 0), '#ffd24a', { ao: 0 })]);
    rig.put(foot, skate.map((g) => g.clone()));
    return { foot, knee, hip, s, f, out };
  }));
  // Hands behind the back, like everybody who can really do it.
  const arms = SIDES.map((s) => {
    const { hand: j } = arm(rig, { s, from: body, shoulder: [0.17, 0.04, 0.46], hand: [0.06, 0.3, -0.22], r: [0.06, 0.055, 0.045], color: MOSS, bend: [0.26, 0.14, 0.04] });
    rig.put(j, [part(ico(0.085, 0), BOOT, { s: [1, 0.8, 1.3], ao: 0 })]);
    return { s, j };
  });
  return [
    (a) => {
      const t = (a.stride / 2.6) * TAU;
      a.turns = a.stride / 2.6;
      a.sway = Math.sin(t) * a.go;
      const spin = a.fly * TAU * 1.0;
      const splits = ease(Math.min(1, a.death * 1.5));
      body.position.x += a.sway * 0.16 + a.shake;
      body.position.y += Math.sin(a.time * 1.8) * 0.025 * a.live - (a.crouch + a.guard) * 0.36 + a.wind * 0.16 + a.draw * 0.1 - a.strike * 0.26 - a.fly * 0.2 - Math.abs(a.sway) * 0.08 - splits * 0.66;
      body.position.z += a.strike * 0.34 - a.wind * 0.28 - a.crouch * 0.24 - a.hit * 0.2;
      body.rotation.x += a.go * 0.16 - a.wind * 0.62 - a.rise * 0.5 + a.strike * 0.4 + a.crouch * 0.12 - a.draw * 0.25 + a.loose * 0.2 - a.hit * 0.3;
      body.rotation.z += -a.sway * 0.22;
      body.rotation.y += spin + a.sway * 0.18;
      for (const { foot, knee, hip, s, f, out } of legs) {
        // One side glides while the other one pushes.
        const push = Math.max(0, a.sway * s);
        const x = s * (out + push * 0.42 - a.fly * 0.38 - a.crouch * 0.1 + splits * 0.5 - a.wind * (f > 0 ? 0.3 : 0));
        const z = foot.position.z - push * 0.42 + (1 - push) * 0.1 * a.go + f * splits * 0.42 - f * a.fly * 0.3;
        const c = Math.cos(spin);
        const n = Math.sin(spin);
        foot.position.set(x * c + z * n + body.position.x * 0.2, 0, z * c - x * n);
        foot.rotation.y += s * push * 0.7 + spin + s * splits * (f > 0 ? 0.5 : 1.0) + s * a.crouch * -0.25;
        if (f > 0) {
          // The two in front come off the ice, and down again with the edge first.
          const up = Math.max(a.wind, a.rise, a.draw * 0.5);
          const cut = Math.max(a.strike, a.slam);
          foot.position.y += up * 1.15 + Math.max(0, cut - 0.6) * 0.1;
          foot.position.z += -up * 0.1 + cut * 0.62;
          foot.position.x -= s * cut * 0.62;
          foot.rotation.x -= up * 0.95;
          foot.rotation.y -= s * cut * 0.75;
        }
        if (splits) foot.rotation.z += s * splits * 0.9;
        foot.position.y += splits * 0.08;
        HIP.set(...hip).applyEuler(body.rotation).add(body.position);
        knee.position.set((HIP.x + foot.position.x) / 2 + (foot.position.x - HIP.x) * 0.12, Math.max(0.16, (HIP.y + foot.position.y) / 2 + 0.56 - splits * 0.46 - a.fly * 0.12), (HIP.z + foot.position.z) / 2);
      }
    },
    pose(head, { rest: [-0.12], wind: [0.4], strike: [-0.2], crouch: [-0.1], fly: [-0.1], hit: [-0.3, 0.3], death: [-0.2, 0.3, 0.2] }), glance(head, { wide: 0.4, jerky: true }),
    feelers.map((j, i) => [pose(j, { tense: [-0.5], burst: [0.5], go: [-0.35], death: [0.5] }), swing(j, [0.1, 0, 0.08], 3, i * 1.3)]),
    arms.map(({ s, j }) => pose(j, { wind: [0, 0, 0, s * 0.42, 0.2, 0.5], strike: [0, 0, 0, s * 0.3, 0, 0.4], fly: [0, 0, 0, s * 0.02, 0.1, -0.1], draw: [0, 0, 0, s * 0.4, 0.2, 0.5], death: [0, 0, 0, s * 0.5, -0.3, 0.6] })),
    eyes(rig, head, [0.225, 0.2, 0.2], { look: 'round', r: 0.105, color: '#fff0a0', socket: '#123c3c', turn: 0.45, tilt: -0.6 }),
  ];
}, { size: 1, light: 1.15, rough: 0.5, height: 1.45, throws: { tint: MINT, spark: STEEL, size: 1, trail: 1, mouth: [0.8, 0.8] } });

const YELLOW = '#ffdf3a';
const ORANGE = '#ff8420';
const LEAF = '#5fb04a';
const GILT = '#f4c04c';

/** It came up at the edge of the lake, looked down, and has not looked at anything else since. Do not stand in its light. */
export const vainDaffodil = creature((rig) => {
  const base = rig.joint(null, 0, 0.34, 0);
  const stem = [rig.joint(base, 0, 0.24, 0)];
  stem.push(rig.joint(stem[0], 0, 0.6, -0.1));
  stem.push(rig.joint(stem[1], 0, 0.56, -0.02));
  const head = rig.joint(stem[2], 0, 0.14, 0.24);
  rig.put(base, [
    part(rough(turned([[-0.26, 0.12], [-0.14, 0.34], [0.04, 0.37], [0.2, 0.2], [0.36, 0.1]], 9), 0.015, 3), grade('#8a4d2e', '#eec48a', -0.2, 0.25), { ao: 0 }),
    ...Array.from({ length: 5 }, (_, i) => part(tube([[0, 0.34, 0], [Math.sin(i * 1.256) * 0.22, 0.2, Math.cos(i * 1.256) * 0.22], [Math.sin(i * 1.256) * 0.38, 0.02, Math.cos(i * 1.256) * 0.38], [Math.sin(i * 1.256) * 0.3, -0.18, Math.cos(i * 1.256) * 0.3]], 0.022, { sides: 4, steps: 5 }), '#b5733f', { ao: 0 })),
  ]);
  rig.soft(stem[0], [part(tube([[0, -0.1, 0], [0, 0.3, -0.07], [0, 0.65, -0.12], [0, 1.1, -0.13], [0, 1.28, -0.02], [0, 1.29, 0.16]], 0.09, { sides: 6, steps: 12 }), grade('#3f8a3e', '#93d05c', 0, 1), { ao: 0 })], (x, y, z) => {
    const k = Math.min(1, Math.max(0, y / 0.6));
    if (y < 0.6) return [[stem[0], 1 - k], [stem[1], k]];
    const n = Math.min(1, (y - 0.6) / 0.5);
    return [[stem[1], 1 - n], [stem[2], n]];
  });
  rig.put(stem[2], [part(hull([[-0.12, 0, 0.05, 0.05], [0.02, 0.02, 0.1, 0.1], [0.2, 0.0, 0.05, 0.05]], 6), '#caa56a', { p: [0, 0.13, 0.04], ao: 0 })]);

  // Six petals round a trumpet. It lies along Z, so that the face looks ahead.
  const petals = Array.from({ length: 6 }, (_, i) => {
    const w = ((i + 0.5) / 6) * TAU;
    const j = rig.joint(head, 0, 0, i % 2 ? 0 : -0.035);
    rig.put(j, [part(hull([[0.08, 0, 0.12, 0.03], [0.3, 0.03, 0.27, 0.045], [0.52, 0.03, 0.25, 0.04], [0.74, -0.02, 0.05, 0.02]], 6).rotateX(-Math.PI / 2).rotateZ(-w), grade('#ffb921', i % 2 ? YELLOW : '#ffe96a', -0.5, 0.4), { ao: 0 })]);
    return { j, axis: new Vector3(Math.cos(w), -Math.sin(w), 0), i };
  });
  const horn = rig.joint(head, 0, 0, 0.02);
  const trumpet = grade('#6a1f2c', ORANGE, 0.19, 0.24);
  rig.put(horn, [
    part(loft([[0, 0.17], [0.22, 0.2], [0.36, 0.31], [0.4, 0.27], [0.2, 0.13]].map(([z, r], k) => Array.from({ length: 12 }, (_, i) => {
      const q = (k === 2 || k === 3) && i % 2 ? 0.86 : 1;
      return [Math.sin((i / 12) * TAU) * r * q, Math.cos((i / 12) * TAU) * r * q, z];
    }))), (x, y, z) => (Math.hypot(x, y) < 0.135 ? trumpet(0, 0) : trumpet(0, z + 0.2)), { ao: 0 }),
    ...[-0.06, 0.02, 0.08].map((x, i) => part(tube([[x * 0.5, 0, 0.18], [x, 0.02 * i, 0.44]], 0.022, { sides: 4, steps: 2 }), '#ffe96a', { ao: 0 })),
  ]);
  // The lashes are its own. It will tell you so.
  const brow = rig.joint(head, 0, 0.36, 0.09);
  rig.put(brow, SIDES.flatMap((s) => [0, 1, 2].map((i) => part(cone(0.022, 0.17, 4), '#4a1d3c', { p: [s * (0.17 + i * 0.075), 0.11 - i * 0.015, 0.05], r: [0.35, 0, -s * (0.15 + i * 0.4)], ao: 0 }))));

  // Two leaves: one for the mirror, one for the pose.
  const leaves = SIDES.map((s) => {
    const { hand: j, elbow } = arm(rig, { s, from: base, shoulder: [0.1, 0.26, 0], hand: s > 0 ? [0.5, 0.6, 0.74] : [0.56, 0.5, 0.2], r: [0.06, 0.05, 0.04], color: LEAF, bend: [0.32, -0.02, -0.1] });
    rig.put(elbow, [part(hull([[-0.34, 0, 0.03, 0.02], [0, 0, 0.13, 0.03], [0.36, 0, 0.04, 0.02]], 5), '#7cc455', { r: s > 0 ? [-0.9, 0.4, 0] : [-0.3, 0.9, 0], ao: 0 })]);
    rig.put(j, [part(hull([[-0.16, 0, 0.05, 0.03], [0.02, 0, 0.12, 0.035], [0.2, 0.05, 0.03, 0.02]], 5), '#93d05c', { ao: 0 })]);
    return j;
  });
  const [pout, hold] = leaves;
  const mirror = rig.joint(hold, 0, 0.02, 0.04);
  const oval = disc(0.34, 12, 1.22);
  rig.put(mirror, [
    part(turned([[-0.34, 0.06], [-0.26, 0.075], [0, 0.045], [0.2, 0.06]], 7), GILT, { ao: 0 }), part(ico(0.085, 0), GILT, { p: [0, -0.36, 0], ao: 0 }),
    part(slab(oval, 0.1, 0.025), GILT, { p: [0, 0.58, 0], ao: 0 }), part(slab(oval.map(([x, y]) => [x * 0.72, y * 0.74]), 0.13, 0.02), '#d99a34', { p: [0, 0.58, 0.012], ao: 0 }), part(ico(0.09, 0), '#ff5a86', { p: [0, 0.58, 0.08], s: [1, 1.3, 0.6], ao: 0 }), part(ico(0.07, 0), '#ff5a86', { p: [0, 1.02, 0], ao: 0 }),
  ]);
  rig.put(mirror, [
    part(plate(oval.map(([x, y]) => [x * 0.8, y * 0.82]), 0.02), '#a9dcf2', { p: [0, 0.58, -0.055], ao: 0 }),
    ...[[-0.1, 0.07], [0.06, 0.035]].map(([x, w]) => part(plate([[x - w - 0.09, -0.2], [x + w - 0.09, -0.2], [x + w + 0.09, 0.2], [x - w + 0.09, 0.2]], 0.02), '#ffffff', { p: [0, 0.58, -0.062], ao: 0 })),
  ]);
  return [
    manyLegs(rig, { body: base, ring: 5, hip: [0.18, -0.18], foot: 0.42, leg: [0.06, 0.05, 0.03], color: '#eec48a', shin: '#fff0d0', bend: [0.12, 0.1, 0], lift: 0.12, step: 0.3, rear: 0.1, fall: 'none', sink: 0.08 }),
    (a) => {
      // Before it blows it closes like a bud, and then it is all open at once.
      const shut = Math.max(a.draw, a.crouch * 0.6);
      const open = Math.max(a.loose, a.strike * 0.4);
      const wilt = ease(Math.min(1, a.death * 1.3));
      for (const { j, axis, i } of petals) {
        const wave = Math.sin(a.time * 1.6 - i * 1.05) * 0.05 * a.live;
        j.quaternion.setFromAxisAngle(axis, 0.12 + wave + shut * 1.05 - open * 0.6 + a.guard * 0.9 + a.hit * 0.3 - wilt * (0.75 + (i % 3) * 0.25));
        j.scale.setScalar(1 - wilt * 0.15);
      }
      horn.scale.set(1 + a.draw * 0.25 + a.loose * 0.35, 1 + a.draw * 0.25 + a.loose * 0.35, 1 - a.draw * 0.35 + a.loose * 0.85);
      stem[0].rotation.x += wilt * 0.75;
      stem[1].rotation.x += wilt * 1.05;
      stem[2].rotation.x += wilt * 0.9;
      stem[0].rotation.z += wilt * -0.35;
    },
    // Nothing going on: so it looks at itself, from the left, from the right, and then again.
    (a) => {
      const look = Math.sin(a.time * 0.9);
      head.rotation.y += (0.2 + look * 0.26) * a.calm + 0.15 * a.go;
      head.rotation.z += -look * 0.24 * a.calm;
      head.rotation.x += 0.02 * a.calm;
      stem[1].rotation.z += -look * 0.09 * a.calm;
      mirror.rotation.y += look * 0.25 * a.calm;
    },
    pose(stem[0], { rest: [-0.12], wind: [-0.25, 0, 0.1], strike: [0.25, 0, -0.1], draw: [-0.3], loose: [0.4], hit: [-0.3], guard: [0.2] }),
    pose(stem[1], { rest: [-0.1], wind: [-0.25, -0.2], strike: [0.25, 0.2], draw: [-0.35], loose: [0.35], hit: [-0.2] }), inStep(stem[1], [0.03, 0, 0.09]),
    pose(head, { rest: [-0.5], wind: [0.3, -0.2], strike: [-0.1], draw: [0.35], loose: [-0.3, 0, 0, 0, 0, 0.12], hit: [-0.4, 0.4], death: [0.5, -0.2] }),
    pose(hold, { wind: [0, 0, 0, 0.12, 0.62, -0.72], strike: [0, 0, 0, -0.52, -0.1, 0.42], draw: [0, 0, 0, 0.28, -0.42, -0.3], loose: [0, 0, 0, 0.3, -0.36, -0.3], guard: [0, 0, 0, -0.5, 0, 0.1], hit: [0, 0, 0, 0.15, 0.1, 0], death: [0, 0, 0, 0.3, -0.78, 0.25] }),
    pose(mirror, { rest: [0.3, -0.3, -0.25], wind: [-1.0, 0, -0.5], strike: [1.55, 0.2, 0.75], draw: [0.4, 0, -0.9], loose: [0.4, 0, -0.9], guard: [0, 0.3, 0.3], death: [1.2, 0, -0.6] }), above(mirror, [0, 0.98, 0], 0.08), above(mirror, [0, -0.4, 0], 0.08),
    pose(pout, { wind: [0, 0, 0, -0.1, 0.1, 0.1], strike: [0, 0, 0, -0.1, 0.1, -0.3], draw: [0, 0, 0, -0.14, 0.62, 0.1], loose: [0, 0, 0, -0.3, 0.3, -0.1], death: [0, 0, 0, -0.2, -0.45, 0.2] }), swing(pout, [0, 0, 0, 0, 0.04, 0.02], 1.4),
    pose(brow, { death: [0, 0, 0, 0, -0.1, 0, -0.95] }), swing(brow, [0.06], 1.2),
    eyes(rig, head, [0.2, 0.34, 0.12], { look: 'sad', r: 0.115, color: '#fff8e0', socket: '#4a1d3c', turn: 0.12, tilt: 0.05 }),
    spray(rig, Array.from({ length: 12 }, (_, i) => part(rough(ico(0.09 + (i % 3) * 0.035, 0), 0.015, i), i % 3 ? YELLOW : '#fff3a0', { p: [Math.sin(i * 2.4) * (0.2 + i * 0.05), Math.cos(i * 1.9) * 0.32, Math.cos(i * 2.4) * (0.2 + i * 0.05)], ao: 0 })), { at: [0, 1.25, 0.7], to: [0, -0.35, 0.7] }),
  ];
}, { size: 1.12, light: 1.1, rough: 0.7, height: 2.0, throws: { tint: '#ffe04a', spark: '#fff6b0', size: 1, trail: 2, mouth: [1.4, 0.6], lands: 'spores' } });
