import { ease } from '../kit.js';
import {
  FLAT, SIDES, TAU, arm, belly, creature, eyes, glance, grade, hop, ico, inStep, lit, loft, part, plate, pose, rough, swing, taper, torus, tube, turned, twoLegs,
} from './kit.js';

const PEARL = '#fff4ee';
const BLUSH = '#e7a9c4';
const GOLD = '#f0b84e';
const NIGHT = '#2a1838';

/**
 * Everyone in the vault grew a pearl round a secret. This one kept its own and it opened: the pearl looks back. The shell
 * is its eyelid, and it rolls out on a tongue of flesh to see who has come.
 */
export const oysterEye = creature((rig) => {
  const base = rig.joint();
  const HINGE = [0, 0.66, -1.2];
  const lower = rig.joint(base, ...HINGE);
  const upper = rig.joint(base, ...HINGE);
  // One half of an oyster, its hinge at the origin and its lip at z = 2.5, hanging `deep` below: leaves of shell on leaves of shell.
  const edge = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * TAU;
    const wave = 1 + (i % 2 ? 0.055 : -0.045) * (0.4 - Math.cos(a) * -0.6);
    return [Math.sin(a) * 1.5 * wave * (0.82 + 0.18 * -Math.cos(a) * -1), (1 + Math.cos(a) * wave) * 1.25];
  });
  const ring = (k, y, out = 0) => edge.map(([x, z], i) => [x * k * (1 + out), y + (i % 2 ? 0.045 : -0.045) * k, 0.55 + (z - 0.55) * k * (1 + out)]);
  const deep = 0.6;
  const crust = (up) => part(loft([[0.02, -deep], [0.18, -deep], [0.42, -deep * 0.92], [0.46, -deep * 0.8], [0.66, -deep * 0.72], [0.71, -deep * 0.56], [0.86, -deep * 0.46], [0.92, -deep * 0.26], [1, -0.1], [1.0, 0.03], [0.93, 0.05]].map(([k, y]) => ring(k, y)), false), belly('#4f3d74', '#c3a5cf', 0, 2.3), { r: [0, 0, up ? Math.PI : 0], vary: 0.14, ao: up ? 0 : 0.35 });
  // The mirrored scale turns the skin inside out: this is the side the pearl sees.
  const nacre = (up) => part(loft([[0.02, -deep * 0.7], [0.3, -deep * 0.68], [0.55, -deep * 0.58], [0.78, -deep * 0.34], [0.95, 0.045]].map(([k, y]) => ring(k, y)), false), belly(up ? '#ff9ac6' : '#f08fb8', '#fff3e6', 0.2, 1.9), { r: [0, 0, up ? Math.PI : 0], s: [-1, 1, 1], vary: 0.07, ao: 0 });
  const frill = (up) => part(tube(Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * TAU;
    return [Math.sin(a) * 1.16, (up ? -1 : 1) * (0.02 + (i % 2 ? 0.1 : -0.05)), 1.24 + Math.cos(a) * 1.0];
  }), 0.1, { sides: 5, steps: 44, closed: true }), '#8c3f98', { ao: 0 });
  rig.put(lower, [crust(false), nacre(false), frill(false)]);
  rig.put(upper, [
    crust(true), nacre(true), frill(true),
    // What has settled on it since it last went anywhere.
    ...[[0.5, 1.3, 0.2], [0.72, 1.02, 0.15], [-0.62, 1.55, 0.18], [-0.1, 0.8, 0.14]].map(([x, z, r]) => part(turned([[0, r], [r * 1.1, r * 0.62], [r * 0.95, r * 0.4]], 6), '#efe2d0', { p: [x, z > 1 ? 0.42 : 0.52, z] })),
  ]);
  rig.put(base, [part(turned([[-0.62, 0.05], [-0.5, 0.17], [0, 0.23], [0.5, 0.17], [0.62, 0.05]], 7), '#5b3a6e', { p: [0, 0.64, -1.22], r: [0, 0, Math.PI / 2] })]);
  // Smaller secrets.
  rig.put(lower, [[0.92, 1.5, 0.17], [0.74, 1.88, 0.13], [-0.98, 1.36, 0.15], [-0.7, 1.95, 0.19], [-1.0, 0.98, 0.12]].map(([x, z, r], i) => part(ico(r, 1), i % 2 ? '#ffd9e4' : PEARL, { p: [x, -0.16 + r, z] })));

  const R = 0.66;
  const eye = rig.joint(base, 0, 1.02, 0.1);
  const root = rig.joint(lower, 0, -0.3, 0.7);
  rig.span(root, [0, 0, 0], eye, [0, -0.12, -0.2], 0.52, 0.42, '#c85f92', { seg: 8 });
  // Built looking straight up, tilted for good further down.
  const cap = (a0, a1, r) => turned([a1, (a0 + a1) / 2, a0].map((a) => [Math.cos(a) * r, Math.sin(a) * r]), 14);
  rig.put(eye, [
    part(ico(R, 2), grade(BLUSH, PEARL, -0.5, 0.35), { ao: 0, vary: 0.05 }),
    part(cap(0, 0.74, R * 1.02), '#6c2f86', { ao: 0 }),
    part(cap(0, 0.32, R * 1.085), '#12071c', { ao: 0, s: [1, 1, 1] }),
    part(ico(0.075, 0), '#ffffff', { p: [0.17, R * 1.02, -0.17], ao: 0, s: [1, 0.5, 1] }),
  ]);
  rig.shine(eye, [lit(cap(0.3, 0.6, R * 1.05), '#ffc648')]);
  const ease2 = (k, from, till) => ease(Math.min(1, Math.max(0, (k - from) / (till - from))));
  const look = 0.72;
  return [
    hop(rig, { base, w: 1.8, d: 1.8, far: 1.5, high: 0.42, squash: 0.08, pound: 0.4, lean: 0.12, rear: 0.12, fall: 'none' }),
    // It claps itself along, and shuts to a slit before it lets anything out.
    (a) => {
      const t = a.turns - Math.floor(a.turns);
      const clap = a.go * (t < 0.34 ? Math.sin((t / 0.34) * Math.PI) : 0);
      const shut = Math.max(a.tense * 0.86, a.guard, a.hit * 0.5, clap * 0.55, ease2(a.death, 0.35, 0.72));
      const open = 1.62 + a.burst * 0.4 + Math.sin(a.time * 1.3) * 0.05 * a.calm;
      upper.rotation.x -= open * (1 - shut);
      lower.rotation.x += a.tense * -0.05;
      const out = ease2(a.death, 0.02, 0.5);
      eye.position.y += -(a.tense * 0.36 + a.guard * 0.4 + clap * 0.16) + a.burst * 0.42 - out * 0.36 + Math.sin(Math.min(1, a.death * 2) * Math.PI) * 0.5;
      eye.position.z += a.tense * 0.1 + a.burst * 1.25 + out * 1.75 - a.hit * 0.25;
      eye.rotation.x += look + a.tense * 0.3 + a.burst * 0.2 - a.hit * 0.5 + out * (TAU - 0.55);
      eye.rotation.z += out * 0.5;
      root.scale.setScalar(1 - out * 0.6);
    },
    // It looks at one thing after another. You were the last of them.
    (a) => {
      const t = Math.floor(a.time * 1.1);
      eye.rotation.z += Math.sin(t * 2.3) * 0.45 * a.calm;
      eye.rotation.x += Math.sin(t * 1.7) * 0.16 * a.calm;
    },
  ];
}, { size: 1, light: 1.3, rough: 0.5, metal: 0.05, tint: ['#d0709c', 0.08], height: 3, throws: { tint: '#ffd0e6', spark: '#fff4d0', size: 1.15, trail: 2, mouth: [1.4, 1.5] } });

