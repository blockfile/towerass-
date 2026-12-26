/**
 * Parts of body armour, for pictures only. A torso without a head: neck at y = 0.65, waist at -0.25, hem at -0.9, shoulders 0.55 out,
 * the chest at +Z.
 *
 *   [TORSO.plate({ of: S.steel }), SHOULDER.layered({ of: S.steel }), COLLAR.fur(), SKIRT.tassets({ of: S.steel }), look({ turn: [6, -18, 0] })]
 */
import * as THREE from 'three';
import { at, bit, both, fine, links, rope, under, warp } from '../../src/three/forge/bits.js';
import { cone, cyl, ico, lathe, loft, octa, path, seeded, sheet, slab, taper, torusOf, tube, twice } from '../../src/three/forge/shapes.js';
import { S } from '../../src/three/forge/stuff.js';

const { smoothstep } = THREE.MathUtils;
/** Half width of the body at a height; it is 0.64 as deep. */
export const girth = (y) => 0.46 + 0.15 * smoothstep(y, -0.08, 0.4) + 0.12 * smoothstep(-y, 0.2, 0.8) - 0.37 * smoothstep(y, 0.42, 0.72);
/** A point on the body: height, angle from the middle of the chest in radians, how far off it. */
export const onBody = (y, a, out = 0) => [Math.sin(a) * (girth(y) + out), y, Math.cos(a) * (girth(y) * 0.64 + out)];
const ringAt = (y, out, n = 22) => Array.from({ length: n }, (_, i) => onBody(y, (i / n) * Math.PI * 2, out));
/** A shell round the body between two heights. rows: [y, off] */
export const wrapped = (rows, of, o) => bit(loft(rows.map(([y, out]) => ringAt(y, out)), false), of, o);
/** A piece of cloth or plate laid on the body: from angle to angle, from height to height. */
export const laid = (a0, a1, y0, y1, out, of, { across = 14, along = 12, wave = 0, hem = 0, ...o } = {}) => bit(sheet((u, v) => { const a = a0 + (a1 - a0) * u; const y = y0 + (y1 - y0) * v - hem * Math.abs(Math.sin(u * 17)) * v; return onBody(y, a, (typeof out === 'function' ? out(u, v) : out) + wave * Math.sin(u * 20) * v); }, across, along), of, o);
const lining = () => bit(lathe([[0.25, 0.69], [0.2, 0.6], [0, 0.5]], 18).scale(1, 1, 0.68), S.ink);
const base = (of, low = -0.9) => bit(loft([[low, 0], [-0.55, 0], [-0.2, 0], [0.1, 0], [0.36, 0], [0.5, 0], [0.57, 0], [0.64, 0], [0.7, 0]].filter(([y]) => y >= low).map(([y]) => ringAt(y, 0)), false), of);

