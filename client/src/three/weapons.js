/**
 * What is forged in each region: swords, daggers, staffs and maces in the shapes of their paintings (`client/art/items`),
 * so that a hero holds what the bag shows. Grip at the origin, pointing along +Y, flat in XY.
 */
import * as THREE from 'three';
import { box, cone, cyl, ico, octa, part, plate, rough, taper, torus } from './kit.js';

const FLAT = { ao: 0 };
const GOLD = '#c9963c';
const LEAF = '#5f9a44';
/** Waning and waxing */
const MOON = ['#e8e0ee', '#e8b04a'].map((x) => new THREE.Color(x));

/** A blade with a ridge down its middle. rows: [height, left edge, right edge]; `side` -1 or 1 makes only that half of it. */
function blade(rows, thick, side = 0) {
  const v = [];
  const quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
  const at = ([y, l, r]) => ({ l: [l, y, 0], r: [r, y, 0], m: (z) => [(l + r) / 2, y, z * thick * Math.min(0.5, (r - l) * 4)] });
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = [at(rows[i - 1]), at(rows[i])];
    if (side <= 0) { quad(a.l, a.m(1), b.m(1), b.l); quad(a.m(-1), a.l, b.l, b.m(-1)); }
    if (side >= 0) { quad(a.m(1), a.r, b.r, b.m(1)); quad(a.r, a.m(-1), b.m(-1), b.r); }
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
}
/** Outline of rows, `out` wider on both sides. */
export const outline = (rows, out = 0) => [...rows.map(([y, l]) => [l - out, y]), ...rows.map(([y, , r]) => [r + out, y]).reverse()];
/** A thin line of light down the middle of a blade. */
export const seam = (rows, depth) => plate(outline(rows.slice(0, -1).map(([y, l, r]) => [y, (l + r) / 2 - (r - l) * 0.1, (l + r) / 2 + (r - l) * 0.1])), depth);
const rod = (points, r, steps = 10, sides = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z))), steps, r, sides);
const both = (half) => [...half, ...half.filter(([x]) => x).map(([x, y]) => [-x, y]).reverse()];
const leaf = (l, w) => plate([[0, 0], [w, l * 0.4], [0, l], [-w, l * 0.4]], 0.014);
const around = (n, make) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2, i));

/** Leather between two rings, from -h / 2 to h / 2. */
const grip = (color, wound, h = 0.2, r = 0.026) => [part(cyl(r, r * 1.1, h, 6), color), ...[-0.3, 0, 0.3].map((k) => part(cyl(r * 1.22, r * 1.22, h * 0.1, 6), wound, { p: [0, h * k, 0] }))];

// Swords and daggers give their parts and the rows of their blade, or its `edge` and `line` of light where there are no rows.

