/**
 * The buildings of Lastlight. Each is (s, options) => Prop: front facing +Z, feet at y = 0, centred on its solid in
 * shared/src/town.js, with the doorway in the middle of the front.
 * Each of the places has a shape and a colour of its own: a brick kiln with a fire, a yellow tent roof, a red hall with
 * dragons on its gables, a green dome, a crooked violet inn, a copper still.
 */
import { PORCH_BENCHES } from '@ascension/shared';
import * as THREE from 'three';
import { Prop, TAU, banner, brazier, mix, shade } from './arenaKit.js';
import { box, cone, cyl, dodeca, ico, lerp, octa, part, plate, rough, smoothstep, solidMaterial, taper, torus } from './kit.js';
import { curve, limb, taperRadii } from './sky.js';
import { barrel, bench, crate } from './townFurniture.js';
import { BRASS, DARK, IRON, STONE, TEAL, WARM, WOOD, beam, bracket, canopy, chimney, door, gable, hat, hexa, lantern, pane, papers, quoins, rail, roof, sign, stones, wall, warp } from './townKit.js';
import { STILL } from './townStill.js';

export * from './townFurniture.js';
export { still } from './townStill.js';

const P = () => new Prop();
const HALF = Math.PI / 2;
const BLOSSOM = ['#e06a7c', '#e8b85c', '#c88ae0'];

const HOUSES = ['gable', 'cottage', 'tower', 'cross', 'loft', 'twin'];

/**
 * Where light comes from, relative to the building, the most important first: the first of each deserves one of the world's few
 * real lamps, the others are lanterns and braziers for whoever has light to spare. `power` suits a PointLight with decay 1.7.
 */
export const HEARTHS = {
  forge: [
    { at: [-1.4, 1.9, 2.4], color: '#ff8a3c', power: 60, reach: 16, flicker: 0.25 },
    { at: [-1.95, 12.7, -1.9], color: '#ff8a3c', power: 14, reach: 8, flicker: 0.25 },
    { at: [-4.1, 3, 5.1], color: WARM, power: 8, reach: 7, flicker: 0 },
  ],
  market: [
    { at: [0, 2.7, 4.6], color: '#ffc070', power: 34, reach: 13, flicker: 0.05 },
    ...[-4.3, 4.3].map((x) => ({ at: [x, 2.6, 5], color: WARM, power: 10, reach: 8, flicker: 0 })),
  ],
  hall: [
    { at: [0, 3.2, 4.7], color: '#ff9c50', power: 34, reach: 14, flicker: 0.15 },
    ...[-3.05, 3.05].map((x) => ({ at: [x, 1.9, 4.5], color: '#ff9c50', power: 12, reach: 8, flicker: 0.25 })),
  ],
  vault: [
    { at: [0, 3.9, 4.7], color: '#6fe8c8', power: 8, reach: 12, flicker: 0 },
    ...[-3.05, 3.05].map((x) => ({ at: [x, 3.8, 4.8], color: TEAL, power: 3.4, reach: 7, flicker: 0 })),
  ],
  inn: [
    { at: [-0.9, 2.9, 5], color: '#ffb060', power: 26, reach: 14, flicker: 0.05 },
    { at: [1.3, 2.6, 4.3], color: WARM, power: 9, reach: 8, flicker: 0 },
    { at: [4.6, 6.2, 5.2], color: WARM, power: 8, reach: 8, flicker: 0 },
  ],
  still: STILL.hearths,
};

/** Chimney mouths, relative to the building, for chimneySmoke(). */
export const CHIMNEYS = {
  forge: [{ at: [-1.95, 12.6, -1.9], k: 1.6, tint: '#5a4e64' }],
  inn: [{ at: [-5.7, 11.4, -1.4], k: 1 }, { at: [3, 11.4, -2.2], k: 0.8 }],
  still: STILL.chimneys,
  hall: [], market: [], vault: [],
};

// ---- the forge

const blade = (p, at, l, { hot: heat, r = [0, 0, 0], grip = true } = {}) => {
  const q = P();
  const g = taper(0.17, 0.02, l, 0.05, 0.02);
  if (heat) q.lit(g, heat, 1.7, { p: [0, -l / 2, 0] });
  else q.add(g, '#b9bccb', { p: [0, -l / 2, 0], ao: 0 });
  if (grip) q.add(box(0.46, 0.07, 0.1), BRASS, { p: [0, 0.03, 0], ao: 0 }).add(cyl(0.045, 0.045, 0.34, 5), DARK, { p: [0, 0.22, 0], ao: 0 }).add(octa(0.07), BRASS, { p: [0, 0.42, 0], ao: 0 });
  p.merge(q, { at, rx: r[0], ry: r[1], rz: r[2] });
};

function anvil() {
  const p = P();
  p.add(cyl(0.5, 0.58, 0.62, 9), '#6d4d40', { p: [0, 0.31, 0] }).add(cyl(0.53, 0.55, 0.09, 9), IRON, { p: [0, 0.5, 0], ao: 0 });
  p.add(taper(0.42, 0.66, 0.2, 0.34, 0.5), '#4c4860', { p: [0, 0.72, 0] }).add(taper(0.6, 0.36, 0.2, 0.42, 0.28), '#5a5670', { p: [0, 0.9, 0] }).add(box(0.96, 0.2, 0.42), '#767290', { p: [0.06, 1.08, 0], ao: 0 });
  p.add(cone(0.19, 0.62, 6), '#6a6684', { p: [-0.7, 1.09, 0], r: [0, 0, HALF], ao: 0 });
  return p;
}

/** Bellows lying along X, nozzle towards -X. */
function bellows() {
  const p = P();
  const leaf = [[-1.1, 0], [-0.4, 0.5], [0.5, 0.62], [1, 0.4], [1.1, 0], [1, -0.4], [0.5, -0.62], [-0.4, -0.5]];
  for (let i = 0; i < 5; i++) p.add(plate(leaf.map(([x, z]) => [x * (i % 2 ? 0.94 : 1.02), z * (i % 2 ? 0.86 : 1.02)]), i % 2 ? 0.2 : 0.09), i % 2 ? '#7a4438' : i % 4 ? '#5c342f' : '#8a6248', { p: [0, 0.9 + i * 0.13, 0], r: [HALF, 0, (i - 1) * 0.035], ao: 0 });
  p.add(cyl(0.17, 0.09, 0.7, 6), IRON, { p: [-1.35, 0.98, 0], r: [0, 0, HALF], ao: 0 });
  for (const x of [-0.6, 0.7]) for (const z of [-0.42, 0.42]) p.add(box(0.12, 0.86, 0.12), WOOD, { p: [x, 0.43, z] });
  beam(p, [0.98, 1.48, 0], [0.98, 2.9, 0.1], 0.05, IRON);
  beam(p, [1.5, 3.05, 0.15], [-0.5, 2.72, 0.05], 0.11, WOOD);
  return p;
}

