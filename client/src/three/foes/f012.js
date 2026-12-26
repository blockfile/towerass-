import * as THREE from 'three';
import { ease } from '../kit.js';
import {
  FLAT, SIDES, TAU, creature, disc, dodeca, eyes, glance, grade, hop, hull, ico, part, plate, pose, rough, shade, slab, stretch, swing, taper, tip, torus, trail, tube, turned,
} from './kit.js';
import { footfall } from '../monsters/rig.js';

const CLAY = '#e2b489';
const DUST = '#f5e3c4';
const SOLE = '#6b3a2c';
const GOLD = '#f6bd4e';

/**
 * It walked until there was no walker. The feet did not notice, nor did the hat, which keeps to its old height. What looks
 * out from under it is only shade; the toes shine because every pilgrim on the road has touched them for luck.
 */
export const pilgrimKing = creature((rig) => {
  const skin = grade(shade(CLAY, 0.72), DUST, 0, 1.3);
  const feet = SIDES.map((s) => {
    const foot = rig.joint(null, s * 0.56, 0, -0.15);
    const toes = rig.joint(foot, 0, 0.2, 0.86);
    const ankle = rig.joint(foot, 0, 0.7, -0.22);
    rig.put(foot, [
      part(rough(hull([[-0.72, 0.3, 0.2, 0.22], [-0.56, 0.38, 0.36, 0.36], [-0.2, 0.46, 0.38, 0.46], [0.22, 0.42, 0.4, 0.42], [0.6, 0.29, 0.47, 0.28], [0.92, 0.22, 0.46, 0.2], [1.02, 0.2, 0.36, 0.14]], 10), 0.02, 5), skin),
      // The ground it has walked on, for good.
      part(hull([[-0.72, 0.06, 0.24, 0.07], [-0.3, 0.05, 0.4, 0.06], [0.1, 0.05, 0.36, 0.06], [0.6, 0.05, 0.49, 0.07], [0.98, 0.06, 0.42, 0.06]], 8), SOLE, { ao: 0 }),
    ]);
    rig.put(ankle, [
      part(turned([[-0.4, 0.4], [-0.06, 0.32], [0.22, 0.27], [0.62, 0.31], [0.84, 0.33]], 9), skin),
      ...SIDES.map((k) => part(ico(0.13, 0), DUST, { p: [k * 0.29, 0.02, 0.02] })),
      // Where the leg stops: a broken rim, and hollow like a pot.
      ...Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * TAU;
        const h = 0.14 + ((i * 3 + (s > 0 ? 2 : 0)) % 7) * 0.035;
        return part(taper(0.12, 0.3, h, 0.06, 0.1), i % 2 ? '#b09a80' : '#8f7b68', { p: [Math.sin(a) * 0.28, 0.78 + h / 2, Math.cos(a) * 0.28], r: [0, a, 0] });
      }),
      part(plate(disc(0.27, 8), 0.02), '#6e5d50', { p: [0, 0.86, 0], r: FLAT, ao: 0 }),
    ]);
    // One big toe on the inside and four on the way down from it.
    rig.put(toes, [[-0.27, 0.28, 0.25], [0.04, 0.3, 0.175], [0.23, 0.23, 0.16], [0.38, 0.12, 0.145], [0.5, -0.01, 0.13]].flatMap(([x, z, r], i) => [
      part(rough(ico(r, 1), 0.012, i), i ? grade(CLAY, DUST, -0.1, 0.2) : GOLD, { p: [s * x, r - 0.18, z], s: [1, 0.95, 1.3] }),
      part(slab([[-r * 0.6, -r * 0.4], [r * 0.6, -r * 0.4], [r * 0.5, r * 0.55], [-r * 0.5, r * 0.55]], 0.05, 0.012), i ? '#fff3da' : '#fff0b8', { p: [s * x, r * 1.72 - 0.18, z + r * 0.55], r: [-1.1, 0, 0], ao: 0 }),
    ]));
    return { s, foot, toes, ankle };
  });
  const [left, right] = feet;
  // A plaster over the heel, a pilgrim's bell on red wool.
  rig.put(left.ankle, [0, 1].map((i) => part(torus(0.31 - i * 0.02, 0.07, 9), i ? '#fff6e2' : '#ead9bb', { p: [0, 0.2 + i * 0.13, 0], r: [Math.PI / 2 + (i ? 0.2 : -0.16), 0, 0] })));
  rig.put(right.ankle, [
    part(torus(0.31, 0.055, 9), '#c93a3f', { p: [0, 0.3, 0], r: [Math.PI / 2 + 0.12, 0, 0] }),
    part(turned([[-0.18, 0.15], [-0.06, 0.12], [0.06, 0.08], [0.1, 0]], 7), GOLD, { p: [0.12, 0.16, 0.36] }),
  ]);

  // What is left at the height of a head.
  const hat = rig.joint(null, 0, 3.1, -0.45);
  const straw = ['#f0dc9c', '#c9a763'].map((c) => new THREE.Color(c));
  const plait = (x, y, z) => straw[Math.round((Math.hypot(x, z) + y) * 10) % 2];
  rig.put(hat, [
    // Brim and crown are one long plait, wound from the middle outwards; the brim sags where hands have held it.
    part(rough(turned([[0.02, 0.4], [-0.02, 0.6], [-0.03, 0.7], [-0.02, 0.8], [0.0, 0.9], [0.03, 1.0], [0.07, 1.08], [0.1, 1.06], [0.06, 0.98], [0.04, 0.88], [0.03, 0.78], [0.04, 0.68], [0.06, 0.58], [0.1, 0.5], [0.2, 0.47], [0.34, 0.42], [0.5, 0.3], [0.62, 0.16], [0.56, 0.05]], 16), 0.02, 3), plait, { ao: 0 }),
    part(torus(0.48, 0.075, 14), '#4f7fa6', { p: [0, 0.14, 0], r: FLAT }),
    ...SIDES.map((s) => part(taper(0.12, 0.2, 0.86, 0.04, 0.04), s > 0 ? '#4f7fa6' : '#3f698c', { p: [s * 0.14, 0.06, -0.92], r: [Math.PI / 2 - 0.1, 0, s * 0.2] })),
    // A darn, a feather found on the road.
    part(plate([[-0.17, -0.13], [0.14, -0.16], [0.18, 0.12], [-0.13, 0.16]], 0.03), '#c9543f', { p: [-0.7, 0.09, 0.3], r: [-Math.PI / 2, 0, 0.3], ao: 0 }),
    part(slab([[0, -0.3], [0.1, 0.0], [0.09, 0.4], [0, 0.62], [-0.07, 0.4], [-0.06, 0.0]], 0.04, 0.01), '#fff3da', { p: [0.46, 0.34, -0.12], r: [-0.55, 0.5, -0.5] }),
  ]);
  const shadow = rig.joint(hat, 0, -0.16, 0.04);
  rig.put(shadow, [part(rough(ico(0.46, 1), 0.06, 8), grade('#7d7fb0', '#4b4a78', -0.3, 0.3), { s: [1, 0.72, 0.95], ao: 0 })]);
  // Dust going up from the ankles, slowly, for years.
  const ash = [0, 1].map((k) => {
    const j = rig.joint(null, 0, 1.75 + k * 0.42, -0.5);
    rig.put(j, Array.from({ length: 5 }, (_, i) => {
      const a = i * 2.4 + k;
      const r = (0.66 - k * 0.2) * (0.5 + 0.5 * ((i * 0.618) % 1));
      return part(dodeca(0.1 - k * 0.02 + (i % 2) * 0.02), i % 2 ? DUST : CLAY, { p: [Math.sin(a) * r, (i % 3) * 0.12, Math.cos(a) * r], ao: 0 });
    }));
    return j;
  });

  /** Turns a foot about its heel or about its toes, whichever is down. */
  const tread = (j, rx) => {
    j.rotation.x += rx;
    j.position.y += Math.abs(Math.sin(rx)) * (rx > 0 ? 1.25 : 0.7);
  };
  const step = 1.5;
  const duty = 0.62;
  const walk = (a) => {
    a.turns = (a.stride * duty) / step;
    a.sway = Math.sin(a.turns * TAU) * a.go;
    feet.forEach(({ s, foot, toes, ankle }) => {
      const turns = a.turns + (s > 0 ? 0.5 : 0);
      const t = turns - Math.floor(turns);
      const [ahead, up] = footfall(turns, step, duty);
      const k = t < duty ? 0 : (t - duty) / (1 - duty);
      foot.position.z += ahead * a.go;
      foot.position.y += up * 0.42 * a.go;
      // Heel first, toes last.
      const roll = k ? Math.cos(k * Math.PI) * 0.5 : t < 0.12 ? -0.5 * (1 - t / 0.12) : t > duty - 0.16 ? 0.5 * ((t - duty + 0.16) / 0.16) : 0;
      tread(foot, roll * a.go);
      toes.rotation.x -= Math.max(0, roll) * a.go * 1.1;
      ankle.rotation.x -= roll * 0.5 * a.go;
    });
  };
  const wait = (a) => feet.forEach(({ s, toes }, i) => {
    toes.rotation.x -= Math.max(0, Math.sin(a.time * 2.6 + i * 1.3)) * 0.25 * a.calm;
    toes.rotation.y += Math.sin(a.time * 0.8 + i) * 0.08 * a.calm * s;
  });
  return [
    walk, wait,
    (a) => {
      for (const { s, foot, toes } of feet) {
        const kick = s > 0;
        foot.position.x += a.shake;
        // The right foot kicks, the right foot comes down like a mill stone; for a miracle both stand on their toes.
        tread(foot, (kick ? a.wind * 0.75 - a.strike * 1.05 - a.rise * 0.55 : a.rise * 0.2 - a.wind * 0.1) + a.draw * 0.7 - a.loose * 0.3 - a.guard * 0.35 - a.hit * 0.4);
        foot.position.y += kick ? a.wind * 0.35 + a.strike * 0.35 + a.rise * 1.75 : 0;
        foot.position.z += kick ? -a.wind * 1.05 + a.strike * 1.25 + a.rise * 0.3 + a.slam * 0.6 : a.strike * 0.1;
        foot.position.x -= s * (a.guard * 0.1 + (kick ? a.strike * 0.3 + a.slam * 0.3 : 0));
        toes.rotation.x += (kick ? -a.strike * 0.7 - a.rise * 0.6 : -a.wind * 0.3) - a.draw * 0.85 + a.guard * 0.3 - a.hit * 0.6;
        // Nobody holds them up any more: each falls outwards and shows its sole.
        const down = ease(Math.min(1, a.death * 1.5)) * 1.35;
        foot.rotation.z -= s * down;
        foot.position.y += Math.sin(down) * 0.42;
        foot.rotation.y += s * down * 0.25;
      }
    },
    pose(hat, { rest: [-0.82], wind: [0, 0, 0.3, -0.35, -0.1, 0.1], strike: [-0.3, 0, -0.25, 0.1, 0.1, -0.35], rise: [-0.2, 0, 0.2, -0.4, 0.1, -0.2], slam: [0.1, 0, 0, 0, -0.6, -0.1], draw: [-0.3, 0, 0, 0, 0.45, 0, 0.3], loose: [-0.2, 0, 0, 0, -0.2, 0, 0.6], guard: [0, 0, 0, 0, -0.4], hit: [-0.4, 0, 0.3, 0, -0.1, -0.3], death: [0.8, 0.9, 0.06, 0.1, -3.02, 1.15] }), swing(hat, [0, 0.1, 0.05, 0, 0.06], 1.5), stretch(shadow, { death: [-0.97, -0.97] }),
    (a) => { hat.position.z += a.go * 0.1; hat.position.y += Math.abs(Math.sin(a.turns * TAU)) * 0.08 * a.go; },
    ash.map((j, i) => [(a) => { j.rotation.y += a.time * (0.5 + i * 0.25) * (i % 2 ? -1 : 1); }, swing(j, [0, 0, 0, 0, 0.08], 1.2, i * 1.4), pose(j, { draw: [0, 2, 0, 0, 0.4, 0.1, 0.4], loose: [0, -1, 0, 0, -0.2, 0, 1.1], slam: [0, 0, 0, 0, -0.5, 0, 0.6], death: [0.3, 1, 0, 0, -1.62 - i * 0.38, 0.1, 0.7] })]),
    eyes(rig, shadow, [0.2, 0.03, 0.42], { look: 'sad', r: 0.15, color: '#bfeeff', socket: '#2c2a50', turn: 0.3, tilt: -0.1 }),
  ];
}, { size: 0.92, light: 1.35, rough: 0.9, throws: { tint: '#ffd67a', spark: '#fff3da', size: 1.1, trail: 2, mouth: [2.6, 0.4] } });

