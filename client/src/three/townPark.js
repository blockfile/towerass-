/** The park of the town: pond, brook and bridge, willows and blossom, and the light that plays over the water. */
import * as THREE from 'three';
import { BRIDGE, BROOK, FOUNTAIN, FURNITURE, LAMP_POSTS, POND, TREES } from '@ascension/shared';
import { Prop, TAU, color, shade, tree } from './arenaKit.js';
import { box, cone, cyl, ico, lerp, octa, part, plate, rough, smoothstep } from './kit.js';
import { curve, limb, taperRadii } from './sky.js';

const P = () => new Prop();
const WATER = -0.27;
/** From the pond away from the Tower: whoever stands on the deck there sees it over the water. */
const AWAY = [POND.x / Math.hypot(POND.x, POND.z), POND.z / Math.hypot(POND.x, POND.z)];

// ---- trees

/** Add leaves that move: `sway` is how far, at most. */
function leaves(p, geo, tint, o, sway = 0.3) {
  const g = part(geo, tint, { ao: 0, vary: 0.1, ...o });
  g.setAttribute('sway', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(sway), 1));
  p.cloth.push(g);
  return p;
}
/** Colour that runs from the shaded underside of a crown to its lit top. */
const crown = (low, high, y0, y1) => { const [a, b] = [color(low), color(high)]; return (x, y) => a.clone().lerp(b, smoothstep(y, y0, y1)); };

function broadleaf(s, { h = 6, r = 0.36, bark = '#5b4a4c', low, high, clump = 1.6, branches = 6 }) {
  const p = tree(s, { h, r, bark, branches, roots: 4, lean: 0.08 });
  const seed = Math.floor(s.rand() * 999);
  const tint = crown(low, high, h * 0.62, h * 1.25);
  p.tips.forEach((t, i) => {
    const k = clump * s.range(0.75, 1.1) * (i ? 0.92 : 1.15);
    leaves(p, rough(ico(1, 1), 0.2, seed + i * 3), tint, { p: [t[0], t[1] + k * 0.15, t[2]], s: [k * 1.15, k * 0.8, k * 1.1], r: [0, s.rand() * 6, 0], vary: 0.14 }, 0.22);
    // Smaller sprays break up the outline.
    for (let j = 0; j < 7; j++) {
      const [a, q] = [(j / 7) * TAU + s.range(-0.4, 0.4), k * s.range(0.4, 0.62)];
      const up = s.range(-0.4, 0.8);
      leaves(p, rough(ico(1), 0.24, seed + i * 7 + j), tint, { p: [t[0] + Math.cos(a) * k * 0.95, t[1] + k * (0.15 + up * 0.75), t[2] + Math.sin(a) * k * 0.95], s: [q * 1.2, q * 0.8, q], r: [0, s.rand() * 6, 0], vary: 0.16 }, 0.26);
    }
  });
  return p;
}

