/** Kite Graves: the dead were tied to the wind here. Orange and cream silk, bamboo, red string, and a bow for everybody who was missed. */
import { around, at, bit, both, clock, fine, rope, studs } from '../bits.js';
import { GRIP, halves, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { hollowed, lute, NECK } from '../lutes.js';
import { HANDLE, mace } from '../maces.js';
import { box, circle, cone, cyl, ico, isPicture, lathe, path, sheet, slab, taper, torusOf, tube } from '../shapes.js';
import { SHAFT, orb, staff } from '../staffs.js';
import { S, dyed, stuff } from '../stuff.js';

const SILK = stuff('cloth', '#b03c10', '#ffb04c');
const CREAM = stuff('cloth', '#b8986a', '#fff4d8');
const TEAL = stuff('cloth', '#0e5a68', '#62d8cc');
const STRING = stuff('leather', '#8a1424', '#f4604c');
const SPAR = dyed(S.pale, '#8a6238', '#f4d89c');
/** The bow of a kite's tail: two loops of cloth and the knot. */
const bow = (of, p, turn = 0, k = 1) => at([both(() => bit(slab([[0, 0.05], [0.24, 0.17], [0.27, 0], [0.24, -0.17], [0, -0.05]], 0.09, 0.03), of)), bit(ico(0.075), STRING, { p: [0, 0, 0.02] })], { p, r: [0, 0, turn], s: k });

export default {
  // It came down on a Tuesday with nobody on it. The frame got an edge, the tail stayed.
  'f13.sword': () => {
    const [wide, bar, tip] = [0.44, 1.0, 1.58];
    const pane = (points, of) => bit(slab(points, 0.05, 0.012), of, { vary: 0.14 });
    const edge = { color: halves(S.bright, S.bright.back, 0.4), tag: 'edge', ao: 0.04, vary: 0.05 };
    const tail = isPicture() ? [[0, -0.4, 0], [0.12, -0.62, 0.02], [0.42, -0.62, 0.04], [0.62, -0.4, 0.04], [0.84, -0.3, 0]] : [[0, -0.4, 0], [-0.04, -0.6, 0], [0.02, -0.86, 0]];
    return [
      sword({
        blade: [
          // Four panes, two colours
          pane([[0, 0.1], [0, bar], [-wide + 0.05, bar]], SILK), pane([[0, 0.1], [wide - 0.05, bar], [0, bar]], CREAM),
          pane([[0, bar], [0, tip - 0.1], [-wide + 0.05, bar]], CREAM), pane([[0, bar], [wide - 0.05, bar], [0, tip - 0.1]], SILK),
          // Steel all round them
          both(() => bit(slab([[0.05, 0.06], [wide + 0.03, bar], [0, tip + 0.04], [0, tip - 0.16], [wide - 0.1, bar], [0.02, 0.24]], 0.11, 0.045), S.bright, edge)),
          bit(cyl(0.04, 0.05, tip - 0.16, 7), SPAR, { p: [0, (tip - 0.1) / 2 + 0.02, 0.035] }),
          bit(cyl(0.042, 0.042, wide * 2 + 0.24, 7).rotateZ(Math.PI / 2), SPAR, { p: [0, bar, 0.05] }),
          both(() => bit(ico(0.07), S.brass, { p: [wide + 0.13, bar, 0.05] })),
          bit(ico(0.1), STRING, { p: [0, bar, 0.07], s: [1.1, 1, 0.7] }),
        ],
        // The reel its string was wound on is the guard now.
        guard: [bit(cyl(0.05, 0.05, 0.62, 7).rotateZ(Math.PI / 2), SPAR), both(() => bit(box(0.07, 0.2, 0.17), SPAR, { p: [0.27, 0.02, 0] })), (isPicture() ? [0.06, 0.13, 0.2] : [0.13]).map((x) => both(() => bit(cyl(0.082, 0.082, isPicture() ? 0.06 : 0.2, 9).rotateZ(Math.PI / 2), STRING, { p: [x, 0, 0] })))],
        grip: GRIP.cord({ of: SPAR, wound: STRING, n: 6 }),
      }),
      bit(tube(tail, 0.03, { steps: 16, sides: 5 }), STRING),
      isPicture() ? [bow(TEAL, [0.22, -0.67, 0.05], 100, 0.8), bow(SILK, [0.54, -0.5, 0.06], 142, 0.74), bow(TEAL, [0.86, -0.28, 0.02], 116, 0.64)] : [bow(TEAL, [-0.02, -0.62, 0], 0, 0.62), bow(SILK, [0.02, -0.86, 0], 0, 0.52)],
      look({ lean: -45, roll: 14 }),
    ];
  },

  // What was still to be said, folded so that it would arrive. Both came back unread, and faster.
  'f13.daggers': () => {
    /** A sheet folded to a dart: `w` how far its wings reach, `up` how far they are raised, `long` from tail to nose. */
    const dart = (w, up, long, of, second, seal) => {
      if (!isPicture()) [w, long] = [w * 0.66, long * 0.86];
      /** Paper has two sides, a sheet has one. */
      const tri = (a, b, c, m) => [[a, b, c], [a, c, b]].map(([i, j, l]) => bit(sheet((u, v) => [0, 1, 2].map((k) => i[k] + (j[k] - i[k]) * v + (l[k] - j[k]) * v * u), 1, 1), m, { vary: 0.03, ao: 0 }));
      const nose = [0, long, 0];
      const one = [
        tri(nose, [0.03, 0, -0.02], [w * 0.52, 0.04, up * 0.6], of),
        tri(nose, [w * 0.52, 0.04, up * 0.6 + 0.01], [w, -0.04, up * 0.5], second),
        // The fold underneath
        tri(nose, [0.03, 0, -0.02], [0.02, 0.02, -0.26], second),
        // An edge of steel along each wing: this is a letter that opens others.
        bit(slab([[0, long + 0.06], [w + 0.05, -0.05], [w - 0.07, -0.03], [-0.005, long - 0.2]], 0.06, 0.02), S.bright, { p: [0, 0, up * 0.26], r: [0, (-Math.atan2(up * 0.5, w) * 180) / Math.PI, 0], tag: 'edge', vary: 0.04 }),
      ];
      return [
        both(() => one),
        fine(() => [0.2, 0.32, 0.44].map((y, i) => bit(box(w * (0.34 - i * 0.05), 0.026, 0.012), S.ink, { p: [w * 0.3 - i * 0.02, y, up * 0.34 + 0.025], r: [0, -22, 0] }))),
        bit(slab(circle(0.095, 10), 0.07, 0.025), seal, { p: [0, 0.16, 0.05] }),
        // The rest of the letter, rolled up and tied: the grip
        bit(cyl(0.085, 0.085, 0.44, 9), of, { p: [0, -0.2, -0.02] }), fine(() => bit(torusOf(0.05, 0.016, 12).rotateX(Math.PI / 2), S.ink, { p: [0, -0.425, -0.02] })),
        [-0.08, -0.2, -0.32].map((y, i) => bit(torusOf(0.09, 0.024, 9).rotateX(Math.PI / 2), STRING, { p: [0, y, -0.02], tag: i === 2 ? 'trim' : undefined })),
        bow(seal, [0, -0.2, 0.09], 0, 0.52),
      ];
    };
    return pair(
      dart(0.5, 0.2, 1.2, dyed(CREAM, '#d8c8a8', '#fffdf2'), dyed(CREAM, '#a88c64', '#f4deb4'), stuff('leather', '#8a0c20', '#f04a4a')),
      dart(0.4, 0.24, 1.26, dyed(CREAM, '#7cb4d8', '#e0f8ff'), dyed(CREAM, '#3a6ca4', '#a4d4f4'), stuff('leather', '#a8480c', '#ffa83c')),
      { pose: [{ p: [0.36, -0.5, 0.14], r: [12, 26, -40] }, { p: [-0.5, -0.02, -0.14], r: [14, 22, -34] }] },
    );
  },

  // Every weathercock looks where the wind comes from. This one looks where it goes, and it does not like what comes back.
  'f13.staff': () => {
    const RED = stuff('leather', '#8a0c1c', '#ff5a48');
    const plume = (of, way, r) => bit(tube(way.map(([x, y], i) => [x, y, 0.04 - i * 0.02]), (t) => r * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))) * (t > 0.96 ? 0.4 : 1), { steps: 11, sides: 6, squash: 0.55 }), of, { ao: 0, vary: 0.14 });
    return [
      staff({
        shaft: SHAFT.jointed({ of: SPAR, ring: TEAL }),
        head: at([
          bit(cone(0.14, 0.2, 8), S.brass, { p: [0, 0.02, 0], tag: 'trim' }),
          orb('#ffb43a', [0, 0.22, 0], 0.15, { power: 1.6, white: 0.15 }),
          // The arrow it turns on
          bit(cyl(0.036, 0.036, 1.24, 6).rotateZ(Math.PI / 2), S.brass, { p: [-0.06, 0.42, 0] }),
          bit(slab([[0, 0.13], [0.26, 0], [0, -0.13], [0.06, 0]], 0.08, 0.025), S.brass, { p: [0.5, 0.42, 0] }), bit(slab([[0, 0], [-0.12, 0.15], [-0.34, 0.15], [-0.22, 0], [-0.34, -0.15], [-0.12, -0.15]], 0.07, 0.025), SILK, { p: [-0.5, 0.42, 0] }),
          // Legs, body, and the neck that is turned all the way round
          [[0.02, 0.04], [0.16, -0.04]].map(([x, z]) => bit(cyl(0.032, 0.032, 0.26, 6), S.gold, { p: [x, 0.52, z] })),
          bit(ico(0.3, 1), SILK, { p: [0.07, 0.78, 0], s: [1.12, 0.84, 0.66], r: [0, 0, 16], vary: 0.14 }),
          bit(tube([[0.18, 0.76, 0], [0.33, 0.98, 0], [0.26, 1.22, 0]], (t) => 0.21 - 0.09 * t, { steps: 7, sides: 8, squash: 0.82 }), dyed(SILK, '#c8641c', '#ffd884')),
          bit(ico(0.135, 1), dyed(SILK, '#d87c24', '#ffe4a0'), { p: [0.23, 1.27, 0] }),
          bit(cone(0.075, 0.24, 6), S.gold, { p: [0.02, 1.25, 0], r: [0, 0, 98] }),
          bit(slab([[-0.17, 0.0], [-0.21, 0.17], [-0.1, 0.11], [-0.06, 0.25], [0.04, 0.12], [0.12, 0.23], [0.15, 0.08], [0.25, 0.1], [0.16, -0.08]], 0.09, 0.035), RED, { p: [0.24, 1.36, 0], r: [0, 0, -14] }),
          bit(ico(0.07), RED, { p: [0.1, 1.12, 0], s: [0.8, 1.5, 0.8] }),
          both(() => bit(ico(0.036), S.ink, { p: [0, 0, 0.115] })).map((b) => at(b, { p: [0.17, 1.31, 0] })).slice(0, 1),
          // A tail of silk: this is what the wind takes hold of.
          plume(TEAL, [[-0.1, 0.8], [-0.3, 1.18], [-0.56, 1.32], [-0.8, 1.16]], 0.1), plume(CREAM, [[-0.12, 0.78], [-0.4, 1.06], [-0.7, 1.08], [-0.92, 0.84]], 0.105), plume(RED, [[-0.12, 0.74], [-0.42, 0.88], [-0.68, 0.82], [-0.84, 0.6]], 0.095),
          bit(slab([[0.2, 0.1], [0.0, 0.16], [-0.26, 0.08], [-0.36, -0.06], [-0.22, -0.04], [-0.26, -0.15], [-0.08, -0.1], [-0.06, -0.2], [0.14, -0.1]], 0.08, 0.03), CREAM, { p: [0.08, 0.8, 0.2], r: [0, 6, 6] }),
        ], { s: isPicture() ? 1 : 0.84 }),
      }),
      look({ lean: -14, roll: -14 }),
    ];
  },

  // The reel of the woman who let them all up. She always had more string than graves.
  'f13.mace': () => {
    const turns = isPicture() ? 9 : 5;
    const [low, high] = [0.2, 0.92];
    const h = (high - low) / turns;
    const flange = (y, r) => [
      bit(lathe([[0.1, -0.07], [r * 0.94, -0.07], [r, -0.03], [r, 0.03], [r * 0.94, 0.07], [0.1, 0.07]], 16), SPAR, { p: [0, y, 0], vary: 0.16 }),
      // Coffin nails, so that the string would not slip
      around(isPicture() ? 8 : 6, () => bit(cyl(0.03, 0.05, 0.2, 5).rotateZ(-Math.PI / 2), S.steel, { p: [r + (isPicture() ? 0.07 : 0.03), y, 0] }), y * 30),
    ];
    return [
      mace({
        handle: HANDLE.wood({ of: SPAR, fit: S.brass }),
        head: [
          flange(0.12, isPicture() ? 0.44 : 0.38), flange(1.0, isPicture() ? 0.44 : 0.36),
          // Wound a little fuller in the middle
          Array.from({ length: turns }, (_, i) => { const t = (i + 0.5) / turns; const r = 0.26 + 0.09 * Math.sin(Math.PI * t); return bit(torusOf(r, h * 0.62, isPicture() ? 22 : 10).rotateX(Math.PI / 2), i % 3 === 1 ? dyed(STRING, '#b03c10', '#ffa850') : STRING, { p: [0, low + h * (i + 0.5), 0], r: [i % 2 ? 4 : -3, 0, i % 2 ? 3 : -3], ao: 0 }); }),
          bit(cyl(0.27, 0.27, high - low, 10), STRING, { p: [0, (low + high) / 2, 0], ao: 0 }),
          bit(lathe([[0.14, 1.06], [0.16, 1.12], [0.09, 1.2], [0, 1.22]], 8), S.brass),
          fine(() => clock(5, () => bit(cyl(0.05, 0.05, 0.03, 9), S.ink, { p: [0.27, 0, 0] })).map((b) => at(b, { r: [-90, 0, 0] })).map((b) => at(b, { p: [0, 1.075, 0] }))),
          // The end of the string, and a bow that somebody has not used yet
          isPicture() && [rope([[0.3, 0.42, 0.14], [0.52, 0.34, 0.2], [0.66, 0.02, 0.2], [0.5, -0.24, 0.14], [0.62, -0.5, 0.1]], 0.026, STRING, { strands: 2, turns: 9, steps: 40 }), bow(TEAL, [0.64, -0.52, 0.12], 24, 0.86)],
        ],
      }),
      look({ lean: -30, roll: 12, tilt: 16 }),
    ];
  },

  // It came down soft, empty and in good order. The headstock was already there; nobody had written on it.
  'f13.lute': () => {
    const LID = dyed(S.redwood, '#3a1620', '#a85444');
    const outline = [[0.2, 0.52], [0.5, 0.2], [0.27, -0.84], [-0.27, -0.84], [-0.5, 0.2], [-0.2, 0.52]].reverse();
    return [
      lute({
        body: hollowed(outline, { wood: LID, face: dyed(S.pale, '#a8783c', '#ffe4a8'), rim: LID, depth: 0.34, flat: true, angular: true, hole: [0, 0.06, 0.16], rose: S.brass, bridge: -0.52, top: 0.5, bar: S.iron }),
        neck: NECK.bound({ of: S.dark, wound: STRING }),
        // Headstock: a headstone
        head: at([
          bit(slab([[-0.21, 0], [0.21, 0], [0.22, 0.32], ...path(7, (t) => [Math.cos(Math.PI * (0.1 + 0.8 * t)) * 0.22, 0.34 + Math.sin(Math.PI * (0.1 + 0.8 * t)) * 0.2]), [-0.22, 0.32]], 0.15, 0.04), dyed(S.stone, '#4c5474', '#dce2f0'), { vary: 0.16 }),
          both(() => [0.12, 0.3].slice(0, isPicture() ? 2 : 1).map((y) => bit(taper(0.1, 0.05, 0.16, 0.07, 0.05), S.brass, { p: [0.28, y, -0.01], r: [0, 0, -90] }))),
          fine(() => [[0.4, 0.2], [0.3, 0.26], [0.2, 0.16]].map(([y, w]) => bit(box(w, 0.032, 0.02), S.slate, { p: [0, y, 0.076], low: '#3a4060', tip: '#5a6284' }))),
        ], { p: [0, -0.04, -0.02], r: [-10, 0, 0] }),
        strings: 3,
        more: [
          // The lid, pushed aside
          bit(slab(outline.map(([x, y]) => [x * 1.06, y * 1.04]), 0.09, 0.035), LID, { p: [0.17, -0.02, -0.4], r: [0, 0, -13], low: '#4a1c22', tip: '#c8684c' }),
          studs([[-0.21, 0.42, 0.09], [0.21, 0.42, 0.09], [-0.44, 0.19, 0.09], [0.44, 0.19, 0.09], [-0.24, -0.77, 0.09], [0.24, -0.77, 0.09]], 0.042, S.brass),
          // Somebody is still at home and would like to hear better.
          fine(() => [-0.095, -0.032, 0.032, 0.095].map((x, i) => [bit(tube([[x * 0.7, -0.02, 0.06], [x * 1.1, -0.07 - 0.02 * (i % 3 ? 0 : -1), 0.15], [x * 1.3, -0.15 + (i % 3 ? 0 : 0.03), 0.12]], (t) => 0.03 - 0.008 * Math.sin(Math.PI * t * 2), { steps: 8, sides: 6 }), S.ivory)])),
          bow(TEAL, [0, 0.58, 0.12], 6, 0.8),
        ],
      }),
      look({ lean: -36, roll: -20 }),
    ];
  },
};
