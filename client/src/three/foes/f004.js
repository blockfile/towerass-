import { crow } from '../monsters/cellar.js';
import * as wilds from '../monsters/wilds.js';
import { keep } from './keep.js';
import {
  SIDES, TAU, box, creature, cyl, dodeca, eyes, grade, inStep, lerp, lit, march, octa, part, plate, pose, rough, shade, slab, spray, swing, taper, torus, tube,
} from './kit.js';

export const graveCrow = keep(crow);
export const bellcap = keep(wilds.bellcap);

/** The headstones: where each stands, how high and wide it is, its top, its stone, who still looks out of it. */
const GRAVES = [
  { x: 0.08, z: -0.78, h: 2.5, w: 1.04, top: 'round', stone: '#c3cbd4', look: 'angry' },
  { x: -1.0, z: -0.5, h: 1.95, w: 0.86, top: 'shoulders', stone: '#e3d9cf', look: 'slit' },
  { x: 1.12, z: -0.46, h: 1.75, w: 0.84, top: 'round', stone: '#8f96ad' },
  { x: -1.42, z: 0.3, h: 1.2, w: 0.7, top: 'round', stone: '#a7afbe' },
  { x: 0.56, z: 0.24, h: 1.6, w: 0.84, top: 'shoulders', stone: '#e6dccf', look: 'sad' },
  { x: 1.5, z: 0.38, h: 1.05, w: 0.66, top: 'broken', stone: '#d5cdc6' },
  { x: -0.5, z: 0.42, h: 1.38, w: 0.8, top: 'round', stone: '#d2dae0', look: 'round' },
  { x: 0.28, z: 1.0, h: 0.86, w: 0.6, top: 'round', stone: '#99a0b6' },
];

/**
 * Nobody lies here any more. The stones have stood up, and so that none of them has to go alone the ivy holds them
 * together, round the cairn that was piled on the first grave of all. In the end they lie down, one after the other.
 */
