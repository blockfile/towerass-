/** The Glass Furnace: glass before it has decided what to be, and what one wears near it. */
import { around, at, bit, both, fine, lampAt, links, rough, snap } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { cone, cyl, ico, lathe, loft, path, seeded, slab, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, glow, stuff } from '../../src/three/forge/stuff.js';
import { skin } from '../parts/boots.js';
import { GLOVE } from '../parts/gloves.js';

const HOT = glow('#ff7a1c', 1.5, 0.25);

export default {
  // It travelled three deserts in straw and never got a scratch. Take the hint and leave the straw in.
  'f16.armor': () => {
    const GREEN = stuff('jewel', '#0a6a58', '#7affd4', { o: { innerPower: 0.5, rough: 0.12 } });
    const CANE = stuff('wood', '#a8641c', '#ffe0a0');
    const STRAW = stuff('wood', '#c08a28', '#fff0a8');
    const rand = seeded(5);
    const belly = (y) => 0.64 + 0.16 * Math.sin(Math.PI * Math.min(1, (y + 1.0) / 1.5));
    const deep = (bits) => at(bits, { s: [1, 1, 0.8] });
    return [
      deep([
        bit(lathe([[0.6, -0.95], [0.76, -0.6], [0.8, -0.2], [0.79, 0.1], [0.7, 0.36], [0.5, 0.56], [0.32, 0.66], [0.27, 0.76], [0.27, 0.88], [0.35, 0.9], [0.36, 1.0], [0.26, 1.01], [0.24, 0.9]], 34), GREEN),
        bit(cyl(0.24, 0.24, 0.02, 18), S.ink, { p: [0, 0.97, 0] }),
        // The basket: rows that go in front of one stake and behind the next
        Array.from({ length: 10 }, (_, j) => { const y = -0.94 + j * 0.095; return bit(tube(path(73, (t) => { const a = t * Math.PI * 2; const r = belly(y) + 0.035 + 0.03 * Math.sin(a * 12 + j * Math.PI); return [Math.sin(a) * r, y, Math.cos(a) * r]; }).slice(0, -1), 0.054, { closed: true, steps: 144, sides: 5 }), CANE, { vary: 0.16, ao: 0.1 }); }),
        around(24, (i) => { const r = belly(-0.02) + 0.04; return [bit(tube([[0, -0.1, r], [0, 0.04, r + 0.03], [0, 0.17 + 0.05 * (i % 2), r - 0.02]], 0.03, { steps: 5, sides: 5 }), CANE)]; }),
        bit(torusOf(belly(0) + 0.045, 0.06, 40).rotateX(Math.PI / 2), CANE, { p: [0, 0.01, 0] }), bit(torusOf(belly(-1) + 0.05, 0.075, 40).rotateX(Math.PI / 2), CANE, { p: [0, -0.98, 0] }),
      ]),
      // Sleeves of the same basket, and what it was packed in
      both(() => at([
        bit(ico(0.31, 2), CANE, { p: [-0.02, 0.0, 0], s: [1, 0.82, 1], vary: 0.18 }), bit(torusOf(0.3, 0.05, 24).rotateX(Math.PI / 2), S.redhide, { p: [0, -0.06, 0] }),
        bit(cyl(0.24, 0.24, 0.6, 14), dyed(CANE, '#7c4a18', '#c89048'), { p: [0, -0.3, 0] }),
        Array.from({ length: 7 }, (_, j) => bit(tube(path(33, (t) => { const a = t * Math.PI * 2; const r = 0.27 + 0.024 * Math.sin(a * 6 + j * Math.PI); return [Math.sin(a) * r, 0.02 - j * 0.092, Math.cos(a) * r]; }).slice(0, -1), 0.052, { closed: true, steps: 64, sides: 5 }), CANE, { vary: 0.16, ao: 0.1 })),
        bit(torusOf(0.29, 0.065, 24).rotateX(Math.PI / 2), CANE, { p: [0, -0.63, 0] }),
        Array.from({ length: 30 }, () => { const [a, k] = [rand() * 360, 0.04 + rand() * 0.19]; return at(bit(cone(0.034, 0.3 + rand() * 0.24, 4), STRAW, { p: [k, -0.76, 0], r: [0, 0, 180 + k * 130] }), { r: [0, a, 0] }); }),
      ], { p: [0.7, 0.3, 0.04], r: [0, 0, 33], s: 1.04 })),
      lampAt([0, 0.4, 0.2], '#8affdc', 1.6, 1.2),
      look({ turn: [10, -14, 0] }),
    ];
  },

  // Everybody who works here has a second pair. The first pair is still where they left it.
  'f16.boots': () => {
    const HIDE = stuff('leather', '#34406e', '#a4bcf0');
    const boot = () => [
      skin([[-0.1, 0.2, 0.46, 0.2], [0, 0.23, 0.5, 0.2], [0.08, 0.215, 0.47, 0.2]], S.oak),
      skin([[0.02, 0.19, 0.43, 0.2], [0.09, 0.21, 0.45, 0.2], [0.2, 0.205, 0.42, 0.17], [0.31, 0.18, 0.31, 0.07], [0.44, 0.165, 0.23, 0], [0.62, 0.175, 0.21, -0.02], [0.95, 0.215, 0.235, -0.02], [1.2, 0.235, 0.25, 0]], HIDE),
      // Folded down over the instep, so that sparks run off
      bit(slab([[-0.17, 0.12], [0.17, 0.12], [0.24, -0.2], [0, -0.3], [-0.24, -0.2]], 0.06, 0.02), S.tan, { p: [0, 0.4, 0.31], r: [-44, 0, 0] }), bit(ico(0.21, 2), S.brass, { p: [0, 0.11, 0.48], s: [1.04, 0.74, 0.94] }),
      bit(lathe([[0.21, 1.1], [0.29, 1.1], [0.3, 1.34], [0.24, 1.36], [0.21, 1.3]], 18), S.tan, { s: [1, 1, 1.06] }), bit(cyl(0.22, 0.22, 0.02, 16), S.ink, { p: [0, 1.33, 0] }), [0.62, 0.86].map((y) => [bit(torusOf(0.2 + (y - 0.62) * 0.1, 0.035, 18).rotateX(Math.PI / 2), S.redhide, { p: [0, y, -0.02], s: [1, 1, 1.12] }), bit(ico(0.05), S.brass, { p: [0.21, y, 0.07] })]),
    ];
    const pool = (k, y, of) => bit(loft([[y, k], [y + 0.05, k * 0.96], [y + 0.07, k * 0.8]].map(([h, q]) => path(25, (t) => { const a = t * Math.PI * 2; const r = q * (1 + 0.13 * Math.sin(a * 3 + 0.6) + 0.07 * Math.sin(a * 5)); return [Math.cos(a) * r * 0.86, h, Math.sin(a) * r]; }).slice(0, -1))), of);
    /** From the sole it does not want to let go of */
    const thread = (x0, z0, y0, x1, z1, r) => bit(tube([[x0, y0, z0], [x0 * 0.7 + x1 * 0.3, y0 * 0.62, z0 * 0.7 + z1 * 0.3], [x0 * 0.3 + x1 * 0.7, y0 * 0.3, z0 * 0.3 + z1 * 0.7], [x1, -0.08, z1]], (t) => r * (0.4 + 1.6 * Math.abs(2 * t - 1) ** 3), { steps: 14, sides: 7 }), HOT);
    return [
      at([pool(1.05, -0.2, glow('#d83408', 0.9, 0)), pool(0.85, -0.17, HOT)], { p: [0.05, 0, 0.05], s: [0.9, 1, 1.2] }),
      at(boot(), { p: [-0.1, -0.08, -0.72], r: [0, 6, 0] }),
      at(boot(), { p: [0.2, 0.5, 0.42], r: [20, 4, 0] }),
      // From the toe, the ball and the heel
      [[0.22, 0.98, 0.2, 0.2, 0.86, 0.06], [0.1, 0.78, 0.26, 0.02, 0.72, 0.055], [0.32, 0.72, 0.28, 0.38, 0.6, 0.06], [0.2, 0.46, 0.4, 0.2, 0.42, 0.065], [0.28, 0.24, 0.48, 0.34, 0.2, 0.055]].map((q) => thread(...q)),
      // What has set on the first boot
      bit(tube([[-0.36, -0.12, -0.3], [-0.28, 0.02, -0.06], [-0.08, 0.05, 0.02], [0.12, 0.0, -0.06], [0.16, -0.12, -0.3]], 0.07, { steps: 12, sides: 7 }), HOT),
      lampAt([0.2, 0.05, 0.7], '#ff7a1c', 2.0, 1.2),
      look({ turn: [14, 58, 0] }),
    ];
  },

  // The neck went well until somebody opened the door. He made four hundred more, all perfect. Nobody bought one.
  'f16.necklace': () => {
    const CLEAR = stuff('jewel', '#7c9ce0', '#ffffff', { o: { innerPower: 0.4, rough: 0.1 } });
    const BLUSH = stuff('jewel', '#d84c88', '#ffd4ec', { o: { innerPower: 0.5, rough: 0.1 } });
    const EMBER = glow('#ff8a24', 1.7, 0.35);
    const feather = (x, y, z, long, r, of) => bit(lathe([[0, 0], [0.09, 0.08], [0.115, long * 0.4], [0.06, long * 0.85], [0, long]], 10), of, { p: [x, y, z], r: [0, 0, r], s: [1, 1, 0.6] });
    // Up, round itself once, and on as if nothing had happened
    const neck = [[-0.4, -0.72, 0.02], [-0.66, -0.5, 0.02], [-0.6, -0.2, 0.08], [-0.28, -0.12, 0.14], [-0.22, -0.36, 0.1], [-0.48, -0.46, -0.08], [-0.76, -0.26, -0.08], [-0.72, 0.08, 0.0], [-0.52, 0.26, 0.02], [-0.66, 0.42, 0.02], [-0.84, 0.36, 0.02]];
    return [
      links([[-0.86, 1.36, -0.1], [-0.48, 0.92, -0.05], [0.04, 0.5, 0], [0.12, 0.12, 0.02]].map(([x, y, z]) => [x + 0.14, y, z]), S.gold, { link: 0.19, thick: 0.045 }), links([[1.12, 1.36, -0.1], [0.82, 0.92, -0.05], [0.38, 0.5, 0], [0.24, 0.12, 0.02]], S.gold, { link: 0.19, thick: 0.045 }), bit(torusOf(0.11, 0.04, 14), S.gold, { p: [0.2, -0.04, 0.02], r: [0, 40, 0] }),
      // Body, tail, wing
      bit(ico(0.44, 2), CLEAR, { p: [0.12, -0.78, 0], s: [1.35, 0.82, 0.86] }), bit(lathe([[0, 0], [0.2, 0.06], [0.16, 0.26], [0, 0.56]], 12), CLEAR, { p: [0.52, -0.7, 0], r: [0, 0, -52] }),
      [[-0.06, -0.72, 0.3, 0.92, -64, BLUSH], [-0.02, -0.6, 0.32, 0.86, -48, CLEAR], [0.04, -0.5, 0.3, 0.7, -30, BLUSH]].map((f) => feather(...f)),
      bit(tube(neck, (t) => 0.135 - 0.06 * t, { steps: 60, sides: 9 }), CLEAR),
      // The knot has not cooled yet.
      bit(tube(neck.slice(2, 7), (t) => 0.128 - 0.02 * t, { steps: 40, sides: 9 }), EMBER),
      bit(ico(0.125, 1), CLEAR, { p: [-0.82, 0.37, 0.02], s: [1.25, 0.95, 0.9] }), bit(cone(0.07, 0.28, 7), S.coral, { p: [-1.04, 0.31, 0.02], r: [0, 0, 104] }), bit(ico(0.05, 1), S.ink, { p: [-0.92, 0.38, 0.07] }), bit(ico(0.032, 1), S.ink, { p: [-0.82, 0.41, 0.13] }),
      lampAt([-0.45, -0.3, 0.5], '#ff8a24', 1.2, 0.8), lampAt([0.2, -0.8, 0.1], '#ffe0f4', 1.4, 0.9),
      look({ turn: [6, 8, 0] }),
    ];
  },

  // He had it, he really had it. Then he turned round to show somebody.
  'b.glasswright': () => {
    const PAD = stuff('cloth', '#9a4a14', '#ffc070', { o: { bump: 0.5 } });
    const SKY = stuff('jewel', '#1450c8', '#9ce4ff', { o: { innerPower: 0.6, rough: 0.12 } });
    const CLOUD = stuff('cloth', '#b8c8f4', '#ffffff', { o: { bump: 0.3 } });
    const cloud = (a, y, r, k) => at([[0, 0, 0.13], [0.15, -0.02, 0.1], [-0.15, -0.02, 0.09], [0.05, 0.07, 0.1]].map(([x, h, q]) => bit(ico(q, 1), CLOUD, { p: [x, h, r], s: [1.15, 0.8, 0.4] })), { r: [-y, a, 0], s: k });
    const shard = (x, y, z, r, k, of = SKY) => bit(slab([[-0.16, -0.08], [0.05, -0.2], [0.18, 0.06], [-0.02, 0.2]], 0.05, 0.016), of, { p: [x, y, z], r, s: k });
    const mitt = () => [
      GLOVE.mitten({ of: PAD }),
      // Quilted, scorched at the tips
      fine(() => [0.2, 0.4, 0.6].map((y) => [-1, 1].map((s) => bit(tube([[-0.26, y - s * 0.1, -s * 0.0 - 0.14], [0, y, -0.175], [0.26, y + s * 0.1, -0.14]], 0.014, { steps: 8, sides: 4 }), S.oak)))),
      bit(lathe([[0.17, -0.02], [0.25, -0.08], [0.36, -0.5], [0.4, -0.54], [0.3, -0.56]], 20), dyed(S.redhide, '#7c1420', '#f0564c')), bit(torusOf(0.375, 0.05, 22).rotateX(Math.PI / 2), S.linen, { p: [0, -0.53, 0] }), bit(torusOf(0.19, 0.045, 18).rotateX(Math.PI / 2), S.brass, { p: [0, -0.02, 0] }),
      bit(torusOf(0.09, 0.028, 12), S.leather, { p: [-0.36, -0.62, 0] }),
    ];
    return [
      both(() => at(at(mitt(), { r: [0, -46, 0], s: 1.42 }), { p: [0.98, -0.62, 0.06], r: [-6, 0, 12] })),
      // A day of it, with the lower half gone
      at([snap([bit(ico(0.72, 4), SKY, { ao: 0 })], -0.22, { jag: 0.3, wide: 0.72, seed: 6, above: true }), cloud(-24, 6, 0.72, 1), cloud(34, 26, 0.72, 0.86), cloud(6, 44, 0.72, 0.74), bit(ico(0.12, 1), glow('#ffd84a', 1.8, 0.4), { p: [0.3, 0.16, 0.66] })], { p: [0, 0.66, 0], r: [-8, 0, -8], s: 1.12 }),
      shard(-0.16, -0.2, 0.2, [20, 30, 10], 1.1), shard(0.22, -0.42, 0.24, [-30, 20, 70], 0.95), shard(-0.02, -0.7, 0.3, [10, -34, 130], 1.05), shard(0.14, -1.06, 0.2, [40, 10, 30], 0.8), shard(-0.26, -0.98, 0.16, [-20, 40, 200], 0.7), at(cloud(0, 0, 0.0, 0.5), { p: [-0.02, -0.7, 0.34] }),
      lampAt([0.1, 0.5, 0.9], '#aee8ff', 1.4, 1.2),
      look({ turn: [6, 0, 0] }),
    ];
  },
};