export const TORSO = {
  /** A breastplate with an edge down its middle */
  plate: ({ of = S.steel, trim = S.brass, under = S.leather } = {}) => { const chest = (y, a, out) => { const p = onBody(y, a, out); return [p[0], p[1], p[2] + 0.13 * Math.max(0, Math.cos(a)) ** 3 * smoothstep(y, -0.4, 0.1) * (1 - 0.6 * smoothstep(y, 0.2, 0.6))]; }; return [base(under, -0.5), bit(sheet((u, v) => chest(0.56 - v * 0.8, -1.75 + 3.5 * u, 0.05), 26, 10), of), bit(sheet((u, v) => onBody(0.56 - v * 0.8, 1.5 + 3.3 * u, 0.045), 14, 6), of), wrapped([[-0.5, 0.07], [-0.36, 0.08], [-0.22, 0.05]], of), wrapped([[-0.27, 0.06], [-0.25, 0.09], [-0.19, 0.09], [-0.17, 0.05]], trim), bit(tube(path(14, (t) => { const a = -1.2 + 2.4 * t; return chest(0.56 - 0.1 * Math.cos(a), a, 0.06); }), 0.035, { steps: 24, sides: 5 }), trim), lining()]; },
  /** Rings of steel */
  mail: ({ of = S.steel, under = S.red, low = -0.78 } = {}) => [base(S.ink), ...Array.from({ length: 14 }, (_, j) => Array.from({ length: 14 }, (_, i) => { const y = 0.6 - j * 0.1; if (y < low) return null; const a = (i + (j % 2) / 2 - 6.75) * 0.25; return bit(torusOf(0.063, 0.023, 7), of, { p: onBody(y, a, 0.02), r: [20, (a * 180) / Math.PI, 0], s: [1.1, 0.95, 1], ao: 0.3, vary: 0.12 }); })), Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * 0.36; return bit(slab([[-0.12, 0.16], [0.12, 0.16], [0.12, -0.08], [-0.12, -0.08]], 0.1, 0.04), under, { p: onBody(low - 0.1, a, -0.01), r: [0, (a * 180) / Math.PI, 0] }); })],
  /** Scales of a fish, a dragon, a roof */
  scales: ({ of = S.verdigris, second = of, rows = 10, under = S.ink } = {}) => [base(under), ...Array.from({ length: rows }, (_, j) => Array.from({ length: 13 }, (_, i) => { const y = 0.62 - (j * 1.4) / rows; const a = (i + (j % 2) / 2 - 6.25) * 0.28; return bit(slab([[-0.105, 0.1], [0.105, 0.1], [0.105, -0.06], [0, -0.16], [-0.105, -0.06]], 0.045, 0.016), (i * 7 + j * 3) % 5 ? of : second, { p: onBody(y, a, 0.035), r: [-14, (a * 180) / Math.PI, 0], vary: 0.16 }); })), lining()],
  /** Bands from chest to hem, one over the other */
  bands: ({ of = S.steel, trim = S.leather, n = 5, stud = S.brass } = {}) => [base(S.hide), ...Array.from({ length: n }, (_, i) => { const y = 0.42 - (i * 1.2) / n; const h = 1.3 / n; return wrapped([[y - h, 0.03], [y - h * 0.9, 0.085 - i * 0.004], [y - 0.05, 0.055], [y, 0.02]], of, { vary: 0.14 }); }), ...[-0.5, 0.5].map((a) => laid(a - 0.09, a + 0.09, 0.44, -0.86, 0.1, trim, { across: 2 })), ...[-0.5, 0.5].flatMap((a) => Array.from({ length: n }, (_, i) => bit(ico(0.035), stud, { p: onBody(0.32 - (i * 1.2) / n, a, 0.12) })))],
  /** Leather with laces */
  jerkin: ({ of = S.leather, lace = S.linen, under = S.linen } = {}) => [base(under, -0.55), laid(0.12, Math.PI * 2 - 0.12, 0.56, -0.74, 0.045, of, { across: 32, along: 12, hem: 0.03 }), ...Array.from({ length: 5 }, (_, i) => [1, -1].map((s) => bit(tube([onBody(0.36 - i * 0.17, -s * 0.24, 0.07), onBody(0.3 - i * 0.17, 0, 0.09), onBody(0.24 - i * 0.17, s * 0.24, 0.07)], 0.022, { steps: 4, sides: 5 }), lace))), ...both(() => laid(0.1, 0.2, 0.56, -0.74, 0.06, S.tan, { across: 2 })), lining()],
  /** Quilted: soft squares */
  quilt: ({ of = S.sacking, second = of, button = S.brass } = {}) => [base(S.hide), ...Array.from({ length: 9 }, (_, j) => Array.from({ length: 11 }, (_, i) => { const y = 0.5 - j * 0.165; const a = (i + (j % 2) / 2 - 5.25) * 0.33; return bit(slab([[0, 0.17], [0.155, 0], [0, -0.17], [-0.155, 0]], 0.14, 0.055), j % 2 ? of : second, { p: onBody(y, a, 0), r: [0, (a * 180) / Math.PI, 0] }); })), ...fine(() => [0, 1, 2, 3].map((j) => bit(ico(0.05), button, { p: onBody(0.33 - j * 0.33, 0, 0.09) }))), lining()],
  /** A long coat, open in front */
  coat: ({ of = S.blue, lining: inner = S.red, under = S.linen, button = S.brass, open = 0.3, low = -1.25, flare = 0.2 } = {}) => [base(under, -0.8), bit(sheet((u, v) => { const y = 0.58 - v * (0.58 - low); const a = open + smoothstep(v, 0.5, 1) * 0.3 + u * (Math.PI * 2 - 2 * (open + smoothstep(v, 0.5, 1) * 0.3)); return onBody(Math.max(y, -0.9), a, 0.06 + flare * Math.max(0, v - 0.45) * (1 + 0.24 * Math.sin(u * 22))).map((q, k) => (k === 1 ? y : q)); }, 40, 14), of), ...both(() => [bit(slab([[0, 0], [0.2, 0.06], [0.3, -0.18], [0.1, -0.62], [0, -0.5]], 0.06, 0.02), inner, { p: [0.1, 0.52, 0.32], r: [-8, 22, 0] })]), ...both(() => fine(() => [0, 1, 2, 3].map((i) => bit(ico(0.04), button, { p: onBody(0.06 - i * 0.17, open + 0.12, 0.1) }))))],
  /** Laid across the chest and tied: a robe */
  robe: ({ of = S.purple, edge = S.gold, belt = S.gold, low = -1.15 } = {}) => [bit(sheet((u, v) => { const a = u * Math.PI * 2; const y = 0.6 - v * (0.6 - low); return onBody(Math.max(y, -0.9), a, 0.05 + 0.2 * smoothstep(v, 0.55, 1) * (1 + 0.3 * Math.sin(a * 9))).map((q, k) => (k === 1 ? y : q)); }, 44, 14), of), ...[1, -1].map((s) => bit(tube([[s * 0.24, 0.66, 0.08], onBody(0.42, s * 0.42, 0.1), onBody(0.08, 0, s > 0 ? 0.12 : 0.1), onBody(-0.2, -s * 0.4, 0.1)], 0.06, { steps: 14, sides: 6, squash: 1.6 }), edge)), wrapped([[-0.3, 0.07], [-0.28, 0.11], [-0.14, 0.11], [-0.12, 0.07]], belt), bit(taper(0.09, 0.16, 0.5, 0.05, 0.06), belt, { p: [0.14, -0.5, 0.46], r: [-10, 0, 6] }), lining()],
  /** A cloak that hides whether there is anybody inside */
  cloak: ({ of = S.blue, lining: inner = S.ink, clasp = S.gold, low = -1.05, wide = 0.42 } = {}) => [bit(sheet((u, v) => { const a = 0.24 + 0.3 * v + u * (Math.PI * 2 - 0.48 - 0.6 * v); const r = 0.3 + (0.3 + wide) * smoothstep(v, 0, 0.35) * (0.72 + 0.28 * v) + 0.04 * Math.sin(u * 40) * v; return [Math.sin(a) * r * 1.08, 0.62 - v * (0.62 - low), Math.cos(a) * r * 0.72]; }, 60, 14), of), bit(sheet((u, v) => { const a = 0.26 + 0.32 * v + u * (Math.PI * 2 - 0.52 - 0.64 * v); const r = 0.27 + (0.28 + wide) * smoothstep(v, 0, 0.35) * (0.7 + 0.28 * v); return [Math.sin(a) * r * 1.08, 0.6 - v * (0.6 - low), Math.cos(a) * r * 0.7]; }, 40, 10), inner), bit(octa(0.12), clasp, { p: [0, 0.56, 0.3] }), bit(torusOf(0.13, 0.035, 12), clasp, { p: [0, 0.56, 0.27] })],
  /** Staves and hoops */
  barrel: ({ of = S.oak, hoop = S.iron, n = 14, strap = S.leather } = {}) => [bit(lathe([[0.5, -0.8], [0.62, -0.45], [0.66, -0.1], [0.62, 0.25], [0.5, 0.56], [0.44, 0.56], [0.44, 0.3]], n).scale(1, 1, 0.82), of, { vary: 0.24 }), ...[[-0.6, 0.58], [-0.2, 0.67], [0.34, 0.6]].map(([y, r]) => bit(torusOf(r, 0.05, 26).rotateX(Math.PI / 2), hoop, { p: [0, y, 0], s: [1, 1, 0.84] })), ...both(() => bit(tube([[0.34, 0.5, 0.36], [0.4, 0.86, 0.08], [0.34, 0.5, -0.36]], 0.07, { squash: 1.7, steps: 10 }), strap))],
  /** Somebody else's ribs over one's own */
  ribs: ({ of = S.bone, under = S.blackhide, light } = {}) => [base(under), bit(taper(0.13, 0.09, 0.62, 0.08, 0.06), of, { p: [0, 0.18, 0.42] }), ...both(() => [0, 1, 2, 3, 4].map((i) => bit(tube([[0.04, 0.42 - i * 0.14, 0.42], onBody(0.4 - i * 0.16, 0.6, 0.1), onBody(0.34 - i * 0.17, 1.3, 0.1), onBody(0.3 - i * 0.16, 2, 0.06)], (t) => 0.056 - t * 0.012, { steps: 12, sides: 6 }), of))), bit(slab(twice([[0, -0.5], [0.24, -0.42], [0.4, -0.24], [0.3, -0.34], [0.12, -0.34], [0, -0.38]]), 0.12, 0.04), of, { p: [0, -0.16, 0.36] }), light && bit(ico(0.14), light, { p: [0, 0.16, 0.24] })],
  /** Bandages, strips, ropes, roots: wound round and round */
  wound: ({ of = S.linen, second = of, n = 10, thick = 0.09, under = S.hide } = {}) => [base(under), ...Array.from({ length: n }, (_, i) => { const y = 0.44 - (i * 1.22) / n; return bit(tube(path(14, (t) => { const a = t * Math.PI * 2 * (13 / 14); return onBody(y + 0.07 * Math.sin(a + i * 2.1), a, 0.03); }), thick, { closed: true, steps: 28, sides: 7, squash: 1.35 }), i % 2 ? second : of, { vary: 0.12 }); }), lining()],
  /** Leaves, feathers or petals hanging in rows */
  plumed: ({ of = S.autumn, second = S.leaf, rows = 8, long = 0.36, seed = 1 } = {}) => { const rand = seeded(seed); return [base(S.hide), ...Array.from({ length: rows }, (_, j) => Array.from({ length: 11 }, (_, i) => { const y = 0.58 - (j * 1.34) / rows; const a = (i + (j % 2) / 2 - 5.25) * 0.33; return bit(slab([[0, 0.08], [0.11, -long * 0.35], [0, -long], [-0.11, -long * 0.35]], 0.035, 0.012), rand() < 0.4 ? second : of, { p: onBody(y, a, 0.05), r: [-16 + rand() * 10, (a * 180) / Math.PI, rand() * 24 - 12], vary: 0.16 }); })), lining()]; },
  /** Long fur or grass */
  shaggy: ({ of = S.pelt, rows = 9, seed = 2, long = 0.3 } = {}) => { const rand = seeded(seed); return [base(S.hide), ...Array.from({ length: rows }, (_, j) => Array.from({ length: 18 }, (_, i) => { const y = 0.6 - (j * 1.36) / rows; const a = (i + rand() * 0.6 - 9) * 0.21; return bit(cone(0.075, long * (0.8 + rand() * 0.5), 5), of, { p: onBody(y - long * 0.3, a, 0.05), r: [174 + rand() * 10, (a * 180) / Math.PI, rand() * 20 - 10], ao: 0 }); }))]; },
  /** One curved shell, front and back: turtle, beetle, bark */
  carapace: ({ of = S.greenhide, edge = S.horn, under = S.leather } = {}) => [base(under), bit(ico(0.6, 2), of, { p: [0, -0.02, 0.1], s: [0.98, 1.22, 0.74] }), ...[[0, 0.3], [0, -0.12], [0, -0.52], [-0.32, 0.1], [0.32, 0.1], [-0.3, -0.32], [0.3, -0.32]].map(([x, y]) => { const z = 0.1 + 0.46 * Math.sqrt(Math.max(0, 1 - (x / 0.62) ** 2 - ((y + 0.02) / 0.76) ** 2)); return bit(slab(path(7, (t) => { const a = t * Math.PI * 2 * (6 / 7) ; return [Math.cos(a) * 0.17, Math.sin(a) * 0.19]; }), 0.1, 0.05), of, { p: [x, y, z - 0.01], r: [-y * 60, x * 90, 0], vary: 0.2 }); }), bit(torusOf(0.6, 0.065, 26), edge, { p: [0, -0.02, 0.1], s: [0.98, 1.22, 1] })],
};

