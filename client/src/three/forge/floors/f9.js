/** Where Lanterns Drown: what grows, sings and is lost at the edge of black water. */
import { around, at, bit, fine, rough } from '../bits.js';
import { GRIP, sword } from '../blades.js';
import { look } from '../frame.js';
import { NECK, PEGBOX, hollowed, lute } from '../lutes.js';
import { cyl, ico, isPicture, lathe, path, slab, tube } from '../shapes.js';
import { LONG, R, orb, staff } from '../staffs.js';
import { S, dyed, glow } from '../stuff.js';

const ANTLER = dyed(S.horn, '#9a6430', '#fff8e0');
const STEM = dyed(S.ivory, '#b0a070', '#fffbe4');
const CRICKET = dyed(S.greenhide, '#3c8a24', '#c4f06a');

export default {
  // He dropped it at the water, as he did every spring. The tine over the brow is the guard, the beam has been ground along its back.
  'fo2.sword': () => {
    const tine = (way, r) => bit(tube(way.map(([x, y]) => [x, y, 0]), (t) => r * (1 - t) ** 0.65 + 0.008, { steps: 9, sides: 7 }), ANTLER, { ao: 0, low: '#c49a68', tip: '#fffbe8' });
    return [
      sword({
        blade: [
          bit(tube([[0, -0.02, 0], [0.05, 0.3, 0], [0.12, 0.62, 0], [0.06, 0.98, 0], [-0.12, 1.26, 0], [-0.36, 1.5, 0]], (t) => 0.15 * (1 - t) ** 0.55 + 0.01, { steps: 22, sides: 8, squash: 0.8 }), ANTLER, { ao: 0 }),
          // The ground edge along the outer curve
          bit(slab([...path(12, (t) => { const y = 0.16 + t * 1.24; return [0.09 + 0.1 * Math.sin(Math.min(1, t * 1.25) * 3) - 0.5 * Math.max(0, t - 0.5) ** 1.6, y]; }), ...path(12, (t) => { const q = 1 - t; const y = 0.16 + q * 1.24; return [0.17 + 0.2 * Math.sin(Math.min(1, q * 1.2) * 3) ** 0.8 - 0.56 * Math.max(0, q - 0.5) ** 1.6, y]; }).slice(1, -1)].reverse(), 0.06, 0.028), S.steel, { tag: 'edge', low: '#7a9ae0', tip: '#e8f4ff' }),
          tine([[0.02, 0.5], [-0.14, 0.62], [-0.3, 0.84], [-0.34, 1.06]], 0.105), tine([[0.06, 0.92], [-0.06, 1.0], [-0.12, 1.14]].map(([x, y]) => [x - 0.02, y]), 0.05),
        ],
        // The burr, and the tine over the brow
        guard: [
          tine([[0, 0.05], [-0.22, 0.0], [-0.46, 0.12], [-0.56, 0.38]], 0.12), tine([[0.02, 0.05], [0.16, 0.02], [0.27, 0.1]], 0.075),
          rough(bit(lathe([[0.09, -0.09], [0.17, -0.05], [0.19, 0.02], [0.12, 0.08]], 11), ANTLER, { low: '#6a4228', tip: '#d8a870', vary: 0.24, tag: 'trim' }), 0.018, 5),
        ],
        grip: GRIP.cord({ of: dyed(S.bluehide, '#0c5c6a', '#4cc0c8'), wound: S.redhide, n: 4, r: 0.085 }),
        pommel: [rough(bit(ico(0.155, 1), ANTLER, { s: [1.1, 0.7, 1.1], low: '#6a4228', tip: '#d8a870' }), 0.02, 2)],
      }),
      look({ lean: -38, roll: 16 }),
    ];
  },

  // It came up beside the water overnight, as tall as a shepherd. The small one shows where one is about to step.
  'fo2.staff': () => {
    const cap = (r, h) => [
      bit(lathe([[r * 0.24, -0.02], [r * 0.86, -0.05], [r, 0], [r * 0.97, h * 0.22], [r * 0.78, h * 0.6], [r * 0.42, h * 0.9], [0, h]], 14), S.redhide, { low: '#b8142c', tip: '#ff4c3c', ao: 0 }),
      (isPicture() ? [[8, 0.86, 0.2], [58, 0.93, 0.13], [-48, 0.8, 0.16], [22, 0.5, 0.17], [-20, 0.42, 0.12], [104, 0.72, 0.15], [-98, 0.74, 0.14], [-74, 0.42, 0.13], [66, 0.4, 0.12], [150, 0.6, 0.15], [-150, 0.6, 0.15]] : [[8, 0.8, 0.17], [90, 0.7, 0.17], [-80, 0.7, 0.17], [180, 0.7, 0.17]].slice(0, r > 0.3 ? 4 : r > 0.15 ? 1 : 0))
        .map(([a, k, s]) => { const y = h * (1 - k ** 2.4); return bit(ico(r * s, 1), S.linen, { p: [Math.sin((a * Math.PI) / 180) * r * k * 0.97, y, Math.cos((a * Math.PI) / 180) * r * k * 0.97], s: [1, 0.8, 1], low: '#ffe9cc', tip: '#ffffff', ao: 0 }); }),
    ];
    return [
      staff({
        shaft: [
          bit(tube(path(6, (t) => [Math.sin(t * 6) * 0.05, -LONG() * t, 0]), (t) => R(0.1) * (1 + 0.25 * t), { steps: 14, sides: 8 }), STEM),
          // Its volva: the skin it broke out of, and moss
          around(5, () => bit(slab([[-0.09, 0], [0.09, 0], [0.12, 0.12], [0, 0.26], [-0.12, 0.12]], 0.04, 0.012), STEM, { p: [0, -LONG() + 0.02, R(0.14)], r: [20, 0, 0] })), rough(bit(ico(R(0.2), 1), S.moss, { p: [0, -LONG(), 0], s: [1, 0.7, 1] }), 0.02, 3),
        ],
        head: at([
          bit(tube([[0, -0.04, 0], [0.05, 0.24, 0], [0.02, 0.5, 0], [-0.04, 0.78, 0]], (t) => 0.115 - 0.02 * Math.sin(t * 3), { steps: 9, sides: 9 }), STEM),
          // A frill where the cap tore loose
          bit(lathe([[0.13, 0.08], [0.24, 0.0], [0.27, 0.03], [0.12, 0.14]], 11), STEM, { p: [0.03, 0.34, 0], r: [0, 0, 4], low: '#e8d8a8', tip: '#ffffff', tag: 'trim' }),
          at([cap(0.56, 0.46), orb('#b8ff8a', [0, -0.07, 0], 0.4, { shape: cyl(0.42, 0.3, 0.05, 14), power: 1.5, white: 0.15 }), fine(() => Array.from({ length: 14 }, (_, i) => bit(slab([[0.12, -0.008], [0.5, -0.008], [0.5, 0.008], [0.12, 0.008]], 0.05, 0.002), STEM, { p: [0, -0.1, 0], r: [90, 0, i * 25.7] })))], { p: [-0.05, 0.8, 0], r: [-6, 0, 12] }),
          // The crook: a second one leans out, with its cap hanging
          bit(tube([[0.02, 0.14, 0], [-0.2, 0.22, 0.06], [-0.46, 0.44, 0.1], [-0.68, 0.46, 0.12], [-0.74, 0.28, 0.12]], (t) => 0.062 - 0.02 * t, { steps: 14, sides: 7 }), STEM),
          at([cap(0.2, 0.22), bit(ico(0.07, 1), glow('#b8ff8a', 1.7, 0.3), { p: [0, -0.07, 0] })], { p: [-0.745, 0.16, 0.12], r: [0, 0, -6] }),
          at([cap(0.13, 0.13), bit(cyl(0.035, 0.045, 0.16, 6), STEM, { p: [0, -0.09, 0] })], { p: [0.2, 0.2, 0.06], r: [0, 0, -24] }), bit(tube([[0.05, 0.02, 0.02], [0.13, 0.04, 0.05], [0.17, 0.12, 0.06]], 0.036, { steps: 4, sides: 6 }), STEM),
        ], { s: isPicture() ? 1 : 0.84 }),
      }),
      look({ lean: -20, roll: 10, tilt: 5 }),
    ];
  },

  // Sold with a cricket, for lonely crossings. The cricket has found out how the door works, and stayed.
  'fo2.lute': () => {
    const CANE = dyed(S.honey, '#b87a28', '#ffe9a8');
    const half = [[0.05, -0.62], [0.34, -0.6], [0.45, -0.5], [0.47, -0.3], [0.45, 0.0], [0.36, 0.26], [0.2, 0.42], [0.08, 0.5]];
    const leg = (way, r) => bit(tube(way, (t) => r * (1 - 0.6 * t), { steps: 7, sides: 6 }), CRICKET, { ao: 0 });
    return [
      lute({
        body: hollowed([...half, ...half.map(([x, y]) => [-x, y]).reverse()], { wood: S.redwood, face: dyed(S.dark, '#241018', '#4a2420'), rim: CANE, depth: 0.3, flat: true, hole: null, bridge: -0.46, top: 0.46, bar: CANE }),
        neck: NECK.bound({ of: CANE, wound: S.redhide }),
        head: PEGBOX.paddle({ of: S.redwood, peg: S.amber }),
        strings: 3,
        more: [
          // Bars of split cane, and the light that was put in for the cricket
          (isPicture() ? [-0.33, -0.2, 0.2, 0.33] : [-0.3, 0.3]).map((x) => bit(cyl(0.026, 0.026, 0.84 - Math.abs(x) * 0.5, 6), CANE, { p: [x, -0.09 - Math.abs(x) * 0.18, 0.085] })), [0.16, -0.24].map((y) => bit(cyl(0.024, 0.024, 0.84, 6).rotateZ(Math.PI / 2), CANE, { p: [0, y, 0.1] })),
          bit(ico(0.13, 1), glow('#ffb43a', 1.2, 0.05), { p: [0.03, -0.04, 0.05], s: [1, 1.2, 0.3] }),
          // It sits on the shoulder of its house, away from the player.
          at([
            bit(tube([[0.42, -0.06, 0], [0.16, 0.0, 0], [-0.12, 0.06, 0], [-0.3, 0.12, 0]], (t) => 0.05 + 0.11 * Math.sin(Math.PI * Math.min(1, t * 0.7 + 0.2)), { steps: 9, sides: 8 }), CRICKET),
            bit(ico(0.15, 1), CRICKET, { p: [-0.33, 0.17, 0], s: [0.95, 1.05, 1] }),
            [-1, 1].map((s) => [bit(ico(0.05, 1), S.ink, { p: [-0.4, 0.23, s * 0.1] })]),
            // Wing case, a little lighter than the rest
            bit(slab([[-0.2, 0.14], [0.06, 0.16], [0.5, 0.02], [0.54, -0.04], [0.1, 0.0], [-0.18, 0.02]], 0.2, 0.05), CRICKET, { p: [0, 0.03, 0], low: '#8ac43a', tip: '#e8ffa0' }),
            // Hind legs higher than its back
            [-1, 1].map((s) => [leg([[0.12, -0.02, s * 0.12], [0.3, 0.24, s * 0.17], [0.44, 0.44, s * 0.16]], 0.085), leg([[0.44, 0.44, s * 0.16], [0.5, 0.12, s * 0.18], [0.54, -0.16, s * 0.2]], 0.04)]),
            fine(() => [-1, 1].map((s) => [leg([[-0.12, 0, s * 0.1], [-0.2, -0.08, s * 0.2], [-0.24, -0.2, s * 0.2]], 0.036), leg([[0.02, -0.02, s * 0.1], [0.04, -0.1, s * 0.2], [0.02, -0.22, s * 0.2]], 0.036)])),
            // Feelers, listening
            fine(() => [-1, 1].map((s) => bit(tube([[-0.4, 0.28, s * 0.05], [-0.56, 0.52, s * 0.08], [-0.5, 0.78, s * 0.12], [-0.3, 0.94, s * 0.14]].map(([x, y, z]) => [x + (s > 0 ? 0 : 0.12), y - (s > 0 ? 0 : 0.06), z]), 0.02, { steps: 10, sides: 4 }), S.oak))),
          ], { p: [-0.56, 0.3, 0.04], r: [0, 0, 42], s: isPicture() ? 0.94 : 0.8 }),
        ],
      }),
      look({ lean: -32, roll: -20 }),
    ];
  },
};
