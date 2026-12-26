import { king } from '../monsters/lords.js';
import { ease, lerp } from '../kit.js';
import { keep } from './keep.js';
import {
  SIDES, TAU, box, cloth, coat, cone, creature, cyl, disc, eyes, float, glance, grade, hull, ico, loft, part, plate, pose, slab, swing, torus, tube, turned,
} from './kit.js';

export const kingBelow = keep(king, { size: 1, colors: ['#2f6a78', '#17303f', '#9ad8c8', '#4ff0e0'], adorn: ['crown', 'chains'] });

const YOLK = '#ffc93c';
const LINEN = '#fff8ea';
const RED = '#d02c48';
const VELVET = '#9438b0';
const GILT = '#f2b84a';

/** It has been waiting for an audience since before the water came. Say one word to it and it swells with outrage. */
export const puffedCourtier = creature((rig) => {
  const body = rig.joint(null, 0, 0.78, 0);
  const skin = rig.joint(body);
  const ruff = rig.joint(body, 0, -0.2, 0);
  const quills = rig.joint(body);
  const R = 0.52;
  const on = (x, y, z, r = R) => { const l = Math.hypot(x, y, z); return [(x / l) * r, (y / l) * r, (z / l) * r]; };
  rig.put(skin, [
    part(ico(R, 2), coat('#fff0c8', YOLK, '#e8862c', -0.4, 0.55), { ao: 0.1 }),
    ...[[0.55, 0.75, -0.5, 0.13], [-0.6, 0.7, -0.45, 0.11], [0.05, 0.75, -0.85, 0.15], [0.85, 0.35, -0.5, 0.1], [-0.9, 0.25, -0.4, 0.12]].map(([x, y, z, r]) => part(ico(r, 1), '#8a3f2a', { p: on(x, y, z, R - r * 0.72), ao: 0 })),
    // A mouth made for saying no.
    part(torus(0.1, 0.052, 5, 9), '#ee5f55', { p: on(0, 0.26, 1, R + 0.02), r: [-0.3, 0, 0], s: [1.35, 0.85, 1], ao: 0 }), part(ico(0.08, 0), '#5a1f34', { p: on(0, 0.26, 1, R - 0.01), s: [1.3, 0.8, 0.6], ao: 0 }),
    part(box(0.1, 0.07, 0.03), LINEN, { p: on(0, 0.35, 1, R + 0.05), r: [-0.3, 0, 0], ao: 0 }),
    ...SIDES.map((s) => part(ico(0.2, 1), YOLK, { p: on(s * 0.5, 0.66, 0.66, R - 0.06), ao: 0 })),
    ...SIDES.map((s) => part(plate(disc(0.05, 6), 0.03), '#3a1c34', { p: on(s * 0.49, 0.65, 0.68, R + 0.19), r: [-0.72, s * 0.45, 0], ao: 0 })),
    // The eyeglass, for looking at people it does not wish to see.
    part(torus(0.18, 0.035, 5, 12), GILT, { p: on(0.51, 0.66, 0.68, R + 0.15), r: [-0.72, 0.45, 0], ao: 0 }),
  ]);
  // Every pleat of it starched. It is the last dry thing down here.
  const pleats = 15;
  const frill = (r0, r1, y, deep) => cloth((u, v) => {
    const at = u * TAU;
    const r = lerp(r0, r1, v);
    return [Math.sin(at) * r, y + (Math.round(u * pleats * 2) % 2 ? 1 : -1) * deep * (0.35 + v * 0.65), Math.cos(at) * r];
  }, pleats * 2, 1);
  rig.put(ruff, [
    part(frill(0.36, 0.98, 0, 0.1), grade('#a99bc0', LINEN, -0.09, 0.06), { ao: 0 }), part(turned([[-0.12, 0.44], [0, 0.56], [0.1, 0.52]], 12), VELVET, { ao: 0 }),
  ]);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const bare = [on(0.5, 0.66, 0.68, 1), on(-0.5, 0.66, 0.68, 1), on(0, 0.1, 1, 1), on(0.02, 1, -0.2, 1)];
  rig.put(quills, Array.from({ length: 46 }, (_, i) => {
    const y = 0.96 - (i / 45) * 1.5;
    const w = Math.sqrt(Math.max(0, 1 - y * y));
    return [Math.sin(i * golden) * w, y, Math.cos(i * golden) * w];
  }).filter((q) => bare.every(([x, y, z]) => q[0] * x + q[1] * y + q[2] * z < 0.84)).map(([x, y, z]) => part(cone(0.07, 0.42, 5), LINEN, { p: [x * 0.62, y * 0.62, z * 0.62], r: [Math.atan2(z, y), 0, -Math.asin(x)], ao: 0 })));

  const cap = rig.joint(body, 0.02, 0.5, -0.1);
  rig.put(cap, [
    part(turned([[-0.02, 0.27], [0.06, 0.3], [0.1, 0.4], [0.2, 0.36], [0.27, 0.16], [0.28, 0]], 10), VELVET, { r: [-0.1, 0, -0.16], ao: 0.1 }), part(cyl(0.3, 0.29, 0.07, 12), GILT, { p: [0, 0.01, 0], r: [-0.1, 0, -0.16], ao: 0 }),
  ]);
  const feather = rig.joint(cap, -0.2, 0.16, 0.08);
  rig.put(feather, [
    part(cloth((u, v) => {
      const w = Math.sin(Math.min(1, v * 1.15 + 0.1) * Math.PI) * 0.17 + 0.02;
      return [(u - 0.5) * 2 * w - v * 0.42, 0.1 + Math.sin(v * 2.6) * 0.42 - Math.abs(u - 0.5) * 0.08, 0.02 - v * 0.78];
    }, 2, 6), grade('#8fe0d0', '#f2fff6', 0, 0.5), { ao: 0 }),
    part(ico(0.075, 0), GILT, { p: [0, 0.05, 0.06], ao: 0 }),
  ]);
  const fins = SIDES.map((s) => {
    const j = rig.joint(skin, s * 0.46, 0.06, -0.06);
    rig.put(j, [part(cloth((u, v) => {
      const at = (u - 0.5) * 1.7;
      const r = v * (0.42 + (Math.round(u * 6) % 2) * 0.07);
      return [s * Math.cos(at) * r, Math.sin(at) * r * 0.55 + v * 0.05, -Math.sin(at) * r * 0.8];
    }, 6, 1), '#f0642c', { ao: 0 })]);
    return { s, j };
  });
  const tail = rig.joint(skin, 0, 0.08, -0.46);
  rig.put(tail, [part(hull([[0.08, 0, 0.16, 0.16], [-0.16, 0.04, 0.07, 0.09]], 6), '#f09a34'), part(cloth((u, v) => {
    const at = (u - 0.5) * 1.8;
    const r = 0.08 + v * (0.4 + (Math.round(u * 6) % 2) * 0.07);
    return [Math.sin(at) * r, 0.06 + Math.abs(u - 0.5) * 0.12 + v * 0.14, -0.1 - Math.cos(at) * r];
  }, 6, 1), '#f0642c', { ao: 0 })]);

  return [
    float(rig, { body, bob: 0.05, lean: 0.14, speed: 2.3, rear: 0.2, push: 0.15, fall: 'none' }),
    (a) => {
      const step = Math.sin(a.stride * 5);
      body.rotation.z += step * 0.2 * a.go;
      body.rotation.y += step * 0.16 * a.go;
      const big = Math.max(a.tense, a.guard * 0.6, a.fly * 0.85, (a.strike + a.slam) * 0.7);
      const out = Math.max(a.loose, a.strike, a.slam);
      const puff = 1 + big * 0.58 - a.loose * 0.12 + Math.sin(a.time * 2.3) * 0.02 * a.calm - a.hit * 0.12;
      const limp = ease(Math.min(1, Math.max(0, a.death * 1.7 - 0.2)));
      skin.scale.set(puff * (1 + limp * 0.75), puff * (1 - limp * 0.8), puff * (1 - limp * 0.45));
      quills.scale.setScalar(Math.max(0.02, (0.58 + Math.max(big, out) * 0.98 + out * 0.3) * (1 - limp)));
      quills.rotation.y += out * 0.5;
      ruff.scale.setScalar(1 + big * 0.24);
      ruff.position.y -= big * 0.16;
      ruff.rotation.x += 0.1 + Math.sin(a.stride * 5 + 1) * 0.06 * a.go;
      body.position.y += big * 0.3;
      // The air goes out of it, and takes it once round the hall.
      const fizz = Math.sin(Math.min(1, a.death / 0.72) * Math.PI) * (a.death < 0.72 ? 1 : 0);
      body.position.x += Math.sin(a.death * 9) * 0.35 * fizz;
      body.position.y += fizz * 0.35 - limp * 0.48;
      body.rotation.y += ease(Math.min(1, a.death / 0.72)) * TAU * 1.1;
      body.rotation.z += fizz * 0.5;
      cap.position.y += (puff - 1) * 0.5 + Math.max(a.tense, a.fly) * 0.14 - limp * 0.42;
      cap.position.x -= limp * 0.5;
      cap.position.z += limp * 0.5;
      cap.rotation.z += limp * 0.5;
      cap.rotation.x -= a.tense * 0.2;
      for (const { s, j } of fins) j.rotation.z += s * (Math.sin(a.time * (9 + a.go * 6) + s) * 0.35 * a.live + a.tense * 0.6 + 0.15);
      tail.rotation.y += Math.sin(a.time * 4) * 0.3 * a.live;
    },
    glance(skin, { wide: 0.3 }),
    pose(feather, { rest: [0.05], tense: [0.5], burst: [-0.6], death: [-0.3] }), swing(feather, [0.08, 0, 0.06], 2.1),
    eyes(rig, skin, on(0.5, 0.66, 0.68, R + 0.145), { look: 'wide', r: 0.105, color: '#f6ffe0', socket: '#3a1c34', turn: 0.45, tilt: -0.72 }),
  ];
}, { size: 1, light: 0.95, rough: 0.6, height: 1.75, throws: { tint: LINEN, spark: '#ffe08a', size: 0.8, trail: 1, mouth: [0.8, 0.7] } });

