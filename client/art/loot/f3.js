/** The Sunken Barracks: what the sergeant wore, and what he called with. */
import { at, bit, both, dip, fine, rope, rough, speckle } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { box, cyl, ico, lathe, path, slab, taper, torusOf } from '../../src/three/forge/shapes.js';
import { S, dyed } from '../../src/three/forge/stuff.js';
import { inside, seamAt, shell } from '../parts/helmets.js';

export default {
  // Three blasts: up. Two: beds. One, very long: the water is coming. The pea is still in it.
  'en2.necklace': () => [
    // Drum and mouthpiece in one outline, as they are cast
    bit(slab([[-1.0, 0.36], [-1.0, 0.1], [-0.42, 0.06], ...path(15, (t) => { const a = Math.PI * 1.06 + t * Math.PI * 1.44; return [Math.cos(a) * 0.42, -0.06 + Math.sin(a) * 0.42]; }), [-0.12, 0.36], [-0.2, 0.18], [-0.34, 0.2], [-0.34, 0.36]], 0.42, 0.06), S.bright, { low: '#6c7cb0', tip: '#ffffff' }),
    bit(cyl(0.31, 0.31, 0.05, 20).rotateX(Math.PI / 2), S.brass, { p: [0, -0.06, 0.2] }), bit(torusOf(0.31, 0.04, 22), S.bright, { p: [0, -0.06, 0.22] }),
    fine(() => [[-0.12, 0.05], [0, 0.05], [0.12, 0.05]].map(([x, y], i) => at(bit(slab([[-0.13, -0.05], [0, 0.03], [0.13, -0.05], [0.13, 0.02], [0, 0.1], [-0.13, 0.02]], 0.03, 0.01), S.redhide), { p: [0, -0.2 + i * 0.12, 0.235] }))),
    // The pea looks out of the slot.
    bit(ico(0.13, 1), S.red, { p: [-0.21, 0.25, 0] }),
    bit(box(0.09, 0.32, 0.46), S.brass, { p: [-0.92, 0.23, 0] }),
    bit(torusOf(0.12, 0.042, 12), S.steel, { p: [0.4, 0.3, 0], r: [0, 40, 0] }),
    // Lanyard, plaited in the colours of the company
    rope([[0.44, 0.38, 0], [0.7, 0.62, -0.06], [0.72, 1.06, -0.1], [0.36, 1.4, -0.12], [-0.14, 1.36, -0.12], [-0.46, 1.02, -0.12], [-0.3, 0.66, -0.1], [0.06, 0.64, -0.02], [0.24, 0.92, 0.06], [0.06, 1.18, 0.08], [-0.42, 1.24, 0.04], [-0.86, 1.02, 0]], 0.058, [S.red, S.linen], { strands: 4, turns: 15, steps: 90 }),
    bit(ico(0.12, 1), S.brass, { p: [-0.9, 1.0, 0] }), bit(slab([[-0.05, 0], [0.05, 0], [0.1, -0.34], [0.02, -0.26], [-0.1, -0.34]], 0.08, 0.02), S.red, { p: [-0.92, 0.98, 0], r: [0, 0, -14] }),
    look({ turn: [12, -26, -4] }),
  ],

  // Forty hang on their hooks. He is still looking for the one who has not answered, and does not think of himself.
  'b.sergeantVane': () => {
    const IRON = dyed(S.iron, '#3a4468', '#c4cce0');
    const wet = (bits) => dip(speckle(bits, '#7ac0a8', 0.05, 3), '#2f8a7c', -0.1, -0.75);
    const hair = (i, n) => { const a = Math.PI * (0.02 + (0.96 * i) / (n - 1)); const h = 0.44 - 0.05 * ((i * 5) % 4) - (i === 7 || i === 8 ? 0.24 : 0); return bit(taper(0.09, 0.125, h, 0.12, 0.2), i % 2 ? S.red : dyed(S.red, '#3c0416', '#a81c34'), { p: [Math.cos(a) * (0.72 + h / 2), 0.12 + Math.sin(a) * (0.82 + h / 2), -0.04], r: [0, 0, (a * 180) / Math.PI - 90], ao: 0.4 }); };
    return [
      wet(shell([[0.66, 0.16], [0.6, 0.32], [0.5, 0.54], [0.34, 0.7], [0.16, 0.79], [0, 0.82]], 0.01, IRON)),
      wet(shell([[0.86, -0.6], [0.7, -0.44], [0.65, -0.06], [0.66, 0.18]], 124, IRON)),
      // Brow with two bars, and cheeks that nearly close
      seamAt((t) => [-1.7 + 3.4 * t, 0.1 + 0.14 * Math.cos((t - 0.5) * 4), 0.68], 0.06, S.brass, 28, 1.5),
      both(() => wet(at(bit(slab([[-0.16, 0.12], [0.18, 0.12], [0.24, -0.2], [0.16, -0.3], [0.2, -0.52], [0.06, -0.78], [-0.14, -0.5]], 0.09, 0.03), IRON), { p: [0.42, -0.02, 0.48], r: [0, 42, 0] }))),
      both(() => bit(ico(0.07, 1), S.brass, { p: [0.62, 0.02, 0.32] })),
      at(inside({ eyes: '#8fd8ff', k: 1.06 }), { p: [0, -0.05, 0.04] }),
      // The crest stands across: that is how a sergeant is told from behind and from in front.
      bit(slab([...path(19, (t) => [Math.cos(Math.PI * t) * 0.74, 0.1 + Math.sin(Math.PI * t) * 0.84]), ...path(19, (t) => [-Math.cos(Math.PI * t) * 0.6, 0.1 + Math.sin(Math.PI * t) * 0.7])], 0.2, 0.03), S.brass, { p: [0, 0, -0.04] }),
      rough(Array.from({ length: 27 }, (_, i) => hair(i, 27)), 0.022, 6),
      // The roll, scratched into the brow band: eight times five
      fine(() => Array.from({ length: 7 }, (_, i) => bit(box(0.022, 0.13, 0.02), S.ink, { p: [Math.sin((i - 3) * 0.13) * 0.65, 0.42, Math.cos((i - 3) * 0.13) * 0.57], r: [-28, (i - 3) * 7, 0] }))),
      // Barnacles, since the night the water came
      [[-0.5, -0.34, 0.52, 0.09], [-0.36, -0.46, 0.6, 0.065], [0.56, 0.3, 0.34, 0.08], [0.66, 0.18, 0.24, 0.06]].map(([x, y, z, r]) => at([bit(lathe([[r * 1.3, 0], [r * 0.7, r * 1.2], [r * 0.4, r * 1.1]], 7), S.shell)], { p: [x, y, z], r: [60, x * 60, 0] })),
      look({ turn: [6, 24, -3] }),
    ];
  },
};