export const SHOULDER = {
  cap: ({ of = S.steel, trim = S.brass, r = 0.3 } = {}) => both(() => at([bit(lathe([[r, -0.06], [r * 0.98, 0.04], [r * 0.7, 0.18], [0, 0.26]], 14), of), bit(torusOf(r, 0.035, 16).rotateX(Math.PI / 2), trim, { p: [0, -0.05, 0] })], { p: [0.6, 0.4, 0.02], r: [8, 0, -28] })),
  layered: ({ of = S.steel, trim = S.gold, n = 3 } = {}) => both(() => Array.from({ length: n }, (_, k) => { const i = n - 1 - k; return at([bit(lathe([[0.32, 0], [0.27, 0.13], [0.15, 0.22], [0, 0.25]], 12), of), bit(torusOf(0.31, 0.03, 14).rotateX(Math.PI / 2), trim)], { p: [0.6 + i * 0.1, 0.36 - i * 0.17, 0.04], r: [8, 0, -26 - i * 11], s: 1 - i * 0.1 }); })),
  spiked: ({ of = S.iron, thorn = S.steel } = {}) => both(() => [bit(ico(0.31, 1), of, { p: [0.64, 0.36, 0], s: [1, 0.86, 1] }), ...[[-14, 10], [-50, 0], [-88, 0], [-62, 46], [-62, -46]].map(([r, y]) => at(bit(cone(0.1, 0.42, 6), thorn, { p: [0, 0.42, 0] }), { p: [0.64, 0.34, 0], r: [y, 0, r] }))]),
  fur: ({ of = S.fur, seed = 3 } = {}) => both(() => { const rand = seeded(seed); return Array.from({ length: 34 }, () => { const [u, v] = [rand() * 360, 20 + rand() * 80]; return at(bit(cone(0.09, 0.32, 5), of, { p: [0, 0.24, 0], ao: 0 }), { p: [0.56, 0.36, 0], r: [v * Math.cos(u), 0, -v * Math.abs(Math.sin(u)) - 20] }); }); }),
  leaves: ({ of = S.leaf, n = 7 } = {}) => both(() => Array.from({ length: n }, (_, i) => bit(slab([[0, 0], [0.13, 0.14], [0, 0.44], [-0.13, 0.14]], 0.04, 0.014), of, { p: [0.5, 0.48, -0.16 + (i % 3) * 0.16], r: [(i % 3) * 30 - 30, 0, -40 - i * 14] }))),
  crystals: ({ of = S.ice } = {}) => both(() => [[0, 0.5, 0, -18, 0.5], [0.12, 0.42, 0.08, -48, 0.42], [0.16, 0.3, -0.04, -80, 0.36], [0.02, 0.42, 0.16, -34, 0.34]].map(([x, y, z, r, h]) => bit(lathe([[0.08, 0], [0.13, h * 0.26], [0.1, h * 0.72], [0, h]], 6), of, { p: [0.5 + x, y - 0.1, z], r: [z * 90, 0, r], ao: 0, vary: 0.18 }))),
  /** A button and a fringe */
  epaulette: ({ of = S.gold, fringe = S.gold } = {}) => both(() => [bit(slab([[-0.28, -0.12], [0.16, -0.17], [0.28, 0], [0.16, 0.17], [-0.28, 0.12]], 0.08, 0.03).rotateX(-Math.PI / 2), of, { p: [0.56, 0.53, 0], r: [0, 0, -16] }), ...Array.from({ length: 9 }, (_, i) => { const a = -1.5 + i * 0.375; return bit(taper(0.05, 0.065, 0.24, 0.05, 0.06), fringe, { p: [0.63 + Math.cos(a) * 0.22, 0.34, Math.sin(a) * 0.22], r: [0, 0, 6] }); })]),
  puffed: ({ of = S.red, stripe = S.yellow } = {}) => both(() => Array.from({ length: 7 }, (_, i) => bit(tube([[0.46, 0.5, 0], [0.74, 0.44, 0], [0.86, 0.14, 0], [0.66, -0.12, 0]], (t) => 0.03 + 0.1 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.03)), { steps: 10, sides: 6 }), i % 2 ? stripe : of, { p: [0, 0, (i - 3) * 0.075] }))),
};