/** Long strands from a domed crown nearly down to the ground. */
function willow(s, h = 6.6) {
  const p = P();
  const spine = curve([[0, -0.4, 0], [0.2, h * 0.22, 0.1], [-0.15, h * 0.48, 0.05], [0.1, h * 0.74, 0]], 7);
  p.add(limb(spine, taperRadii(7, 0.72, 0.34, 0.7), { seg: 7, knots: 0.16, seed: 11, twist: 0.25 }), '#5f5148', { ao: 0.3 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + s.range(-0.2, 0.2);
    p.add(limb(curve([[Math.cos(a) * 0.3, 0.7, Math.sin(a) * 0.3], [Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95], [Math.cos(a) * 1.7, -0.15, Math.sin(a) * 1.7]], 3), taperRadii(3, 0.34, 0.08), { seg: 5, seed: i }), '#5a4c45', { ao: 0.2 });
    const b = a + 0.5;
    p.add(limb(curve([[0.05, h * 0.55, 0], [Math.cos(b) * 1.2, h * 0.86, Math.sin(b) * 1.2], [Math.cos(b) * 2.5, h * 0.9, Math.sin(b) * 2.5]], 4), taperRadii(4, 0.26, 0.07), { seg: 5, seed: i + 9 }), '#5f5148', { ao: 0 });
  }
  const tint = crown('#3f6b4e', '#8cb46c', h * 0.72, h * 1.12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 7) * TAU;
    const r = i === 7 ? 0 : s.range(1.5, 2.1);
    leaves(p, rough(ico(1, 1), 0.18, i + 4), tint, { p: [Math.cos(a) * r, h * (i === 7 ? 0.98 : 0.88), Math.sin(a) * r], s: [1.55, 0.95, 1.55], r: [0, s.rand() * 6, 0] }, 0.16);
  }
  const pos = [];
  const col = [];
  const sway = [];
  const [dark, light, tip] = ['#47744f', '#86b06a', '#c4d88a'].map(color);
  const n = 330;
  for (let i = 0; i < n; i++) {
    // Strands hang in bundles with gaps between them.
    const a = Math.round((i * 2.39996) / 0.29) * 0.29 + s.range(-0.12, 0.12);
    const r = lerp(1.5, 3.5, Math.sqrt((i + 0.5) / n)) * s.range(0.94, 1.06);
    const top = h * (1.02 - 0.2 * (r / 3.6) ** 2);
    const end = s.range(0.35, 1.5) + (r < 2.4 ? 1.1 : 0);
    const rows = 4;
    const w = s.range(0.055, 0.1);
    const tone = s.range(0.78, 1.18);
    const at = (k) => { const q = r + Math.sin(k * 2.2) * 0.42; return [Math.cos(a) * q, lerp(top, end, k), Math.sin(a) * q]; };
    for (let j = 0; j < rows; j++) {
      const [k0, k1] = [j / rows, (j + 1) / rows];
      const [a0, a1] = [at(k0), at(k1)];
      const wide = (k) => w * (k === 1 ? 0.15 : 1) * (0.55 + 0.75 * Math.abs(Math.sin(k * rows * 1.9 + i)));
      const edge = (q, k, e) => [q[0] - Math.sin(a) * wide(k) * e, q[1], q[2] + Math.cos(a) * wide(k) * e];
      const c = (k) => (k < 0.5 ? dark.clone().lerp(light, k * 2) : light.clone().lerp(tip, k * 2 - 1)).multiplyScalar(tone);
      const quad = [[edge(a0, k0, -1), k0], [edge(a0, k0, 1), k0], [edge(a1, k1, 1), k1], [edge(a1, k1, -1), k1]];
      for (const q of [0, 1, 2, 0, 2, 3]) {
        const [v, k] = quad[q];
        const t = c(k);
        pos.push(...v);
        col.push(t.r, t.g, t.b);
        sway.push(k * k * 1.5);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['color', col, 3], ['sway', sway, 1]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size));
  p.cloth.push(g);
  return p;
}

function cypress(s, h = 8.6) {
  const p = P().add(cyl(0.16, 0.24, 1.4, 6), '#54464a', { p: [0, 0.6, 0] });
  const tint = crown('#2c4a38', '#5f8558', 0.8, h);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const r = Math.sin(Math.PI * (0.2 + k * 0.74)) * 0.98 + 0.06;
    leaves(p, rough(ico(1, 1), 0.2, i * 5 + Math.round(h * 9)), tint, { p: [s.range(-0.14, 0.14), 0.7 + h * (0.1 + k * 0.78), s.range(-0.14, 0.14)], s: [r, h * 0.13, r], r: [0, s.rand() * 6, 0], vary: 0.16 }, 0.12);
  }
  return p;
}

