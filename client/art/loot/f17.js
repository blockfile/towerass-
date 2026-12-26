/** Thirst: there is a well, there is a queue, and this is what it costs. */
import { at, bit, both, clock, lampAt, rope } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { box, circle, cyl, ico, lathe, octa, path, slab, taper, torusOf, tube, twice } from '../../src/three/forge/shapes.js';
import { S, dyed, glow } from '../../src/three/forge/stuff.js';

export default {
  // Worth one bucket. The king is still on it, apart from his face, which was worth a bucket too.
  'wa2.ring': () => {
    // Green with age between the raised parts: gold on gold is one lump at the size of a thumbnail.
    const FIELD = dyed(S.verdigris, '#0c4448', '#58c4ac');
    const LIT = dyed(S.gold, '#c0801c', '#fff0a4');
    const round = (r, n) => circle(r, n);
    return [
      bit(slab(round(1.02, 44), 0.26, 0.04, [round(0.5, 32).reverse()]), FIELD, { p: [0, 0.1, 0] }),
      at([
        bit(torusOf(0.98, 0.075, 52), LIT, { p: [0, 0, 0.1] }), bit(torusOf(0.52, 0.055, 40), LIT, { p: [0, 0, 0.12] }),
        clock(44, () => bit(box(0.06, 0.05, 0.27), LIT, { p: [0, 1.015, 0] })),
        // A crown above the hole, hair on both sides of it and a beard below
        bit(slab(twice([[0, 0.32], [0.1, 0.13], [0.24, 0.27], [0.3, 0.07], [0.47, 0.11], [0.37, -0.2], [0.2, -0.1], [0, -0.07]]), 0.16, 0.05), LIT, { p: [0, 0.6, 0.15] }), [[0, 0.63], [-0.2, 0.59], [0.2, 0.59]].map(([x, y]) => bit(octa(0.07), S.ruby, { p: [x, y, 0.25] })),
        both(() => [[0.5, 0.42, 0.68, 0.22, 0.62, 0.02], [0.62, 0.36, 0.86, 0.1, 0.72, -0.12], [0.62, 0.04, 0.78, -0.16, 0.62, -0.34]].map(([a, b, c, d, e, f]) => bit(tube([[a, b, 0.14], [c, d, 0.18], [e, f, 0.14], [e - 0.06, f + 0.05, 0.14]], (t) => 0.085 * Math.sin(Math.PI * (0.16 + 0.76 * t)), { steps: 12, sides: 7 }), LIT))),
        [-2, -1, 0, 1, 2].map((i) => bit(tube([[i * 0.13, -0.58 + 0.035 * i * i, 0.14], [i * 0.17 + 0.03, -0.72 + 0.03 * i * i, 0.18], [i * 0.1, -0.92 + 0.05 * i * i, 0.14]], (t) => 0.1 * (1 - t) ** 0.6 + 0.012, { steps: 9, sides: 6 }), LIT)),
        // A moustache, so that one knows where the face was
        both(() => bit(tube([[0.02, -0.52, 0.2], [0.2, -0.5, 0.22], [0.42, -0.42, 0.18], [0.52, -0.28, 0.16]], (t) => 0.085 * (1 - t) ** 0.5 + 0.01, { steps: 10, sides: 6 }), LIT)),
      ], { p: [0, 0.1, 0] }),
      look({ turn: [10, -24, 4] }),
    ];
  },

  // He was first in line for forty years. When it was his turn he looked into the bucket and let the next one go ahead.
  'b.parchedOne': () => {
    const ROPE = dyed(S.linen, '#a8783c', '#ffe8b4');
    const WATER = glow('#3ab4ff', 1.6, 0.35);
    const n = 12;
    const drop = (k) => bit(lathe([[0, -0.26], [0.09, -0.245], [0.17, -0.19], [0.225, -0.1], [0.235, 0.0], [0.205, 0.1], [0.15, 0.2], [0.09, 0.31], [0.04, 0.42], [0, 0.5]], 22), WATER, { s: k });
    return [
      rope(path(33, (t) => { const a = t * Math.PI * 2; return [Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0]; }), 0.1, [ROPE, dyed(ROPE, '#8a5c2c', '#e8c080')], { strands: 3, turns: 9, steps: 170 }),
      // The knot, and the bucket it was let down with
      bit(torusOf(0.17, 0.06, 16).rotateY(Math.PI / 2), ROPE, { p: [-0.12, 0.66, 0] }), bit(torusOf(0.17, 0.06, 16).rotateY(Math.PI / 2), ROPE, { p: [0.04, 0.68, 0] }),
      at([
        Array.from({ length: n }, (_, i) => at(bit(taper(0.215, 0.26, 0.78, 0.07, 0.07), i % 3 === 1 ? dyed(S.oak, '#5c3018', '#d89450') : dyed(S.oak, '#74421c', '#f0b468'), { p: [0, 0, 0.42], r: [6, 0, 0], vary: 0.18 }), { r: [0, (i * 360) / n, 0] })),
        [[-0.22, 0.42], [0.24, 0.475]].map(([y, r]) => bit(lathe([[r, -0.055], [r + 0.05, -0.05], [r + 0.055, 0.05], [r + 0.005, 0.055]], 30), dyed(S.iron, '#3c4474', '#c8d4f0'), { p: [0, y, 0] })),
        bit(cyl(0.4, 0.38, 0.06, 20), S.dark, { p: [0, -0.36, 0] }), bit(cyl(0.43, 0.4, 0.5, 20), S.ink, { p: [0, 0.1, 0] }),
        both(() => bit(cyl(0.07, 0.07, 0.1, 9).rotateZ(Math.PI / 2), S.brass, { p: [0.49, 0.3, 0] })), bit(tube([[-0.5, 0.3, 0], [-0.44, 0.52, -0.34], [0, 0.6, -0.56], [0.44, 0.52, -0.34], [0.5, 0.3, 0]], 0.038, { steps: 24, sides: 6 }), dyed(S.iron, '#3c4474', '#c8d4f0')),
        // Wet up to here, once
        bit(tube([[0.1, 0.41, 0.4], [0.05, 0.3, 0.43], [0.02, 0.38, 0.45]], 0.03, { steps: 6 }), WATER),
      ], { p: [-0.1, 1.18, 0], r: [24, 0, -58], s: 1.05 }),
      at(drop([1.15, 1.15, 1.15]), { p: [0.96, 0.52, 0.2] }), bit(ico(0.05, 1), WATER, { p: [0.93, 1.16, 0.22], s: [0.8, 1.5, 0.8] }),
      lampAt([0.9, 0.6, 0.6], '#3ab4ff', 2, 1.2),
      look({ turn: [6, -10, 0] }),
    ];
  },
};