const arm = (long, bend = 0) => [[0.42, 0.42, 0], [0.62, 0.3, 0], [0.62 + long * 0.5, 0.3 - long * 0.8, 0.02 + bend]];
const end = (long, bend = 0) => ({ p: [0.62 + long * 0.5, 0.3 - long * 0.8, 0.02 + bend], r: [0, 0, 32] });
const rim = (r, thick, n = 16) => torusOf(r, thick, n).rotateX(Math.PI / 2);
/** Sleeves decide the outline: none, short, to the wrist, torn, wide as a bell. */
export const SLEEVE = {
  short: ({ of = S.linen, cuff } = {}) => both(() => [bit(tube(arm(0.2), (t) => 0.2 + 0.03 * t, { steps: 7, sides: 12 }), of), at([bit(cyl(0.2, 0.2, 0.03, 12), S.ink), cuff && bit(rim(0.22, 0.05), cuff)], end(0.2))]),
  long: ({ of = S.linen, cuff = S.gold, long = 0.95 } = {}) => both(() => [bit(tube(arm(long), (t) => 0.2 - 0.05 * t, { steps: 9, sides: 12 }), of), at([bit(cyl(0.14, 0.14, 0.03, 12), S.ink), cuff && bit(lathe([[0.15, 0.16], [0.2, 0.14], [0.21, -0.02], [0.17, -0.02]], 12), cuff)], end(long))]),
  bell: ({ of = S.purple, edge = S.gold, long = 0.8 } = {}) => both(() => [bit(tube(arm(long), (t) => 0.17 + 0.19 * t * t, { steps: 9, sides: 14 }), of), at([bit(cyl(0.33, 0.33, 0.02, 14), S.ink), bit(rim(0.35, 0.045, 18), edge)], end(long))]),
  torn: ({ of = S.sacking } = {}) => both(() => [bit(tube(arm(0.28), 0.2, { steps: 7, sides: 12 }), of), ...Array.from({ length: 8 }, (_, i) => at(at(bit(slab([[-0.09, 0.05], [0.09, 0.05], [0.02, -0.16 - (i % 3) * 0.08]], 0.03, 0.01), of), { p: [0, 0, 0.19] }), { r: [0, i * 45, 0] })).map((b) => at(b, end(0.28)))]),
  /** Rings of steel, like TORSO.mail */
  mail: ({ of = S.steel, under = S.red } = {}) => both(() => [bit(tube(arm(0.32), 0.19, { steps: 6, sides: 10 }), S.ink), ...Array.from({ length: 5 }, (_, j) => Array.from({ length: 9 }, (_, i) => at(at(bit(torusOf(0.066, 0.024, 7), of, { ao: 0.3, vary: 0.12, r: [20, 0, 0] }), { p: [0, 0.4 - j * 0.1, 0.205] }), { r: [0, (i + (j % 2) / 2 - 4) * 32, 0] }))).flat().map((b) => at(b, end(0.34))), at(bit(rim(0.2, 0.055), under), end(0.34))]),
  /** Plates down the arm */
  lames: ({ of = S.steel, trim = S.leather, n = 5 } = {}) => both(() => [bit(tube(arm(0.8), 0.13, { steps: 6, sides: 9 }), trim), ...Array.from({ length: n }, (_, i) => at(bit(lathe([[0.2, -0.1], [0.21, -0.04], [0.15, 0.1]], 12), of), end(0.1 + (i * 0.75) / n)))]),
};