const SWORD = {
  entrance: ({ trim, k }) => {
    const rows = [[0.14, -0.082, 0.082], [0.5, -0.08, 0.08], [0.54, -0.08, 0.05], [0.58, -0.078, 0.078], [0.86, -0.07, 0.07], [1.12, 0, 0]].map(([y, ...x]) => [y * k, ...x]);
    return { blade: rows, parts: [
      ...grip('#4a2824', '#84492f'), part(octa(0.05), trim, { p: [0, -0.14, 0] }),
      part(blade(rows, 0.05, -1), '#b4bdd6'), part(blade(rows, 0.05, 1), '#5a78b8'),
      part(plate(both([[0, 0.09], [0.06, 0.1], [0.19, 0.07], [0.22, 0.13], [0.19, 0.19], [0.06, 0.15], [0, 0.2]]), 0.075), trim),
      part(octa(0.036), '#a58bff', { p: [0, 0.13, 0.04], ...FLAT }), part(octa(0.036), '#a58bff', { p: [0, 0.13, -0.04], ...FLAT }),
    ] };
  },
  forest: ({ trim, k }) => {
    const sweep = (y) => -0.3 * Math.max(0, (y - 0.14) / 0.98) ** 2;
    const rows = [[0.14, 0.07], [0.36, 0.09], [0.6, 0.1], [0.82, 0.088], [1, 0.055], [1.12, 0]].map(([y, w]) => [y * k, sweep(y) - w, sweep(y) + w * 0.9]);
    return { blade: rows, parts: [
      ...grip('#2f4a24', '#6d9c4c'), part(ico(0.045), trim, { p: [0, -0.14, 0] }),
      part(blade(rows, 0.05, -1), '#f0c886'), part(blade(rows, 0.05, 1), '#98341f'),
      // Roots for a guard: one closes over the hand.
      part(rod([[-0.2, 0.19], [-0.1, 0.12], [0.06, 0.12], [0.17, 0.06], [0.16, -0.08], [0.02, -0.15]], 0.028), '#6b4a2c'),
      part(leaf(0.18, 0.05), LEAF, { p: [0.08, 0.13, 0], r: [0, 0, -0.35] }), part(leaf(0.13, 0.04), '#7fae5a', { p: [0.1, 0.12, 0.02], r: [0, 0, -1.2] }),
      part(octa(0.038), '#4fe89a', { p: [0, 0.13, 0.04], ...FLAT }),
    ] };
  },
  wastes: ({ trim, k }) => {
    const rows = [[0.14, -0.075, 0.06], [0.4, -0.08, 0.1], [0.62, -0.09, 0.17], [0.76, -0.1, 0.19], [0.79, -0.03, 0.19], [0.98, 0.12, 0.15]].map(([y, ...x]) => [y * k, ...x]);
    return { blade: rows, parts: [
      part(cyl(0.026, 0.03, 0.2, 6), '#c9ae84'), ...[-0.04, 0.03].map((y) => part(cyl(0.034, 0.034, 0.025, 6), '#8a2f28', { p: [0, y, 0] })),
      ...[-1, 1].map((s) => part(ico(0.04), '#e8dcc0', { p: [s * 0.032, -0.13, 0] })),
      part(blade(rows, 0.055, -1), '#a85c34'), part(blade(rows, 0.055, 1), '#f0d8b4'),
      part(plate([[-0.035, 0.2], [0.01, 0.2], [0.03, 0.6], [-0.03, 0.56]], 0.062), '#4a2320'),
      ...[0.32, 0.46, 0.6].map((y) => part(torus(0.034, 0.012, 7), trim, { p: [-0.095, y * k, 0] })),
      part(cyl(0.12, 0.09, 0.055, 7), trim, { p: [0, 0.125, 0], s: [1, 1, 0.6] }),
    ] };
  },
  abyss: ({ trim, k }) => {
    const rows = Array.from({ length: 11 }, (_, i) => { const y = 0.14 + i * 0.098; const w = (0.085 + 0.016 * Math.cos(i * 2.1)) * Math.min(1, (10 - i) / 3) ** 0.8; const m = 0.036 * Math.sin(i * 1.05) * Math.min(1, i / 3); return [y * k, m - w, m + w]; });
    return { blade: rows, parts: [
      ...grip('#17304a', '#2f7a86'), part(octa(0.05), trim, { p: [0, -0.14, 0] }),
      part(blade(rows, 0.055, -1), '#a4f0dc'), part(blade(rows, 0.055, 1), '#2f9c92'),
      // Two waves that roll over
      ...[-1, 1].map((s) => part(rod([[0, 0.12], [s * 0.12, 0.09], [s * 0.21, 0.12], [s * 0.22, 0.2], [s * 0.16, 0.23], [s * 0.13, 0.18]], 0.03), trim)),
      part(octa(0.04), '#ff8a72', { p: [0, 0.13, 0.035], ...FLAT }),
    ] };
  },
  frost: ({ trim, k }) => {
    const rows = [[0.14, -0.075, 0.08], [0.4, -0.085, 0.1], [0.66, -0.12, 0.13], [0.84, -0.17, 0.12], [0.96, -0.2, 0.05], [1.12, -0.21, -0.2]].map(([y, ...x]) => [y * k, ...x]);
    const crystal = (x, y, h, turn) => part(cone(0.035, h, 4), '#a8dcfa', { p: [x - Math.sin(turn) * h * 0.4, y + Math.cos(turn) * h * 0.4, 0.02], r: [0, 0, turn] });
    return { blade: rows, parts: [
      ...grip('#1c2654', '#4a62ac'), part(octa(0.045), trim, { p: [0, -0.15, 0] }),
      part(blade(rows, 0.05, -1), '#cfdcf2'), part(blade(rows, 0.05, 1), '#4a74cc'),
      // Ice has closed over the root of the blade
      part(rough(ico(0.12), 0.02, 7), '#6cb8f2', { p: [0, 0.27, 0], s: [1.05, 1.2, 0.55] }),
      crystal(0.06, 0.24, 0.26, -1), crystal(0.06, 0.36, 0.2, -0.55), crystal(-0.06, 0.24, 0.22, 0.95), crystal(-0.07, 0.36, 0.17, 0.5),
      part(box(0.26, 0.05, 0.08), trim, { p: [0.01, 0.12, 0] }), part(rod([[0.13, 0.12], [0.2, 0.04], [0.17, -0.08], [0.02, -0.15]], 0.024), trim),
    ] };
  },
  celestial: ({ trim, k }) => {
    const rows = [[0.14, -0.065, 0.065], [0.3, -0.07, 0.07], [0.6, -0.1, 0.1], [0.78, -0.108, 0.108], [0.92, -0.08, 0.08], [1.12, 0, 0]].map(([y, ...x]) => [y * k, ...x]);
    return { blade: rows, parts: [
      ...grip('#26246c', '#5a58c0'), part(octa(0.05), trim, { p: [0, -0.15, 0] }),
      // A gold line parts day from night
      part(blade(rows, 0.055, -1), '#f4e8d0'), part(blade(rows, 0.055, 1), '#3f4cc4'), part(seam(rows, 0.062), GOLD),
      part(torus(0.2, 0.026, 12, Math.PI), GOLD, { p: [0, 0.3, 0], r: [0, 0, Math.PI] }),
      ...[-1.25, -0.8, 0.8, 1.25].map((a) => part(box(0.03, 0.06, 0.04), trim, { p: [Math.sin(a) * 0.245, 0.3 - Math.cos(a) * 0.245, 0], r: [0, 0, a] })),
      part(ico(0.066), '#ffd97a', { p: [0, 0.12, 0], ...FLAT }),
    ] };
  },
  kings: ({ trim, k }) => {
    const rows = [[0.14, -0.082, 0.082], [0.88, -0.076, 0.076], [1.12, 0, 0]].map(([y, ...x]) => [y * k, ...x]);
    return { blade: rows, parts: [
      ...grip('#5e0a20', GOLD), part(octa(0.055), '#d83248', { p: [0, -0.15, 0], ...FLAT }),
      part(blade(rows, 0.05, -1), '#e4d6c8'), part(blade(rows, 0.05, 1), '#8a74b8'), part(plate([[-0.02, 0.16], [0.02, 0.16], [0, 0.94 * k]], 0.058), '#a81f34'),
      // A crown, its points towards the hand, and the seal of whoever wore it
      part(plate(both([[0, 0.02], [0.05, 0.09], [0.09, -0.01], [0.13, 0.08], [0.23, 0], [0.19, 0.17], [0, 0.17]]), 0.09), GOLD),
      ...[-0.23, -0.09, 0.09, 0.23].map((x) => part(octa(0.028), trim, { p: [x, -0.01, 0] })), part(box(0.41, 0.03, 0.1), trim, { p: [0, 0.155, 0] }),
      part(plate([[-0.055, 0.36], [0.03, 0.36], [0.02, 0.2], [-0.02, 0.23], [-0.07, 0.19]], 0.066), '#d8bc88'), part(cyl(0.062, 0.062, 0.085, 8), '#c22840', { p: [0, 0.38, 0], r: [Math.PI / 2, 0, 0], ...FLAT }),
    ] };
  },
  unknown: ({ trim, k }) => {
    // The blade does not touch the hilt.
    const rows = [[0.3, 0, 0], [0.32, -0.03, 0.03], [0.92, -0.12, 0.12], [0.96, -0.12, 0.11], [1.16, -0.11, -0.1]].map(([y, ...x]) => [y * k, ...x]);
    return { blade: rows, parts: [
      ...grip('#24164a', '#8a6ad8'), part(octa(0.05), trim, { p: [0, -0.15, 0] }),
      part(blade(rows, 0.07, -1), '#e6def8'), part(blade(rows, 0.07, 1), '#6a48c0'),
      part(plate(both([[0, 0.08], [0.06, 0.08], [0.15, 0.13], [0.2, 0.26], [0.14, 0.2], [0.07, 0.15], [0, 0.13]]), 0.06), trim),
      part(ico(0.066), '#ff5aa4', { p: [0, 0.215, 0], ...FLAT }),
    ] };
  },
};

