/**
 * The eight regions. Each builder receives a Site, the floor number, and i (0-based position inside the region).
 * Lists of different lengths are stepped by i, so neighbouring floors never share the same combination,
 * and special floors get a landmark of their own.
 */
import * as THREE from 'three';
import { INLAY, PAVING, Prop, R, TAU, arch, banner, brazier, color, column, crystal, fallenColumn, gateRing, greatsword, headroom, island, mix, obelisk, ribs, shade, skull, stairs, statue, tentacle, throne, tree } from './arenaKit.js';
import { box, clamp, cone, cyl, ico, lerp, octa, rough, smoothstep, taper, torus } from './kit.js';
import { curve, lightShaft, limb, taperRadii } from './sky.js';

const by = (i, list) => list[i % list.length];
const P = () => new Prop();

/** Columns around the edge; those in front are broken stumps. */
function colonnade(s, { n = 16, r = 14, h = 5, rad = 0.5, tint, ruin = 0.25, band, sides = 8, gate = 0.42 }) {
  s.around(n, r, (x, z, ry) => {
    const room = headroom(z);
    const broken = room < h || s.rand() < ruin;
    const hh = Math.min(broken ? h * s.range(0.3, 0.75) : h, room);
    s.put(column(s, { h: hh, r: rad, tint: shade(tint, s.range(0.92, 1.08)), broken, cap: !broken, band, sides }), { at: [x, 0, z], ry });
  }, { jitter: 0, gate });
}
/** The same prop on both flanks: angles in radians from the gate. */
function flank(s, angles, r, make, k = 1, y = 0) {
  for (const a of angles) for (const side of [-1, 1]) {
    const [x, z] = s.at(a * side, r);
    s.put(make(side, a), { at: [x, y, z], ry: -a * side, k });
  }
}
const banded = (tint, accent, from, to) => (x, z) => {
  const r = Math.hypot(x, z);
  return r > from && r < to ? accent : tint;
};
/** Ribs, keel and a leaning mast. */
function wreck(s, timber, glow) {
  const hull = P();
  for (let k = 0; k < 8; k++) for (const side of [-1, 1]) hull.add(limb(curve([[0, 0, k * 0.95], [side * 1.5 * Math.sin(((k + 1.4) / 9.4) * Math.PI), 0.5, k * 0.95], [side * 2 * Math.sin(((k + 1.4) / 9.4) * Math.PI), 2.4 + s.range(-0.5, 0.2), k * 0.95]], 5), taperRadii(5, 0.16, 0.09), { seg: 4 }), timber, { ao: 0.3 });
  for (const side of [-1, 1]) for (const y of [0.7, 1.3, 1.9]) hull.add(limb(curve([[side * 0.3, y, -0.8], [side * 1.85, y, 2.8], [side * 0.5, y, 7.6]], 7), taperRadii(7, 0.11, 0.11), { seg: 4 }), shade(timber, 0.8), { ao: 0 });
  hull.add(limb([[0, 0, -1], [0, -0.1, 4], [0, 0.2, 8]], [0.2, 0.22, 0.2]), shade(timber, 0.8)).add(cyl(0.12, 0.2, 7, 6), timber, { p: [0.4, 3, 3.4], r: [0.1, 0, -0.35] }).lit(octa(0.2), glow, 1.6, { p: [0, 1.4, 5.4] });
  return hull;
}
const chain = (p, a, b, tint, sag = 0.6) => {
  const pts = curve([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], 9);
  pts.slice(0, -1).forEach((q, i) => {
    const n = pts[i + 1];
    const l = Math.hypot(n[0] - q[0], n[1] - q[1], n[2] - q[2]);
    p.add(box(l * 0.92, 0.09, i % 2 ? 0.2 : 0.07), tint, { p: [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2, (q[2] + n[2]) / 2], r: [0, -Math.atan2(n[2] - q[2], n[0] - q[0]), Math.asin((n[1] - q[1]) / l)], ao: 0 });
  });
};

// ======================================================================== 1-5
const HALLS = [
  { stone: '#64527c', accent: '#b88b92', wall: '#584a70', haze: '#2a1f3e', key: '#ffc48e', lamp: '#ff9a4c' },
  { stone: '#3a5f68', accent: '#6fb0a8', wall: '#40506a', haze: '#122a3a', key: '#ffe0b8', lamp: '#ffa352' },
  { stone: '#526273', accent: '#80909c', wall: '#4c5566', haze: '#1b2440', key: '#e6dcff', lamp: '#f2dcae' },
  { stone: '#6a6a58', accent: '#a3a582', wall: '#5e5c48', haze: '#2a2a44', key: '#ffcf8c', lamp: '#a4e2f2' },
  { stone: '#565b6e', accent: '#8890a8', wall: '#4c5064', haze: '#181a38', key: '#e2e4ff', lamp: '#62b4ff' },
];
/** Half the width of the way that leads in from the gate of the first floor. */
const WAY = 2.5;
function entrance(s, floor, i) {
  const c = HALLS[i];
  s.flameColor = c.lamp;
  s.haze(c.haze, 20, 46);
  s.sky({ zenith: '#1d1538', mid: '#4a2f5e', horizon: '#b0607a', ground: c.haze, glow: '#ff9a62', sun: [0.1, 0.05, -1] });
  s.light({ hemi: ['#c8bee8', '#4a3b46', 1.35], key: [c.key, 2.7], rim: ['#7fc6d8', 1.1] });
  const plain = banded(c.stone, mix(c.stone, c.accent, 0.35), 9.2, 10.6);
  const tint = {
    // The way in is paved lighter; the ring around the star lies in the dark.
    1: (x, z) => (Math.abs(x) < WAY && z < -5.4 ? mix(c.stone, '#b8a4bc', 0.34) : shade(c.stone, 1.14 - 0.5 * smoothstep(Math.hypot(x, z), 7.8, 11))),
    // Laid in two tones, like a drill floor.
    3: (x, z) => shade(plain(x, z), [Math.round((x + z) / 1.6 / Math.SQRT2 - 0.5), Math.round((z - x) / 1.6 / Math.SQRT2 - 0.5)].reduce((a, b) => a + b) % 2 ? 0.86 : 1.18),
    4: (x, z) => color(plain(x, z)).lerp(color('#3c6e54'), 0.85 * smoothstep(s.stain(x * 1.2, z * 1.2) + 0.25 * smoothstep(Math.hypot(x, z), 4, 11), 0.35, 0.8)),
  }[floor] ?? plain;
  const beds = [
    // Stones that cross the edge of the way in are cut there.
    () => PAVING.courses(s.rand, { width: 1.32, length: [1.5, 2.8] }).flatMap((p) => {
      const [[a, z], [b], [, y]] = p;
      const at = [a, ...[-WAY, WAY].filter((x) => z < -6 && x > a + 0.1 && x < b - 0.1), b];
      return at.slice(1).map((x, k) => [[at[k], z], [x, z], [x, y], [at[k], y]]);
    }),
    () => PAVING.rings(s.rand, { width: 1.55, size: 2.1 }),
    () => PAVING.grid(s.rand, { size: 1.6, angle: Math.PI / 4 }),
    () => PAVING.flags(s.rand, { size: 1.7 }),
    () => PAVING.rings(s.rand, { width: 1.1, size: 1.5 }),
  ];
  s.pave(beds[i](), { tint, skip: i === 2 ? 0 : 0.05 });
  s.lamp(c.key, floor === 3 ? 28 : 46, 13, [0, 5.5, -2]);
  const inlay = { tint: mix(c.stone, c.accent, 0.55), missing: 0.24 };
  [
    () => {
      s.inlay(INLAY.compass(s, 8, 6.6), { ...inlay, strength: 0.8 });
      s.inlay({ lines: [-1, 1].map((x) => ({ pts: [[x * (WAY + 0.2), -11.3], [x * (WAY + 0.2), -6.8]], w: 0.16 })) }, { ...inlay, missing: 0.05 });
    },
    () => s.inlay(INLAY.key(s, 8), inlay),
    () => s.inlay(INLAY.rings(s, [5, 5.5, 11]), inlay),
    () => s.inlay(INLAY.rose(s, 6, 7), { ...inlay, missing: 0.1, strength: 0.8 }),
    () => s.inlay(INLAY.rays(s, 24), inlay),
  ][i]();
  s.cracks(5 + i, {});
  if (floor !== 3) s.kerb({ tint: shade(c.wall, 1.05), gate: 0.42, missing: floor === 2 ? 0.3 : 0 });

  // The ground beyond the kerb.
  if (floor === 3) {
    s.kerb({ tint: shade(c.wall, 1.1), h: 0.16, missing: 0.12 });
    s.cliff({ tint: c.wall, depth: 3, spread: 1.02 });
    s.water({ y: -0.42, tint: '#162a3e', crest: '#3a6478', wave: 0.13 });
  } else if (floor === 2) {
    // The floor is an island: a step down, then still water that carries its own light.
    s.kerb({ tint: '#2f5560', r: 12.62, w: 0.95, h: -0.14, size: 1.9 });
    s.water({ y: -0.3, tint: '#0b3f48', crest: '#2f9a94', wave: 0.05, inner: 12.4, reach: 24, near: 20, rough: 0.55 });
    // It laps over the rim.
    const n = 90;
    const shore = Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU; return s.at(a, 11.3 - 0.9 * Math.max(0, Math.sin(a * 5 + 1) * Math.sin(a * 3 + 2.2)) + 0.3 * Math.sin(a * 11) - s.range(0, 0.1)); });
    s.shallows(shore.map((p, k) => [p, s.at((k / n) * TAU, 12.08), s.at(((k + 1) / n) * TAU, 12.08), shore[(k + 1) % n]]), { tint: '#0a4652', opacity: 0.66 });
    s.ribbon([...shore, shore[0]], 0.05, 0.05, (x, z) => mix('#2c6a70', '#4a8c8c', s.wear(x, z)), 0.017);
  } else {
    s.terrain({ inner: 11.6, tint: () => shade(c.wall, 0.62), height: (x, z, r) => -0.06 + 0.12 * Math.sin(x * 2) * Math.cos(z * 2) - (r > 22 ? 0.4 : 0), step: 1.3 });
  }

  const wall = (h, gap = 0, tint = c.wall) => s.ringWall({ tint, r: { 2: 16.6, 3: 17 }[floor] ?? 14.4, top: (a) => h * (0.72 + 0.28 * Math.sin(a * 5 + i * 2) * Math.cos(a * 3.1)) * (gap && Math.abs(Math.sin(a * 2.5 + 1)) < gap ? 0.25 : 1), gate: 0.27, moss: '#4f6b4e' });

  if (floor === 1) {
    wall(5.2, 0.3);
    const g = arch(s, { w: 6.4, h: 6, depth: 1.9, pier: 1.7, tint: c.wall, style: 'pointed', trim: c.accent });
    for (const side of [-1, 1]) {
      const leaf = P();
      for (let k = 0; k < 4; k++) leaf.add(box(0.74, 6.6 + k * 0.7, 0.28), shade('#4e403f', s.range(0.8, 1.15)), { p: [side * (-0.4 - k * 0.77), (6.6 + k * 0.7) / 2, 0] });
      for (const y of [1.3, 3.4, 5.4]) leaf.add(box(3, 0.24, 0.4), '#3d3a4c', { p: [side * -1.55, y, 0] });
      leaf.add(torus(0.34, 0.07, 8), '#8f8698', { p: [side * -2.7, 2.9, 0.3] });
      g.merge(leaf, { at: [side * 3.2, 0, 0.3], ry: side * -1.05 });
    }
    for (let k = 0; k < 9; k++) g.lit(box(6.4, 1, 0.1), mix('#8a5468', '#3a2c5e', k / 8), 0.7 - k * 0.04, { p: [0, 0.5 + k * 0.95, -2.6] });
    s.put(g, { at: [0, 0, -14.1] });
    s.lamp('#ff9a78', 12, 9, [0, 3.2, -15.2]);
    // Fire on both sides of the way in, and again where the walls come round.
    flank(s, [0.45, 1.08], 13.35, () => P().add(box(1.5, 0.3, 1.5), shade(c.wall, 0.9), { p: [0, 0.15, 0] }).add(box(1.1, 0.4, 1.1), shade(c.wall, 1.2), { p: [0, 0.5, 0] }).merge(brazier(s, { h: 0.6, size: 1.35 }), { at: [0, 0.65, 0], k: 1.35 }));
    for (const x of [-1, 1]) s.lamp(c.lamp, 46, 9, [x * 11, 2.8, -5.6]);
    flank(s, [0.76, 1.42], 13.6, () => column(s, { h: 5.2, r: 0.55, tint: c.stone }));
    flank(s, [0.92, 1.25], 13.85, () => banner(s, { w: 1.5, h: 4, tint: '#3f4494', emblem: '#e0b888' }), 1, 4.8);
  }
  if (floor === 2) {
    // The water lights the wall from below.
    wall(6.4, 0, (a, y) => mix(c.wall, '#2f8f8c', (1 - smoothstep(y, 0, 3.4)) * smoothstep(Math.cos(a), -0.3, 0.2)));
    const g = arch(s, { w: 5.4, h: 5.6, depth: 2, pier: 1.8, tint: c.wall, trim: c.accent });
    for (let x = -2.4; x <= 2.41; x += 0.6) g.add(box(0.16, 6.4, 0.16), '#3c3a4e', { p: [x, 6.6, 0] }).add(cone(0.14, 0.44, 4), '#5a5870', { p: [x, 3.2, 0], r: [Math.PI, 0, 0] });
    for (let y = 4; y < 9; y += 0.9) g.add(box(5.2, 0.14, 0.22), '#3c3a4e', { p: [0, y, 0] });
    for (const x of [-1, 1]) chain(g, [x * 2.4, 6.2, 1.1], [x * 6.6, 7, 1.1], '#6e6a80', 0.9);
    s.put(g, { at: [0, 0, -16.6] });
    // Slabs lead through the water to the gate.
    for (let k = 0; k < 5; k++) s.all.add(box(s.range(3.8, 4.4), 0.4, 0.84), shade('#4a6c76', s.range(0.88, 1.1)), { p: [s.range(-0.15, 0.15), -0.24 - s.rand() * 0.06, -13 - k * 0.92], r: [0, s.range(-0.04, 0.04), 0], ao: 0.3 });
    flank(s, [0.42, 0.78], 16, () => banner(s, { w: 1.5, h: 4, tint: '#5a2b45', emblem: '#9a8a90' }), 1, 5.7);
    // Pillars that once carried a roof stand in the water. What still runs in, runs in between them.
    flank(s, [0.52, 0.86, 1.2, 1.56], 14.6, () => column(s, { h: 6.4, r: 0.55, tint: '#4a6474', band: '#6fb0a8' }), 1, -0.5);
    flank(s, [1.03], 13.75, () => P().add(box(1.1, 0.9, 1.1), '#3c5a68', { p: [0, 0.05, 0] }).add(box(1.3, 0.2, 1.3), '#5f8c90', { p: [0, 0.55, 0] }).merge(brazier(s, { h: 0.7, size: 1.35 }), { at: [0, 0.6, 0] }));
    const mouths = [-1.03, -0.69, 0.69, 1.03].map((a) => s.at(a, 15.95));
    for (const [x, z] of mouths) s.all.add(cyl(0.5, 0.5, 0.7, 8), '#26343f', { p: [x, 3, z], r: [Math.PI / 2, 0, 0] });
    s.pour(mouths.map(([x, z]) => [x * 0.985, 3, z * 0.985]), -0.3);
    s.ripples([...mouths.flatMap(([x, z]) => [[x * 0.98, -0.24, z * 0.98, 1.5], [x * 0.96, -0.24, z * 0.96, 2.2]]), ...[-1.3, -0.5, 0.45, 1.25].map((a) => { const [x, z] = s.at(a, 13.7); return [x, -0.24, z, 0.9]; })]);
    // The garrison's racks stand where they were left.
    flank(s, [1.38], 15.8, () => {
      const p = P().add(box(2, 0.12, 0.4), '#4b3a3a', { p: [0, 1.2, 0] }).add(box(2, 0.12, 0.4), '#4b3a3a', { p: [0, 0.35, 0] });
      for (const x of [-0.75, -0.25, 0.25, 0.75]) p.add(cyl(0.05, 0.05, 3.2, 5), '#6a5348', { p: [x, 1.6, 0.05], r: [-0.12, 0, 0] }).add(taper(0.02, 0.26, 0.5, 0.02, 0.05), '#a9aab8', { p: [x, 3.4, -0.15] });
      return p;
    });
    s.lamp(c.lamp, 16, 9, [0, 3, -13.2]);
    s.lamp('#4fd0c0', 30, 14, [0, 1, -15]);
  }
  if (floor === 3) {
    wall(5, 0.45);
    s.put(arch(s, { w: 5.4, h: 4, tint: c.wall, keep: [0, 0.62], trim: c.accent }), { at: [0, -0.5, -15.2] });
    s.put(stairs(s, { w: 5, n: 4, rise: -0.12, tint: c.wall }), { at: [0, 0, -12.6] });
    s.around(11, [13.8, 15.4], (x, z, ry, a, k) => {
      const p = P();
      const tilt = s.range(-0.12, 0.12);
      if (k % 3 === 2) for (let b = 0; b < 3; b++) p.add(cyl(0.42, 0.42, 0.95, 8), '#6a4d3e', { p: [b * 0.95 - 0.9, 0.1, s.range(-0.3, 0.3)], r: [b ? 1.5 : 0.1, 0, b] }).add(cyl(0.45, 0.45, 0.1, 8), '#3d3a4c', { p: [b * 0.95 - 0.9, 0.1, 0], r: [b ? 1.5 : 0.1, 0, b] });
      else {
        for (const y of [0.35, 1.35]) if (y < headroom(z)) p.add(box(2.1, 0.12, 0.95), '#5e463c', { p: [0, y, 0], r: [0, 0, tilt] }).add(box(1.9, 0.14, 0.85), '#7f86a0', { p: [0.05, y + 0.12, 0], r: [0, 0, tilt] });
        for (const x of [-1, 1]) for (const q of [-0.4, 0.4]) p.add(box(0.12, Math.min(2.2, headroom(z) + 0.6), 0.12), '#4d3930', { p: [x, 0.4, q] });
      }
      s.put(p, { at: [x, -0.3, z], ry: ry + s.range(-0.3, 0.3) });
    }, { near: true });
    for (const x of [-1, 1]) s.lamp('#ffd9a4', 16, 8, [x * 11.4, 2.6, -5.8]);
    s.ripples([-1.35, -0.85, -0.6, 0.62, 0.95, 1.3].map((a, k) => { const [x, z] = s.at(a, 14.2 + (k % 3) * 0.8); return [x, -0.3, z, 1 + (k % 2) * 0.6]; }), { tint: '#8fc4e8', power: 0.4 });
    flank(s, [0.42, 1.12], 13, () => {
      const p = P().add(cyl(0.08, 0.12, 3.4, 5), '#3f3a50', { p: [0, 1.3, 0] }).add(box(1, 0.1, 0.1), '#3f3a50', { p: [0.4, 2.95, 0] }).add(cone(0.32, 0.26, 6), '#5a556e', { p: [0.8, 2.75, 0] });
      return p.lit(octa(0.2), c.lamp, 1.7, { p: [0.8, 2.45, 0] });
    });
    s.motes({ count: 60, area: [15, 2, 15], center: [0, 1.5, -3], color: '#cfe6ff', power: 0.8, size: 0.07, rise: 0.05 });
  }
  if (floor === 4) {
    // The giant leans on the wall: where its hands lie there is no wall left.
    s.ringWall({ tint: c.wall, r: 14.4, top: (a) => (Math.abs(Math.abs(a) - 1.04) < 0.2 ? 0 : 2.6 * (0.72 + 0.28 * Math.sin(a * 5 + i * 2) * Math.cos(a * 3.1)) * (Math.abs(Math.sin(a * 2.5 + 1)) < 0.55 ? 0.25 : 1)), gate: 0.44, moss: '#4f6b4e' });
    s.tufts(90, [12.5, 17], ['#4d6650', '#5c7358', '#66705a']);
    s.around(15, [13.2, 16.5], (x, z) => {
      const n = headroom(z) > 2 ? 5 : 2;
      let y = 0;
      for (let k = 0; k < n; k++) {
        const w = 0.85 - k * 0.13;
        s.all.add(rough(ico(1), 0.16, k + 3), shade(c.stone, s.range(0.85, 1.15)), { p: [x + s.range(-0.08, 0.08), y + w * 0.36, z], s: [w * 1.1, w * 0.46, w] });
        y += w * 0.72;
      }
    });
    // The colossus itself: both hands on the rim of the court, its face where a gate would be, looking in.
    const skin = '#97958c';
    const mossy = (k, from) => (x, y, z) => (y > from && Math.sin(x * 2.3 + z * 1.7) > -0.35 ? color('#4f7a4c') : shade(skin, k));
    for (const side of [-1, 1]) {
      const hand = P().add(rough(taper(2.4, 2.6, 1.1, 1.7, 2.1), 0.1, 3), mossy(0.94, 0.9), { p: [0, 0.72, -2.4], r: [0.14, 0, 0] });
      const finger = (from, to, r, k) => {
        const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
        const at = (u, y) => [from[0] + dx * u, y, from[1] + dz * u];
        // Three stones to a finger, with a dark joint between them.
        const joints = [at(0, 0.92), at(0.4, 1.16), at(0.78, 0.98), at(1, 0.4)];
        for (let j = 0; j < 3; j++) {
          const [a, b] = [joints[j], joints[j + 1]];
          const on = (u) => a.map((v, q) => lerp(v, b[q], u));
          hand.add(limb([on(0.04), on(0.5), on(0.94)], [r * 0.86, r * 1.08, r * 0.84].map((q) => q * (1 - j * 0.07)), { seg: 7, seed: 5 + j, knots: 0.05 }), shade(skin, k - j * 0.06), { ao: 0.3 });
        }
        hand.add(limb(joints, joints.map(() => r * 0.62), { seg: 5 }), shade(skin, 0.4), { ao: 0 });
      };
      [-1.02, -0.34, 0.34, 1.02].forEach((x, f) => finger([x, -1.6], [x * 1.42, [-0.2, 0.24, 0.16, -0.4][side > 0 ? f : 3 - f]], 0.35, 1 + (f % 2) * 0.08));
      finger([-side * 1, -2.9], [-side * 2.5, -1.3], 0.4, 1);
      const [x, z] = s.at(side * 1.06, 12.75);
      s.put(hand, { at: [x, 0, z], ry: -side * 1.06, k: 1.12 });
      const arm = curve([s.at(side * 1.06, 15), s.at(side * 1.02, 17.6), [side * 11, -17.5], [side * 4.5, -20.5]].map(([u, v], k) => [u, [0.25, 1.1, 3.6, 4.6][k], v]), 8);
      s.all.add(limb(arm, taperRadii(8, 0.95, 2.4), { seg: 7, knots: 0.07, seed: 4 }), (px, py, pz) => (Math.sin(px * 1.3 + pz * 2.1) > 0.45 ? color('#4f7a4c') : color(skin)), { ao: 0.2 });
    }
    const head = P().add(rough(box(4.6, 5.6, 4), 0.22, 6), (x, y) => (y > 2 ? color('#557c4c') : color(skin)), { p: [0, 0, -2] });
    head.add(rough(box(4.3, 0.8, 0.9), 0.08, 3), shade(skin, 0.95), { p: [0, 0.9, 0.35] }).add(taper(0.7, 1.4, 1.9, 0.5, 1.2), shade(skin, 1.12), { p: [0, -0.15, 0.55] }).add(box(2.4, 0.26, 0.3), '#3f3c3a', { p: [0, -1.55, 0.05] }).add(rough(box(3, 0.7, 0.8), 0.08, 5), shade(skin, 1.05), { p: [0, -2.05, 0.2] });
    for (const x of [-1.2, 1.2]) head.add(box(1.15, 0.6, 0.3), '#2c2a30', { p: [x, 0.32, 0.05] }).lit(box(0.62, 0.26, 0.1), '#ffb05a', 1.9, { p: [x, 0.32, 0.24] });
    s.put(head, { at: [0, 1.5, -14.6], rx: -0.72 });
    for (const x of [-1, 1]) s.all.add(rough(ico(2.6, 1), 0.2, 8), mix(c.wall, '#4f7a4c', 0.4), { p: [x * 4.6, -0.3, -17], s: [1.2, 0.8, 1] });
    s.lamp('#ffb05a', 16, 8, [0, 3.4, -12.6]);
  }
  if (floor === 5) {
    wall(6.6);
    s.put(stairs(s, { w: 7.4, n: 16, rise: 0.42, run: 0.68, tint: mix(c.wall, c.accent, 0.25), taperTo: 0.7 }), { at: [0, 0, -13] });
    for (const side of [-1, 1]) for (let k = 0; k < 5; k++) s.put(brazier(s, { h: 1 + k * 0.1, size: 1.05 }), { at: [side * (4.5 - k * 0.24), k * 1.24, -13 - k * 2.1] });
    s.around(11, 13.3, (x, z, ry) => s.put(brazier(s, { h: Math.min(0.9, headroom(z) - 0.5), size: headroom(z) < 2 ? 0.55 : 1 }), { at: [x, 0, z], ry }), { jitter: 0, gate: 0.5 });
    flank(s, [0.86, 1.42], 14, () => statue(s, { tint: c.wall, accent: c.accent }));
    for (const x of [-1, 1]) s.lamp(c.lamp, 40, 9, [x * 11.4, 2.2, -5.2]);
    s.lamp(c.lamp, 24, 12, [0, 3, -14]);
    s.lamp(c.lamp, 12, 9, [-12.6, 2, 3]);
    s.motes({ count: 70, area: [14, 3, 12], center: [0, 3, -6], color: '#8fc8ff', power: 1.2, size: 0.09, rise: 0.35 });
  }
  if (floor !== 3) {
    s.around(8, [13, 14], (x, z) => s.rubble(x, z, 4, 1.1, 0.4, c.wall));
  }
  if (![2, 3].includes(floor)) {
    // Outside the wall: what fell off it, and what grew over that.
    s.around(20, [16, 22], (x, z, ry) => { if (z > -4) s.all.add(box(s.range(1, 2.6), 0.26, s.range(0.9, 1.5)), shade(c.wall, s.range(0.7, 0.95)), { p: [x, s.range(-0.08, 0.06), z], r: [s.range(-0.08, 0.08), ry + s.range(-0.8, 0.8), s.range(-0.08, 0.08)], ao: 0.4 }); });
    s.around(9, [16, 21], (x, z) => s.rubble(x, z, 5, 1.4, 0.55, c.wall));
    s.tufts(60, [15.6, 22], ['#4a5e4c', '#56684e', '#5f6654'], { h: [0.3, 0.75] });
  }
  s.mist({ color: mix(c.haze, '#c8b4ff', 0.3), opacity: 0.16, radius: [14, 20], y: [0.2, 0.8] });
  if (floor === 1) s.motes({ count: 70, area: [14, 3, 9], center: [0, 3, -5], color: '#ffb070', power: 1.1, size: 0.07, rise: 0.35 });
  if (floor === 2) s.motes({ count: 60, area: [14, 2.5, 12], center: [0, 2.5, -3], color: '#8fe8dc', power: 0.7, size: 0.06, rise: 0.05 });
}

