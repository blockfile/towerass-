/** The Threshold: rings and gloves of a gate that has nobody left to open it. */
import { at, bit, links } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { box, cyl, slab, torusOf } from '../../src/three/forge/shapes.js';
import { S } from '../../src/three/forge/stuff.js';
import { hoop } from '../parts/rings.js';

export default {
  // A gaoler's ring for a hundred keys. All of them are gone; the tag still says which door.
  'en2.ring': () => [
    hoop((t) => 0.095 + 0.02 * Math.sin(t * 3), S.iron, { from: 0.03, to: 1.05, z: (t) => (t - 0.5) * 0.14 }),
    // The clasp that shut it.
    bit(cyl(0.12, 0.12, 0.26, 9).rotateZ(Math.PI / 2), S.brass, { p: [0.06, 0.61, 0] }),
    links([[0.5, -0.4, 0.04], [0.56, -0.62, 0.06], [0.52, -0.78, 0.06]], S.steel, { link: 0.17, thick: 0.04 }),
    at([
      bit(slab([[-0.2, 0.16], [0, 0.3], [0.2, 0.16], [0.2, -0.4], [-0.2, -0.4]], 0.08, 0.025, [[[-0.05, 0.16], [0, 0.11], [0.05, 0.16], [0, 0.21]]]), S.brass),
      ...[0.02, -0.12, -0.26].map((y, i) => bit(box(0.24 - i * 0.05, 0.045, 0.03), S.ink, { p: [-i * 0.02, y, 0.04] })),
    ], { p: [0.5, -1.02, 0.08], r: [0, -10, 12] }),
    at(bit(torusOf(0.1, 0.035, 12), S.steel), { p: [-0.42, -0.5, 0.02], r: [0, 60, 40] }),
    look({ turn: [12, -26, 4] }),
  ],
};