const BONE = '#f2e2c0';
const PAINT = '#3f86a8';
/** How far the boards lean back, to be read by whoever looks down on them. */
const FACE_UP = 0.85;

/** Every arrow on it was right once. It has been turned round so often that it has begun to do it by itself. */
export const wrongSignpost = creature((rig) => {
  const base = rig.joint();
  const post = rig.joint(base, 0, 0.2, 0);
  const pale = grade(shade(BONE, 0.72), BONE, 0, 1.6);
  rig.put(base, [
    // The piece of road it was planted in came along.
    part(rough(turned([[0, 0.3], [0.12, 0.42], [0.3, 0.34], [0.42, 0.14]], 8), 0.05, 6), '#cf9468'),
    ...[0.4, 2.3, 4.4].map((a, i) => part(dodeca(0.12 + i * 0.015), BONE, { p: [Math.sin(a) * 0.36, 0.14, Math.cos(a) * 0.36] })),
  ]);
  rig.put(post, [part(turned([[0, 0.2], [0.2, 0.14], [0.8, 0.12], [1.6, 0.13], [1.86, 0.18], [1.94, 0.16]], 7), pale)]);
  const head = rig.joint(post, 0, 1.98, 0);
  rig.put(head, [
    ...SIDES.map((s) => part(rough(ico(0.23, 1), 0.02, 3 + s), BONE, { p: [s * 0.17, 0.1, 0] })),
  ]);
  const boards = [[1.62, 0.25, 0.78, PAINT], [1.16, 2.8, 0.86, '#d8593f'], [0.72, 5.5, 0.7, PAINT]].map(([y, way, long, color], i) => {
    const j = rig.joint(post, 0, y, 0);
    j.rotation.order = 'YXZ';
    const outline = [[-0.46, -0.2], [long - 0.12, -0.2], [long - 0.2, -0.42], [long + 0.42, 0], [long - 0.2, 0.42], [long - 0.12, 0.2], [-0.46, 0.2], [-0.32, 0]];
    const lean = [0, 0, (i - 1) * 0.07];
    // Its arrow points to +x; the same on both sides, as nobody knows from where you come.
    rig.put(j, [
      part(slab(outline.map(([x, v]) => [x * 1.05, v * 1.22]), 0.2, 0.03), '#fff0cf', { r: lean, ao: 0 }),
      part(slab(outline, 0.26, 0.02), color, { r: lean, ao: 0 }),
      ...SIDES.flatMap((f) => [0, 1, 2].map((k) => part(taper(0.12 + ((i + k) % 2) * 0.08, 0.14, 0.13, 0.04, 0.04), '#fff0cf', { p: [0.02 + k * 0.23, 0, f * 0.13], r: lean, ao: 0 }))),
    ]);
    return { j, way, y };
  });
  return [
    hop(rig, { base, far: 0.8, high: 0.4, squash: 0, pound: 0.5, lean: 0.2, rear: 0.24, w: 0.5, fall: 'none' }),
    boards.map(({ j, way, y }, i) => {
      // For the fork they all agree, for once: it is straight ahead.
      const ahead = way - Math.PI * 1.5 > -Math.PI ? Math.PI * 1.5 - way : -Math.PI / 2 - way;
      return [
        pose(j, { rest: [-FACE_UP, way], rise: [0, -1.2, 0, 0, 0.05], slam: [0, TAU, 0, 0, -0.1], draw: [0, (i % 2 ? -1 : 1) * 1.1, 0, 0, 0.1], loose: [0, ahead], hit: [0, 0.7, 0], guard: [0, -0.6] }),
        // The nails give first; then the boards fall with the post, flat.
        (a) => {
          const k = ease(Math.min(1, a.death * 2.5));
          j.rotation.y += k * (i === 2 ? TAU - way : -way);
          j.rotation.x += k * FACE_UP;
          j.rotation.z += k * [0.5, -0.5, 0.9][i];
          j.position.add({ x: k * [0.45, -0.55, 0.3][i], y: k * [0.3, 0.1, -0.1][i], z: 0 });
        },
        // A gust, or a change of mind.
        (a) => { j.rotation.y += Math.sin(a.time * (0.9 + i * 0.3) + i * 2) * 0.3 * a.live * (1 - a.burst) + Math.sin(a.stride * 6 + i) * 0.4 * a.go; },
      ];
    }),
    (a) => {
      tip(base, ease(Math.min(1, a.death * 1.5)) * -Math.PI / 2, 0, 0.4, 0.4);
      base.position.y += a.death * a.live * 2;
    },
    pose(head, { rest: [-0.2], draw: [0, 2], loose: [0.3, -0.5], rise: [0, 1], slam: [0.2, TAU], hit: [-0.4] }), glance(head, { wide: 0.9, jerky: true }),
    eyes(rig, head, [0.17, 0.14, 0.2], { look: 'round', r: 0.11, color: '#ffb640', socket: '#2e1c26', turn: 0.15, tilt: -0.55 }),
  ];
}, { size: 1.05, light: 1.4, rough: 0.85, throws: { tint: '#ffce7a', spark: '#fff0cf', size: 1, trail: 2, mouth: [1.4, 0.7] } });