// ======================================================================== 6-10
const WOODS = [
  { soil: '#5a4a64', moss: '#416a60', bark: '#54406a', leaf: ['#3f4a86', '#64489a', '#3a6a7a'], haze: '#1c1c36', light: '#cdd4ff', spark: '#e8eeff' },
  { soil: '#3f4c50', moss: '#435c50', bark: '#454258', leaf: ['#2f5a5a', '#3b6e68', '#38506e'], haze: '#122a34', light: '#c4f0e8', spark: '#7fe8d8' },
  { soil: '#4c4a4c', moss: '#566448', bark: '#57483f', leaf: ['#4f6a48', '#6a7a4c', '#3f5a50'], haze: '#222a3a', light: '#e8ecff', spark: '#dfe8ff' },
  { soil: '#35424e', moss: '#3a5a5c', bark: '#393a4e', leaf: ['#2a4654', '#30566a'], haze: '#101e30', light: '#b4d0f0', spark: '#a8e8e0' },
  { soil: '#46484a', moss: '#486050', bark: '#5a4a4a', leaf: ['#4a8a6a', '#5fa07a', '#3a7068'], haze: '#152c30', light: '#dcf5d8', spark: '#9ff5c0' },
];
function forest(s, floor, i) {
  const c = WOODS[i];
  s.haze(c.haze, 19, 42);
  s.sky({ zenith: '#0e1430', mid: '#22345a', horizon: '#4a6a80', ground: c.haze, sun: [0.3, 0.7, -0.6], glow: c.light, glowPower: 0.5 });
  s.light({ hemi: ['#b4d4f0', '#33403c', 1.35], key: [c.light, 2.6], rim: ['#7fe0c8', 1.1] });
  const [soil, moss] = [color(c.soil), color(c.moss)];
  // On the first two floors the light falls into the middle of the clearing.
  const clearing = (r) => (floor < 8 ? 1.12 - 0.42 * smoothstep(r, 6, 11.6) : 1);
  const turf = (x, z) => soil.clone().lerp(moss, smoothstep(s.stain(x * 1.3, z * 1.3), 0.35, 0.75)).multiplyScalar(clearing(Math.hypot(x, z)) * (1 - 0.5 * smoothstep(Math.hypot(x, z), 11.7, 12.9)));
  if (floor < 8) s.lamp(c.light, 46, 13, [0, 5.5, -2]);
  const hills = (x, z, r) => (z > 4 ? 0.2 : 0.2 + Math.max(0, r - 14) * 0.16) + Math.sin(x * 0.9) * Math.cos(z * 0.8) * 0.18;
  if (floor === 9) {
    s.terrain({ tint: turf, reach: 13.4, near: 13.4, height: () => -0.9, step: 1.05 });
    s.water({ y: -0.35, tint: '#0c1a2a', crest: '#2a5266', wave: 0.12, rough: 0.42, inner: 11.9 });
  } else s.terrain({ tint: turf, height: hills, step: 1.05, dip: { 7: 9.8, 8: 9.2 }[floor] });
  // Roots just under the surface.
  const vein = (a, len, w, tint, from = 12.2) => {
    let [x, z] = s.at(a, from);
    let dir = a + Math.PI;
    const pts = [[x, z]];
    for (let k = 0; k < Math.round(len / 0.8); k++) {
      dir += s.range(-0.42, 0.42);
      [x, z] = [x + Math.sin(dir) * 0.8, z - Math.cos(dir) * 0.8];
      pts.push([x, z]);
      if (w > 0.12 && k > 1 && s.rand() < 0.22) veinFork(x, z, dir + s.pick([-0.7, 0.7]), len * 0.35, w * 0.5, tint);
    }
    s.ribbon(pts, w, 0.02, (px, pz) => color(tint).multiplyScalar(1 - 0.3 * s.stain(px, pz)), 0.013);
  };
  const veinFork = (x, z, dir, len, w, tint) => {
    const pts = [[x, z]];
    for (let k = 0; k < Math.max(2, Math.round(len / 0.7)); k++) { dir += s.range(-0.4, 0.4); [x, z] = [x + Math.sin(dir) * 0.7, z - Math.cos(dir) * 0.7]; pts.push([x, z]); }
    s.ribbon(pts, w, 0.02, (px, pz) => color(tint).multiplyScalar(1 - 0.3 * s.stain(px, pz)), 0.0125);
  };
  if (floor !== 10) for (let k = 0; k < 11; k++) vein((k / 11) * TAU + s.range(-0.2, 0.2), s.range(3, 6.5), s.range(0.16, 0.34), mix(c.soil, c.bark, 0.75));

  // Fallen leaves press flat into the soil.
  const litter = c.leaf.map((l) => mix(l, c.soil, 0.45));
  for (let k = 0; k < 150; k++) {
    const [x, z] = s.at(s.rand() * TAU, R * Math.sqrt(s.rand()));
    const [a, l] = [s.rand() * TAU, s.range(0.09, 0.2)];
    const [u, v] = [Math.cos(a) * l, Math.sin(a) * l];
    s.ground.face([[x - u, z - v], [x + v * 0.4, z - u * 0.4], [x + u, z + v], [x - v * 0.4, z + u * 0.4]], 0.012, () => s.pick(litter));
  }

  // Edge: roots that wind along the ring.
  const roots = (n, size = 0.4, tint = c.bark) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + s.range(-0.1, 0.1);
      if (Math.abs(Math.sin(a / 2)) < 0.17) continue;
      const span = s.range(0.35, 0.6);
      const pts = Array.from({ length: 6 }, (_, j) => {
        const [x, z] = s.at(a + (j / 5) * span, 12.62 + Math.sin(j * 1.7 + k) * 0.2 + (j === 0 || j === 5 ? 0.9 : 0));
        return [x, j === 0 || j === 5 ? -0.25 : s.range(0.02, 0.3), z];
      });
      s.all.add(limb(curve(pts, 9), Array.from({ length: 10 }, (_, j) => size * (0.35 + 0.65 * Math.sin((j / 9) * Math.PI)) * s.range(0.85, 1.1)), { seg: 6, knots: 0.12, seed: k }), shade(tint, s.range(0.85, 1.15)), { ao: 0.3 });
    }
  };
  const woods = (n, r, o = {}) => s.around(n, r, (x, z) => s.put(tree(s, { h: s.range(7, 11), r: s.range(0.45, 0.85), bark: shade(c.bark, s.range(0.85, 1.15)), leaf: c.leaf, moss: c.moss, clump: 1.7, ...o }), { at: [x, 0.1, z] }), { near: false, gate: 0.42 });
  const shrubs = (n) => s.around(n, [13, 17.5], (x, z) => {
    const k = Math.min(s.range(0.5, 1.1), headroom(z) * 0.75);
    s.all.add(rough(ico(1, 1), 0.2, Math.floor(s.rand() * 99)), shade(s.pick(c.leaf), s.range(0.8, 1.1)), { p: [x, k * 0.35, z], s: [k * 1.2, k * 0.75, k], r: [0, s.rand() * 6, 0], ao: 0.5, vary: 0.13 });
  });
  const shrooms = (n, tint, power = 1.3) => s.around(n, [12.8, 15.5], (x, z) => {
    for (let k = 0; k < 3; k++) {
      const h = Math.min(s.range(0.25, 1.1), headroom(z) * 0.7);
      const [px, pz] = [x + s.range(-0.5, 0.5), z + s.range(-0.4, 0.4)];
      s.all.add(cyl(0.05, 0.09, h, 5), '#8f94a8', { p: [px, h / 2, pz] }).add(cone(h * 0.5, h * 0.36, 7), shade(tint, 0.5), { p: [px, h + 0.06, pz], ao: 0 }).lit(cyl(h * 0.42, h * 0.3, 0.05, 7), tint, power, { p: [px, h - 0.1, pz] });
    }
  });
  if (floor !== 9) {
    s.rocks(46, [12.3, 12.8], [0.3, 0.62], '#5c6068', { moss: shade(c.moss, 0.9), gate: 0.26 });
    s.tufts(110, [12.3, 17], [c.moss, c.leaf[0], shade(c.moss, 1.25)]);
    shrubs(16);
  }

  if (floor === 6) {
    s.inlay(INLAY.web(s, 14), { tint: mix(c.soil, '#c0c8e8', 0.36), missing: 0.14, y: 0.016, width: 0.9 });
    roots(13);
    woods(13, [17.6, 22], { leaf: null, branches: 7, h: 9 });
    const silk = (p, a, b, sag = 0.4, r = 0.035, tint = '#c4cae6') => p.add(limb(curve([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], 6), taperRadii(6, r, r), { seg: 3 }), tint, { ao: 0, vary: 0.03 });
    const web = P();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU;
      silk(web, [0, 0, 0], [Math.cos(a) * 5.6, Math.sin(a) * 4.8, Math.sin(a * 3) * 0.3], 0.05);
      for (let q = 1; q < 7; q++) {
        const b = ((k + 1) / 16) * TAU;
        const f = q / 7.2;
        silk(web, [Math.cos(a) * 5.6 * f, Math.sin(a) * 4.8 * f, 0], [Math.cos(b) * 5.6 * f, Math.sin(b) * 4.8 * f, 0], 0.12, 0.022);
      }
    }
    s.put(web, { at: [0, 4.4, -15.8], rx: -0.12 });
    // Smaller ones hang over the edge of the clearing, each with something in it that still glows.
    for (const side of [-1, 1]) {
      const snare = P();
      for (let k = 0; k < 10; k++) {
        const at = (q, r) => [Math.cos((q / 10) * TAU) * r, Math.sin((q / 10) * TAU) * r * 0.85, 0];
        silk(snare, [0, 0, 0], at(k, 2.3), 0.03, 0.03, '#8f97c0');
        for (const r of [0.7, 1.35, 1.95]) silk(snare, at(k, r), at(k + 1, r), 0.06, 0.02, '#8f97c0');
      }
      snare.add(rough(ico(0.42, 1), 0.06, 5), '#aab0ce', { p: [0.3, -0.5, 0.15], s: [0.8, 1.3, 0.8] }).lit(ico(0.2), '#c0b0ff', 1.1, { p: [0.3, -0.5, 0.42], s: [0.8, 1.3, 0.6] });
      const [x, z] = s.at(side * 1.12, 13.9);
      s.put(snare, { at: [x, 1.5, z], ry: -side * 0.7, rx: -0.6 });
      s.lamp('#b8a4ff', 7, 8, [x * 0.92, 2, z * 0.92]);
    }
    for (const side of [-1, 1]) s.put(tree(s, { h: 10, r: 1, bark: c.bark, branches: 5, moss: c.moss, lean: 0.05 }), { at: [side * 6.6, 0, -17.4], k: 0.95 });
    s.around(15, [13.2, 16.5], (x, z) => {
      const k = Math.min(s.range(0.7, 1.4), headroom(z) * 0.42);
      const hang = headroom(z) > 8 && s.rand() < 0.6 ? s.range(2, 4.4) : k * 0.8;
      s.all.add(rough(ico(1, 1), 0.1, 5), '#aab0ce', { p: [x, hang, z], s: [k * 0.55, k, k * 0.55], r: [s.range(-0.3, 0.3), s.rand() * 6, s.range(-0.3, 0.3)] });
      for (let q = 0; q < 3; q++) s.all.add(torus(k * 0.55, 0.05, 9), '#d5daf0', { p: [x, hang + (q - 1) * k * 0.5, z], r: [Math.PI / 2 + s.range(-0.3, 0.3), 0, 0], ao: 0 });
      if (hang > 2) silk(s.all, [x, hang + k, z], [x * 1.04, 9.5, z * 1.04], 0);
    });
    s.motes({ count: 70, area: [15, 3, 14], center: [0, 3, -3], color: c.spark, power: 0.9, size: 0.06, rise: -0.05 });
  }
  if (floor === 7) {
    roots(11, 0.3);
    for (const x of [-1, 1]) s.lamp(c.spark, 14, 8, [x * 11.4, 2, -5.6]);
    // A processional ring of old flagstones.
    s.pave(PAVING.rings(s.rand, { width: 1.5, size: 1.7 }).filter((p) => { const r = Math.hypot((p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2); return (r > 6.6 && r < 8.2 && s.rand() < 0.9) || (r < 1.6) || (r < 9.4 && s.rand() < 0.1); }), { r: 9.6, tint: () => '#6a7d86', bed: 0.42, gap: 0.09, tone: 0.16 });
    woods(13, [18.6, 22.5]);
    const mouths = [];
    s.around(11, 13.7, (x, z, ry) => {
      const h = Math.min(s.range(3.2, 4.8), headroom(z));
      const p = P().add(rough(taper(1, 1.5, h, 0.6, 0.9), 0.12, Math.floor(s.rand() * 99)), '#59667a', { p: [0, h / 2 - 0.1, 0], r: [0, 0, s.range(-0.07, 0.07)] });
      if (h > 2.5) {
        for (const q of [-0.26, 0.26]) p.add(box(0.26, 0.1, 0.14), '#2b3546', { p: [q, h * 0.74, 0.36], r: [0, 0, q] });
        p.add(rough(ico(0.36), 0.04, 2), '#1c2432', { p: [0, h * 0.52, 0.33], s: [0.8, 1.25, 0.4] }).lit(ico(0.22), c.spark, 1.5, { p: [0, h * 0.52, 0.44], s: [0.75, 1.3, 0.3] });
        mouths.push([x, h * 0.52, z, ry]);
      }
      s.put(p, { at: [x, 0, z], ry });
    }, { jitter: 0.12, gate: 0.4 });
    s.put(arch(s, { w: 5, h: 3.6, tint: '#59667a', style: 'flat', depth: 1.2 }), { at: [0, 0, -15] });
    // Every stone repeats itself in widening rings.
    mouths.slice(0, 8).forEach(([x, y, z, ry], k) => {
      const ring = P().lit(torus(1, 0.035, 20), c.spark, 1.1);
      s.mover(ring, { at: [x, y, z], ry }, (g, t) => {
        const u = (t * 0.28 + k * 0.37) % 1;
        g.scale.setScalar(0.3 + u * 1.5);
        g.position.set(x + Math.sin(ry) * u * 1.4, y, z + Math.cos(ry) * u * 1.4);
        g.visible = u < 0.85;
      });
    });
    s.motes({ count: 80, area: [15, 2.5, 15], center: [0, 2.4, -2], color: c.spark, power: 1.3, size: 0.09, rise: 0.08, blink: 0.8 });
  }
  if (floor === 8) {
    // An old round shrine floor, half swallowed by the moss.
    s.pave(PAVING.rings(s.rand, { width: 1.4, size: 1.9 }), { r: 9.4, tint: () => '#6a6a74', skip: 0.75, bed: 0.6, gap: 0.07 });
    s.inlay(INLAY.crescent(s, 6), { tint: '#7d7f8c', missing: 0.3, strength: 0.85, max: 8.6 });
    roots(12, 0.42);
    woods(12, [18.6, 22.5]);
    const antler = (p, side, k, tint = '#a89c8c') => {
      const beam = curve([[0, 0, 0], [side * 1.7, 2, 0.1], [side * 2.6, 4.4, 0.3], [side * 1.7, 6.8, 0.5]], 9);
      p.add(limb(beam.map((q) => q.map((v) => v * k)), taperRadii(9, 0.42 * k, 0.1 * k), { knots: 0.08, seed: 7 }), tint, { ao: 0.2 });
      for (const [at, dx, dy] of [[2, 1.3, 0.9], [4, 1.7, 1.3], [6, 1.4, 1.7], [8, 0.8, 1.6]]) {
        const [x, y, z] = beam[at];
        p.add(limb(curve([[x, y, z], [x + side * dx * 0.6, y + dy * 0.3, z + 0.3], [x + side * dx, y + dy, z + 0.5]].map((q) => q.map((v) => v * k)), 4), taperRadii(4, 0.2 * k, 0.03 * k), { seg: 5 }), tint, { ao: 0 });
      }
    };
    const altar = P().add(rough(box(6, 1, 2.4), 0.1, 3), '#6a6a74', { p: [0, 0.4, 0] }).add(rough(box(4, 0.8, 1.7), 0.08, 8), '#787884', { p: [0, 1.2, -0.1] });
    for (const side of [-1, 1]) {
      const a = P();
      antler(a, side, 1);
      altar.merge(a, { at: [side * 2.6, 0.6, -0.5] });
      for (let k = 0; k < 4; k++) altar.add(cyl(0.1, 0.12, 0.3 + (k % 2) * 0.2, 6), '#d6cdbd', { p: [side * (0.5 + k * 0.4), 1.75, 0.3 + (k % 2) * 0.3] }).lit(octa(0.07), '#dfe8ff', 2, { p: [side * (0.5 + k * 0.4), 2.1 + (k % 2) * 0.1, 0.3 + (k % 2) * 0.3], s: [1, 1.8, 1] });
    }
    s.put(altar, { at: [0, 0, -15] });
    const moon = P().add(rough(ico(5.4, 2), 0.1, 11), (x, y, z) => mix('#8e96b4', '#e4e8f4', clamp(0.5 + (x + y + z) / 14, 0, 1)), { ao: 0.2, vary: 0.05 });
    for (const [x, y, z, r] of [[1.5, 2.6, 4.4, 1], [-2.4, 0.8, 4.6, 1.3], [2.8, -0.8, 4.3, 0.8], [-0.6, 3.9, 3.4, 0.7]]) moon.add(cyl(r, r * 0.8, 0.2, 9), '#7c84a4', { p: [x, y, z], r: [Math.atan2(z, y), 0, -Math.atan2(x, Math.hypot(y, z)) * 0.9] });
    s.put(moon, { at: [10.5, 2.6, -19] });
    s.lamp('#cfdcff', 40, 18, [7, 7, -14]);
    flank(s, [0.75, 1.3], 13.6, (side) => { const p = P().add(rough(taper(0.7, 1.1, 2, 0.6, 0.9), 0.08, 4), '#6a6a74', { p: [0, 0.9, 0] }); antler(p, 1, 0.42); antler(p, -1, 0.42); const q = P(); q.merge(p, { ry: side * 0.1 }); return q; });
    s.motes({ count: 60, area: [14, 2.5, 13], center: [0, 2.5, -3], color: c.spark, power: 1.1, size: 0.08, rise: 0.1, blink: 0.6 });
  }
  if (floor === 9) {
    roots(15, 0.36);
    s.around(13, [17, 22], (x, z) => s.put(tree(s, { h: s.range(6, 9), r: s.range(0.4, 0.7), bark: c.bark, branches: 6, roots: 6, lean: 0.25 }), { at: [x, -0.5, z] }), { near: false, gate: 0.4 });
    const lantern = (k) => P().add(box(0.42, 0.06, 0.42), '#3a3448', { p: [0, 0, 0] }).add(cone(0.36, 0.22, 4), '#3a3448', { p: [0, 0.56, 0], r: [0, 0.785, 0] }).lit(taper(0.3, 0.24, 0.42, 0.3, 0.24), k % 4 ? '#a8f0e0' : '#e0d8ff', 1.35, { p: [0, 0.26, 0] });
    for (let k = 0; k < 4; k++) {
      const drift = P();
      for (let q = 0; q < 9; q++) {
        const [x, z] = s.at(((q + k / 4) / 9) * TAU + s.range(-0.15, 0.15), s.range(13.6, 21));
        if (Math.abs(x) < 3 && z < 0) continue;
        drift.merge(lantern(q), { at: [x, 0, z], ry: s.rand() * 6, k: s.range(0.9, 1.3) });
      }
      s.mover(drift, { at: [0, -0.3, 0] }, (g, t) => { g.position.y = -0.3 + Math.sin(t * 0.9 + k * 1.6) * 0.05; g.rotation.y = Math.sin(t * 0.07 + k) * 0.06; });
    }
    const jetty = P();
    for (let k = 0; k < 14; k++) jetty.add(box(3.4, 0.14, 0.46), shade('#5a4a4e', s.range(0.8, 1.15)), { p: [s.range(-0.08, 0.08), 0.02, -k * 0.52], r: [0, s.range(-0.04, 0.04), s.range(-0.03, 0.03)] });
    for (const x of [-1.8, 1.8]) for (let k = 0; k < 4; k++) jetty.add(cyl(0.12, 0.15, 1.9, 6), '#453a44', { p: [x, 0.2, -k * 2.2] });
    s.put(jetty, { at: [0, 0, -12.2] });
    for (const x of [-1.8, 1.8]) s.put(P().add(cyl(0.07, 0.09, 2.6, 5), '#453a44', { p: [0, 1.3, 0] }).merge(lantern(1), { at: [0, 2.4, 0], k: 1.2 }), { at: [x, 0, -12.6] });
    s.lamp('#9fe8dc', 18, 12, [0, 2, -14]);
    s.mist({ color: '#7fa8b8', opacity: 0.2, radius: [13, 20], y: [0, 0.5], count: 8 });
    s.motes({ count: 70, area: [16, 1.8, 16], center: [0, 1.8, -2], color: c.spark, power: 1.3, size: 0.09, rise: 0.05, blink: 0.7 });
  }
  if (floor === 10) {
    // Its veins run under the whole floor, faintly green.
    for (let k = 0; k < 8; k++) vein(-0.6 + (k / 7) * 1.2, s.range(9, 19), s.range(0.26, 0.42), mix(c.soil, '#70a888', 0.2), 12.8);
    for (let k = 0; k < 8; k++) vein(1 + k * 0.6, s.range(3, 6), s.range(0.2, 0.34), mix(c.soil, '#70a888', 0.16));
    // The heart tree: a wall of trunk behind the gate side, its roots gripping the whole arena.
    const oak = P();
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * TAU;
      oak.add(limb(curve([[Math.cos(a) * 5.2, -0.4, Math.sin(a) * 3.8], [Math.cos(a + 0.25) * 3.6, 3.5, Math.sin(a + 0.25) * 2.7], [Math.cos(a + 0.5) * 3, 8, Math.sin(a + 0.5) * 2.3], [Math.cos(a + 0.8) * 3.7, 14, Math.sin(a + 0.8) * 2.8]], 9), taperRadii(9, 1.7, 1.15), { knots: 0.13, seed: k, seg: 6 }), shade(c.bark, s.range(0.82, 1.18)), { ao: 0.35 });
    }
    s.put(oak, { at: [0, 0, -18.4] });
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
      const a0 = 0.28 + k * 0.1;
      const a1 = 0.7 + k * 0.62;
      const pts = Array.from({ length: 6 }, (_, j) => {
        const u = j / 5;
        const [x, z] = s.at(side * lerp(a0, a1, u ** 0.8), lerp(16.4, 12.9 + (k % 2) * 0.9, Math.min(1, u * 1.7)));
        return [x, Math.min(lerp(2.6 - k * 0.3, 0.1, u ** 0.7) + (j % 2) * 0.4, headroom(z) - 0.35), z];
      });
      s.all.add(limb(curve(pts, 13), taperRadii(13, 1.05 - k * 0.12, 0.16), { knots: 0.13, seed: k + side * 9, seg: 7 }), shade(c.bark, s.range(0.88, 1.15)), { ao: 0.25 });
    }
    roots(13, 0.32);
    const heart = P();
    for (const [x, y, k] of [[0, 3.1, 1.15], [0.12, 4.5, 0.85], [-0.1, 1.8, 0.8], [0, 5.6, 0.5]]) heart.lit(octa(k), '#8ff5b8', 1.25, { p: [x, y - 3, 0], s: [0.42, 1.3, 0.4] });
    s.mover(heart, { at: [0, 3, -14.3] }, (g, t) => { const b = Math.max(0, Math.sin(t * 2.1)) ** 6 + 0.6 * Math.max(0, Math.sin(t * 2.1 - 0.7)) ** 6; g.scale.set(1 + b * 0.22, 1 + b * 0.06, 1); });
    s.lamp('#7ff0b0', 14, 13, [0, 3.6, -13.4]);
    woods(10, [19, 23]);
    shrooms(12, '#8ff0c0');
    s.motes({ count: 110, area: [15, 3.5, 14], center: [0, 3.4, -3], color: [c.spark, '#d8ffc8'], power: 1.4, size: 0.1, rise: 0.22 });
  }
  if (floor < 9) shrooms(7, floor === 7 ? '#7fe8d8' : '#c0b0ff', 1.15);
  if (floor < 9) s.mist({ color: mix(c.haze, '#a8d0e0', 0.4), opacity: 0.17, radius: [14, 20], y: [0.2, 0.9] });
}