export const COLLAR = {
  gorget: ({ of = S.steel, trim = S.brass } = {}) => [bit(lathe([[0.42, 0.5], [0.32, 0.58], [0.27, 0.72], [0.31, 0.8]], 18).scale(1, 1, 0.84), of), bit(torusOf(0.31, 0.035, 20).rotateX(Math.PI / 2), trim, { p: [0, 0.8, 0], s: [1, 1, 0.84] })],
  fur: ({ of = S.fur, seed = 4 } = {}) => { const rand = seeded(seed); return [bit(torusOf(0.34, 0.15, 18).rotateX(Math.PI / 2), of, { p: [0, 0.6, 0.02], s: [1.1, 1, 0.9] }), ...Array.from({ length: 46 }, () => { const [a, b] = [rand() * Math.PI * 2, rand() * 2.4 - 0.7]; return bit(cone(0.06, 0.2, 4), of, { p: [Math.sin(a) * (0.37 + Math.cos(b) * 0.15), 0.6 + Math.sin(b) * 0.14, Math.cos(a) * (0.31 + Math.cos(b) * 0.13)], r: [((1.57 - b) * 57 * Math.cos(a)), 0, -(1.57 - b) * 57 * Math.sin(a)], ao: 0 }); })]; },
  ruff: ({ of = S.linen, folds = 20 } = {}) => [bit(sheet((u, v) => { const a = u * Math.PI * 2; const r = 0.24 + v * 0.4; return [Math.sin(a) * r, 0.68 + Math.sin(a * folds) * 0.1 * v, Math.cos(a) * r * 0.86]; }, folds * 4, 2), of, { p: [0, 0.26, -0.28], r: [22, 0, 0] }), bit(cyl(0.24, 0.24, 0.2, 18), of, { p: [0, 0.68, 0], s: [1, 1, 0.8] })],
  scarf: ({ of = S.red, tail = 0.7 } = {}) => [bit(torusOf(0.3, 0.12, 18).rotateX(Math.PI / 2), of, { p: [0, 0.6, 0.03], r: [8, 0, 4], s: [1.05, 1, 0.92] }), bit(torusOf(0.27, 0.09, 18).rotateX(Math.PI / 2), of, { p: [0, 0.72, 0.03], r: [-6, 0, -5], s: [1.05, 1, 0.92] }), bit(sheet((u, v) => [-0.2 + (u - 0.5) * (0.2 + v * 0.1) - v * 0.1, 0.58 - v * tail, 0.42 + 0.05 * Math.sin(v * 7 + u * 3)], 4, 9), of)],
  high: ({ of = S.purple, edge = S.gold, high = 0.42 } = {}) => [bit(sheet((u, v) => { const a = 0.55 + u * (Math.PI * 2 - 1.1); return [Math.sin(a) * (0.3 + v * 0.16), 0.55 + v * high * (0.55 + 0.45 * Math.max(0, -Math.cos(a) * 0.6 + 0.6)), Math.cos(a) * (0.26 + v * 0.13)]; }, 26, 4), of), bit(tube(path(16, (t) => { const a = 0.55 + t * (Math.PI * 2 - 1.1); return [Math.sin(a) * 0.46, 0.55 + high * (0.55 + 0.45 * Math.max(0, -Math.cos(a) * 0.6 + 0.6)), Math.cos(a) * 0.39]; }), 0.03, { steps: 30, sides: 5 }), edge)],
  chain: ({ of = S.gold, medal = S.ruby } = {}) => [links([[-0.4, 0.56, 0.06], [-0.3, 0.3, 0.4], [0, 0.12, 0.5], [0.3, 0.3, 0.4], [0.4, 0.56, 0.06]], of, { link: 0.13, thick: 0.035 }), bit(cyl(0.12, 0.12, 0.05, 14).rotateX(Math.PI / 2), of, { p: [0, 0.02, 0.54] }), bit(octa(0.08), medal, { p: [0, 0.02, 0.57] })],
};