/** A necklace that nobody wears any more. It has been measuring necks. */
export const choker = creature((rig) => {
  const n = 13;
  const r = 0.21;
  const wide = 0.86;
  const base = rig.joint();
  const beads = Array.from({ length: n }, (_, i) => {
    const a = ((i + 1) / (n + 1)) * TAU;
    const big = r * (1 + 0.32 * Math.cos(a) ** 2 * (Math.cos(a) > 0 ? 1 : 0.2));
    const j = rig.joint(base, Math.sin(a) * wide, big, Math.cos(a) * wide);
    rig.put(j, [part(ico(big, 1), grade('#d987ad', PEARL, -big, big * 0.55), { ao: 0, vary: 0.05 })]);
    return { a, big, j };
  });
  // The string between them, with a gold bead on it.
  const string = Array.from({ length: n + 1 }, () => {
    const j = rig.joint(base, 0, r, 0);
    rig.put(j, [part(taper(0.05, 0.05, 1, 0.05, 0.05), GOLD, { r: [Math.PI / 2, 0, 0], ao: 0 }), part(torus(0.12, 0.055, 6), GOLD, { ao: 0 })]);
    return j;
  });
  const clasp = rig.joint(base, 0, 0.3, wide);
  const jaw = rig.joint(clasp, 0, 0.0, -0.16);
  const lip = [[-0.36, 0], [0.36, 0], [0.46, 0.3], [0.28, 0.66], [-0.28, 0.66], [-0.46, 0.3]];
  const half = (y) => loft([[1, 0], [0.92, y * 0.65], [0.5, y]].map(([k, h]) => lip.map(([x, z]) => [x * k, h, (z - 0.2) * k + 0.2])));
  const fangs = (s) => [-0.25, 0.25].map((x) => part(taper(0.02, 0.12, 0.28, 0.02, 0.12), '#fff6e0', { p: [x, s * -0.1, 0.56], r: [s > 0 ? Math.PI : 0, 0, 0], ao: 0 }));
  rig.put(clasp, [part(half(-0.2), '#c78a35', { p: [0, 0, -0.16] }), part(plate(lip.map(([x, z]) => [x * 0.84, z * 0.9 + 0.04]), 0.02), '#7c1f33', { p: [0, 0.015, -0.16], r: FLAT, ao: 0 }), ...fangs(-1)]);
  rig.put(jaw, [
    part(half(0.44), grade('#d08a30', '#ffd987', 0, 0.44)), ...fangs(1),
    // The stone in the lock.
    part(torus(0.17, 0.05, 8), '#fff0c0', { p: [0, 0.45, 0.16], r: [Math.PI / 2, 0, 0] }), part(turned([[0, 0.17], [0.1, 0.15], [0.19, 0.06]], 6), '#d8304c', { p: [0, 0.42, 0.16] }),
  ]);

  const at = [];
  const V = (a, R, lift, tilt, bump) => {
    // A ring that can stand up on its back edge.
    const z = Math.cos(a) * R + R;
    return [Math.sin(a) * R, bump + z * Math.sin(tilt) + lift, z * Math.cos(tilt) - R];
  };
  return [
    (a) => {
      const w = a.stride * 3.2;
      const R = wide * (1 - Math.max(a.wind, a.rise, a.draw) * 0.26 - a.guard * 0.2 + Math.max(a.strike, a.slam, a.loose) * 0.62 + a.hit * 0.12 + Math.sin(w) * 0.05 * a.go);
      const tilt = 0.12 + Math.max(a.wind, a.rise, a.draw) * 1.2 - Math.max(a.strike, a.slam, a.loose) * 0.12 + a.hit * 0.25;
      const broke = a.death;
      const place = (ang, i) => V(ang, R, 0, tilt * (1 - broke), Math.max(0, Math.sin(ang * 2 + w)) * 0.26 * a.go + Math.max(0, Math.sin(ang - a.time * 2.2)) ** 4 * 0.1 * a.calm);
      beads.forEach(({ a: ang, big, j }, i) => {
        const [x, y, z] = place(ang, i);
        // The string goes, and everything it held together goes its own way.
        const fly = ease(Math.min(1, broke * (1.1 + (i % 4) * 0.2)));
        const far = 1 + fly * (0.55 + ((i * 7) % 5) * 0.22);
        const hopUp = Math.abs(Math.sin(fly * Math.PI * (1 + (i % 2)))) * (0.6 - fly * 0.45);
        at[i] = [x, y + big, z];
        j.position.set(x * far + Math.sin(i * 5) * 0.2 * fly, y + big + hopUp * (broke ? 1 : 0), z * far + Math.cos(i * 3) * 0.25 * fly);
        j.rotation.x += w * 0.5;
      });
      const [cx, cy, cz] = place(0, 0);
      clasp.position.set(cx + a.shake, cy + 0.24 - broke * 0.05 + a.rise * 0.12, cz + a.rise * 0.34 + a.slam * 0.1);
      clasp.rotation.x += -0.12 - tilt * 0.12 * a.live + (a.strike + a.slam) * 0.16;
      jaw.rotation.x -= 0.32 + Math.max(a.wind, a.rise, a.draw) * 0.75 - (a.strike + a.slam) * 0.3 + a.hit * 0.3 + a.death * 1.6 + Math.max(0, Math.sin(a.time * 5)) * 0.12 * a.calm;
      const line = [[clasp.position.x + 0.1, clasp.position.y, clasp.position.z - 0.1], ...at, [clasp.position.x - 0.1, clasp.position.y, clasp.position.z - 0.1]];
      string.forEach((j, i) => {
        const [p, q] = [line[i], line[i + 1]];
        const d = p.map((v, k) => q[k] - v);
        const long = Math.hypot(...d);
        j.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
        j.rotation.order = 'YXZ';
        j.rotation.set(-Math.asin(d[1] / long), Math.atan2(d[0], d[2]), 0);
        const k = Math.max(0.001, 1 - broke * 6);
        j.scale.set(k, k, k * long);
      });
    },
    eyes(rig, jaw, [0.2, 0.36, 0.56], { look: 'angry', r: 0.13, color: '#fff2c0', socket: NIGHT, turn: 0.1, tilt: -0.85 }),
  ];
}, { size: 1, light: 1.5, rough: 0.3, metal: 0.15, height: 1 });