// ======================================================================== 11-20
function wastes(s, floor, i) {
  const t = i / 9;
  const stone = mix(by(i, ['#635859', '#5d555c', '#675b54']), '#544c58', t * 0.6);
  const rock = mix(by(i, ['#7a4f4a', '#704a50', '#805a4c']), '#5c4050', t * 0.6);
  const deep = shade(stone, 0.72);
  const bone = '#b8a894';
  const haze = mix('#5a3440', '#33203a', t);
  const edge = floor === 20 ? 'rocks' : by(i, ['rocks', 'canyon', 'dunes']);
  s.haze(haze, 20, edge === 'canyon' ? 58 : 48);
  s.sky({ zenith: '#2a1a3c', mid: '#7a3f50', horizon: '#c9806a', ground: haze, glow: '#ffb27a', sun: [-0.5, 0.22, -1] });
  s.light({ hemi: ['#d8c0d0', '#4a343c', 1.3], key: [mix('#ffe2c8', '#ffd0c0', t), 2.6, [-6, 12, 3.5]], rim: ['#b48cd8', 1.1] });
  const tint = (x, z) => mix(stone, deep, smoothstep(Math.sin(x * 0.7 + z * 0.32 + s.stain(x, z) * 3), 0.1, 0.9) * 0.4);
  const ground = by(i, ['cracked', 'courses', 'sand', 'rings', 'cracked', 'herring', 'sand']);
  const dunes = (x, z, r) => (z > 4 ? 0.15 : 0.2 + Math.max(0, r - 13.5) * 0.24 * (1 + 0.5 * Math.sin(x * 0.5))) + Math.sin(x * 0.8 + z * 0.4) * 0.16;
  const outside = { canyon: (x, z) => -9.5 + Math.sin(x * 0.4) * 1.1 + Math.cos(z * 0.35) * 1, dunes, rocks: (x, z, r) => dunes(x, z, r) * 0.6 }[edge];
  const sandOnly = ground === 'sand';
  s.terrain({ inner: edge === 'canyon' ? 8 : sandOnly ? 0 : 11.6, deep: edge === 'canyon', tint: (x, z, y) => (edge === 'canyon' ? mix(shade(rock, 0.8), '#a8806c', smoothstep(Math.sin(x * 0.35 + Math.sin(z * 0.3) * 2), 0.5, 0.95) * 0.6) : mix(tint(x, z), rock, smoothstep(Math.hypot(x, z), 11.5, 14) * 0.7)), height: outside, step: sandOnly ? 1 : 1.2, bump: 0.04 });
  if (sandOnly && edge === 'canyon') s.terrain({ reach: 12.8, near: 12.8, tint, height: () => -0.6, step: 1, bump: 0.04 });
  if (ground === 'cracked') s.pave(PAVING.flags(s.rand, { size: 1.75, jitter: 0.42 }), { tint, gap: 0.09, bevel: 0.05, lift: 0.03, tone: 0.09, bed: 0.4 });
  if (ground === 'courses') s.pave(PAVING.courses(s.rand, { width: 1.5, angle: 0.5 }), { tint, gap: 0.06, skip: 0.2 });
  if (ground === 'rings') s.pave(PAVING.rings(s.rand, { width: 1.8, size: 2.2 }), { tint, gap: 0.06, skip: 0.12 });
  if (ground === 'herring') s.pave(PAVING.herring(s.rand, { size: 1.05 }), { tint, gap: 0.05, skip: 0.16 });
  const line = { tint: mix(stone, '#c0b0a8', 0.24), missing: 0.26 };
  const inlays = [null, () => INLAY.rays(s, 16), () => INLAY.spiral(s, 4, 1.1), () => INLAY.compass(s, 12, 7), () => INLAY.eye(s), () => INLAY.key(s, 8.4, 16), () => INLAY.rings(s, [3.4, 6.4, 9.4]), () => INLAY.star(s, 7, 3, 8.6), null, () => INLAY.runes(s, 16, 8.4)];
  if (inlays[i] && !sandOnly) s.inlay(inlays[i](), line);
  // Wind ripples in open sand.
  if (sandOnly) for (let z = -11; z < 11.4; z += 0.8) for (let x = -11 + s.range(0, 5); x < 9; x += s.range(4, 8)) {
    const l = s.range(2, 5.5);
    const pts = Array.from({ length: 8 }, (_, k) => { const u = x + (k / 7) * l; return [u, z + Math.sin(u * 0.7 + z * 0.35) * 0.5]; });
    if (!pts.every((p) => Math.hypot(...p) < 11.7)) continue;
    const c = s.rand() < 0.55 ? shade(stone, 1.16) : shade(stone, 0.8);
    s.ribbon(pts.slice(0, 5), 0.03, 0.15, () => c, 0.012);
    s.ribbon(pts.slice(4), 0.15, 0.02, () => c, 0.012);
  }
  if (ground !== 'cracked') s.cracks(6, { tint: '#2c1c22' });

  // Out over the canyon, every prop needs a pillar of rock to stand on.
  const foot = (x, z, w) => { if (edge === 'canyon') s.foot(x, z, rock, w); };
  if (edge === 'canyon') {
    for (const [x, z, w] of [[0, -14.4, 3.4], [-3.6, -15.4, 2.4], [3.6, -15.6, 2.4], [0, -18.4, 3]]) foot(x, z, w);
    s.cliff({ tint: rock, depth: 10, spread: 0.92 });
    s.kerb({ tint: shade(stone, 0.95), h: 0.24, missing: 0.22, size: 1.8 });
    // Mesas standing in the canyon, level with the arena or higher on the far side.
    s.around(12, [17, 23], (x, z) => {
      const top = z > 3 ? s.range(-6, -2.5) : s.range(-2, 5);
      const w = s.range(1.4, 2.8);
      for (let k = 0; k < 5; k++) s.all.add(rough(cyl(w * (0.85 + (k % 2) * 0.14), w * (0.95 + (k % 2) * 0.14), 3, 7), w * 0.1, k + 3), shade(rock, (k % 2 ? 1.05 : 0.8) * s.range(0.9, 1.1)), { p: [x, top - 1.5 - k * 2.9, z], r: [0, k, 0], ao: 0.1 });
    });
  } else {
    s.rocks(edge === 'rocks' ? 26 : 15, [13, 15.4], [0.6, 1.9], rock, { flat: 0.85 });
    s.rocks(20, [12.6, 13.2], [0.3, 0.6], deep, {});
    s.around(10, [17, 22], (x, z) => {
      const h = s.range(4, 9);
      const w = s.range(1.2, 2.4);
      for (let k = 0; k < 5; k++) s.all.add(rough(cyl(w * (0.8 + (k % 2) * 0.18), w * (0.92 + ((k + 1) % 2) * 0.12), h / 5, 7), w * 0.09, k), shade(rock, (k % 2 ? 1.05 : 0.8) * s.range(0.9, 1.1)), { p: [x, (k + 0.5) * (h / 5), z], ao: 0.1 });
    }, { near: false, gate: 0.4 });
  }

  const totem = (h) => {
    const p = P().add(cyl(0.13, 0.17, h, 6), '#5a3d3a', { p: [0, h / 2, 0] }).merge(skull(s, { tint: bone, eyes: '#c79aff', jaw: false }), { at: [0, h - 0.6, 0.1], k: 0.5 });
    for (let k = 0; k < 3; k++) p.add(torus(0.22, 0.06, 7), k % 2 ? '#8a5a6a' : bone, { p: [0, h * (0.35 + k * 0.14), 0], r: [Math.PI / 2, 0, 0] });
    return p.add(box(1.5, 0.09, 0.09), '#5a3d3a', { p: [0, h * 0.62, 0] });
  };
  const gates = [
    () => s.put(ribs(s, { n: 5, w: 6.6, h: 5.6, tint: bone, r: 0.36, step: 1.5 }), { at: [0, 0, -16.6] }),
    () => { // natural arch
      for (const [o, k] of [[0, 1], [0.7, 0.75]]) s.all.add(limb(curve([[-4.6, -0.5, -15 - o], [-4, 4, -15.2 - o], [0.6, 6.6 - o, -15.4 - o], [4.2, 3.6, -15.2 - o], [5, -0.5, -15 - o]], 12), Array.from({ length: 13 }, (_, j) => k * (1.7 - Math.sin((j / 12) * Math.PI) * 0.7)), { knots: 0.16, seed: 3, seg: 7 }), stone, { ao: 0.3 });
    },
    () => { // a buried king's face
      const f = P().add(rough(taper(4.6, 5.2, 6.4, 2.6, 3), 0.18, 8), shade(stone, 1.05), { p: [0, 2.4, -1] }).add(box(4.7, 0.6, 1), stone, { p: [0, 3.9, 0.8] }).add(taper(0.8, 1.5, 2, 0.6, 1.5), shade(stone, 1.1), { p: [0, 2.7, 1] }).add(box(2.7, 1.5, 0.8), '#1c1018', { p: [0, 0.6, 0.55] });
      for (const x of [-1.35, 1.35]) f.add(box(1.1, 0.62, 0.5), '#2c1a22', { p: [x, 3.1, 0.72] }).lit(octa(0.14), '#c79aff', 1.6, { p: [x, 3.08, 1.02] });
      for (let k = -3; k <= 3; k++) f.add(taper(0.3, 0.62, 1.7, 0.5, 0.9), bone, { p: [k * 0.74, 6.2 - Math.abs(k) * 0.12, -0.6] });
      s.put(f, { at: [0, 0, -16.2] });
    },
    () => s.put(skull(s, { tint: bone, eyes: '#c79aff' }), { at: [0, -0.2, -17.3], k: 2.9 }),
    () => { for (const x of [-4, -2.9, 2.9, 4]) s.put(totem(Math.abs(x) > 3 ? 4.2 : 5.6), { at: [x, 0, -14.2 - Math.abs(x) * 0.2] }); },
    () => s.put(arch(s, { w: 5.4, h: 4.8, tint: stone, style: 'flat', depth: 1.8, trim: shade(stone, 1.2) }), { at: [0, 0, -15] }),
    () => { for (const x of [-3.8, 3.8]) s.put(obelisk(s, { h: 7, w: 1.3, tint: stone, glow: '#c79aff', lean: x > 0 ? 0.09 : 0 }), { at: [x, 0, -14.8] }); },
  ];
  if (floor === 20) {
    // The last thing that crossed the wastes: a rib cage that spans the whole arena.
    const big = P();
    for (let k = 0; k < 7; k++) for (const side of [-1, 1]) {
      const a = 0.42 + k * 0.4;
      const [x, z] = s.at(side * a, 12.9);
      const h = Math.min(8.6 - k * 0.3, headroom(z));
      const pts = h > 5 ? curve([[x, -0.4, z], [x * 1.18, h * 0.4, z * 1.12], [x * 1.12, h * 0.8, z * 1.06], [x * 0.98, h, z * 1.0]], 8) : [[x, -0.4, z], [x * 1.03, h * 0.6, z * 1.02], [x * 1.05, h, z * 1.03]];
      big.add(limb(pts, taperRadii(pts.length - 1, 0.62, h > 5 ? 0.12 : 0.42), { seg: 6, knots: 0.09, seed: k }), shade(bone, s.range(0.9, 1.06)), { ao: 0.3 });
    }
    big.merge(skull(s, { tint: bone, eyes: '#d0a0ff', power: 2 }), { at: [0, -0.3, -17], k: 3.4 });
    s.put(big);
    s.lamp('#b98cff', 26, 13, [0, 4, -13]);
  } else gates[i % gates.length]();

  const props = by(i, ['bones', 'cart', 'ruins', 'totems', 'spikes']);
  if (props === 'bones') s.around(7, [16.8, 18], (x, z, ry) => void foot(x, z) || s.put(headroom(z) > 3 ? ribs(s, { n: 4, w: 2.4, h: 2, step: 0.8, tint: bone, r: 0.14 }) : skull(s, { tint: bone, jaw: false }), { at: [x, 0, z], ry: ry + 1.2, k: headroom(z) > 3 ? 1 : 0.36 }));
  if (props === 'cart') for (const a of edge === 'canyon' ? [0.85, 1.45, -0.85, -1.45] : []) foot(...s.at(a, 14.3), 2);
  if (props === 'cart') flank(s, [0.85, 1.45], 14.3, (side) => {
    const p = P().add(box(2.6, 0.2, 1.5), '#5a4038', { p: [0, 0.8, 0], r: [0, 0, side * 0.2] });
    for (const x of [-0.9, 0.9]) p.add(torus(0.75, 0.1, 12), '#4a332f', { p: [x, 0.7, 0.9], r: [0, 0, 0] }).add(box(1.4, 0.09, 0.09), '#4a332f', { p: [x, 0.7, 0.9] }).add(box(0.09, 1.4, 0.09), '#4a332f', { p: [x, 0.7, 0.9] });
    for (let k = 0; k < 4; k++) p.add(torus(0.8, 0.06, 7, Math.PI), bone, { p: [-1 + k * 0.66, 0.9, 0], r: [0, Math.PI / 2, 0] });
    return p;
  });
  if (props === 'ruins') { if (edge === 'canyon') s.terrain({ inner: 11.6, reach: 15.4, near: 15.4, tint: () => shade(rock, 0.9), height: (x, z, r) => (r > 14.9 ? -3 : -0.06), step: 1.05 }); colonnade(s, { n: 13, r: 14, h: 4.8, rad: 0.55, tint: stone, ruin: 0.55, sides: 6 }); }
  if (props === 'totems') s.around(8, 13.6, (x, z, ry) => { foot(x, z, 0.7); if (headroom(z) > 3) s.put(totem(s.range(2.6, 3.8)), { at: [x, 0, z], ry }); });
  if (props === 'spikes') s.around(18, [13.2, 15.6], (x, z) => {
    const h = Math.min(s.range(1.6, 4.4), headroom(z));
    foot(x, z, 0.8);
    s.all.add(limb(curve([[x, -0.2, z], [x * 1.05, h * 0.6, z * 1.05], [x * 0.98, h, z * 0.98]], 5), taperRadii(5, h * 0.1 + 0.08, 0.03), { seg: 5, knots: 0.08, seed: 4 }), shade(bone, s.range(0.8, 1.05)), { ao: 0.35 });
  });
  if (edge !== 'canyon') s.tufts(30, [12.6, 16], ['#8a6a58', '#7a5a5a'], { h: [0.2, 0.5], width: 0.06 });
  s.motes({ count: 90, area: [17, 2.2, 16], center: [0, 2.2, -2], color: '#e0b49a', power: 0.6, size: 0.08, rise: 0.04, sway: 1.6 });
  s.mist({ color: mix(haze, '#e0a890', 0.35), opacity: 0.17, radius: [14, 20], y: [0.2, 0.9] });
}

