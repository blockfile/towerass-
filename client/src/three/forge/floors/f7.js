/** The Whispering Mile: whatever is said here comes back. */
import { at, bit, both, cord, fine, rope, rough } from '../bits.js';
import { plated } from '../blades.js';
import { look, pair } from '../frame.js';
import { HANDLE, mace } from '../maces.js';
import { box, circle, cyl, ico, isPicture, lathe, slab, torusOf, tube } from '../shapes.js';
import { S, dyed } from '../stuff.js';

const BURL = dyed(S.oak, '#7a4422', '#f0bc7c');
const HEARTWOOD = dyed(S.redwood, '#4a1c14', '#a85434');

/** A tin can with a blade through its bottom; the hand goes in where one used to speak. */
function can(label, sign) {
  const r = 0.27;
  return [
    plated([[-0.7, 0], [0.7, 0], [0.62, 0.12], [1.05, 0.46], [0, 1], [-1.05, 0.46], [-0.62, 0.12]], { long: 1.16, wide: 0.17, thick: 0.11, of: S.steel, back: '#4a6cb4' }),
    bit(lathe([[0.07, 0.1], [r * 0.92, 0.08], [r, 0.04], [r, -0.46], [r * 1.06, -0.5], [r * 0.9, -0.5], [r * 0.9, -0.44]], 16), S.copper, { tag: 'trim', low: '#9a5634', tip: '#ffc49c' }),
    // Beaten ribs, and what the can once held
    [0.0, -0.4].map((y) => bit(torusOf(r * 1.01, 0.026, 18).rotateX(Math.PI / 2), S.copper, { p: [0, y, 0], ao: 0 })),
    bit(lathe([[r * 1.03, -0.35], [r * 1.05, -0.34], [r * 1.05, -0.07], [r * 1.03, -0.06]], 18), label, { vary: 0.05, ao: 0 }),
    fine(() => at(sign, { p: [0, -0.2, r * 1.08], s: 1.15 })),
    bit(cyl(r * 0.88, r * 0.88, 0.03, 14), S.ink, { p: [0, -0.42, 0] }),
    bit(cyl(0.055, 0.055, 0.5, 7), S.dark, { p: [0, -0.32, 0] }), cord(0.062, -0.54, -0.44, 2, S.linen, 0.02), bit(ico(0.09), S.linen, { p: [0, -0.6, 0] }),
    // The string is tied round the root of the blade.
    cord(0.1, 0.08, 0.17, 2, S.linen, 0.03),
  ];
}