const ring = (color) => part(torus(0.045, 0.014, 8), color, { p: [0, -0.12, 0] });
const DAGGER = {
  entrance: ({ trim, k }) => {
    const rows = [[0.1, -0.06, 0.06], [0.2, -0.066, 0.062], [0.23, -0.04, 0.062], [0.27, -0.068, 0.064], [0.3, -0.044, 0.066], [0.34, -0.07, 0.066], [0.46, -0.06, 0.06], [0.6, 0.01, 0.02]].map(([y, ...x]) => [y * k, ...x]);
    // Green as far as it stood in the drain
    const [dry, wet] = ['#b4bdd6', '#2cb890'].map((x) => new THREE.Color(x));
    return { blade: rows, parts: [...grip('#33222c', '#7a5a4a', 0.15, 0.022), ring(trim), part(blade(rows, 0.045), (_, y) => (y > 0.36 ? wet : dry)), part(plate([[-0.1, 0.07], [0.1, 0.07], [0.13, 0.13], [0.06, 0.11], [-0.09, 0.11]], 0.055), trim)] };
  },
  forest: ({ trim, k }) => {
    const rows = [[0.1, -0.04, 0.035], [0.22, -0.065, 0.05], [0.38, -0.06, 0.06], [0.6, 0.02, 0.03]].map(([y, ...x]) => [y * k, ...x]);
    return { blade: rows, parts: [...grip('#8f8a78', '#e2dfca', 0.15, 0.024), part(torus(0.055, 0.016, 9), trim, { p: [0, -0.13, 0] }), part(blade(rows, 0.045, -1), '#e4f2d8'), part(blade(rows, 0.045, 1), '#4f9a70'), part(plate([[-0.08, 0.12], [-0.1, 0.075], [0, 0.06], [0.1, 0.075], [0.08, 0.12], [0, 0.1]], 0.055), trim)] };
  },
  wastes: ({ trim, k }) => {
    const rows = [[0.12, -0.05, 0.055], [0.26, -0.055, 0.06], [0.38, -0.1, 0.03], [0.47, -0.17, -0.05], [0.53, -0.25, -0.18]].map(([y, ...x]) => [y * k, ...x]);
    return { blade: rows, parts: [
      ...grip('#4a2420', '#8a4430', 0.15, 0.026), ring(trim), part(blade(rows, 0.06, -1), '#e8cda0'), part(blade(rows, 0.06, 1), '#3a2430'),
      part(cyl(0.05, 0.04, 0.05, 7), trim, { p: [0, 0.09, 0] }), ...[-1, 0, 1].map((i) => part(leaf(0.16, 0.036), i ? '#b98a54' : '#e8dcc0', { p: [i * 0.03, 0.09, 0.03], r: [0.1, 0, -i * 0.4] })),
    ] };
  },
  abyss: ({ trim }) => ({
    blade: [[0.16, -0.045, 0.045], [0.34, -0.05, 0.045], [0.6, -0.03, -0.025]],
    // An eel bites on a fang of glass; its body is the grip and trails away behind the hand.
    parts: [
      part(blade([[0.14, -0.045, 0.045], [0.34, -0.05, 0.045], [0.6, -0.03, -0.025]], 0.05), '#8fe4ea'),
      part(rod([[0, 0.1], [0.01, 0], [0.04, -0.1], [-0.02, -0.2], [-0.06, -0.28], [0.01, -0.36]], 0.03, 10, 6), '#1f7f88'), part(cone(0.03, 0.1, 6), '#1f7f88', { p: [0.04, -0.39, 0], r: [0, 0, Math.PI + 0.7] }),
      part(plate([[0.03, 0.06], [0.09, 0.02], [0.08, -0.05], [0.12, -0.1], [0.06, -0.14], [0.05, -0.2], [0, -0.16], [0.05, -0.08]], 0.012), '#d8504a'),
      part(ico(0.058), '#1f7f88', { p: [0, 0.11, 0], s: [1.05, 0.9, 1.1] }), ...[-1, 1].map((s) => part(cone(0.034, 0.17, 5), '#e2ecb8', { p: [s * 0.052, 0.21, 0], r: [0, 0, -s * 0.22], ...FLAT })),
      ...[-1, 1].map((s) => part(octa(0.018), '#ffe84a', { p: [-0.03, 0.14, s * 0.052], ...FLAT })), part(cyl(0.036, 0.036, 0.024, 6), trim, { p: [0.012, -0.03, 0] }),
    ],
  }),
  frost: ({ trim, k }) => {
    const rows = [[0.1, -0.042, 0.042], [0.24, -0.056, 0.05], [0.27, -0.034, 0.05], [0.4, -0.05, 0.05], [0.43, -0.03, 0.045], [0.66, 0, 0.005]].map(([y, ...x]) => [y * k, ...x]);
    return { blade: rows, parts: [...grip('#232f63', '#4a62ac', 0.15, 0.022), part(octa(0.034), trim, { p: [0, -0.11, 0] }), part(blade(rows, 0.055, -1), '#cdeeff'), part(blade(rows, 0.055, 1), '#4a94e8'), part(plate(both([[0, 0.055], [0.08, 0.07], [0.13, 0.13], [0.1, 0.16], [0.05, 0.11], [0, 0.12]]), 0.055), trim), part(octa(0.026), '#8fe6ff', { p: [0, 0.09, 0.03], ...FLAT })] };
  },
  celestial: ({ trim }) => {
    // A half moon held round its middle; both horns point ahead.
    const crescent = (out) => [...Array.from({ length: 13 }, (_, i) => { const a = -Math.PI * 1.17 + (i / 12) * Math.PI * 1.34; return [Math.cos(a) * (0.27 + out), 0.23 + Math.sin(a) * (0.27 + out)]; }), ...Array.from({ length: 9 }, (_, i) => { const a = 0.36 - (i / 8) * (Math.PI + 0.72); return [Math.cos(a) * (0.205 - out), 0.31 + Math.sin(a) * (0.205 - out)]; }).slice(1, -1)];
    return { edge: crescent(0.016), line: plate(Array.from({ length: 18 }, (_, i) => { const back = i > 8; const a = -Math.PI * 0.92 + ((back ? 17 - i : i) / 8) * Math.PI * 0.84; const r = back ? 0.232 : 0.244; return [Math.cos(a) * r, 0.24 + Math.sin(a) * r]; }), 0.05), parts: [
      part(plate(crescent(0), 0.04), (x) => (x < 0 ? MOON[0] : MOON[1]), FLAT),
      part(rod([[-0.1, 0.05], [0, 0.02], [0.1, 0.05]], 0.042, 4, 6), '#26246c'), ...[-1, 1].map((s) => part(torus(0.05, 0.015, 7), trim, { p: [s * 0.105, 0.055, 0], r: [0, Math.PI / 2, s * 0.35] })),
    ] };
  },
  kings: ({ trim, k }) => {
    const tines = both([[0, 0.3], [0.022, 0.3], [0.045, 0.3], [0.05, 0.46], [0.075, 0.56], [0.1, 0.46], [0.1, 0.24], [0.03, 0.14], [0.02, 0.06]]).filter(([x, y]) => x || y > 0.3);
    const fork = tines.map(([x, y]) => [x, y * k]);
    return { edge: both([[0, 0.05], [0.04, 0.05], [0.12, 0.23], [0.12, 0.47], [0.075, 0.6], [0, 0.63]]).map(([x, y]) => [x, y * k]), line: plate([[-0.012, 0.1], [0.012, 0.1], [0.012, 0.28 * k], [-0.012, 0.28 * k]], 0.05), parts: [
      // It was laid beside somebody's plate.
      part(plate(fork, 0.036), GOLD), part(plate([[-0.022, 0.24 * k], [0.022, 0.24 * k], [0.022, 0.5 * k], [0, 0.6 * k], [-0.022, 0.5 * k]], 0.036), GOLD),
      part(cyl(0.022, 0.02, 0.26, 6), GOLD, { p: [0, 0, 0] }), part(cyl(0.036, 0.036, 0.03, 6), trim, { p: [0, 0.08, 0] }),
      part(plate(both([[0, -0.26], [0.045, -0.23], [0.05, -0.17], [0.02, -0.09]]), 0.04), GOLD), part(plate(both([[0, -0.24], [0.028, -0.22], [0.03, -0.17], [0.01, -0.12]]), 0.052), '#c22840', FLAT),
    ] };
  },
  unknown: ({ trim, k }) => {
    const rows = [[0.1, -0.05, 0.05], [0.24, -0.062, 0.062], [0.4, -0.052, 0.052], [0.58, 0, 0]].map(([y, ...x]) => [y * k, ...x]);
    // The rim is the other dagger, the one that was only thought of.
    return { blade: rows, line: [-1, 1].map((s) => blade(rows.map(([y, l, r]) => [y, s < 0 ? l - 0.02 : r + 0.004, s < 0 ? l - 0.004 : r + 0.02]), 0.02)), parts: [...grip('#24164a', '#8a6ad8', 0.15, 0.022), part(octa(0.036), trim, { p: [0, -0.11, 0] }), part(blade(rows, 0.05, -1), '#e6def8'), part(blade(rows, 0.05, 1), '#7a58c8'), part(plate(both([[0, 0.05], [0.1, 0.04], [0.11, 0.1], [0.05, 0.12], [0, 0.13]]), 0.055), trim)] };
  },
};