// ======================================================================== 21-30
function abyss(s, floor, i) {
  const t = i / 9;
  const stone = mix(by(i, ['#454d5a', '#46545a', '#4c4e60']), '#444a5c', t);
  const glow = by(i, ['#58e6d2', '#6fb8ff', '#8fe6a0', '#9a90ff']);
  const haze = mix('#0c2434', '#0e1a3a', t);
  s.haze(haze, 18, 42);
  s.sky({ zenith: '#050c1c', mid: '#0c2440', horizon: '#1c5068', ground: haze, glow, glowPower: 0.3, sun: [0, 0.4, -1] });
  s.light({ hemi: ['#b0c8dc', '#24343f', 1.35], key: ['#dcecf8', 2.5], rim: [glow, 1.2] });
  s.gloss = 0.55;
  const tint = (x, z) => mix(stone, '#34525a', s.stain(x + 7, z) * 0.4);
  by(i, [
    () => s.pave(PAVING.hex(s.rand, { size: 1.2 }), { tint, lift: 0.035, gap: 0.06, tone: 0.16 }),
    () => s.pave(PAVING.rings(s.rand, { width: 1.4, size: 1.7 }), { tint, gap: 0.06, skip: 0.06 }),
    () => s.pave(PAVING.flags(s.rand, { size: 1.8, jitter: 0.3 }), { tint, gap: 0.07, skip: 0.08 }),
  ])();
  const inlays = [() => INLAY.runes(s, 14, 9.2), () => INLAY.spiral(s, 6, 1.2), () => INLAY.eye(s), () => INLAY.star(s, 9, 4, 9), () => INLAY.knot(s, 5), () => INLAY.rings(s, [3.2, 3.8, 9.8]), () => INLAY.compass(s, 8, 7), () => INLAY.crescent(s, 7.4), () => INLAY.knot(s, 8, 8, 1.4), () => INLAY.eye(s)];
  s.inlay(inlays[i](), { tint: mix(stone, mix(glow, '#8fa4b0', 0.55), 0.26), missing: 0.22 });
  s.cracks(5, { tint: mix(glow, '#0a1a28', 0.55), glow: 0.55, width: 0.11, length: [1.6, 3.6] });
  s.kerb({ tint: shade(stone, 1.15), h: 0.24, missing: 0.1, size: by(i, [1.6, 1.2, 2]) });
  s.cliff({ tint: stone, depth: 5, spread: 1.03, rows: 4 });
  s.water({ y: -0.55, tint: '#081a26', crest: mix('#1c4a58', glow, 0.18), wave: 0.12, rough: 0.45 });

  // The drowned city: black towers with a few windows still lit.
  s.around(15, [18, 24], (x, z, ry) => {
    const h = z > 3 ? 0.6 : s.range(5, 11);
    const w = s.range(1.4, 2.6);
    const p = P().add(taper(w * 0.72, w, h, w * 0.72, w), shade(stone, 0.72), { p: [0, h / 2 - 0.9, 0], ao: 0.5 }).add(box(w * 0.95, 0.3, w * 0.95), shade(stone, 0.9), { p: [0, h * 0.7 - 0.9, 0] });
    if (h > 3) {
      p.add(cone(w * 0.6, w * 1.1, 4), shade(stone, 0.8), { p: [0, h - 0.9 + w * 0.5, 0], r: [0, 0.785, s.range(-0.08, 0.08)] });
      for (let k = 0; k < 7; k++) if (s.rand() < 0.6) p.lit(box(0.16, 0.34, 0.06), glow, 1.25, { p: [s.range(-0.3, 0.3) * w, 0.8 + k * h * 0.11, w * lerp(0.5, 0.37, (1.7 + k * h * 0.11) / h) + 0.02] });
    }
    s.put(p, { at: [x, 0, z], ry: ry + s.range(-0.3, 0.3) });
  }, { gate: 0.3 });

  const coral = (k, tintA) => {
    const p = P();
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * TAU + s.rand();
      const tip = [Math.cos(a) * k * 0.7, k * s.range(0.7, 1.2), Math.sin(a) * k * 0.7];
      p.add(limb(curve([[0, -0.3, 0], [tip[0] * 0.3, tip[1] * 0.5, tip[2] * 0.3], tip], 4), taperRadii(4, k * 0.14, k * 0.05), { seg: 5, knots: 0.1, seed: j }), tintA, { ao: 0.4 }).lit(ico(k * 0.075), glow, 1.35, { p: tip });
    }
    return p;
  };
  const jelly = (n) => {
    for (let k = 0; k < n; k++) {
      const [x, z] = s.at(((k + 0.5) / n) * 3.9 - 1.95, s.range(14.5, 18));
      const p = P().add(new THREE.SphereGeometry(0.7, 8, 4, 0, TAU, 0, Math.PI / 2), mix(glow, '#28405a', 0.45), { ao: 0 }).lit(ico(0.24), glow, 1.6, { p: [0, 0.2, 0] });
      for (let q = 0; q < 6; q++) p.lit(taper(0.05, 0.02, 1.7, 0.05, 0.02), glow, 0.7, { p: [Math.cos(q * 1.05) * 0.42, -0.85, Math.sin(q * 1.05) * 0.42] });
      const y = s.range(2.4, 4.4);
      s.mover(p, { at: [x, y, z], k: s.range(0.7, 1.4) }, (g, tt) => { g.position.y = y + Math.sin(tt * 0.6 + k * 1.3) * 0.5; g.rotation.z = Math.sin(tt * 0.4 + k) * 0.12; });
    }
  };
  const runeArch = () => s.put(arch(s, { w: 5.4, h: 4.8, depth: 1.6, tint: shade(stone, 0.95), style: by(i, ['round', 'pointed']), trim: mix(stone, glow, 0.35) }).lit(torus(3.3, 0.05, 22, Math.PI), glow, 1.5, { p: [0, 5.05, 0.84] }), { at: [0, -0.1, -14.9] });
  const landmarks = [
    () => { runeArch(); jelly(4); },
    () => { runeArch(); flank(s, [0.5, 0.95, 1.4], 13.8, (side, a) => obelisk(s, { h: 7 - a * 1.6, w: 1.2, tint: shade(stone, 0.9), glow }), 1, -0.4); },
    () => { // drowned bell
      runeArch();
      const bell = P().add(new THREE.LatheGeometry([[0.05, 3], [0.7, 2.9], [1.05, 2.3], [1.2, 1.2], [1.6, 0.3], [2, 0], [1.85, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 12), '#5f7a72', { r: [0, 0, 0] }).add(torus(1.55, 0.1, 12), '#87a08c', { p: [0, 0.4, 0], r: [Math.PI / 2, 0, 0] }).add(torus(0.4, 0.12, 8), '#5f7a72', { p: [0, 3.3, 0] });
      s.put(bell, { at: [-10.6, -0.9, -10.4], rz: 0.5, ry: 0.6, k: 1.7 });
      flank(s, [1.1, 1.6], 14.2, () => coral(1.6, '#6a4a70'), 1, -0.4);
    },
    () => { runeArch(); flank(s, [0.55, 1.05, 1.5], 13.9, () => statue(s, { tint: shade(stone, 1.05), eyes: glow, sword: false, crown: true, plinth: 0.7 }), 1.1, -0.5); },
    () => { // leviathan spine circling the arena
      for (let k = 0; k < 40; k++) {
        const a = -2.5 + (k / 39) * 5;
        if (Math.abs(a) < 0.24) continue;
        const [x, z] = s.at(a, 14.3 + Math.sin(k * 0.6) * 0.35);
        const size = 0.95 - Math.abs(a) * 0.17;
        const up = headroom(z) > 3;
        const p = P().add(rough(ico(size * 0.62), 0.1, k), '#8ba0a4', { s: [0.9, 1, 1.2] }).add(cone(size * 0.3, up ? size * 2.6 : size * 0.8, 4), '#9fb4b4', { p: [0, up ? size * 1.4 : size * 0.5, 0], r: [0, 0, 0.25] });
        for (const q of [-1, 1]) if (up) p.add(limb(curve([[0, 0, 0], [0, 0.4, q * size * 1.3], [0, -0.9, q * size * 1.9]], 4), taperRadii(4, size * 0.17, 0.04), { seg: 4 }), '#7f969c', { ao: 0 });
        s.put(p, { at: [x, 0.05 + (up ? 0.5 : 0), z], ry: -a });
      }
      s.put(skull(s, { tint: '#8ba0a4', eyes: glow, power: 2 }), { at: [0, -0.9, -17.6], k: 3.1 });
      s.lamp(glow, 34, 14, [0, 3.5, -13.4]);
    },
    () => { runeArch(); s.around(16, [13.6, 17], (x, z) => { const k = Math.min(s.range(1.2, 2.8), headroom(z)); s.put(coral(k, s.pick(['#5a4a78', '#3f6a78', '#6a4a68'])), { at: [x, -0.5, z] }); }); },
    () => { // jaws
      for (const [dy, flip] of [[0, 1], [6.8, -1]]) for (let k = 0; k < 13; k++) {
        const a = -1.35 + (k / 12) * 2.7;
        const [x, z] = [Math.sin(a) * 4.7, -17.4 + Math.cos(a) * 3];
        if (flip > 0 && Math.abs(x) < 2.2) continue;
        s.all.add(cone(0.42, flip > 0 ? 2.1 : 2.5, 5), '#a9b8b0', { p: [x, dy + flip * 0.7, z], r: [flip > 0 ? 0 : Math.PI, 0, 0] });
      }
      s.all.add(limb(curve([[-5.4, 6.4, -20], [-4.4, 7.6, -15.6], [0, 8.4, -13.8], [4.4, 7.6, -15.6], [5.4, 6.4, -20]], 10), taperRadii(10, 1, 1), { knots: 0.12, seed: 4 }), shade(stone, 0.85)).add(limb(curve([[-5.4, -0.2, -20], [-4.7, -0.5, -15.6], [-2.6, -0.7, -14.2]], 6), taperRadii(6, 0.9, 0.5), { knots: 0.1, seed: 6 }), shade(stone, 0.85)).add(limb(curve([[5.4, -0.2, -20], [4.7, -0.5, -15.6], [2.6, -0.7, -14.2]], 6), taperRadii(6, 0.9, 0.5), { knots: 0.1, seed: 7 }), shade(stone, 0.85));
      for (const x of [-3, 3]) s.all.lit(octa(0.42), glow, 2, { p: [x, 8.7, -14.2], s: [1.4, 0.7, 0.8] });
      jelly(3);
    },
    () => { // sunken ship
      runeArch();
      s.put(wreck(s, '#5a5058', glow), { at: [12.8, -0.9, -13], ry: 0.75, rz: 0.24, k: 1.25 });
      flank(s, [1.2], 14.4, () => coral(1.8, '#5a4a78'), 1, -0.4);
    },
    () => { runeArch(); flank(s, [0.6, 1.25], 14.2, () => gateRing(s, { r: 1.7, w: 0.42, depth: 0.5, tint: stone, glow, missing: 0.1 }), 1, 1.5); jelly(4); },
    () => { // the thing under the city
      const eye = P().add(rough(ico(3.3, 2), 0.1, 4), '#2f3f5a', { s: [1.4, 1, 0.8] }).add(cyl(1.9, 2.1, 0.5, 12), '#223048', { p: [0, 0.2, 2.35], r: [Math.PI / 2, 0, 0], s: [1.25, 1, 1] }).lit(new THREE.SphereGeometry(1.55, 12, 8), glow, 0.8, { p: [0, 0.2, 1.75], s: [1.2, 1, 0.75] }).lit(octa(0.95), '#04080f', 1, { p: [0, 0.2, 2.75], s: [0.42, 1.35, 0.3] });
      s.mover(eye, { at: [0, 0.6, -18.4] }, (g, tt) => { g.rotation.set(-0.35, Math.sin(tt * 0.35) * 0.18, 0); g.position.y = 0.6 + Math.sin(tt * 0.5) * 0.15; });
      [-2.3, -1.55, -1.05, -0.55, 0.5, 0.98, 1.5, 2.2].forEach((a, k) => {
        const [x, z] = s.at(a, 14.4 + (k % 2) * 0.8);
        const h = headroom(z) > 6 ? 7.4 - Math.abs(a) * 1.2 : 1.3;
        s.mover(tentacle(s, { h, r: h > 2 ? 0.95 : 0.4, tint: '#344a66', glow, curl: 0.75 + (k % 3) * 0.12 }), { at: [x, -0.6, z], ry: -a }, (g, tt) => { g.rotation.z = Math.sin(tt * 0.7 + k * 1.7) * 0.07; g.rotation.x = Math.cos(tt * 0.55 + k) * 0.06; });
      });
      s.lamp(glow, 46, 18, [0, 4, -14]);
    },
  ];
  landmarks[i]();
  // Kelp swaying at the waterline.
  s.around(16, [13.4, 16], (x, z) => { for (let k = 0; k < 3; k++) { const h = Math.min(s.range(1.4, 3.6), headroom(z)); s.put(banner(s, { w: 0.16, h, tint: s.pick(['#2f6a5a', '#2a5a68', '#3f7a5a']), bar: '#223' }), { at: [x + s.range(-0.5, 0.5), h - 0.5, z + s.range(-0.5, 0.5)], ry: s.rand() * 6 }); } }, { gate: 0.4 });
  s.lamp(glow, 14, 11, [-13.5, 1.4, -4]);
  s.lamp(glow, 14, 11, [13.5, 1.4, 2]);
  s.motes({ count: 120, area: [16, 3, 16], center: [0, 2.8, -2], color: [glow, '#cfe8ff'], power: 1.05, size: 0.08, rise: 0.22, sway: 0.5 });
  s.mist({ color: mix(haze, glow, 0.3), opacity: 0.16, radius: [13.5, 20], y: [-0.2, 0.6] });
}

// ======================================================================== 31-40
function frost(s, floor, i) {
  const t = i / 9;
  const ice = mix(by(i, ['#45647f', '#4a6a80', '#4a5f88']), '#465684', t);
  const snow = '#94a5c0';
  const haze = mix('#4a6488', '#2c3a68', t);
  const aurora = by(i, ['#6ff0c8', '#7fc8ff', '#b49aff']);
  s.haze(haze, 20, 50);
  s.sky({ zenith: '#0c1838', mid: '#2a4a7a', horizon: '#8fb0d0', ground: haze, glow: aurora, glowPower: 0.5, sun: [0.2, 0.5, -1] }, { count: 400, lowest: 0.1 });
  s.light({ hemi: ['#cfe0ff', '#4a5a7c', 1.35], key: ['#fff2e0', 2.3], rim: [aurora, 1.1] });
  s.gloss = 0.5;
  const tint = (x, z) => mix(ice, '#5f8098', smoothstep(s.stain(x * 1.2, z * 1.2), 0.45, 0.9) * 0.5);
  const kind = by(i, ['floes', 'terrace', 'floes', 'tiles']);
  if (kind === 'floes') s.pave(PAVING.flags(s.rand, { size: by(i, [2.6, 2.1, 2.3]), jitter: 0.46 }), { tint, gap: 0.045, bevel: 0.03, lift: 0.012, tone: 0.09, bed: 1.75, stains: 0.22, hue: 0.012 });
  if (kind === 'terrace') s.pave(PAVING.triangles(s.rand, { size: 2.6, angle: 0.3 }), { tint, gap: 0.05, bed: 1.5, tone: 0.1, stains: 0.22, hue: 0.012 });
  if (kind === 'tiles') s.pave(PAVING.rings(s.rand, { width: 1.8, size: 2.2 }), { tint, gap: 0.06, bed: 0.5, tone: 0.12, skip: 0.05, hue: 0.012 });
  const inlays = [null, () => INLAY.star(s, 6, 1, 7), null, () => INLAY.compass(s, 12, 7.4), () => INLAY.star(s, 6, 2, 9), null, () => INLAY.knot(s, 6, 7, 1.8), () => INLAY.runes(s, 16, 9), null, null];
  if (inlays[i]) s.inlay(inlays[i](), { tint: mix(ice, '#b4c8dc', 0.24), missing: 0.22 });
  s.cracks(kind === 'floes' ? 9 : 5, { tint: '#8fb0c8', width: 0.08, length: [3, 8] });
  // Wind-blown snow lying flat against the edge.
  for (let k = 0; k < 16; k++) {
    const a = s.rand() * TAU;
    const [x, z] = s.at(a, s.range(10.4, 11.6));
    const [l, w] = [s.range(0.9, 2.2), s.range(0.3, 0.7)];
    const pts = Array.from({ length: 8 }, (_, j) => { const q = (j / 8) * TAU; const [u, v] = [Math.cos(q) * l * s.range(0.8, 1.1), Math.sin(q) * w * s.range(0.8, 1.1)]; return [x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v]; });
    if (pts.every((p) => Math.hypot(...p) < 12.2)) s.ground.face(pts, 0.015, () => shade(mix(ice, snow, 0.55), 0.95));
  }
  const drop = floor === 33 || floor === 39;
  const bank = (x, z, r) => (z > 4 ? 0.3 : 0.35 + Math.max(0, r - 13.4) * 0.26) + Math.sin(x * 0.7 + z * 0.5) * 0.16;
  s.terrain({ inner: drop ? 8 : 11.6, deep: drop, tint: (x, z, y) => (drop ? mix(haze, snow, 0.2 + 0.4 * smoothstep(s.stain(x, z), 0.4, 0.7)) : mix(snow, '#7f96b8', smoothstep(y, 0.5, 0) * 0.6)), height: drop ? (x, z) => -9 + Math.sin(x * 0.5) + Math.cos(z * 0.4) : bank, step: 1.25 });
  if (drop) {
    s.cliff({ tint: mix(ice, '#a8c8e0', 0.3), depth: 10, spread: 0.9 });
    s.kerb({ tint: mix(ice, snow, 0.55), h: 0.26, missing: 0.15, size: 1.9 });
    s.ledge(mix(ice, snow, 0.3), { depth: 9 });
    s.around(9, [17, 22], (x, z) => { const h = s.range(8, 13); s.all.add(rough(cone(s.range(1.6, 2.8), h, 6), 0.3, Math.floor(s.rand() * 99)), mix(ice, snow, 0.35), { p: [x, z > 3 ? -11 + h * 0.35 : -8 + h / 2, z] }); });
  } else s.rocks(20, [12.7, 13.6], [0.5, 1], mix(ice, '#8fa4c0', 0.4), { moss: snow, flat: 0.8 });

  const spikes = (n, r = [13.6, 17], o = {}) => s.around(n, r, (x, z) => { const h = Math.min(s.range(2, 5.4), headroom(z)); s.put(crystal(s, { n: 5, h, r: 0.2 + h * 0.09, tint: '#3f6a92', tip: '#c8e4f4', glow: h > 2.4 ? 1.1 : 0, ...o }), { at: [x, 0, z] }); });
  const iceArch = () => {
    for (const [o, k] of [[0, 1], [0.8, 0.7]]) s.all.add(limb(curve([[-4.3, -0.4, -14.8 - o], [-3.9, 4, -15 - o], [0, 6.9 - o, -15.2 - o], [3.9, 4, -15 - o], [4.3, -0.4, -14.8 - o]], 12), Array.from({ length: 13 }, (_, j) => k * (1.35 - Math.sin((j / 12) * Math.PI) * 0.6)), { knots: 0.14, seed: 6, seg: 6 }), (x, y) => mix('#4a7aa4', '#d0e6f2', clamp(y / 7, 0, 1)), { ao: 0.1 });
    for (let x = -3; x <= 3; x += 0.55) { const h = s.range(0.5, 1.7) * (1.2 - Math.abs(x) * 0.12); s.all.add(cone(0.15, h, 5), '#c4def0', { p: [x, 5.9 - x * x * 0.16 - h / 2, -14.8], r: [Math.PI, 0, 0], ao: 0 }); }
  };
  const pine = (x, z) => { const h = s.range(4, 7); s.all.add(cyl(0.16, 0.24, h * 0.3, 5), '#4a4256', { p: [x, h * 0.15, z] }); for (let k = 0; k < 4; k++) s.all.add(rough(cone(h * (0.27 - k * 0.05), h * 0.34, 7), 0.07, k + 2), (px, py) => (py > h * (0.36 + k * 0.17) ? color(snow) : color('#3a5668')), { p: [x, h * (0.34 + k * 0.18), z], ao: 0.3 }); };
  const landmarks = [
    () => { iceArch(); s.around(16, [16, 22], pine, { near: false, gate: 0.4 }); },
    () => { iceArch(); for (const [a, w] of [[-0.75, 5], [0.7, 4], [1.25, 3.4]]) { const [x, z] = s.at(a, 16.5); const p = P(); for (let k = 0; k < 9; k++) p.add(rough(cone(s.range(0.35, 0.65), s.range(5, 8), 6), 0.08, k), (px, py) => mix('#5a8ab0', '#dcecf4', clamp(py / 7, 0, 1)), { p: [(k - 4) * (w / 9), 3.6, s.range(-0.3, 0.3)], r: [Math.PI, 0, 0], ao: 0 }); p.add(rough(box(w + 1.6, 1.6, 2.4), 0.2, 4), mix(ice, snow, 0.5), { p: [0, 7.2, -0.8] }); s.put(p, { at: [x, 0, z], ry: -a }); } },
    () => { // a ship caught by the ice, seen beyond the drop
      spikes(8, [12.9, 13.6]);
      s.put(wreck(s, '#6a5e64', aurora), { at: [16.4, -8.4, -13], ry: 0.6, rz: 0.2, k: 1.7 });
      s.put(arch(s, { w: 5.2, h: 4.4, tint: mix(ice, '#8aa8c4', 0.35), keep: [0.2, 0.85] }), { at: [0, 0, -14.6] });
    },
    () => { flank(s, [0.24, 0.62, 1.02, 1.42], 13.9, (side) => P().add(limb(curve([[0, -0.4, 0], [side * 0.9, 2.6, 0.2], [side * 0.5, 5, 0.9], [side * -0.7, 6.4, 1.9]], 9), taperRadii(9, 0.55, 0.06), { knots: 0.05, seed: 3 }), (x, y) => mix('#8f8a92', '#dcd8d4', clamp(y / 5, 0, 1)), { ao: 0.2 })); spikes(9, [14.6, 18]); },
    () => { // palace doors
      const g = arch(s, { w: 5.8, h: 6.2, depth: 1.8, pier: 1.6, tint: mix(ice, '#9cb8d4', 0.35), style: 'pointed', trim: '#d4e4f0' });
      for (const x of [-1.45, 1.45]) g.add(box(2.8, 8.4, 0.4), '#34507a', { p: [x, 4.2, -0.6] }).add(box(1.9, 6.6, 0.3), '#46689a', { p: [x, 3.9, -0.32] }).lit(octa(0.3), aurora, 1.7, { p: [x * 0.35, 3.6, 0], s: [0.7, 1.8, 0.5] });
      s.put(g, { at: [0, 0, -15] });
      colonnade(s, { n: 15, r: 13.9, h: 5.4, tint: mix(ice, '#9cb8d4', 0.45), ruin: 0.15, sides: 6 });
    },
    () => { iceArch(); spikes(24, [13.4, 18.5], { n: 7 }); },
    () => { iceArch(); flank(s, [0.46, 0.8, 1.14, 1.48], 13.9, () => statue(s, { tint: mix(ice, '#9cb4cc', 0.5), accent: '#c4d8e6', plinth: 0.3, headless: s.rand() < 0.2 }).merge(crystal(s, { n: 4, h: 1.5, r: 0.36, tint: '#4a7aa4', tip: '#d4e8f4', spread: 1.6 }), {})); },
    () => { // a sword the size of a tower, driven into the ice
      s.put(greatsword(s, { tint: '#8fa6c0', l: 13, edge: '#46608a', glow: aurora }), { at: [0, -2, -17.6], rz: 0.12, rx: -0.08 });
      for (const [x, z, h] of [[-2.8, -16, 3.4], [2.6, -16.4, 2.8], [-1, -15.4, 1.8], [1.4, -15.4, 1.6]]) s.put(crystal(s, { n: 5, h, r: 0.55, tint: '#3f6a92', tip: '#c8e4f4', glow: 1.2 }), { at: [x, 0, z] });
      s.around(9, [14, 17], (x, z) => { if (headroom(z) > 3) s.put(greatsword(s, { tint: '#7f94ae', l: s.range(2.6, 4) }), { at: [x, -0.5, z], rz: s.range(-0.3, 0.3), ry: s.rand() * 6 }); });
    },
    () => { s.put(throne(s, { tint: mix(ice, '#9cb8d4', 0.5), seat: '#34507a', accent: '#cfe4f0', h: 8 }), { at: [0, 0.6, -17] }); s.around(16, 14.4, (x, z) => s.foot(x, z, mix(ice, snow, 0.3), 1.2, 9), { jitter: 0.1 }); s.put(stairs(s, { w: 8, n: 4, rise: 0.2, run: 0.7, tint: mix(ice, snow, 0.4) }), { at: [0, 0, -13.4] }); s.around(16, 14.4, (x, z) => { const h = Math.min(s.range(2, 4.6), headroom(z)); s.put(crystal(s, { n: 5, h, r: 0.2 + h * 0.09, tint: '#3f6a92', tip: '#c8e4f4', glow: h > 2.4 ? 1.1 : 0 }), { at: [x, 0, z] }); }, { jitter: 0.1 }); },
    () => { // the ice dragon, asleep with its neck round the ring
      const hide = (x, y) => mix('#3a5c86', '#98b6ce', clamp((y + 0.4) / 2.8, 0, 1));
      const body = P();
      const pts = [];
      for (let k = 0; k <= 26; k++) { const a = -2.75 + (k / 26) * 2.95; const [x, z] = s.at(a, 14.4 + (k > 22 ? (k - 22) * 0.12 : 0)); pts.push([x, Math.min(0.55 + Math.sin((k / 26) * Math.PI) * 0.5, headroom(z) * 0.28), z]); }
      const radii = pts.map((p, k) => Math.min(0.24 + 1.35 * Math.sin((k / 26) ** 0.8 * Math.PI * 0.82), headroom(p[2]) * 0.56));
      body.add(limb(pts, radii, { seg: 8, knots: 0.05, seed: 2 }), hide, { ao: 0.1 });
      pts.forEach(([x, y, z], k) => { if (k % 1 === 0 && k > 1) body.add(cone(radii[k] * 0.32, Math.min(radii[k] * 1.4, headroom(z) * 0.34), 4), '#dcecf4', { p: [x, y + radii[k] * 1.25, z], ao: 0 }); });
      s.put(body);
      s.put(skull(s, { tint: '#8fb0c8', eyes: aurora, power: 1.5, dark: '#1c2c48' }), { at: [4.6, 0, -14.8], ry: -0.4, k: 1.9 });
      const wing = P();
      for (let k = 0; k < 5; k++) wing.add(limb(curve([[0, 0, 0], [1.6 + k * 0.8, 4.4 - k * 0.5, -0.4], [2.4 + k * 1.9, 7.4 - k * 1.6, 0]], 6), taperRadii(6, 0.24, 0.05), { seg: 5 }), '#8fb0cc', { ao: 0 });
      for (let k = 0; k < 4; k++) { const [a, b] = [k, k + 1].map((q) => [2.4 + q * 1.9, 7.4 - q * 1.6]); wing.add(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, a[0] * 0.95, a[1] * 0.95, 0.05, b[0] * 0.92, b[1] * 0.92, 0.05, 0, 0, 0, b[0] * 0.92, b[1] * 0.92, 0.04, a[0] * 0.95, a[1] * 0.95, 0.04]), 3)), '#5f86ac', { ao: 0 }); }
      s.put(wing, { at: [-9.4, 1, -12.6], ry: 2.6 });
      s.put(wing, { at: [-12.8, 1, -7.6], ry: 1.9, k: 0.9 });
      spikes(8, [16, 19]);
      s.lamp(aurora, 12, 12, [2, 4, -12]);
    },
  ];
  landmarks[i]();
  s.lamp(aurora, 12, 14, [0, 4.6, -14]);
  // Aurora curtains.
  for (let k = 0; k < 3; k++) {
    const g = new THREE.PlaneGeometry(46, 9, 40, 1);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const hue = [color(aurora), color('#8f9cff'), color('#6fe0d8')][k];
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v);
      pos.setZ(v, Math.sin(x * 0.22 + k * 2) * 3);
      const f = pos.getY(v) < 0 ? 0.42 * (0.5 + 0.5 * Math.sin(x * 0.9 + k)) : 0;
      col.set([hue.r * f, hue.g * f, hue.b * f], v * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false })));
    m.position.set(0, 14 + k * 3, -30 - k * 6);
    s.tick((tt) => { m.position.x = Math.sin(tt * 0.08 + k * 2) * 4; });
  }
  s.motes({ count: 200, area: [17, 5, 16], center: [0, 4.6, 0], color: '#e8f2ff', power: 0.95, size: 0.085, rise: by(i, [-0.5, -0.9, -0.35]), sway: 0.7 });
  s.mist({ color: '#c8d8ec', opacity: 0.16, radius: [13.5, 20], y: [0.2, 0.8] });
}

