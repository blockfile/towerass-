/** The Salt Tribunal: what a court wears whose judges, benches and sentences are salt. */
import * as THREE from 'three';
import { around, at, bit, both, fine, lampAt, links, rope, rough } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { box, cone, cyl, ico, lathe, loft, octa, oval, sheet, slab, taper, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, glow, stuff } from '../../src/three/forge/stuff.js';
import { skin } from '../parts/boots.js';
import { palm } from '../parts/gloves.js';
import { hoop } from '../parts/rings.js';

const SALT = stuff('stone', '#c8848c', '#fff2ea', { o: { bump: 0.35 } });
const ROBE = stuff('cloth', '#6a0a20', '#ea3a48');
const LACE = stuff('cloth', '#b0a0b4', '#ffffff');
/** Salt grows in cubes. */
const cubes = (list, of = SALT) => list.map(([x, y, z, k, r]) => bit(taper(k, k * 0.94, k, k, k * 0.94), of, { p: [x, y, z], r: [r, r * 1.7, r * 0.6], vary: 0.14 }));

export default {
  // From the witness table. The holes are for speaking, and they are the right size for being taken with a grain of it.
  'f14.helmet': () => {
    const LID = stuff('steel', '#7c4a26', '#ffd890');
    const PANE = stuff('glass', '#5a9cc0', '#c8ecff', { clear: true });
    /** A hole in the lid: how far out, how high, which way it looks. */
    const hole = (r, y, tilt) => at(bit(cyl(0.075, 0.075, 0.04, 12), S.ink, { ao: 0 }), { p: [0, y, r], r: [tilt, 0, 0] });
    return [
      // What is left of the evidence: up to the nose
      rough([bit(lathe([[0, -0.92], [0.62, -0.92], [0.63, -0.62], [0.58, -0.44], [0.4, -0.37], [0, -0.34]], 20), SALT, { vary: 0.16 })], 0.03, 3),
      bit(ico(0.52, 2), S.ink, { p: [0, -0.04, -0.02], s: [1, 1.05, 1] }), both(() => [bit(ico(0.15, 2), glow('#ffd45c', 1.7, 0.3), { p: [0.2, 0.0, 0.46], s: [1, 1.1, 0.5] }), bit(ico(0.066, 1), S.ink, { p: [0.18, -0.03, 0.56], s: [1, 1.25, 0.4], ao: 0 })]),
      // Glass, cut in ten
      bit(lathe([[0.76, -0.98], [0.75, -0.6], [0.64, 0.3]], 10), PANE, { r: [0, 18, 0] }),
      Array.from({ length: 10 }, (_, i) => at(bit(tube([[0, -0.98, 0.76], [0, -0.6, 0.752], [0, 0.3, 0.642]], 0.018, { steps: 8, sides: 4 }), dyed(S.diamond, '#a8d8f0', '#ffffff')), { r: [0, i * 36 + 18, 0] })),
      bit(lathe([[0.7, -1.08], [0.83, -1.06], [0.84, -0.94], [0.76, -0.9]], 10), dyed(S.diamond, '#7cb8d8', '#f4fcff')),
      // The lid, with its thread and its holes
      bit(lathe([[0.7, 0.24], [0.74, 0.27], [0.74, 0.44], [0.69, 0.48], [0.66, 0.66], [0.53, 0.86], [0.3, 1.0], [0, 1.05]], 34), LID),
      around(26, () => bit(cyl(0.022, 0.022, 0.15, 5), LID, { p: [0, 0.355, 0.75] })),
      bit(torusOf(0.71, 0.035, 34).rotateX(Math.PI / 2), LID, { p: [0, 0.5, 0] }),
      hole(0, 1.05, 0), around(6, () => hole(0.3, 1.0, 20), 20), around(11, () => hole(0.57, 0.81, 48), 8),
      // It has just been used.
      cubes([[0.96, -1.02, 0.3, 0.12, 12], [0.86, -1.04, 0.56, 0.08, 40], [-0.94, -1.04, 0.4, 0.1, 25]]),
      lampAt([0, 0.02, 0.8], '#ffc85a', 1.2, 0.7),
      look({ turn: [14, 12, -9] }),
    ];
  },

  // Eleven years for salting the soup twice. The ball was made of the soup.
  'f14.boots': () => {
    const shoe = (iron) => [
      skin([[-0.09, 0.2, 0.46, 0.2], [0, 0.23, 0.49, 0.2], [0.06, 0.21, 0.47, 0.2]], S.dark),
      skin([[0, 0.19, 0.43, 0.2], [0.09, 0.215, 0.46, 0.21], [0.2, 0.21, 0.43, 0.17], [0.31, 0.18, 0.32, 0.07], [0.44, 0.165, 0.22, 0], [0.72, 0.19, 0.21, -0.02]], dyed(S.tan, '#6a3a20', '#e0a060')),
      bit(ico(0.2, 2), dyed(S.tan, '#8a5024', '#f8c484'), { p: [0, 0.12, 0.48], s: [1.04, 0.72, 0.9] }),
      [0, 1, 2].map((i) => bit(tube([[-0.11, 0.33 + i * 0.1, 0.36 - i * 0.07], [0, 0.38 + i * 0.1, 0.38 - i * 0.07], [0.11, 0.35 + i * 0.1, 0.35 - i * 0.07]], 0.026, { steps: 5, sides: 5 }), S.linen)),
      // The trousers of the house
      Array.from({ length: 5 }, (_, i) => bit(loft([[0.7 + i * 0.15, 0.25 + i * 0.008], [0.72 + i * 0.15, 0.27 + i * 0.008], [0.84 + i * 0.15, 0.275 + i * 0.008], [0.86 + i * 0.15, 0.255 + i * 0.008]].map(([y, w]) => oval(w, w * 1.05, 16, 1).map(([x, , z]) => [x + 0.018 * Math.sin(z * 14 + i), y, z]))), i % 2 ? dyed(S.linen, '#b8a48c', '#fff8ea') : dyed(S.blue, '#1c2860', '#4c68b8'))),
      bit(cyl(0.24, 0.24, 0.02, 16), S.ink, { p: [0, 1.455, 0] }),
      iron && [bit(lathe([[0.2, 0.42], [0.275, 0.42], [0.285, 0.6], [0.2, 0.6]], 18), dyed(S.iron, '#3c4470', '#c0cce8')), bit(torusOf(0.1, 0.035, 12), dyed(S.iron, '#3c4470', '#c0cce8'), { p: [0.1, 0.48, 0.34], r: [0, 20, 0] }), bit(box(0.13, 0.22, 0.12), S.brass, { p: [-0.24, 0.51, 0.13], r: [0, -60, 0] })],
    ];
    return [
      at(shoe(true), { p: [-0.36, 0, 0.1], r: [0, -14, 0] }), at(shoe(false), { p: [0.4, 0, -0.34], r: [0, 24, 0] }),
      links([[-0.22, 0.42, 0.5], [-0.12, 0.12, 0.82], [0.2, 0.0, 1.06], [0.52, 0.16, 1.02], [0.72, 0.5, 0.86]], dyed(S.iron, '#4a5480', '#dce6fa'), { link: 0.23, thick: 0.05 }),
      // Salt, and a cap with an eye in it
      at([rough([bit(ico(0.52, 2), SALT, { vary: 0.2 })], 0.022, 7), bit(lathe([[0.2, 0.46], [0.18, 0.53], [0.08, 0.57], [0, 0.57]], 14), dyed(S.iron, '#3c4470', '#c0cce8')), bit(torusOf(0.09, 0.035, 12), dyed(S.iron, '#4a5480', '#dce6fa'), { p: [0, 0.6, 0] }), cubes([[0.4, 0.28, 0.2, 0.2, 20], [-0.3, 0.12, 0.42, 0.15, 50], [0.18, -0.2, 0.47, 0.17, 35], [0.02, 0.2, 0.5, 0.1, 10]])], { p: [0.9, 0.42, 0.76], r: [6, 0, -14], s: 1.08 }),
      look({ turn: [16, 20, 0] }),
    ];
  },

  // On the left, the law. On the right, eleven coins. It has never once been wrong about the coins.
  'f14.ring': () => {
    const SILVER = dyed(S.silver, '#5468a8', '#f4f9ff');
    const PAN = dyed(S.brass, '#9a5c20', '#ffd880');
    const pan = (x, y, load) => at([
      both(() => bit(tube([[0.44, 0.06, 0.06], [0, 0.66, 0]], 0.026, { steps: 2, sides: 5 }), SILVER)), bit(tube([[0, 0.06, -0.42], [0, 0.66, 0]], 0.026, { steps: 2, sides: 5 }), SILVER),
      bit(lathe([[0, -0.21], [0.24, -0.16], [0.44, 0.0], [0.49, 0.06], [0.44, 0.06], [0.22, -0.08], [0, -0.12]], 22), PAN), bit(torusOf(0.47, 0.04, 26).rotateX(Math.PI / 2), PAN, { p: [0, 0.06, 0] }),
      at(load, { s: 1.24 }),
    ], { p: [x, y, 0.2] });
    const coin = (x, y, z, r) => bit(cyl(0.125, 0.125, 0.05, 14), S.gold, { p: [x, y, z], r, vary: 0.16 });
    return [
      hoop((t) => 0.13 + 0.05 * Math.cos(t * Math.PI * 2), SILVER, { squash: 1 }),
      bit(lathe([[0.32, 0.66], [0.28, 0.78], [0.13, 0.86], [0.1, 1.02], [0.18, 1.08], [0.18, 1.24], [0, 1.3]], 14), SILVER), bit(octa(0.19), S.ruby, { p: [0, 1.44, 0], s: [0.85, 1.25, 0.85] }),
      // The beam, and which way it leans
      at([bit(tube([[-1.14, 0.03, 0], [-0.6, 0.09, 0], [0, 0, 0], [0.6, 0.09, 0], [1.14, 0.03, 0]], (t) => 0.07 + 0.06 * (1 - Math.abs(2 * t - 1)), { steps: 24, sides: 7 }), SILVER), both(() => bit(ico(0.11, 1), S.gold, { p: [1.15, 0.04, 0] }))], { p: [0, 1.16, 0.1], r: [0, 0, -19] }),
      pan(-1.08, 0.9, [rough([bit(taper(0.4, 0.34, 0.36, 0.36, 0.3), SALT, { p: [-0.02, 0.18, 0], r: [0, 24, 6] })], 0.012, 2), cubes([[0.2, 0.14, 0.08, 0.17, 24], [-0.18, 0.4, 0.02, 0.15, 14]])]),
      pan(1.1, 0.14, [coin(-0.14, 0.02, 0.06, [8, 0, 6]), coin(0.13, 0.02, 0.08, [-6, 0, -8]), coin(0, 0.03, -0.12, [4, 0, 0]), coin(-0.05, 0.09, 0.03, [10, 0, -6]), coin(0.08, 0.13, 0.0, [-8, 0, 8]), coin(0, 0.18, 0.04, [6, 0, 0]), coin(-0.2, 0.17, 0.12, [58, 0, 22])]),
      look({ turn: [10, -10, 0] }),
    ];
  },

  // Seven of them, dried, salted and sworn in. They heard everything and will repeat nothing.
  'f14.necklace': () => {
    const SCALE = stuff('steel', '#2c6c9c', '#e4fbff');
    const PINK = stuff('steel', '#a84468', '#ffdce0');
    /** Hung by the tail, its side to you, and its eye on you. */
    const fish = (of, k) => at([
      bit(loft([[0, 0.03, 0.03], [-0.16, 0.08, 0.05], [-0.4, 0.17, 0.09], [-0.66, 0.19, 0.11], [-0.86, 0.15, 0.1], [-0.98, 0.07, 0.06], [-1.02, 0.02, 0.02]].map(([y, w, d]) => oval(w, d, 14, 1).map(([x, , z]) => [x, y, z]))), of, { vary: 0.12 }),
      bit(slab([[0, -0.06], [0.2, 0.16], [0.17, 0.26], [0, 0.12], [-0.17, 0.26], [-0.2, 0.16]], 0.06, 0.02), of), bit(slab([[0.13, -0.28], [0.3, -0.36], [0.24, -0.6], [0.14, -0.6]], 0.04, 0.012), dyed(S.coral, '#c8502c', '#ffb070')), bit(slab([[-0.13, -0.46], [-0.27, -0.42], [-0.17, -0.66]], 0.04, 0.012), dyed(S.coral, '#c8502c', '#ffb070')),
      bit(ico(0.085, 1), S.ivory, { p: [0.0, -0.8, 0.085], s: [1, 1, 0.5], ao: 0 }), bit(ico(0.042, 1), S.ink, { p: [0, -0.8, 0.13], s: [1, 1, 0.5] }),
      bit(tube([[-0.04, -1.0, 0.05], [-0.1, -0.92, 0.09], [-0.12, -0.86, 0.09]], 0.014, { steps: 5, sides: 4 }), S.ink),
      fine(() => [bit(tube([[-0.12, -0.68, 0.08], [0, -0.64, 0.12], [0.13, -0.68, 0.08]], 0.014, { steps: 7, sides: 4 }), dyed(of, '#1c3c70', '#5a8cb8')), [-0.24, -0.38, -0.5].map((y, i) => bit(tube([[-0.05 - i * 0.03, y, 0.07 + i * 0.012], [0, y - 0.05, 0.085 + i * 0.014], [0.05 + i * 0.03, y, 0.07 + i * 0.012]], 0.01, { steps: 5, sides: 4 }), dyed(of, '#1c3c70', '#5a8cb8')))]),
    ], { s: k });
    const line = [[-1.02, 0.98, -0.1], [-0.94, 0.52, -0.04], [-0.56, 0.16, 0.02], [0, 0.04, 0.06], [0.56, 0.16, 0.02], [0.94, 0.52, -0.04], [1.02, 0.98, -0.1]];
    const hung = [[-0.93, 0.4, 0.66, -14], [-0.56, 0.06, 0.84, -8], [0, -0.1, 1.08, 0], [0.56, 0.06, 0.84, 8], [0.93, 0.4, 0.66, 14]];
    return [
      rope(line, 0.05, [S.linen, S.tan], { strands: 3, turns: 16, steps: 80 }),
      hung.map(([x, y, k, r], i) => at([fish(i % 2 ? PINK : SCALE, k), bit(torusOf(0.06, 0.026, 10).rotateX(Math.PI / 2), S.redhide, { p: [0, -0.02, 0] }), bit(tube([[0, 0, 0.02], [0, 0.12, 0.03]], 0.024, { steps: 2 }), S.redhide)], { p: [x, y - 0.02, 0.06 + (i === 2 ? 0.12 : 0)], r: [0, 0, r] })),
      cubes([[-0.76, 0.34, 0.06, 0.15, 20], [-0.28, 0.1, 0.1, 0.17, 45], [0.28, 0.1, 0.1, 0.17, 12], [0.76, 0.34, 0.06, 0.15, 60]]),
      look({ turn: [4, -8, 0] }),
    ];
  },

  // The arm belonged to a statue of Justice. The rest of her was found not guilty.
  'f14.artifact': () => {
    const h = palm(SALT, { pose: 'point', fat: 1.5, cuff: 0.2 });
    const [, , bone, long] = h.bones.find(([finger, joint]) => finger === 0 && joint === 2);
    const tip = new THREE.Vector3(0, long * 1.5, 0).applyMatrix4(bone).toArray();
    const ruff = (y, r0, r1, n) => bit(sheet((u, v) => { const a = u * Math.PI * 2; const r = r0 + (r1 - r0) * v + 0.045 * Math.sin(a * n) * v; return [Math.sin(a) * r, y + v * 0.14 + 0.03 * Math.cos(a * n) * v, Math.cos(a) * r * 0.86]; }, 90, 4), LACE, { ao: 0.2 });
    return [
      at([
        rough([h], 0.012, 4),
        // What it points with
        bit(ico(0.07, 1), glow('#ff3a4a', 2.2, 0.35), { p: tip }),
        ruff(-0.16, 0.2, 0.42, 11), ruff(-0.26, 0.22, 0.48, 11),
        bit(lathe([[0.22, -0.2], [0.36, -0.24], [0.4, -0.38], [0.36, -0.42], [0.42, -0.66], [0.47, -0.88], [0.44, -0.92], [0, -0.92]], 22), ROBE, { s: [1, 1, 0.86] }),
        bit(lathe([[0.34, -0.36], [0.42, -0.36], [0.44, -0.44], [0.36, -0.46]], 22), S.gold, { s: [1, 1, 0.86] }), bit(lathe([[0.42, -0.82], [0.49, -0.82], [0.51, -0.95], [0.42, -0.97]], 22), S.gold, { s: [1, 1, 0.86] }),
        [-0.56, -0.7].map((y) => bit(ico(0.055, 1), S.gold, { p: [0.12, y, -0.37 - (0.6 + y) * -0.05] })),
        cubes([[-0.2, 0.14, -0.2, 0.15, 20], [-0.1, 0.06, -0.24, 0.1, 50]]),
      ], { r: [0, 0, 58] }),
      look({ turn: [10, 194, 0] }),
    ];
  },

  // It weighs as much as the verdicts. Whoever wears it hears a small dry voice that says: next.
  'b.tribune': () => {
    const CURL = stuff('stone', '#b87c94', '#fff8f2', { o: { bump: 0.3 } });
    /** A ringlet: discs of salt, each lying a little across the last. */
    const ringlet = (x, z, top, low, r, lean = 0) => { const n = Math.round((top - low) / 0.15); return Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return bit(ico(r * (0.92 + 0.14 * Math.sin(i * 2.1)) * (t > 0.92 ? 0.7 : 1), 1), CURL, { p: [x + lean * t + 0.02 * Math.sin(i * 1.7), top - t * (top - low), z], s: [1.12, 0.56, 1.0], r: [14, 0, i % 2 ? 20 : -14], vary: 0.12 }); }); };
    return [
      bit(ico(0.5, 2), S.ink, { p: [0, -0.12, 0], s: [1, 1.15, 1] }),
      both(() => [
        bit(slab([[-0.13, -0.03], [0.02, -0.08], [0.14, 0.05], [-0.06, 0.06]], 0.03, 0.008), glow('#5af0ff', 2.6, 0.3), { p: [0.2, 0.06, 0.52] }),
        // From the parting up and over, in waves
        Array.from({ length: 4 }, (_, i) => bit(tube([[0.05, 0.7 + i * 0.05, 0.5 - i * 0.24], [0.3, 0.92 + i * 0.03, 0.47 - i * 0.24], [0.6, 0.62, 0.36 - i * 0.2], [0.76, 0.2, 0.2 - i * 0.14]], (t) => 0.17 + 0.035 * Math.sin(t * 9), { steps: 14, sides: 8 }), CURL, { vary: 0.12 })),
        ringlet(0.6, 0.34, 0.34, -1.16, 0.2, 0.06), ringlet(0.88, 0.1, 0.3, -1.3, 0.21, 0.12), ringlet(0.72, -0.22, 0.2, -1.3, 0.2, 0.1), ringlet(0.44, 0.5, 0.0, -1.0, 0.15, 0.04),
        bit(slab([[-0.17, 0.0], [0.12, 0.09], [0.16, 0.03], [-0.13, -0.05]], 0.09, 0.03), CURL, { p: [0.21, 0.27, 0.54] }),
      ]),
      bit(ico(0.56, 2), CURL, { p: [0, 0.3, -0.12], s: [1.05, 1, 0.9] }),
      // The black cap goes on when it is going to be long.
      at([bit(slab([[-0.44, 0], [0, 0.4], [0.44, 0], [0, -0.4]], 0.07, 0.02).rotateX(-Math.PI / 2), dyed(S.purple, '#2a1650', '#6a48b8')), bit(ico(0.07, 1), S.gold, { p: [0, 0.06, 0] }), bit(tube([[0, 0.06, 0], [0.24, 0.05, 0.12], [0.4, -0.14, 0.2]], 0.024, { steps: 10 }), S.gold), bit(cone(0.07, 0.24, 7), S.gold, { p: [0.41, -0.26, 0.21] })], { p: [0, 1.14, 0.24], r: [40, 0, -7], s: 1.3 }),
      // What the wig is slowly turning into
      cubes([[-0.98, -1.2, 0.16, 0.22, 20], [-0.7, -1.32, 0.3, 0.17, 44], [0.94, -1.28, 0.2, 0.2, 60], [0.66, -1.24, 0.42, 0.24, 14], [1.08, -0.5, 0.2, 0.15, 30], [-1.06, -0.2, 0.18, 0.17, 12]]),
      look({ turn: [8, 20, 0] }),
    ];
  },
};