export const colossus = creature((rig) => {
  const DEEP = 0.36;
  const MOSS = '#7da53a';
  const base = rig.joint();
  const cairn = rig.joint(base, 0.05, 0, 0);
  cairn.userData.core = true;
  const pile = [[0, 0.43, 0, 0.62, 0.56], [-0.62, 0.36, 0.1, 0.4, 0.7], [0.6, 0.4, 0.02, 0.42, 0.62], [0.1, 0.36, 0.55, 0.42, 0.74], [-0.1, 0.36, -0.55, 0.42, 0.6], [-0.22, 0.72, 0.08, 0.44, 0.78], [0.3, 0.74, -0.05, 0.4, 0.66], [0.02, 1.12, 0.02, 0.36, 0.86]];
  rig.put(cairn, pile.map(([x, y, z, r, k], i) => part(rough(dodeca(r), 0.05, i + 3), shade('#8a84a4', k), { p: [x, y, z], r: [i, i * 2, 0], s: [1, 0.72, 1] })));
  rig.shine(cairn, [[0.02, 1.46, 0.02, 0.2], [0.36, 1.0, 0.3, 0.12], [-0.42, 0.98, 0.34, 0.12], [0.02, 0.66, 0.6, 0.11]].map(([x, y, z, r]) => lit(octa(r), '#ffb04a', { p: [x, y, z], s: [1, 0.8, 1] })));

  const tops = {
    round: (w, h) => Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * Math.PI; return [Math.cos(a) * w, h - w * 0.85 + Math.sin(a) * w * 0.85]; }),
    shoulders: (w, h) => [[w, h - w * 0.95], [w * 0.98, h - w * 0.62], [w * 0.62, h - w * 0.5], [w * 0.5, h - w * 0.2], [w * 0.2, h], [-w * 0.2, h], [-w * 0.5, h - w * 0.2], [-w * 0.62, h - w * 0.5], [-w * 0.98, h - w * 0.62], [-w, h - w * 0.95]],
    broken: (w, h) => [[w, h - w * 0.2], [w * 0.55, h], [w * 0.1, h - w * 0.35], [-w * 0.3, h - w * 0.25], [-w * 0.6, h - w * 0.75], [-w, h - w * 0.8]],
  };
  const stones = GRAVES.map(({ x, z, h, w: wide, top, stone, look }, i) => {
    const j = rig.joint(base, x, 0, z);
    j.rotation.order = 'YXZ';
    const w = wide / 2;
    const crown = tops[top](w, h);
    // The moss sits on the top like a cap that was knitted for it.
    const cap = [...crown.map(([a, b]) => [a * 1.06, b + 0.05]), ...[...crown].reverse().map(([a, b], n) => [a * 0.98, b - 0.13 - (n % 2) * 0.1])];
    const face = DEEP / 2 + 0.005;
    const ink = shade(stone, 0.42);
    const line = (y, wd, off = 0) => part(box(wd, 0.05, 0.03), ink, { p: [off, y, face], ao: 0 });
    const eye = h - w * 1.02;
    rig.put(j, [
      part(rough(slab([[-w, 0], [w, 0], ...crown], DEEP, 0.045), 0.012, i + 1), grade(shade(stone, 0.62), stone, 0, h * 0.6)),
      ...(i % 3 === 2 && top !== 'broken' ? [] : [part(slab(cap, DEEP + 0.1, 0.03), i % 2 ? shade(MOSS, 0.82) : MOSS)]),
      ...[0, 1, 2].slice(0, h > 1.2 ? 3 : 2).map((n) => line((look ? eye - 0.36 : eye - 0.06) - n * 0.16, w * [1.25, 0.95, 0.6][n], [0, -0.05 * w, -0.15 * w][n])),
      ...(look ? [] : [part(torus(w * 0.28, 0.03, 9), ink, { p: [0, eye + 0.2, face], ao: 0 })]),
      // Clods it took along.
      ...SIDES.map((s) => part(rough(dodeca(0.2), 0.04, i * 2 + s), '#5e6a34', { p: [s * w * 0.85, 0.07, 0.06 * s], s: [1.2, 0.5, 1.2] })),
    ]);
    return { j, x, z, h, w, eye, face, look, way: Math.atan2(x, z || 0.01) };
  });
  // The ivy, from shoulder to shoulder. It gives, and never lets go.
  [[0, 1], [1, 3], [0, 2], [2, 5], [1, 6], [6, 4], [4, 5], [6, 7], [3, 6], [0, 4]].forEach(([p, q], i) => {
    const [a, b] = [stones[p], stones[q]];
    const side = Math.sign(b.x - a.x) || 1;
    rig.span(a.j, [side * a.w * 0.8, Math.min(a.h, b.h) * 0.62, 0.16], b.j, [-side * b.w * 0.8, Math.min(a.h, b.h) * 0.5, 0.18], 0.05, 0.05, '#4f7a35', { seg: 4 });
    for (const [o, x] of [[a, side], [b, -side]]) rig.put(o.j, [part(plate([[0, 0.17], [0.13, 0.04], [0.07, -0.14], [0, -0.1], [-0.07, -0.14], [-0.13, 0.04]], 0.05), i % 2 ? '#8cbf48' : '#69a03e', { p: [x * o.w * 0.72, Math.min(a.h, b.h) * 0.56, o.face + 0.03], r: [-0.3, x * 0.4, i] })]);
  });

  const n = stones.length;
  const STEP = 0.55;
  return [
    (a) => {
      a.turns = a.stride / (STEP * 2);
      a.sway = Math.sin(a.turns * TAU) * a.go;
      base.position.x += a.shake * 1.5;
      base.position.z += (a.strike * 0.35 - a.wind * 0.3 - a.hit * 0.15) + a.fly * 0.2;
      base.rotation.y += -a.wind * 0.55 + a.strike * 0.75;
    },
    stones.map(({ j, x, z, h, look, way }, i) => (a) => {
      // Each has its own foot to stand on: over one corner, over the other, never all of them at once.
      const beat = a.turns * TAU + i * 2.4;
      const up = Math.max(0, Math.sin(beat)) * a.go;
      j.position.y += up * 0.16 + Math.sin(a.time * 1.6 + i * 2) * 0.012 * a.live;
      j.position.z += Math.cos(beat) * STEP * 0.32 * a.go;
      j.rotation.z += Math.cos(beat) * 0.12 * a.go + (((i * 0.618) % 1) - 0.5) * 0.2;
      const lean = -0.2 - (i % 3) * 0.04;
      // A crown: up in the air and apart. Then down, outwards, all round.
      const out = Math.max(a.rise, a.draw * 0.35);
      const far = Math.hypot(x, z) || 1;
      const [ox, oz] = [x / far, z / far];
      const down = a.slam;
      const front = Math.abs(way) < Math.PI / 2;
      const turn = front ? way : way - Math.sign(way) * Math.PI;
      const flat = (front ? 1 : -1) * 1.42;
      j.position.x += ox * (out * 0.55 + down * 0.35 - a.draw * 0.45 + a.loose * 0.35 + a.hit * 0.12);
      j.position.z += oz * (out * 0.5 + down * 0.35 - a.draw * 0.4 + a.loose * 0.3 + a.hit * 0.12);
      j.position.y += a.rise * (1.0 + (i % 3) * 0.16) + a.loose * 0.3 * (i % 2 ? 1.6 : 0.6) + a.draw * 0.06 - a.guard * 0.04 + a.slam * 0.06;
      j.rotation.y += turn * (down * 0.95 + a.rise * 0.35) + (ox * 0.1) * a.live;
      const nod = lean * a.live * (1 - down) - a.wind * 0.22 + a.strike * 0.62 * (z < 0 ? 1.25 : 0.8) + flat * down + (front ? 0.12 : -0.3) * a.rise - a.draw * 0.12 + a.loose * 0.25 - a.hit * 0.2 + a.guard * 0.12;
      // The last thing they do is what they were made for.
      const fallen = Math.min(1, Math.max(0, (a.death * 1.45 - (i / n) * 0.62) / 0.42));
      const drop = fallen < 0.8 ? (fallen / 0.8) ** 2.4 : 1 - Math.sin(((fallen - 0.8) / 0.2) * Math.PI) * 0.05;
      j.rotation.x += nod - drop * 1.5;
      j.rotation.y += drop * (i % 2 ? 0.22 : -0.2);
      j.position.x += x * 0.38 * drop;
      j.position.z += (z * 0.5 + h * 0.34) * drop;
      j.position.y += Math.abs(Math.sin(j.rotation.x)) * DEEP * 0.5;
      if (look && a.death) j.rotation.z *= 1 - drop;
    }),
    (a) => {
      cairn.scale.setScalar(1 - a.death * 0.2);
      cairn.scale.y *= lerp(1, 0.32, a.death) + a.rise * 0.25 - a.slam * 0.12;
    },
    stones.filter((o) => o.look).map(({ j, w, eye, face, look }) => eyes(rig, j, [w * 0.42, eye, face + 0.01], { look, r: w * 0.25, color: '#ffb84a', socket: '#33283c', turn: 0, tilt: 0 })),
  ];
}, { size: 1.04, light: 1.4, rough: 0.95, height: 2.9 });