export function forge(s) {
  const p = P();
  const c = { stone: '#6b6172', brick: '#8c4a3a', slate: '#484660', wood: '#63463f', soot: '#2b2330' };
  const kx = -1.4;
  const kz = -1.9;

  // Floor and walls: closed at the back and the left, half-height at the right, open in front.
  p.add(box(11.7, 0.14, 10.6), shade(c.stone, 0.55), { p: [0, 0.07, 0], ao: 0 });
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) p.add(box(1.56, 0.08, 1.2), shade(c.stone, s.range(0.62, 0.86)), { p: [(i - 3) * 1.63 + (j % 2) * 0.12, 0.15, 4.5 - j * 1.28], ao: 0 });
  p.add(wall(11, 3.9, 0.55), shade(c.stone, 0.9), { p: [0, 1.95, -4.85] }).add(wall(8.6, 3.9, 0.55), c.stone, { finish: 'brick', p: [-5.3, 1.95, -0.8], r: [0, HALF, 0] }).add(box(0.55, 1.5, 7.2), c.stone, { finish: 'brick', p: [5.3, 0.75, -1.4] }).add(box(0.75, 0.16, 7.4), shade(c.stone, 1.25), { p: [5.3, 1.56, -1.4] });
  stones(p, s, { w: 11.1, h: 3.4, d: 9.2, at: [0, 0.1, -0.5], tint: c.stone, n: 34, faces: [2, 3] });
  stones(p, s, { w: 11.1, h: 1.2, d: 7.2, at: [0, 0.1, -1.4], tint: c.stone, n: 8, faces: [1] });
  quoins(p, s, { w: 11.2, h: 3.7, d: 9.7, at: [0, 0, -0.3], tint: shade(c.stone, 1.2), corners: [2, 3] });
  for (const z of [-2.6, 0.9]) pane(p, s, { at: [-5.58, 2.2, z], ry: -HALF, w: 0.95, h: 1.05, frame: IRON, light: '#ff8a3c', bars: [3, 0] });
  pane(p, s, { at: [2.6, 2.2, -5.13], ry: Math.PI, w: 1.3, h: 1.05, frame: IRON, light: '#ff8a3c', bars: [3, 0] });

  // The kiln: a bottle of brick that carries the fire above the roof.
  const bottle = [[0, 2.75], [2.7, 2.6], [4.6, 2.45], [6.2, 2.2], [7.5, 1.72], [8.6, 1.22], [9.8, 0.98], [11, 0.9], [11.35, 1.02], [11.9, 1.3], [12.05, 1.22]];
  const kiln = P();
  const sooty = (x, y) => mix(c.brick, c.soot, smoothstep(y + Math.sin(x * 5) * 0.4, 7.4, 11.4));
  for (let i = 1; i < bottle.length; i++) {
    const [[y0, r0], [y1, r1]] = [bottle[i - 1], bottle[i]];
    kiln.add(cyl(r1, r0, y1 - y0, 12), sooty, { p: [kx, (y0 + y1) / 2, kz], ao: 0.06, vary: 0.1 });
  }
  for (const [y, r] of [[5.2, 2.42], [7.5, 1.78], [9.9, 1.05]]) kiln.add(cyl(r, r + 0.05, 0.22, 12), IRON, { p: [kx, y, kz], ao: 0 });
  for (let i = 0; i < 46; i++) {
    const a = s.rand() * TAU;
    const y = s.range(5.4, 10.9);
    const at = bottle.findIndex((b) => b[0] > y);
    const [[y0, r0], [y1, r1]] = [bottle[at - 1], bottle[at]];
    const r = lerp(r0, r1, (y - y0) / (y1 - y0)) * 0.98;
    kiln.add(box(0.46, 0.2, 0.14), shade(sooty(0, y), s.range(0.8, 1.45)), { p: [kx + Math.sin(a) * r, y, kz + Math.cos(a) * r], r: [0, a, 0], ao: 0 });
  }
  // Fire in its mouth, bricks worn off the lip, heat in the cracks below.
  for (const [a, h] of [[0.3, 0.3], [0.85, 0.42], [2.2, 0.26], [3.6, 0.36], [4.1, 0.24], [5.4, 0.4]]) kiln.add(taper(0.42, 0.56, h, 0.26, 0.3), shade(c.brick, s.range(0.35, 0.6)), { p: [kx + Math.sin(a) * 1.1, 12.05 + h / 2, kz + Math.cos(a) * 1.1], r: [0, a, 0] });
  kiln.lit(cyl(1.08, 1.04, 0.1, 9), '#ff7a2c', 1.7, { p: [kx, 12.04, kz] });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + s.range(-0.2, 0.2);
    const y = 10.75 - (i % 3) * 0.55;
    for (const [dy, l] of [[0, 0.5], [-0.42, 0.34]]) kiln.lit(taper(0.03, 0.1, l, 0.1, 0.1), '#ff5a1e', 1.35, { p: [kx + Math.sin(a + dy * 0.3) * 0.95, y + dy, kz + Math.cos(a + dy * 0.3) * 0.95], r: [0, a, dy ? 0.5 : -0.35] });
  }
  kiln.flame([kx, 12, kz], 2.8);
  p.merge(warp(kiln, (x, y, z) => { const k = Math.max(0, y - 6.5); return [x - k * k * 0.018, y, z]; }));

  // Its mouth: an arch around coals and flames, under a hood.
  const mouth = P();
  mouth.glow.push(part(new THREE.PlaneGeometry(2.1, 2.1, 3, 4), (x, y) => mix('#ffd070', '#b02c14', smoothstep(Math.abs(x) * 0.5 + y * 0.5, 0.35, 1.5)).multiplyScalar(lerp(1.9, 0.75, smoothstep(y, 0.3, 2.1))), { p: [0, 1.75, 0], ao: 0, vary: 0.06 }));
  mouth.add(box(3.2, 0.85, 1.5), shade(c.stone, 0.8), { p: [0, 0.42, 0.3] }).add(box(3.5, 0.16, 1.7), shade(c.stone, 1.2), { p: [0, 0.88, 0.35] });
  for (const x of [-1, 1]) for (let i = 0; i < 3; i++) mouth.add(box(i % 2 ? 0.5 : 0.62, 0.46, 0.95), shade(c.stone, s.range(0.86, 1.12)), { p: [x * (i % 2 ? 1.3 : 1.36), 1.2 + i * 0.48, 0.3] });
  for (let i = 0; i < 7; i++) { const a = Math.PI * ((i + 0.5) / 7); mouth.add(taper(0.62, 0.46, i === 3 ? 0.66 : 0.52, 1, 0.95), shade(c.stone, i === 3 ? 1.35 : s.range(0.9, 1.14)), { p: [Math.cos(a) * 1.3, 2.38 + Math.sin(a) * 0.72, i === 3 ? 0.38 : 0.3], r: [0, 0, a - HALF], ao: 0.08 }); }
  for (let i = 0; i < 15; i++) {
    const [x, z] = [s.range(-0.95, 0.95), s.range(0.1, 0.75)];
    if (i % 5 < 3) mouth.lit(dodeca(0.17), i % 2 ? '#ff6a24' : '#ffb04a', s.range(1.2, 1.9), { p: [x, 1.02, z], r: [i, i, 0] });
    else mouth.add(dodeca(0.2), '#2a2028', { p: [x, 1.02, z], r: [i, i, 0] });
  }
  for (const [x, k] of [[-0.45, 1.3], [0.1, 1.9], [0.55, 1.2]]) mouth.flame([x, 1.05, 0.35], k);
  mouth.add(taper(1.5, 3.4, 1.3, 0.5, 1.5, -0.4), '#54505f', { p: [0, 3.9, 0.35], ao: 0.3 }).add(box(3.5, 0.18, 1.6), BRASS, { p: [0, 3.22, 0.36] });
  p.merge(mouth, { at: [kx, 0.1, 0.62] });

  // Roof: a long slope down to the open front, and a gable over the way in.
  const main = roof(s, { w: 9.8, h: 4.1, l: 12.6, tint: c.slate, courses: 7, size: 1.5, sag: 0.34, front: [6.9, -0.45], patch: '#7a4a3c', trim: c.wood, edge: 0.36 });
  p.merge(main, { at: [0, 3.4, -0.9], ry: HALF });
  const cross = { w: 6.2, h: 3.3, flare: 1.2 };
  p.merge(roof(s, { ...cross, l: 4.9, tint: c.slate, courses: 5, size: 1.3, patch: '#7a4a3c', trim: c.wood, edge: 0.4, sag: 0.1 }), { at: [0, 4.05, 3.9] });
  // Boards that close the ends under it, cut to the slope; the right side stays open below them.
  const under = (z) => (z > -0.9 ? 2.95 + 4.55 * (1 - (z + 0.9) / 6.9) ** 1.25 : 3.4 + 4.1 * (1 + (z + 0.9) / 4.9) ** 1.25) - 0.08;
  for (const x of [-5.35, 5.35]) for (let i = 0; i < 7; i++) {
    const [a, b] = [-4.9 + i * 1.2, -4.9 + (i + 1) * 1.2 - 0.04];
    const foot = Math.min(x < 0 ? 3.7 : 3 + (i % 2) * 0.12, under(b) - 0.1, under(a) - 0.1);
    const row = (ya, yb) => [[x - 0.1, ya, a], [x + 0.1, ya, a], [x + 0.1, yb, b], [x - 0.1, yb, b]];
    p.add(hexa(row(foot, foot), row(under(a), under(b))), shade(c.wood, s.range(0.8, 1.15)), { ao: 0.1 });
  }

  // Front frame.
  for (const x of [-5.45, -2.75, 2.75, 5.45]) {
    p.add(taper(0.6, 0.72, 0.5, 0.6, 0.72), shade(c.stone, 1.15), { p: [x, 0.25, 4.95] });
    beam(p, [x, 0.4, 4.95], [x, 3.95, 4.9], 0.38, c.wood);
  }
  beam(p, [-5.9, 3.95, 4.9], [5.9, 3.95, 4.9], 0.4, shade(c.wood, 0.85), { d: 0.36 });
  for (const [x, to] of [[-2.75, -1.75], [2.75, 1.75], [-2.75, -3.75], [2.75, 3.75], [-5.45, -4.5], [5.45, 4.5]]) beam(p, [x, 2.95, 4.92], [to, 3.85, 4.92], 0.24, c.wood);
  const face = 5.95;
  beam(p, [-2.6, 4.35, face], [2.6, 4.35, face], 0.3, c.wood);
  beam(p, [0, 4.35, face], [0, 7.1, face], 0.26, c.wood);
  for (const x of [-1, 1]) beam(p, [x * 0.1, 4.5, face], [x * 1.3, 5.95, face], 0.2, c.wood).add(box(0.24, 0.5, 1.2), c.wood, { p: [x * 2.6, 4.2, 5.4] });
  for (const side of [-1, 1]) beam(p, [side * 0.35, 6.7, 6.42], [-side * 0.55, 8.3, 6.42], 0.17, c.wood, { d: 0.12 });
  sign(p, 'anvil', { at: [0, 6.3, 6.3], shape: 'shield', board: '#2f2836', rim: '#a0623e', tint: '#ffb870', k: 0.92, drop: 0.35 });

  // The smith's things.
  p.merge(anvil(), { at: [1.75, 0.18, 3.5], ry: 0.35, k: 1.15 });
  blade(p, [1.5, 1.56, 3.6], 1.15, { hot: '#ff7a2c', r: [HALF, 0, 1.2], grip: false });
  p.merge(bellows(), { at: [2.5, 0.15, -0.6], ry: -0.12 });
  [[3.35, 1.5], [3.95, 1.25], [4.55, 1.65], [5, 1.1]].forEach(([x, l], i) => { beam(p, [x, 3.75, 4.95], [x, 3.2, 4.95], 0.035, IRON); blade(p, [x, 2.78, 4.95], l, { r: [0, i * 0.7 - 0.6, 0] }); });
  for (let i = 0; i < 4; i++) p.add(torus(0.17, 0.045, 7, Math.PI * 1.4), '#7c7890', { p: [-3.4 - i * 0.5, 3.45, 5.08], r: [0, 0, -0.63], ao: 0 });
  p.merge(barrel(s, { open: 'water' }), { at: [4.55, 0.15, 3.7] });
  blade(p, [4.45, 1.95, 3.75], 1.2, { r: [0.12, 0.4, 0.1] });
  const grind = P().add(cyl(0.62, 0.62, 0.2, 14), '#a49cae', { p: [0, 0.95, 0], r: [HALF, 0, 0], ao: 0 }).add(cyl(0.09, 0.09, 0.8, 6), IRON, { p: [0, 0.95, 0], r: [HALF, 0, 0] });
  for (const z of [-0.26, 0.26]) for (const x of [-1, 1]) beam(grind, [x * 0.55, 0, z], [0, 1.05, z], 0.12, WOOD);
  p.merge(grind, { at: [-4.1, 0.15, 3.6], ry: 0.6 });
  for (let i = 0; i < 9; i++) p.add(dodeca(s.range(0.26, 0.42)), shade('#352c3c', s.range(0.7, 1.3)), { p: [-4.5 + s.range(-0.5, 0.5), 0.28 + (i % 3) * 0.17, 0.9 + s.range(-0.7, 0.7)], r: [i, i, 0] });
  for (let i = 0; i < 4; i++) p.add(torus(0.46, 0.05, 9), IRON, { p: [-4.92, 1.9 + (i % 2) * 0.7, -0.4 + i * 0.7], r: [0, HALF, 0], ao: 0 });
  lantern(p, [-4.1, 3.75, 4.9], 1.1);
  return p;
}

// ---- the market

