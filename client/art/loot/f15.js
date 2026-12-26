/** Marrow Dunes: digging, and what digs from below. */
import { at, bit, both, lampAt, mirror, rough } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { cone, cyl, ico, path, slab, taper, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, glow, stuff } from '../../src/three/forge/stuff.js';
import { onBody, wrapped } from '../parts/armor.js';
import { CUFF, onBones, palm } from '../parts/gloves.js';

const SAND = stuff('stone', '#b8702c', '#ffe09c', { o: { bump: 0.5 } });

export default {
  // For digging yourself out. They come in one size, and that size has never yet been large enough.
  'f15.gloves': () => {
    const HIDE = dyed(S.tan, '#7c4420', '#f0b468');
    const BLADE = [[-0.155, 0.0], [-0.165, 0.2], [-0.13, 0.33], [0, 0.44], [0.13, 0.33], [0.165, 0.2], [0.155, 0.0]].reverse();
    const h = palm(HIDE, { pose: 'open', fat: 1.3, spread: 1.7 });
    return [
      h,
      onBones(h, (l, w) => [
        bit(cyl(w * 1.3, w * 1.12, l * 0.7, 9), S.brass, { p: [0, l * 0.28, 0] }),
        // A blade, hollowed a little, with a step for a very small foot
        bit(slab(BLADE, 0.05, 0.02), dyed(S.bright, '#8c9cc8', '#ffffff'), { p: [0, l * 0.62, -0.01], ao: 0.05 }),
        bit(tube([[0, 0, 0], [0, 0.2, 0]], (t) => 0.05 - 0.035 * t, { steps: 3 }), S.steel, { p: [0, l * 0.62, -0.035] }),
        rough([bit(slab([[-0.13, 0.27], [-0.03, 0.22], [0.05, 0.29], [0.15, 0.2], [0.13, 0.33], [0, 0.43], [-0.13, 0.33]].reverse(), 0.09, 0.035), SAND, { p: [0, l * 0.62, -0.01], vary: 0.2 })], 0.008, 2),
      ], { joints: [2] }),
      // Straps to every blade
      onBones(h, (l, w) => bit(torusOf(w * 1.12, 0.028, 10).rotateX(Math.PI / 2), S.redhide, { p: [0, l * 0.5, 0] }), { joints: [0] }),
      bit(slab([[-0.2, 0.14], [0.2, 0.14], [0.17, -0.18], [-0.17, -0.18]], 0.07, 0.03), S.redhide, { p: [0, 0.24, -0.15] }), [[-0.12, 0.31], [0.12, 0.31], [0.1, 0.14], [-0.1, 0.14]].map(([x, y]) => bit(ico(0.032), S.brass, { p: [x, y, -0.2] })),
      CUFF.roped({ of: S.linen, under: HIDE }),
      look({ turn: [12, 196, 10] }),
    ];
  },

  // It gave the wyrm its shape. None of it was the wyrm’s, and some of it was still in use.
  'b.marrowwyrm': () => {
    const kinds = [dyed(S.bone, '#a07848', '#fff6dc'), dyed(S.bone, '#8a5430', '#f0c488'), dyed(S.bone, '#7c86a0', '#f0f8ff'), dyed(S.horn, '#4a2c34', '#c89878')];
    /** From the spine round to the chest: height, how thick, how far off, where it ends, which animal. */
    const rib = (y, r, out, end, kind, drop = 0.16) => { const way = path(9, (t) => { const a = 2.7 + (end - 2.7) * t; return onBody(y + 0.1 * Math.sin(Math.PI * t) - drop * t * t, a, out + 0.05 * Math.sin(Math.PI * t)); }); return [bit(tube(way, (t) => r * (0.82 + 0.3 * Math.sin(t * 2.6)) * (t > 0.97 ? 0.7 : 1), { steps: 22, sides: 7, squash: 1.25 }), kinds[kind], { vary: 0.1, ao: 0.25 }), bit(ico(r * 1.12, 1), kinds[kind], { p: way.at(-1), s: [1, 1.15, 0.8] })]; };
    /** Too large for this animal: it leaves the body and ends in the air. */
    const stray = (from, over, tip, r, kind) => bit(tube([from, over, tip], (t) => r * (1 - t) ** 0.45 + 0.01, { steps: 14, sides: 8 }), kinds[kind]);
    return [
      wrapped([[-0.92, -0.03], [-0.6, -0.03], [-0.3, -0.03]], dyed(S.leather, '#4a1810', '#b8582c'), { vary: 0.2 }),
      // The marrow is still warm.
      wrapped([[-0.32, -0.03], [-0.1, -0.02], [0.2, -0.02], [0.44, -0.03], [0.58, -0.04]], glow('#ff7418', 1.25, 0)),
      rib(0.46, 0.06, 0.04, 0.26, 0), rib(0.2, 0.09, 0.06, 0.22, 1), rib(-0.06, 0.055, 0.05, 0.2, 2), rib(-0.28, 0.08, 0.05, 0.28, 0), rib(-0.54, 0.05, 0.06, 0.6, 3),
      [[0.46, 0.085, 0.04, -0.28, 2], [0.17, 0.055, 0.05, -0.22, 0], [-0.04, 0.09, 0.06, -0.24, 0], [-0.32, 0.05, 0.05, -0.28, 1], [-0.52, 0.075, 0.06, -0.54, 2]].map(([y, r, out, end, kind]) => mirror(rib(y, r, out, -end, kind))),
      // A breastbone made of other people’s backs
      [0.42, 0.22, 0.02, -0.18, -0.38].map((y, i) => at([bit(taper(0.2, 0.25, 0.15, 0.14, 0.17), kinds[i % 3], { vary: 0.14 }), both(() => bit(cone(0.05, 0.16, 5), kinds[i % 3], { p: [0.15, 0, 0], r: [0, 0, -100] }))], { p: onBody(y, 0, 0.11), r: [0, 0, i % 2 ? 7 : -6], s: 1 - i * 0.04 })),
      stray([0.5, 0.5, -0.1], [1.0, 0.86, 0.1], [1.02, 0.2, 0.5], 0.12, 0), stray([0.55, 0.42, 0.0], [1.0, 0.42, 0.2], [0.94, -0.12, 0.5], 0.095, 1), stray([0.5, 0.52, -0.25], [0.82, 1.0, -0.1], [1.2, 0.86, 0.1], 0.08, 2),
      stray([-0.5, 0.5, -0.1], [-0.92, 0.94, 0.1], [-1.06, 0.36, 0.5], 0.1, 1), stray([-0.55, 0.4, 0.0], [-1.06, 0.4, 0.2], [-0.94, -0.26, 0.46], 0.125, 0),
      // What is left of a tail
      [[-0.56, 0.9], [-0.74, 0.76], [-0.9, 0.62]].map(([y, k], i) => at([bit(taper(0.18, 0.24, 0.15, 0.13, 0.16), kinds[(i + 1) % 3], { vary: 0.14 }), both(() => bit(cone(0.05, 0.16, 5), kinds[(i + 1) % 3], { p: [0.15, 0, 0], r: [0, 0, -100] }))], { p: onBody(y, 0.03 * i, 0.1), r: [0, 0, i % 2 ? 9 : -8], s: k })),
      bit(cyl(0.2, 0.26, 0.03, 16), S.ink, { p: [0, 0.6, 0], s: [1, 1, 0.7] }), bit(torusOf(0.27, 0.05, 20).rotateX(Math.PI / 2), kinds[1], { p: [0, 0.6, 0], s: [1, 1, 0.72] }),
      lampAt([0, 0.1, 0.9], '#ff8a2c', 1.1, 0.9),
      look({ turn: [6, -16, 0] }),
    ];
  },
};