function plantTrees(yard) {
  const grown = {
    willow: [willow(yard)],
    blossom: [0, 1].map(() => broadleaf(yard, { h: 6, bark: '#5a4350', low: '#c48fb6', high: '#f4d9ec', clump: 1.4, branches: 7 })),
    round: ['#35583f', '#40613f', '#4d6340'].map((low, i) => broadleaf(yard, { h: 6.6 + i * 0.5, low, high: ['#7aa562', '#93aa5a', '#a9aa5c'][i], clump: 1.55 })),
    cypress: [cypress(yard), cypress(yard, 9.6)],
  };
  TREES.forEach((t, i) => {
    const of = grown[t.kind];
    yard.put(of[i % of.length], { at: [t.x, -0.05, t.z], ry: i * 2.4, k: t.k });
  });
  // Petals under the blossom.
  const petals = P();
  for (const t of TREES.filter((e) => e.kind === 'blossom')) for (let i = 0; i < 46; i++) {
    const [a, r] = [yard.rand() * TAU, Math.sqrt(yard.rand()) * 3.6];
    petals.add(octa(yard.range(0.05, 0.09)), yard.pick(['#efb6c8', '#d98aa8', '#f7d4dc']), { p: [t.x + Math.cos(a) * r, 0.012, t.z + Math.sin(a) * r], s: [1, 0.2, 1], r: [0, yard.rand() * 3, 0], ao: 0 });
  }
  yard.put(petals, { part: 'west north' });
}

// ---- things made of wood and stone

/** The brook's bridge: its deck follows townHeight in shared/town.js. */
function bridge(s) {
  const p = P();
  const { l, h } = BRIDGE;
  const y = (v) => h * (1 - ((2 * v) / l) ** 2);
  const n = 13;
  for (let i = 0; i < n; i++) {
    const v = ((i + 0.5) / n - 0.5) * l;
    p.add(box(3.1, 0.12, l / n - 0.03), shade('#8d6a55', s.range(0.84, 1.14)), { p: [s.range(-0.04, 0.04), y(v) - 0.05, v], r: [Math.atan((8 * h * v) / l ** 2), 0, 0], ao: 0.1 });
  }
  for (const side of [-1, 1]) {
    const at = (lift, out = 1.62) => Array.from({ length: 7 }, (_, i) => { const v = (i / 6 - 0.5) * (l + 0.3); return [side * out, y(v) * 1.15 + lift, v]; });
    p.add(limb(at(-0.24, 1.5), Array(7).fill(0.19), { seg: 5 }), '#5a4038', { ao: 0 });
    p.add(limb(at(0.95), Array(7).fill(0.085), { seg: 5 }), '#7a5747', { ao: 0 }).add(limb(at(0.5), Array(7).fill(0.05), { seg: 4 }), '#6a4b3f', { ao: 0 });
    for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) p.add(box(0.15, 1.25, 0.15), '#6a4b3f', { p: [side * 1.62, y(k * l) * 1.15 + 0.4, k * l] });
    p.lit(octa(0.13), '#ffb65c', 1.9, { p: [side * 1.62, 1.28, side * l * 0.5], s: [1, 1.4, 1] });
  }
  return p;
}

/** Deck at the water's edge, with a moored boat. Local +Z points away from the pond. */
function deck(s) {
  const p = P();
  for (let i = 0; i < 9; i++) p.add(box(5.4, 0.12, 0.42), shade('#8d6a55', s.range(0.82, 1.14)), { p: [s.range(-0.05, 0.05), -0.045, 7.4 + i * 0.45], ao: 0.1 });
  for (const x of [-2.5, 0, 2.5]) p.add(cyl(0.13, 0.15, 2, 6), '#5a4038', { p: [x, -0.5, 7.3] }).add(cyl(0.16, 0.16, 0.08, 6), '#8d6a55', { p: [x, 0.52, 7.3], ao: 0 });
  for (const x of [-1.25, 1.25]) p.add(limb(curve([[x - 1.25, 0.4, 7.3], [x, 0.14, 7.3], [x + 1.25, 0.4, 7.3]], 6), Array(7).fill(0.035), { seg: 4 }), '#b09a78', { ao: 0 });
  const boat = P();
  const line = [[-1.5, 0], [-1.15, 0.42], [-0.3, 0.62], [0.6, 0.58], [1.35, 0.3], [1.7, 0], [1.35, -0.3], [0.6, -0.58], [-0.3, -0.62], [-1.15, -0.42]];
  boat.add(plate(line, 0.42), '#6d4a3e', { p: [0, 0.06, 0], r: [Math.PI / 2, 0, 0], ao: 0 }).add(plate(line.map(([x, z]) => [x * 0.88, z * 0.82]), 0.02), '#38262c', { p: [0, 0.29, 0], r: [Math.PI / 2, 0, 0], ao: 0 });
  for (const x of [-0.7, 0.4]) boat.add(box(0.26, 0.06, 0.98), '#9a7660', { p: [x, 0.3, 0] });
  boat.add(cyl(0.03, 0.03, 2, 5), '#9a7660', { p: [0.1, 0.36, 0.2], r: [0, 0.3, Math.PI / 2 - 0.04], ao: 0 }).lit(octa(0.12), '#ffb65c', 1.9, { p: [1.42, 0.62, 0], s: [1, 1.4, 1] }).add(cyl(0.025, 0.025, 0.4, 4), '#3b364a', { p: [1.42, 0.42, 0] });
  p.merge(boat, { at: [4, WATER, 6.6], ry: 0.35 });
  return p;
}