const HIDE = '#dba566';
const STRAP = '#c23a3e';

/** One of a pair. The other one went on by itself as well, and neither will say who left whom. */
export const lostSandal = creature((rig) => {
  const base = rig.joint();
  const jaw = rig.joint(base, 0, 0.16, -0.72);
  // A left sole, seen from above; z runs to the toes.
  const sole = [[-0.26, -0.72], [-0.34, -0.45], [-0.27, 0], [-0.36, 0.45], [-0.3, 0.82], [-0.06, 1.02], [0.2, 0.96], [0.38, 0.66], [0.36, 0.3], [0.26, -0.1], [0.32, -0.45], [0.24, -0.72], [0, -0.84]];
  const wide = (k) => sole.map(([x, z]) => [x * k, 0.05 + (z - 0.05) * k]);
  rig.put(base, [
    part(slab(wide(1.06), 0.16, 0.03), '#8f5232', { p: [0, 0.09, 0], r: FLAT, ao: 0 }),
    part(plate(wide(0.94), 0.02), '#33121c', { p: [0, 0.185, 0], r: FLAT, ao: 0 }),
    // Cobbler's nails, bent upwards by the road.
    ...sole.slice(2, 10).map(([x, z], i) => part(taper(0.02, 0.09, 0.2 + (i % 2) * 0.06, 0.02, 0.09), '#fff0d2', { p: [x * 0.9, 0.27, z * 0.94] })),
  ]);
  const tongue = rig.joint(base, 0, 0.24, 0);
  rig.put(tongue, [part(slab([[-0.14, -0.4], [0.14, -0.4], [0.17, 0.5], [0, 0.72], [-0.17, 0.5]], 0.08, 0.02), '#e2707a', { r: FLAT, ao: 0 })]);
  const lie = (y) => [0, y, 0.72];
  rig.put(jaw, [
    part(slab(wide(1), 0.13, 0.03), HIDE, { p: lie(0.08), r: FLAT, ao: 0 }),
    // The print of the foot that used to be there.
    ...[[0.02, 0.5, 0.24, 0.2], [0.03, -0.45, 0.19, 0.2]].map(([x, z, w, d]) => part(plate(disc(1, 9).map(([u, v]) => [u * w, v * d]), 0.02), '#a96a3c', { p: [x, 0.155, 0.72 + z], r: FLAT, ao: 0 })),
    ...[[-0.2, 0.84, 0.07], [-0.05, 0.86, 0.05], [0.07, 0.83, 0.045], [0.18, 0.77, 0.04], [0.26, 0.68, 0.035]].map(([x, z, r]) => part(plate(disc(r, 6), 0.02), '#a96a3c', { p: [x, 0.155, 0.72 + z], r: FLAT, ao: 0 })),
    ...sole.slice(3, 9).map(([x, z], i) => part(taper(0.09, 0.02, 0.17, 0.09, 0.02), '#fff0d2', { p: [x * 0.86, -0.06, 0.72 + z * 0.9], r: [0, i, 0] })),
    // The straps still hold the shape of the foot.
    part(tube([[-0.36, 0.1, 1.02], [-0.3, 0.42, 1.08], [0, 0.56, 1.12], [0.3, 0.42, 1.06], [0.38, 0.1, 1.0]], 0.085, { sides: 6, steps: 8, squash: 1.5 }), STRAP),
    part(tube([[-0.28, 0.1, 0.5], [-0.32, 0.52, 0.3], [-0.24, 0.8, 0.12], [0, 0.9, 0.04], [0.24, 0.8, 0.12], [0.32, 0.52, 0.3], [0.28, 0.1, 0.5]], 0.075, { sides: 6, steps: 12, squash: 1.4 }), STRAP),
    part(tube([[0, 0.54, 1.1], [0, 0.72, 0.7], [0, 0.88, 0.1]], 0.07, { sides: 5, steps: 5, squash: 1.3 }), shade(STRAP, 0.85)),
    part(torus(0.13, 0.04, 6), GOLD, { p: [0.34, 0.6, 0.24], r: [0, Math.PI / 2, 0] }),
  ]);
  const end = [rig.joint(jaw, 0.36, 0.58, 0.16)];
  end.push(rig.joint(end[0], 0.06, 0.02, -0.3));
  end.forEach((j) => rig.put(j, [part(taper(0.05, 0.05, 0.32, 0.12, 0.13), STRAP, { p: [0.03, 0, -0.15], r: [-Math.PI / 2, 0, 0.2], ao: 0 })]));
  return [
    hop(rig, { base, far: 1.1, high: 0.34, squash: 0.08, lean: 0.34, rear: 0.16, w: 0.7, d: 1.8, fall: 'none' }),
    // Open, shut.
    pose(jaw, { rest: [-0.34], wind: [-0.75], strike: [0.36, 0, 0, 0, -0.03], crouch: [0.3], fly: [-0.7], draw: [-0.6], guard: [0.3], hit: [-0.4], death: [0.2] }), swing(jaw, [0.06], 3),
    (a) => { jaw.rotation.x -= Math.max(0, Math.sin((a.turns ?? 0) * TAU)) * 0.35 * a.go; },
    pose(tongue, { rest: [-0.12], wind: [-0.25, 0, 0, 0, 0.05, 0.25], strike: [0.1, 0, 0, 0, 0, -0.3], fly: [-0.2, 0, 0, 0, 0.05, 0.3] }),
    trail(end, { sway: [0.15, 0.25, 0], speed: 3, drag: 0.2, whip: [0.5, 0, 0] }),
    // It ends as lost sandals do: sole up.
    (a) => {
      const k = ease(Math.min(1, a.death * 1.5));
      base.rotation.z += k * Math.PI * 0.94;
      base.position.y += Math.sin(k * Math.PI) * 0.6 + k * 0.9;
    },
    eyes(rig, jaw, [0.17, 0.56, 1.2], { look: 'angry', r: 0.12, color: '#ffc23e', socket: '#3a1220', turn: 0.25, tilt: -0.5 }),
  ];
}, { size: 1, light: 1.4, rough: 0.85 });