const CORAL = '#ee5b34';
const CREAM = '#ffd093';

/** Starfish live on oysters. It takes them one arm at a time, and it takes its time. */
export const safecracker = creature((rig) => {
  const body = rig.joint(null, 0, 0.92, 0);
  const skin = belly(CORAL, CREAM, 0.05, 0.24);
  const back = (list) => list.map(([x, y, z, r]) => part(ico(r, 0), '#ffe6b8', { p: [x, y, z], ao: 0 }));
  rig.put(body, [
    part(ico(0.46, 1), belly(CORAL, CREAM, 0.08, 0.28), { s: [1.05, 1.05, 0.62], ao: 0.1 }),
    ...back([[0, 0, -0.29, 0.1], [0.2, 0.16, -0.22, 0.075], [-0.2, 0.16, -0.22, 0.075], [0.15, -0.2, -0.22, 0.075], [-0.15, -0.2, -0.22, 0.075]]),
    // A grin with too many teeth in it, and the mask of the trade.
    part(plate(Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * Math.PI) * 0.2, -Math.sin((i / 8) * Math.PI) * 0.16]), 0.05), '#6a1f2c', { p: [0, -0.14, 0.27], ao: 0 }),
    ...[-0.12, -0.04, 0.04, 0.12].map((x) => part(taper(0.07, 0.02, 0.08, 0.03, 0.03), '#fffaf0', { p: [x, -0.18, 0.3], ao: 0 })),
    part(torus(0.4, 0.13, 14), NIGHT, { p: [0, 0.1, 0.0], r: [Math.PI / 2, 0, 0], s: [1.13, 0.76, 1.15], ao: 0 }),
    ...SIDES.map((s) => part(taper(0.05, 0.16, 0.36, 0.04, 0.04), NIGHT, { p: [s * 0.13, 0.02, -0.42], r: [0.4, 0, s * 0.5], ao: 0 })),
  ]);
  const limbs = [
    { s: 1, shoulder: [0, 0.2, 0], hand: [0.05, 1.12, -0.06], bend: [-0.05, 0, 0] },
    ...SIDES.map((s) => ({ s, shoulder: [0.24, 0.1, 0], hand: [1.04, 0.42, 0.02], bend: [0, -0.08, 0] })),
  ].map(({ s, shoulder, hand, bend }) => {
    const it = arm(rig, { s, from: body, shoulder, hand, r: [0.3, 0.21, 0.09], color: skin, bend });
    rig.put(it.hand, [part(ico(0.1, 0), CORAL, { ao: 0 }), ...back([[0, 0, -0.09, 0.05]])]);
    rig.put(it.elbow, [part(ico(0.21, 0), skin, { s: [1, 1, 0.8], ao: 0 }), ...back([[0, 0, -0.17, 0.08]])]);
    return it.hand;
  });
  const [crown, left, right] = limbs;
  // Tonight's work, under one arm.
  const loot = rig.joint(left, 0.1, 0.26, 0.05);
  rig.put(loot, [part(ico(0.24, 1), grade(BLUSH, PEARL, -0.2, 0.1), { ao: 0 })]);
  return [
    twoLegs(rig, {
      body, hip: [0.2, -0.22, 0], foot: [0.44, 0.06], leg: [0.28, 0.2, 0.1], color: skin, bend: [0.06, 0.04, 0.1], step: 0.62, lift: 0.22, bob: 0.07, roll: 0.24, rear: 0.35, push: 0.3, sink: 0.25, fall: 'none',
      shoe: (s) => [part(ico(0.13, 0), CORAL, { p: [s * 0.03, 0.09, 0.04], s: [1.1, 0.7, 1.4] })],
    }),
    pose(body, { rest: [-0.36], wind: [0, -0.2], strike: [0.1], rise: [0.1, -1.15, 0, 0, 0.12], slam: [-0.1, 1.5, 0, 0, 0.05], crouch: [0.3, 0, 0, 0, -0.1], fly: [1.15, 0, 0, 0, 0.35], death: [-1.2, 0.5, 0, 0, -0.6] }),
    pose(crown, { wind: [0, 0, 0, 0, 0.05, -0.2], strike: [0, 0, 0, 0, -0.35, 0.5], rise: [0, 0, 0, 0, -0.1, -0.1], slam: [0, 0, 0, 0, 0.1], crouch: [0, 0, 0, 0, -0.35, 0.3], fly: [0, 0, 0, 0, 0.12], hit: [0, 0, 0, 0.2, -0.1, -0.3], guard: [0, 0, 0, 0, -0.5, 0.4], death: [0, 0, 0, 0.1, 0.05] }),
    [left, right].map((h, i) => {
      const s = SIDES[i];
      return [
        // Wide open, and then it closes on whatever is there.
        pose(h, { wind: [0, 0, 0, s * 0.16, 0.4, -0.35], strike: [0, 0, 0, -s * 0.8, -0.35, 0.9], rise: [0, 0, 0, -s * 0.1, -0.2, 0.1], slam: [0, 0, 0, s * 0.3, -0.1], crouch: [0, 0, 0, -s * 0.35, -0.4, 0.35], fly: [0, 0, 0, s * 0.15, 0.1], hit: [0, 0, 0, 0, 0.35, -0.2], guard: [0, 0, 0, -s * 0.75, -0.3, 0.5], death: [0, 0, 0, s * 0.12, -0.05, 0.05] }),
        swing(h, [0, 0, 0, 0, 0.05, 0.03], 1.8, i * 1.5), inStep(h, [0, 0, 0, 0, s * 0.16, 0.1]),
      ];
    }),
    swing(crown, [0, 0, 0, 0.06, 0, 0.03], 1.4), inStep(crown, [0, 0, 0, 0.16]),
    pose(loot, { death: [0, 0, 0, 0.35, -0.1, 0.35] }),
    glance(body, { wide: 0.25, jerky: true }),
    eyes(rig, body, [0.16, 0.12, 0.42], { look: 'angry', r: 0.1, color: '#fff2b0', socket: NIGHT, turn: 0.32, tilt: -0.1 }),
  ];
}, { size: 1.12, light: 1.4, rough: 0.8 });
