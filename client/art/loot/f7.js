/** The Whispering Mile. */
import { at, bit, both } from '../../src/three/forge/bits.js';
import { pair } from '../../src/three/forge/frame.js';
import { cone, cyl, ico, loft, oval, slab } from '../../src/three/forge/shapes.js';
import { S, glow, stuff } from '../../src/three/forge/stuff.js';
import { skin } from '../parts/boots.js';

const BACK = stuff('cloth', '#56709c', '#cfe4f8', { o: { grain: [3, 14, 3], bump: 0.4 } });
const PALE = stuff('cloth', '#c8b8a8', '#fffaf0', { o: { grain: [3, 14, 3], bump: 0.4 } });

/** A wolf with room for a foot. `open`: how far its jaw hangs, in degrees. Sole at y = 0, nose at +Z. */
function wolf(open) {
  const along = (rows) => loft(rows.map(([z, w, h, y]) => oval(w, h, 12, 0.85).map(([x, , v]) => [x, y + v, z])));
  return [
    // Heel, shin, and the ruff one steps through
    skin([[0, 0.19, 0.34, -0.02], [0.08, 0.23, 0.37, -0.02], [0.3, 0.23, 0.31, -0.04], [0.55, 0.22, 0.26, -0.1], [0.78, 0.25, 0.28, -0.13], [1, 0.31, 0.33, -0.14]], BACK),
    [[0.98, 0.34, 0.42, 150], [1.1, 0.29, 0.34, 36]].map(([y, far, h, lean], k) => Array.from({ length: 12 }, (_, i) => at(bit(cone(0.16, h, 5), PALE, { p: [0, 0, far], r: [lean, 0, 0], ao: 0, tip: '#ffffff' }), { p: [0, y, -0.14], r: [0, i * 30 + k * 15, 0] }))),
    bit(cyl(0.31, 0.31, 0.05, 14), S.red, { p: [0, 1.11, -0.14] }), bit(cyl(0.24, 0.24, 0.03, 14), S.ink, { p: [0, 1.14, -0.14] }),
    // Skull and muzzle: dark above, pale below
    bit(along([[-0.12, 0.2, 0.2, 0.4], [0.06, 0.3, 0.26, 0.42], [0.24, 0.28, 0.23, 0.42], [0.4, 0.18, 0.15, 0.4], [0.68, 0.135, 0.115, 0.36], [0.9, 0.11, 0.09, 0.35], [0.96, 0.06, 0.05, 0.35]]), BACK, { vary: 0.12 }),
    bit(along([[0.12, 0.305, 0.12, 0.31], [0.36, 0.2, 0.09, 0.3], [0.7, 0.145, 0.07, 0.295], [0.92, 0.11, 0.05, 0.3]]), PALE),
    bit(ico(0.105, 1), S.ink, { p: [0, 0.42, 0.95], s: [1.15, 0.9, 0.9], low: '#1a1024', tip: '#6a5a80' }),
    // The jaw
    at([
      bit(along([[-0.12, 0.2, 0.1, 0], [0.24, 0.16, 0.075, 0.01], [0.6, 0.11, 0.055, 0.03], [0.72, 0.06, 0.03, 0.05]]), PALE),
      bit(slab([[-0.1, -0.02], [0.1, -0.02], [0.1, 0.6], [0, 0.74], [-0.1, 0.6]], 0.06, 0.02), S.red, { p: [0, 0.1, 0.1], r: [86, 0, 0], low: '#d02848', tip: '#ff8296' }),
      both(() => bit(cone(0.045, 0.2, 5), S.ivory, { p: [0.085, 0.14, 0.62], ao: 0 })),
    ], { p: [0, 0.1, 0.16], r: [open, 0, 0] }),
    bit(along([[0.08, 0.2, 0.08, 0.2], [0.5, 0.12, 0.04, 0.24], [0.8, 0.09, 0.03, 0.255]]), S.red, { low: '#5a0820', tip: '#a01c38' }),
    both(() => [
      [[0.84, 0.25, 0.05], [0.64, 0.13, 0.04], [0.48, 0.13, 0.04]].map(([z, h, w], i) => bit(cone(w, h, 5), S.ivory, { p: [0.09 + i * 0.022, 0.26 - h / 2 + 0.02, z], r: [180, 0, 0], ao: 0 })),
      // Eyes under a frown
      bit(ico(0.085, 1), S.ink, { p: [0.2, 0.5, 0.31], s: [0.7, 0.9, 1.2] }), bit(ico(0.06, 1), glow('#ffb42a', 1.8, 0.15), { p: [0.225, 0.49, 0.335], s: [0.8, 0.9, 1.1] }),
      bit(slab([[-0.16, -0.01], [0.12, 0.07], [0.15, 0.0], [-0.15, -0.08]], 0.12, 0.025), BACK, { p: [0.2, 0.585, 0.31], r: [0, 62, 16], low: '#3c4a78', tip: '#7c92c0' }),
      // Ears that hear it coming back
      at([bit(slab([[-0.16, 0], [0.16, 0], [0.12, 0.28], [0, 0.56], [-0.12, 0.28]], 0.1, 0.035), BACK), bit(slab([[-0.09, 0.02], [0.09, 0.02], [0.065, 0.25], [0, 0.42], [-0.065, 0.25]], 0.11, 0.02), S.rosy, { p: [0, 0, 0.015], low: '#c05a70', tip: '#ffb8b8' })], { p: [0.18, 0.58, 0.12], r: [-6, 48, -14] }),
      // Cheeks
      [0, 1, 2].map((i) => bit(cone(0.1, 0.3, 5), PALE, { p: [0.27, 0.42 - i * 0.12, 0.06 - i * 0.02], r: [-60 - i * 12, 0, -140], ao: 0 })),
    ]),
  ];
}

export default {
  // It ate whoever came down the mile and called with their voices afterwards. The last thing it ate was a foot, and then it was over:
  // one of the two listens, the other still howls.
  'b.howlback': () => pair(wolf(8), at(wolf(32), { r: [-30, 0, 0] }), { pose: [{ p: [-0.26, 0, 0.44], r: [16, -54, 0] }, { p: [0.36, 0.66, -0.4], r: [16, 54, 0] }] }),
};
