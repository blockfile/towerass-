/** The Red Door: what hung in it, who came to it with water, and what broke behind it. */
import { at, bit, both, fine, lampAt, links, rough } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { cone, cyl, ico, lathe, path, slab, torusOf, tube, twice } from '../../src/three/forge/shapes.js';
import { S, dyed, glow, stuff } from '../../src/three/forge/stuff.js';
import { SLEEVE, TORSO, wrapped } from '../parts/armor.js';
import { inside } from '../parts/helmets.js';

const CLAY = dyed(S.clay, '#a84420', '#ff9e62');
const SHIRT = stuff('cloth', '#b88a5c', '#fff2d8');
const INDIGO = stuff('cloth', '#1c2c8c', '#5c84f0');

export default {
  // He walked from the well to the door and back, forty years, and never spilt any. The jug does not come off either.
  'wa2.helmet': () => {
    const roll = (y, r, thick, of, tilt, turn) => at(bit(tube(path(14, (t) => { const a = t * Math.PI * 2 * (13 / 14); return [Math.sin(a) * r, 0.035 * Math.sin(a * 3), Math.cos(a) * r * 0.97]; }), thick, { closed: true, steps: 34, sides: 9 }), of, { ao: 0, vary: 0.1 }), { p: [0, y, 0], r: [tilt, turn, 0] });
    const cup = (p, r) => at([bit(lathe([[0, -0.2], [0.09, -0.18], [0.15, -0.06], [0.16, 0.04], [0.13, 0.04], [0.11, -0.05], [0, -0.1]], 12), S.brass), bit(torusOf(0.05, 0.02, 10), S.brass, { p: [0, 0.1, 0] }), bit(tube([[-0.13, 0.03, 0], [0, 0.1, 0], [0.13, 0.03, 0]], 0.016, { steps: 6, sides: 5 }), S.brass)], { p, r });
    return [
      at(inside({ k: 0.94 }), { p: [0, -0.12, 0] }),
      bit(ico(0.56, 2), S.linen, { p: [0, 0.2, 0], s: [1, 0.8, 1] }),
      roll(0.02, 0.6, 0.155, S.linen, 9, 20), roll(0.15, 0.6, 0.15, INDIGO, -11, 60), roll(0.29, 0.55, 0.145, S.linen, 9, -30), roll(0.42, 0.44, 0.13, INDIGO, -6, 10), roll(0.52, 0.3, 0.1, S.linen, 4, 0),
      // The end of the cloth over one shoulder
      bit(tube([[-0.52, 0.0, -0.1], [-0.72, -0.24, 0.1], [-0.66, -0.56, 0.26], [-0.74, -0.86, 0.3]], (t) => 0.1 + 0.08 * t, { steps: 12, sides: 8, squash: 0.45 }), INDIGO), fine(() => [-0.09, 0, 0.09].map((x) => bit(cone(0.035, 0.16, 5), S.linen, { p: [-0.74 + x, -0.95, 0.3], r: [180, 0, 0] }))),
      // The jug: broad shoulders, two ears, one spout
      at([
        bit(lathe([[0.12, 0], [0.2, 0.05], [0.4, 0.3], [0.44, 0.48], [0.34, 0.68], [0.17, 0.8], [0.15, 0.94], [0.24, 1.04], [0.2, 1.05], [0.13, 0.96]], 16), CLAY),
        bit(cyl(0.18, 0.15, 0.03, 14), S.aqua, { p: [0, 1.0, 0], low: '#5ad8f0', tip: '#c8fbff' }),
        both(() => bit(tube([[0.16, 0.9, 0], [0.38, 0.92, 0], [0.5, 0.74, 0], [0.42, 0.54, 0]], 0.052, { steps: 14, sides: 7 }), CLAY)),
        // A painted river
        bit(torusOf(0.425, 0.026, 26).rotateX(Math.PI / 2), S.linen, { p: [0, 0.36, 0] }), bit(torusOf(0.375, 0.026, 26).rotateX(Math.PI / 2), S.linen, { p: [0, 0.64, 0] }),
        bit(tube(path(40, (t) => { const a = t * Math.PI * 2; return [Math.sin(a) * 0.45, 0.5 + 0.055 * Math.sin(a * 9), Math.cos(a) * 0.45]; }), 0.028, { steps: 90, sides: 5 }), INDIGO, { ao: 0 }),
        // The first drop in forty years
        bit(lathe([[0, -0.13], [0.065, -0.08], [0.075, 0], [0.03, 0.1], [0, 0.18]], 10), S.aqua, { p: [-0.2, 0.86, 0.17], low: '#5ad8f0', tip: '#e8ffff' }),
      ], { p: [0, 0.5, 0], r: [0, 0, 5], s: 0.98 }),
      // Cups for the customers
      links([[0.6, 0.02, 0.2], [0.66, -0.16, 0.24], [0.64, -0.32, 0.26]], S.brass, { link: 0.12, thick: 0.03 }), cup([0.64, -0.52, 0.26], [0, 0, 8]),
      look({ turn: [6, 24, -3] }),
    ];
  },

  // It hung in the red door all summer, with a picture of a red door. Whoever walks through it is already gone when it stops swaying.
  'f11.armor': () => {
    const [columns, rows] = [17, 17];
    const picture = (i, j) => {
      const [x, y] = [i - 8, j - 3];
      if (j < 1 || j > 15) return S.brass;
      if (y >= 0 && Math.abs(x) <= (y === 0 ? 1 : y === 1 ? 2 : 3) && y < 13) return x === 2 && y === 6 ? S.yellow : S.red;
      if (y >= -1 && Math.abs(x) <= (y <= 0 ? 2 : y === 1 ? 3 : 4)) return S.linen;
      return (i + j) % 4 === 0 ? S.sapphire : S.aqua;
    };
    const colours = new Map([[S.red, ['#c01028', '#ff4a48']], [S.yellow, ['#ffa81c', '#fff07a']], [S.linen, ['#ffd890', '#fff8e0']], [S.aqua, ['#0c9098', '#6af0e0']], [S.sapphire, ['#1c50c0', '#7ab8ff']], [S.brass, ['#a8641c', '#ffd884']]]);
    return [
      TORSO.jerkin({ of: SHIRT, lace: S.redhide }), SLEEVE.short({ of: SHIRT, cuff: S.redhide }), wrapped([[0.0, 0.05], [-0.4, 0.06], [-0.86, 0.1]], SHIRT), bit(lathe([[0.25, 0.68], [0.2, 0.6], [0, 0.5]], 18).scale(1, 1, 0.68), S.ink),
      // The rod lies across both shoulders.
      at([bit(cyl(0.055, 0.055, 1.26, 10).rotateZ(Math.PI / 2), S.oak, { low: '#8a4c24', tip: '#f0b070' }), both(() => [bit(ico(0.13, 1), S.brass, { p: [0.67, 0, 0] }), bit(lathe([[0.07, 0], [0.12, 0.03], [0.07, 0.07]], 10), S.brass, { p: [0.57, 0, 0], r: [0, 0, -90] })])], { p: [0, 0.5, 0.42], r: [0, 0, -3] }),
      both(() => bit(tube([[0.34, 0.46, 0.46], [0.34, 0.66, 0.36], [0.33, 0.7, 0.05], [0.33, 0.5, -0.3]], 0.05, { steps: 12, sides: 6, squash: 2 }), S.redhide, { low: '#a01428', tip: '#ff5a50' })),
      Array.from({ length: columns }, (_, i) => {
        const u = (i - 8) / 8;
        const n = rows + ((i * 7) % 3) - 1;
        // Somebody has just gone through: it swings to the right and opens a little.
        const strand = (t) => { const v = t * 1.46; return [u * 0.52 + 0.15 * v * v * (0.8 + 0.4 * u) + (i > 12 ? 0.05 * v : 0), 0.42 - v + 0.06 * v * v, 0.44 + 0.1 * Math.sin(v * 2) - 0.16 * u * u]; };
        return Array.from({ length: n }, (_, j) => { const of = picture(i, j === n - 1 ? 16 : Math.min(j, 15)); const [low, tip] = colours.get(of); const end = j === n - 1; return bit(end ? lathe([[0, -0.13], [0.06, -0.06], [0.05, 0.03], [0, 0.06]], 7) : ico(0.043, 1), of, { p: strand((j + 0.4) / rows), low, tip, ao: 0, vary: 0.1 }); });
      }),
      look({ turn: [5, -14, 0] }),
    ];
  },

  // It ran down the middle of the beetle first, then through the whole desert.
  'b.sunder': () => {
    const SHELL = stuff('gold', '#8c1c14', '#ff7a48', { o: { rough: 0.32 } });
    const FIRE = glow('#ff9a2c', 1.7, 0.2);
    const STONE = dyed(S.sandstone, '#8a4426', '#f0a870');
    // The way the crack takes, from the horn to the tail
    const crack = [[0.0, 0.34], [0.07, 0.2], [-0.05, 0.06], [0.08, -0.1], [-0.04, -0.26], [0.05, -0.42], [0, -0.6]];
    const half = (s) => { const edge = crack.map(([x, y]) => [x + s * 0.05, y]); const rim = path(9, (t) => { const a = Math.PI * (0.06 + 0.9 * t); return [s * (0.08 + Math.sin(a) * 0.4), -0.12 + Math.cos(a) * 0.5]; }); return s > 0 ? [...edge, ...rim.reverse()].reverse() : [...edge, ...rim.reverse()]; };
    const leg = (s, y, r, l) => at(bit(tube([[s * 0.3, 0, 0], [s * (0.3 + l * 0.6), 0.1, 0.05], [s * (0.34 + l), -0.02, 0.02], [s * (0.36 + l), -0.2, -0.06]], (t) => 0.056 - 0.022 * t, { steps: 9, sides: 6 }), S.blackgold, { low: '#6a3a1c', tip: '#e8b060' }), { p: [0, y, 0], r: [0, 0, s * r] });
    const seam = (a, k) => bit(slab([[-0.05, 0.17], [0.03, 0.06], [-0.03, 0.02], [0.05, -0.17], [-0.01, -0.03], [0.02, 0.01]].map(([x, y]) => [x * k * 1.5, y * k * 0.8]), 0.3, 0.01), FIRE, { p: [Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0.0], r: [0, 0, (-a * 180) / Math.PI] });
    return [
      // The band: eight pieces that still think they are one
      Array.from({ length: 9 }, (_, i) => { const a = 0.5 + (i / 9) * 5.95; return rough(bit(slab([[-0.14, -0.13], [0.14, -0.13], [0.185, 0.12], [-0.185, 0.12]], 0.36, 0.05), STONE, { p: [Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0], r: [0, 0, (-a * 180) / Math.PI + (i % 3) * 5 - 5], vary: 0.22 }), 0.018, i + 3); }),
      [0.83, 1.49, 2.15, 2.81, 3.47, 4.13, 4.8, 5.46].map((a, i) => seam(a, i % 3 === 1 ? 1.1 : 0.85)),
      at([
        both(() => [leg(1, 0.2, 26, 0.26), leg(1, -0.08, -4, 0.3), leg(1, -0.36, -38, 0.28)]),
        bit(ico(0.44, 2), S.ink, { p: [0, -0.1, -0.02], s: [0.95, 1.16, 0.4] }),
        bit(slab([...crack.map(([x, y]) => [x + 0.085, y]), ...crack.map(([x, y]) => [x - 0.085, y]).reverse()].reverse(), 0.12, 0.01), FIRE, { p: [0, 0, 0.13] }),
        // Two wing cases, bent up on both sides of it
        [1, -1].map((s) => at(bit(slab(half(s), 0.17, 0.07), SHELL, { vary: 0.1 }), { p: [s * 0.03, 0, 0.15], r: [0, s * 16, 0] })),
        fine(() => [1, -1].map((s) => [0.2, 0.33].map((k) => bit(tube(path(7, (t) => { const a = Math.PI * (0.16 + 0.66 * t); return [s * (0.06 + Math.sin(a) * k), -0.12 + Math.cos(a) * (k + 0.1), 0.27 - k * 0.2]; }), 0.014, { steps: 10, sides: 4 }), S.gold)))),
        // Breastplate, head, the horn that did it
        bit(slab(twice([[0, 0.62], [0.2, 0.58], [0.37, 0.42], [0.36, 0.3], [0, 0.26]]), 0.24, 0.08), SHELL, { p: [0, 0.02, 0.1], low: '#a82418', tip: '#ff9a5c' }), bit(slab(twice([[0, 0.8], [0.12, 0.78], [0.2, 0.62], [0, 0.56]]), 0.2, 0.06), S.blackgold, { p: [0, 0.02, 0.1], low: '#6a3a1c', tip: '#e8b060' }),
        bit(tube([[0, 0.74, 0.14], [0, 0.94, 0.2], [0, 1.12, 0.14], [0, 1.24, 0.02]], (t) => 0.075 * (1 - t) ** 0.7 + 0.01, { steps: 10, sides: 7 }), S.gold), both(() => bit(tube([[0.1, 0.76, 0.12], [0.24, 0.9, 0.14], [0.22, 1.02, 0.12]], (t) => 0.042 * (1 - t) + 0.01, { steps: 6, sides: 6 }), S.gold)),
        both(() => bit(ico(0.045, 1), FIRE, { p: [0.15, 0.7, 0.2] })),
      ], { p: [0, 0.98, 0.12], r: [-10, 0, 0], s: 0.9 }),
      lampAt([0, 0.9, 0.9], '#ff8a2c', 1.4, 1.2),
      look({ turn: [10, -20, 0] }),
    ];
  },
};