/** Scales for weighing coins and ore, 1.9 high. */
function balance() {
  const p = P().add(cyl(0.34, 0.44, 0.14, 8), BRASS, { p: [0, 0.07, 0] }).add(cyl(0.05, 0.08, 1.6, 6), BRASS, { p: [0, 0.9, 0], ao: 0 }).add(octa(0.14), BRASS, { p: [0, 1.78, 0], s: [1, 1.5, 1], ao: 0 });
  beam(p, [-0.8, 1.68, 0], [0.8, 1.5, 0], 0.08, BRASS);
  for (const [x, y] of [[-0.78, 1.68], [0.78, 1.5]]) {
    for (let i = 0; i < 3; i++) beam(p, [x, y, 0], [x + Math.cos(i * 2.1) * 0.28, y - 0.75, Math.sin(i * 2.1) * 0.28], 0.02, IRON);
    p.add(cyl(0.34, 0.16, 0.12, 9), BRASS, { p: [x, y - 0.78, 0], ao: 0 });
  }
  return p;
}
const coins = (p, s, x, y, z, n) => {
  for (let i = 0; i < n; i++) { const h = s.range(0.05, 0.3); const a = i * 2.4; p.lit(cyl(0.09, 0.09, h, 6), '#ffb43c', s.range(0.6, 0.95), { p: [x + Math.cos(a) * 0.09 * Math.sqrt(i) * 1.6, y + h / 2, z + Math.sin(a) * 0.09 * Math.sqrt(i) * 1.6] }); }
};
const STEEL = '#a9aec4';
/** Helmet, 0.62 high, on what it stands on. */
function helmet(tint = STEEL, plume) {
  const p = P().add(taper(0.36, 0.42, 0.3, 0.4, 0.46), tint, { p: [0, 0.17, 0], ao: 0.1 }).add(cone(0.27, 0.24, 6), shade(tint, 1.12), { p: [0, 0.44, 0], ao: 0 });
  p.add(box(0.3, 0.06, 0.06), DARK, { p: [0, 0.23, 0.21], ao: 0 }).add(box(0.05, 0.3, 0.07), shade(tint, 1.3), { p: [0, 0.18, 0.23], ao: 0 }).add(box(0.46, 0.05, 0.5), BRASS, { p: [0, 0.32, 0], ao: 0 });
  if (plume) p.add(taper(0.07, 0.1, 0.3, 0.42, 0.24, -0.1), plume, { p: [0, 0.6, -0.06], ao: 0 });
  return p;
}
/** Round shield facing +Z, centred on its boss. */
function shield(tint, r = 0.5) {
  const p = P().add(cyl(r, r, 0.07, 12), tint, { r: [HALF, 0, 0], ao: 0.1 }).add(torus(r, 0.05, 12), BRASS, { p: [0, 0, 0.03], ao: 0 }).add(ico(r * 0.28), STEEL, { p: [0, 0, 0.05], s: [1, 1, 0.7], ao: 0 });
  for (const a of [0, HALF]) p.add(box(r * 1.9, 0.09, 0.04), shade(tint, 1.35), { p: [0, 0, 0.045], r: [0, 0, a + 0.785], ao: 0 });
  return p;
}
/** A breastplate and a helmet on a wooden stand, 2.2 high. */
function armour(tint, plume) {
  const p = P().add(cyl(0.34, 0.42, 0.12, 7), WOOD, { p: [0, 0.06, 0] }).add(cyl(0.06, 0.07, 1.5, 5), WOOD, { p: [0, 0.8, 0], ao: 0 });
  p.add(taper(0.78, 0.5, 0.66, 0.46, 0.36), tint, { p: [0, 1.22, 0], ao: 0.15 }).add(box(0.54, 0.1, 0.4), DARK, { p: [0, 0.88, 0], ao: 0 }).add(box(0.12, 0.12, 0.05), BRASS, { p: [0, 0.88, 0.21], ao: 0 }).add(box(0.05, 0.56, 0.06), shade(tint, 1.35), { p: [0, 1.24, 0.22], ao: 0 });
  for (const x of [-1, 0, 1]) p.add(taper(0.17, 0.24, 0.36, 0.05, 0.05), shade(tint, 0.8), { p: [x * 0.19, 0.68, 0.17], r: [-0.12, 0, x * 0.08], ao: 0 });
  for (const x of [-1, 1]) p.add(ico(0.22), shade(tint, 1.15), { p: [x * 0.46, 1.48, 0], s: [1.1, 0.8, 1.1], ao: 0 });
  return p.merge(helmet(tint, plume), { at: [0, 1.6, 0] });
}
/** Shelf w wide with draughts, helmets, boots and ore, seen against whatever is behind it. */
function shelf(p, s, x, y, z, w) {
  p.add(box(w, 0.08, 0.36), WOOD, { p: [x, y, z] });
  const n = Math.floor(w / 0.42);
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * (w - 0.1);
    const k = s.rand();
    if (k < 0.24) p.lit(cyl(0.05, 0.12, 0.28, 5), s.pick(['#ff5a5a', '#58b0ff']), 0.95, { p: [u, y + 0.18, z] }).add(octa(0.06), '#d8cbd8', { p: [u, y + 0.35, z], ao: 0 });
    else if (k < 0.52) p.merge(helmet(s.pick([STEEL, '#c9a25a', '#7f8bb0'])), { at: [u, y + 0.04, z], ry: s.range(-0.4, 0.4), k: 0.78 });
    else if (k < 0.7) p.merge(shield(s.pick(['#a8424e', '#4d6fa0', '#58806a']), 0.22), { at: [u, y + 0.27, z], rx: -0.15 });
    else if (k < 0.84) for (const d of [-0.08, 0.08]) p.add(box(0.12, 0.3, 0.13), '#7a5140', { p: [u + d, y + 0.19, z - 0.04] }).add(box(0.12, 0.11, 0.27), '#6a4436', { p: [u + d, y + 0.1, z + 0.04], ao: 0 });
    else p.add(octa(0.13), s.pick(['#8fd0e8', '#c58be8', '#e8b45e']), { p: [u, y + 0.17, z], r: [0.3, i, 0.2], ao: 0 });
  }
}

export function market(s) {
  const p = P();
  const c = { gold: '#e2a02c', cream: '#ecdcb8', wall: '#c9ae8c', wood: '#6e4a38', stone: '#8c8090' };
  const stripes = [c.gold, c.cream];

  p.add(wall(12.8, 10.7, 0.22), shade(c.stone, 0.8), { p: [0, 0.11, 0], r: [-HALF, 0, 0], ao: 0 }).add(box(3, 0.1, 1.2), shade(c.stone, 1.2), { p: [0, 0.24, 4.6] });
  // House: walls, corner posts, a glowing front behind shelves.
  p.add(wall(10.4, 4.3, 6.4), c.wall, { finish: 'plaster', p: [0, 2.3, -1.9], ao: 0.3 });
  stones(p, s, { w: 10.5, h: 0.9, d: 6.5, at: [0, 0.2, -1.9], tint: c.stone, n: 10, faces: [1, 3, 1, 3, 2] });
  for (const x of [-5.2, -1.45, 1.45, 5.2]) beam(p, [x, 0.2, 1.36], [x, 4.4, 1.36], 0.34, c.wood);
  for (const x of [-5.24, 5.24]) for (const z of [-5.05, -3, -0.9]) beam(p, [x, 0.2, z], [x, 4.4, z], 0.28, c.wood);
  for (const side of [-1, 1]) {
    pane(p, s, { at: [side * 3.32, 2.35, 1.3], w: 3.1, h: 2.1, frame: c.wood, bars: [3, 2], power: 1.05 });
    for (const y of [1.5, 2.18, 2.86]) shelf(p, s, side * 3.32, y, 1.62, 3);
    pane(p, s, { at: [side * 5.22, 2.5, -2], ry: side * HALF, w: 1.1, h: 1.3, frame: c.wood, shutters: '#a4702c', bars: [1, 1] });
  }
  door(p, s, { at: [0, 0.2, 1.3], w: 1.9, h: 2.75, tint: '#8a5638', stone: null, glow: WARM });

  // Awning all the way round, deepest in front.
  p.merge(canopy(s, { low: { w: 13.9, d: 11.9, y: 3.05, z: 0.15 }, high: { w: 10.2, d: 6.4, y: 4.75, z: -1.9 }, tints: stripes, stripe: 0.86, rows: 3, flare: 1.15, valance: 0.42 }));
  for (const x of [-6.2, -2.35, 2.35, 6.2]) {
    p.add(box(0.5, 0.3, 0.5), c.stone, { finish: 'brick', p: [x, 0.36, 5.05] });
    beam(p, [x, 0.4, 5.05], [x, 3.3, 5.05], 0.24, c.wood);
    beam(p, [x, 2.5, 5.02], [x, 3.55, 3.9], 0.16, c.wood);
  }
  for (const x of [-6.2, 6.2]) beam(p, [x, 0.2, -5], [x, 3.3, -5], 0.22, c.wood);
  for (const x of [-4.3, 4.3]) lantern(p, [x, 3.2, 4.9], 1.2, { power: 2.1 });

  // Upper room and the tent on top of it.
  const up = P();
  up.add(box(8.9, 2.5, 5.6), c.wall, { finish: 'plaster', p: [0, 5.75, -1.9], ao: 0.2 });
  for (const z of [0.92, -4.72]) {
    for (const x of [-4.42, -2.2, 2.2, 4.42]) beam(up, [x, 4.5, z], [x, 6.8, z], 0.26, c.wood);
    for (const y of [4.75, 6.72]) beam(up, [-4.5, y, z], [4.5, y, z], 0.24, c.wood);
  }
  for (const x of [-4.46, 4.46]) { for (const z of [-3.3, -1.9, -0.5]) beam(up, [x, 4.5, z], [x, 6.75, z], 0.2, c.wood); beam(up, [x, 6.72, -4.8], [x, 6.72, 1], 0.2, c.wood); }
  for (const x of [-3.3, 3.3]) pane(up, s, { at: [x, 5.85, 0.94], w: 1.25, h: 1.35, frame: c.wood, bars: [1, 2], flowers: BLOSSOM });
  for (const x of [-1, 1]) for (const y of [5.2]) beam(up, [x * 2.1, y - 0.3, 0.94], [x * 1.1, 6.85, 0.94], 0.16, c.wood);
  for (const side of [-1, 1]) for (const z of [-2.6, -1.2]) pane(up, s, { at: [side * 4.46, 5.85, z], ry: side * HALF, w: 0.8, h: 1.2, frame: c.wood });
  up.merge(canopy(s, { low: { w: 10.6, d: 7.3, y: 6.75, z: -1.9 }, high: { w: 1.7, d: 1.7, y: 10.6, z: -1.9 }, tints: stripes, stripe: 0.88, rows: 6, flare: 1.55, valance: 0.4 }));
  for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    rail(up, Array.from({ length: 6 }, (_, i) => { const k = i / 5; return [x * lerp(5.32, 0.86, k), 6.8 + 3.85 * k ** 1.55, -1.9 + z * lerp(3.68, 0.86, k)]; }), 0.15, shade(c.gold, 0.72), { ao: 0 });
    up.add(octa(0.2), BRASS, { p: [x * 5.4, 6.86, -1.9 + z * 3.76], s: [1, 1.5, 1], ao: 0 });
  }
  // Lantern room, cap and a gilded coin.
  up.add(box(1.9, 0.2, 1.9), c.wood, { p: [0, 10.65, -1.9] }).lit(box(1.05, 0.85, 1.05), WARM, 1.5, { p: [0, 11.15, -1.9] });
  for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) up.add(box(0.2, 1, 0.2), c.wood, { p: [x * 0.68, 11.2, -1.9 + z * 0.68] });
  up.merge(hat(s, { r: 1.45, h: 1.5, sides: 4, courses: 3, tint: c.gold, flare: 1.5, tip: null }), { at: [0, 11.65, -1.9], ry: Math.PI / 4 });
  up.add(cyl(0.05, 0.05, 0.6, 5), IRON, { p: [0, 13.2, -1.9] }).lit(cyl(0.4, 0.4, 0.08, 12), '#ffb83e', 0.9, { p: [0, 13.75, -1.9], r: [HALF, 0, 0] }).add(torus(0.42, 0.06, 12), BRASS, { p: [0, 13.75, -1.9], ao: 0 });
  warp(up, (x, y, z) => { const k = Math.max(0, y - 4.5); return [x + k * 0.028 + Math.sin(k * 0.6) * 0.08, y, z - k * 0.012]; });
  p.merge(up);

  // Counters and the goods on them.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) p.add(box(0.4, 0.86, 0.08), shade('#8a5f46', s.range(0.84, 1.15)), { p: [side * (2.75 + i * 0.41), 0.68, 4.5], ao: 0.25 });
    p.add(box(3.95, 0.11, 1.3), shade('#a57a58', 1.1), { p: [side * 4.38, 1.16, 4.05] }).add(box(0.09, 0.86, 1.1), '#7a5340', { p: [side * 2.58, 0.68, 3.98] });
  }
  p.merge(balance(), { at: [-3.15, 1.22, 4.05], ry: 0.18, k: 0.92 });
  // Left: helmets behind a row of blades. Right: coins, a chest of ore, a shield. In front: armour, a barrel of weapons.
  p.merge(helmet('#c9a25a', '#a8424e'), { at: [-4.1, 1.22, 3.85], ry: 0.15, k: 1.15 }).merge(helmet(STEEL, '#4d6fa0'), { at: [-4.85, 1.22, 3.8], ry: -0.1, k: 1.15 }).merge(helmet('#7f8bb0'), { at: [-5.6, 1.22, 3.85], ry: 0.3, k: 1.15 });
  [1.05, 0.8, 1.05].forEach((l, i) => blade(p, [-3.75 - i * 0.85, 1.27, 4.48], l, { r: [HALF, 0, HALF - 0.12 + i * 0.1] }));
  coins(p, s, 2.95, 1.22, 4.2, 7);
  coins(p, s, 3.6, 1.22, 4.35, 5);
  p.merge(crate(s, { k: 0.86, h: 0.32, goods: '#8fa6c8' }), { at: [4.5, 1.22, 4.1], rx: 0.1 }).merge(shield('#4d6fa0', 0.52), { at: [5.6, 1.7, 3.8], rx: -0.25, ry: 0.1 });
  p.merge(armour('#8f98b8', '#a8424e'), { at: [-5.55, 0.2, 5.1], ry: 0.12 }).merge(armour('#c39a56'), { at: [5.55, 0.2, 5.1], ry: -0.12 });
  p.merge(shield('#a8424e', 0.55), { at: [-3.5, 0.78, 4.68], rx: -0.12 }).merge(shield('#58806a', 0.55), { at: [3.6, 0.78, 4.68], rx: -0.12 });
  p.merge(barrel(s, { open: '#4a3a36' }), { at: [6, 0.2, 3.4] });
  for (const [x, z, a] of [[5.9, 3.45, 0.1], [6.15, 3.3, -0.14], [6.05, 3.6, -0.02]]) blade(p, [x, 1.9, z], 1.3, { r: [a, x * 3, a] });

  bracket(p, [0, 6.75, 1], 1.7);
  sign(p, 'scales', { at: [0, 6.7, 2.45], shape: 'round', board: '#5a2f2c', k: 1.02, drop: 0.3 });
  return p;
}

