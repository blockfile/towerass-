/** The Red Door: behind the last tree there was a garden once. This is what the gardener did not take along. */
import { around, at, bend, bit, both, dip, fine, rough, speckle } from '../bits.js';
import { GRIP, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { lute } from '../lutes.js';
import { HANDLE, mace } from '../maces.js';
import { box, cone, cyl, ico, isPicture, lathe, loft, path, seeded, slab, taper, torusOf, tube } from '../shapes.js';
import { LONG, R, orb, staff } from '../staffs.js';
import { S, dyed, finish, glow } from '../stuff.js';

const RUST = dyed(S.rust, '#7a2c14', '#e08a4c');
const DOOR = dyed(S.redwood, '#8c1018', '#f4483c');
const STRAW = dyed(S.honey, '#b87a28', '#ffe08a');
const SACK = dyed(S.sacking, '#8a6438', '#f0d09c');
const TIN = finish(dyed(S.steel, '#0c6a70', '#6adcd0'), { rough: 0.45, metal: 0.25, tint: 0.4 });
const POT = dyed(S.clay, '#a8401c', '#ff9a5c');
const FLESH = dyed(S.greenhide, '#1c7a3c', '#9af07a');

export default {
  // It hung over the door for as long as there was a house. It does not come out of its sheath any more, so somebody ground the sheath.
  'f11.sword': () => {
    const crust = (places) => places.map(([x, y, z, r], i) => rough(bit(ico(r, 1), RUST, { p: [x, y, z], s: [1.2, 0.8, 0.7], vary: 0.3 }), r * 0.2, i + 2));
    const sheath = (k) => [[-0.2 * k, 0.1], [0.2 * k, 0.1], [0.19 * k, 0.7], [0.155 * k, 1.16], [0, 1.4], [-0.155 * k, 1.16], [-0.19 * k, 0.7]];
    return [
      sword({
        blade: [
          bit(slab(sheath(1), 0.2, 0.05), S.redhide, { low: '#a01424', tip: '#ff5a4c', vary: 0.1 }),
          // Its iron rim, ground sharp on the side that matters
          bit(slab([[0.13, 0.12], [0.27, 0.16], [0.29, 0.7], [0.23, 1.18], [0.02, 1.52], [0, 1.36], [0.12, 1.12], [0.15, 0.7]], 0.12, 0.05), S.steel, { tag: 'edge', low: '#a8b8dc', tip: '#ffffff' }),
          bit(slab([[-0.24, 0.12], [-0.16, 0.12], [-0.15, 0.7], [-0.12, 1.12], [0, 1.36], [0, 1.46], [-0.19, 1.18], [-0.23, 0.7]], 0.16, 0.03), RUST),
          // Mouth, middle band, chape
          bit(slab([[-0.25, 0.1], [0.24, 0.1], [0.24, 0.27], [0, 0.34], [-0.25, 0.27]], 0.27, 0.035), S.brass), bit(slab([[-0.24, 0.66], [0.22, 0.66], [0.22, 0.76], [-0.24, 0.76]], 0.26, 0.03), S.brass),
          bit(slab([[-0.18, 1.1], [0.02, 1.02], [0.16, 1.1], [0.02, 1.42], [-0.02, 1.42]], 0.25, 0.03), S.brass),
          fine(() => [bit(slab([[0, 0.1], [0.055, 0], [0, -0.1], [-0.055, 0]], 0.05, 0.02), S.brass, { p: [-0.01, 0.5, 0.11] }), bit(slab([[0, 0.1], [0.055, 0], [0, -0.1], [-0.055, 0]], 0.05, 0.02), S.brass, { p: [-0.01, 0.92, 0.1] })]),
          // A finger’s breadth of the blade, and why it goes no further
          bit(box(0.24, 0.1, 0.07), RUST, { p: [0, 0.07, 0] }), crust([[-0.13, 0.09, 0.1, 0.08], [0.06, 0.07, 0.12, 0.09], [0.17, 0.1, 0.05, 0.07], [-0.02, 0.1, -0.1, 0.08], [-0.2, 0.4, 0.08, 0.055]]),
          // The belt it hung from
          bit(tube([[-0.22, 0.22, 0.02], [-0.42, 0.3, 0.04], [-0.5, 0.5, 0.05], [-0.42, 0.68, 0.04], [-0.22, 0.71, 0.02]], 0.055, { steps: 16, sides: 6, squash: 0.45 }), S.leather, { low: '#6a3420', tip: '#d08850' }),
          bit(tube([[-0.5, 0.5, 0.05], [-0.66, 0.38, 0.06], [-0.74, 0.16, 0.06], [-0.66, -0.02, 0.05]], 0.055, { steps: 10, sides: 6, squash: 0.45 }), S.leather, { low: '#6a3420', tip: '#d08850' }),
          bit(torusOf(0.085, 0.03, 8), S.brass, { p: [-0.5, 0.5, 0.06] }),
        ],
        guard: [bit(slab([[-0.4, 0.06], [-0.34, 0.12], [-0.16, 0.05], [0.16, 0.05], [0.34, 0.12], [0.4, 0.06], [0.36, -0.06], [0.14, -0.04], [-0.14, -0.04], [-0.36, -0.06]], 0.18, 0.035), S.brass, { p: [0, -0.02, 0] })],
        grip: GRIP.cord({ of: S.hide, wound: S.brass, n: 5, r: 0.075 }),
        pommel: [bit(lathe([[0, -0.15], [0.12, -0.1], [0.16, 0], [0.1, 0.08], [0.06, 0.1]], 8), S.brass), fine(() => bit(ico(0.055, 1), S.ruby, { p: [0, -0.02, 0.14] }))],
      }),
      look({ lean: -45, roll: 20 }),
    ];
  },

  // They held the door to its frame, and later the notice on the door. Each still has a piece of it.
  'f11.daggers': () => {
    // Hammered bright towards the point; in the hand that is one run of colour, which needs no cuts.
    const shank = (crook, colours) => bend(bit(taper(0.03, 0.29, 1.3, 0.03, 0.25), RUST, { p: [0, 0.6, 0], tag: 'edge', vary: 0.16, ...colours }), crook, { from: 0.42, to: 0.8 });
    const nail = (wood, crook = 0) => [
      isPicture() ? dip(speckle(shank(crook), '#8a3418', 0.12, 3), '#eef4ff', 0.6, 0.92) : shank(crook, { low: '#7a2410', tip: '#eef4ff' }),
      bit(taper(0.2, 0.16, 0.42, 0.18, 0.14), S.redhide, { p: [0, -0.24, 0], low: '#3a1420', tip: '#7a2c34' }), [-0.4, -0.3, -0.2, -0.1].map((y, i) => bit(taper(0.225, 0.225, 0.055, 0.205, 0.205), S.tan, { p: [0, y, 0], r: [0, 0, i % 2 ? 9 : -9] })),
      // A rose head: five blows of the hammer
      rough(bit(lathe([[0.1, 0.07], [0.36, 0.03], [0.36, -0.04], [0.17, -0.15], [0, -0.18]], 7), RUST, { p: [0, -0.5, 0], vary: 0.22, low: '#8a3418', tip: '#f0a468', tag: 'trim' }), 0.016, 5),
      wood,
    ];
    const plank = (outline, z = 0.13) => [bit(slab(outline, z, 0.02), dyed(S.oak, '#8a5430', '#f0bc80'), { p: [0, 0.1, 0] }), bit(slab(outline.map(([x, y]) => [x * 0.93, y * 0.9]), z + 0.05, 0.015), DOOR, { p: [0, 0.1, 0] })];
    return pair(
      nail(plank([[-0.46, 0.14], [-0.3, 0.2], [-0.12, 0.14], [0.2, 0.17], [0.34, 0.1], [0.3, -0.02], [0.42, -0.12], [0.1, -0.16], [-0.26, -0.13], [-0.36, -0.02]])),
      nail(plank([[-0.3, 0.12], [0.04, 0.18], [0.26, 0.1], [0.44, 0.15], [0.36, 0.0], [0.28, -0.13], [-0.1, -0.15], [-0.34, -0.09], [-0.24, 0.02]]), 34),
      { pose: [{ p: [0.62, -0.1, 0.1], r: [0, 22, 42] }, { p: [-0.6, 0.12, -0.1], r: [0, 22, 218] }] },
    );
  },

  // Behind the last tree there were no crows to scare, and soon no corn. It asked whether it might come along.
  'f11.staff': () => {
    const rand = seeded(4);
    const straw = (p, r, l, w = 0.03) => bit(cone(w, l, 4), STRAW, { p, r, ao: 0, vary: 0.2 });
    const tufts = (n, spread, l) => Array.from({ length: isPicture() ? n : Math.ceil(n * 0.45) }, (_, i) => at(straw([0, l * 0.42, 0], [0, 0, 0], l * (0.8 + rand() * 0.5), isPicture() ? 0.034 : 0.05), { r: [rand() * 40 - 20, 0, (i / (Math.ceil(n * (isPicture() ? 1 : 0.45)) - 1) - 0.5) * spread] }));
    return [
      staff({
        shaft: [bit(tube(path(6, (t) => [Math.sin(t * 9) * 0.03, -LONG() * t, 0]), (t) => R(0.085) * (1 + 0.12 * Math.sin(t * 16)), { steps: 12, sides: 7 }), S.oak, { low: '#6a4028', tip: '#c08a58' }), bit(cone(R(0.095), 0.2, 6), S.oak, { p: [0, -LONG() - 0.06, 0], r: [180, 0, 0], low: '#e8c090', tip: '#a87850' })],
        head: at([
          // One arm waves, one has given up. The sleeves are what was left of a shirt.
          bit(tube([[0.06, 0.02, 0], [-0.3, 0.12, 0.02], [-0.6, 0.34, 0.04]], (t) => 0.05 - 0.012 * t, { steps: 7, sides: 6 }), S.oak), bit(tube([[-0.04, 0.0, 0], [0.24, 0.02, 0.02], [0.44, -0.2, 0.04]], (t) => 0.05 - 0.012 * t, { steps: 7, sides: 6 }), S.oak),
          bit(tube([[0, 0.06, 0], [-0.22, 0.09, 0.01], [-0.46, 0.22, 0.03]], (t) => 0.13 + 0.03 * t, { steps: 6, sides: 8 }), S.red, { low: '#a01428', tip: '#ff5a50' }), bit(tube([[0, 0.05, 0], [0.18, 0.05, 0.02], [0.35, -0.1, 0.03]], (t) => 0.13 + 0.03 * t, { steps: 6, sides: 8 }), S.red, { low: '#a01428', tip: '#ff5a50' }),
          at(tufts(8, 96, 0.3), { p: [-0.46, 0.23, 0.03], r: [0, 0, 60] }), at(tufts(7, 90, 0.26), { p: [0.35, -0.11, 0.03], r: [0, 0, -142] }),
          // Straw at the collar
          at(around(isPicture() ? 13 : 7, () => straw([0, -0.04, 0.15], [152, 0, 0], 0.3, 0.05)), { p: [0, 0.22, 0] }),
          // Sack for a face, seams for a smile
          bit(ico(0.36, isPicture() ? 2 : 1), SACK, { p: [0, 0.52, 0], s: [1, 0.98, 0.92], vary: 0.1 }), bit(torusOf(0.18, 0.045, 12).rotateX(Math.PI / 2), S.honey, { p: [0, 0.22, 0] }),
          both(() => [bit(ico(0.1, 1), S.ink, { p: [0.14, 0.56, 0.29], s: [1, 1.15, 0.5] }), bit(ico(0.062, 1), glow('#ffb42a', 1.9, 0.25), { p: [0.135, 0.55, 0.335], s: [1, 1.15, 0.5] })]),
          bit(tube([[-0.2, 0.39, 0.29], [-0.08, 0.33, 0.34], [0.1, 0.35, 0.33], [0.23, 0.44, 0.26]], 0.02, { steps: 8, sides: 4 }), S.ink), fine(() => [-0.15, -0.05, 0.06, 0.16].map((x, i) => bit(box(0.022, 0.1, 0.03), S.ink, { p: [x, 0.36 + Math.abs(x) * 0.2 - (i === 0 ? 0 : 0.01), 0.335 - x * x * 1.6], r: [0, 0, 8 - i * 6] }))),
          bit(cone(0.055, 0.2, 5), S.amber, { p: [0, 0.47, 0.42], r: [96, 0, 0], low: '#ff7a1c', tip: '#ffb050' }),
          // The hat is older than it is.
          at([
            bit(lathe([[0.02, 0.05], [0.36, 0.02], [0.64, -0.09], [0.66, -0.06], [0.37, 0.09], [0.33, 0.26], [0.22, 0.46], [0.06, 0.6], [0, 0.6]], 15), STRAW, { vary: 0.22, ao: 0.2 }),
            bit(lathe([[0.375, 0.08], [0.39, 0.1], [0.36, 0.21], [0.33, 0.21]], 15), S.blue, { low: '#1c4480', tip: '#6ab0e8', tag: 'trim' }),
            tufts(4, 60, 0.18).map((b) => at(b, { p: [0.05, 0.54, 0] })),
          ], { p: [0, 0.76, -0.02], r: [-10, 0, 11] }),
          // What shines: a button of amber where others have a heart
          orb('#ffb42a', [0, 0.1, 0.2], 0.1, { power: 1.5, white: 0.15, lamp: 1.3 }), bit(torusOf(0.115, 0.028, 12), S.brass, { p: [0, 0.1, 0.19] }),
        ], { s: isPicture() ? 1 : 0.84 }),
      }),
      look({ lean: -16, roll: -8, tilt: 3 }),
    ];
  },

  // He sowed peas, beans, marrows and roses. This came up, and it was not in any of the packets.
  'f11.mace': () => {
    const ribs = 9;
    const ball = (r, h) => loft(path(isPicture() ? 11 : 6, (t) => { const a = Math.PI * (0.06 + 0.9 * t); return Array.from({ length: ribs * 2 }, (_, i) => { const q = (i / (ribs * 2)) * Math.PI * 2; const k = Math.sin(a) * r * (i % 2 ? 0.84 : 1.06); return [Math.sin(q) * k, -Math.cos(a) * h, Math.cos(q) * k]; }); }));
    const thorns = (r, h, rows, l) => around(ribs, () => rows.map((a) => { const [x, y] = [Math.sin(a) * r * 1.06, -Math.cos(a) * h]; const out = 180 - (a * 180) / Math.PI; return [0, ...(isPicture() ? [-26, 26] : [])].map((d) => at(bit(cone(isPicture() ? 0.024 : 0.034, d ? l * 0.8 : l, 4), S.ivory, { p: [0, l * 0.42, 0], ao: 0, low: '#ffe9b8', tip: '#ffffff' }), { p: [0, y, x], r: [out, 0, d] })); }));
    return [
      mace({
        handle: HANDLE.wood({ of: S.oak, fit: S.iron }),
        head: at([
          // The pot, with a crack that somebody has clamped
          bit(lathe([[0.1, -0.06], [0.27, -0.04], [0.37, 0.3], [0.35, 0.32]], 13), POT), bit(lathe([[0.36, 0.26], [0.44, 0.27], [0.46, 0.42], [0.38, 0.43], [0.36, 0.36]], 13), POT, { low: '#c0502c', tip: '#ffb07c' }), bit(cyl(0.38, 0.38, 0.05, 12), S.bark, { p: [0, 0.38, 0], low: '#3a2018', tip: '#6a4030' }),
          fine(() => [bit(tube([[-0.06, 0.27, 0.385], [0.0, 0.18, 0.36], [-0.05, 0.1, 0.335], [0.02, 0.0, 0.3]], 0.014, { steps: 8, sides: 4 }), S.ink), [0.19, 0.08].map((y) => bit(box(0.17, 0.035, 0.03), S.iron, { p: [-0.02, y, 0.375 - (0.2 - y) * 0.26] }))]),
          at([bit(ball(0.42, 0.46), FLESH, { vary: 0.1, ao: 0.2 }), thorns(0.42, 0.46, isPicture() ? [1.0, 1.42, 1.84, 2.3, 2.7] : [1.2, 1.75, 2.35], 0.17)], { p: [0, 0.8, 0], r: [0, 8, 0] }),
          // It has got as far as one arm.
          at([bit(ball(0.19, 0.23), FLESH, { vary: 0.1 }), isPicture() && thorns(0.19, 0.23, [1.2, 1.9, 2.5], 0.12)], { p: [-0.55, 0.98, 0.04], r: [0, 0, 24] }), bit(tube([[-0.32, 0.72, 0.02], [-0.5, 0.7, 0.04], [-0.55, 0.84, 0.04]], 0.095, { steps: 6, sides: 7 }), FLESH),
          // And it flowers, for nobody.
          at([...around(7, () => bit(slab([[-0.04, 0], [0.04, 0], [0.095, 0.16], [0, 0.3], [-0.095, 0.16]], 0.035, 0.012), S.rose, { r: [48, 0, 0], low: '#ff3c8c', tip: '#ffc0dc', ao: 0 })), ...fine(() => around(6, () => bit(slab([[-0.03, 0], [0.03, 0], [0.065, 0.12], [0, 0.22], [-0.065, 0.12]], 0.035, 0.012), S.rose, { r: [20, 0, 0], low: '#ff5a9c', tip: '#ffd8e8', ao: 0 }), 26)), bit(ico(0.055, 1), S.yellow, { p: [0, 0.08, 0], low: '#ffb01c', tip: '#fff07a' })], { p: [0.02, 1.24, 0.02], r: [0, 0, -8], s: 1.15 }),
        ], { s: isPicture() ? 1 : 0.86 }),
      }),
      look({ lean: -26, roll: 6, tilt: 8 }),
    ];
  },

  // There was nothing left to water, so it learnt something else. The strings run up the spout.
  'f11.lute': () => {
    const long = isPicture() ? 0.6 : 1.05;
    const top = 0.44;
    const flatter = (bits) => at(bits, { s: [1, 1, 0.72] });
    return [
      lute({
        body: [
          flatter([
            bit(lathe([[0.02, -0.6], [0.48, -0.58], [0.5, -0.52], [0.43, 0.2], [0.41, 0.24], [0.38, 0.22]], 18), TIN), bit(cyl(0.385, 0.385, 0.03, 16), S.ink, { p: [0, 0.2, 0] }),
            // Bands of rust where the enamel has gone, and a half lid
            [[-0.55, 0.505], [-0.18, 0.475], [0.21, 0.425]].map(([y, r]) => bit(torusOf(r, 0.032, 20).rotateX(Math.PI / 2), RUST, { p: [0, y, 0], ao: 0 })),
            bit(lathe([[0.43, 0.22], [0.36, 0.32], [0.2, 0.38], [0, 0.4]], 14, Math.PI), TIN, { r: [0, 90, 0] }),
            fine(() => [[-0.3, -0.36, 0.09], [-0.36, -0.28, 0.06], [0.33, 0.02, 0.07], [0.26, -0.44, 0.08]].map(([x, y, r], i) => rough(bit(ico(r, 1), RUST, { p: [x, y, Math.sqrt(0.23 - x * x) - 0.03], s: [1.2, 1, 0.3], vary: 0.3 }), 0.014, i + 1))),
          ]),
          { joint: { strings: [-0.4, top + long, 0.44, 0.05] } },
        ],
        strings: 3,
        more: [
          // The spout starts at the bottom and is the neck.
          bit(tube([[0, -0.42, 0.24], [0, -0.1, 0.33], [0, top, 0.33], [0, top + long, 0.33]], (t) => (t < 0.45 ? 0.17 - 0.2 * t : 0.08), { steps: 12, sides: 9 }), TIN, { low: '#0c7a7c', tip: '#8af0e0' }), [0.5, isPicture() && 0.72, 0.92].filter(Boolean).map((k) => bit(torusOf(0.085, 0.022, 10).rotateX(Math.PI / 2), RUST, { p: [0, top + long * (k - 0.42) * 1.6, 0.33], ao: 0 })),
          bit(box(0.3, 0.075, 0.09), S.oak, { p: [0, -0.4, 0.4] }),
          // The rose, for a head of pegs
          at([bit(lathe([[0.07, -0.04], [0.09, 0.02], [0.235, 0.22], [0.25, 0.26], [0.22, 0.28], [0, 0.31]], 14), S.brass, { tag: 'trim' }), fine(() => [bit(ico(0.026), S.ink, { p: [0, 0.31, 0] }), around(6, () => bit(ico(0.025), S.ink, { p: [0.1, 0.3, 0] })), around(10, () => bit(ico(0.024), S.ink, { p: [0.18, 0.287, 0] }))])], { p: [0, top + long, 0.33], r: [44, 0, 0], s: 1.12 }),
          both(() => [0, 1].map((i) => bit(taper(0.09, 0.035, 0.15, 0.05, 0.04), S.redhide, { p: [0.12, top + long - 0.16 + i * 0.11, 0.31], r: [0, 0, -90], low: '#a01428', tip: '#ff5a50' }))),
          // Two handles: one to carry it, one to pour
          bit(tube([[-0.4, 0.14, 0], [-0.64, 0.24, 0], [-0.82, 0.02, 0], [-0.76, -0.3, 0], [-0.48, -0.42, 0]], 0.05, { steps: 18, sides: 7 }), TIN, { low: '#0c7a7c', tip: '#8af0e0' }),
          bit(tube([[-0.36, 0.22, 0], [-0.26, 0.56, 0], [0, 0.66, -0.02], [0.26, 0.56, 0], [0.36, 0.22, 0]], 0.042, { steps: 16, sides: 7 }), TIN, { low: '#0c7a7c', tip: '#8af0e0' }),
        ],
      }),
      look({ lean: -34, roll: -20 }),
    ];
  },
};