/** Clipped hedge along Z. */
function hedge(s, d) {
  const p = P();
  const n = Math.round(d / 1.3);
  const tint = crown('#2c5247', '#5d8f68', 0.1, 1.2);
  for (let i = 0; i < n; i++) p.add(rough(box(1.05, 1.15, d / n + 0.12), 0.09, i + Math.floor(d * 7)), tint, { p: [0, 0.5, ((i + 0.5) / n - 0.5) * d], ao: 0.25, vary: 0.12 });
  return p;
}

/** Arch of iron over the way into the park, between two posts 5 apart along X. */
function parkGate(s) {
  const p = P();
  for (const x of [-2.5, 2.5]) {
    for (let i = 0; i < 4; i++) p.add(box(0.86, 0.62, 0.86), shade('#8a8092', s.range(0.88, 1.12)), { p: [x, 0.3 + i * 0.62, 0], r: [0, s.range(-0.04, 0.04), 0], ao: 0.16 });
    p.add(box(1.06, 0.2, 1.06), '#a59aa8', { p: [x, 2.56, 0] });
    p.add(rough(ico(0.44, 1), 0.06, 8), '#5d8f68', { p: [x, 2.9, 0], s: [1, 0.72, 1], ao: 0.4 });
  }
  const arc = (r, y) => Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [Math.cos(a) * r, y + Math.sin(a) * r * 0.62, 0]; });
  p.add(limb(arc(2.4, 2.7), Array(13).fill(0.07), { seg: 5 }), '#3b364a', { ao: 0 }).add(limb(arc(2, 2.7), Array(13).fill(0.05), { seg: 5 }), '#3b364a', { ao: 0 });
  // Roses over the iron.
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * s.range(0.06, 0.94);
    p.add(rough(ico(s.range(0.13, 0.24)), 0.05, i), i % 3 ? '#4f7f5e' : s.pick(['#e59ab0', '#f0c2c8', '#d9788f']), { p: [Math.cos(a) * 2.3, 2.7 + Math.sin(a) * 1.45, s.range(-0.16, 0.16)], ao: 0.3 });
  }
  p.lit(cyl(0.2, 0.14, 0.36, 6), '#ffb65c', 1.9, { p: [0, 3.55, 0] }).add(cone(0.3, 0.24, 6), '#3b364a', { p: [0, 3.85, 0], ao: 0 }).add(box(0.04, 0.3, 0.04), '#3b364a', { p: [0, 4.05, 0] });
  return p;
}

