/**
 * The Still, where draughts are made: a copper pot still one can walk into. Its fire is under the floor, its neck curls over
 * the roof and runs into a flask as tall as a hero. 5 wide, 4 deep, front facing +Z.
 */
import { Prop, TAU, mix, shade } from './arenaKit.js';
import { box, cyl, octa, taper, torus } from './kit.js';
import { curve, limb } from './sky.js';
import { barrel, crate } from './townFurniture.js';
import { BRASS, DARK, IRON, WARM, WOOD, beam, bracket, canopy, door, lantern, sign } from './townKit.js';

const HALF = Math.PI / 2;
const RED = '#ff4d5e';
const BLUE = '#4aa8ff';
const COPPER = '#c8703f';
/** Middle of the pot. */
const [X, Z] = [-0.45, -0.35];
/** The pot from below: [height, radius]. */
const POT = [[0.55, 1.62], [1.1, 1.7], [2.3, 1.72], [3, 1.62], [3.55, 1.36], [3.95, 0.96], [4.25, 0.6], [4.7, 0.42], [5.2, 0.34]];

/** A corked bottle with something in it that glows. */
const bottle = (p, at, tint, k = 1) => {
  const q = new Prop().lit(cyl(0.06, 0.13, 0.26, 6), tint, 0.62, { p: [0, 0.13, 0] }).add(cyl(0.05, 0.05, 0.14, 5), '#cbbfd0', { p: [0, 0.32, 0], ao: 0 });
  p.merge(q, { at, k });
};

function pot(p, s) {
  // Rain has turned it green from the shoulders down, and the fire has blackened its foot.
  const weather = (x, y, z) => {
    const streak = Math.max(0, Math.sin(Math.atan2(x, z) * 5 + 1) * 0.5 + Math.sin(Math.atan2(x, z) * 11) * 0.3) * (y > 1.6 && y < 3.8 ? 0.62 : 0.2);
    return mix(mix(COPPER, '#4fae95', streak), DARK, Math.max(0, 1.2 - y) * 0.5);
  };
  for (let i = 1; i < POT.length; i++) {
    const [[y0, r0], [y1, r1]] = [POT[i - 1], POT[i]];
    p.add(cyl(r1, r0, y1 - y0, 14), (x, y, z) => weather(x - X, y, z - Z), { p: [X, (y0 + y1) / 2, Z], ao: 0.05, vary: 0.08 });
  }
  for (const [y, r] of [[1.1, 1.74], [3, 1.66], [4.25, 0.64]]) {
    p.add(torus(r, 0.075, 16), BRASS, { p: [X, y, Z], r: [HALF, 0, 0], ao: 0 });
    if (r > 1) for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; p.add(octa(0.07), shade(BRASS, 1.25), { p: [X + Math.sin(a) * (r + 0.05), y, Z + Math.cos(a) * (r + 0.05)], ao: 0 }); }
  }
  // Portholes to either side of the way in.
  for (const a of [-1.15, 1.15, 2.6, -2.6]) {
    const at = [X + Math.sin(a) * 1.69, 2.1, Z + Math.cos(a) * 1.69];
    p.lit(cyl(0.3, 0.3, 0.1, 10), WARM, 1.2, { p: at, r: [HALF, 0, -a] }).add(torus(0.32, 0.07, 10), BRASS, { p: at, r: [0, a, 0], ao: 0 });
  }
}

/** The neck: up out of the pot, over, and down into the flask. */
function neck(p) {
  const way = curve([[X, 5, Z], [X + 0.05, 5.75, Z], [X + 0.6, 6.2, Z + 0.05], [X + 1.4, 5.85, Z + 0.15], [1.75, 4.6, Z + 0.3], [1.85, 3.1, Z + 0.4], [1.85, 2.5, Z + 0.4]], 16);
  p.add(limb(way, way.map((_, i) => 0.34 - i * 0.0135), { seg: 8 }), COPPER, { ao: 0.1, vary: 0.05 });
  for (const i of [3, 7, 11]) p.add(octa(0.1), BRASS, { p: [way[i][0], way[i][1] + 0.3, way[i][2]], ao: 0 });
}

