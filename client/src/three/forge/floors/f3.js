/** The Sunken Barracks: what forty men had in one room. Everything was polished, numbered and in its place. */
import { at, bit, both, fine, studs } from '../bits.js';
import { GRIP, POMMEL, halves, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { lute, NECK, PEGBOX } from '../lutes.js';
import { HANDLE, mace } from '../maces.js';
import { box, circle, cone, cyl, ico, isPicture, lathe, path, sheet, slab, taper, torusOf, tube } from '../shapes.js';
import { LONG, R, orb, staff } from '../staffs.js';
import { S, dyed, stuff } from '../stuff.js';

const ARMY = dyed(S.oak, '#24402c', '#86a85c');
const FROG = stuff('leather', '#1c6a34', '#a8e060');

export default {
  // Never drawn in anger. The sergeant measured buttons, blankets and beards with it: a scale on the blade and two jaws.
  'f3.sword': () => {
    const steel = { color: halves(S.bright, S.bright.back, 0.3), tag: 'edge', ao: 0.04, vary: 0.05 };
    return [
      sword({
        blade: [
          bit(slab([[-0.15, 0.04], [0.15, 0.04], [0.15, 1.1], [0.38, 1.08], [0.5, 0.92], [0.62, 1.02], [0.56, 1.24], [0.2, 1.36], [-0.02, 1.62], [-0.15, 1.4]], 0.12, 0.045), S.bright, steel),
          // The jaw that slides, and the screw that holds it.
          bit(slab([[-0.24, 0.3], [0.24, 0.3], [0.52, 0.38], [0.62, 0.58], [0.5, 0.68], [0.36, 0.52], [0.24, 0.54], [-0.24, 0.54]], 0.2, 0.035), S.brass),
          bit(cyl(0.05, 0.05, 0.16, 7).rotateZ(Math.PI / 2), S.steel, { p: [-0.3, 0.42, 0] }), bit(cyl(0.09, 0.09, 0.07, 9).rotateZ(Math.PI / 2), S.brass, { p: [-0.38, 0.42, 0] }),
          // One button of the right size.
          bit(cyl(0.125, 0.125, 0.09, 14).rotateX(Math.PI / 2), S.gold, { p: [0.5, 0.8, 0] }),
          fine(() => [bit(torusOf(0.1, 0.022, 16), S.gold, { p: [0.5, 0.8, 0.05] }), ...[[-0.03, 0], [0.03, 0]].map(([x, y]) => bit(ico(0.018), S.ink, { p: [0.5 + x, 0.8 + y, 0.06] }))]),
          fine(() => path(13, (t) => t).map((t, i) => bit(box(i % 3 ? 0.08 : 0.15, 0.022, 0.02), S.ink, { p: [-0.13 + (i % 3 ? 0.04 : 0.075), 0.62 + t * 0.72, 0.06] }))),
        ],
        guard: [bit(slab([[-0.3, 0.07], [0.3, 0.07], [0.36, 0], [0.3, -0.07], [-0.3, -0.07], [-0.36, 0]], 0.2, 0.04), S.brass)],
        grip: GRIP.cord({ of: S.redhide, wound: S.gold }),
        pommel: POMMEL.tassel({ of: S.red, knot: S.gold }),
      }),
      look({ lean: -45, roll: 16 }),
    ];
  },

  // They hung on the rail over the stove, and nobody else was allowed to touch them.
  'en2.daggers': () => {
    const haft = (top) => [
      bit(slab([[-0.09, 0], [0.09, 0], [0.1, -0.28], [0.12, -0.46], [0, -0.53], [-0.1, -0.46], [-0.08, -0.28]], 0.15, 0.045), S.redwood),
      studs([[0, -0.1, 0.07], [0, -0.26, 0.07], [0, -0.42, 0.07]], 0.028, S.brass),
      bit(cyl(0.1, 0.09, 0.09, 8), top, { p: [0, 0.03, 0], tag: 'trim' }),
      fine(() => bit(torusOf(0.085, 0.026, 12), S.iron, { p: [0, -0.63, 0] })),
    ];
    return pair(
      // For cutting: broad at the heel, straight along the back.
      [bit(slab([[-0.07, 0.06], [0.06, 0.06], [0.08, 0.14], [0.4, 0.15], [0.42, 0.34], [0.34, 0.7], [0.12, 1.04], [-0.08, 1.24], [-0.09, 0.5]], 0.1, 0.045), S.bright, { color: halves(S.bright, S.bright.back, 0.34), tag: 'edge', ao: 0.04, vary: 0.05 }), haft(S.steel)],
      // For holding still what is being cut.
      [
        bit(cyl(0.05, 0.06, 0.36, 7), S.iron, { p: [0, 0.22, 0] }),
        both((s) => bit(tube([[0, 0.38, 0], [s * 0.13, 0.44, 0], [s * 0.16, 0.62, 0.02], [s * 0.15, 1.24, 0.1]], (t) => 0.078 * (1 - t * 0.78), { steps: 12, sides: 7 }), S.steel, { tag: 'edge' })),
        haft(S.steel),
      ],
      { pose: [{ p: [0.36, 0.44, 0.06], r: [0, -14, 176] }, { p: [-0.32, 0.44, -0.06], r: [0, 14, 184] }] },
    );
  },

  // It stood in the water of the lower stair, a red foot and a white foot at a time. Since then a frog has been sitting on it, and it
  // is the frog that does the sounding.
  'en2.staff': () => {
    const r = R(0.1);
    const step = isPicture() ? 0.3 : 0.5;
    const low = -LONG();
    const n = Math.round(-low / step);
    return [
      staff({
        shaft: Array.from({ length: n }, (_, i) => bit(cyl(r, r, -low / n, 9), i % 2 ? S.linen : S.red, { p: [0, ((i + 0.5) * low) / n, 0], ao: 0 })),
        head: [
          bit(cyl(0.3, 0.2, 0.12, 9), S.brass, { p: [0, 0.03, 0], tag: 'trim' }),
          // Pegs to read it by in the dark
          [-0.3, -0.6].map((y) => bit(cyl(0.034, 0.034, 0.46, 6).rotateZ(Math.PI / 2), S.brass, { p: [0, y, 0] })),
          at([
            bit(ico(0.36, 1), FROG, { p: [0, 0.3, -0.08], s: [1.05, 0.92, 1] }),
            // Wide head, wide mouth, eyes on top
            bit(ico(0.36, 1), FROG, { p: [0, 0.56, 0.08], s: [1.25, 0.66, 0.95] }),
            bit(tube([[-0.44, 0.56, 0.16], [-0.24, 0.5, 0.37], [0, 0.49, 0.44], [0.24, 0.5, 0.37], [0.44, 0.56, 0.16]], 0.028, { steps: 10, sides: 5 }), dyed(S.ink, '#1c3020', '#2c4a30')),
            both(() => [
              bit(ico(0.15, 1), FROG, { p: [0.25, 0.8, 0.08] }), bit(ico(0.115, 1), S.amber, { p: [0.27, 0.82, 0.17] }), bit(ico(0.06), S.ink, { p: [0.28, 0.82, 0.27], s: [1.2, 0.6, 0.6] }),
              // Haunch and shank, folded; a hand on the rim
              bit(ico(0.25), FROG, { p: [0.4, 0.22, -0.06], s: [0.75, 0.8, 1.1], low: '#1e5a30' }),
              bit(tube([[0.42, 0.12, -0.18], [0.6, 0.02, 0.06], [0.48, -0.02, 0.26]], (t) => 0.09 - 0.03 * t, { steps: 6, sides: 6 }), FROG),
              bit(tube([[0.24, 0.34, 0.2], [0.3, 0.14, 0.34], [0.2, 0.04, 0.36]], 0.055, { steps: 5, sides: 5 }), FROG),
            ]),
            // It is about to say something.
            orb('#ffc84a', [0, 0.28, 0.36], 0.23, { power: 1.3, white: 0.12 }),
          ], { p: [0, 0.08, 0], s: 1.06 }),
        ],
      }),
      look({ lean: -20, roll: -22 }),
    ];
  },

  // Bunk seventeen, upper left. The knob is worn smooth by a hand that reached for it every morning.
  'f3.mace': () => {
    const WORN = dyed(S.honey, '#8a4a1c', '#f0b868');
    return [
      mace({
        handle: [HANDLE.wood({ of: WORN, fit: S.iron }), at([bit(cyl(0.05, 0.04, 0.3, 7), S.steel, { p: [0, -0.15, 0] }), fine(() => bit(tube(path(26, (t) => [Math.cos(t * 26) * 0.07, -0.03 - t * 0.27, Math.sin(t * 26) * 0.07]), 0.026, { steps: 60, sides: 5 }), S.steel)), bit(cone(0.045, 0.1, 7), S.steel, { p: [0, -0.34, 0], r: [180, 0, 0] })], { p: [0, -1.06, 0] })],
        head: [
          bit(taper(0.34, 0.32, 0.52, 0.34, 0.32), WORN, { p: [0, 0.26, 0], vary: 0.14 }),
          bit(lathe([[0.2, 0.5], [0.25, 0.55], [0.12, 0.64], [0.22, 0.72], [0.33, 0.88], [0.34, 1.02], [0.24, 1.2], [0.08, 1.28], [0, 1.28]], 13), WORN),
          // The rails it held, broken off on one side and sawn on the other
          at(bit(slab([[-0.08, 0], [0.6, 0], [0.5, 0.09], [0.68, 0.15], [0.48, 0.22], [0.58, 0.3], [-0.08, 0.3]], 0.16, 0.035), WORN, { low: '#a86a34', tip: '#ffe0a0' }), { p: [0.16, 0.13, 0] }),
          bit(box(0.5, 0.28, 0.15), WORN, { p: [-0.38, 0.26, 0] }),
          // Angle irons
          both(() => [bit(box(0.1, 0.34, 0.39), S.iron, { p: [0.15, 0.26, 0] }), bit(box(0.24, 0.1, 0.2), S.iron, { p: [0.28, 0.26, 0] })]),
          studs([[-0.3, 0.26, 0.11], [0.3, 0.26, 0.11]], 0.045, S.brass),
          // A strip of the mattress is still tied to it.
          at([bit(torusOf(0.13, 0.05, 10).rotateY(Math.PI / 2), S.linen), ...[-0.07, 0, 0.07].map((x, i) => bit(sheet((u, v) => [x - 0.037 + u * 0.074 + 0.05 * Math.sin(v * 4) + v * 0.05 * i, -v * (0.5 - Math.abs(x)), 0.1 + 0.05 * Math.sin(v * 5 + 1)], 1, 7), i % 2 ? S.blue : S.linen))], { p: [-0.5, 0.24, 0.02], s: 1.15 }),
        ],
      }),
      look({ lean: -34, roll: 18 }),
    ];
  },

  // Everything a man owned was in it. Laid on its back and strung, it still smells of soap.
  'en2.lute': () => {
    const [w, h, d] = [0.44, 0.44, 0.34];
    const wall = (x, y, a, b) => bit(box(a, b, d), ARMY, { p: [x, y, -d / 2 + 0.1] });
    const corner = (x, y) => bit(box(0.15, 0.15, d + 0.05), S.brass, { p: [x, y, -d / 2 + 0.1] });
    return [
      lute({
        body: [
          { joint: { top: h - 0.1, bridge: -0.4 } },
          bit(box(w * 2, h * 2, 0.05), dyed(S.pale, '#6a4628', '#c89058'), { p: [0, -0.1, 0.08 - d] }),
          wall(-w, -0.1, 0.09, h * 2), wall(w, -0.1, 0.09, h * 2), wall(0, h - 0.1, w * 2, 0.09), wall(0, -h - 0.1, w * 2, 0.09),
          [[-w, h - 0.1], [w, h - 0.1], [-w, -h - 0.1], [w, -h - 0.1]].map(([x, y]) => corner(x, y)),
          // The bridge is the tray that was in the top.
          bit(box(w * 2, 0.09, 0.08), S.brass, { p: [0, -0.4, 0.07], tag: 'trim' }),
        ],
        neck: NECK.plain({ of: ARMY, fret: S.brass }),
        head: PEGBOX.paddle({ of: ARMY }),
        more: [
          // Blanket, rolled as ordered
          bit(cyl(0.13, 0.13, 0.7, 10).rotateZ(Math.PI / 2), S.redhide, { p: [0, -0.2, -0.08] }), fine(() => both(() => bit(torusOf(0.13, 0.022, 14).rotateY(Math.PI / 2), S.linen, { p: [0.2, -0.2, -0.08] }))),
          // A mug
          bit(lathe([[0.1, 0], [0.12, 0.02], [0.11, 0.24], [0.09, 0.22], [0.08, 0.04]], 9), S.steel, { p: [-0.24, 0, -0.06] }), fine(() => bit(torusOf(0.07, 0.022, 10), S.steel, { p: [-0.11, 0.12, -0.06] })),
          // The lid stands open like a door; somebody at home is pinned to it.
          at([
            bit(box(w * 1.9, h * 2.06, 0.07), ARMY, { p: [w * 0.95, 0, 0] }),
            [[0.08, h - 0.05], [w * 1.86, h - 0.05], [0.08, -h + 0.05], [w * 1.86, -h + 0.05]].map(([x, y]) => bit(box(0.16, 0.16, 0.1), S.brass, { p: [x, y, 0] })),
            fine(() => [bit(box(0.4, 0.5, 0.02), S.paper, { p: [w * 0.95, 0.04, 0.05], r: [0, 0, -5] }), bit(slab(circle(0.1, 12), 0.03, 0.01), S.ink, { p: [w * 0.95, 0.12, 0.07] }), bit(slab([[-0.15, -0.14], [0.15, -0.14], [0.09, 0.02], [-0.09, 0.02]], 0.03, 0.01), S.red, { p: [w * 0.95, 0, 0.07] })]),
          ], { p: [w + 0.03, -0.1, 0.08], r: [0, -38, 0] }),
        ],
      }),
      look({ lean: -30, roll: -18 }),
    ];
  },
};
