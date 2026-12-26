/** The Threshold: everything here was part of the gate. Old oak, black iron, one lamp still burning. */
import { around, at, bit, both, fine, mirror, rough, speckle, studs } from '../bits.js';
import { GRIP, POMMEL, plated, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, PEGBOX, NECK, lute } from '../lutes.js';
import { HANDLE, mace } from '../maces.js';
import { box, circle, cone, cyl, dodeca, ico, isPicture, lathe, slab, taper, torusOf, tube } from '../shapes.js';
import { SHAFT, orb, staff } from '../staffs.js';
import { S, dyed, stuff } from '../stuff.js';

const OLD_OAK = dyed(S.oak, '#4a2a20', '#b87c4a');
/** The iron of the knocker, worn bright by hands. */
const HOUND = dyed(S.steel, '#4c5884', '#e4ecfa');
const EARTH = stuff('moss', '#2a1a1e', '#8a5c44');
const ROOT = stuff('bark', '#7a4c30', '#f0cc94');
/** Rubbed bare where the door swung. */
const HINGE = dyed(S.iron, '#3c4262', '#b4c0dc');
/** An iron strap across a beam, bent round its edges, two nails. */
const strap = (y, w, d, h = 0.09) => [bit(box(w, h, d), S.iron, { p: [0, y, 0] }), studs([[-w * 0.3, y, d / 2 + 0.01], [w * 0.3, y, d / 2 + 0.01]], 0.028, S.steel)];

