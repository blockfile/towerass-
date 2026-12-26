/** Kite Graves: what came down again, and who caught it. */
import { at, bit, both, fine, rope, rough } from '../../src/three/forge/bits.js';
import { look } from '../../src/three/forge/frame.js';
import { box, circle, cyl, ico, path, sheet, slab, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, stuff } from '../../src/three/forge/stuff.js';
import { laid, onBody, wrapped } from '../parts/armor.js';
import { CUFF, GLOVE } from '../parts/gloves.js';

const SILK = stuff('cloth', '#b03c10', '#ffb04c');
const CREAM = stuff('cloth', '#b8986a', '#fff4d8');
const TEAL = stuff('cloth', '#0e5a68', '#62d8cc');
const STRING = stuff('leather', '#8a1424', '#f4604c');
const bow = (of, p, turn = 0, k = 1) => at([both(() => bit(slab([[0, 0.05], [0.24, 0.17], [0.27, 0], [0.24, -0.17], [0, -0.05]], 0.09, 0.03), of)), bit(ico(0.075, 1), STRING, { p: [0, 0, 0.02] })], { p, r: [0, 0, turn], s: k });

export default {
  // The wind brought it back: wrong address, insufficient string. Whoever was in it has moved out.
  'f13.armor': () => {
    const KRAFT = stuff('cloth', '#7c4c26', '#ecc088', { o: { bump: 0.35 } });
    const cord = (way, r = 0.036) => rope(way, r, [STRING, S.linen], { strands: 3, turns: way.length * 1.7, steps: 60 });
    const round = (y, tilt = 0) => cord(path(17, (t) => { const a = -Math.PI + t * Math.PI * 2; return onBody(y + tilt * Math.sin(a), a, 0.1); }));
    const sleeve = () => [
      bit(tube([[0.4, 0.44, 0], [0.66, 0.36, 0], [0.86, 0.1, 0.02]], (t) => 0.25 + 0.02 * t, { steps: 7, sides: 9 }), KRAFT, { vary: 0.2 }),
      // Folded in at the end like the ends of a parcel, and tied
      at([bit(torusOf(0.265, 0.045, 14).rotateX(Math.PI / 2), STRING), bit(cyl(0.2, 0.36, 0.16, 9), KRAFT, { p: [0, -0.12, 0], vary: 0.24 }), bit(cyl(0.3, 0.3, 0.02, 9), S.ink, { p: [0, -0.2, 0] })], { p: [0.82, 0.16, 0.02], r: [0, 0, 36] }),
    ];
    return [
      rough([wrapped([[-0.98, 0.12], [-0.9, 0.1], [-0.62, 0.06], [-0.3, 0.05], [0, 0.05], [0.28, 0.05], [0.46, 0.06], [0.58, 0.05], [0.68, 0.06]], KRAFT, { vary: 0.22 })], 0.028, 5),
      bit(cyl(0.21, 0.3, 0.02, 16), S.ink, { p: [0, 0.64, 0], s: [1, 1, 0.72] }),
      // The flap that was folded over last
      laid(-0.62, 0.86, 0.5, -0.94, (u) => 0.075 + 0.02 * u, dyed(KRAFT, '#8a5830', '#f8d29c'), { across: 8, along: 6, vary: 0.16 }),
      both(sleeve),
      round(-0.2, 0.03), cord([onBody(0.62, 0.05, 0.1), onBody(0.34, 0.06, 0.16), onBody(0, 0.05, 0.15), onBody(-0.4, 0.06, 0.14), onBody(-0.9, 0.05, 0.16)]),
      // A bow as large as the relief
      at([both(() => [bit(tube([[0, 0, 0], [0.22, 0.24, 0.05], [0.46, 0.2, 0.02], [0.42, -0.02, 0.06], [0, -0.02, 0.04]], 0.062, { steps: 18, sides: 7, squash: 1.5 }), STRING, { ao: 0 }), bit(tube([[0, 0, 0.02], [0.16, -0.24, 0.05], [0.12, -0.5, 0.02]], 0.05, { steps: 9, sides: 6, squash: 1.4 }), STRING, { ao: 0 })]), bit(ico(0.12, 1), STRING, { p: [0, 0, 0.06] })], { p: onBody(-0.2, 0.05, 0.22), s: 1.05 }),
      // Stamped and crossed out
      at([bit(slab([[-0.15, 0.18], [0.15, 0.18], [0.15, -0.18], [-0.15, -0.18]], 0.03, 0.01), S.linen), bit(slab([[0, 0.13], [0.09, 0.03], [0, -0.13], [-0.09, 0.03]], 0.04, 0.012), TEAL), fine(() => [-0.07, 0, 0.07].map((y) => bit(tube(path(7, (t) => [-0.42 + t * 0.6, y + 0.02 * Math.sin(t * 16), 0.03]), 0.012, { steps: 18, sides: 4 }), S.ink)))], { p: onBody(0.3, 0.52, 0.12), r: [-6, 32, -5], s: 1.16 }),
      // The address: a label on its own string
      bit(tube([onBody(-0.2, -0.5, 0.12), onBody(-0.36, -0.66, 0.2), onBody(-0.44, -0.72, 0.2)], 0.022, { steps: 6 }), S.linen),
      at([
        bit(slab([[-0.17, 0.3], [0, 0.4], [0.17, 0.3], [0.2, -0.36], [-0.2, -0.36]], 0.05, 0.016, [circle(0.045, 9, 0, 0.27).reverse()]), CREAM),
        fine(() => [[0.12, 0.26], [0.03, 0.2], [-0.06, 0.24]].map(([y, w]) => bit(box(w, 0.03, 0.015), S.ink, { p: [0, y, 0.03] }))), bit(slab([[-0.2, 0.05], [0.2, 0.05], [0.2, -0.05], [-0.2, -0.05]], 0.03, 0.01), S.ruby, { p: [0, -0.03, 0.035], r: [0, 0, 28] }),
      ], { p: [-0.6, -0.86, 0.36], r: [-6, -14, -12], s: 1.12 }),
      look({ turn: [6, -14, 2] }),
    ];
  },

  // The bird is trained to bring back whatever flies off. It has brought back two aunts so far.
  'wa2.gloves': () => {
    const FEATHER = stuff('fur', '#2c3a68', '#a8bce4');
    const DOWN = stuff('fur', '#b08c60', '#fff6e0');
    const HOOD = stuff('leather', '#8a0c24', '#ff5c4c');
    const wing = (k = 1) => Array.from({ length: 7 }, (_, i) => bit(slab([[-0.06, 0], [0.07, 0], [0.13, 0.4], [0.07, 0.86 - i * 0.06], [-0.05, 0.9 - i * 0.06], [-0.1, 0.42]], 0.05, 0.018), i % 2 ? FEATHER : dyed(FEATHER, '#22305c', '#8098cc'), { p: [i * 0.06, -i * 0.045, -i * 0.012], r: [0, 0, 2 - i * 15], s: k * (1 - i * 0.03), vary: 0.16 }));
    return [
      at([GLOVE.gauntlet({ of: dyed(S.linen, '#a8885c', '#fff2cc'), under: dyed(S.tan, '#8a5424', '#f0bc78'), pose: 'fist' }), CUFF.trumpet({ of: dyed(S.tan, '#8a4c20', '#f4b468'), edge: S.gold, tassel: TEAL })], { r: [0, 0, 56], s: 1.5 }),
      at([
        // Jesses: straps on its feet that the fist holds
        both(() => [bit(tube([[0.1, -0.12, 0], [0.12, 0.02, -0.02], [0.13, 0.2, 0]], 0.055, { steps: 5, sides: 6 }), S.gold), bit(tube([[0.1, 0.02, -0.1], [0.24, -0.16, -0.24], [0.2, -0.46, -0.26]], 0.03, { steps: 8, squash: 2 }), HOOD)]),
        bit(ico(0.36, 2), DOWN, { p: [0, 0.48, 0], s: [0.84, 1.2, 0.8] }),
        fine(() => [0.3, 0.42, 0.54, 0.66].map((y, j) => [-1.5, -0.5, 0.5, 1.5].map((i) => { const x = (i + (j % 2) * 0.5 - 0.25) * 0.12; return bit(slab([[-0.05, 0.03], [0, -0.05], [0.05, 0.03]], 0.03, 0.01), S.oak, { p: [x, y, -Math.sqrt(Math.max(0.01, 0.083 - x * x - ((y - 0.48) * 0.6) ** 2)) - 0.02] }); }))),
        // A hood on its head and a plume on the hood: it is not supposed to choose.
        bit(ico(0.235, 2), DOWN, { p: [0, 0.98, -0.03] }), bit(ico(0.25, 2), HOOD, { p: [0, 1.03, 0.0], s: [1, 0.94, 1] }), bit(torusOf(0.232, 0.03, 18).rotateX(Math.PI / 2), S.gold, { p: [0, 0.94, -0.01], r: [-14, 0, 0] }),
        bit(tube([[0, 0.96, -0.2], [0, 0.96, -0.38], [0, 0.84, -0.42]], (t) => 0.1 * (1 - t) + 0.012, { steps: 6, sides: 7 }), S.gold),
        [-16, 0, 16].map((r, i) => bit(slab([[0, 0], [0.06, 0.12], [0.03, 0.34], [-0.03, 0.34], [-0.06, 0.12]], 0.05, 0.018), i % 2 ? CREAM : TEAL, { p: [0, 1.24, 0], r: [8, 0, r] })),
        both(() => at(wing(1.24), { p: [0.24, 0.66, 0.08], r: [6, 8, -40] })),
        [-10, 0, 10].map((r) => bit(slab([[-0.07, 0], [0.07, 0], [0.09, -0.5], [0, -0.56], [-0.09, -0.5]], 0.05, 0.018), FEATHER, { p: [0, 0.3, 0.2], r: [-24, 0, r] })),
      ], { p: [-0.46, 0.62, 0.02], s: 0.84 }),
      look({ turn: [6, 206, 4] }),
    ];
  },

  // Cut clean through, close to the hand. The hand did not notice, and is still waiting for the kite.
  'b.ashwing': () => {
    const BONE = dyed(S.bone, '#a88a5c', '#fff8e4');
    const line = [[0.02, 0.06, 0.12], [-0.4, 0.42, 0], [-0.66, 0.9, -0.05], [-0.42, 1.42, -0.08], [0.06, 1.6, -0.1], [0.5, 1.38, -0.08], [0.6, 0.86, -0.05], [0.34, 0.4, 0], [0.04, 0.02, 0.12]];
    return [
      rope(line, 0.045, [STRING, dyed(STRING, '#b03c10', '#ffb054')], { strands: 3, turns: 22, steps: 110 }),
      bow(TEAL, [-0.62, 0.7, 0.04], 64, 1.16), bow(SILK, [-0.5, 1.36, 0], -52, 1.1), bow(CREAM, [0.36, 1.5, 0], 34, 1.1), bow(TEAL, [0.6, 0.86, 0.04], -84, 1.1),
      // The fist, in what is left of a sleeve
      at([GLOVE.bones({ of: BONE, tie: STRING, pose: 'fist' }), bit(sheet((u, v) => { const a = u * Math.PI * 2; const r = 0.13 + v * 0.17; return [Math.sin(a) * r, -0.16 - v * (0.36 + 0.12 * Math.abs(Math.sin(u * 13))), Math.cos(a) * r * 0.8]; }, 36, 5), CREAM, { vary: 0.14 })], { p: [0, -0.62, 0], r: [-4, 8, 6], s: 1.24 }),
      // The other end goes up, out of habit, and stops.
      rope([[0.1, -0.02, 0.16], [0.5, 0.06, 0.2], [0.86, 0.34, 0.16], [0.98, 0.84, 0.1], [1.2, 1.2, 0.06]], 0.045, [STRING, dyed(STRING, '#b03c10', '#ffb054')], { strands: 3, turns: 11, steps: 60 }),
      // Frayed
      [[-0.12, 0.34], [0.02, 0.42], [0.16, 0.4], [0.3, 0.26]].map(([x, y], i) => bit(tube([[1.2, 1.16, 0.06], [1.21 + x * 0.4, 1.2 + y * 0.5, 0.06], [1.2 + x * 1.5, 1.2 + y, 0.06 + (i % 2) * 0.06]], (t) => 0.034 - 0.02 * t, { steps: 7, sides: 5 }), dyed(STRING, '#e8703c', '#ffe0a0'))),
      look({ turn: [6, -10, 0] }),
    ];
  },
};