// ---- the Climbers' Hall

/** Dragon's head that ends a barge board: grows from the origin up and forward. */
function dragon(p, at, { k = 1, tint = WOOD, ry = 0, rz = 0 } = {}) {
  const q = P();
  const neck = curve([[0, -0.3, 0], [0, 0.6, 0.05], [0, 1.25, 0.4], [0, 1.6, 0.95]], 6);
  q.add(limb(neck, taperRadii(6, 0.21, 0.15), { seg: 5 }), tint, { ao: 0.1 });
  q.add(taper(0.2, 0.36, 0.62, 0.16, 0.34), shade(tint, 1.12), { p: [0, 1.62, 1.18], r: [1.75, 0, 0], ao: 0 }).add(taper(0.12, 0.24, 0.5, 0.08, 0.16), tint, { p: [0, 1.38, 1.1], r: [2.1, 0, 0], ao: 0 });
  for (const x of [-1, 1]) q.add(cone(0.07, 0.42, 4), shade(tint, 1.3), { p: [x * 0.12, 1.88, 0.78], r: [-0.9, 0, -x * 0.2], ao: 0 }).lit(octa(0.055), WARM, 1.6, { p: [x * 0.15, 1.72, 1.08] });
  for (let i = 0; i < 3; i++) q.add(cone(0.08, 0.26, 4), shade(tint, 1.3), { p: [0, 0.55 + i * 0.36, -0.16 + i * i * 0.09], r: [-0.8, 0, 0], ao: 0 });
  p.merge(q, { at, ry, rz, k });
}

export function hall(s) {
  const p = P();
  const c = { red: '#a03244', board: '#825244', wood: '#643f37', stone: '#877c8c', gold: '#e8b45e' };
  const y0 = 0.72;

  // Plinth and steps, all inside the footprint.
  p.add(box(12.6, y0, 8.5), shade(c.stone, 0.85), { p: [0, y0 / 2, -0.7] }).add(wall(12.9, 8.8, 0.16), shade(c.stone, 1.1), { p: [0, y0 - 0.06, -0.7], r: [-HALF, 0, 0], ao: 0 });
  stones(p, s, { w: 12.65, h: 0.55, d: 8.55, at: [0, 0, -0.7], tint: c.stone, n: 24, faces: [0, 1, 3] });
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) p.add(box(1.17, 0.24 * (3 - i), 0.5), shade(c.stone, s.range(0.98, 1.22)), { p: [(k - 1.5) * 1.2, 0.12 * (3 - i), 3.78 + i * 0.44], ao: 0.2 });

  // Nave and aisles.
  const nave = { w: 9.4, h: 6.2, flare: 1.2 };
  const eave = 5.9;
  p.add(wall(7.3, eave + 0.4 - y0, 7.4), c.board, { finish: 'timber', p: [0, (eave + 0.4 + y0) / 2, -0.75], ao: 0.25 });
  p.add(wall(12, 2.9, 6.6), shade(c.board, 0.92), { p: [0, y0 + 1.45, -1.15], ao: 0.25 });
  for (let i = 0; i < 15; i++) p.add(box(0.1, 5.4, 0.1), shade(c.board, 0.7), { p: [(i - 7) * 0.5, 3.4, 2.98], ao: 0 });
  for (const x of [-3.65, 3.65]) for (const z of [2.95, -4.45]) p.add(cyl(0.26, 0.3, eave - y0 + 0.2, 8), c.wood, { p: [x, (eave + y0) / 2, z] }).add(cyl(0.36, 0.28, 0.3, 8), c.gold, { p: [x, eave - 0.35, z], ao: 0 }).add(cyl(0.38, 0.42, 0.3, 8), c.stone, { finish: 'brick', p: [x, y0 + 0.15, z] });
  for (const side of [-1, 1]) {
    for (const z of [2.12, -0.05, -2.25, -4.42]) beam(p, [side * 6.02, y0, z], [side * 6.02, 3.7, z], 0.26, c.wood);
    for (const y of [y0 + 0.2, 3.6]) beam(p, [side * 6.02, y, 2.2], [side * 6.02, y, -4.5], 0.2, c.wood);
    for (const x of [4.05, 6]) beam(p, [side * x, y0, 2.16], [side * x, 3.6, 2.16], 0.24, c.wood);
    beam(p, [side * 3.7, 3.55, 2.16], [side * 6.1, 3.55, 2.16], 0.22, c.wood);
    for (const z of [1, -1.15, -3.35]) pane(p, s, { at: [side * 6.02, 2.25, z], ry: side * HALF, w: 0.8, h: 1.1, frame: c.wood, pointed: true, bars: [1, 1] });
    for (const z of [1.6, -0.4, -2.4]) pane(p, s, { at: [side * 3.67, 5.4, z], ry: side * HALF, w: 0.62, h: 0.56, frame: c.wood, bars: [1, 0], sill: false });
    // One slope of shingles over each aisle.
    const low = roof(s, { w: 6.6, h: 1.85, l: 7.7, tint: c.red, courses: 4, size: 1.5, flare: 1.1, sag: 0.08, patch: '#6a3444', trim: c.wood, only: 1 });
    p.merge(low, { at: [side * 3.55, 3.2, -1.1], ry: side > 0 ? 0 : Math.PI });
    // A round shield on each aisle front.
    const shield = P().add(cyl(0.62, 0.62, 0.12, 12), side > 0 ? '#3f6f78' : '#c08a3c', { r: [HALF, 0, 0], ao: 0 }).add(torus(0.62, 0.07, 12), IRON, { ao: 0 }).add(octa(0.17), BRASS, { p: [0, 0, 0.1], s: [1, 1, 0.7], ao: 0 });
    for (const a of [0, HALF]) shield.add(box(1.1, 0.13, 0.05), c.gold, { p: [0, 0, 0.07], r: [0, 0, a + 0.785], ao: 0 });
    p.merge(shield, { at: [side * 5.05, 2.75, 2.3] });
  }

  // The great roof, its gables and what crowns them.
  p.merge(roof(s, { ...nave, l: 9.5, tint: c.red, courses: 9, size: 1.45, sag: 0.26, patch: '#6a3444', trim: c.wood, ridge: '#5c2a38', edge: 0.44 }), { at: [0, eave, -0.55] });
  for (const z of [3, -4.4]) gable(p, nave, { at: [0, eave, z], wide: 7.3, tint: shade(c.board, 1.06) });
  for (let i = 0; i < 15; i++) p.add(plate([[-0.2, 0], [0.2, 0], [0.09, 0.26], [0, 0.52], [-0.09, 0.26]], 0.09), shade(c.gold, s.range(0.72, 0.95)), { p: [0, eave + nave.h + 0.12 - 0.22 * (1 - ((i - 7) / 7) ** 2), -0.55 + (i - 7) * 0.58], r: [0, HALF, 0], ao: 0.2 });
  for (const [z, ry] of [[4.2, 0], [-5.25, Math.PI]]) dragon(p, [0, eave + nave.h + 0.1, z], { k: 0.92, tint: '#8a5540', ry });
  for (const x of [-1, 1]) dragon(p, [x * 4.6, eave + 0.05, 4.15], { k: 0.72, tint: '#8a5540', ry: x * HALF });
  // Gable front: three lancets, tie beam, king post, braces.
  for (const [x, h, y] of [[-1.35, 1.7, 7.35], [0, 2.3, 7.75], [1.35, 1.7, 7.35]]) pane(p, s, { at: [x, y, 3.14], w: 0.78, h, frame: c.wood, pointed: true, bars: [1, 2], power: 1.35 });
  beam(p, [-4.3, eave + 0.1, 3.3], [4.3, eave + 0.1, 3.3], 0.36, c.wood);
  for (let i = 0; i < 9; i++) p.add(cone(0.17, 0.34, 4), c.gold, { p: [(i - 4) * 0.86, eave - 0.24, 3.36], r: [Math.PI, Math.PI / 4, 0], ao: 0 });
  beam(p, [0, 9.7, 3.28], [0, 11.9, 3.28], 0.24, c.wood);
  for (const x of [-1, 1]) beam(p, [x * 0.1, 10.05, 3.26], [x * 1.05, 10.45, 3.26], 0.17, c.wood).add(box(0.2, 0.3, 1.3), c.wood, { p: [x * 3.9, eave + 0.05, 3.6] });

  // Porch.
  const porch = { w: 5.4, h: 3.1, flare: 1.2 };
  p.merge(roof(s, { ...porch, l: 2.5, tint: c.red, courses: 5, size: 1.2, sag: 0.05, trim: c.wood, ridge: '#5c2a38', edge: 0.4 }), { at: [0, 3.75, 4] });
  for (const x of [-1, 1]) {
    p.add(cyl(0.2, 0.26, 3.2, 8), '#7a4a38', { p: [x * 2.05, y0 + 1.5, 4.0], ao: 0.15 }).add(cyl(0.3, 0.2, 0.26, 8), c.gold, { p: [x * 2.05, 3.55, 4.0], ao: 0 }).add(cyl(0.27, 0.27, 0.12, 8), c.gold, { p: [x * 2.05, 1.7, 4.0], ao: 0 }).add(cyl(0.34, 0.4, 0.3, 8), c.stone, { finish: 'brick', p: [x * 2.05, y0 + 0.1, 4.0] });
    beam(p, [x * 2.05, 3.8, 3], [x * 2.05, 3.8, 5.1], 0.26, c.wood);
    beam(p, [x * 2.05, 3, 4.05], [x * 1.25, 3.75, 4.05], 0.16, c.wood);
  }
  beam(p, [-2.4, 3.95, 5], [2.4, 3.95, 5], 0.26, c.wood);
  dragon(p, [0, 6.85, 5.1], { k: 0.62, tint: '#7a4a38' });
  door(p, s, { at: [0, y0, 3], w: 2.5, h: 3, tint: '#8a4a3a', stone: c.stone, leaves: 2 });
  sign(p, 'banner', { at: [0, 5.85, 5.3], shape: 'pennon', board: '#b03242', k: 0.86, drop: 0.25 });

  // Long banners, fires and the notice board.
  for (const x of [-1, 1]) {
    p.merge(banner(s, { w: 1.25, h: 3.9, tint: '#b52f40', emblem: c.gold, bar: BRASS }), { at: [x * 3.15, 7.05, 4.0] });
    beam(p, [x * 3.15, 7.05, 3.05], [x * 3.15, 7.05, 4.05], 0.09, IRON);
    p.merge(brazier(s, { h: 1.15, tint: '#4b4258', size: 1.15 }), { at: [x * 3.05, 0, 4.35] });
  }
  const board = P().add(box(2.1, 1.35, 0.1), '#8a6852', { ao: 0.1 });
  for (const y of [-0.72, 0.72]) board.add(box(2.35, 0.14, 0.18), c.wood, { p: [0, y, 0] });
  for (const x of [-1, 1]) board.add(box(0.14, 2.5, 0.16), c.wood, { p: [x * 1.12, -0.45, 0] });
  board.add(taper(2.3, 2.7, 0.22, 0.16, 0.7), c.red, { p: [0, 0.92, 0.08] });
  papers(board, s, { at: [0, 0, 0.07], w: 1.9, h: 1.15, n: 9 });
  p.merge(board, { at: [5, 1.75, 4.3], ry: -0.14 });
  p.merge(bench(s, { back: false, stone: c.stone }), PORCH_BENCHES.hall);
  for (const x of [-1.55, 1.55]) lantern(p, [x, 3.85, 5], 0.95, { power: 2, drop: 0.12 });
  return p;
}