export default {
  // Two cans and a string: the oldest way to talk down the mile. What went in at one end came out at the other, sharpened.
  'fo2.daggers': () => [
    ...pair(
      can(S.red, [bit(slab([[-0.13, 0], [-0.06, 0.065], [0, 0.04], [0.06, 0.065], [0.13, 0], [0, -0.075]], 0.03, 0.012), S.paper), bit(box(0.17, 0.018, 0.03), S.ink, { p: [0, 0.005, 0.012] })]),
      can(dyed(S.blue, '#0c4a5c', '#38b0b8'), [bit(slab(circle(0.085, 12, 0, 0.01).map(([x, y]) => [x, y * 1.25]), 0.03, 0.012), S.paper), bit(tube([[0.045, 0.05, 0], [-0.01, 0.08, 0], [-0.045, 0.02, 0], [0.01, -0.01, 0], [-0.02, -0.06, 0]], 0.014, { steps: 10, sides: 5 }), S.ink, { p: [0, 0, 0.02] })]),
      { pose: [{ p: [0.5, -0.02, 0.1], r: [14, 12, -36] }, { p: [-0.5, -0.02, -0.1], r: [14, -12, 36] }] },
    ),
    // From one to the other, with the slack of a conversation that has stopped
    fine(() => [rope([[0.5, 0.08, 0.2], [0.24, 0.02, 0.32], [0.06, -0.34, 0.34], [-0.1, -0.02, 0.3], [0.02, 0.2, 0.26], [0.12, -0.06, 0.24], [-0.1, -0.2, 0.2], [-0.32, 0.02, 0.14], [-0.54, 0.1, 0.02]], 0.026, S.linen, { turns: 20, steps: 90 })]),
  ],

  // The tree grew round something it did not like, for two hundred years, and by then it had a face.
  'fo2.mace': () => [
    mace({
      handle: HANDLE.branch({ of: S.bark }),
      head: at([
        // It looks at whoever stands in front of its bearer.
        at([
          rough(bit(ico(0.56, isPicture() ? 2 : 1), S.bark, { p: [0, 0.06, -0.1], s: [1.05, 1, 0.86], vary: 0.2 }), 0.03, 4),
          bit(ico(0.47, isPicture() ? 2 : 1), BURL, { p: [0, 0, 0.08], s: [1, 0.98, 0.84], vary: 0.12 }),
          rough([bit(ico(0.16, 1), S.bark, { p: [-0.54, 0.34, -0.04], s: 1.25 }), bit(ico(0.15, 1), S.bark, { p: [0.56, 0.2, -0.06] }), bit(ico(0.16, 1), S.bark, { p: [0.3, 0.52, -0.06], s: 1.06 })], 0.02, 7),
          // The nose is what one remembers.
          bit(ico(0.16, 1), BURL, { p: [0, 0.08, 0.46], s: [0.8, 1.38, 0.96], low: '#a05c30', tip: '#ffd49c' }), bit(ico(0.19, 1), dyed(S.oak, '#b0502c', '#ffb888'), { p: [0, -0.08, 0.6], s: [1.15, 0.95, 0.95] }),
          both(() => [
            // One eye open, one eye shut to a slit would be a wink. Both are open, just.
            bit(ico(0.15, 1), HEARTWOOD, { p: [0.23, 0.13, 0.4], s: [1.1, 0.85, 0.5], low: '#2a1014', tip: '#5a2c20' }), bit(ico(0.095, 1), S.amber, { p: [0.22, 0.11, 0.44], s: [1.1, 0.8, 0.6], low: '#e08a18', tip: '#fff0a0' }), bit(ico(0.04, 1), S.ink, { p: [0.2, 0.1, 0.5] }),
            bit(ico(0.15, 1), BURL, { p: [0.32, -0.12, 0.36], low: '#a05c30', tip: '#ffd49c' }),
            // Brow and moustache of moss
            bit(tube([[-0.02, 0.23, 0.52], [0.16, 0.33, 0.48], [0.34, 0.31, 0.38], [0.52, 0.14, 0.22]], (t) => 0.115 * (1 - t) ** 0.4 + 0.012, { steps: 8, sides: 6 }), S.moss, { vary: 0.26, ao: 0 }),
            bit(tube([[0.0, -0.24, 0.56], [0.2, -0.26, 0.52], [0.4, -0.4, 0.4], [0.5, -0.66, 0.3]], (t) => 0.14 * (1 - t) ** 0.6 + 0.012, { steps: 8, sides: 6 }), S.moss, { vary: 0.26, ao: 0 }),
          ]),
          // Beard, blown to one side
          [[-0.18, 0, -0.78], [0.02, 0.05, -0.96], [0.2, 0, -0.8]].map(([x, z, y]) => bit(tube([[x, -0.36, 0.36 + z], [x * 1.2 - 0.02, -0.6, 0.36 + z], [x * 1.1 - 0.1, y, 0.28 + z]], (t) => 0.15 * (1 - t) ** 0.6 + 0.01, { steps: 6, sides: 6 }), S.moss, { vary: 0.26, ao: 0, low: '#5a8a2c', tip: '#2f5a20' })),
          // The last twig on his head
          bit(tube([[-0.06, 0.52, -0.06], [-0.1, 0.74, -0.04], [0.02, 0.86, 0], [0, 0.98, 0]], (t) => 0.06 - 0.03 * t, { steps: 7, sides: 6 }), S.bark),
          bit(slab([[0, 0], [0.12, 0.1], [0.07, 0.3], [-0.06, 0.24], [-0.08, 0.1]], 0.04, 0.012), S.leaf, { p: [0, 0.94, 0.0], r: [0, 0, -58] }),
        ], { p: [0, 0.6, 0], r: [4, isPicture() ? -16 : 10, 4], s: 1.12 }),
      ], { s: isPicture() ? 1.1 : 0.82 }),
    }),
    look({ lean: -20, roll: 0, tilt: 4 }),
  ],
};