/** Two collars and a foot in the colour of the rarity, where a staff is held. */
const collars = (trim, ys = [0.42, -0.3]) => [...ys.map((y) => part(cyl(0.045, 0.045, 0.045, 6), trim, { p: [0, y, 0] })), part(cone(0.045, 0.1, 6), trim, { p: [0, -0.78, 0], r: [Math.PI, 0, 0] })];
const shaft = (color, to, r = 0.032) => part(cyl(r, r * 1.15, to + 0.75, 6), color, { p: [0, (to - 0.75) / 2, 0] });
const STAFF = {
  entrance: ({ trim }) => ({
    // A lamplighter's pole with the lamp still on its hook
    parts: [
      part(rod([[0, -0.75], [0.01, 0], [0, 0.7], [0.03, 0.98], [0.13, 1.14], [0.26, 1.12], [0.31, 1.02]], 0.033, 18), '#7a5238'), ...collars(trim, [0.62, -0.3]),
      part(cone(0.13, 0.12, 6), '#56597a', { p: [0.31, 0.93, 0] }), part(cyl(0.115, 0.1, 0.03, 6), '#3f3d58', { p: [0.31, 0.65, 0] }), part(cone(0.05, 0.06, 6), trim, { p: [0.31, 0.61, 0], r: [Math.PI, 0, 0] }),
      ...around(6, (a) => part(box(0.016, 0.22, 0.016), '#56597a', { p: [0.31 + Math.sin(a) * 0.095, 0.77, Math.cos(a) * 0.095] })),
    ],
    orb: [0.31, 0.77, 0, octa(0.078).scale(1, 1.25, 1)],
  }),
  forest: ({ trim }) => ({
    // The branch has grown into the shape of an ear.
    parts: [
      part(rod([[0.02, -0.75], [-0.02, -0.35], [0.02, 0.1], [-0.01, 0.6], [0.06, 0.76]], 0.034, 12), '#6b4a30'), ...collars(trim, [0.2]),
      part(rod([[0.02, 0.7], [0.15, 0.82], [0.2, 0.98], [0.15, 1.16], [0, 1.22], [-0.13, 1.14], [-0.15, 1], [-0.08, 0.9]], 0.036, 20), '#b08a5c'), part(rod([[-0.04, 0.8], [0.06, 0.88], [0.09, 1], [0.04, 1.1]], 0.024, 8), '#8a6238'),
      part(plate([[0, 0.76], [0.15, 0.86], [0.17, 1], [0.1, 1.15], [-0.04, 1.17], [-0.12, 1.04], [-0.08, 0.88]], 0.02), '#4a2c26', { p: [0, 0, -0.03] }),
      part(leaf(0.22, 0.06), LEAF, { p: [0.16, 1.12, 0], r: [0, 0, -0.9] }), part(leaf(0.22, 0.06), LEAF, { p: [-0.01, 0.42, 0], r: [0, 0, 1.1] }), part(leaf(0.16, 0.05), '#7fae5a', { p: [0, 0.4, 0.02], r: [0, 0, 1.9] }),
    ],
    orb: [0.0, 1.0, 0.02, octa(0.06)],
  }),
  wastes: ({ trim }) => ({
    // A glassblower's pipe, the last of the melt still on it
    parts: [
      shaft('#7a4a34', 0.86, 0.026), part(cyl(0.044, 0.044, 0.3, 6), '#8a2f28', { p: [0, 0.02, 0] }), ...collars(trim, [0.72, 0.2]),
      part(ico(0.15, 1), '#f0802a', { p: [0, 1, 0], ...FLAT }), part(rod([[0.1, 0.94], [0.16, 0.86], [0.17, 0.74]], 0.026, 5), '#ff9a34', FLAT), part(ico(0.036), '#ffb648', { p: [0.17, 0.72, 0], ...FLAT }),
      part(new THREE.SphereGeometry(0.2, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.46), '#3f8a86', { p: [0, 1.01, -0.03], r: [-1.2, 0, 0.3] }),
    ],
    orb: [-0.03, 0.98, 0.12, octa(0.07)],
  }),
  abyss: ({ trim }) => {
    const twig = (points, r = 0.026) => [part(rod(points, r, 7), '#d0483f'), part(ico(r * 1.35), '#ffcfb8', { p: [...points.at(-1), 0], ...FLAT })];
    return {
      parts: [
        part(rod([[0.02, -0.75], [-0.02, -0.35], [0.02, 0.2], [0, 0.82]], 0.036, 12), '#b8362f'), ...collars(trim),
        ...[-1, 1].flatMap((s) => [...twig([[0, 0.8], [s * 0.14, 0.9], [s * 0.18, 1.06], [s * 0.13, 1.2]], 0.032), ...twig([[s * 0.17, 1], [s * 0.26, 1.08], [s * 0.27, 1.18]]), ...twig([[s * 0.1, 0.87], [s * 0.24, 0.86], [s * 0.31, 0.94]])]),
      ],
      orb: [0, 1.0, 0, octa(0.085)],
    };
  },
  frost: ({ trim }) => ({
    // A distaff: somebody has been spinning the northern lights.
    parts: [
      shaft('#4a4690', 0.66), ...collars(trim, [0.6, -0.25]), part(cyl(0.06, 0.1, 0.34, 7), '#7a86c8', { p: [0, 0.86, 0] }), part(cyl(0.1, 0.05, 0.1, 7), '#5a66ac', { p: [0, 0.65, 0] }),
      ...[[0.68, '#2fd08a'], [0.77, '#38b4d8'], [0.86, '#8a5ce8']].map(([y, color]) => part(cyl(0.125, 0.135, 0.06, 9), color, { p: [0, y, 0], r: [0.12, 0, 0.2], ...FLAT })),
      part(plate([[0.09, 0.86], [0.2, 0.84], [0.27, 0.92], [0.38, 0.9], [0.36, 0.97], [0.25, 1], [0.18, 0.92], [0.09, 0.94]], 0.02), '#3fd89a', FLAT),
    ],
    orb: [0, 1.11, 0, octa(0.07).scale(0.8, 1.4, 0.8)],
  }),
  celestial: ({ trim }) => ({
    // A small sun, and two worlds going round it on hoops
    parts: [
      shaft('#e2d8c2', 0.7), ...collars(trim, [0.66, 0.3, -0.3]), part(cyl(0.012, 0.012, 0.5, 5), GOLD, { p: [0, 0.94, 0] }), part(octa(0.034), GOLD, { p: [0, 1.2, 0] }),
      part(torus(0.21, 0.014, 18), GOLD, { p: [0, 0.94, 0], r: [1.2, 0.3, 0] }), part(torus(0.19, 0.014, 18), GOLD, { p: [0, 0.94, 0], r: [0.25, 0.9, 0] }),
      part(ico(0.06), '#4a6ae0', { p: [-0.2, 0.97, 0.05], ...FLAT }), part(ico(0.045), '#e0708a', { p: [0.2, 0.92, -0.05], ...FLAT }),
    ],
    orb: [0, 0.94, 0, ico(0.09)],
  }),
  kings: ({ trim }) => ({
    // The rule carries the book it has to measure up to.
    parts: [
      part(box(0.1, 1.56, 0.04), '#ead9b4', { p: [0, 0.02, 0] }), ...Array.from({ length: 8 }, (_, i) => part(box(i % 2 ? 0.035 : 0.06, 0.016, 0.046), '#5a2436', { p: [i % 2 ? 0.034 : 0.021, -0.5 + i * 0.13, 0], ...FLAT })),
      part(box(0.13, 0.08, 0.07), GOLD, { p: [0, -0.76, 0] }), part(box(0.13, 0.06, 0.07), trim, { p: [0, 0.66, 0] }),
      ...[-1, 1].map((s) => part(box(0.26, 0.36, 0.028), '#b81f30', { p: [0, 0.92, s * 0.07] })), part(box(0.03, 0.36, 0.16), '#8a1424', { p: [-0.125, 0.92, 0] }), part(box(0.23, 0.32, 0.115), '#fff0d0', { p: [-0.005, 0.92, 0], ...FLAT }),
      ...[-1, 1].flatMap((s) => [-1, 1].map((e) => part(box(0.055, 0.055, 0.036), GOLD, { p: [0.105, 0.92 + e * 0.155, s * 0.07] }))), part(box(0.1, 0.07, 0.178), trim, { p: [0.1, 0.92, 0] }),
    ],
    orb: [0, 1.18, 0, octa(0.055)],
  }),
  unknown: ({ trim }) => {
    const flower = (x, y, z, r) => [...around(5, (a) => part(octa(0.05), '#f07ab4', { p: [x + Math.sin(a + r) * 0.05, y + Math.cos(a + r) * 0.05, z], s: [1, 1, 0.45], ...FLAT })), part(ico(0.022), '#ffc850', { p: [x, y, z + 0.022], ...FLAT })];
    return {
      // One arm has made up its mind to bloom. The other has been thought away as far as the last cut.
      parts: [
        part(rod([[0.03, -0.75], [-0.02, -0.4], [0.03, 0], [-0.01, 0.4], [0, 0.74]], 0.038, 12), '#5a4596'), ...collars(trim, [0.5]), part(rod([[0, 0.7], [-0.1, 0.84], [-0.16, 1]], 0.034, 6), '#5a4596'),
        ...[[0.04, 0.78, 0.14, -0.7], [0.13, 0.93, 0.11, -0.35], [0.165, 1.07, 0.09, -0.05], [0.16, 1.18, 0.06, 0.15]].map(([x, y, h, turn]) => part(cyl(0.03, 0.034, h, 6), '#7a62c4', { p: [x, y, 0], r: [0, 0, turn] })),
        part(ico(0.13), '#c2387c', { p: [-0.17, 1.08, -0.03] }), ...flower(-0.09, 1.03, 0.1, 0), ...flower(-0.24, 1.02, 0.08, 0.5), ...flower(-0.16, 1.17, 0.09, 1), ...flower(-0.16, 1.06, -0.15, 0.3),
      ],
      orb: [0.01, 0.92, 0.02, octa(0.07)],
    };
  },
};