// ---- the Vault

export function vault(s) {
  const p = P();
  const c = { stone: '#a8b0c4', dark: '#7f8399', copper: '#35a48e', bright: '#7fe0c4', raw: '#a8674a', steel: '#6c7590' };
  const z0 = -0.95;
  const y0 = 0.6;

  p.add(box(9.9, 0.3, 10.8), shade(c.dark, 0.9), { p: [0, 0.15, 0] }).add(wall(9.3, 10, 0.3), c.dark, { p: [0, 0.45, -0.1], r: [-HALF, 0, 0], ao: 0 });
  // Drum: base course, wall, pilasters, slits of light, cornice with dentils.
  const drum = (r, h, y, tint, o) => p.add(cyl(r, r, h, 12), tint, { p: [0, y + h / 2, z0], r: [0, TAU / 24, 0], ...o });
  drum(4.45, 0.8, y0, shade(c.stone, 0.82), { ao: 0.2 });
  drum(4.2, 5, y0 + 0.6, c.stone, { ao: 0.25, vary: 0.05 });
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    p.add(taper(0.52, 0.62, 5, 0.34, 0.4), shade(c.stone, s.range(1.02, 1.14)), { p: [x * 4.22, y0 + 2.6, z0 + z * 4.22], r: [0, a, 0], ao: 0.2 }).add(box(0.78, 0.26, 0.5), shade(c.stone, 1.25), { p: [x * 4.24, 5.5, z0 + z * 4.24], r: [0, a, 0], ao: 0 });
    const b = (i / 12) * TAU;
    if (i > 1 && i < 11) pane(p, s, { at: [Math.sin(b) * 4.06, 3.6, z0 + Math.cos(b) * 4.06], ry: b, w: 0.34, h: 2, frame: shade(c.stone, 0.72), light: TEAL, power: 0.95, bars: [0, 2], sill: false, pointed: true });
  }
  // Green streaks where the rain runs off the copper.
  for (let i = 0; i < 16; i++) { const a = TAU * (0.14 + 0.72 * (i / 15)); const l = s.range(0.7, 2.4); p.add(taper(s.range(0.2, 0.4), 0.05, l, 0.1, 0.04), mix(c.stone, c.copper, 0.45), { p: [Math.sin(a) * 4.13, 5.6 - l / 2, z0 + Math.cos(a) * 4.13], r: [0, a, 0], ao: 0 }); }
  drum(4.62, 0.3, 5.62, shade(c.stone, 1.15), { ao: 0 });
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; const r = 4.56 * (i % 2 ? 1 : Math.cos(TAU / 24)); p.add(box(0.34, 0.24, 0.3), c.stone, { finish: 'brick', p: [Math.sin(a) * r, 6.03, z0 + Math.cos(a) * r], r: [0, a, 0], ao: 0.2 }); }
  drum(4.95, 0.26, 6.12, shade(c.stone, 1.2), { ao: 0.2 });

  // Dome of weathered copper, with ribs and a lantern.
  const dome = [[6.36, 4.6], [7.1, 4.58], [8, 4.3], [8.9, 3.68], [9.65, 2.78], [10.2, 1.75], [10.45, 1.12]];
  for (let i = 1; i < dome.length; i++) {
    const [[y1, r1], [y2, r2]] = [dome[i - 1], dome[i]];
    for (let k = 0; k < 12; k++) {
      const at = (a, r, y) => [Math.sin(a) * r, y, z0 + Math.cos(a) * r];
      const [a, b] = [((k - 0.5) / 12) * TAU, ((k + 0.5) / 12) * TAU];
      const worn = s.rand() < 0.1 ? mix(c.raw, c.copper, 0.68) : shade(mix(c.copper, c.bright, s.rand() * 0.35), s.range(0.88, 1.08));
      p.add(hexa([at(a, r1 - 0.2, y1), at(b, r1 - 0.2, y1), at(b, r2 - 0.2, y2), at(a, r2 - 0.2, y2)], [at(a, r1 + 0.05, y1 - 0.04), at(b, r1 + 0.05, y1 - 0.04), at(b, r2, y2), at(a, r2, y2)]), worn, { ao: 0.12, vary: 0.05 });
    }
  }
  for (let k = 0; k < 12; k++) { const a = ((k + 0.5) / 12) * TAU; rail(p, dome.map(([y, r]) => [Math.sin(a) * (r + 0.03), y, z0 + Math.cos(a) * (r + 0.03)]), 0.15, c.bright, { ao: 0 }); }
  p.add(cyl(1.35, 1.5, 0.3, 12), shade(c.stone, 1.1), { p: [0, 10.5, z0] }).lit(cyl(0.6, 0.6, 1.05, 8), TEAL, 1.35, { p: [0, 11.15, z0] });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.add(cyl(0.1, 0.12, 1.1, 6), c.stone, { finish: 'brick', p: [Math.sin(a) * 0.9, 11.2, z0 + Math.cos(a) * 0.9] }); }
  p.add(cyl(1.2, 1.1, 0.16, 12), shade(c.stone, 1.2), { p: [0, 11.8, z0] });
  p.merge(hat(s, { r: 1.2, h: 1.2, sides: 12, courses: 3, tint: c.copper, flare: 1.25, tip: null }), { at: [0, 11.86, z0] });
  p.add(octa(0.2), BRASS, { p: [0, 13.15, z0], s: [1, 1.8, 1], ao: 0 });

  // Portico: back wall, four columns, entablature, copper gable.
  p.add(wall(8.6, 5, 1.5), c.stone, { finish: 'brick', p: [0, y0 + 2.5, 2.55], ao: 0.2, vary: 0.04 });
  quoins(p, s, { w: 8.7, h: 4.9, d: 1.6, at: [0, y0, 2.55], tint: c.stone, size: 0.55, corners: [0, 3] });
  for (const x of [-3.75, -2.35, 2.35, 3.75]) {
    p.add(box(0.96, 0.22, 0.96), c.dark, { p: [x, y0 + 0.11, 4.55] }).add(cyl(0.4, 0.46, 0.22, 10), shade(c.stone, 1.1), { p: [x, y0 + 0.32, 4.55] });
    p.add(cyl(0.31, 0.38, 4, 10), shade(c.stone, 1.1), { p: [x, y0 + 2.4, 4.55], ao: 0.2, vary: 0.07 }).add(cyl(0.5, 0.32, 0.3, 10), c.copper, { p: [x, y0 + 4.5, 4.55], ao: 0 }).add(box(0.98, 0.18, 0.98), shade(c.stone, 1.2), { p: [x, y0 + 4.74, 4.55] });
  }
  p.add(box(9.2, 0.62, 2.1), shade(c.stone, 1.06), { p: [0, 5.72, 4.1] }).add(box(9.6, 0.2, 2.5), shade(c.stone, 1.25), { p: [0, 6.1, 4.1] });
  for (let i = 0; i < 17; i++) p.add(box(0.26, 0.2, 0.2), c.dark, { p: [(i - 8) * 0.54, 5.95, 5.22], ao: 0 });
  const ped = { w: 9.9, h: 2, flare: 1 };
  p.merge(roof(s, { ...ped, l: 3, tint: c.copper, courses: 4, size: 1.5, flare: 1, sag: 0, thick: 0.1, patch: mix(c.raw, c.copper, 0.68), trim: c.bright, ridge: c.bright, edge: 0.26 }), { at: [0, 6.2, 4] });
  gable(p, ped, { at: [0, 6.18, 5.1], wide: 9, tint: c.dark, foot: 0 });
  // In the gable a great coin between two panels; an ornament on each corner of the roof.
  p.add(cyl(0.62, 0.62, 0.16, 14), c.bright, { p: [0, 7.02, 5.28], r: [HALF, 0, 0], ao: 0 }).lit(cyl(0.48, 0.48, 0.1, 14), '#ffc46a', 0.82, { p: [0, 7.02, 5.36], r: [HALF, 0, 0] }).add(box(0.16, 0.46, 0.06), c.dark, { p: [0, 7.02, 5.42], ao: 0 });
  for (const x of [-1, 1]) {
    const panel = (k, d, tint) => p.add(plate([[0.95, 0.24], [3.3, 0.24], [0.95, 1.2]].map(([u, y]) => [x * (1.75 + (u - 1.75) * k), 0.56 + (y - 0.56) * k]), d), tint, { p: [0, 6.2, 5.27], ao: 0 });
    panel(1, 0.14, c.copper);
    panel(0.66, 0.2, shade(c.dark, 0.6));
    p.add(octa(0.26), c.bright, { p: [x * 4.7, 6.72, 5.25], s: [1, 1.7, 1], ao: 0 });
  }
  p.add(octa(0.3), c.bright, { p: [0, 8.62, 5.25], s: [1, 1.8, 1], ao: 0 });

  // The round door: stone ring, steel leaf, bolts, wheel, and light at the seam.
  const leaf = P();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; leaf.add(taper(0.84, 0.68, 0.56, 0.5, 0.5), shade(c.dark, s.range(0.9, 1.2)), { p: [Math.sin(a) * 1.98, Math.cos(a) * 1.98, 0], r: [0, 0, -a], ao: 0 }); }
  leaf.lit(torus(1.68, 0.07, 28), TEAL, 1.9, { p: [0, 0, 0.12] });
  leaf.add(cyl(1.62, 1.62, 0.36, 24), c.steel, { p: [0, 0, 0.14], r: [HALF, 0, 0], ao: 0, vary: 0.03 }).add(cyl(1.18, 1.3, 0.16, 24), shade(c.steel, 1.25), { p: [0, 0, 0.38], r: [HALF, 0, 0], ao: 0, vary: 0.03 }).add(torus(1.42, 0.05, 24), BRASS, { p: [0, 0, 0.33], ao: 0 });
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; leaf.add(cyl(0.09, 0.09, 0.12, 6), BRASS, { p: [Math.sin(a) * 1.46, Math.cos(a) * 1.46, 0.36], r: [HALF, 0, 0], ao: 0 }); }
  for (let i = 0; i < 4; i++) leaf.add(box(0.2, 0.62, 0.16), shade(c.steel, 0.7), { p: [Math.sin(i * HALF + 0.785) * 0.9, Math.cos(i * HALF + 0.785) * 0.9, 0.5], r: [0, 0, -(i * HALF + 0.785)], ao: 0 });
  leaf.add(torus(0.58, 0.065, 16), BRASS, { p: [0, 0, 0.78], ao: 0 }).add(cyl(0.16, 0.2, 0.5, 8), BRASS, { p: [0, 0, 0.6], r: [HALF, 0, 0], ao: 0 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; beam(leaf, [0, 0, 0.78], [Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0.78], 0.07, BRASS, { ao: 0 }); leaf.add(octa(0.1), BRASS, { p: [Math.sin(a) * 0.84, Math.cos(a) * 0.84, 0.78], ao: 0 }); }
  for (const y of [-0.75, 0.75]) leaf.add(cyl(0.17, 0.17, 0.62, 8), c.steel, { p: [1.72, y, 0.3], ao: 0 }).add(box(0.9, 0.24, 0.14), c.steel, { p: [1.35, y, 0.36], ao: 0 });
  p.merge(leaf, { at: [0, y0 + 1.86, 3.32] });
  p.add(box(3, 0.14, 1.3), shade(c.stone, 1.15), { p: [0, y0 + 0.04, 4.1] });

  for (const x of [-3.05, 3.05]) lantern(p, [x, 5.4, 4.55], 1.15, { light: TEAL, metal: '#3d6a62', drop: 1 });
  sign(p, 'key', { at: [0, 5.55, 5.28], shape: 'plaque', board: '#25494a', rim: c.bright, tint: '#ffe0a0', k: 0.62, drop: 0.12 });
  return p;
}