export default {
  // The beam that barred the gate. Somebody ground one end to an edge; the bracket it lay in became the guard.
  'en2.sword': () => [
    sword({
      blade: [
        speckle(bit(slab([[-0.17, 0.02], [0.17, 0.02], [0.18, 0.98], [-0.17, 1.42]], 0.17, 0.03), OLD_OAK, { vary: 0.2 }), '#8a5432', 0.12, 4),
        // The ground edge: bright iron let into the wood.
        bit(slab([[0.13, 0.12], [0.27, 0.2], [0.29, 0.98], [-0.19, 1.62], [-0.19, 1.4], [0.14, 0.96]], 0.2, 0.06), S.steel, { tag: 'edge' }),
        strap(0.36, 0.4, 0.23), strap(0.8, 0.4, 0.23),
      ],
      guard: [bit(slab([[-0.38, 0.3], [-0.28, 0.3], [-0.26, 0.09], [0.26, 0.09], [0.28, 0.3], [0.38, 0.3], [0.37, -0.03], [-0.37, -0.03]], 0.2, 0.035), S.iron), studs([[-0.32, 0.2, 0.1], [0.32, 0.2, 0.1]], 0.035, S.brass)],
      grip: GRIP.rag({ of: S.sacking, tail: 0.3 }),
      pommel: bit(taper(0.17, 0.2, 0.14, 0.17, 0.2), OLD_OAK, { p: [0, -0.05, 0] }),
    }),
    look({ lean: -46, roll: 24 }),
  ],

  // Two that lost their door: a strap hinge with its scrolls, and the latch with the handle everybody pressed.
  'f1.daggers': () => {
    const scroll = (y, k) => both((s) => bit(tube([[s * 0.06, y, 0], [s * 0.3 * k, y + 0.16, 0], [s * 0.46 * k, y + 0.02, 0], [s * 0.38 * k, y - 0.14, 0], [s * 0.26 * k, y - 0.06, 0]], (t) => 0.062 - 0.02 * t, { steps: 9, sides: 6 }), HINGE, { ao: 0 }));
    return pair(
      [
        plated([[-0.9, 0], [0.9, 0], [0.6, 0.62], [1.25, 0.76], [0, 1], [-1.25, 0.76], [-0.6, 0.62]], { long: 1.25, wide: 0.15, thick: 0.1, of: HINGE, back: '#4a5478' }),
        scroll(0.34, 1),
        fine(() => studs([[0, 0.26, 0.06], [0, 0.52, 0.06]], 0.045, S.brass)),
        // Three knuckles round the pin: they are the guard.
        [-0.24, 0, 0.24].map((x, i) => bit(cyl(0.14, 0.14, 0.2, 9).rotateZ(Math.PI / 2), i % 2 ? S.brass : S.iron, { p: [x, 0, 0] })),
        bit(cyl(0.055, 0.055, 0.86, 7).rotateZ(Math.PI / 2), S.steel),
        GRIP.cord({ of: S.dark, wound: S.leather }), at(POMMEL.ring({ of: S.iron, r: 0.09 }), { p: [0, -0.36, 0] }),
      ],
      [
        // The bar, and the beak that fell into the catch.
        plated([[-0.6, 0], [0.6, 0], [0.6, 0.6], [2.5, 0.66], [2.6, 0.8], [1.5, 0.84], [0.5, 1], [-0.6, 0.86]], { long: 1.15, wide: 0.13, thick: 0.13, of: S.steel }),
        // The thumb goes here.
        bit(slab([[-0.2, 0.06], [0.2, 0.06], [0.2, -0.06], [-0.2, -0.06]], 0.24, 0.03), S.brass), bit(slab(circle(0.15, 10), 0.08, 0.025), S.brass, { p: [-0.26, 0.05, 0], r: [0, 0, 0] }),
        bit(tube([[0.12, 0, 0], [0.4, -0.06, 0], [0.46, -0.26, 0], [0.32, -0.46, 0], [0.02, -0.48, 0]], 0.055, { steps: 10, sides: 6 }), S.brass),
        GRIP.turned({ of: S.redwood }), at(POMMEL.ball({ of: S.brass, r: 0.09 }), { p: [0, -0.38, 0] }),
      ],
      { pose: [{ p: [0.42, -0.42, 0.1], r: [0, 14, -8] }, { p: [-0.5, 0.36, -0.1], r: [0, 12, 172] }] },
    );
  },

  // Pulled out of the ground and carried head down: the earth it stood in is still on it, something in there glows, and a board of the
  // gate still hangs on its hinge.
  'f1.staff': () => [
    staff({
      shaft: [
        SHAFT.square({ of: OLD_OAK, fit: S.iron, r: 0.105 }),
        at([
          bit(slab([[0.1, 0.06], [-0.52, 0.045], [-0.62, 0], [-0.52, -0.045], [0.1, -0.06]], 0.06, 0.015), S.iron, { p: [0, 0, 0.12] }),
          bit(slab([[-0.2, 0.22], [-0.62, 0.2], [-0.5, 0.1], [-0.7, 0.04], [-0.54, -0.04], [-0.64, -0.16], [-0.2, -0.2]], 0.1, 0.025), S.redwood, { p: [0, 0, 0.05], vary: 0.16 }),
          fine(() => studs([[-0.28, 0, 0.16], [-0.46, 0, 0.16]], 0.032, S.steel)),
        ], { p: [0, -0.36, 0] }),
      ],
      // In the hand it is a little smaller, or its roots leave the hero page.
      head: at([
        bit(taper(0.26, 0.4, 0.42, 0.26, 0.36), OLD_OAK, { p: [0, 0.18, 0], vary: 0.18 }),
        // The root ball: a wide flat clod
        [[0, 0.5, 0, 0.32], [-0.3, 0.5, 0.05, 0.22], [0.31, 0.5, 0.04, 0.23]].map(([x, y, z, r], i) => rough(bit(dodeca(r), EARTH, { p: [x, y, z], r: [i * 40, i * 25, 0], s: [1, 0.85, 1], vary: 0.3 }), 0.03, i + 1)),
        // Roots as thick as an arm, torn off at their ends
        [[[-0.2, 0.52], [-0.58, 0.66], [-0.74, 0.96], [-1, 1.02]], [[-0.1, 0.62], [-0.26, 0.98], [-0.18, 1.22], [-0.36, 1.46]], [[0.1, 0.62], [0.2, 0.94], [0.42, 1.12], [0.36, 1.4]], [[0.22, 0.52], [0.6, 0.6], [0.72, 0.86], [0.98, 0.84]]].map((way, i) => bit(tube(way.map(([x, y], k) => [x, y, 0.05 + k * 0.03 * (i % 2 ? 1 : -1)]), (t) => 0.12 * (1 - t) ** 0.8 + 0.022, { steps: 10, sides: 6 }), ROOT, { ao: 0, vary: 0.18 })),
        fine(() => [[[-0.7, 0.92], [-0.6, 1.1], [-0.68, 1.24]], [[0.24, 1.0], [0.08, 1.12], [0.06, 1.28]], [[0.68, 0.8], [0.8, 0.66], [0.94, 0.62]]].map((way) => bit(tube(way.map(([x, y]) => [x, y, 0.08]), (t) => 0.05 * (1 - t) + 0.012, { steps: 6, sides: 5 }), ROOT, { ao: 0 }))),
        // What the roots had hold of
        orb('#ffb43a', [0.02, 0.62, 0.27], 0.18, { shape: dodeca(0.18), power: 1.5, white: 0.1 }),
        strapAround(0.0),
      ], { s: isPicture() ? 1 : 0.86 }),
    }),
    look({ lean: -34, roll: 14 }),
  ],

  // The ring of the great door, and the hound that has held it in its teeth since the door was hung. It will not let go now.
  'en2.mace': () => [
    mace({
      handle: HANDLE.iron({ of: S.iron }),
      head: at([
        // It looks away from whoever carries it.
        mirror([
          at(at([
            bit(ico(0.32, 1), HOUND, { p: [0, 0.02, -0.02], s: [0.9, 0.86, 1.05] }),
            // A blunt muzzle, the lips hanging, and the jaw under it
            bit(slab([[-0.1, 0.13], [0.34, 0.09], [0.4, -0.02], [0.36, -0.2], [0.1, -0.24], [-0.1, -0.1]], 0.34, 0.06), HOUND, { p: [0, 0, 0.2], r: [0, -90, 0] }),
            bit(slab([[-0.1, 0], [0.28, -0.1], [0.3, -0.2], [0, -0.22], [-0.2, -0.1]], 0.24, 0.04), HOUND, { p: [0, -0.2, 0.16], r: [0, -90, 0], low: '#38426a' }),
            bit(ico(0.1, 1), S.gunmetal, { p: [0, 0.09, 0.6], s: [1.15, 0.85, 0.8] }),
            both(() => [
              // Ears that hang: a hound, not a wolf
              bit(slab([[-0.12, 0.08], [0.1, 0.1], [0.17, -0.14], [0.12, -0.44], [-0.04, -0.5], [-0.17, -0.3]], 0.09, 0.03), HOUND, { p: [0.33, 0.2, -0.1], r: [0, -90, 0], low: '#26305c', tip: '#6478b4' }),
              bit(ico(0.065), S.amber, { p: [0.2, 0.12, 0.23] }),
                            fine(() => bit(cone(0.04, 0.13, 5), S.ivory, { p: [0.13, -0.24, 0.46], r: [180, 0, 0] })),
            ]),
            bit(taper(0.36, 0.42, 0.5, 0.4, 0.46), HOUND, { p: [0, -0.28, -0.2], r: [30, 0, 0], low: '#38426a' }),
          ], { r: [0, 90, 0], s: 1.2 }), { p: [0.05, 0.62, 0], r: [0, 0, 12] }),
          at(bit(torusOf(0.33, 0.085, 22), S.brass), { p: [0.66, 0.3, 0], r: [0, 32, 0] }),
        ]),
        // Its collar
        bit(lathe([[0.27, -0.06], [0.33, -0.02], [0.31, 0.12], [0.25, 0.14]], 11), S.redhide, { p: [0, 0.06, 0], r: [0, 0, 6] }),
        clockwise(8, 0.33, 0.1),
        bit(cyl(0.2, 0.15, 0.12, 9), S.brass, { p: [0, -0.06, 0], tag: 'trim' }),
      ], { s: isPicture() ? 1 : 0.88 }),
    }),
    look({ lean: 24, roll: 16, tilt: 6 }),
  ],

  // Nobody wrote. The flap makes a good sound hole, and one letter is stuck in it.
  'f1.lute': () => [
    lute({
      body: BODY.box({ wood: dyed(S.redwood, '#5a1018', '#d8483a'), face: dyed(S.redwood, '#7a1420', '#e8563c'), rim: S.iron, hole: [0, 0.6, 0.01] }),
      neck: NECK.bound({ of: S.iron, wound: S.brass }),
      head: PEGBOX.scroll({ of: S.iron, peg: S.brass }),
      strings: 3,
      more: [
        bit(box(0.62, 0.3, 0.07), S.brass, { p: [0, -0.02, 0.1] }),
        bit(box(0.48, 0.12, 0.04), S.ink, { p: [0, 0.03, 0.13] }),
        at(bit(box(0.52, 0.16, 0.035), S.brass), { p: [0, 0.14, 0.2], r: [-52, 0, 0] }),
        at([bit(box(0.46, 0.38, 0.025), S.paper), fine(() => bit(slab([[-0.23, 0.19], [0.23, 0.19], [0, -0.02]], 0.03, 0.006), dyed(S.paper, '#b89868', '#e8d4a8'))), bit(ico(0.055), S.ruby, { p: [0, 0, 0.02], s: [1, 1, 0.6] })], { p: [-0.1, -0.16, 0.2], r: [-14, 0, 13] }),
        // A roof with broad eaves keeps the rain off.
        bit(slab([[-0.76, 0.24], [0, 0.66], [0.76, 0.24], [0.7, 0.14], [0, 0.52], [-0.7, 0.14]], 0.46, 0.03), S.iron, { p: [0, 0.02, -0.06] }),
      ],
    }),
    look({ lean: 28, roll: -24 }),
  ],
};

/** The iron shoe where the post was cut to be carried. */
function strapAround(y) {
  return bit(taper(0.3, 0.3, 0.1, 0.3, 0.3), S.iron, { p: [0, y, 0], tag: 'trim' });
}
/** Studs round a collar, points out. */
function clockwise(n, r, y) {
  return around(n, () => bit(cone(0.05, 0.13, 5), S.bright, { p: [r + 0.04, y, 0], r: [0, 0, -90] }));
}
