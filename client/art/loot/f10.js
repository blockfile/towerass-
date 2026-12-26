/** Heart of the Eldergrove: what lives in the oldest tree, and what ran past it. */
import { at, bit, both, fine, links } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { cone, cyl, ico, lathe, loft, oval, seeded, slab, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, stuff } from '../../src/three/forge/stuff.js';

const STRAW = stuff('wood', '#a8641c', '#ffd878');
const HONEY = dyed(S.amber, '#d8780c', '#ffd23c');
const FOOT = stuff('fur', '#a87c54', '#fff4e0');

/** A bee as fat as a thumb, looking to +Y. */
const bee = () => [
  bit(ico(0.1, 1), S.yellow, { p: [0, 0.02, 0.06], s: [1, 0.8, 1], low: '#f0a010', tip: '#ffe85a' }), bit(ico(0.105, 1), S.ink, { p: [0, -0.06, 0.06], s: [1, 0.42, 1.02] }), bit(ico(0.1, 1), S.yellow, { p: [0, -0.12, 0.06], s: [0.95, 0.6, 0.95], low: '#f0a010', tip: '#ffe85a' }), bit(ico(0.08, 1), S.ink, { p: [0, -0.19, 0.06], s: [0.9, 0.6, 0.9] }), bit(ico(0.07, 1), S.ink, { p: [0, 0.12, 0.06] }),
  both(() => bit(slab([[0, 0], [0.07, 0.04], [0.14, 0.0], [0.14, -0.07], [0.05, -0.07]], 0.02, 0.006), S.diamond, { p: [0.03, 0.02, 0.14], r: [0, 24, -14], low: '#c8e4ff', tip: '#ffffff' })),
];