function shore(yard) {
  const p = P();
  const near = (x, z, [u, v], r) => Math.hypot(x - u, z - v) < r;
  const mouth = BROOK.pts[0];
  const pier = [POND.x + AWAY[0] * 8.4, POND.z + AWAY[1] * 8.4];
  for (let i = 0; i < 54; i++) {
    const a = (i / 54) * TAU + yard.range(-0.04, 0.04);
    const r = POND.r + yard.range(-0.25, 0.2);
    const [x, z] = [POND.x + Math.sin(a) * r, POND.z + Math.cos(a) * r];
    if (near(x, z, mouth, 1.7) || near(x, z, pier, 3)) continue;
    const k = yard.range(0.3, 0.72);
    p.add(rough(ico(1), 0.2, i), shade('#7d7488', yard.range(0.75, 1.15)), { p: [x, -0.12, z], s: [k * 1.2, k * 0.62, k], r: [0, yard.rand() * 6, 0], ao: 0.45 });
  }
  for (let i = 0; i < 34; i++) {
    const k = i / 33;
    const seg = Math.min(BROOK.pts.length - 2, Math.floor(k * (BROOK.pts.length - 1)));
    const [[ax, az], [bx, bz]] = [BROOK.pts[seg], BROOK.pts[seg + 1]];
    const q = k * (BROOK.pts.length - 1) - seg;
    const l = Math.hypot(bx - ax, bz - az);
    const side = (i % 2 ? 1 : -1) * (BROOK.w / 2 + yard.range(-0.1, 0.25));
    const [x, z] = [lerp(ax, bx, q) - ((bz - az) / l) * side, lerp(az, bz, q) + ((bx - ax) / l) * side];
    if (near(x, z, [BRIDGE.x, BRIDGE.z], 2.3) || near(x, z, [POND.x, POND.z], POND.r)) continue;
    const s = yard.range(0.26, 0.58);
    p.add(rough(ico(1), 0.2, i + 70), shade('#7d7488', yard.range(0.75, 1.1)), { p: [x, -0.1, z], s: [s * 1.2, s * 0.6, s], r: [0, yard.rand() * 6, 0], ao: 0.45 });
  }
  // Reeds on both sides of the brook's mouth and where the shore is left alone; lilies on the water.
  for (const [a, n, spread] of [[4.45, 26, 0.18], [4.02, 14, 0.12], [2.2, 20, 0.2], [0.95, 14, 0.14], [3.3, 12, 0.12]]) for (let i = 0; i < n; i++) {
    const b = a + yard.range(-spread, spread);
    const r = POND.r + yard.range(-1, 0.35);
    const [x, z] = [POND.x + Math.sin(b) * r, POND.z + Math.cos(b) * r];
    const h = yard.range(0.9, 1.9);
    const lean = [yard.range(-0.12, 0.12), 0, yard.range(-0.12, 0.12)];
    leaves(p, cone(0.06, h, 3), crown('#35604f', '#9db878', 0, 1.7), { p: [x, h / 2 - 0.3, z], r: lean }, 0.2);
    if (i % 3 === 0) p.add(cyl(0.06, 0.06, 0.32, 5), '#7a5140', { p: [x, h - 0.3, z], r: lean, ao: 0 });
  }
  for (let i = 0; i < 34; i++) {
    const a = yard.pick([1.6, 2.6, 5.4, 0.1]) + yard.range(-0.45, 0.45);
    const r = POND.r * yard.range(0.5, 0.84);
    const [x, z] = [POND.x + Math.sin(a) * r, POND.z + Math.cos(a) * r];
    const k = yard.range(0.24, 0.46);
    p.add(cyl(k, k, 0.03, 7), shade('#4b8064', yard.range(0.8, 1.2)), { p: [x, WATER + 0.02, z], r: [0, yard.rand() * 6, 0], ao: 0 });
    if (i % 5 === 0) for (let q = 0; q < 6; q++) p.add(cone(0.07, 0.24, 4), q % 2 ? '#f3d3dc' : '#e8a9c0', { p: [x + Math.cos(q) * 0.09, WATER + 0.12, z + Math.sin(q) * 0.09], r: [Math.sin(q) * 0.6, 0, -Math.cos(q) * 0.6], ao: 0.3 });
  }
  yard.put(p, { part: 'west north' });
}

/** Paper lanterns that people have set on the water. */
const AFLOAT = [[-3.6, -1.8], [0.8, -4.6], [3.4, -1.2], [-0.8, 1.4], [4.6, 2.6], [-5.2, 2.2]].map(([x, z]) => [POND.x + x, WATER, POND.z + z]);