// ======================================================================== 41-50
function celestial(s, floor, i) {
  const t = i / 9;
  const marble = mix(by(i, ['#5f6178', '#66607a', '#58647a']), '#58567a', t);
  const pale = '#b4b0c8';
  const brass = '#94887e';
  const voidTint = mix('#1a1c4c', '#2a1850', t);
  const star = by(i, ['#cfe0ff', '#e4d0ff', '#c4f0f0']);
  s.haze(voidTint, 24, 62);
  s.sky({ zenith: '#0e1038', mid: mix('#3a3a84', '#5a3a8a', t), horizon: mix('#8f86c8', '#b88ac0', t), ground: voidTint, glow: '#ffd0e0', glowPower: 0.5, sun: [-0.4, 0.15, -1], nebula: [by(i, ['#5a5290', '#466a90', '#7a5484']), by(i, ['#4a7a98', '#805a84'])] }, { count: 2200, size: 2.8 });
  s.light({ hemi: ['#d0ccee', '#4a4678', 1.3], key: ['#fff0e0', 2.4], rim: ['#a8c0ff', 1.3] });
  s.gloss = 0.6;
  const tint = (x, z) => banded(marble, mix(marble, pale, 0.16), by(i, [3, 5.4, 8.4]), by(i, [4.6, 7, 10]))(x, z);
  const beds = [
    () => PAVING.sunflower(s.rand, { count: 230 }),
    () => PAVING.grid(s.rand, { size: 2.1, angle: 0 }),
    () => PAVING.rings(s.rand, { width: 1.55, size: 2 }),
    () => PAVING.hex(s.rand, { size: 1.4 }),
    () => PAVING.flags(s.rand, { size: 2.2, jitter: 0.25 }),
  ];
  s.pave(by(i, beds)(), { tint, gap: 0.045, tone: 0.08, stains: 0.2, bed: 0.4 });
  const inlays = [() => INLAY.compass(s, 16, 8), () => INLAY.star(s, 8, 3, 9), () => INLAY.crescent(s, 7.6), () => INLAY.rays(s, 20), () => INLAY.stars(s, 7), () => INLAY.rose(s, 10, 9), () => INLAY.knot(s, 9, 7.6, 1.6), () => INLAY.crescent(s, 8.4), () => INLAY.star(s, 12, 5, 9.4), () => INLAY.rings(s, [2, 3.6, 5.4, 7.6, 10.2], 0.1)];
  s.inlay(inlays[i](), { tint: mix(marble, pale, 0.36), missing: 0.16 });
  if (floor !== 45) s.cracks(4, { tint: '#1c1a3c' });
  s.kerb({ tint: mix(marble, pale, 0.4), h: 0.24, size: by(i, [1.4, 2.2, 1.7]), missing: by(i, [0, 0.16, 0.08]) });
  const rim = [42, 43, 44, 46, 48, 50].includes(floor) ? s.apron({ tint: marble }) : 12.35;
  s.cliff({ tint: mix(marble, '#8f88b4', 0.4), depth: 8, spread: 0.35, rows: 6, jag: 0.5, r: rim });
  if (rim > 13) s.ledge(marble, { w: 8, d: 6.4, depth: 4 });
  else for (let k = 0; k < 4; k++) s.all.add(rough(box(3.4 - k * 0.3, 0.4, 0.9), 0.05, k), mix(marble, pale, 0.25), { p: [s.range(-0.3, 0.3), -0.25 - k * 0.12, -13 - k * 1.25], r: [0, s.range(-0.1, 0.1), 0] });

  // Broken pieces of the same temple, still in the air.
  const chunk = (k) => {
    const p = island(s, { r: 1.3, depth: 2.2, tint: shade(marble, 0.85), top: mix(marble, pale, 0.35) });
    if (k % 3 === 0) p.merge(column(s, { h: 3.4, r: 0.3, tint: mix(marble, pale, 0.55), broken: k % 2 === 0, cap: k % 2 === 1, base: true }));
    if (k % 3 === 1) p.merge(arch(s, { w: 1.2, h: 1.5, pier: 0.34, depth: 0.5, course: 0.36, tint: mix(marble, pale, 0.5), keep: [0, 0.7] }));
    if (k % 3 === 2) p.merge(fallenColumn(s, { l: 2, r: 0.26, tint: mix(marble, pale, 0.5) }), { at: [0, 0.05, 0], ry: k });
    return p;
  };
  s.around(9, [16.5, 24], (x, z, ry, a, k) => {
    const y = z > 2 ? s.range(-8, -4) : s.range(-3, 2.5);
    s.mover(chunk(k), { at: [x, y, z], ry, k: s.range(0.9, 1.8) }, (g, tt) => { g.position.y = y + Math.sin(tt * 0.35 + k * 1.9) * 0.4; g.rotation.y = ry + Math.sin(tt * 0.1 + k) * 0.2; });
  }, { gate: 0.3 });
  s.clouds(9, { y: [-13, -8], r: [8, 26], size: [2.4, 4.6], lit: '#8f86bc', under: '#40387a' });

  const portal = (r = 3.5) => {
    s.put(gateRing(s, { r, w: 0.8, depth: 1, tint: mix(marble, pale, 0.45), glow: star, n: 20 }), { at: [0, r + 0.1, -14.8] });
    const veil = P();
    for (let k = 0; k < 5; k++) veil.lit(torus((r - 0.55) * (1 - k * 0.19), 0.05, 26), star, 1.1 - k * 0.12);
    s.mover(veil, { at: [0, r + 0.1, -14.8] }, (g, tt) => { g.children.forEach((c) => { c.rotation.z = tt * 0.3; }); g.scale.setScalar(1 + Math.sin(tt * 1.3) * 0.02); });
    s.lamp(star, 24, 13, [0, 3.6, -13.6]);
  };
  const temple = mix(marble, pale, 0.5);
  const landmarks = [
    () => portal(),
    () => { colonnade(s, { n: 17, r: 13.1, h: 5.6, rad: 0.42, tint: temple, ruin: 0.2, sides: 9 }); s.put(arch(s, { w: 5.2, h: 5.4, tint: temple, style: 'flat', depth: 1.4, trim: brass }), { at: [0, 0, -14] }); },
    () => { for (const x of [-1, 1]) s.put(statue(s, { tint: temple, wings: true, eyes: star, accent: brass }), { at: [x * 4.7, 0, -14], ry: x * -0.3, k: 1.35 }); portal(2.7); },
    () => { // sundial
      s.put(P().add(taper(0.3, 3.2, 9, 0.2, 0.5, -3), brass, { p: [0, 4.3, 0] }), { at: [0, 0, -15.4] });
      s.around(12, 13.3, (x, z, ry) => { const h = Math.min(2.2, headroom(z) - 0.75); s.put(obelisk(s, { h, w: 0.6, tint: temple, glow: h > 2 ? star : null }), { at: [x, 0, z], ry }); }, { jitter: 0 });
    },
    () => { portal(3.2); flank(s, [0.7, 1.35], 13.6, () => gateRing(s, { r: 1.1, w: 0.26, depth: 0.3, tint: brass, n: 14, glow: star }), 1, 1.5); },
    () => { // ribs of a fallen dome
      for (let k = 0; k < 9; k++) { const a = -1.45 + k * 0.3625; if (Math.abs(a) < 0.1) continue; const [x, z] = s.at(a, 13.4); const top = s.range(0.45, 1); const pts = curve([[x, -0.2, z], [x * 1.03, 4.5, z * 1.03], [x * 0.97, 8, z * 0.97]], 9).slice(0, Math.round(4 + top * 6)); s.all.add(limb(pts, taperRadii(pts.length - 1, 0.46, 0.34), { seg: 4 }), temple, { ao: 0.1 }); }
      s.put(arch(s, { w: 5, h: 4.6, tint: temple, trim: brass }), { at: [0, 0, -14.6] });
    },
    () => { // two hands lifting the arena
      for (const side of [-1, 1]) { const p = P(); for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) p.add(taper(0.72, 0.8, 2 - j * 0.25, 0.7, 0.78), shade(temple, 0.92 + j * 0.06), { p: [(f - 1.5) * 0.98, 0.1 + j * 1.75, 0.3 + j * j * 0.34], r: [0.12 + j * 0.3, 0, 0] }); s.put(p, { at: [side * 14.9, -1.2, -4.4], ry: -side * 1.3 }); }
      portal(3);
    },
    () => { // the grounded moon
      const c = new THREE.Shape(); c.absarc(0, 0, 4.6, 0.5, TAU - 0.5, false); c.absarc(2.1, 0, 3.4, TAU - 0.72, 0.72, true);
      const g = new THREE.ExtrudeGeometry(c, { depth: 0.9, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 1, curveSegments: 14 });
      s.mover(P().add(g, temple, { ao: 0.1 }).lit(octa(0.42), star, 2, { p: [2.1, 0, 0.45], s: [1, 1.8, 1] }), { at: [6.4, 1.2, -18.6] }, (o, tt) => { o.position.y = 1.2 + Math.sin(tt * 0.5) * 0.25; o.rotation.x = -0.4; });
      s.lamp(star, 26, 14, [6, 4, -15]);
      flank(s, [0.5, 1.1], 13.5, () => column(s, { h: 4.6, r: 0.4, tint: temple, band: brass }));
    },
    () => { // hanging lamps like small planets
      portal(3.2);
      s.around(9, 14.2, (x, z, ry, a, k) => { if (headroom(z) < 3) return; const p = P().add(ico(0.62, 1), s.pick(['#8f86b8', '#7fa0b8', '#b48fa8']), { ao: 0.3 }).add(torus(1, 0.05, 18), brass, { r: [1.2, 0.3, 0] }); const y = s.range(2.4, 4.4); s.mover(p, { at: [x, y, z] }, (g, tt) => { g.rotation.y = tt * 0.4 + k; g.position.y = y + Math.sin(tt * 0.6 + k) * 0.25; }); });
    },
    () => { // the great orrery
      const y = 0.8;
      s.put(column(s, { h: 3.2, r: 0.7, tint: brass, sides: 10 }), { at: [0, -4, -22.4] });
      const sun = P().lit(ico(1.3, 1), '#eadcff', 1.5);
      s.mover(sun, { at: [0, y, -22.4] }, (g, tt) => { g.rotation.y = tt * 0.2; });
      [[2.6, 0.32, '#8fa8c8', 0.55], [4.2, 0.55, '#a88fc0', -0.36], [6, 0.8, '#7fb0a8', 0.24], [8, 0.6, '#c49aa8', -0.17]].forEach(([r, size, c, v], k) => {
        const p = P().add(torus(r, 0.09, 44), brass, { ao: 0 }).add(ico(size, 1), c, { p: [r, 0, 0], ao: 0.2 });
        if (k === 2) p.add(torus(size * 1.6, 0.07, 18), pale, { p: [r, 0, 0], r: [1.1, 0.4, 0], ao: 0 });
        s.mover(p, { at: [0, y, -22.4] }, (g, tt) => { g.rotation.set(1.15 + k * 0.13, k * 0.2, tt * v); });
      });
      s.lamp('#e4d8ff', 40, 20, [0, 4, -17]);
      s.around(12, 13.2, (x, z, ry) => { const h = Math.min(3.4, headroom(z) - 0.75); s.put(obelisk(s, { h, w: 0.6, tint: temple, glow: h > 3 ? star : null }), { at: [x, 0, z], ry }); }, { jitter: 0, gate: 0.5 });
    },
  ];
  landmarks[i]();
  s.motes({ count: 110, area: [18, 6, 18], center: [0, 1, 0], color: [star, '#ffe0f0'], power: 1.3, size: 0.09, rise: 0.12, blink: 0.5 });
}