const STEEL = '#dbe4ee';
const NIGHT = '#4a5f86';

/** Knighted by the king with the sword it was born with, and told to keep it drawn. Nobody came back to release it. */
export const swornSwordfish = creature((rig) => {
  const body = rig.joint(null, 0, 1, -0.05);
  // It ends standing on its point, far above the place where a body comes to lie.
  rig.stay.push(body);
  const back = [body, rig.joint(body, 0, 0, -0.38)];
  back.push(rig.joint(back[1], 0, 0, -0.34));
  back.push(rig.joint(back[2], 0, 0, -0.32));
  const hide = coat('#f2f6f2', '#9db4cf', NIGHT, -0.35, 0.32);
  rig.put(back[0], [part(hull([[0.52, -0.02, 0.17, 0.16], [0.34, 0, 0.3, 0.29], [0.05, 0.02, 0.41, 0.42], [-0.3, 0.02, 0.4, 0.42], [-0.42, 0.02, 0.34, 0.36]], 9), hide)]);
  rig.put(back[1], [part(hull([[0.08, 0.02, 0.36, 0.38], [-0.3, 0, 0.27, 0.29], [-0.38, 0, 0.22, 0.24]], 9), hide)]);
  rig.put(back[2], [part(hull([[0.08, 0, 0.24, 0.26], [-0.3, 0, 0.13, 0.15], [-0.36, 0, 0.1, 0.12]], 8), hide)]);
  // Plates of a knight, each over the next one, with a gilded edge.
  const lames = [[0, 0.02, 0.46, 0.36], [0, -0.32, 0.43, 0.32], [1, -0.2, 0.36, 0.28], [2, -0.12, 0.25, 0.22]];
  for (const [k, z, w, long] of lames) rig.put(back[k], [
    part(hull([[z + long * 0.5, 0.1, w * 0.86, w * 0.78], [z, 0.11, w, w * 0.92], [z - long * 0.5, 0.12, w * 1.08, w]], 10, 0.02), grade('#8797b4', STEEL, 0.05, 0.4), { ao: 0 }),
    part(torus(w * 1.06, 0.03, 4, 12), GILT, { p: [0, 0.1, z - long * 0.5], s: [1, 0.96, 1], ao: 0 }),
  ]);
  // The nose: guard like a shell, blade with a ridge.
  const sword = rig.joint(body, 0, -0.02, 0.5);
  const ring = (z, w, h) => [[0, h, z], [w, 0, z], [0, -h, z], [-w, 0, z]];
  rig.put(sword, [
    part(loft([ring(0.1, 0.13, 0.06), ring(0.95, 0.105, 0.05), ring(1.22, 0.075, 0.035), ring(1.42, 0.004, 0.004)]), '#d3dff0', { ao: 0 }),
    part(turned([[0, 0.1], [0.05, 0.3], [0.13, 0.36], [0.16, 0.34], [0.1, 0.24], [0.07, 0.09]], 12), grade('#c8862c', '#ffd672', 0, 0.16), { r: [Math.PI / 2, 0, 0], ao: 0 }),
    part(cyl(0.1, 0.13, 0.16, 8), RED, { p: [0, 0, -0.02], r: [Math.PI / 2, 0, 0], ao: 0 }),
  ]);
  // Helmet with the visor up.
  rig.put(body, [
    part(hull([[0.46, 0.06, 0.2, 0.17], [0.3, 0.08, 0.34, 0.29], [0.14, 0.1, 0.42, 0.38]], 10, 0.02), STEEL, { ao: 0 }),
    part(slab([[-0.34, -0.03], [0.34, -0.03], [0.26, 0.2], [0, 0.27], [-0.26, 0.2]], 0.06, 0.02), GILT, { p: [0, 0.42, 0.2], r: [-0.95, 0, 0], ao: 0 }),
  ]);
  // Its plume is a sail, and its colours are the king's.
  const plume = rig.joint(body, 0, 0.36, 0.1);
  rig.put(plume, SIDES.map((s) => part(cloth((u, v) => [s * v * (0.2 + 0.1 * Math.sin(u * Math.PI)), v * (0.16 + 0.62 * Math.sin(Math.min(1, u * 1.6 + 0.24) * Math.PI * 0.62) * (1 - u * 0.55)) * (Math.round(u * 8) % 2 ? 1 : 0.86), 0.05 - u * 1.02 - v * 0.24], 8, 2), grade('#8e1836', '#f04a5c', 0, 0.6), { ao: 0 })));
  const fins = SIDES.map((s) => {
    const j = rig.joint(body, s * 0.36, -0.06, 0.02);
    rig.put(j, [
      part(slab([[0, 0.14], [0.5, 0.0], [0.98, -0.44], [0.62, -0.34], [0.5, -0.46], [0.32, -0.3], [0.2, -0.36], [0, -0.2]].map(([x, y]) => [s * x, y]), 0.05, 0.015), RED, { r: [Math.PI / 2, 0, 0], ao: 0 }),
      part(tube([[0, 0.02, 0.15], [s * 0.5, 0.02, 0.02], [s * 0.99, 0.02, -0.45]], (t) => 0.045 * (1 - t * 0.6), { sides: 5, steps: 5 }), GILT, { ao: 0 }),
    ]);
    return { s, j };
  });
  rig.put(back[3], [part(slab([[0, 0.12], [0.16, -0.02], [0.62, -0.42], [0.3, -0.27], [0, -0.16], [-0.3, -0.27], [-0.62, -0.42], [-0.16, -0.02]], 0.06, 0.02), RED, { r: [Math.PI / 2, 0, 0.55], ao: 0 }), part(ico(0.13, 0), GILT, { p: [0, 0, 0.02], ao: 0 })]);

  return [
    float(rig, { body, bob: 0.06, lean: 0.1, rear: 0, push: 0, fall: 'none' }),
    (a) => {
      const beat = a.stride * 3.6 + a.time * 2.2;
      back.forEach((j, i) => {
        j.rotation.y += Math.sin(beat - i * 0.8) * (i ? 0.16 + 0.16 * a.go : 0.05 + 0.06 * a.go) * a.live * (1 - a.tense * 0.6);
      });
      for (const { s, j } of fins) {
        j.rotation.z += s * (Math.sin(a.time * 2.4 + 1) * 0.12 * a.live + 0.12 + a.tense * 0.5 - a.burst * 0.3);
        j.rotation.y += s * (a.burst * 0.6 + a.guard * 0.4);
      }
      body.position.x += a.shake;
      // One last plunge, and it sticks. What was held up by honour hangs down.
      const dive = ease(Math.min(1, a.death * 1.9));
      const droop = ease(Math.min(1, Math.max(0, a.death * 2.4 - 0.9)));
      body.rotation.x += dive * 1.5;
      body.rotation.z += Math.sin(a.death * 26) * 0.12 * a.live * dive;
      body.position.y += dive * 0.82 + Math.sin(dive * Math.PI) * 0.5;
      back.slice(1).forEach((j, i) => { j.rotation.x += droop * [0.55, 0.8, 0.6][i]; });
      for (const { s, j } of fins) j.rotation.y -= s * droop * 0.7;
    },
    pose(body, {
      rest: [0.1], wind: [-2, 0.3, 0, 0, 0.42, -0.2], strike: [0.14, 0, 0, 0, -0.28, 0.75], crouch: [0.12, 0.5, 0.4, 0, 0.1, -0.7], fly: [0.04, 0, -0.5, 0, -0.2, 0.4],
      guard: [0.1, 1.25, 0.2, 0, 0, -0.1], hit: [-0.35, 0.4, 0.3, 0, 0, -0.2],
    }),
    pose(back[1], { wind: [0.35], crouch: [0, -0.5], guard: [0, 0.4] }), pose(back[2], { wind: [0.45], crouch: [0, -0.55], guard: [0, 0.4] }), pose(back[3], { wind: [0.5], crouch: [0, -0.4] }),
    pose(plume, { tense: [0.2, 0, 0, 0, 0.02], burst: [-0.35], death: [-0.4] }), swing(plume, [0, 0, 0.05], 2.6),
    glance(body, { wide: 0.16 }),
    eyes(rig, body, [0.23, 0.29, 0.36], { look: 'angry', r: 0.1, color: '#ffe27a', socket: '#1d2440', turn: 0.5, tilt: -0.85 }),
  ];
}, { size: 0.86, light: 1.4, rough: 0.4, metal: 0.15, tint: ['#8fa4cc', 0.04], height: 1.8 });