function afloat(yard) {
  const p = P();
  AFLOAT.forEach(([x, y, z], i) => {
    p.add(cyl(0.3, 0.26, 0.07, 6), '#7a5747', { p: [x, y + 0.03, z], ao: 0 }).lit(cyl(0.15, 0.2, 0.4, 6), i % 3 === 2 ? '#ff9a78' : '#ffc070', 1.7, { p: [x, y + 0.27, z] });
    yard.lamp([x, y + 0.5, z], { tint: '#ffb060', power: 1.6, reach: 4.5, halo: 1, shine: 0.3 });
  });
  yard.put(p, { part: 'west north' });
}

// ---- water

/** Pond, brook and fountain in one mesh. It mirrors the sky, the Tower, and the lamps around it. */
function water(time) {
  const pos = [];
  const edge = [];
  const disc = (x, y, z, r, rows, seg) => {
    const at = (j, i) => { const [q, a] = [(j / rows) * r, (i / seg) * TAU]; return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) for (const [u, v] of [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]) {
      pos.push(...at(u, v));
      edge.push(1 - u / rows);
    }
  };
  disc(POND.x, WATER, POND.z, POND.r + 0.5, 5, 40);
  disc(FOUNTAIN.x, 0.56, FOUNTAIN.z, 3.2, 3, 24);
  disc(FOUNTAIN.x, 1.98, FOUNTAIN.z, 1.36, 2, 16);
  const w = BROOK.w / 2 + 0.3;
  for (let i = 1; i < BROOK.pts.length; i++) {
    const [[ax, az], [bx, bz]] = [BROOK.pts[i - 1], BROOK.pts[i]];
    const l = Math.hypot(bx - ax, bz - az);
    const [nx, nz] = [-(bz - az) / l, (bx - ax) / l];
    const v = [[ax, az, 0], [bx, bz, 0], [ax, az, w], [bx, bz, w], [ax, az, -w], [bx, bz, -w]].map(([x, z, o]) => [x + nx * o, WATER - 0.02, z + nz * o]);
    for (const [k, e] of [[[0, 1, 2], [1, 1, 0]], [[1, 3, 2], [1, 0, 0]], [[0, 4, 1], [1, 0, 1]], [[1, 4, 5], [1, 0, 0]]]) k.forEach((q, j) => { pos.push(...v[q]); edge.push(e[j] * 0.35); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(edge), 1));
  const lamps = [
    ...AFLOAT.map(([x, y, z]) => [x, y + 0.35, z, 1]),
    ...LAMP_POSTS.map(([x, z]) => [x, 3, z, 2]).filter(([x, , z]) => Math.hypot(x - POND.x, z - POND.z) < 22),
    [0, 6, 20, 7],
    [FOUNTAIN.x, 3.2, FOUNTAIN.z, 2],
  ];
  const m = new THREE.ShaderMaterial({
    fog: true,
    side: THREE.DoubleSide,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: time, lamps: { value: lamps.map((l) => new THREE.Vector4(...l)) },
      zenith: { value: color('#1c1638') }, mid: { value: color('#34305c') }, horizon: { value: color('#8a5a5c') }, glow: { value: color('#ff9a58') },
      deep: { value: color('#0f3a42') }, shallow: { value: color('#3f8f80') },
    },
    vertexShader: `attribute float edge; varying float vEdge; varying vec3 vAt;
      #include <fog_pars_vertex>
      void main(){ vEdge = edge; vAt = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying float vEdge; varying vec3 vAt; uniform float uTime; uniform vec4 lamps[${lamps.length}]; uniform vec3 zenith, mid, horizon, glow, deep, shallow;
      #include <fog_pars_fragment>
      const vec3 SUN = normalize(vec3(-.86, .12, .5));
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      vec3 sky(vec3 d){
        vec3 c = mix(horizon, mid, smoothstep(0., .26, d.y));
        c = mix(c, zenith, smoothstep(.16, .8, d.y));
        float s = max(dot(d, SUN), 0.);
        return c + glow * (pow(s, 5.) * .5 + pow(s, 60.) * 1.4);
      }
      float swell(vec2 p){ return noise(p * 1.1 + uTime * vec2(.22, .13)) + noise(p * 2.7 - uTime * vec2(.17, .29)) * .45; }
      void main(){
        vec3 V = normalize(cameraPosition - vAt);
        float far = length(cameraPosition - vAt);
        vec2 p = vAt.xz;
        float a = swell(p);
        vec2 slope = vec2(swell(p + vec2(.12, 0.)) - a, swell(p + vec2(0., .12)) - a) / .12 * .085 / (1. + far * .03);
        vec3 N = normalize(vec3(-slope.x, 1., -slope.y));
        vec3 R = reflect(-V, N);
        R.y = abs(R.y) + .01;
        vec3 c = sky(R);
        // Trees and walls stand dark along the shore; behind them the Tower, with its windows.
        c = mix(vec3(.035, .06, .07), c, smoothstep(.1, .24, R.y + noise(R.xz / max(length(R.xz), .01) * 14.) * .1));
        float A = dot(R.xz, R.xz), B = dot(p, R.xz), D = B * B - A * (dot(p, p) - 300.);
        if (D > 0. && B < 0. && p.x < -10.) {
          float q = (-B - sqrt(D)) / A;
          float h = vAt.y + R.y * q;
          vec2 at = p + R.xz * q;
          vec2 w = vec2(atan(at.x, at.y) * 9., h / 4.);
          float lit = step(.7, hash(floor(w))) * step(.32, fract(w.x)) * step(fract(w.x), .62) * step(.3, fract(w.y)) * step(fract(w.y), .72);
          vec3 stone = mix(vec3(.15, .1, .17), vec3(.2, .09, .09), smoothstep(38., 46., h)) * (.75 + .25 * step(.12, fract(w.y)));
          c = mix(stone + vec3(1.2, .55, .2) * lit, c, smoothstep(300., 400., h));
        }
        float F = .05 + .95 * pow(1. - max(dot(V, N), 0.), 4.);
        float shoal = 1. - smoothstep(0., .5, vEdge);
        c = mix(mix(deep, shallow, shoal * .7), c, clamp(F * .95 + .1, 0., .86));
        // Lamps leave long broken streaks towards whoever looks.
        vec2 r2 = R.xz / max(length(R.xz), .001);
        for (int i = 0; i < ${lamps.length}; i++) {
          vec3 L = lamps[i].xyz - vAt;
          float d = length(L);
          L /= d;
          float turn = 1. - dot(r2, L.xz / max(length(L.xz), .001));
          float rise = R.y - L.y;
          c += vec3(1., .56, .22) * exp(-turn * 700. / lamps[i].w) * exp(-rise * rise * 46.) * min(1.1, 9. * lamps[i].w / (d * d + 6.));
        }
        float foam = smoothstep(.1, .0, vEdge - .012 * sin(uTime * .9 + p.x * 2. + p.y * 1.3) - .015);
        c += vec3(.1, .16, .17) * foam;
        c += vec3(1., .75, .5) * step(.993, hash(floor(p * 9.) + floor(uTime * 1.6))) * .5 * smoothstep(.1, .5, a - .5);
        gl_FragColor = vec4(c, 1.);
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.matrixAutoUpdate = false;
  return mesh;
}

/** Everything in the park that is baked goes into the yard; what it returns moves: [mesh, ...]. */
export function buildPark(yard) {
  plantTrees(yard);
  shore(yard);
  afloat(yard);
  yard.put(bridge(yard), { at: [BRIDGE.x, 0, BRIDGE.z], ry: BRIDGE.ry });
  yard.put(deck(yard), { at: [POND.x, 0, POND.z], ry: Math.atan2(...AWAY) });
  for (const s of [-1, 1]) yard.lamp([BRIDGE.x + s * 1.6, 1.5, BRIDGE.z + s * 2.3], { power: 1.8, reach: 6, halo: 0.9 });
  for (const f of FURNITURE) if (f.kind === 'hedge') yard.put(hedge(yard, f.d), { at: [f.x, 0, f.z] });
  const [a, b] = FURNITURE.filter((f) => f.kind === 'gatepost');
  yard.put(parkGate(yard), { at: [a.x, 0, (a.z + b.z) / 2], ry: a.ry });
  yard.lamp([a.x, 3.4, (a.z + b.z) / 2], { power: 2.6, reach: 8 });
  return [water(yard.time)];
}