const handle = (color, wound, trim) => [...grip(color, wound, 0.24, 0.03), part(octa(0.045), trim, { p: [0, -0.16, 0] })];
const MACE = {
  entrance: ({ trim }) => ({
    // A little chapel on a stick; its buttresses are the flanges that strike.
    parts: [
      ...handle('#4a2824', '#84492f', trim), part(cyl(0.034, 0.03, 0.2, 6), '#66708f', { p: [0, 0.2, 0] }), part(cyl(0.11, 0.05, 0.08, 6), trim, { p: [0, 0.31, 0] }),
      part(plate(both([[0, 0.34], [0.1, 0.34], [0.1, 0.5], [0, 0.66]]), 0.17), '#97a1b3'), part(plate([[-0.15, 0.48], [0, 0.65], [0.15, 0.48], [0.13, 0.45], [0, 0.6], [-0.13, 0.45]], 0.23), '#3f56a8', { p: [0, 0.035, 0] }),
      ...[-1, 1].map((s) => part(plate([[0, 0.32], [s * 0.1, 0.36], [s * 0.12, 0.43], [0, 0.5]], 0.06), '#c2cce4', { p: [s * 0.09, 0, 0] })), part(cone(0.04, 0.2, 5), '#5a78c8', { p: [0, 0.76, 0] }),
    ],
    lamp: [-1, 1].map((s) => plate(both([[0, 0.38], [0.045, 0.38], [0.045, 0.48], [0, 0.54]]), 0.012).translate(0, 0, s * 0.09)),
    glow: [torus(0.1, 0.012, 6).rotateX(Math.PI / 2).translate(0, 0.35, 0)],
  }),
  forest: ({ trim }) => ({
    // A moonflower and a bell: five petals of blued steel, the clapper hanging out of them
    parts: [
      part(rod([[0, -0.14], [0.012, 0.02], [-0.008, 0.2], [0, 0.42]], 0.032, 8, 6), '#7a5636'), part(ico(0.045), trim, { p: [0, -0.16, 0] }), part(cyl(0.05, 0.05, 0.035, 7), trim, { p: [0, 0.36, 0] }),
      part(cyl(0.13, 0.05, 0.2, 10), '#5a78d8', { p: [0, 0.5, 0] }), part(ico(0.065), '#f0f4ff', { p: [0, 0.68, 0], ...FLAT }), ...around(5, (a) => part(plate([[-0.085, 0], [0.085, 0], [0.05, 0.1], [0, 0.15], [-0.05, 0.1]], 0.022), '#8a9cec', { p: [Math.sin(a) * 0.115, 0.58, Math.cos(a) * 0.115], r: [Math.cos(a) * 0.85, 0, -Math.sin(a) * 0.85] })),
      ...[0.3, 2.4, 4.5].map((a) => part(leaf(0.15, 0.045), LEAF, { p: [Math.sin(a) * 0.04, 0.38, Math.cos(a) * 0.04], r: [Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9] })), part(leaf(0.12, 0.035), '#7fae5a', { p: [0.03, 0.12, 0], r: [0, 0, -0.8] }),
    ],
    glow: [torus(0.128, 0.012, 10).rotateX(Math.PI / 2).translate(0, 0.58, 0)],
  }),
  wastes: ({ trim }) => ({
    // A hammer of rock salt
    parts: [
      part(cyl(0.028, 0.034, 0.6, 6), '#7a4a30', { p: [0, 0.16, 0] }), part(octa(0.045), trim, { p: [0, -0.16, 0] }),
      part(cyl(0.085, 0.085, 0.16, 8), '#8a4a2c', { p: [0, 0.54, 0], r: [0, 0, Math.PI / 2] }), ...[-1, 1].map((s) => part(cyl(0.105, 0.105, 0.035, 8), trim, { p: [s * 0.075, 0.54, 0], r: [0, 0, Math.PI / 2] })),
      ...[-1, 1].flatMap((s) => [part(box(0.15, 0.15, 0.15), '#eaa89e', { p: [s * 0.16, 0.54, 0] }), part(box(0.1, 0.1, 0.1), '#ffd0c4', { p: [s * 0.21, 0.6, 0.04], r: [0.3, 0.3, 0.2] }), part(box(0.09, 0.09, 0.09), '#d88a86', { p: [s * 0.22, 0.49, -0.03], r: [-0.2, 0.4, 0.3] })]),
    ],
    glow: [-1, 1].map((s) => torus(0.104, 0.01, 8).rotateY(Math.PI / 2).translate(s * 0.052, 0.54, 0)),
  }),
  abyss: ({ trim }) => ({
    // An anchor held by its ring: the arms are the head, the stock is the guard.
    parts: [
      ...grip('#5a4030', '#b08a54', 0.24, 0.032), part(torus(0.055, 0.018, 8), trim, { p: [0, -0.18, 0] }), part(taper(0.05, 0.06, 0.56, 0.05, 0.06), '#5b7d8e', { p: [0, 0.38, 0] }),
      part(cyl(0.022, 0.022, 0.26, 6), GOLD, { p: [0, 0.15, 0], r: [0, 0, Math.PI / 2] }), ...[-1, 1].map((s) => part(ico(0.036), GOLD, { p: [s * 0.14, 0.15, 0] })),
      ...[-1, 1].flatMap((s) => [part(rod([[0, 0.67], [s * 0.14, 0.66], [s * 0.24, 0.56], [s * 0.27, 0.42]], 0.036, 8), '#5b7d8e'), part(plate([[-0.07, 0.08], [0.07, 0.08], [0, -0.12]], 0.05), '#7fa3b0', { p: [s * 0.272, 0.4, 0], r: [0, 0, s * 0.1] })]),
      part(ico(0.075), '#6a8c9c', { p: [0, 0.67, 0] }), ...[[-0.14, 0.7, 0.03], [-0.2, 0.65, 0.02]].map(([x, y, z]) => part(cyl(0.018, 0.034, 0.04, 6), '#f0dcd0', { p: [x, y, z], r: [0.3, 0, 0.5] })),
    ],
    lamp: [-1, 1].map((s) => octa(0.04).translate(0, 0.67, s * 0.06)),
    glow: [torus(0.05, 0.012, 7).rotateX(Math.PI / 2).translate(0, 0.52, 0)],
  }),
  frost: ({ trim }) => ({
    // The tongue of a bell, hung with icicles
    parts: [
      ...grip('#1c2654', '#4a62ac', 0.24, 0.03), part(torus(0.05, 0.016, 8), trim, { p: [0, -0.17, 0] }), part(cyl(0.045, 0.03, 0.32, 6), '#4a5478', { p: [0, 0.28, 0] }),
      part(ico(0.15, 1), '#56608a', { p: [0, 0.55, 0] }), part(cyl(0.156, 0.156, 0.03, 10), trim, { p: [0, 0.55, 0] }), part(ico(0.153, 1), '#e6effc', { p: [0, 0.565, 0.012], s: [0.9, 0.98, 0.95], ...FLAT }), part(cyl(0.05, 0.06, 0.08, 6), '#4a5478', { p: [0, 0.73, 0] }),
      ...[[0.06, 0.16], [0.13, 0.2], [0.2, 0.28], [0.3, 0.2]].map(([y, h], i) => part(cone(0.03, h, 4), '#a8dcfa', { p: [0.05 + i * 0.03, 0.32 + y, 0.01], r: [0, 0, -1.9] })),
    ],
    glow: [torus(0.05, 0.012, 7).rotateX(Math.PI / 2).translate(0, 0.38, 0)],
  }),
  celestial: ({ trim }) => ({
    // A stone out of the sky, still trailing its fire
    parts: [
      ...handle('#1f1f6c', '#4a4ab8', trim), part(cyl(0.032, 0.03, 0.26, 6), '#aab4d8', { p: [0, 0.24, 0] }), part(cyl(0.09, 0.05, 0.07, 7), trim, { p: [0, 0.39, 0] }),
      part(rough(ico(0.155, 1), 0.02, 5), '#6a62b4', { p: [0, 0.54, 0] }),
      part(blade([[0, -0.13, 0.12], [0.16, -0.12, 0.1], [0.32, -0.06, 0.07], [0.5, 0.06, 0.08]], 0.12), '#f0641e', { p: [-0.07, 0.55, 0], r: [0, 0, 1.2], ...FLAT }), part(blade([[0, -0.08, 0.08], [0.14, -0.075, 0.07], [0.36, 0.02, 0.04]], 0.15), '#ffb43a', { p: [-0.09, 0.555, 0], r: [0, 0, 1.2], ...FLAT }),
    ],
    lamp: [-1, 1].map((s) => plate([[-0.09, 0.06], [-0.02, 0.01], [0.04, 0.02], [0.1, -0.07], [0.05, -0.01], [-0.01, -0.03]], 0.02).translate(0.01, 0.54, s * 0.145)),
    glow: [torus(0.09, 0.012, 7).rotateX(Math.PI / 2).translate(0, 0.42, 0)],
  }),
  kings: ({ trim }) => ({
    // The great seal: whatever it strikes is decreed.
    parts: [
      part(cyl(0.032, 0.028, 0.5, 8), '#8a2a34', { p: [0, 0.1, 0] }), part(ico(0.055), '#8a2a34', { p: [0, -0.17, 0] }), ...[-0.12, 0.3].map((y) => part(cyl(0.05, 0.05, 0.035, 8), trim, { p: [0, y, 0] })),
      part(cyl(0.17, 0.05, 0.13, 10), GOLD, { p: [0, 0.42, 0] }), part(cyl(0.18, 0.18, 0.09, 10), trim, { p: [0, 0.52, 0] }), ...around(8, (a) => part(octa(0.034), GOLD, { p: [Math.sin(a) * 0.185, 0.52, Math.cos(a) * 0.185] })),
      part(plate([[-0.085, -0.07], [0.085, -0.07], [0.12, 0.07], [0.05, 0.01], [0, 0.1], [-0.05, 0.01], [-0.12, 0.07]], 0.05), '#d8283e', { p: [0, 0.575, 0], r: [-Math.PI / 2, 0, 0], ...FLAT }),
    ],
    glow: [torus(0.15, 0.013, 12).rotateX(Math.PI / 2).translate(0, 0.568, 0)],
  }),
  unknown: ({ trim }) => {
    const dots = [[0, 0.7], [-0.14, 0.46], [0.14, 0.46]];
    return {
      // Three points and the lines between them; nothing else holds the head together.
      parts: [
        ...handle('#24164a', '#8a6ad8', trim), part(cyl(0.028, 0.03, 0.2, 6), '#4a3488', { p: [0, 0.2, 0] }), part(plate(both([[0, 0.28], [0.06, 0.28], [0.17, 0.38], [0.13, 0.4], [0.05, 0.34], [0, 0.34]]), 0.06), trim),
        ...dots.slice(1).map(([x, y], i) => part(rough(ico(0.1, 1), 0.006, i + 2), '#8d7fc8', { p: [x, y, 0] })),
      ],
      lamp: [ico(0.1, 1).translate(...dots[0], 0), ...dots.map(([x, y], i) => { const [u, v] = dots[(i + 1) % 3]; return box(Math.hypot(u - x, v - y), 0.02, 0.02).rotateZ(Math.atan2(v - y, u - x)).translate((x + u) / 2, (y + v) / 2, 0); })],
      glow: [torus(0.045, 0.012, 7).rotateX(Math.PI / 2).translate(0, 0.27, 0)],
    };
  },
};

/** Blades get a line of light, and an outline a little wider than they are for what makes them shine. */
const bladed = (shapes, depth) => Object.fromEntries(Object.entries(shapes).map(([region, make]) => [region, (c) => {
  const { parts, blade: rows, edge, line } = make(c);
  return { parts, glow: [line ?? seam(rows, depth)].flat(), edge: edge ?? outline(rows, 0.016) };
}]));

/**
 * Weapon and region => (c) => { parts, glow: shapes in the light of the rarity, lamp: shapes in the light of the region's gem,
 * orb: [x, y, z, shape] of a staff, edge: outline of a blade }. c.trim: the colour of the rarity, c.k: how much longer it makes a blade.
 */
export const FORGED = { sword: bladed(SWORD, 0.066), dagger: bladed(DAGGER, 0.064), staff: STAFF, mace: MACE };