// ======================================================================== 51-75
const HERALDRY = [
  ['#2f5a62', '#9fb4b0'], ['#4f3568', '#b4a4c0'], ['#3a5a44', '#aab49a'], ['#34497c', '#a4b0cc'],
  ['#5c2f4c', '#c0a4b0'], ['#56586a', '#c4c4c8'], ['#285058', '#c0b49a'], ['#4a3a5a', '#a8b8c4'],
];
function kings(s, floor, i) {
  const t = i / 24;
  const [house, metal] = by(i, HERALDRY);
  const stone = mix(by(i, ['#4c4862', '#4a4e66', '#544a60', '#464a5c', '#50506a']), '#403a58', t * 0.7);
  const wall = shade(stone, 0.9);
  const pewter = '#8d8590';
  const haze = mix('#221c3a', '#1a1232', t);
  const open = floor === 75 || i % 6 === 5;
  s.flameColor = by(i, ['#9fd0ff', '#c0b0ff', '#a0f0dc', '#e8dcff']);
  s.haze(haze, 20, 46);
  s.sky({ zenith: '#120c28', mid: '#3a2858', horizon: '#8a5a80', ground: haze, glow: '#e0a0b0', glowPower: 0.5, sun: [0, 0.2, -1] }, open && { count: 600 });
  s.light({ hemi: ['#c8bcf0', '#3c3250', 1.3], key: [mix('#ffe6cc', '#e8dcff', t), 2.7], rim: [mix(house, '#a8c0ff', 0.6), 1.5] });
  s.gloss = 0.42;
  const alt = mix(stone, house, 0.32);
  const kinds = [
    () => s.pave(PAVING.grid(s.rand, { size: 2, angle: Math.PI / 4 }), { tint: (x, z) => { const [u, v] = [(x + z) / 2.828, (z - x) / 2.828]; return (Math.floor(u) + Math.floor(v)) & 1 ? stone : alt; }, tone: 0.05, stains: 0.18, gap: 0.035 }),
    () => s.pave(PAVING.rings(s.rand, { width: 1.36, size: 1.9 }), { tint: (x, z) => (Math.floor(Math.hypot(x, z) / 1.36 + 0.2) % 3 === 1 ? alt : stone), tone: 0.06, stains: 0.18, gap: 0.035 }),
    () => s.pave(PAVING.herring(s.rand, { size: 1.05, angle: Math.PI / 4 }), { tint: (x, z, k) => (k % 2 ? stone : mix(stone, alt, 0.6)), tone: 0.07, stains: 0.18, gap: 0.035 }),
    () => s.pave(PAVING.courses(s.rand, { width: 2, length: [2.6, 4] }), { tint: (x) => (Math.abs(x) < 2.6 ? mix(house, stone, 0.45) : stone), tone: 0.06, stains: 0.18, gap: 0.035 }),
    () => s.pave(PAVING.hex(s.rand, { size: 1.5 }), { tint: (x, z, k) => (k % 7 === 3 ? alt : stone), tone: 0.05, stains: 0.18, gap: 0.035 }),
  ];
  by(i, kinds)();
  const inlays = [
    () => INLAY.crown(s), () => INLAY.star(s, 8, 3, 9), () => INLAY.key(s, 9.4), () => INLAY.compass(s, 8, 8), () => INLAY.lattice(s, 3.2), () => INLAY.rose(s, 8, 9),
    () => INLAY.knot(s, 8, 8, 1.6), () => INLAY.chevrons(s), () => INLAY.rays(s, 20), () => INLAY.star(s, 5, 2, 9), () => INLAY.rings(s, [4, 4.6, 9.6, 10.2]),
  ];
  s.inlay(by(floor === 75 ? 0 : i, inlays)(), { tint: mix(stone, metal, 0.42), missing: 0.06, width: 0.9 });
  s.cracks(2 + Math.round(t * 5), {});
  s.kerb({ tint: mix(stone, pewter, 0.4), h: 0.24, size: 2 });

  // What lies past the kerb: raised tiers, a sunken moat of dark, or a fall to the hall below.
  const edge = floor === 75 ? 'height' : by(i, ['tiers', 'moat', 'floor', 'height']);
  if (edge === 'tiers') {
    s.put(P().add(box(7, 0.4, 5.6), wall, { p: [0, -0.24, -14.6] }));
    for (let k = 0; k < 3; k++) s.ringWall({ tint: shade(wall, 1 - k * 0.06), r: 13.2 + k * 1.05, thick: 1.05, block: 2, course: 0.42, top: () => 0.45 + k * 0.45, gate: 0.27 });
    s.terrain({ inner: 15.6, tint: () => shade(wall, 0.6), height: () => 0.9, step: 1.6 });
  }
  if (edge === 'floor') s.terrain({ inner: 11.6, tint: () => shade(wall, 0.7), height: () => -0.05, step: 1.5, vary: 0.04 });
  if (edge === 'moat') {
    s.cliff({ tint: wall, depth: 4, spread: 1, jag: 0.05 });
    s.water({ y: -0.8, tint: mix('#141428', house, 0.25), crest: mix(house, '#8f9ccc', 0.4), wave: 0.08, rough: 0.4 });
    s.put(P().add(box(5.4, 0.4, 5), wall, { p: [0, -0.24, -14.6] }));
  }
  if (edge === 'height') {
    s.cliff({ tint: wall, depth: 16, spread: 0.94, jag: 0.08, rows: 9, seg: 36 });
    s.terrain({ inner: 11, tint: (x, z) => ((Math.floor(x / 3) + Math.floor(z / 3)) & 1 ? shade(wall, 0.42) : shade(house, 0.35)), height: () => -15, step: 1.5, vary: 0.03 });
    s.around(16, 19, (x, z) => { const top = z > 3 ? -5 : 5.5; s.put(column(s, { h: 15 + top, r: 0.8, tint: wall, cap: true, band: metal }), { at: [x, -15, z] }); if (top > 0) s.put(banner(s, { w: 1.5, h: 4.6, tint: house, emblem: metal }), { at: [x * 0.955, top - 0.4, z * 0.955], ry: Math.atan2(-x, -z) }); }, { jitter: 0, gate: 0.3 });
    s.put(P().add(box(5, 0.5, 8), wall, { p: [0, -0.3, -16.2] }));
  }
  const base = edge === 'tiers' ? 1.35 : edge === 'moat' ? -0.8 : 0;
  const ringR = edge === 'tiers' ? 16.6 : edge === 'height' ? 15.2 : 14.6;

  // The hall itself.
  if (!open && edge !== 'height') s.ringWall({ tint: shade(wall, 0.82), r: ringR + 2.4, thick: 1, block: 2.2, course: 0.95, top: (a) => 9.5 + Math.sin(a * 7), gate: 0.2 });
  const at = (a, r, y = base) => { const [x, z] = s.at(a, r); return [x, y, z]; };
  const pairs = (angles, make, k = 1, r = ringR) => { for (const a of angles) for (const side of [-1, 1]) { const p = at(a * side, r); if (headroom(p[2]) <= 4) continue; if (edge === 'height') s.foot(p[0], p[2], wall, r < 14 ? 0.6 : 1.7 * k, 15); s.put(make(side, a), { at: p, ry: -a * side, k }); } };
  if (edge !== 'height') colonnadeAt(s, { n: by(i, [14, 18, 16]), r: ringR + 1, h: 7.5, rad: 0.6, tint: mix(wall, pewter, 0.15), band: metal, base, sides: by(i, [8, 6, 10]) });
  for (const a of [0.42, 0.86, 1.3, 1.74]) for (const side of [-1, 1]) { const [x, , z] = at(a * side, ringR + (edge === 'height' ? -0.9 : 0.35)); if (z < 4 && edge !== 'height') s.put(banner(s, { w: 1.6, h: 4.6, tint: house, emblem: metal }), { at: [x, base + 7.2 - (edge === 'height' ? 1 : 0), z], ry: -a * side }); }

  const door = () => {
    const g = arch(s, { w: 5.4, h: 5.8, depth: 1.8, pier: 1.7, tint: mix(wall, pewter, 0.2), trim: metal, style: by(i, ['round', 'pointed', 'flat']) });
    for (const x of [-1.35, 1.35]) { g.add(box(2.6, 8, 0.36), '#5a5260', { p: [x, 4, -0.5] }); for (let k = 0; k < 4; k++) g.add(box(1.9, 1.3, 0.2), shade(pewter, 0.8), { p: [x, 1.2 + k * 1.75, -0.28] }).add(octa(0.26), metal, { p: [x, 1.2 + k * 1.75, -0.14], s: [1, 1, 0.5] }); }
    s.put(g, { at: [0, Math.max(0, base - 0.3), -15.2] });
  };
  const seat = (h = 7) => { s.put(stairs(s, { w: 7, n: 5, rise: 0.3, run: 0.7, tint: mix(wall, pewter, 0.25) }), { at: [0, 0, -13.2] }); s.put(throne(s, { tint: mix(wall, pewter, 0.35), seat: house, accent: metal, h }), { at: [0, 1.5, -17.4] }); };
  const piece = (kind) => { // chess pieces taller than a hero
    const c = kind % 2 ? mix(house, '#d0ccd8', 0.55) : shade(house, 0.85);
    const p = P().add(new THREE.LatheGeometry([[0.95, 0], [0.95, 0.3], [0.6, 0.55], [0.42, 1.2], [0.36, 2.2], [0.62, 2.45], [0.4, 2.6]].map(([x, y]) => new THREE.Vector2(x, y)), 9), c);
    if (kind % 4 === 0) p.add(rough(ico(0.5, 1), 0.02, 1), c, { p: [0, 3, 0] });
    if (kind % 4 === 1) for (let k = 0; k < 6; k++) p.add(box(0.26, 0.42, 0.26), c, { p: [Math.cos(k * 1.05) * 0.42, 3.05, Math.sin(k * 1.05) * 0.42] });
    if (kind % 4 === 2) p.add(cone(0.44, 1, 7), c, { p: [0, 3.1, 0] }).add(octa(0.14), metal, { p: [0, 3.7, 0] });
    if (kind % 4 === 3) { for (let k = 0; k < 7; k++) p.add(cone(0.12, 0.7, 4), c, { p: [Math.cos(k * 0.9) * 0.38, 3, Math.sin(k * 0.9) * 0.38], r: [Math.sin(k * 0.9) * 0.3, 0, -Math.cos(k * 0.9) * 0.3] }); p.add(box(0.12, 0.6, 0.12), metal, { p: [0, 3.4, 0] }).add(box(0.36, 0.12, 0.12), metal, { p: [0, 3.5, 0] }); }
    return p;
  };
  const motifs = [
    () => { seat(); pairs([0.62, 1.08, 1.5], () => statue(s, { tint: mix(wall, pewter, 0.4), accent: metal })); },
    () => { door(); pairs([0.5, 0.95, 1.4], (side, a) => piece(Math.round(a * 10) + (side > 0 ? 1 : 0)), 1.15); },
    () => { // fallen crown
      const p = P().add(cyl(2.7, 2.5, 1.2, 14).toNonIndexed(), metal, { p: [0, 0.6, 0] }).add(torus(2.7, 0.16, 16), shade(metal, 1.12), { p: [0, 1.2, 0], r: [Math.PI / 2, 0, 0] });
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; p.add(taper(0.06, 1.05, k % 2 ? 1.3 : 2, 0.08, 0.16), metal, { p: [Math.cos(a) * 2.66, 2.1, Math.sin(a) * 2.66], r: [0, -a + Math.PI / 2, 0] }).add(octa(0.24), mix(house, '#dfe4ff', 0.45), { p: [Math.cos(a) * 2.82, 0.6, Math.sin(a) * 2.82] }); }
      s.put(p, { at: [0, 0.4 + Math.max(0, base), -17.6], rx: 0.34, rz: 0.2, k: 1.35 });
    },
    () => { door(); pairs([0.55, 1, 1.45], () => { const p = P().add(box(1.9, 0.9, 3.4), mix(wall, pewter, 0.3), { p: [0, 0.45, 0] }).add(box(2.15, 0.26, 3.7), mix(wall, pewter, 0.5), { p: [0, 1.02, 0] }); p.add(taper(0.5, 0.8, 2.6, 0.3, 0.4), pewter, { p: [0, 1.3, 0], r: [Math.PI / 2, 0, 0] }).add(ico(0.3), pewter, { p: [0, 1.4, -1.3] }).merge(greatsword(s, { tint: metal, l: 2.2 }), { at: [0, 1.62, 1.1], rx: -Math.PI / 2 }); return p; }); },
    () => { // hall of spears and shields
      door();
      pairs([0.44, 0.72, 1, 1.28, 1.56], (side, a) => { const p = P(); for (const x of [-0.35, 0.35]) p.add(cyl(0.06, 0.07, 5.4, 5), '#5a4a50', { p: [x, 2.5, 0], r: [0, 0, -x * 0.5] }).add(cone(0.16, 0.7, 4), metal, { p: [x * 2.35, 5.35, 0], r: [0, 0, -x * 0.5] }); return p.add(cyl(1, 1, 0.16, 8), a % 0.56 < 0.2 ? house : pewter, { p: [0, 2.3, 0.2], r: [Math.PI / 2, 0, 0] }).add(octa(0.34), metal, { p: [0, 2.3, 0.34], s: [1, 1, 0.6] }).add(torus(0.98, 0.07, 14), metal, { p: [0, 2.3, 0.28] }); });
    },
    () => { // pipes of a great organ
      for (let k = -9; k <= 9; k++) { const h = 9 - Math.abs(k) * 0.42 + (k % 2) * 0.4; if (Math.abs(k) < 3) { s.all.add(cyl(0.3, 0.3, h - 4.8, 7), shade(pewter, s.range(0.9, 1.15)), { p: [k * 0.74, 4.8 + (h - 4.8) / 2, -16.6 + Math.abs(k) * 0.08] }); continue; } s.all.add(cyl(0.3, 0.3, h, 7), shade(pewter, s.range(0.9, 1.15)), { p: [k * 0.74, h / 2 + 0.4, -16.6 + Math.abs(k) * 0.08] }).add(box(0.3, 0.5, 0.1), '#1c1626', { p: [k * 0.74, 1.6, -16.28 + Math.abs(k) * 0.08] }); }
      s.all.add(box(5, 0.8, 1.2), mix(wall, pewter, 0.4), { p: [0, 4.8, -16.4] });
      for (const x of [-1, 1]) s.all.add(box(5, 0.9, 1.6), mix(wall, pewter, 0.3), { p: [x * 5, 0.4, -16.4] });
      pairs([0.8, 1.3], () => statue(s, { tint: mix(wall, pewter, 0.4), accent: metal, sword: false }));
    },
    () => { door(); pairs([0.55, 1.02, 1.48], () => greatsword(s, { tint: mix(pewter, '#c0c4d4', 0.4), l: 7.4, edge: house, glow: s.flameColor }), 1); },
    () => { // masks of earlier kings
      door();
      pairs([0.52, 0.94, 1.36], (side, a) => { const p = P().add(box(2.2, 3.4, 0.6), mix(wall, pewter, 0.2), { p: [0, 2.6, -0.4] }).add(rough(taper(1.7, 1, 2.5, 0.8, 0.5), 0.06, 3), a > 0.9 ? metal : pewter, { p: [0, 2.7, 0.1] }).add(taper(0.2, 0.42, 0.9, 0.2, 0.5), metal, { p: [0, 2.6, 0.6] }).add(box(0.66, 0.1, 0.2), '#1c1626', { p: [0, 1.85, 0.42] }); for (const x of [-0.42, 0.42]) p.add(box(0.44, 0.16, 0.2), '#1c1626', { p: [x, 3.05, 0.5], r: [0, 0, x * -0.6] }).lit(box(0.12, 0.07, 0.05), s.flameColor, 1.8, { p: [x, 3.05, 0.62] }); return p; }, 1.15);
    },
    () => { seat(9); pairs([0.7, 1.25], () => brazier(s, { h: 1.8, size: 1.8, tint: pewter }), 1.3, ringR - 0.4); },
  ];
  const special = {
    60: () => { // the council: seated kings on both sides
      door();
      pairs([0.5, 0.98, 1.46], () => { const p = throne(s, { tint: mix(wall, pewter, 0.3), seat: house, accent: metal, h: 6 }); p.merge(statue(s, { tint: mix(wall, pewter, 0.55), accent: metal, crown: true, sword: false, plinth: 0, eyes: s.flameColor }), { at: [0, 1.5, 0.2], k: 0.95 }); return p; }, 1.2);
    },
    70: () => { // the king who tried to leave: a fallen colossus
      const g = statue(s, { tint: mix(wall, pewter, 0.45), accent: metal, crown: true, sword: false, plinth: 0, eyes: s.flameColor });
      s.put(g, { at: [9.4, 0.4, -15.9], rz: 1.25, ry: 0.08, k: 3 });
      s.put(greatsword(s, { tint: mix(pewter, '#c0c4d4', 0.3), l: 11, edge: house }), { at: [-7, -1.6, -16.4], rz: 0.2, rx: -0.12 });
      pairs([1.1, 1.5], () => fallenColumn(s, { l: 5, r: 0.7, tint: wall }));
    },
    75: () => { // the throne above every throne
      s.put(stairs(s, { w: 9, n: 12, rise: 0.34, run: 0.62, tint: mix(wall, pewter, 0.35), taperTo: 0.6 }), { at: [0, 0, -13.2] });
      s.put(throne(s, { tint: mix(wall, pewter, 0.45), seat: '#4a2c60', accent: metal, h: 11 }), { at: [0, 3.9, -22.6] });
      const halo = P();
      for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; halo.add(taper(0.05, 0.4, k % 2 ? 1.6 : 2.8, 0.06, 0.18), metal, { p: [Math.cos(a) * 5.2, Math.sin(a) * 5.2, 0], r: [0, 0, a - Math.PI / 2], ao: 0 }); }
      halo.add(torus(4.2, 0.16, 32), metal, { ao: 0 });
      s.mover(halo, { at: [0, 11, -24.4] }, (g, tt) => { g.rotation.z = tt * 0.06; });
      for (const side of [-1, 1]) for (let k = 0; k < 3; k++) s.put(statue(s, { tint: mix(wall, pewter, 0.45), accent: metal, crown: true, eyes: s.flameColor }), { at: [side * (5.6 + k * 0.5), k * 1.2, -14.4 - k * 2.6], ry: side * -0.35, k: 1.15 });
      s.lamp('#cbb8ff', 60, 22, [0, 8, -18]);
    },
  };
  (special[floor] ?? by(i, motifs))();
  pairs([0.34, 1.16], () => brazier(s, { h: 1.3, size: 1.15, tint: pewter }), 1.1, edge === 'tiers' ? 13.2 : 13.4);
  s.lamp(s.flameColor, 16, 12, [-11, 3.4, -8]);
  s.lamp(s.flameColor, 16, 12, [11, 3.4, -8]);
  if (!open) for (const [x, z] of [[-13.4, -5], [13.6, -7], [-14, 2]]) { const beam = lightShaft({ color: '#cbbcff', power: 0.16, height: 12, top: 0.7, bottom: 1.8 }); beam.position.set(x, 6, z); beam.rotation.z = x > 0 ? 0.24 : -0.24; s.add(beam); }
  s.motes({ count: 70, area: [15, 3.5, 14], center: [0, 3.5, -2], color: '#d8ccf0', power: 0.65, size: 0.06, rise: 0.04 });
}
/** Colonnade standing on a raised or sunken base. */
function colonnadeAt(s, { n, r, h, rad, tint, band, base, sides }) {
  s.around(n, r, (x, z, ry) => {
    const low = headroom(z) < h;
    if (low && z > 5 && base > 0) return;
    const hh = low ? Math.max(0.7, Math.min(h * 0.3, headroom(z) - Math.max(0, base))) : h;
    s.put(column(s, { h: hh, r: rad, tint, broken: low, cap: !low, band: low ? null : band, sides }), { at: [x, base, z], ry });
  }, { jitter: 0, gate: 0.36 });
}