const SAND = '#e2c795';

/**
 * The gate of the court fell down long ago and keeps getting up. Its stones only hold together by habit: to strike, it
 * lets go of all of them at once.
 */
export const golem = creature((rig) => {
  const base = rig.joint();
  // Some of it is older than the rest, and darker.
  const worn = (k) => grade(shade(k < 0.8 ? '#a5785e' : SAND, 0.55 * k), shade(k < 0.8 ? '#a5785e' : SAND, k), -0.25, 0.3);
  const at = (x, y, r = 0) => ({ p: [x, y, 0], r: [0, 0, r] });
  /** Every stone: where it stands, and what it is, built round its own middle. */
  const stones = [];
  const stone = (x, y, high, parts) => stones.push({ x, y, high, parts });

  // The right pillar still is one. The left one is what lay about.
  stone(0.66, 0.13, 0.13, [part(rough(taper(0.5, 0.66, 0.26, 0.52, 0.68), 0.02, 3), worn(0.79))]);
  stone(0.66, 0.44, 0.2, [part(cyl(0.21, 0.24, 0.38, 8), worn(1.08)), part(torus(0.24, 0.05, 8), worn(1.08), { p: [0, -0.15, 0], r: [Math.PI / 2, 0, 0] })]);
  stone(0.67, 0.79, 0.18, [part(cyl(0.2, 0.21, 0.34, 8), worn(0.88))]);
  stone(0.66, 1.05, 0.11, [part(rough(taper(0.66, 0.46, 0.22, 0.64, 0.48), 0.015, 5), worn(1.12))]);
  stone(-0.68, 0.2, 0.2, [part(rough(dodeca(0.34), 0.05, 8), worn(0.6), { s: [1, 0.68, 1] })]);
  stone(-0.62, 0.55, 0.18, [part(rough(taper(0.44, 0.54, 0.34, 0.5, 0.46), 0.05, 11), worn(0.95))]);
  stone(-0.72, 0.86, 0.17, [part(rough(dodeca(0.28), 0.05, 6), worn(0.66), { s: [1.1, 0.66, 1] })]);
  const wedge = (a, k, seed) => {
    const [r, y] = [0.68, 1.16];
    stone(Math.sin(a) * r, y + Math.cos(a) * r, 0.2, [part(rough(taper(0.58, 0.36, 0.44, 0.6, 0.6), 0.03, seed), worn(k), { r: [0, 0, -a] })]);
  };
  wedge(-1.38, 1.1, 21);
  wedge(-0.72, 0.78, 22);
  wedge(0.72, 0.96, 24);
  wedge(1.32, 0.68, 25);

  const joints = stones.map(({ x, y, parts }) => {
    const j = rig.joint(base, x, y, 0);
    rig.put(j, parts);
    return j;
  });
  // What grew on the shoulder meanwhile.
  rig.put(joints[8], [
    ...[-0.5, 0, 0.45].map((a, i) => part(tube([[a * 0.12, 0.12, 0], [a * 0.3, 0.34, 0.03], [a * 0.62, 0.52 - (i % 2) * 0.08, 0.08]], (t) => 0.04 * (1 - t * 0.6), { sides: 4, steps: 3 }), '#6f8a3a', { r: [0, 0, 0.6] })),
    ...[[-0.52, 0.28, 0.05], [-0.24, 0.52, 0.02]].map(([x, y, z]) => part(dodeca(0.12), '#d8402f', { p: [x, y, z], s: [1, 0.6, 1] })),
  ]);

  // The keystone, which decides things.
  const key = rig.joint(base, 0, 1.93, 0.02);
  rig.put(key, [
    part(rough(taper(0.7, 0.4, 0.66, 0.42, 0.86), 0.025, 31), worn(1.1)),
    part(rough(taper(0.6, 0.76, 0.13, 0.32, 0.36), 0.015, 32), shade(SAND, 0.72), { p: [0, 0.12, 0.28], r: [-0.35, 0, 0] }),
    part(plate([[-0.17, 0.05], [-0.05, 0.01], [0.04, 0.05], [0.17, -0.01], [0.05, -0.05], [-0.06, -0.03]], 0.04), '#4a2c26', { p: [0, -0.2, 0.42], r: [-0.3, 0, 0], ao: 0 }),
  ]);
  const rune = [[0, 0.16], [0.07, 0.02], [0.02, 0.02], [0.04, -0.16], [-0.07, 0], [-0.015, 0]];
  rig.shine(key, [lit(plate(rune, 0.03), '#9fe8d8', { p: [0, 0.345, 0], r: [-Math.PI / 2, 0, 0] })]);

  const n = joints.length;
  const chips = Array.from({ length: 10 }, (_, i) => part(rough(dodeca(0.09 + (i % 3) * 0.03), 0.02, i), i % 2 ? SAND : shade(SAND, 0.65), { p: [Math.sin(i * 2.4) * (0.9 + (i % 3) * 0.4), (i % 4) * 0.12, Math.cos(i * 2.4) * (0.9 + (i % 3) * 0.4)] }));
  return [
    march(rig, { base, w: 1.9, d: 0.66, step: 0.62, rock: 0.17, turn: 0.34, bow: 0.06, jump: 0.3, fall: 'none' }),
    joints.map((j, i) => {
      const { x, y, high } = stones[i];
      // Up and apart, and down in a ring; in the end where they fall.
      const a = (i / n) * Math.PI * 2 + 0.4;
      const far = i % 2 ? 1.5 : 1.1;
      const spin = Math.sin(i * 5.1);
      const heap = [Math.sin(i * 2.4) * (0.35 + (i % 4) * 0.2), Math.max(high, 0.24) + (i % 3 === 0 ? 0.24 : 0), Math.cos(i * 2.4) * (0.3 + (i % 4) * 0.17)];
      return [
        pose(j, {
          rise: [spin * 0.5, i * 0.12, spin * 0.6, x * 0.75, 0.5 + y * 0.35, Math.cos(i * 2.6) * 0.42],
          slam: [spin * 0.3, i * 0.5, i % 3 ? 0.2 : 1.45, Math.sin(a) * far - x, Math.max(high, 0.26) + 0.1 - y, Math.cos(a) * far * 0.95],
          hit: [0, 0, spin * 0.16, x * 0.14, 0.04, spin * 0.12],
          guard: [0, 0, 0, -x * 0.12, -y * 0.05, 0],
          death: [spin, i, 1.2 + spin, heap[0] - x, heap[1] - y, heap[2]],
        }),
        swing(j, [0, 0, 0.02, 0, 0.008], 1.7, y * 2), inStep(j, [0, 0, spin * 0.09], { twice: true, lag: y * 1.4 }),
      ];
    }),
    pose(key, { rise: [-0.2, 0, 0, 0, 0.95, 0.1], slam: [-0.2, 0.2, 0.1, 0, -1.38, 0.35], hit: [-0.2, 0, 0, 0, 0.12, -0.06], death: [-0.5, 0.5, 0.35, 0.12, -1.42, 0.62] }), inStep(key, [0.04, 0, 0.12], { lag: 0.7 }), swing(key, [0.02, 0, 0, 0, 0.015], 1.7),
    eyes(rig, key, [0.155, 0.0, 0.42], { look: 'angry', r: 0.095, color: '#9fe8d8', socket: '#4a2c26', turn: 0.12, tilt: -0.34 }),
    spray(rig, chips, { at: [0, 0.2, 0], to: [0, 0.25, 0], heavy: true }),
  ];
}, { size: 1.06, light: 1.5, rough: 0.95 });
