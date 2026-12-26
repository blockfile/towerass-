/** Shrine of Antlers: what was laid on the altar, for a moon that did not come to fetch it. */
import { at, bit, both, fine, lampAt, rope } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { circle, cone, cyl, ico, lathe, loft, oval, path, seeded, slab, torusOf, tube, twice } from '../../src/three/forge/shapes.js';
import { S, dyed, glow, stuff } from '../../src/three/forge/stuff.js';
import { onBody, wrapped } from '../parts/armor.js';
import { HELM, inside } from '../parts/helmets.js';
import { BAND } from '../parts/rings.js';

const TAWNY = stuff('cloth', '#5c2c14', '#d08a48', { o: { grain: [3, 20, 3], bump: 0.5 } });
const CREAM = stuff('cloth', '#c49a68', '#fff2d4', { o: { grain: [3, 20, 3], bump: 0.5 } });
const BEAR = dyed(S.pelt, '#3c1c10', '#b0703c');
const PAD = stuff('leather', '#8a3c44', '#f09c94');
const HARE = stuff('fur', '#a8b0d8', '#ffffff');

/** A feather that hangs from y = 0. */
const feather = (w, l) => slab([[-w * 0.6, 0.04], [w * 0.6, 0.04], [w, -l * 0.45], [w * 0.7, -l * 0.8], [0, -l], [-w * 0.7, -l * 0.8], [-w, -l * 0.45]], 0.05, 0.018);

