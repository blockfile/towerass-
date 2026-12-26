/** Where Lanterns Drown: what is still afloat. */
import { at, bit, both, dip, fine, lampAt } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { box, ico, lathe, path, seeded, sheet, slab, taper, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, glow, stuff } from '../../src/three/forge/stuff.js';
import { BOOT, SOLE } from '../parts/boots.js';
import { inside } from '../parts/helmets.js';

const PAD = stuff('cloth', '#1c6a34', '#7ad05a', { o: { inner: '#b0ff70', innerPower: 0.14 } });
const LOTUS = stuff('cloth', '#d83c7c', '#ffd8e8', { o: { inner: '#ff9ac0', innerPower: 0.16 } });

export default {
  // The hat went down with its owner. This came up in the same place and fits as well.
  'f9.helmet': () => {
    // A round leaf with its slit, the edge turned up
    const pad = (r0, r1, lift, of, o) => bit(sheet((u, v) => { const a = 0.16 + u * (Math.PI * 2 - 0.32); const r = r0 + (r1 - r0) * v; const wave = 0.05 * Math.sin(a * 5) * v * v; return [Math.sin(a + 0.7) * r, 0.34 * (1 - (r / 1.12) ** 1.7) + 0.2 * Math.max(0, r - 0.92) / 0.2 + lift + wave, Math.cos(a + 0.7) * r]; }, 44, 7), of, o);
    const petal = (l, w) => slab([[-w * 0.4, 0], [w * 0.4, 0], [w, l * 0.45], [w * 0.7, l * 0.8], [0, l], [-w * 0.7, l * 0.8], [-w, l * 0.45]], 0.05, 0.018);
    return [
      pad(0, 1.12, 0, PAD, { vary: 0.12 }), pad(0, 1.1, -0.04, dyed(PAD, '#5a1c3c', '#a83c5c')),
      // Ribs, from the middle outwards
      fine(() => Array.from({ length: 13 }, (_, i) => { const a = 1.1 + i * 0.44; return bit(tube([0.2, 0.6, 1.0].map((r) => [Math.sin(a) * r, 0.34 * (1 - (r / 1.12) ** 1.7) + 0.2 * Math.max(0, r - 0.92) / 0.2 + 0.015, Math.cos(a) * r]), (t) => 0.02 - 0.01 * t, { steps: 7, sides: 4 }), PAD, { low: '#a8e070', tip: '#d8ff9a' }); })),
      // The flower stands where another hat has a feather.
      at([
        [[9, 0.44, 0.15, 62], [7, 0.44, 0.14, 38], [5, 0.38, 0.11, 16]].map(([n, l, w, open], j) => Array.from({ length: n }, (_, i) => at(bit(petal(l, w), LOTUS, { r: [open, 0, 0], ao: 0.1, vary: 0.08 }), { p: [0, 0.02 + j * 0.03, 0], r: [0, (i * 360) / n + j * 24, 0] }))),
        bit(ico(0.1, 1), S.yellow, { p: [0, 0.16, 0], low: '#ffa81c', tip: '#fff48a' }),
      ], { p: [0.12, 0.33, 0.06], r: [8, 0, -8], s: 1.22 }),
      // Water that has not found the way down yet
      [[-0.56, 0.62, 0.08], [-0.72, 0.28, 0.055], [0.3, 0.86, 0.06]].map(([x, z, r]) => bit(ico(r, 2), S.aqua, { p: [x, 0.34 * (1 - (Math.hypot(x, z) / 1.12) ** 1.7) + 0.04, z], s: [1, 0.6, 1], low: '#7ae0ff', tip: '#ffffff' })),
      at(inside({ k: 0.98 }), { p: [0, -0.2, 0] }),
      // Its stem goes under the chin and comes back with a bud.
      bit(tube([[-0.5, 0, 0.12], [-0.46, -0.44, 0.3], [-0.1, -0.76, 0.42], [0.36, -0.66, 0.4], [0.58, -0.3, 0.3], [0.86, -0.36, 0.3], [0.98, -0.6, 0.3]], 0.05, { steps: 30, sides: 7 }), S.leaf), bit(lathe([[0.04, 0], [0.11, 0.08], [0.1, 0.2], [0, 0.36]], 7), LOTUS, { p: [0.98, -0.56, 0.3], r: [0, 0, 188] }),
      look({ turn: [30, 10, -7] }),
    ];
  },

  // Somebody measured how deep it was, and wrote it down wrong. The mark on the boots shows by how much.
  'f9.boots': () => {
    const WET = '#0e4c58';
    const stilt = (seed) => {
      const rand = seeded(seed);
      const weed = (p, r) => bit(ico(r, 1), S.moss, { p, s: [1.2, 0.5, 1.2], low: '#5a9a2c', tip: '#c8f060' });
      return [
        dip([BOOT.laced({ of: dyed(S.tan, '#a8501c', '#ffb468'), lace: S.linen, tongue: S.redhide }), SOLE.flat({ of: S.hide })], WET, 0.3, 0.16),
        // Step, wedge and post in one piece of ash
        bit(box(0.56, 0.13, 0.94), S.pale, { p: [0.02, -0.14, 0.2], low: '#c08a50', tip: '#fff0c0' }), bit(slab([[-0.36, 0], [0.24, 0], [0.18, -0.5], [0.04, -0.5]], 0.16, 0.03), S.pale, { p: [0.04, -0.2, 0.24], r: [0, 90, 0], low: '#a87038', tip: '#f0d090' }),
        dip(bit(taper(0.19, 0.24, 2.1, 0.17, 0.22), S.pale, { p: [-0.27, -0.42, 0.02], low: '#c08a50', tip: '#fff0c0' }), WET, 0.24, 0.1),
        bit(taper(0.27, 0.2, 0.2, 0.25, 0.19), S.iron, { p: [-0.27, -1.44, 0.02] }),
        [-1.04, -0.66].map((y) => bit(box(0.25, 0.08, 0.23), S.red, { p: [-0.27, y, 0.02], low: '#a01830', tip: '#ff5a5a' })),
        // Straps hold shin and post together.
        [0.6].map((y) => bit(torusOf(0.24, 0.05, 20).rotateX(Math.PI / 2), S.redhide, { p: [-0.07, y, -0.02], s: [1.45, 1, 1.12], low: '#a01830', tip: '#ff6a5a' })),
        // The line where the water stood
        Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.28; return weed([Math.sin(a) * 0.235, 0.2 + rand() * 0.04, Math.cos(a) * 0.42 + 0.17], 0.055 + rand() * 0.025); }), weed([-0.3, 0.2, 0.13], 0.075), weed([-0.37, 0.18, 0], 0.07),
      ];
    };
    return pair(stilt(3), stilt(6), { pose: [{ p: [-0.42, 0, 0.3], r: [12, -56, 6] }, { p: [0.5, 0.26, -0.3], r: [12, -44, -10] }] });
  },

  // It goes ahead over the black water, always as far as one can still see it. It is made of the map that you had with you.
  'b.lastLantern': () => {
    const CHART = stuff('cloth', '#e8c080', '#fffbec', { o: { bump: 0.15, inner: '#ffc060', innerPower: 0.34 } });
    const hull = (s, k = 1) => (u, v) => { const q = 2 * u - 1; return [q * (0.6 + 0.5 * v), -0.42 + v * (0.52 + 0.34 * q * q), s * k * (0.1 + 0.3 * v) * (1 - Math.abs(q) ** 1.8)]; };
    const side = hull(1, 1);
    const mark = (u, v, r, of, s = [1, 1, 0.4]) => { const [x, y, z] = side(u, v); return bit(ico(r, 1), of, { p: [x, y, z + 0.02], s }); };
    return [
      // The two walls, the fold round their edge, the peak in the middle
      dip([bit(sheet(hull(1), 14, 5), CHART, { vary: 0.07 }), bit(sheet(hull(-1), 14, 5), CHART, { low: '#a87038', tip: '#ffd890', vary: 0.07 })], '#6c9cd0', -0.3, -0.5),
      [1, -1].map((s) => bit(sheet((u, v) => { const [x, y, z] = hull(s, 1.02)(u, 0.72 + 0.28 * v); return [x, y + 0.012, z + s * 0.014]; }, 14, 1), CHART, { low: '#fff0c8', tip: '#ffffff' })),
      bit(slab([[-0.62, -0.1], [0.62, -0.1], [0, 0.98]], 0.035, 0.01), CHART, { p: [0, 0, -0.1], low: '#ffcf80', tip: '#ffe9b8' }), bit(tube([[0, -0.1, -0.075], [0, 0.96, -0.08]], 0.012, { steps: 3, sides: 4 }), CHART, { low: '#a87038', tip: '#d8a868' }),
      // Coast, route, and the place it does not mention
      bit(tube(path(16, (t) => { const [x, y, z] = side(0.1 + t * 0.34, 0.3 + 0.16 * Math.sin(t * 9) + t * 0.16); return [x, y, z + 0.012]; }), 0.016, { steps: 26, sides: 4 }), S.sapphire, { low: '#3c7ac0', tip: '#6ab4e8' }),
      Array.from({ length: 8 }, (_, i) => mark(0.42 + i * 0.05, 0.26 + 0.3 * Math.sin(i * 0.42), 0.032, S.red, [1.5, 0.9, 0.5])),
      [38, -38].map((r) => { const [x, y, z] = side(0.86, 0.42); return bit(box(0.17, 0.045, 0.03), S.red, { p: [x, y, z + 0.03], r: [0, 40, r] }); }),
      // Whoever carried it last looks out of it.
      at([
        bit(lathe([[0, -0.3], [0.2, -0.24], [0.29, -0.04], [0.25, 0.16], [0.13, 0.38], [0.05, 0.58], [0, 0.74]], 12), glow('#ffb22e', 1.5, 0.08)), bit(lathe([[0, -0.24], [0.14, -0.16], [0.2, 0], [0.14, 0.16], [0.03, 0.34], [0, 0.4]], 10), glow('#fff2b0', 1.9, 0.35), { p: [0, -0.02, 0.13], s: [1, 1, 0.9] }),
        both(() => bit(ico(0.036, 1), S.ink, { p: [0.075, 0.03, 0.31], s: [0.85, 1.5, 0.6] })), bit(ico(0.03, 1), S.ink, { p: [0, -0.07, 0.315], s: [1.1, 0.9, 0.6] }),
        bit(tube([[0.1, 0.36, 0], [0.24, 0.52, 0], [0.2, 0.68, 0]], (t) => 0.06 * (1 - t), { steps: 6, sides: 6 }), glow('#ffb22e', 1.5, 0.08)),
      ], { p: [0, 0.32, 0.12], s: 1.08 }),
      lampAt([0, 0.5, 0.5], '#ffb43a', 3.2, 1.7), lampAt([0, 0.4, -0.4], '#ffb43a', 1.6, 1.2), lampAt([-0.5, 0.1, 1.3], '#ffe8c0', 1.8, 1.8),
      look({ turn: [14, -24, 5], keyPower: 3.6 }),
    ];
  },
};