// ---- The Long Rest

export function inn(s) {
  const p = P();
  const c = { roof: '#6a4c9a', wall: '#d2b99c', wood: '#4a3036', stone: '#8a7e88' };
  const frame = (q, a, b, y0, y1, z, n, { ry = 0, x = 0, brace = [] } = {}) => {
    // Posts, rails and slanting braces on a wall from a to b.
    const f = P();
    for (let i = 0; i <= n; i++) beam(f, [lerp(a, b, i / n), y0, 0], [lerp(a, b, i / n) + s.range(-0.04, 0.04), y1, 0], 0.22, c.wood, { d: 0.16 });
    for (const y of [y0 + 0.08, y1 - 0.08]) beam(f, [a - 0.1, y, 0], [b + 0.1, y, 0], 0.24, c.wood, { d: 0.18 });
    for (const [i, up] of brace) beam(f, [lerp(a, b, i / n), up > 0 ? y0 : y1, 0], [lerp(a, b, (i + 1) / n), up > 0 ? y1 : y0, 0], 0.17, c.wood, { d: 0.12 });
    q.merge(f, { at: [x, 0, z], ry });
  };

  // Ground floor of stone.
  p.add(wall(12.6, 9.8, 0.2), shade(c.stone, 0.7), { p: [0, 0.1, 0], r: [-HALF, 0, 0], ao: 0 });
  p.add(wall(10.7, 3.2, 7.7), shade('#a8968f', 0.95), { p: [0, 1.7, -0.75], ao: 0.3 });
  stones(p, s, { w: 10.75, h: 2.8, d: 7.75, at: [0, 0.2, -0.75], tint: c.stone, n: 40, faces: [0, 1, 0, 3, 2] });
  quoins(p, s, { w: 10.8, h: 3.1, d: 7.8, at: [0, 0.2, -0.75], tint: shade(c.stone, 1.15) });
  door(p, s, { at: [0, 0.2, 3.12], w: 1.7, h: 2.65, tint: '#7a4a6a', stone: shade(c.stone, 1.15), glow: WARM });
  p.add(box(2.7, 0.14, 1.1), shade(c.stone, 1.2), { p: [0, 0.24, 3.8] });
  pane(p, s, { at: [-3.1, 1.95, 3.14], w: 2.3, h: 1.45, frame: c.wood, bars: [3, 1], power: 1.4, flowers: BLOSSOM });
  pane(p, s, { at: [2.95, 1.95, 3.14], w: 1.5, h: 1.4, frame: c.wood, bars: [2, 1], power: 1.4, shutters: '#6a4c86' });
  for (const side of [-1, 1]) for (const z of [-2.6, 0.9]) pane(p, s, { at: [side * 5.38, 1.95, z], ry: side * HALF, w: 0.9, h: 1.2, frame: c.wood });

  // Upper floor, pushed out over the street and leaning.
  const up = P();
  for (let i = 0; i < 13; i++) up.add(box(0.24, 0.26, 9.2), shade(c.wood, s.range(0.85, 1.15)), { p: [(i - 6) * 0.93, 3.34, -0.55], ao: 0 });
  up.add(wall(11.7, 2.6, 8.7), c.wall, { finish: 'plaster', p: [0, 4.75, -0.6], ao: 0.26 });
  frame(up, -5.8, 5.8, 3.48, 6.05, 3.8, 9, { brace: [[0, 1], [8, -1], [3, -1], [5, 1]] });
  frame(up, -5.8, 5.8, 3.48, 6.05, -5, 8, { brace: [[0, 1], [7, -1]] });
  for (const side of [-1, 1]) frame(up, -4.3, 4.3, 3.48, 6.05, -0.6, 6, { ry: side * HALF, x: side * 5.9, brace: [[0, 1], [5, -1]] });
  for (const [x, w] of [[-3.95, 1], [-2.62, 1], [0, 1.05], [2.65, 0.95]]) pane(up, s, { at: [x, 4.85, 3.84], w, h: 1.3, frame: c.wood, bars: [1, 2], flowers: x === 0 ? BLOSSOM : undefined });
  for (const side of [-1, 1]) for (const z of [-2.05, 0.85]) pane(up, s, { at: [side * 5.92, 4.8, z], ry: side * HALF, w: 0.95, h: 1.25, frame: c.wood, bars: [1, 2] });
  pane(up, s, { at: [2, 4.8, -5.02], ry: Math.PI, w: 1, h: 1.2, frame: c.wood });

  const main = { w: 10.6, h: 5, flare: 1.3 };
  up.merge(roof(s, { ...main, l: 13.1, tint: c.roof, courses: 7, size: 1.8, sag: 0.5, patch: '#4c3a72', trim: c.wood, ridge: '#8a6cb8', edge: 0.38 }), { at: [0, 5.85, -0.6], ry: HALF });
  for (const side of [-1, 1]) {
    const end = P();
    gable(end, main, { wide: 8.7, tint: c.wall, foot: 0.05 });
    for (const [y, half] of [[-0.02, 4.3], [0.9, 3.4]]) beam(end, [-half, y, 0.13], [half, y, 0.13], 0.24, c.wood);
    beam(end, [0, 0.9, 0.16], [0, 4.6, 0.16], 0.22, c.wood);
    for (const x of [-1, 1]) beam(end, [x * 2.3, 0.9, 0.16], [x * 0.2, 3.2, 0.16], 0.18, c.wood);
    pane(end, s, { at: [0, 1.9, 0.18], w: 0.8, h: 1, frame: c.wood });
    up.merge(end, { at: [side * 5.8, 5.85, -0.6], ry: side * HALF });
  }

  // The big gable in front, one storey higher.
  const bay = { w: 5.4, h: 3.9, flare: 1.25 };
  up.add(box(4.2, 2.3, 4.6), c.wall, { finish: 'plaster', p: [-3.25, 6.9, 1.95], ao: 0.2 });
  for (let i = 0; i < 6; i++) up.add(box(0.2, 0.24, 0.7), c.wood, { p: [-5.15 + i * 0.76, 5.92, 4.1], ao: 0 });
  up.merge(roof(s, { ...bay, l: 6, tint: c.roof, courses: 6, size: 1.4, sag: 0.16, patch: '#4c3a72', trim: c.wood, ridge: '#8a6cb8', edge: 0.38 }), { at: [-3.25, 7.75, 1.95] });
  gable(up, bay, { at: [-3.25, 7.75, 4.12], wide: 4.2, tint: c.wall });
  const front = P();
  frame(front, -2.05, 2.05, 6, 8.1, 4.3, 4, { brace: [[0, 1], [3, -1]] });
  beam(front, [0, 8.1, 4.3], [0, 11.3, 4.3], 0.2, c.wood);
  for (const x of [-1, 1]) beam(front, [x * 1.5, 8.1, 4.3], [x * 0.1, 10, 4.3], 0.17, c.wood);
  up.merge(front, { at: [-3.25, 0, 0] });
  for (const x of [-3.78, -2.72]) pane(up, s, { at: [x, 7.05, 4.34], w: 0.82, h: 1.25, frame: c.wood, bars: [1, 2], power: 1.4 });
  pane(up, s, { at: [-3.25, 9.05, 4.32], w: 0.5, h: 0.62, frame: c.wood, bars: [1, 0], pointed: true, sill: false });

  // A dormer, two chimneys.
  const dormer = P().add(box(1.5, 1.4, 2.2), c.wall, { finish: 'plaster', p: [0, 0.5, -1], ao: 0.2 });
  pane(dormer, s, { at: [0, 0.55, 0.12], w: 0.85, h: 0.9, frame: c.wood });
  dormer.merge(roof(s, { w: 2.3, h: 1.35, l: 2.9, tint: c.roof, courses: 3, size: 1.2, sag: 0, trim: c.wood, ridge: '#8a6cb8', edge: 0.24 }), { at: [0, 1.1, -0.9] });
  up.merge(dormer, { at: [1.75, 7.1, 2.7] });
  chimney(up, s, { at: [3, 8.6, -2.2], w: 0.95, h: 2.2, tint: '#8a5f5c', ry: 0.2 });
  warp(up, (x, y, z) => { const k = Math.max(0, y - 3.4); return [x + k * 0.055 + Math.sin(k * 0.62) * 0.2, y + x * k * 0.0045, z + Math.sin(k * 0.5) * 0.14]; });
  p.merge(up);
  chimney(p, s, { at: [-5.7, 0, -1.4], w: 1.2, d: 1.5, h: 10.7, tint: '#86706c', pots: 2 });

  // The turret, leaning the other way.
  const tur = P();
  const [tx, tz] = [4.75, 2.75];
  tur.add(cyl(1.6, 0.5, 1.5, 8), c.wood, { p: [tx, 3.1, tz], ao: 0.3 }).add(cyl(1.6, 1.6, 4.6, 8), c.wall, { finish: 'plaster', p: [tx, 6.1, tz], ao: 0.2 });
  for (const y of [3.9, 5.95, 8.3]) tur.add(cyl(1.7, 1.7, 0.24, 8), c.wood, { p: [tx, y, tz], ao: 0 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    beam(tur, [tx + Math.sin(a) * 1.6, 3.9, tz + Math.cos(a) * 1.6], [tx + Math.sin(a) * 1.6, 8.3, tz + Math.cos(a) * 1.6], 0.19, c.wood);
    const b = a + TAU / 16;
    if (i === 0 || i === 7 || i === 1 || i === 2) for (const y of [4.95, 7.1]) pane(tur, s, { at: [tx + Math.sin(b) * 1.49, y, tz + Math.cos(b) * 1.49], ry: b, w: 0.66, h: 1.05, frame: c.wood, bars: [1, 1], power: 1.4 });
  }
  tur.merge(hat(s, { r: 2.3, h: 4.6, sides: 8, courses: 7, tint: c.roof, flare: 1.5, lean: [0.75, 0.1] }), { at: [tx, 8.35, tz], ry: 0 });
  warp(tur, (x, y, z) => { const k = Math.max(0, y - 3.4); return [x - k * 0.045, y, z + k * 0.02]; });
  p.merge(tur);

  // By the door.
  bracket(p, [1.75, 5.1, 3.9], 1.5);
  sign(p, 'bed', { at: [1.75, 5.05, 5.15], shape: 'arched', board: '#3a2a52', k: 0.74, drop: 0.3 });
  for (const x of [-1.3, 1.3]) lantern(p, [x, 3.25, 4], 1.1, { power: 2.1 });
  p.merge(bench(s, { tint: '#80604c', back: false, stone: c.stone }), PORCH_BENCHES.inn);
  p.merge(barrel(s), { at: [4.5, 0.18, 3.95] }).merge(barrel(s, { h: 1 }), { at: [5.45, 0.18, 3.7] });
  p.add(cyl(0.12, 0.09, 0.2, 7), '#c08a5a', { p: [4.4, 1.4, 4] }).add(cyl(0.12, 0.09, 0.2, 7), '#c08a5a', { p: [4.7, 1.4, 3.85] });
  // Ivy up the left corner.
  for (let i = 0; i < 26; i++) { const y = 0.3 + s.rand() * 5; const k = 1 - y / 7; p.add(rough(ico(s.range(0.2, 0.4)), 0.06, i), shade('#58794e', s.range(0.72, 1.2)), { p: [-5.35 + s.range(-0.35, 1.3) * k + (y > 3.4 ? -0.4 : 0), y, 3.2 + (y > 3.4 ? 0.7 : 0.05)], s: [1.1, 1, 0.45], ao: 0.4 }); }
  return p;
}

// ---- houses

const ROOFS = ['#bc5635', '#b54428', '#647a71', '#ce7743', '#a54a37'];
const WALLS = ['#fff2cb', '#edcda1', '#e1e3bf', '#ffdd98', '#fff0ca'];

/** Timber on one wall: posts, rails and two braces. Faces +Z at z = 0. */
function timbers(s, w, y0, y1, n, tint) {
  const p = P();
  for (let i = 0; i <= n; i++) beam(p, [(i / n - 0.5) * w, y0, 0], [(i / n - 0.5) * w, y1, 0], 0.2, tint, { d: 0.14 });
  for (const y of [y0, y1]) beam(p, [-w / 2 - 0.08, y, 0], [w / 2 + 0.08, y, 0], 0.22, tint, { d: 0.17 });
  for (const x of [-1, 1]) beam(p, [(x * w) / 2, y0, 0], [x * (w / 2 - w / n), y1, 0], 0.15, tint, { d: 0.1 });
  return p;
}
const lean = (p, a, b, from = 2.6) => warp(p, (x, y, z) => { const k = Math.max(0, y - from); return [x + k * a * 1.5 + Math.sin(k * 0.9) * a * 2.6, y + x * k * a * 0.12, z + k * b]; });

const BUILD = {
  /** Narrow and tall, gable to the street, each floor further out than the one below. */
  gable(s, c) {
    const p = P().add(box(4.4, 2.8, 5.6), c.stone, { finish: 'brick', p: [0, 1.4, -0.3], ao: 0.3 });
    stones(p, s, { w: 4.45, h: 2.4, d: 5.65, at: [0, 0.1, -0.3], tint: c.stone, n: 18 });
    door(p, s, { at: [-0.95, 0, 2.5], w: 1.25, h: 2.3, tint: c.door });
    pane(p, s, { at: [1.05, 1.6, 2.52], w: 0.95, h: 1, light: c.light(), shutters: c.paint });
    const up = P().add(box(4.9, 2.5, 6.1), c.wall, { finish: 'plaster', p: [0, 4.05, -0.2], ao: 0.25 });
    for (let i = 0; i < 6; i++) up.add(box(0.2, 0.22, 6.5), c.wood, { p: [(i - 2.5) * 0.9, 2.84, -0.15], ao: 0 });
    for (const [z, ry] of [[2.88, 0], [-3.28, Math.PI]]) up.merge(timbers(s, 4.8, 2.95, 5.3, 4, c.wood), { at: [0, 0, z], ry });
    for (const x of [-1.2, 1.2]) pane(up, s, { at: [x, 4.15, 2.9], w: 0.85, h: 1.15, light: c.light(), bars: [1, 2] });
    for (const x of [-1, 1]) {
      up.merge(timbers(s, 5.9, 2.95, 5.3, 4, c.wood), { at: [x * 2.46, 0, -0.2], ry: x * HALF });
      pane(up, s, { at: [x * 2.48, 4.1, 0.55], ry: x * HALF, w: 0.8, h: 1.05, light: c.light() });
    }
    const shape = { w: 6.2, h: 4.3, flare: 1.25 };
    up.merge(roof(s, { ...shape, l: 7.1, tint: c.roof, courses: 6, size: 2.2, sag: 0.2, patch: c.patch, trim: c.wood }), { at: [0, 5.1, -0.1] });
    for (const z of [2.7, -3.1]) gable(up, shape, { at: [0, 5.1, z], wide: 4.9, tint: c.wall });
    pane(up, s, { at: [0, 6.5, 2.88], w: 0.7, h: 0.8, light: c.light(), pointed: true });
    chimney(up, s, { at: [1.3, 7, -1.4], w: 0.75, h: 2.4 });
    pane(up, s, { at: [0.6, 4.1, -3.3], ry: Math.PI, w: 0.8, h: 1.05, light: c.light() });
    return p.merge(lean(up, 0.05, 0.012));
  },
  /** Low walls under one great roof, ridge along the street, with a dormer and a stack at the end. */
  cottage(s, c) {
    const p = P().add(box(6.6, 2.5, 4.6), c.wall, { finish: 'plaster', p: [0, 1.25, -0.1], ao: 0.3 });
    stones(p, s, { w: 6.65, h: 0.7, d: 4.65, at: [0, 0, -0.1], tint: c.stone, n: 18 });
    p.merge(timbers(s, 6.5, 0.8, 2.6, 6, c.wood), { at: [0, 0, 2.24] });
    door(p, s, { at: [0.6, 0, 2.2], w: 1.25, h: 2.2, tint: c.door, stone: null });
    for (const x of [-1.85, 2.35]) pane(p, s, { at: [x, 1.6, 2.26], w: 1, h: 0.85, light: c.light(), shutters: x < 0 ? c.paint : undefined, flowers: x < 0 ? BLOSSOM : undefined });
    for (const x of [-1, 1]) pane(p, s, { at: [x * 3.32, 1.55, -0.2], ry: x * HALF, w: 0.8, h: 0.9, light: c.light() });
    const shape = { w: 6.6, h: 4.2, flare: 1.35 };
    const up = P().merge(roof(s, { ...shape, l: 7.7, tint: c.roof, courses: 6, size: 2.2, sag: 0.42, patch: c.patch, trim: c.wood }), { at: [0, 2.35, -0.1], ry: HALF });
    for (const x of [-1, 1]) gable(up, shape, { at: [x * 3.2, 2.35, -0.1], ry: x * HALF, wide: 4.6, tint: c.wall });
    const d = P().add(box(1.5, 1.3, 1.8), c.wall, { finish: 'plaster', p: [0, 0.4, -0.8] });
    pane(d, s, { at: [0, 0.45, 0.12], w: 0.9, h: 0.8, light: c.light() });
    d.merge(roof(s, { w: 2.3, h: 1.2, l: 2.5, tint: c.roof, courses: 3, size: 2.2, sag: 0, trim: c.wood, edge: 0.22 }), { at: [0, 0.95, -0.7] });
    up.merge(d, { at: [-0.8, 3.6, 1.6] });
    p.merge(lean(up, 0.03, 0)).merge(timbers(s, 6.5, 0.7, 2.4, 5, c.wood), { at: [0, 0, -2.44], ry: Math.PI });
    pane(p, s, { at: [0.65, 1.55, -2.44], ry: Math.PI, w: 0.8, h: 0.8, light: c.light() });
    chimney(p, s, { at: [3.35, 0, -0.9], w: 0.95, d: 1.3, h: 6.3 });
    return p;
  },
  /** A round house with a tall crooked hat, and a lean-to for the door. */
  tower(s, c) {
    const p = P().add(cyl(2.25, 2.5, 3, 10), c.stone, { finish: 'brick', p: [-0.6, 1.5, -0.2], ao: 0.3 });
    for (let i = 0; i < 16; i++) { const a = s.rand() * TAU; const y = s.range(0.3, 2.7); const r = 2.46 - y * 0.08; p.add(box(0.7, 0.34, 0.2), shade(c.stone, s.range(0.84, 1.2)), { p: [-0.6 + Math.sin(a) * r, y, -0.2 + Math.cos(a) * r], r: [0, a, 0] }); }
    const up = P().add(cyl(2.55, 2.45, 2.9, 10), c.wall, { finish: 'plaster', p: [-0.6, 4.55, -0.2], ao: 0.25 });
    for (const y of [3.1, 5.95]) up.add(cyl(2.68, 2.62, 0.24, 10), c.wood, { p: [-0.6, y, -0.2], ao: 0 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      beam(up, [-0.6 + Math.sin(a) * 2.46, 3.1, -0.2 + Math.cos(a) * 2.46], [-0.6 + Math.sin(a) * 2.56, 5.95, -0.2 + Math.cos(a) * 2.56], 0.19, c.wood);
      const b = a + TAU / 20;
      if ([0, 2, 5, 7, 9].includes(i)) pane(up, s, { at: [-0.6 + Math.sin(b) * 2.4, 4.6, -0.2 + Math.cos(b) * 2.4], ry: b, w: 0.75, h: 1.1, light: c.light() });
    }
    up.merge(hat(s, { r: 3.4, h: 5.4, sides: 10, courses: 8, tint: c.roof, flare: 1.45, lean: [0.9, -0.2] }), { at: [-0.6, 5.95, -0.2] });
    p.merge(lean(up, -0.02, 0));
    p.add(box(2.6, 2.7, 3), c.wall, { finish: 'plaster', p: [1.8, 1.35, 0.9], ao: 0.3 });
    p.merge(timbers(s, 2.5, 0.15, 2.7, 2, c.wood), { at: [1.8, 0, 2.42] });
    door(p, s, { at: [1.8, 0, 2.42], w: 1.2, h: 2.2, tint: c.door });
    const annex = { w: 3.9, h: 2.1, flare: 1.2 };
    p.merge(roof(s, { ...annex, l: 3.7, tint: c.roof, courses: 4, size: 2.2, sag: 0.1, patch: c.patch, trim: c.wood }), { at: [1.8, 2.5, 0.9] });
    gable(p, annex, { at: [1.8, 2.5, 2.3], wide: 2.6, tint: c.wall });
    pane(p, s, { at: [3.12, 1.5, 0.8], ry: HALF, w: 0.8, h: 0.9, light: c.light() });
    chimney(p, s, { at: [2.5, 3, -0.2], w: 0.6, h: 2.6, pots: 1 });
    lantern(p, [0.85, 2.6, 2.6], 0.9);
    return p;
  },
  /** Two wings: one along the street, one with its gable to it. */
  cross(s, c) {
    const p = P().add(box(7, 3, 4.4), c.wall, { finish: 'plaster', p: [0, 1.5, -1.1], ao: 0.3 }).add(box(3.6, 3, 4.6), c.stone, { finish: 'brick', p: [-1.5, 1.5, 0.95], ao: 0.3 });
    stones(p, s, { w: 3.65, h: 2.6, d: 4.65, at: [-1.5, 0.1, 0.95], tint: c.stone, n: 16, faces: [0, 0, 3, 1] });
    p.merge(timbers(s, 3.1, 0.2, 3, 3, c.wood), { at: [1.9, 0, 1.14] });
    door(p, s, { at: [1.2, 0, 1.12], w: 1.2, h: 2.25, tint: c.door, stone: null });
    pane(p, s, { at: [2.75, 1.65, 1.16], w: 0.85, h: 0.95, light: c.light(), flowers: BLOSSOM });
    pane(p, s, { at: [-1.5, 1.65, 3.28], w: 1.5, h: 1.2, light: c.light(), bars: [2, 1], hood: c.roof });
    for (const x of [-1, 1]) pane(p, s, { at: [x * 3.52, 1.65, -1.2], ry: x * HALF, w: 0.8, h: 1, light: c.light() });
    const [a, b] = [{ w: 6, h: 3.3, flare: 1.25 }, { w: 5, h: 4.2, flare: 1.25 }];
    const up = P().merge(roof(s, { ...a, l: 8, tint: c.roof, courses: 5, size: 2.2, sag: 0.3, patch: c.patch, trim: c.wood }), { at: [0, 2.7, -1.1], ry: HALF });
    for (const x of [-1, 1]) gable(up, a, { at: [x * 3.4, 2.7, -1.1], ry: x * HALF, wide: 4.4, tint: c.wall });
    up.add(box(3.9, 1.5, 4.6), c.wall, { finish: 'plaster', p: [-1.5, 3.7, 1.1], ao: 0.2 });
    up.merge(roof(s, { ...b, l: 6, tint: c.roof, courses: 5, size: 2.2, sag: 0.12, patch: c.patch, trim: c.wood }), { at: [-1.5, 4.05, 0.9] });
    gable(up, b, { at: [-1.5, 4.05, 3.28], wide: 3.9, tint: c.wall });
    up.merge(timbers(s, 3.8, 3.05, 4.4, 4, c.wood), { at: [-1.5, 0, 3.44] });
    beam(up, [-1.5, 4.4, 3.44], [-1.5, 7.8, 3.44], 0.19, c.wood);
    for (const x of [-2.15, -0.85]) pane(up, s, { at: [x, 5.1, 3.46], w: 0.75, h: 1, light: c.light() });
    chimney(up, s, { at: [2, 4.6, -1.7], w: 0.85, h: 2.6 });
    pane(p, s, { at: [-1.2, 1.65, -3.32], ry: Math.PI, w: 1, h: 1, light: c.light() });
    p.merge(lean(up, 0.022, 0.02, 3));
    return p;
  },
  /** Merchant's store: broken-pitched roof, loading doors and a hoist. */
  loft(s, c) {
    const p = P().add(box(5.2, 3, 5.8), c.stone, { finish: 'brick', p: [0, 1.5, -0.2], ao: 0.3 });
    stones(p, s, { w: 5.25, h: 2.7, d: 5.85, at: [0, 0.1, -0.2], tint: c.stone, n: 16 });
    quoins(p, s, { w: 5.3, h: 2.9, d: 5.9, at: [0, 0, -0.2], tint: shade(c.stone, 1.2), size: 0.58, corners: [0, 3] });
    door(p, s, { at: [0, 0, 2.72], w: 2, h: 2.5, tint: c.door, leaves: 2 });
    for (const x of [-1.85, 1.85]) pane(p, s, { at: [x, 1.75, 2.74], w: 0.6, h: 0.9, light: c.light(), bars: [1, 1] });
    for (const x of [-1, 1]) pane(p, s, { at: [x * 2.63, 1.75, -0.4], ry: x * HALF, w: 0.8, h: 0.9, light: c.light() });
    // Lower slopes nearly upright, upper ones shallow.
    const up = P();
    const [lo, hi] = [[2.95, 0.55], [2.1, 3.2]];
    for (const side of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
      const at = (k, z, o) => [side * (lerp(lo[0], hi[0], k) + o), 2.7 + lerp(0, 2.65, k), z];
      const [z0, z1] = [-3.35 + i * 1.68, -3.35 + (i + 1) * 1.68];
      const [k0, k1] = [r / 4 - 0.02, Math.min(1, (r + 1.15) / 4)];
      up.add(hexa([at(k0, z0, 0), at(k0, z1, 0), at(k1, z1, -0.05), at(k1, z0, -0.05)], [at(k0, z0, 0.18), at(k0, z1, 0.18), at(k1, z1, 0.07), at(k1, z0, 0.07)]), s.rand() < 0.1 ? c.patch : shade(c.roof, s.range(0.84, 1.12)), { ao: 0.2 });
    }
    const top = { w: 5, h: 1.9, flare: 1.1 };
    up.merge(roof(s, { ...top, l: 7, tint: c.roof, courses: 3, size: 2.2, sag: 0.15, patch: c.patch, trim: c.wood }), { at: [0, 5.2, 0] });
    for (const z of [2.6, -3.1]) up.add(plate([[-2.75, 2.7], [2.75, 2.7], [2.02, 5.3], [1.6, 5.75], [0, 7], [-1.6, 5.75], [-2.02, 5.3]], 0.3), c.wall, { finish: 'plaster', p: [0, 0, z], ao: 0.18 });
    for (const x of [-1, 1]) beam(up, [x * 2.85, 2.8, 2.82], [x * 2.08, 5.35, 2.82], 0.24, c.wood);
    for (const y of [3, 5.3]) beam(up, [-2.6 + (y > 4 ? 0.5 : 0), y, 2.8], [2.6 - (y > 4 ? 0.5 : 0), y, 2.8], 0.22, c.wood);
    for (let i = 0; i < 4; i++) up.add(box(0.33, 1.7, 0.1), shade(c.door, s.range(0.85, 1.15)), { p: [(i - 1.5) * 0.35, 4.05, 2.8], ao: 0.2 });
    for (const x of [-0.82, 0.82]) beam(up, [x, 3, 2.82], [x, 5.2, 2.82], 0.18, c.wood);
    pane(up, s, { at: [0, 5.95, 2.78], w: 0.6, h: 0.55, light: c.light(), sill: false });
    for (const x of [-1.45, 1.45]) pane(up, s, { at: [x, 4.1, 2.78], w: 0.62, h: 1, light: c.light() });
    beam(up, [0, 6.75, 1.5], [0, 6.75, 4.6], 0.24, c.wood);
    up.add(cyl(0.2, 0.2, 0.12, 8), IRON, { p: [0, 6.5, 4.35], r: [0, 0, HALF], ao: 0 });
    beam(up, [0, 6.4, 4.35], [0, 4.3, 4.35], 0.035, '#a89272');
    up.merge(crate(s, { k: 0.7 }), { at: [0, 3.58, 4.35], ry: 0.4 });
    chimney(up, s, { at: [-1.4, 5.8, -1.6], w: 0.8, h: 2.3 });
    pane(up, s, { at: [0, 4.2, -3.26], ry: Math.PI, w: 0.9, h: 1.1, light: c.light() });
    return p.merge(lean(up, -0.02, 0, 3));
  },
  /** Two thin houses leaning on each other. */
  twin(s, c) {
    const p = P();
    [[-2.15, 4, 3.05, 0.05, c.wall, c.roof, c.door], [1.95, 3.9, 2.4, -0.045, c.wall2, c.roof2, c.paint]].forEach(([x, w, h, tilt, wall, tiles, paint], i) => {
      const y1 = 2.6;
      const y2 = y1 + h;
      p.add(box(w - 0.3, y1, 5), c.stone, { finish: 'brick', p: [x, y1 / 2, -0.2], ao: 0.3 });
      if (i) p.add(box(0.8, y1, 4.7), shade(c.stone, 0.8), { p: [-0.1, y1 / 2, -0.25] });
      stones(p, s, { w: w - 0.25, h: 2.3, d: 5.05, at: [x, 0.1, -0.2], tint: c.stone, n: 7, faces: [0, i ? 1 : 3] });
      door(p, s, { at: [x + (i ? 0.8 : -0.8), 0, 2.3], w: 1.1, h: 2.15, tint: paint, stone: i ? null : STONE });
      pane(p, s, { at: [x + (i ? -0.85 : 0.85), 1.55, 2.32], w: 0.85, h: 0.95, light: c.light() });
      const up = P().add(box(w, h, 5.4), wall, { p: [x, y1 + h / 2, -0.1], ao: 0.22 });
      up.merge(timbers(s, w - 0.1, y1 + 0.1, y2, 3, c.wood), { at: [x, 0, 2.64] });
      for (const u of [-0.75, 0.75]) pane(up, s, { at: [x + u, y1 + h * 0.5, 2.68], w: 0.75, h: Math.min(1.3, h * 0.46), light: c.light(), bars: [1, 2] });
      pane(up, s, { at: [x + (i ? 1 : -1) * (w / 2 + 0.02), y1 + h * 0.5, 0], ry: (i ? 1 : -1) * HALF, w: 0.75, h: 1.1, light: c.light() });
      const shape = { w: w + 0.9, h: 3.5 - i * 0.4, flare: 1.2 };
      up.merge(roof(s, { ...shape, l: 6.3, tint: tiles, courses: 5, size: 3, sag: 0.15, patch: c.patch, trim: c.wood }), { at: [x, y2 - 0.1, -0.05] });
    gable(up, shape, { at: [x, y2 - 0.1, 2.45], wide: w, tint: wall });
      gable(up, shape, { at: [x, y2 - 0.1, -2.65], wide: w, tint: wall });
      pane(up, s, { at: [x, y2 + 1, 2.62], w: 0.55, h: 0.6, light: c.light(), pointed: true, sill: false });
      pane(up, s, { at: [x, y1 + h * 0.5, -2.82], ry: Math.PI, w: 0.8, h: 1, light: c.light() });
      if (i) chimney(up, s, { at: [x + 0.6, y2 + 0.8, -1.4], w: 0.7, h: 2.7, pots: 1 });
      p.merge(lean(up, tilt, 0));
    });
    return p;
  },
};

/**
 * A house to fill the streets.
 *   kind   one of HOUSES; their sizes are in shared/src/town.js
 *   lit    share of lit windows
 *   roof, wall   colours, else picked
 */
export function house(s, { kind = s.pick(HOUSES), lit = 0.72, roof: tiles = s.pick(ROOFS), wall = s.pick(WALLS) } = {}) {
  const other = ROOFS[(ROOFS.indexOf(tiles) + 2) % ROOFS.length];
  return BUILD[kind](s, {
    roof: tiles, roof2: other, patch: mix(tiles, other, 0.45), wall, wall2: WALLS[(WALLS.indexOf(wall) + 1) % WALLS.length], wood: s.pick([DARK, WOOD, '#4a3a44']), stone: shade(STONE, s.range(0.88, 1.06)),
    door: s.pick(['#7a4a3c', '#4d6a70', '#6d4a6a', '#5a6a48']), paint: s.pick(['#5c7a78', '#8a5a4c', '#6a6090', '#7a7a4c']), light: () => (s.rand() < lit ? s.pick([WARM, '#ffb65c', '#ff9440']) : null),
  });
}

// ---- smoke

/**
 * Smoke for any number of chimneys in one draw call.
 *   spots   [{ at: [x, y, z] in the space of the parent, k: size, tint }]
 * Returns { object, update(time) }.
 */
export function chimneySmoke(spots, { puffs = 11, tint = '#7a6e92', wind = [0.5, 0.12] } = {}) {
  // Round silhouettes and soft edges keep smoke translucent over a bright sky.
  const geo = new THREE.SphereGeometry(1, 9, 6);
  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: .29, depthWrite: false });
  material.onBeforeCompile = sh => {
    sh.vertexShader = 'varying float rim;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrim=abs((normalMatrix*mat3(instanceMatrix)*normal).z)/max(.001,length(instanceMatrix[0].xyz));');
    sh.fragmentShader = 'varying float rim;\n' + sh.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.a*=smoothstep(.12,.94,rim);');
  };
  const object = new THREE.InstancedMesh(geo, material, spots.length * puffs);
  object.frustumCulled = false;
  spots.forEach((e, i) => { for (let k = 0; k < puffs; k++) object.setColorAt(i * puffs + k, new THREE.Color(e.tint ?? tint)); });
  const o = new THREE.Object3D();
  return {
    object,
    update(time) {
      spots.forEach(({ at, k = 1 }, i) => {
        for (let n = 0; n < puffs; n++) {
          const t = (time * 0.11 + n / puffs + i * 0.37) % 1;
          const rise = t * 5 * k;
          o.position.set(at[0] + wind[0] * rise * t * 1.5 + Math.sin(time * 0.5 + n * 2.4 + i) * 0.5 * t * k, at[1] + rise, at[2] + wind[1] * rise * t * 1.5);
          o.rotation.set(n + time * 0.2, n * 2.1, time * 0.13);
          o.scale.setScalar(k * (0.24 + t * 0.85) * Math.min(1, (1 - t) * 2.2) + 1e-4);
          o.updateMatrix();
          object.setMatrixAt(i * puffs + n, o.matrix);
        }
      });
      object.instanceMatrix.needsUpdate = true;
    },
  };
}
