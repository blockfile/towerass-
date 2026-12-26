/** Colossus Court: the crew that raised stones, and the watch that looked at them. */
import { at, bit, both, clock, lampAt, rope, rough, under, warp } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { box, circle, cyl, dodeca, ico, path, slab, taper, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, glow } from '../../src/three/forge/stuff.js';
import { SKIRT, TORSO } from '../parts/armor.js';
import { BOOT, SOLE } from '../parts/boots.js';
import { CHARM } from '../parts/charms.js';
import { CUFF, GLOVE } from '../parts/gloves.js';

export default {
  // The winch went down with the crane. Its wheel, pawl and crank were bolted to the glove, so that the hand could go on.
  'en2.gloves': () => [
    GLOVE.gauntlet({ of: S.iron, under: S.leather, pose: 'grip' }),
    CUFF.strapped({ of: S.leather, strap: S.hide, n: 2 }),
    at([
      bit(slab(circle(0.27, 20), 0.12, 0.03), S.brass),
      ...clock(11, () => bit(taper(0.1, 0.06, 0.12, 0.12, 0.1), S.brass, { p: [0, 0.31, 0] })),
      bit(cyl(0.1, 0.12, 0.16, 10).rotateX(Math.PI / 2), S.steel, { p: [0, 0, 0.06] }),
      // Crank with a wooden knob
      bit(slab([[-0.06, -0.05], [0.5, -0.045], [0.5, 0.045], [-0.06, 0.05]], 0.06, 0.02), S.steel, { p: [0, 0, 0.17], r: [0, 0, 32] }),
      bit(cyl(0.07, 0.085, 0.26, 9).rotateX(Math.PI / 2), S.oak, { p: [0.41, 0.26, 0.32] }), bit(ico(0.09, 1), S.oak, { p: [0.41, 0.26, 0.44] }),
    ], { p: [0, 0.16, -0.24], r: [0, 180, 0] }),
    rope([[0.05, -0.12, -0.32], [-0.26, -0.08, -0.3], [-0.42, -0.4, -0.2], [-0.36, -0.86, -0.1]], 0.036, S.linen, { turns: 9, steps: 40 }),
    look({ turn: [14, 206, 20] }),
  ],

  // Nailed for the cobbles of the court: the whole night they said that somebody was awake. A lamp hangs at the heel.
  'en2.boots': () => [
    ...pair([BOOT.laced({ of: S.blackhide, lace: S.linen, tongue: S.redhide }), SOLE.hobnails({ of: S.hide, nail: S.bright }), sock()], undefined, { pose: [{ p: [-0.22, 0, 0.3], r: [16, -70, 0] }, { p: [0.36, 0.2, -0.3], r: [16, -62, 24] }] }),
    at([CHARM.lantern({ of: S.brass, light: glow('#ffb43a', 1.8, 0.25) }), bit(torusOf(0.11, 0.03, 12), S.iron, { p: [0, 0.6, 0] })], { p: [0.86, 0.24, 0.34], s: 0.72, r: [6, 0, -6] }),
    bit(tube(path(6, (t) => [0.2 + t * 0.66, 0.62 + 0.08 * Math.sin(t * 3), 0.32]), 0.028, { steps: 10 }), S.iron),
  ],

  // Every grave has its stones, the wall is finished, the crew went home. This one still hangs in the sling.
  'f4.artifact': () => {
    const [w, h, d] = [0.62, 0.42, 0.4];
    const chalk = (x, y, r, l) => bit(box(0.055, l, 0.02), S.salt, { p: [x, y, d + 0.02], r: [0, 0, r], low: '#f0e8e0', tip: '#ffffff' });
    const over = [0, 1.02, 0];
    return [
      rough(bit(slab([[-w, -h], [w * 0.92, -h * 1.04], [w * 1.04, h * 0.7], [w * 0.8, h], [-w * 0.94, h * 1.06], [-w * 1.05, 0]], d * 2, 0.09), dyed(S.stone, '#4c5270', '#d8dcec'), { vary: 0.24 }), 0.035, 7),
      // Counted: four and none across them.
      [-0.3, -0.13, 0.04, 0.21].map((x, i) => chalk(x, -0.02 + (i % 2) * 0.03, 6 - i * 4, 0.42)),
      // Slings under both ends, up to one ring
      both(() => [
        rope([[0.4, -h - 0.05, d + 0.05], [0.41, 0, d + 0.08], [0.38, h + 0.05, d + 0.03], [0.2, 0.78, d * 0.45], over], 0.045, S.honey, { turns: 7, steps: 44 }),
        rope([[0.4, h + 0.06, -d], [0.2, 0.8, -d * 0.4], over], 0.045, S.honey, { turns: 4, steps: 20 }),
        rope([[0.4, -h - 0.06, d + 0.03], [0.4, -h - 0.09, 0], [0.4, -h - 0.06, -d]], 0.045, S.honey, { turns: 4, steps: 20 }),
      ]),
      bit(torusOf(0.13, 0.045, 14), S.brass, { p: [0, 1.06, 0], r: [0, 30, 0] }),
      // The hook of the crane that is not there any more
      bit(tube([[0.0, 1.86, 0], [0, 1.62, 0], [0.2, 1.48, 0], [0.24, 1.22, 0], [0.04, 1.06, 0], [-0.2, 1.14, 0], [-0.24, 1.32, 0]], (t) => 0.085 - 0.06 * t ** 3, { steps: 26, sides: 8 }), S.iron, { low: '#4a4e70', tip: '#c8d0e8' }),
      bit(taper(0.24, 0.28, 0.2, 0.2, 0.24), S.red, { p: [0, 1.84, 0] }),
      look({ turn: [10, -30, 7] }),
    ];
  },

  // The one that stood in its chest. The name is worn off; the straps are new.
  'b.colossus': () => {
    const STONE = dyed(S.stone, '#465070', '#dce2f0');
    const arch = (k, y = 0) => [[-0.62 * k, -0.95 * k + y], [0.62 * k, -0.95 * k + y], ...path(13, (t) => [Math.cos(Math.PI * t) * 0.62 * k, (0.32 + Math.sin(Math.PI * t) * 0.6) * k + y])];
    const rock = (p, r, seed, of = STONE) => rough(bit(dodeca(r), of, { p, r: [seed * 40, seed * 65, 0], s: [1.15, 0.86, 1], vary: 0.2 }), r * 0.12, seed);
    const front = 0.44;
    return [
      // Who wears it: a dark coat and two broad straps
      TORSO.jerkin({ of: S.redhide, lace: S.linen }),
      at([
        rough(under(bit(slab(arch(1), 0.26, 0.05), STONE, { vary: 0.16 }), [[-0.8, 2], [0.3, 2], [0.34, 0.62], [0.46, 0.7], [0.52, 0.3], [0.9, 0.2]]), 0.012, 3),
        bit(slab(arch(0.82, 0.0), 0.04, 0.02, [arch(0.76, 0.0).reverse()]), dyed(S.slate, '#2c3048', '#6a7090'), { p: [0, -0.02, 0.13] }),
        // A cross that burns as it did in the chest of the colossus
        bit(slab([[-0.05, 0.42], [0.05, 0.42], [0.05, 0.24], [0.21, 0.24], [0.21, 0.14], [0.05, 0.14], [0.06, -0.16], [0, -0.26], [-0.06, -0.16], [-0.05, 0.14], [-0.21, 0.14], [-0.21, 0.24], [-0.05, 0.24]], 0.05, 0.015), glow('#ff8a3c', 1.6, 0.1), { p: [0, 0.16, 0.14] }), lampAt([0, 0.2, 0.4], '#ff8a3c', 0.5),
        // What was written there
        [[-0.36, 0.7], [-0.48, 0.5], [-0.6, 0.62]].map(([y, l], i) => [0, 1, 2].map((k) => bit(box(l * [0.3, 0.42, 0.2][(k + i) % 3], 0.045, 0.03), S.slate, { p: [-l * 0.36 + k * l * 0.36, y, 0.13] }))),
        // Moss climbs from the foot.
        [[-0.52, -0.84, 0.16], [-0.3, -0.92, 0.13], [-0.06, -0.94, 0.1], [0.5, -0.88, 0.15], [0.3, -0.95, 0.1], [-0.6, -0.6, 0.1], [-0.5, 0.62, 0.12], [-0.36, 0.78, 0.1]].map(([x, y, r], i) => rough(bit(ico(r, 1), S.moss, { p: [x, y, 0.1], s: [1.2, 0.7, 0.8] }), 0.03, i + 1)),
      ], { p: [0, 0, front], r: [-3, 0, 0] }),
      both(() => bit(tube([[0.42, 0.5, front + 0.12], [0.44, 0.74, 0.3], [0.4, 0.78, 0.02], [0.4, 0.5, -0.3]], 0.05, { steps: 14, squash: 2.4 }), S.leather)),
      SKIRT.belt({ of: S.leather, buckle: S.brass, y: -0.2 }).map((b) => warp(b, (v) => { v.z *= 1.5; v.x *= 1.12; if (v.z > 0) v.z += 0.17; })),
      // Two stones of the cairn stayed on the shoulders.
      rock([0.7, 0.52, 0.2], 0.34, 2), rock([-0.66, 0.56, 0.4], 0.32, 5), rock([0.74, 0.12, 0.24], 0.22, 3, dyed(S.slate, '#38406a', '#98a4cc')), rock([-0.72, 0.18, 0.44], 0.21, 7, dyed(S.slate, '#38406a', '#98a4cc')),
      look({ turn: [4, -20, 2] }),
    ];
  },
};
/** The grey sock that looks out at the top. */
function sock() {
  return [0, 1, 2].map((i) => bit(torusOf(0.185 - i * 0.006, 0.06, 16).rotateX(Math.PI / 2), i % 2 ? S.red : S.wool, { p: [0, 0.8 + i * 0.09, -0.03], s: [1, 1, 1.06], r: [i % 2 ? 6 : -5, 0, 4] }));
}