// ======================================================================== 76-100
const CROWNS = ['#b8a8d0', '#6fd0a8', '#d89a80', '#58d8d0', '#a8d4f4', '#d4c8ff', '#b49ac8', '#8f7cff'];
function unknown(s, floor, i) {
  const t = i / 24;
  const dark = mix(by(i, ['#3c3c50', '#443c52', '#3a444e', '#40384e']), '#38304a', t);
  const light = by(i, ['#8f7cff', '#5fd8e8', '#c88cff', '#7fa8ff', '#74e8c0']);
  const other = by(i, ['#d0c4ff', '#c4f0ff', '#ffd0f4']);
  const haze = mix('#120f30', '#1c0e36', t);
  s.haze(haze, 24, 64);
  s.sky({ zenith: '#07061a', mid: mix('#1c1850', '#3a1858', t), horizon: mix('#3f3a90', '#6a3a90', t), ground: '#0b0924', glow: light, glowPower: 0.5, sun: [0, 0.2, -1], nebula: [mix(light, '#1a1440', 0.55), mix(other, '#2a1040', 0.72)] }, { count: 1800, size: 2.6 });
  s.light({ hemi: ['#c0b8ff', '#40347c', 1.45], key: ['#eee6ff', 2.5], rim: [light, 1.7] });
  s.gloss = 0.5;
  const tint = (x, z) => mix(dark, light, 0.02 + 0.07 * smoothstep(s.stain(x, z), 0.5, 1));
  const beds = [
    () => PAVING.triangles(s.rand, { size: 2.5, angle: i }),
    () => PAVING.flags(s.rand, { size: 2.3, jitter: 0.5 }),
    () => PAVING.sunflower(s.rand, { count: 200 }),
    () => PAVING.rings(s.rand, { width: 1.8, size: 2.4 }),
    () => PAVING.grid(s.rand, { size: 2.2, angle: i * 0.7 }),
    () => PAVING.hex(s.rand, { size: 1.5, angle: i }),
    () => PAVING.herring(s.rand, { size: 1.2, angle: i }),
  ];
  // Seams of the floor hold a faint light of their own.
  s.pave(by(i, beds)(), { tint, gap: 0.07, bevel: 0.05, lift: 0.03, tone: 0.13, stains: 0.2, bed: 1.35 });
  const inlays = [() => INLAY.spiral(s, 5, 1.8), () => INLAY.eye(s), () => INLAY.knot(s, 7, 7.4, 2.4), () => INLAY.star(s, 7, 3, 9.2), () => INLAY.stars(s, 6), () => INLAY.runes(s, 18, 9), () => INLAY.lattice(s, 3.4), () => INLAY.rose(s, 9, 9.4)];
  s.inlay(by(i, inlays)(), { tint: mix(dark, mix(light, '#b0b0d0', 0.55), 0.24), missing: 0.2 });
  s.cracks(4, { tint: mix(light, haze, 0.5), glow: 0.6, width: 0.1, length: [2, 5] });
  s.kerb({ tint: mix(dark, light, 0.2), h: 0.26, size: by(i, [1.3, 1.9, 2.6]), missing: by(i, [0.1, 0.3, 0.2]) });
  s.cliff({ tint: mix(dark, light, 0.08), depth: 7, spread: by(i, [0.3, 0.7, 0.5]), rows: 6, jag: 0.7 });

  // Pieces of floor that have come loose, and other things that forgot which way is down.
  for (let k = 0; k < 4; k++) {
    const ring = P();
    for (let q = 0; q < 9; q++) {
      const a = ((q + k * 0.25) / 9) * TAU;
      if (Math.abs(Math.sin(a / 2)) < 0.14) continue;
      const [x, z] = s.at(a, s.range(13.3, 17.5));
      const y = z > 4 ? s.range(-2.4, -0.4) : s.range(-1.6, 1.8);
      const w = s.range(0.4, 1.1);
      const o = { p: [x, y, z], r: [s.range(-0.5, 0.5), s.rand() * 6, s.range(-0.5, 0.5)] };
      ring.add(by(q + i, [box(w * 1.6, 0.22, w * 1.4), box(w, w, w), rough(octa(w), 0.1, q), box(w * 0.5, w * 2, w * 0.5)]), shade(mix(dark, light, 0.16), s.range(0.85, 1.25)), o);
      if (q % 3 === 0) ring.lit(octa(0.13), light, 1.6, { p: [x, y + w + 0.35, z] });
    }
    s.mover(ring, {}, (g, tt) => { g.position.y = Math.sin(tt * 0.45 + k * 1.6) * 0.3; g.rotation.y = Math.sin(tt * 0.06 + k * 2) * 0.09; });
  }
  s.around(9, [19, 26], (x, z) => { const y = z > 3 ? s.range(-14, -8) : s.range(-6, 4); s.put(by(Math.floor(s.rand() * 9), [() => stairs(s, { w: 1.8, n: 9, tint: mix(dark, light, 0.14) }), () => arch(s, { w: 1.8, h: 2.4, pier: 0.5, depth: 0.7, course: 0.5, tint: mix(dark, light, 0.16) }), () => column(s, { h: 5, r: 0.45, tint: mix(dark, light, 0.16) })])(), { at: [x, y, z], rz: s.pick([0, Math.PI, Math.PI / 2, -0.6]), ry: s.rand() * 6, k: s.range(1, 1.7) }); });

  const stone = mix(dark, light, 0.2);
  const portal = (sides, r = 3.6) => {
    s.put(gateRing(s, { r, w: 0.7, depth: 0.8, tint: stone, n: sides, gap: 0.16, glow: light }), { at: [0, r - 0.2, -15.2] });
    const veil = P();
    for (let k = 0; k < 7; k++) veil.lit(torus((r - 0.6) * (1 - k * 0.14), 0.045, Math.max(3, sides > 8 ? 24 : sides)), k % 2 ? other : light, 1.25 - k * 0.1, { p: [0, 0, -k * 0.5], r: [0, 0, k * 0.22] });
    s.mover(veil, { at: [0, r - 0.2, -15.2] }, (g, tt) => { for (const c of g.children) c.rotation.z = tt * 0.25; });
  };
  const motifs = [
    () => portal(18),
    () => { // stairs that lead back to themselves
      for (const [x, y, z, rz, ry] of [[-6, 0, -14.4, 0, 0.5], [6.4, 7.4, -14.4, Math.PI, -0.5], [-9.4, 8, -21.4, Math.PI, 2.8], [8.4, -1, -22, 0, -2.8]]) s.put(stairs(s, { w: 2.6, n: 12, rise: 0.46, run: 0.55, tint: stone }), { at: [x, y, z], rz, ry });
      portal(18, 2.6);
    },
    () => { // impossible triangle
      const p = P();
      for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + Math.PI / 2; const b = a + TAU / 3; const [ax, ay, bx, by_] = [Math.cos(a) * 4.4, Math.sin(a) * 4.4, Math.cos(b) * 4.4, Math.sin(b) * 4.4]; const l = Math.hypot(bx - ax, by_ - ay); const o = Math.atan2(by_ - ay, bx - ax); for (const q of [0, 1, 2]) p.add(box(l + 1.4 - q * 0.6, 0.5, 0.6), shade(stone, 0.75 + q * 0.3), { p: [(ax + bx) / 2 + Math.cos(o - Math.PI / 2) * (q - 1) * 0.52, (ay + by_) / 2 + Math.sin(o - Math.PI / 2) * (q - 1) * 0.52, (k - 1) * 0.3 + q * 0.1], r: [0, (k - 1) * 0.06, o], ao: 0 }); }
      s.mover(p.lit(ico(0.5, 1), light, 1.8), { at: [0, 0.6, -19] }, (g, tt) => { g.rotation.set(-0.5, Math.sin(tt * 0.3) * 0.5, 0); });
    },
    () => { // an eye that follows the fight
      const p = P().add(rough(new THREE.SphereGeometry(3, 14, 10), 0.05, 3), '#a8a4cc', { ao: 0.15, vary: 0.04 }).lit(cyl(1.45, 1.45, 0.3, 18), light, 0.9, { p: [0, 0, 2.62], r: [Math.PI / 2, 0, 0] }).lit(cyl(0.72, 0.72, 0.4, 14), '#05040f', 1, { p: [0, 0, 2.72], r: [Math.PI / 2, 0, 0] });
      for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; p.add(cone(0.22, 1.5, 4), stone, { p: [Math.cos(a) * 3.7, Math.sin(a) * 3.7, 0], r: [0, 0, a - Math.PI / 2], ao: 0 }); }
      s.mover(p, { at: [0, 0.9, -18.4] }, (g, tt) => { g.rotation.set(-0.5 + Math.sin(tt * 0.4) * 0.12, Math.sin(tt * 0.27) * 0.4, 0); });
    },
    () => { // cubes inside cubes
      portal(4, 3.4);
      flank(s, [0.75, 1.4], 14.4, () => { const p = P(); for (const [k, c] of [[2.2, stone], [1.3, light]]) for (const u of [-1, 1]) for (const v of [-1, 1]) for (const r of [[0, 0, 0], [0, 0, Math.PI / 2], [Math.PI / 2, 0, 0]]) { const q = new THREE.Vector3(u * k * 0.5, 0, v * k * 0.5).applyEuler(new THREE.Euler(...r)); (k > 2 ? p.add(box(0.14, k, 0.14), c, { p: q.toArray(), r, ao: 0 }) : p.lit(box(0.05, k, 0.05), c, 1.1, { p: q.toArray(), r })); } return p; }, 1.1, 1.8);
    },
    () => { flank(s, [0.25, 0.66, 1.06, 1.46], 14.6, (side, a) => P().add(box(1.7, 7.6 - a * 1.4, 0.5), '#17142e', { p: [0, 3.8 - a * 0.7, 0], r: [0, 0, side * 0.03], ao: 0 }).lit(box(1.72, 0.07, 0.52), light, 1.4, { p: [0, 2 + a, 0] })); },
    () => { // doors standing alone
      for (const [a, k] of [[0, 1.7], [-0.6, 1.1], [0.62, 1.2], [-1.12, 1], [1.2, 0.95]]) { const [x, z] = s.at(a, 15); const p = arch(s, { w: 1.7, h: 2.6, pier: 0.4, depth: 0.5, course: 0.45, tint: stone }).lit(box(1.7, 3.2, 0.05), a ? shade(light, 0.4) : light, a ? 0.8 : 0.9, { p: [0, 1.6, -0.1] }); s.put(p, { at: [x, 0, z], ry: -a, k }); }
    },
    () => { // hands from nowhere
      for (const side of [-1, 1]) { const p = P(); for (let f = 0; f < 5; f++) { const a = (f - 2) * 0.24; p.add(limb(curve([[f * 0.46 - 0.92, 0, 0], [f * 0.6 - 1.2, 1.7, 0.2], [f * 0.62 - 1.24, 3 - Math.abs(f - 2) * 0.25, 1], [f * 0.5 - 1, 3.4 - Math.abs(f - 2) * 0.3, 2.1]], 7), taperRadii(7, 0.34, 0.14), { seg: 5, seed: f }), stone, { ao: 0.1, r: [0, 0, -a * 0.2] }); } p.add(rough(taper(2.4, 1.3, 2, 0.9, 0.8), 0.06, 4), stone, { p: [0, -0.9, 0] }); s.mover(p, { at: [side * 5.4, 1.4, -14.8], ry: side * -0.5, k: 1.35 }, (g, tt) => { g.position.y = 1.4 + Math.sin(tt * 0.6 + side) * 0.25; }); }
      portal(18, 2.8);
    },
  ];
  const special = {
    80: () => { // the clock that runs both ways
      s.put(gateRing(s, { r: 5, w: 0.8, depth: 0.8, tint: stone, n: 24, gap: 0.06 }), { at: [0, 0.4, -18], rx: -0.45 });
      const face = P();
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; face.lit(box(0.16, k % 3 ? 0.5 : 1, 0.1), light, 1.3, { p: [Math.cos(a) * 3.9, Math.sin(a) * 3.9, 0], r: [0, 0, a - Math.PI / 2] }); }
      s.put(face, { at: [0, 0.4, -18], rx: -0.45 });
      [[3.4, 0.24, 0.9], [2.3, 0.34, -0.31], [3.8, 0.1, -2.1]].forEach(([l, w, v], k) => s.mover(P().add(taper(0.04, w, l, 0.1, 0.12), other, { p: [0, l / 2, 0], ao: 0 }), { at: [0, 0.5 + k * 0.05, -17.8 + k * 0.12] }, (g, tt) => { g.rotation.set(-0.45, 0, Math.floor(tt * 2) * v * 0.26); }));
      flank(s, [0.7, 1.15, 1.55], 14.4, () => { const p = P().add(torus(1.1, 0.24, 11), stone); for (let k = 0; k < 11; k++) p.add(box(0.32, 0.4, 0.4), shade(stone, 1.1), { p: [Math.cos((k / 11) * TAU) * 1.4, Math.sin((k / 11) * TAU) * 1.4, 0], r: [0, 0, (k / 11) * TAU], ao: 0 }); return p; }, 1.2, 1.7);
    },
    90: () => { // the black sun
      const p = P().lit(new THREE.SphereGeometry(3.6, 20, 14), '#030208', 1).lit(torus(3.85, 0.07, 40), other, 1.8);
      s.mover(p, { at: [0, -0.8, -19.5] }, (g, tt) => { g.scale.setScalar(1 + Math.sin(tt * 0.8) * 0.015); });
      const rays = P();
      for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; const l = 1 + (k % 4) * 0.7; rays.lit(taper(0.02, 0.2, l, 0.03, 0.03), light, 1.1, { p: [Math.cos(a) * (4.2 + l / 2), Math.sin(a) * (4.2 + l / 2), 0], r: [0, 0, a - Math.PI / 2] }); }
      s.mover(rays, { at: [0, -0.8, -19.7] }, (g, tt) => { g.rotation.z = tt * 0.05; });
      [[6.4, 0.3], [8.2, -0.2]].forEach(([r, v], k) => { const q = P(); for (let j = 0; j < 22; j++) { const a = (j / 22) * TAU; q.add(rough(octa(s.range(0.2, 0.5)), 0.08, j), stone, { p: [Math.cos(a) * r, Math.sin(a) * r, s.range(-0.4, 0.4)] }); } s.mover(q, { at: [0, -0.8, -19.5] }, (g, tt) => { g.rotation.set(1.1 + k * 0.2, 0, tt * v); }); });
      s.lamp(light, 40, 22, [0, 5, -16]);
    },
    95: () => { portal(3, 4.2); s.put(tree(s, { h: 9, r: 0.8, bark: '#1c1838', leaf: [light, mix(light, dark, 0.4)], branches: 7, clump: 1.1 }), { at: [-10.4, 9.4, -13], rz: Math.PI }); s.put(tree(s, { h: 9, r: 0.8, bark: '#1c1838', leaf: [light, mix(light, dark, 0.4)], branches: 7, clump: 1.1 }), { at: [11, -0.6, -12.4] }); },
  };
  (special[floor] ?? by(i, motifs))();
  s.lamp(light, 26, 16, [0, 4, -14]);
  s.motes({ count: 130, area: [18, 6, 18], center: [0, 1, 0], color: [light, other], power: 1.4, size: 0.1, rise: 0.25, sway: 0.8 });
}