export const SKIRT = {
  belt: ({ of = S.leather, buckle = S.brass, y = -0.24 } = {}) => [wrapped([[y - 0.08, 0.05], [y - 0.06, 0.085], [y + 0.06, 0.085], [y + 0.08, 0.05]], of), bit(slab([[-0.14, 0.11], [0.14, 0.11], [0.14, -0.11], [-0.14, -0.11]], 0.07, 0.025, [[[-0.08, 0.055], [-0.08, -0.055], [0.08, -0.055], [0.08, 0.055]]]), buckle, { p: [0, y, 0.4 + 0.04] })],
  tassets: ({ of = S.steel, trim, n = 5 } = {}) => Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * 0.52; return bit(slab([[-0.17, 0.14], [0.17, 0.14], [0.2, -0.2], [0, -0.36], [-0.2, -0.2]], 0.09, 0.035), trim && i % 2 ? trim : of, { p: onBody(-0.56, a, 0.08), r: [-8, (a * 180) / Math.PI, 0] }); }),
  tails: ({ of = S.red, edge, low = -1.15 } = {}) => [laid(-0.42, 0.42, -0.3, low, (u, v) => 0.09 + 0.03 * Math.sin(u * 12) * v, of, { across: 8, along: 8 }), ...both(() => laid(0.62, 1.5, -0.3, low + 0.1, (u, v) => 0.07 + 0.03 * Math.sin(u * 12) * v, of, { across: 8, along: 8 })), edge && laid(-0.42, 0.42, low + 0.07, low, 0.11, edge, { across: 8, along: 1 })],
  fringe: ({ of = S.tan, n = 24, long = 0.34, y = -0.72 } = {}) => Array.from({ length: n }, (_, i) => { const a = (i - n / 2 + 0.5) * (3.4 / n); return bit(taper(0.06, 0.045, long * (0.8 + 0.2 * Math.sin(i * 5)), 0.03, 0.03), of, { p: onBody(y - long / 2, a, 0.05), r: [0, (a * 180) / Math.PI, 0] }); }),
  rope: ({ of = S.linen, y = -0.24, r = 0.05 } = {}) => [rope(path(9, (t) => onBody(y, -2.2 + 4.4 * t, 0.07)), r, of, { turns: 14, steps: 60 }), rope([onBody(y, 0.3, 0.1), onBody(y - 0.3, 0.36, 0.14), onBody(y - 0.52, 0.28, 0.12)], r * 0.9, of, { turns: 4, steps: 20 }), bit(ico(0.1), of, { p: onBody(y, 0.3, 0.1) })],
};

