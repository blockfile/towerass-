/** Pilgrim’s Mistake: what people had with them on a road that was marked with bones. */
import { at, bit, both, fine, lampAt, rope, rough, warp } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { box, cyl, ico, lathe, octa, slab, taper, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, glow, stuff } from '../../src/three/forge/stuff.js';
import { skin } from '../parts/boots.js';
import { hoop } from '../parts/rings.js';

export default {
  // A signpost for ants, held by the nail that came with it. All three boards name the same town.
  'f12.ring': () => {
    const board = (of, y, z, turn, k = 1) => at([
      bit(slab([[-0.62, 0.23], [0.5, 0.23], [0.95, 0], [0.5, -0.23], [-0.62, -0.23], [-0.46, 0]], 0.14, 0.045), of, { vary: 0.14 }),
      fine(() => [[-0.2, 0.28], [0.12, 0.2], [0.42, 0.24]].map(([x, w]) => bit(box(w, 0.075, 0.02), S.ink, { p: [x, 0, 0.076] }))),
    ], { p: [0, y, z], r: turn, s: k });
    return [
      // The nail, bent round a finger
      hoop((t) => 0.125 * (1 - 0.8 * t ** 4), dyed(S.iron, '#454a72', '#ccd6ee'), { from: 0.03, to: 1.13, closed: false, sides: 4, r: (t) => 0.6 + 0.16 * Math.max(0, t - 0.8), z: (t) => 0.16 - 0.4 * t }),
      bit(cyl(0.27, 0.22, 0.12, 9), dyed(S.iron, '#454a72', '#ccd6ee'), { p: [0.08, 0.62, 0.16], r: [0, 0, 98] }),
      bit(cyl(0.1, 0.12, 1.6, 8), S.oak, { p: [0, 1.37, 0] }), bit(ico(0.16, 1), S.brass, { p: [0, 2.22, 0] }),
      board(dyed(S.redwood, '#7c1420', '#f05a48'), 1.92, 0.14, [0, -10, 15], 0.92),
      board(dyed(S.pale, '#a07c50', '#fff2d0'), 1.4, 0.15, [0, 170, 6]),
      board(dyed(S.oak, '#1f3a8c', '#7aa4f4'), 0.9, 0.17, [0, -12, -8], 0.92),
      look({ turn: [8, -14, 3] }),
    ];
  },

  // Cut from the last palm before the red door. One of them was tasted, to be sure.
  'wa2.necklace': () => {
    const DATE = stuff('leather', '#38100e', '#b8562c', { o: { rough: 0.34 } });
    const FROND = stuff('cloth', '#2a6a34', '#b4dc5c');
    const STALK = dyed(S.honey, '#b0641c', '#ffd070');
    const date = (x, y, z, turn = 0, k = 1) => at([
      bit(lathe([[0, -0.42], [0.08, -0.4], [0.15, -0.3], [0.185, -0.12], [0.18, 0.08], [0.13, 0.22], [0.05, 0.28]], 13), DATE, { vary: 0.1 }),
      fine(() => [-0.55, 0.05, 0.6].map((a) => bit(tube([[Math.sin(a) * 0.1, 0.2, Math.cos(a) * 0.1], [Math.sin(a + 0.15) * 0.185, -0.05, Math.cos(a + 0.15) * 0.185], [Math.sin(a) * 0.12, -0.32, Math.cos(a) * 0.12]], 0.014, { steps: 8, sides: 4 }), dyed(S.leather, '#2a0c0c', '#7a3420')))),
      bit(lathe([[0.1, 0.2], [0.13, 0.25], [0.05, 0.34]], 7), STALK),
    ], { p: [x, y, z], r: [0, 0, turn], s: k });
    // Rows of three: the strand each of them hangs on starts at the knot.
    const fruit = [[-0.46, -0.5, 0, 24], [-0.17, -0.42, 0.14, 8], [0.16, -0.44, 0.12, -8], [0.44, -0.54, 0, -24], [-0.3, -0.96, 0.08, 14], [0.02, -0.92, 0.24, 0], [0.32, -0.98, 0.08, -14]];
    /** A leaf of the palm: a rib, and fingers on both sides of it that get shorter. */
    const frond = () => [
      bit(tube([[0, 0, 0], [0.3, 0.34, 0], [0.66, 0.5, 0], [1.02, 0.42, 0]], (t) => 0.05 - 0.03 * t, { steps: 10, sides: 6 }), STALK),
      Array.from({ length: 7 }, (_, i) => { const t = 0.24 + i * 0.125; const [x, y] = [t * 1.04, 0.52 * Math.sin(Math.min(1, t) * 2.1)]; const l = 0.5 - 0.3 * Math.abs(t - 0.45); const lie = 20 - i * 14; return [70, -76].map((r) => bit(slab([[0, -0.05], [l * 0.5, -0.075], [l, 0], [l * 0.5, 0.075], [0, 0.05]], 0.035, 0.012), FROND, { p: [x, y, 0.02], r: [r * 0.3, 0, lie + r * 0.8], vary: 0.16 })); }),
    ];
    return [
      rope([[-0.1, 0.02, 0], [-0.5, 0.5, -0.05], [-0.56, 1.05, -0.08], [0, 1.4, -0.1], [0.56, 1.05, -0.08], [0.5, 0.5, -0.05], [0.1, 0.02, 0]], 0.05, [S.redhide, S.tan], { strands: 3, turns: 16, steps: 80 }),
      both(() => at(frond(), { p: [0.04, -0.06, -0.06], r: [0, 0, -12], s: 0.92 })),
      fruit.map(([x, y, z]) => bit(tube([[0, 0.06, 0.04], [x * 0.7, (y + 0.3) * 0.4, z + 0.05], [x, y + 0.24, z]], 0.034, { steps: 7, sides: 6 }), STALK)),
      bit(ico(0.15, 1), STALK, { p: [0, 0.05, 0.08] }), [0.0, 0.09].map((y) => bit(torusOf(0.13, 0.04, 12).rotateX(Math.PI / 2), S.redhide, { p: [0, y, 0.08] })),
      fruit.map(([x, y, z, r]) => date(x, y, z, r, 1.16)),
      // The tasted one: pale inside, and its stone
      bit(ico(0.16, 1), dyed(S.ivory, '#e0a860', '#fff4d0'), { p: [0.02, -1.04, 0.38], s: [0.84, 1.36, 0.55] }), bit(ico(0.08, 1), dyed(S.dark, '#2a1210', '#5a3426'), { p: [0.02, -1.05, 0.46], s: [0.62, 1.7, 0.5] }),
      look({ turn: [6, -14, 0] }),
    ];
  },

  // He needed a stick and took one from the road. That is how the next hundred lost their way.
  'f12.artifact': () => {
    const CLOTH = stuff('cloth', '#7a0c1c', '#f0443c');
    const BONE = dyed(S.bone, '#a07c48', '#fff2d2');
    const ends = (s) => both(() => bit(ico(0.17, 1), BONE, { p: [0.13, s, 0], s: [1, 1.05, 0.9] }));
    const bag = [[0, -0.66], [0.3, -0.62], [0.56, -0.42], [0.66, -0.12], [0.58, 0.16], [0.36, 0.4], [0.15, 0.54], [0.12, 0.62]];
    const radius = (y) => { const i = Math.max(1, bag.findIndex(([, h]) => h >= y)); const [[a, p], [b, q]] = [bag[i - 1], bag[i]]; return a + ((b - a) * (y - p)) / (q - p); };
    const dot = (a, y) => { const r = radius(y); return bit(ico(0.095, 1), S.linen, { p: [Math.sin(a) * (r + 0.005), y, Math.cos(a) * (r + 0.005)], r: [-y * 60, (a * 180) / Math.PI, 0], s: [1, 1, 0.36] }); };
    return [
      // The marker: a thigh bone with the red ring that said “this way”
      at([
        bit(tube([[0, -1.16, 0], [0.03, -0.4, 0], [-0.02, 0.4, 0], [0, 1.1, 0]], (t) => 0.105 + 0.05 * Math.abs(2 * t - 1) ** 3, { steps: 16, sides: 9 }), BONE), ends(-1.24), ends(1.18),
        [-0.72, -0.5].map((y) => bit(cyl(0.128, 0.128, 0.1, 10), S.blue, { p: [0.015, y, 0] })),
      ], { p: [-0.16, 0.1, -0.3], r: [0, 0, -52] }),
      at([
        warp(bit(lathe(bag, 22), CLOTH, { vary: 0.12 }), (v) => { const a = Math.atan2(v.x, v.z); const k = 1 + 0.13 * Math.max(0, v.y + 0.15) * Math.sin(a * 8); v.x *= k; v.z *= k; }, { step: 0.12 }),
        [[-0.75, -0.16], [-0.1, -0.02], [0.55, -0.14], [-0.44, -0.44], [0.2, -0.42], [-0.42, 0.2], [0.26, 0.24], [1.15, -0.02], [-1.3, 0.1], [0.82, -0.44]].map(([a, y]) => dot(a, y)),
        // The knot sits on the bone; two corners of the cloth stand up from it like ears.
        bit(ico(0.19, 1), CLOTH, { p: [0, 0.68, 0.02], s: [1.25, 0.85, 1.1] }),
        both(() => bit(slab([[0, -0.06], [0.2, -0.07], [0.44, 0.1], [0.6, 0.42], [0.34, 0.34], [0.1, 0.16]], 0.1, 0.035), CLOTH, { p: [0.06, 0.74, 0.06], r: [-8, -16, 6] })),
      ], { p: [0.42, -0.12, 0.14], r: [0, 0, -4] }),
      look({ turn: [10, -14, 0] }),
    ];
  },

  // He never put them on, to save them. They hang over what he had left when he was gone.
  'b.pilgrimKing': () => {
    const SUEDE = stuff('leather', '#a8683c', '#fff0cc');
    const SOLE = dyed(S.honey, '#a85c1c', '#ffd884');
    const boot = (front) => [
      skin([[0, 0.17, 0.44, 0.2], [0.08, 0.19, 0.46, 0.21], [0.2, 0.185, 0.41, 0.17], [0.32, 0.165, 0.3, 0.07], [0.46, 0.155, 0.22, 0], [0.72, 0.18, 0.205, -0.03], [0.9, 0.21, 0.23, -0.03]], SUEDE),
      bit(tube([[0, 0.12, 0.5], [0, 0.13, 0.72], [0, 0.26, 0.84]], (t) => 0.15 * (1 - t) ** 0.7 + 0.02, { steps: 8, sides: 8 }), SUEDE),
      // Not a scratch on them
      skin([[-0.09, 0.17, 0.43, 0.21], [-0.05, 0.2, 0.47, 0.21], [0.03, 0.205, 0.475, 0.21]], SOLE), bit(taper(0.32, 0.36, 0.2, 0.26, 0.3), SOLE, { p: [0, -0.12, -0.12] }),
      // Turned-down tops, red inside
      bit(lathe([[0.2, 0.86], [0.27, 0.92], [0.32, 0.72], [0.35, 0.62], [0.3, 0.62], [0.22, 0.8]], 14), S.redhide, { p: [0, 0.02, -0.03], s: [1, 1, 1.08] }), bit(cyl(0.2, 0.2, 0.02, 12), S.ink, { p: [0, 0.9, -0.03] }),
      bit(torusOf(0.35, 0.03, 18).rotateX(Math.PI / 2), S.gold, { p: [0, 0.64, -0.03], s: [1, 1, 1.08] }),
      [0.34, 0.46].map((y) => bit(tube([[-0.13, y - 0.02, 0.3 - (y - 0.34) * 0.7], [0, y + 0.02, 0.38 - (y - 0.34) * 0.8], [0.13, y - 0.02, 0.3 - (y - 0.34) * 0.7]], 0.028, { steps: 6 }), S.red)),
      front && bit(octa(0.09), S.ruby, { p: [0.2, 0.32, 0.06], s: [0.5, 1, 1] }),
    ];
    const lace = (way) => bit(tube(way, 0.036, { steps: 24, sides: 6 }), S.red);
    return [
      // The ring of light the saint wore where other people have a head
      bit(torusOf(0.62, 0.075, 40).rotateX(Math.PI / 2), glow('#ffc23c', 1.7, 0.3), { p: [0, 1.3, 0], r: [24, 0, -7] }), lampAt([0, 1.1, 0.7], '#ffc860', 3, 2),
      lace([[-0.62, 0.3, 0.3], [-0.42, 0.8, 0.5], [-0.12, 1.12, 0.62], [-0.06, 1.24, 0.46], [-0.06, 1.0, 0.44]]), lace([[0.6, 0.16, 0.2], [0.36, 0.76, 0.44], [0.06, 1.12, 0.62], [0.04, 1.24, 0.46], [0.06, 0.96, 0.44]]),
      both(() => [bit(tube([[0, 1.06, 0.62], [0.2, 1.2, 0.68], [0.32, 1.06, 0.66], [0.18, 0.96, 0.66], [0, 1.04, 0.64]], 0.042, { steps: 16, squash: 0.7 }), S.red)]), bit(ico(0.085, 1), S.red, { p: [0, 1.05, 0.66] }),
      at(at(boot(true), { p: [0, -0.92, 0], r: [0, -66, 0] }), { p: [-0.62, 0.4, 0.12], r: [-10, 0, 7], s: 1.28 }),
      at(at(boot(true), { p: [0, -0.92, 0], r: [0, 66, 0] }), { p: [0.6, 0.26, 0], r: [-10, 0, -9], s: 1.28 }),
      look({ turn: [8, -8, 0], keyPower: 3.6 }),
    ];
  },
};