/** Floor 100: nothing above but morning. */
function summit(s) {
  const marble = '#5b566a';
  s.haze('#8a6a98', 26, 90);
  s.sky({ zenith: '#2a3a78', mid: '#a884b0', horizon: '#ffc8a8', ground: '#7d5f94', glow: '#ffd8a0', glowPower: 0.57, sun: [-0.58, 0.29, -1], nebula: ['#ffb8a0', '#c0a0e8'] }, { count: 260, lowest: 0.35 });
  s.light({ hemi: ['#ffe4ec', '#6a5a8c', 1.3], key: ['#fff0d8', 2.8, [-4, 12, 4]], rim: ['#ffc8b0', 1.6] });
  s.gloss = 0.5;
  // Eight sectors, one for every region below.
  const sector = (x, z) => (Math.floor(((Math.atan2(x, -z) + TAU) / TAU) * 8) % 8 + 8) % 8;
  s.pave(PAVING.rings(s.rand, { width: 1.36, size: 1.5, hub: 2 }), {
    tint: (x, z) => { const r = Math.hypot(x, z); return r > 7.2 && r < 9.8 ? mix(marble, CROWNS[sector(x, z)], 0.2) : r < 2 ? mix(marble, '#d8d0e0', 0.16) : mix(marble, '#5f5a80', smoothstep(r, 3, 12) * 0.5); },
    tone: 0.06, stains: 0.16, gap: 0.04,
  });
  s.inlay(INLAY.star(s, 8, 3, 7), { tint: '#857e94', missing: 0.05 });
  s.inlay(INLAY.rays(s, 8), { tint: '#857e94', missing: 0.05, width: 0.7 });
  s.inlay(INLAY.rings(s, [2.05, 10.4, 11.3], 0.12), { tint: '#857e94', missing: 0.05 });
  s.kerb({ tint: '#8f86a0', h: 0.26, size: 1.6 });
  s.cliff({ tint: '#7d7496', depth: 18, spread: 1.12, rows: 9, jag: 0.12, seg: 40 });
  // The crown: eight shards of the tower's regions, risen around the summit.
  CROWNS.forEach((c, k) => {
    const a = ((k + 0.5) / 8) * TAU;
    const [x, z] = s.at(a, 14.2);
    const h = z > 4 ? 1.5 : 7.4;
    const y = z > 4 ? -1.1 : 0.2;
    const p = P().add(taper(0.25, 1.5, h, 0.2, 0.9), (px, py) => mix(marble, c, clamp(py / h + 0.25, 0, 0.75)), { p: [0, h / 2, 0], ao: 0.25 }).add(taper(0.1, 0.7, h * 0.62, 0.14, 0.6), mix(marble, c, 0.35), { p: [1.1, h * 0.3, 0.1], r: [0, 0, -0.12] }).add(taper(0.1, 0.7, h * 0.5, 0.14, 0.6), mix(marble, c, 0.35), { p: [-1.1, h * 0.25, 0.1], r: [0, 0, 0.12] });
    if (h > 2) p.lit(octa(0.26), c, 1.6, { p: [0, h + 0.7, 0], s: [1, 2, 1] });
    s.mover(p, { at: [x, y, z], ry: -a }, (g, tt) => { g.position.y = y + Math.sin(tt * 0.5 + k * 0.8) * 0.16; });
  });
  // The last gate has nothing behind it but light.
  s.put(arch(s, { w: 5.6, h: 5.4, depth: 1.2, pier: 1, tint: '#a49ab4', trim: '#d8cfe0', style: 'pointed' }), { at: [0, 0, -15.6] });
  s.put(P().add(box(6.4, 0.6, 5), '#8c84a4', { p: [0, -0.34, -14.4] }));
  s.clouds(26, { y: [-14, -7], r: [12, 44], size: [3, 7], lit: '#f0c4bc', under: '#8a6aa4', speed: 0.35 });
  s.lamp('#ffe0c0', 40, 18, [0, 5, -15]);
  s.motes({ count: 120, area: [18, 5, 18], center: [0, 3, 0], color: ['#fff0e0', '#ffd8e8', '#d8e0ff'], power: 1, size: 0.09, rise: 0.4, sway: 0.7 });
}

export const BUILDERS = { entrance, forest, wastes, abyss, frost, celestial, kings, unknown: (s, floor, i) => (floor === 100 ? summit(s) : unknown(s, floor, i)) };