export default {
  // The bees were asked. They said that nobody had ever thanked them for the honey, and yes.
  'f10.gloves': () => {
    // A basket hive is one rope of straw, wound from the door to the top.
    const skep = (rows, r, thick) => rows.map(([k, y], i) => bit(torusOf(k * r, thick, 24).rotateX(Math.PI / 2), STRAW, { p: [0, y, 0], ao: 0, low: i % 2 ? '#c07a24' : '#d89434', tip: i % 2 ? '#ffd070' : '#ffe9a0', vary: 0.16 }));
    const fist = (bees) => [
      bit(lathe([[0.36, 0.06], [0.44, 0.3], [0.4, 0.58], [0.26, 0.8], [0, 0.88]], 18), STRAW, { low: '#8a4c14', tip: '#c88430' }),
      skep([[0.86, 0.08], [0.97, 0.21], [1, 0.34], [0.97, 0.47], [0.87, 0.6], [0.7, 0.72], [0.46, 0.82], [0.2, 0.89]], 0.42, 0.075),
      // The thumb has a small one of its own.
      at([bit(lathe([[0.14, 0], [0.15, 0.2], [0, 0.36]], 12), STRAW, { low: '#8a4c14', tip: '#c88430' }), skep([[1, 0.02], [1.05, 0.12], [0.95, 0.22], [0.66, 0.31], [0.24, 0.37]], 0.145, 0.058)], { p: [0.38, 0.2, 0.1], r: [10, 0, -38], s: 1.1 }),
      // Door, landing board, and what runs out of it
      bit(cyl(0.12, 0.12, 0.05, 14).rotateX(Math.PI / 2), S.ink, { p: [-0.02, 0.34, 0.475], s: [1, 1.15, 1] }), bit(torusOf(0.135, 0.035, 16), S.oak, { p: [-0.02, 0.34, 0.49], s: [1, 1.15, 1] }),
      [[-0.09, 0.2, 0.3], [0.0, 0.2, 0.46], [0.08, 0.2, 0.22]].map(([x, y, l]) => bit(tube([[x, y + 0.06, 0.49], [x, y - l * 0.4, 0.53], [x * 1.1, y - l, 0.46]], (t) => 0.045 + 0.028 * t ** 3, { steps: 8, sides: 7 }), HONEY)),
      // Bound to the wrist like a boxer’s glove
      bit(lathe([[0.31, -0.52], [0.27, -0.3], [0.25, -0.05], [0.33, 0.05]], 16), S.redhide, { low: '#8c1424', tip: '#f4604c' }), bit(torusOf(0.31, 0.05, 20).rotateX(Math.PI / 2), S.linen, { p: [0, -0.51, 0] }),
      fine(() => [0, 1, 2].map((i) => both(() => bit(tube([[-0.09, -0.12 - i * 0.12, 0.27 + i * 0.01], [0, -0.16 - i * 0.12, 0.3 + i * 0.01], [0.09, -0.2 - i * 0.12, 0.27 + i * 0.01]], 0.02, { steps: 4, sides: 5 }), S.linen)))),
      bees.map(([p, r, s]) => at(bee(), { p, r, s })),
    ];
    return pair(
      fist([[[0.2, 0.64, 0.36], [-34, 26, 34], 1.35], [[-0.3, 0.52, 0.34], [-16, -40, -30], 1.2]]),
      fist([[[-0.16, 0.72, 0.3], [-50, -20, 40], 1.3], [[0.3, 0.44, 0.34], [-10, 42, -20], 1.15]]),
      { pose: [{ p: [0.4, -0.34, 0.3], r: [10, 6, 14] }, { p: [-0.46, 0.08, -0.3], r: [10, 14, 24] }] },
    );
  },

  // It did not help the hare. Three leaves on the clover, too.
  'fo2.artifact': () => {
    const rand = seeded(5);
    const toe = (x, z, k) => [bit(ico(0.12 * k, 1), FOOT, { p: [x, -0.84, z], s: [0.85, 1.35, 1] }), bit(tube([[x, -0.92, z], [x, -1.04, z + 0.02], [x, -1.13, z + 0.08]], (t) => 0.036 * (1 - t) + 0.008, { steps: 5, sides: 6 }), S.horn, { low: '#5a3a3c', tip: '#a07a70' })];
    const heart = [[0, 0.02], [0.1, 0.12], [0.17, 0.25], [0.15, 0.35], [0.06, 0.37], [0, 0.31], [-0.06, 0.37], [-0.15, 0.35], [-0.17, 0.25], [-0.1, 0.12]];
    return [
      // Long, narrow at the ankle, broad at the toes
      bit(loft([[0.42, 0.15, 0.14, 0], [0.2, 0.17, 0.16, 0], [-0.1, 0.2, 0.18, 0.01], [-0.42, 0.25, 0.19, 0.03], [-0.68, 0.27, 0.18, 0.05], [-0.84, 0.22, 0.14, 0.05]].map(([y, w, d, z]) => oval(w, d, 16, 0.95).map(([x, , q]) => [x, y, q + z]))), FOOT),
      toe(-0.2, 0.05, 0.92), toe(-0.07, 0.07, 1.05), toe(0.07, 0.07, 1.05), toe(0.2, 0.05, 0.92),
      Array.from({ length: 70 }, () => { const [y, a] = [0.34 - rand() * 1.04, rand() * Math.PI * 2]; const w = 0.16 + 0.1 * Math.min(1, Math.max(0, 0.3 - y)); return bit(cone(0.05, 0.22, 5), FOOT, { p: [Math.sin(a) * w, y, Math.cos(a) * w * 0.72 + 0.03], r: [165 * Math.cos(a) * 0.98, 0, -168 * Math.sin(a) * 0.9], ao: 0, vary: 0.16 }); }),
      // A plaster, afterwards
      bit(slab([[-0.17, 0.06], [0.17, 0.06], [0.2, 0], [0.17, -0.06], [-0.17, -0.06], [-0.2, 0]], 0.05, 0.015), S.linen, { p: [0.03, -0.46, 0.255], r: [4, 0, 26], low: '#f0a878', tip: '#ffd4b0' }), bit(slab([[-0.05, 0.05], [0.05, 0.05], [0.05, -0.05], [-0.05, -0.05]], 0.06, 0.01), S.linen, { p: [0.03, -0.46, 0.262], r: [4, 0, 26] }),
      // Set in brass by somebody who believed in it
      bit(lathe([[0.19, 0.24], [0.225, 0.28], [0.21, 0.46], [0.15, 0.6], [0.06, 0.66], [0, 0.67]], 14), S.gold), bit(torusOf(0.215, 0.035, 20).rotateX(Math.PI / 2), S.gold, { p: [0, 0.3, 0] }), fine(() => Array.from({ length: 7 }, (_, i) => bit(ico(0.03), S.emerald, { p: [Math.sin((i - 3) * 0.5) * 0.215, 0.4, Math.cos((i - 3) * 0.5) * 0.215] }))),
      bit(torusOf(0.09, 0.035, 14), S.gold, { p: [0, 0.74, 0] }),
      links([[0.02, 0.86, 0], [0.16, 1.1, 0], [0.44, 1.18, 0], [0.66, 0.98, 0], [0.7, 0.72, 0]], S.gold, { link: 0.17, thick: 0.042 }),
      at([0, 1, 2].map((i) => [bit(slab(heart, 0.07, 0.025), S.leaf, { r: [0, 0, i * 120], low: '#1c8a3c', tip: '#8af06a' }), bit(tube([[0, 0.05, 0.045], [0, 0.24, 0.045]], 0.013, { steps: 2, sides: 4 }), S.leaf, { r: [0, 0, i * 120], low: '#b8f090', tip: '#e8ffc0' })]).concat([bit(tube([[0, 0, 0], [0.03, -0.24, 0], [0.12, -0.42, 0]], 0.026, { steps: 5, sides: 5 }), S.leaf), bit(ico(0.045), S.gold, { p: [0, 0, 0.04] })]), { p: [0.7, 0.26, 0.04], r: [0, 0, 22], s: 1.1 }),
      look({ turn: [6, -14, -24] }),
    ];
  },
};