/** What comes out of it, on an iron stand: blue, for a clear head. */
function flask(p) {
  const at = [1.85, 0, Z + 0.4];
  // Full to the shoulder, darker towards the bottom, with bubbles rising in it; above that only glass.
  p.lit(cyl(0.62, 0.6, 0.34, 10), '#5cc0ff', 0.72, { p: [at[0], 1.44, at[2]] }).lit(cyl(0.6, 0.3, 0.42, 10), '#2f86e8', 0.62, { p: [at[0], 1.06, at[2]] }).lit(cyl(0.54, 0.62, 0.08, 10), '#b8ecff', 0.95, { p: [at[0], 1.65, at[2]] });
  p.add(cyl(0.2, 0.54, 0.4, 10), '#8fb4d8', { p: [at[0], 1.88, at[2]], ao: 0.1 }).add(cyl(0.15, 0.2, 0.34, 8), '#a8c8e4', { p: [at[0], 2.22, at[2]], ao: 0 });
  for (let i = 0; i < 7; i++) { const a = i * 2.4; p.lit(octa(0.04 + (i % 3) * 0.014), '#dff6ff', 0.95, { p: [at[0] + Math.sin(a) * 0.6, 1.3 + ((i * 3) % 7) * 0.042, at[2] + Math.cos(a) * 0.6] }); }
  p.add(torus(0.18, 0.05, 8), '#d8e6f0', { p: [at[0], 2.4, at[2]], r: [HALF, 0, 0], ao: 0 }).add(torus(0.5, 0.05, 10), IRON, { p: [at[0], 0.96, at[2]], r: [HALF, 0, 0], ao: 0 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; beam(p, [at[0] + Math.sin(a) * 0.48, 0.98, at[2] + Math.cos(a) * 0.48], [at[0] + Math.sin(a) * 0.66, 0.1, at[2] + Math.cos(a) * 0.66], 0.08, IRON); }
}

export function still(s) {
  const p = new Prop();
  const stone = '#81778a';
  p.add(box(5, 0.12, 4), shade(stone, 0.7), { p: [0, 0.06, 0], ao: 0 });

  // The hearth: a ring of brick, with the fire showing between them.
  p.add(cyl(1.86, 1.98, 0.5, 14), '#8c4a3a', { p: [X, 0.3, Z], ao: 0.25, vary: 0.12 });
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * TAU;
    if (Math.cos(a) > 0.86) continue;
    p.lit(box(0.34, 0.2, 0.1), i % 2 ? '#ff7a2c' : '#ffa04a', 1.5, { p: [X + Math.sin(a) * 1.93, 0.34, Z + Math.cos(a) * 1.93], r: [0, a, 0] });
    p.add(box(0.16, 0.54, 0.26), shade('#8c4a3a', s.range(0.8, 1.2)), { p: [X + Math.sin(a + 0.22) * 1.95, 0.31, Z + Math.cos(a + 0.22) * 1.95], r: [0, a + 0.22, 0], ao: 0.1 });
  }
  pot(p, s);
  neck(p);
  flask(p);

  // The way in, under a blue awning, with bottles on a board at either hand.
  p.add(box(1.7, 0.2, 0.7), shade(stone, 1.2), { p: [X, 0.16, 1.55] });
  door(p, s, { at: [X, 0.24, 1.28], w: 1.15, h: 2.1, tint: '#7a4a38', stone: null, glow: WARM });
  p.merge(canopy(s, { low: { w: 3.9, d: 2.6, y: 2.72, z: 0.62 }, high: { w: 3, d: 0.4, y: 3.4, z: 1.02 }, tints: ['#24569e', '#d9ccb0'], stripe: 0.46, rows: 2, valance: 0.28, faces: [0, 1, 3] }), { at: [X, 0, 0] });
  for (const side of [-1, 1]) beam(p, [X + side * 1.8, 0.1, 1.82], [X + side * 1.8, 2.75, 1.82], 0.11, WOOD);
  for (const [side, tint] of [[-1, RED], [1, BLUE]]) {
    const x = X + side * 1.26;
    p.add(box(0.94, 0.09, 0.5), '#a57a58', { p: [x, 1.02, 1.6] });
    for (const e of [-1, 1]) p.add(box(0.09, 0.98, 0.4), WOOD, { p: [x + e * 0.4, 0.5, 1.58] });
    for (let i = 0; i < 5; i++) bottle(p, [x + (i % 3 - 1) * 0.28 + (i > 2 ? 0.14 : 0), 1.07, i > 2 ? 1.72 : 1.5], tint, 1.05);
  }
  p.merge(crate(s, { k: 0.72, goods: '#cf4a3e' }), { at: [X - 1.3, 0.12, 1.55], ry: 0.12 }).merge(barrel(s), { at: [2, 0.1, -1.35], k: 0.85 });
  lantern(p, [X - 1.55, 2.76, 1.6], 0.8);

  // The sign hangs in front of the shoulder, where the square can see it.
  bracket(p, [X, 4.35, Z + 0.45], 1.9, 0.8);
  sign(p, 'flask', { at: [X, 4.32, Z + 2.15], shape: 'round', board: '#24405f', k: 0.56, drop: 0.1, tint: '#ff6f7c' });
  // The upper end of the neck lets off a little steam.
  p.add(taper(0.12, 0.2, 0.34, 0.12, 0.2), BRASS, { p: [X, 5.95, Z - 0.1], ao: 0 });
  return p;
}

/** Light and steam, relative to the building; see HEARTHS and CHIMNEYS in townBuildings.js. */
export const STILL = {
  hearths: [
    { at: [X, 1.6, 2.7], color: WARM, power: 9, reach: 8, flicker: 0.05 },
    { at: [1.9, 1.4, 1.1], color: BLUE, power: 6, reach: 6, flicker: 0 },
    { at: [X - 1.9, 0.6, 0.6], color: '#ff8a3c', power: 7, reach: 5, flicker: 0.2 },
  ],
  chimneys: [{ at: [X, 6.1, Z - 0.1], k: 0.55, tint: '#b8c4e0' }],
};