/** Changes the whole figure: broad and brave, a barrel, a bell, a wasp. Lay it round everything the armour is made of. */
export const FIGURE = {
  broad: (bits) => warp(bits, (v) => { v.x *= 1 + 0.26 * smoothstep(v.y, -0.1, 0.45) - 0.14 * smoothstep(-v.y, 0, 0.5); }),
  stout: (bits) => warp(bits, (v) => { const k = 1 + 0.3 * Math.exp(-(((v.y + 0.2) / 0.42) ** 2)); v.x *= k; v.z *= k; v.y *= 0.88; }),
  wasp: (bits) => warp(bits, (v) => { const k = 1 - 0.26 * Math.exp(-(((v.y + 0.16) / 0.24) ** 2)) + 0.1 * smoothstep(-v.y, 0.4, 0.9); v.x *= k; v.z *= k; }),
  bell: (bits) => warp(bits, (v) => { const k = 0.9 + 0.55 * smoothstep(-v.y, 0.05, 1); v.x *= k; v.z *= k; }),
  slim: (bits) => warp(bits, (v) => { v.x *= 0.8; v.y *= 1.12; }),
  short: (bits) => under(bits, [[-0.8, -0.34], [0, -0.42], [0.8, -0.34]], true),
};
/** Lower edges to cut along: `under(TORSO.robe(), HEM.points, true)` keeps what lies above. */
export const HEM = {
  points: path(9, (t) => [(t - 0.5) * 1.9, -0.72 - (Math.round(t * 8) % 2) * 0.3]),
  swallow: [[-0.9, -1.2], [-0.5, -1.1], [-0.12, -0.5], [0, -0.46], [0.12, -0.5], [0.5, -1.1], [0.9, -1.2]],
  torn: [[-0.8, -0.7], [-0.6, -0.95], [-0.45, -0.68], [-0.28, -0.88], [-0.16, -0.6], [0.05, -1], [0.2, -0.74], [0.36, -0.9], [0.5, -0.56], [0.8, -0.84]],
  aslant: [[-0.8, -1.05], [0.8, -0.4]],
};
