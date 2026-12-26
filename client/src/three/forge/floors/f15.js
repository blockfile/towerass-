/** Marrow Dunes: what lies about where a very large animal has died and nobody was in a hurry. */
import { at, bit, both, cord, fine, rough } from '../bits.js';
import { GRIP, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { lute } from '../lutes.js';
import { HANDLE, mace } from '../maces.js';
import { box, circle, cone, cyl, ico, isPicture, lathe, octa, path, slab, taper, torusOf, tube } from '../shapes.js';
import { LONG, R, orb, staff } from '../staffs.js';
import { S, dyed, stuff } from '../stuff.js';

const BONE = dyed(S.bone, '#a07a4c', '#fff4d8');
/** A knuckle end: two knobs side by side. */
const knobs = (p, r, of = BONE, turn = 0) => at([both(() => bit(ico(r, isPicture() ? 1 : 0), of, { p: [r * 0.62, 0, 0], s: [0.95, 0.8, 1.1] }))], { p, r: [0, 0, turn] });

export default {
  // It stood beside the road and said 1. Nobody ever found out one of what.
  'wa2.sword': () => {
    /** Straight sides and a pointed arch on them. */
    const head = (w, y0, y1, h) => [[-w, y0], ...path(isPicture() ? 13 : 7, (t) => { const x = 2 * t - 1; return [x * w, y1 + (1 - Math.abs(x) ** 1.7) * h]; }), [w, y0]].reverse();
    const STONE = dyed(S.stone, '#b8a49c', '#fffcf0');
    const RED = dyed(S.stone, '#8c1420', '#ff5640');
    return [
      sword({
        blade: [
          // Ground on both sides
          bit(slab(head(0.31, 0.1, 1.16, 0.62), 0.07, 0.03), S.bright, { tag: 'edge', ao: 0.04, vary: 0.05 }),
          rough([bit(slab([[-0.235, 0.12], [0.235, 0.12], [0.235, 1.04], [-0.235, 1.04]], 0.2, 0.05), STONE, { vary: 0.16 }), bit(slab(head(0.24, 1.02, 1.12, 0.48), 0.22, 0.055), RED, { vary: 0.14 })], isPicture() ? 0.01 : 0, 3),
          // The number, cut in and blackened
          bit(box(0.1, 0.42, 0.03), S.ink, { p: [0, 0.62, 0.1] }), [0.41, 0.83].map((y) => bit(box(0.23, 0.075, 0.03), S.ink, { p: [0, y, 0.1] })),
          // The sand it stood in came along.
          bit(slab([[-0.38, 0.04], [0.38, 0.04], [0.3, 0.15], [0.12, 0.19], [-0.06, 0.28], [-0.24, 0.18]], 0.27, 0.08), dyed(S.sandstone, '#b0682c', '#ffd890'), { vary: 0.2 }),
        ],
        // Two ribs of whoever read it last
        guard: both(() => [bit(tube([[0.04, 0.02, 0], [0.26, -0.03, 0.02], [0.47, 0.06, 0.02], [0.57, 0.3, 0]], (t) => 0.075 - 0.035 * t, { steps: 9, sides: 6 }), BONE), bit(ico(0.055), BONE, { p: [0.57, 0.31, 0] })]),
        grip: GRIP.rag({ of: dyed(S.red, '#8a1c20', '#f0644c'), tail: 0.34 }),
        pommel: knobs([0, -0.02, 0], 0.1),
      }),
      look({ lean: -45, roll: 16 }),
    ];
  },

  // It is a polite animal: one hand to greet you, one to say goodbye. The order is up to you.
  'wa2.daggers': () => {
    const SHELL = stuff('leather', '#6a1420', '#ff7a30', { o: { rough: 0.32 } });
    const BELLY = stuff('leather', '#a8541c', '#ffd070', { o: { rough: 0.4 } });
    const TIP = stuff('leather', '#1c1230', '#6a5478', { o: { rough: 0.25 } });
    const grip = [bit(lathe([[0.05, -0.46], [0.1, -0.42], [0.085, -0.3], [0.085, -0.1], [0.12, 0.0], [0.06, 0.05]], 8), SHELL), cord(0.09, -0.34, -0.08, 4, S.linen, 0.028), bit(ico(0.1), SHELL, { p: [0, -0.48, 0] }), bit(cyl(0.1, 0.1, 0.045, 8), S.brass, { p: [0, -0.37, 0], tag: 'trim' })];
    const curve = (way, r, of, o = {}) => bit(tube(way, r, { steps: isPicture() ? 14 : 8, sides: isPicture() ? 9 : 6, squash: 0.8 }), of, o);
    const claw = [
      bit(ico(0.27, 1), SHELL, { p: [0.0, 0.2, 0], s: [1.1, 1.0, 0.72], vary: 0.14 }), bit(ico(0.16, 1), BELLY, { p: [0.02, 0.16, 0.12], s: [1.1, 0.9, 0.5] }),
      // One finger that stays and one that closes
      curve([[-0.12, 0.26, 0], [-0.4, 0.52, 0], [-0.38, 0.94, 0], [-0.08, 1.22, 0]], (t) => 0.2 * (1 - t) ** 0.55 + 0.012, SHELL, { tag: 'edge' }), curve([[-0.36, 0.86, 0], [-0.26, 1.08, 0], [-0.04, 1.24, 0]], (t) => 0.11 * (1 - t) ** 0.7 + 0.008, TIP),
      curve([[0.16, 0.26, 0], [0.42, 0.44, 0], [0.42, 0.76, 0], [0.18, 1.0, 0]], (t) => 0.16 * (1 - t) ** 0.55 + 0.012, SHELL), curve([[0.42, 0.7, 0], [0.34, 0.88, 0], [0.14, 1.03, 0]], (t) => 0.095 * (1 - t) ** 0.7 + 0.008, TIP),
      grip,
    ];
    const knots = [[0, 0.14, 0.17], [-0.02, 0.36, 0.165], [0.04, 0.57, 0.155], [0.16, 0.74, 0.145], [0.33, 0.84, 0.135]];
    const tail = [
      knots.map(([x, y, r], i) => [bit(ico(r, 1), SHELL, { p: [x, y, 0], s: [1.15, 0.86, 0.95], r: [0, 0, -i * 16], vary: 0.14 }), fine(() => bit(torusOf(r * 0.92, 0.022, 14).rotateX(Math.PI / 2), BELLY, { p: [x - 0.01, y + r * 0.5, 0], r: [0, 0, -8 - i * 18] }))]),
      bit(ico(0.19, 1), BELLY, { p: [0.55, 0.82, 0], s: [1.2, 0.95, 0.95], r: [0, 0, -14] }),
      curve([[0.64, 0.86, 0], [0.86, 0.8, 0], [0.9, 0.58, 0], [0.76, 0.34, 0]], (t) => 0.1 * (1 - t) ** 0.7 + 0.008, TIP, { tag: 'edge' }),
      bit(ico(0.05, 1), { ...S.emerald, glow: 1.5, white: 0.2, low: '#9cff4a', tip: '#9cff4a' }, { p: [0.75, 0.26, 0], s: [0.8, 1.3, 0.8] }),
      grip,
    ];
    return pair(claw, isPicture() ? tail : at(tail, { r: [0, 0, 24] }), { pose: [{ p: [0.42, -0.36, 0.1], r: [8, 12, -30] }, { p: [-0.62, 0.02, -0.1], r: [8, 14, 6] }] });
  },

  // It bends towards water. In these parts it has been standing quite straight for a hundred years, until you came along, sweating.
  'wa2.staff': () => {
    const WOOD = dyed(S.bark, '#5c3418', '#d8a060');
    const PEEL = dyed(S.pale, '#a87838', '#fff0c0');
    const WATER = { glow: 1.15, low: '#3ab8ff', tip: '#3ab8ff', white: 0.1 };
    const long = LONG();
    const turns = isPicture() ? 2.2 : 6;
    return [
      staff({
        shaft: [
          bit(tube(path(7, (t) => [Math.sin(t * 6 + 0.2) * 0.05 * Math.min(1, t * 6), -long * t, 0]), (t) => R(0.085) * (1 + 0.14 * Math.sin(t * 21)), { steps: 18, sides: 7 }), WOOD, { vary: 0.2 }),
          // Water that goes up, because it was asked
          bit(tube(path(isPicture() ? 24 : 26, (t) => { const a = t * turns * Math.PI * 2 + 0.6; const r = R(0.115); return [Math.cos(a) * r + Math.sin((1 - t) * 6 + 0.2) * 0.04, -long * (1 - t) * 0.94, Math.sin(a) * r]; }), (t) => R(0.022) + R(0.016) * t, { steps: isPicture() ? 60 : 48, sides: isPicture() ? 6 : 4 }), WATER),
          bit(cyl(R(0.12), R(0.13), 0.09, 8), S.copper, { p: [0, -0.1, 0], tag: 'trim' }),
        ],
        head: at([
          bit(ico(0.13, 1), WOOD, { p: [0, 0.04, 0], s: [1.1, 1.3, 0.9] }),
          // The fork
          bit(tube([[-0.02, 0.02, 0], [-0.2, 0.3, 0.02], [-0.46, 0.56, 0], [-0.56, 0.92, -0.02], [-0.44, 1.26, 0]], (t) => 0.105 - 0.035 * t, { steps: isPicture() ? 16 : 9, sides: 7 }), WOOD, { vary: 0.2 }),
          bit(tube([[0.02, 0.02, 0], [0.17, 0.26, 0.02], [0.4, 0.5, 0], [0.5, 0.82, 0.02], [0.42, 1.1, 0]], (t) => 0.1 - 0.035 * t, { steps: isPicture() ? 16 : 9, sides: 7 }), WOOD, { vary: 0.2 }),
          // Peeled where two hands have held it
          [[-0.55, 0.93, 12], [0.49, 0.83, -8]].map(([x, y, r]) => at([bit(cyl(0.092, 0.092, 0.26, 8), PEEL), [-0.12, 0.12].map((v) => bit(torusOf(0.095, 0.026, 9).rotateX(Math.PI / 2), S.redhide, { p: [0, v, 0] }))], { p: [x, y, 0], r: [0, 0, r] })),
          bit(slab([[0, 0], [0.13, 0.12], [0.02, 0.38], [-0.1, 0.16]], 0.04, 0.014), S.leaf, { p: [-0.42, 1.2, 0.02], r: [0, 0, -46] }), bit(slab([[0, 0], [0.1, 0.1], [0.01, 0.3], [-0.09, 0.12]], 0.04, 0.014), S.leaf, { p: [0.25, 0.32, 0.06], r: [0, 0, -72] }),
          bit(tube([[0.1, 0.0, 0.13], [0.12, 0.2, 0.14], [-0.06, 0.32, 0.08], [0.0, 0.52, 0.02]], (t) => 0.034 + 0.02 * t, { steps: 12, sides: 6 }), WATER),
          orb('#36b4ff', [0, 0.66, 0], 0.2, { shape: lathe([[0, -0.26], [0.09, -0.245], [0.17, -0.19], [0.225, -0.1], [0.235, 0.0], [0.205, 0.1], [0.15, 0.2], [0.09, 0.31], [0.04, 0.42], [0, 0.5]].filter((_, i) => isPicture() || i % 3 === 0), isPicture() ? 22 : 7), power: 1.5, white: 0.3 }),
          fine(() => [[-0.2, 0.96, 0.05], [0.16, 1.02, 0.04], [0.02, 1.26, 0.035]].map(([x, y, r]) => bit(ico(r, 1), WATER, { p: [x, y, 0.04] }))),
        ], { s: isPicture() ? 1 : 0.92 }),
      }),
      look({ lean: -22, roll: 8 }),
    ];
  },

  // He knocked. The door is gone, the house is gone, and the finger is still on its way back.
  'wa2.mace': () => {
    const GOLD = S.gold;
    const SINEW = stuff('leather', '#5a1420', '#d8563c');
    /** A long bone from here to there, thick where it meets the next. */
    const joint = ([x0, y0], [x1, y1], r) => {
      const way = path(5, (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0]);
      const turn = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI - 90;
      return [bit(tube(way, (t) => r * (0.44 + 0.4 * Math.abs(2 * t - 1) ** 3), { steps: isPicture() ? 14 : 6, sides: isPicture() ? 9 : 6 }), BONE, { vary: 0.12 }), knobs(way[0], r * 0.66, BONE, turn), knobs(way[4], r * 0.7, BONE, turn)];
    };
    return [
      mace({
        handle: HANDLE.bone({ of: BONE }),
        head: at([
          // First joint, straight up
          joint([0, 0.04], [0.02, 0.76], 0.36), at([bit(torusOf(0.22, 0.08, isPicture() ? 22 : 10).rotateX(Math.PI / 2), GOLD), bit(cyl(0.14, 0.18, 0.1, 6).rotateX(Math.PI / 2), GOLD, { p: [0, 0.0, 0.25] }), bit(octa(0.17), S.ruby, { p: [0, 0, 0.33], s: [1, 1, 0.8] })], { p: [0.01, 0.4, 0], r: [-8, 12, 4] }),
          // The knuckle, with what held it together
          bit(ico(0.2, isPicture() ? 1 : 0), SINEW, { p: [-0.02, 0.96, 0] }),
          // Second joint, across
          joint([-0.12, 1.08], [-0.78, 1.02], 0.31), bit(ico(0.16, 1), SINEW, { p: [-0.93, 0.9, 0] }),
          // And the tip, pointing down again
          bit(tube([[-0.96, 0.84, 0], [-1.0, 0.6, 0], [-0.98, 0.36, 0], [-0.92, 0.1, 0]], (t) => (t < 0.7 ? 0.13 + 0.12 * (1 - t / 0.7) ** 2 + 0.07 * (t / 0.7) ** 3 : 0.2 * ((1 - t) / 0.3) ** 0.6 + 0.012), { steps: isPicture() ? 14 : 8, sides: isPicture() ? 9 : 7 }), BONE, { vary: 0.12 }),
        ], { p: [0.3, 0, 0], s: isPicture() ? 1 : 0.74 }),
      }),
      look({ lean: -24, roll: 10, tilt: 4 }),
    ];
  },

  // It has known one song for two hundred years and is in no hurry to get to the chorus.
  'wa2.lute': () => {
    const SKIN = stuff('leather', '#4a6a24', '#c4e070');
    const SCUTE = stuff('bone', '#8a4414', '#ffc05c');
    const GAP = stuff('leather', '#38220c', '#8a6420');
    const n = isPicture() ? 6 : 4;
    const hex = (r) => circle(r, 6).map(([x, y]) => [x, y]);
    return [
      lute({
        body: [
          // The shell, its back to the player
          bit(ico(0.56, isPicture() ? 2 : 1), dyed(SCUTE, '#5c2c10', '#c88038'), { p: [0, -0.06, -0.3], s: [1.04, 1.08, 0.6], ao: 0.3 }),
          bit(lathe([[0.5, -0.03], [0.6, -0.02], [0.62, 0.02], [0.5, 0.06], [0, 0.07]], isPicture() ? 26 : 12).rotateX(Math.PI / 2), GAP, { p: [0, -0.06, 0], s: [1, 1.05, 1] }),
          // Its plates, one of them open: that is where the sound comes out
          Array.from({ length: 6 }, (_, i) => at(bit(slab(hex(0.19), 0.06, 0.03), SCUTE, { p: [0, 0.34, 0.07], r: [0, 0, 30], vary: 0.18 }), { r: [0, 0, i * 60 + 30] })).map((b) => at(b, { p: [0, -0.06, 0] })),
          Array.from({ length: isPicture() ? 14 : 0 }, (_, i) => at(bit(taper(0.2, 0.15, 0.12, 0.06, 0.05), dyed(SCUTE, '#94501c', '#ffd078'), { p: [0, 0.56, 0.04] }), { r: [0, 0, (i * 360) / 14] })).map((b) => at(b, { p: [0, -0.06, 0], s: [1, 1.05, 1] })),
          bit(slab(hex(0.155), 0.03, 0.01), S.ink, { p: [0, -0.06, 0.07], r: [0, 0, 30] }), bit(torusOf(0.15, 0.03, 6), SCUTE, { p: [0, -0.06, 0.09], r: [0, 0, 30], tag: 'trim' }),
          bit(box(0.3, 0.065, 0.09), S.dark, { p: [0, -0.4, 0.11] }),
          // Four feet that do not reach the ground, and what it steers with
          both(() => [[0.5, 0.32, -42], [0.5, -0.46, -132]].map(([x, y, r]) => at([bit(ico(0.17, isPicture() ? 1 : 0), SKIN, { s: [0.9, 1.35, 0.7], vary: 0.18 }), fine(() => [-0.075, 0, 0.075].map((q) => bit(ico(0.036, 1), S.ivory, { p: [q, 0.215 - Math.abs(q) * 0.4, 0.05] })))], { p: [x, y, -0.03], r: [0, 0, r] }))),
          bit(cone(0.09, 0.3, 6), SKIN, { p: [0.03, -0.78, -0.03], r: [0, 0, 170] }),
          { joint: { top: 0.48, bridge: -0.4 } },
        ],
        // The neck is its own.
        neck: [
          bit(cyl(0.09, 0.13, isPicture() ? 0.66 : 1.12, 8), SKIN, { p: [0, isPicture() ? 0.26 : 0.5, 0] }), bit(ico(0.17, isPicture() ? 1 : 0), SKIN, { p: [0, 0.0, 0], s: [1.1, 0.8, 0.7] }),
          Array.from({ length: n }, (_, i) => bit(torusOf(0.112 - i * 0.003, 0.024, 9).rotateX(Math.PI / 2), dyed(SKIN, '#5c7c2c', '#dcf088'), { p: [0, 0.12 + (i * (isPicture() ? 0.46 : 0.92)) / n, 0] })),
        ],
        head: at([
          bit(ico(0.21, isPicture() ? 2 : 1), SKIN, { p: [-0.05, 0.12, -0.02], s: [1.25, 0.95, 0.9] }),
          // Mouth wide open, eyes closed: it means it
          bit(slab([[0.06, 0.3], [-0.22, 0.32], [-0.46, 0.27], [-0.42, 0.17], [-0.1, 0.1]], 0.26, 0.06), SKIN, { p: [0, 0, -0.02], low: '#5c7c2c', tip: '#d8f080' }), bit(slab([[0.06, 0.08], [-0.16, 0.0], [-0.34, -0.12], [-0.28, -0.2], [0.0, -0.1]], 0.22, 0.05), SKIN, { p: [0, 0, -0.02] }),
          bit(slab([[0.0, 0.16], [-0.3, 0.18], [-0.24, -0.06], [0.0, 0.0]], 0.16, 0.02), dyed(S.redhide, '#a81c2c', '#ff7a74'), { p: [0, 0, -0.02] }),
          fine(() => bit(tube([[-0.09, 0.0, 0], [-0.04, 0.05, 0], [0.03, 0.05, 0], [0.07, 0.0, 0]], 0.022, { steps: 7, sides: 5 }), S.ink, { p: [-0.03, 0.23, 0.17] })),
          both(() => bit(taper(0.09, 0.05, 0.12, 0.06, 0.05), S.brass, { p: [0.2, -0.1, 0], r: [0, 0, -90] })),
        ], { p: [0, 0.02, 0], r: [0, 0, -14], s: isPicture() ? 1.16 : 1 }),
        strings: 3,
      }),
      look({ lean: -34, roll: 14 }),
    ];
  },
};