export default {
  // The owl left it behind when it had seen enough. It still looks where the wearer does not.
  'fo2.helmet': () => {
    const rows = [[0.7, 0.24, 9, 0.34, 58], [0.56, 0.42, 13, 0.34, 34], [0.36, 0.56, 15, 0.36, 18], [0.12, 0.63, 16, 0.38, 8], [-0.12, 0.67, 16, 0.4, 4], [-0.36, 0.72, 17, 0.42, -8]];
    return [
      bit(lathe([[0.7, -0.62], [0.62, -0.3], [0.6, 0.1], [0.52, 0.42], [0.34, 0.64], [0, 0.74]], 24), TAWNY, { low: '#3a1a10', tip: '#6a3418' }),
      rows.map(([y, r, n, l, tilt], j) => Array.from({ length: n }, (_, i) => (i + (j % 2) / 2) / n).map((t) => (t > 0.5 ? t - 1 : t) * Math.PI * 2)
        // The face stays free.
        .filter((a) => j < 3 || Math.abs(a) > 0.62)
        .map((a, i) => at(bit(feather(0.135, l), (i + j) % 3 ? TAWNY : CREAM, { r: [-tilt, 0, 0], vary: 0.16 }), { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, (a * 180) / Math.PI, 0] }))),
      at(inside({ k: 0.78 }), { p: [0, -0.22, 0.36], s: [1.1, 0.95, 1] }),
      both(() => [
        // Ears that are none: three feathers each
        [[0, 0.58, 0.13], [-20, 0.46, 0.12], [22, 0.42, 0.11]].map(([r, l, w], i) => bit(slab([[-w * 0.5, 0], [w * 0.5, 0], [w, l * 0.4], [0, l], [-w, l * 0.4]], 0.06, 0.02), i ? CREAM : TAWNY, { p: [0.38, 0.56, 0.1 + i * 0.03], r: [-6, 20, -30 + r], vary: 0.14 })),
        // The eyes: a wheel of pale feathers, a ring, and gold that does not blink
        at([
          Array.from({ length: 13 }, (_, i) => bit(slab([[-0.05, 0.12], [0.05, 0.12], [0.085, 0.28], [0, 0.37], [-0.085, 0.28]], 0.04, 0.014), i % 2 ? CREAM : dyed(CREAM, '#a87848', '#f0d4a0'), { p: [0, 0, 0.01 * (i % 2)], r: [0, 0, (i * 360) / 13], ao: 0 })),
          bit(slab(circle(0.2, 18), 0.09, 0.03), dyed(S.redwood, '#4a1c14', '#8a4428'), { p: [0, 0, 0.04] }), bit(ico(0.165, 2), S.amber, { p: [0, 0, 0.05], s: [1, 1, 0.55], low: '#f08a10', tip: '#ffe45a' }), bit(ico(0.09, 1), S.ink, { p: [-0.01, 0, 0.12], s: [1, 1, 0.4] }), bit(ico(0.03), S.diamond, { p: [-0.05, 0.05, 0.16] }),
        ], { p: [0.29, 0.26, 0.6], r: [-10, 20, 0], s: 0.98 }),
      ]),
      // Beak
      bit(tube([[0, 0.24, 0.66], [0, 0.18, 0.84], [0, 0.02, 0.86], [0, -0.1, 0.78]], (t) => 0.1 * (1 - t) ** 0.6 + 0.01, { steps: 8, sides: 6 }), S.horn, { low: '#8a5a20', tip: '#ffd070' }),
      look({ turn: [6, 22, -3] }),
    ];
  },

  // Raked together in one afternoon and worn before the wind noticed. It has noticed.
  'fo2.armor': () => {
    const rand = seeded(12);
    const MAPLE = twice([[0, 0.06], [0.13, 0.1], [0.12, -0.04], [0.3, 0.0], [0.24, -0.12], [0.38, -0.2], [0.2, -0.26], [0.22, -0.4], [0.1, -0.36], [0, -0.58]]);
    const YEAR = [['#4a7a1c', '#c4dc50'], ['#a88410', '#ffe65a'], ['#c46a0c', '#ffc040'], ['#c0400c', '#ff9434'], ['#a01c14', '#f45c34'], ['#6a1420', '#cc3a34'], ['#4a1c1c', '#9a4a34']].map(([low, tip]) => stuff('cloth', low, tip, { o: { inner: '#ffb050', innerPower: 0.12 } }));
    const leaf = (of, k = 1) => [bit(slab(MAPLE.map(([x, y]) => [x * k, y * k]), 0.035, 0.012), of, { vary: 0.14 }), bit(tube([[0, 0.14 * k, 0.01], [0, -0.1 * k, 0.03], [0, -0.42 * k, 0.03]], 0.014, { steps: 3, sides: 4 }), of, { low: '#6a2c14', tip: '#8a4a20' })];
    // The further down, the later in the year, and the further to the side.
    const blown = (v) => 0.62 * v * v;
    return [
      wrapped([[0.6, 0], [0.3, 0.03], [-0.2, 0.03], [-0.75, 0.04]], S.redhide, { low: '#4a1410', tip: '#8a3018' }), bit(lathe([[0.25, 0.68], [0.2, 0.6], [0, 0.5]], 18).scale(1, 1, 0.68), S.ink),
      Array.from({ length: 6 }, (_, j) => Array.from({ length: 9 }, (_, i) => {
        const v = j / 5;
        const y = 0.48 - v * 1.28;
        const a = (i + (j % 2) / 2 - 4.25) * 0.42;
        const [x, , z] = onBody(Math.max(y, -0.8), a, 0.05 + v * v * 0.14);
        return at(leaf(YEAR[Math.min(6, Math.max(0, j + Math.round(rand() * 1.2)))], 1.12 + rand() * 0.2), { p: [x + blown(v), y + v * v * 0.14 * Math.sign(x), z + rand() * 0.05], r: [-18 + rand() * 14, (a * 180) / Math.PI, rand() * 44 - 22 + v * v * 58] });
      })),
      // Sleeves, as far as the leaves went
      both(() => [bit(tube([[0.4, 0.44, 0], [0.7, 0.2, 0.06], [0.86, -0.12, 0.14]], (t) => 0.2 - 0.03 * t, { steps: 8, sides: 10 }), S.redhide, { low: '#4a1410', tip: '#8a3018' }), [[0.46, 0.52, 0.12], [0.66, 0.46, 0.06], [0.6, 0.3, 0.26], [0.84, 0.24, 0.14], [0.74, 0.1, 0.3], [0.96, 0.02, 0.2]].map(([x, y, z], i) => at(leaf(YEAR[[1, 0, 2, 1, 3, 2][i]], 1.05), { p: [x, y, z], r: [-8 + (i % 2) * 8, 26, 26 + i * 4] }))]),
      both(() => [0, 1].map((i) => at(leaf(YEAR[i], 0.86), { p: [0.2 + i * 0.13, 0.66 - i * 0.03, 0.26 - i * 0.16], r: [30, i * 40, 140 - i * 30] }))),
      // Those that are leaving
      [[1.12, -0.62, 0.3, 78, 3], [1.34, -0.42, 0.24, 118, 2], [1.24, -0.86, 0.2, 60, 5]].map(([x, y, z, r, c]) => at(leaf(YEAR[c], 0.92), { p: [x, y, z], r: [12, -24, r] })),
      look({ turn: [12, -12, 0] }),
    ];
  },

  // He grew out of them. The string through the sleeves was so that he would not lose one.
  'fo2.gloves': () => {
    const paw = (seed, pads) => {
      const rand = seeded(seed);
      const claw = (x, y, r) => bit(tube([[x, y, 0], [x * 1.12, y + 0.17, 0.02], [x * 1.1, y + 0.32, 0.1]], (t) => 0.06 * (1 - t) ** 0.7 + 0.008, { steps: 7, sides: 7 }), S.ivory, { r: [0, 0, r] });
      const toes = [[-0.36, 0.56, 0.125], [-0.19, 0.72, 0.14], [0.02, 0.77, 0.145], [0.22, 0.71, 0.14], [0.38, 0.54, 0.12]];
      return [
        bit(loft([[-0.16, 0.24, 0.17], [0.04, 0.3, 0.19], [0.26, 0.42, 0.2], [0.5, 0.44, 0.19], [0.68, 0.36, 0.17], [0.8, 0.2, 0.13]].map(([y, w, d]) => oval(w, d, 16, 0.95).map(([x, , z]) => [x, y, z]))), BEAR),
        toes.map(([x, y, r]) => [bit(ico(r, 1), BEAR, { p: [x, y, 0], s: [1, 1.05, 1] }), claw(x, y + r * 0.6, 0)]),
        Array.from({ length: 34 }, () => { const [y, s] = [-0.1 + rand() * 0.62, rand() < 0.5 ? 1 : -1]; const w = 0.24 + 0.19 * Math.min(1, Math.max(0, y + 0.1) / 0.36); return bit(cone(0.065, 0.26, 5), BEAR, { p: [s * w, y, (rand() - 0.5) * 0.24], r: [0, 0, -s * (128 + rand() * 30)], ao: 0, vary: 0.2 }); }),
        pads ? [
          bit(loft([[0, 0.2, 0.05], [0.05, 0.27, 0.06], [0.19, 0.29, 0.06], [0.3, 0.2, 0.05], [0.35, 0.08, 0.03]].map(([y, w, d]) => oval(w, d, 14, 0.95).map(([x, , z]) => [x, y + 0.08, z + 0.2]))), PAD),
          toes.map(([x, y, r]) => bit(ico(r * 0.66, 1), PAD, { p: [x * 0.98, y - 0.02, 0.1], s: [1, 1.1, 0.7] })),
        ] : [
          Array.from({ length: 40 }, () => { const [x, y] = [(rand() - 0.5) * 0.66, rand() * 0.6]; return bit(cone(0.065, 0.24, 5), BEAR, { p: [x, y, -0.17], r: [-158, 0, x * 60], ao: 0, vary: 0.2 }); }),
          // Mended by somebody who loved him
          bit(slab([[-0.15, 0.12], [0.14, 0.15], [0.16, -0.12], [-0.13, -0.14]], 0.05, 0.015), S.blue, { p: [0.04, 0.3, -0.24], r: [6, 0, 12], low: '#2c48b0', tip: '#7aa0ff' }),
          fine(() => [[-0.13, 0.05], [-0.12, -0.08], [0.16, 0.06], [0.17, -0.06], [0, 0.15], [0.02, -0.14]].map(([x, y], i) => bit(cyl(0.013, 0.013, 0.1, 5), S.paper, { p: [0.04 + x, 0.3 + y, -0.275], r: [0, 0, i < 4 ? 90 : 0] }))),
        ],
        // Knitted cuff
        [0, 1, 2].map((i) => bit(torusOf(0.26 - i * 0.008, 0.075, 18).rotateX(Math.PI / 2), i === 1 ? S.linen : S.red, { p: [0, -0.16 - i * 0.12, 0], s: [1, 1, 0.8], low: i === 1 ? '#c8a878' : '#a81430', tip: i === 1 ? '#fff6e0' : '#ff5a68' })),
      ];
    };
    return [
      ...pair(paw(3, true), paw(8, false), { pose: [{ p: [0.46, -0.14, 0.24], r: [4, -8, -16] }, { p: [-0.42, 0.12, -0.2], r: [4, 172, 14] }] }),
      rope([[0.36, -0.5, 0.2], [0.34, -0.82, 0.2], [0, -0.96, 0.16], [-0.34, -0.86, 0.1], [-0.62, -0.58, 0], [-0.56, -0.3, -0.16]], 0.036, [S.red, S.redhide], { turns: 12, steps: 60 }),
    ];
  },

  // It has been sitting there since the night the moon did not come up. The place in the sky under it is still free.
  'f8.ring': () => {
    const NIGHT = stuff('gold', '#141c60', '#4a68d8', { o: { rough: 0.3 } });
    const fur = (p, r, s = [1, 1, 1], rot = [0, 0, 0]) => bit(ico(r, 2), HARE, { p, s, r: rot, vary: 0.05 });
    return [
      BAND.flat({ of: NIGHT, edge: S.silver, wide: 0.26 }),
      // Stars, and a round hole where one would expect more
      fine(() => [-2.5, -2.05, -1.4, -1.1, 1.05, 1.5, 1.85, 2.4, 2.8].map((a, i) => bit(ico(0.034 + (i % 3) * 0.012), S.diamond, { p: [Math.sin(a) * 0.71, Math.cos(a) * 0.71, 0.02 + ((i * 7) % 5) * 0.03 - 0.04] }))),
      at([
        // Haunch, back, chest; it looks up to the left.
        fur([0.2, 0.24, 0], 0.27, [1.08, 1, 0.85]), fur([0.02, 0.36, 0], 0.25, [0.95, 1.2, 0.8], [0, 0, 24]), fur([-0.1, 0.46, 0], 0.18, [0.9, 1.3, 0.85], [0, 0, 8]),
        fur([0.46, 0.2, 0], 0.1), bit(tube([[-0.06, 0.4, 0.1], [-0.14, 0.18, 0.12], [-0.16, 0.02, 0.12]], (t) => 0.07 - 0.02 * t, { steps: 5, sides: 7 }), HARE), bit(tube([[-0.1, 0.4, -0.08], [-0.2, 0.16, -0.1], [-0.22, 0.02, -0.1]], (t) => 0.07 - 0.02 * t, { steps: 5, sides: 7 }), HARE),
        bit(tube([[0.3, 0.1, 0.18], [0.1, 0.03, 0.2], [-0.02, 0.03, 0.2]], 0.065, { steps: 5, sides: 7 }), HARE), fur([0.2, 0.2, 0.14], 0.17, [1.1, 1.05, 0.7]),
        at([
          fur([0, 0, 0], 0.17, [1.25, 0.95, 0.9]), fur([-0.17, 0.0, 0], 0.105, [1.1, 0.9, 0.95]), bit(ico(0.035), S.rosy, { p: [-0.29, 0.02, 0], low: '#e06a7c', tip: '#ffb0b8' }),
          bit(ico(0.045, 1), S.ink, { p: [-0.05, 0.05, 0.14] }), bit(ico(0.014), S.diamond, { p: [-0.065, 0.07, 0.18] }),
          // Ears as long as the wait
          [[0.09, 0.05, -12, 1], [-0.07, 0.02, -34, 0.94]].map(([z, x, r, k]) => at([bit(loft([[0, 0.05, 0.04], [0.2, 0.095, 0.05], [0.46, 0.085, 0.04], [0.68, 0.02, 0.015]].map(([y, w, d]) => oval(w, d, 10, 0.9).map(([u, , v]) => [u, y, v]))), HARE), bit(slab([[0, 0.06], [0.05, 0.22], [0.04, 0.44], [0, 0.58], [-0.04, 0.44], [-0.05, 0.22]], 0.02, 0.006), S.rosy, { p: [0, 0, 0.05], low: '#d8707c', tip: '#ffc0c0' })], { p: [0.08 + x, 0.09, z], r: [z * 40, 14, r], s: k })),
        ], { p: [-0.18, 0.72, 0], r: [0, 0, -30], s: 1.05 }),
      ], { p: [0.02, 0.64, 0], s: 1.12 }),
      look({ turn: [8, 24, 0] }),
    ];
  },

  // Somebody moved in while it lay on the altar. It would be rude to take it off now.
  'fo2.necklace': () => {
    const rand = seeded(7);
    const twig = (y, r, z) => { const a = rand() * 6.3; const l = 1.5 + rand() * 1.4; return bit(tube(path(6, (t) => { const q = a + t * l; const o = r + 0.05 * (rand() - 0.5) + (t > 0.9 ? 0.1 * rand() : 0); return [Math.sin(q) * o, y + (rand() - 0.5) * 0.05 + t * 0.04, Math.cos(q) * o * 0.86]; }), (t) => 0.036 - 0.016 * t, { steps: 9, sides: 5 }), [S.bark, S.oak, S.honey][Math.floor(rand() * 3)], { vary: 0.2, ao: 0, low: ['#5a3420', '#7a4a28', '#a86c2c'][z], tip: ['#b0804c', '#d8a468', '#ffdc90'][z] }); };
    const egg = (p, r, k = 1) => [bit(lathe([[0, -0.22], [0.11, -0.18], [0.175, -0.04], [0.16, 0.08], [0.09, 0.2], [0, 0.24]], 12), S.aqua, { p, r, s: k, low: '#2c9cc4', tip: '#b8f4ff' })];
    return [
      bit(lathe([[0, -0.44], [0.24, -0.4], [0.44, -0.24], [0.54, 0], [0.42, 0.02], [0.3, -0.12], [0, -0.18]], 16), S.bark, { low: '#3a2014', tip: '#6a4228' }),
      Array.from({ length: 54 }, (_, i) => { const y = -0.36 + 0.42 * ((i * 0.618) % 1); return twig(y, 0.3 + 0.28 * Math.sin(Math.min(1, (y + 0.46) / 0.46) * 1.57), i % 3); }),
      // Loose ends
      [[0.5, -0.1, 0.1, -58], [0.46, 0.06, -0.1, -76], [-0.5, -0.06, 0.12, 64], [-0.44, -0.26, 0.1, 118], [0.3, -0.36, 0.2, -140]].map(([x, y, z, r], i) => bit(tube([[0, -0.14, 0], [0.02, 0.08, 0], [-0.02, 0.3, 0]], (t) => 0.034 * (1 - t) + 0.008, { steps: 4, sides: 5 }), S.oak, { p: [x, y, z], r: [0, 0, r] })),
      egg([-0.24, 0.1, 0.14], [16, 0, 24], 1.12), egg([0.22, 0.09, 0.2], [18, 0, -26], 1.12),
      // One is already hungry.
      at([
        bit(ico(0.17, 1), S.yellow, { s: [1, 0.96, 0.95], low: '#e08a10', tip: '#fff07a' }), [[-12, 0.1], [8, 0.13], [26, 0.09]].map(([r, l]) => bit(cone(0.024, l, 4), S.yellow, { p: [Math.sin((-r * Math.PI) / 180) * 0.17, 0.2, 0], r: [0, 0, r], low: '#e08a10', tip: '#fff07a' })),
        both(() => bit(ico(0.034, 1), S.ink, { p: [0.09, 0.05, 0.135] })),
        bit(lathe([[0, -0.03], [0.1, 0.05], [0.075, 0.06], [0, 0.0]], 4).rotateY(Math.PI / 4), S.red, { p: [0, -0.02, 0.17], r: [52, 0, 0], low: '#c01830', tip: '#ff5a5a' }), bit(slab([[-0.1, 0], [0.1, 0], [0, 0.13]], 0.05, 0.014), S.amber, { p: [0, 0.03, 0.17], r: [30, 0, 0] }), bit(slab([[-0.1, 0], [0.1, 0], [0, -0.13]], 0.05, 0.014), S.amber, { p: [0, -0.055, 0.19], r: [-38, 0, 0] }),
      ], { p: [0, 0.3, -0.02], r: [-8, -8, 4], s: 1.35 }),
      // Three strings go up to one knot.
      both(() => rope([[0.5, 0.0, 0.05], [0.42, 0.4, 0.03], [0.24, 0.82, 0], [0.02, 1.16, 0]], 0.034, S.linen, { turns: 9, steps: 40 })),
      bit(ico(0.1, 1), S.linen, { p: [0, 1.16, 0], s: [1.1, 0.9, 1] }), rope([[0, 1.18, 0], [0.14, 1.42, 0], [0.42, 1.52, 0], [0.7, 1.42, 0]], 0.034, S.linen, { turns: 7, steps: 30 }), rope([[0, 1.18, 0], [-0.14, 1.42, 0], [-0.42, 1.52, 0], [-0.7, 1.42, 0]], 0.034, S.linen, { turns: 7, steps: 30 }),
      look({ turn: [16, -10, 0] }),
    ];
  },

  // He wore them so that the moon would know where to come down. The place between them is kept free.
  'b.antlerPriest': () => {
    const BONE = dyed(S.bone, '#a88860', '#fff4dc');
    const PALE = glow('#cfe6ff', 1.5, 0.25);
    const prong = (way, r = 0.055) => bit(tube(way, (t) => r * (1 - t) ** 0.7 + 0.008, { steps: 7, sides: 6 }), S.horn, { ao: 0, low: '#c49a68', tip: '#fff0cc' });
    const middle = [0, 1.32, 0.04];
    const on = (a, r) => [middle[0] + Math.sin(a) * r, middle[1] + Math.cos(a) * r, middle[2]];
    return [
      HELM.hood({ of: dyed(S.green, '#16402c', '#5c9a54'), lining: S.black, trim: S.silver }).map((b) => at(b, { s: [1, 1, 0.94], p: [0, -0.06, -0.12] })),
      at([
        // A stag’s face: broad brow, long nose
        bit(loft([[0.42, 0.24, 0.2, -0.1], [0.24, 0.37, 0.3, -0.02], [0.02, 0.35, 0.3, 0.04], [-0.22, 0.24, 0.25, 0.12], [-0.5, 0.165, 0.18, 0.2], [-0.74, 0.15, 0.13, 0.25], [-0.84, 0.09, 0.08, 0.26]].map(([y, w, d, z]) => oval(w, d, 14, 0.85).map(([x, , q]) => [x, y, z + q]))), BONE, { vary: 0.12 }),
        both(() => [
          bit(ico(0.125, 1), S.ink, { p: [0.265, 0.06, 0.22], s: [0.8, 0.95, 0.8] }), bit(ico(0.05, 1), PALE, { p: [0.29, 0.06, 0.31] }),
          bit(ico(0.06, 1), S.ink, { p: [0.07, -0.66, 0.36], s: [0.6, 1.3, 0.6] }),
          bit(tube([[0.38, 0.16, 0.1], [0.3, 0.22, 0.26], [0.12, 0.18, 0.34]], 0.05, { steps: 6, sides: 6 }), BONE),
          bit(tube([[0.2, -0.32, 0.26], [0.32, -0.12, 0.2], [0.38, 0.08, 0.08]], 0.045, { steps: 6, sides: 6 }), BONE),
        ]),
        // The seam on the brow, and a drop of silver
        bit(tube([[0, 0.42, 0.12], [0.02, 0.24, 0.3], [-0.01, 0.08, 0.36], [0.01, -0.12, 0.38]], 0.014, { steps: 8, sides: 4 }), S.dark), bit(slab([[0, 0.12], [0.07, 0], [0, -0.14], [-0.07, 0]], 0.06, 0.025), S.silver, { p: [0, 0.2, 0.34], r: [-14, 0, 0] }),
      ], { p: [0, 0.06, 0.42], r: [-8, 0, 0] }),
      both(() => [
        // They grow round a circle.
        bit(tube([[0.16, 0.46, 0.22], [0.36, 0.62, 0.14], ...[2.35, 1.95, 1.5, 1.05, 0.6, 0.26].map((a) => on(a, 0.72))], (t) => 0.105 * (1 - t) ** 0.75 + 0.014, { steps: 26, sides: 8 }), S.horn, { ao: 0, low: '#9a6c40', tip: '#ffeec8' }),
        prong([on(2.1, 0.72), on(1.95, 0.95), on(1.7, 1.08)], 0.07), prong([on(1.55, 0.72), on(1.42, 0.98), on(1.2, 1.16)], 0.07), prong([on(1.02, 0.72), on(0.88, 0.96), on(0.7, 1.12)], 0.06),
        // And these hold what is not there.
        prong([on(1.8, 0.7), on(1.72, 0.52), on(1.85, 0.42)], 0.045), prong([on(0.8, 0.7), on(0.86, 0.54), on(0.75, 0.42)], 0.04),
      ]),
      bit(cyl(0.4, 0.4, 0.03, 30).rotateX(Math.PI / 2), dyed(S.obsidian, '#0c0a24', '#2c2a60'), { p: middle }),
      bit(torusOf(0.405, 0.022, 40), PALE, { p: middle }), bit(slab([...path(18, (t) => { const a = 2.6 + t * 3.1; return [Math.cos(a) * 0.4, Math.sin(a) * 0.4]; }), ...path(18, (t) => { const a = 5.7 - t * 3.1; return [0.06 + Math.cos(a) * 0.37, 0.07 + Math.sin(a) * 0.37]; }).slice(1, -1)], 0.04, 0.004), PALE, { p: [middle[0], middle[1], middle[2] + 0.02] }),
      lampAt([0, 1.2, 0.8], '#bcd8ff', 1.6, 1.4),
      look({ turn: [4, -14, 2] }),
    ];
  },
};
