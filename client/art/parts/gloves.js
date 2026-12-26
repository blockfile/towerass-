/**
 * Gloves, for pictures only. A right hand, wrist at the origin, fingers up to y = 0.9, the BACK of the hand to the viewer when framed
 * as usual (`look({ turn: [12, 196, 14] })`), so plates lie at -Z.
 *
 *   [GLOVE.gauntlet({ of: S.steel, pose: 'fist' }), CUFF.flared({ of: S.steel })]
 *   pair([GLOVE.mitten(), CUFF.fur()], undefined, { pose: 'handshake' })
 */
import * as THREE from 'three';
import { at, bit, both, flat, links, rope } from '../../src/three/forge/bits.js';
import { box, cone, cyl, dodeca, ico, lathe, loft, oval, path, seeded, sheet, slab, strap, taper, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S } from '../../src/three/forge/stuff.js';
import { hand } from '../kit.js';

/** What the fingers do. A glove is known by its gesture as much as by its cuff. */
export const GESTURE = {
  open: { curl: 0.06, thumb: 0.9, spread: 0.9 },
  easy: { curl: [0.3, 0.38, 0.46, 0.54], thumb: 0.6, spread: 0.3 },
  fist: { curl: [0.96, 0.97, 0.98, 1], thumb: 0.05, spread: 0.05 },
  grip: { curl: [0.72, 0.76, 0.8, 0.84], thumb: 0.4, spread: 0.12 },
  claw: { curl: [0.5, 0.46, 0.46, 0.5], thumb: 0.9, spread: 1.1 },
  point: { curl: [0.02, 0.95, 0.97, 1], thumb: 0.1, spread: 0.1 },
  horns: { curl: [0.05, 0.96, 0.96, 0.08], thumb: 0.05, spread: 0.6 },
  blessing: { curl: [0.05, 0.05, 0.9, 0.95], thumb: 0.7, spread: 0.1 },
  beckon: { curl: [0.62, 0.44, 0.26, 0.1], thumb: 0.8, spread: 0.7 },
};
/** The bare glove. `bones` tells where its joints are. */
export function palm(of = S.leather, { pose = 'easy', fat = 1.2, cuff = 0.1, ...o } = {}) {
  const [low, tip, c] = [new THREE.Color(of.low), new THREE.Color(of.tip), new THREE.Color()];
  const h = hand((x, y) => c.lerpColors(low, tip, THREE.MathUtils.smoothstep(y, -0.3, 0.85)), { ...GESTURE[pose], fat, cuff, vary: 0.07, ...o });
  return Object.assign(h.map((g) => ({ g, of })), { bones: h.bones });
}
/** Something on every bone: make(length, half width, finger 0..3 or 'thumb', joint 0..2) => bits, laid along +Y, its back at -Z. */
export const onBones = (h, make, { joints = [0, 1, 2], thumb = true } = {}) => h.bones.filter(([name, joint]) => joints.includes(joint) && (thumb || name !== 'thumb')).map(([name, joint, m, l, w]) => flat(make(l, w, name, joint)).map((b) => ({ ...b, g: b.g.applyMatrix4(m) })));
const back = (points, deep, bevel, of, o) => bit(slab(points, deep, bevel), of, { p: [0, 0.24, -0.13], ...o });
const BACK = [[-0.2, 0.16], [0, 0.22], [0.2, 0.16], [0.17, -0.22], [-0.17, -0.22]];

export const GLOVE = {
  /** A plate on every bone */
  gauntlet: ({ of = S.steel, under = S.leather, trim, pose = 'easy' } = {}) => { const h = palm(under, { pose }); return [h, onBones(h, (l, w) => bit(slab([[-w * 1.05, l * 0.04], [w * 1.05, l * 0.04], [w * 1.12, l * 0.7], [0, l * 1.05], [-w * 1.12, l * 0.7]], 0.075, 0.026), of, { p: [0, 0, -w * 0.95], ao: 0 })), back(BACK, 0.09, 0.035, of), trim && back(BACK.map(([x, y]) => [x * 0.5, y * 0.5]), 0.08, 0.03, trim, { p: [0, 0.24, -0.17] })]; },
  /** One bag for four fingers */
  mitten: ({ of = S.wool, patch } = {}) => [bit(loft([[-0.1, 0.17, 0.13], [0.06, 0.19, 0.14], [0.26, 0.27, 0.16], [0.5, 0.29, 0.16], [0.72, 0.25, 0.14], [0.86, 0.15, 0.1], [0.91, 0.05, 0.04]].map(([y, w, d]) => oval(w, d, 14, 0.9).map(([x, , z]) => [x, y, z]))), of), bit(tube([[0.14, 0.12, 0.02], [0.34, 0.3, 0.04], [0.45, 0.52, 0.05], [0.47, 0.62, 0.05]], (t) => 0.13 * Math.sqrt(Math.max(0.02, 1 - t ** 3)), { steps: 9, sides: 9 }), of), patch && bit(slab([[-0.12, 0.1], [0.12, 0.13], [0.1, -0.12], [-0.13, -0.1]], 0.04, 0.012), patch, { p: [-0.02, 0.46, -0.16], r: [0, 0, 8] })],
  /** Talons at the ends of the fingers */
  claws: ({ of = S.blackhide, claw = S.ivory, long = 0.4, pose = 'open' } = {}) => { const h = palm(of, { pose }); return [h, onBones(h, (l, w) => bit(tube([[0, l * 0.5, 0], [0.02, l + long * 0.45, -0.03], [-0.05, l + long, 0.05]], (t) => w * 1.02 * (1 - t) ** 0.8 + 0.004, { steps: 8, sides: 7 }), claw), { joints: [2] })]; },
  /** Strips of cloth, the fingertips free */
  wraps: ({ of = S.linen, under = S.leather, tail = true, pose = 'open' } = {}) => { const h = palm(under, { pose, fat: 1.05, cuff: 0.45 }); return [h, onBones(h, (l, w) => [0.2, 0.7].map((k) => bit(strap(w * 1.12, w * 1.12, l * 0.5, { n: 8, lip: 0.012 }), of, { p: [0, l * (k - 0.25), 0], vary: 0.14 })), { joints: [0] }), ...Array.from({ length: 8 }, (_, i) => bit(strap(0.13 + 0.11 * THREE.MathUtils.smoothstep(i, 2, 5), 0.13, 0.12, { n: 12, lip: 0.02 }), of, { p: [0, -0.44 + i * 0.1, 0], r: [0, 0, i % 2 ? 9 : -7], vary: 0.16 })), tail && bit(sheet((u, v) => [-0.1 - v * 0.34 + u * 0.1, -0.3 - v * 0.42 - u * 0.03, -0.12 - 0.06 * Math.sin(v * 6)], 2, 8), of)]; },
  /** Fine, to the elbow */
  evening: ({ of = S.purple, lace = S.linen, button = S.pearl, pose = 'beckon' } = {}) => [palm(of, { pose, fat: 0.98, cuff: 0 }), bit(lathe([[0.17, -0.85], [0.15, -0.5], [0.105, -0.05], [0.12, 0.06]], 14), of), bit(sheet((u, v) => { const a = u * Math.PI * 2; const r = 0.16 + v * 0.12 + 0.03 * Math.sin(a * 8) * v; return [Math.sin(a) * r, -0.82 - v * 0.16, Math.cos(a) * r]; }, 48, 2), lace), ...[0, 1, 2, 3].map((i) => bit(ico(0.035), button, { p: [0.02, -0.12 - i * 0.12, -0.13 - i * 0.008] }))],
  /** Iron over the knuckles, for hitting */
  knuckles: ({ of = S.iron, under = S.redhide, spikes = 0.16 } = {}) => { const h = palm(under, { pose: 'fist', fat: 1.26, cuff: 0.14 }); return [h, onBones(h, (l, w) => [bit(box(w * 2.3, l * 0.55, 0.12), of, { p: [0, l * 0.18, -w * 1.1] }), spikes && bit(cone(w * 0.8, spikes, 5).rotateX(-Math.PI / 2), of, { p: [0, l * 0.18, -w * 1.1 - 0.05 - spikes / 2] })], { joints: [1], thumb: false }), back([[-0.24, 0.12], [0.24, 0.12], [0.2, -0.08], [-0.2, -0.08]], 0.1, 0.03, of)]; },
  scaled: ({ of = S.verdigris, under = S.greenhide, web, pose = 'open' } = {}) => { const h = palm(under, { pose }); return [h, ...Array.from({ length: 6 }, (_, j) => Array.from({ length: 5 }, (_, i) => bit(slab([[-0.055, 0.05], [0.055, 0.05], [0.055, -0.03], [0, -0.09], [-0.055, -0.03]], 0.03, 0.01), of, { p: [(i - 2 + (j % 2) / 2) * 0.095, 0.42 - j * 0.09, -0.125 + Math.abs(i - 2) * 0.012], r: [12, 0, 0], vary: 0.18 }))), onBones(h, (l, w) => bit(slab([[-w, l * 0.8], [w, l * 0.8], [w, l * 0.2], [0, -l * 0.05], [-w, l * 0.2]], 0.035, 0.012), of, { p: [0, 0, -w * 0.98], vary: 0.16 })), web && [[-0.13, 0.6, 12], [-0.02, 0.63, 2], [0.09, 0.61, -9]].map(([x, y, r]) => bit(slab([[-0.09, 0.12], [0, 0.05], [0.09, 0.12], [0.03, -0.12], [-0.03, -0.12]], 0.03, 0.01), web, { p: [x * 1.25, y, 0], r: [0, 0, r] }))]; },
  /** Only the palm: the fingers stick out of nothing */
  fingerless: ({ of = S.tan, edge = S.leather, pose = 'open' } = {}) => { const h = palm(of, { pose, fat: 1.2 }); return [flat(h).slice(0, 5), onBones(h, (l, w) => [bit(cyl(w * 1.08, w * 1.16, l * 0.8, 9), of, { p: [0, l * 0.36, 0] }), bit(torusOf(w * 1.06, 0.02, 10).rotateX(Math.PI / 2), edge, { p: [0, l * 0.76, 0] }), bit(cyl(w * 0.9, w * 0.9, 0.02, 9), S.ink, { p: [0, l * 0.77, 0] })], { joints: [0] })]; },
  /** Lumps of rock that hold together by habit */
  stone: ({ of = S.slate, light, pose = 'easy', seed = 1 } = {}) => { const rand = seeded(seed); const h = palm(S.ink, { pose, fat: 1.05 }); return [light ? palm(light, { pose, fat: 0.96 }) : h, onBones(h, (l, w) => bit(dodeca(w * 1.5), of, { p: [0, l * 0.48, 0], s: [1, (l / w) * 0.4, 1], r: [0, rand() * 90, 0], vary: 0.2 })), ...[[0, 0.3, 0.27], [-0.12, 0.12, 0.17], [0.1, 0.1, 0.2], [0, -0.1, 0.18]].map(([x, y, r]) => bit(dodeca(r), of, { p: [x, y, 0], s: [1, 1, 0.62], r: [rand() * 60, rand() * 60, rand() * 60], vary: 0.2 }))]; },
  /** No hand at all */
  hook: ({ of = S.steel, cup = S.leather } = {}) => [bit(lathe([[0.16, -0.12], [0.2, 0], [0.14, 0.12], [0.06, 0.18], [0, 0.18]], 12), cup), bit(tube([[0, 0.1, 0], [0, 0.34, 0], [0.2, 0.5, 0], [0.36, 0.72, 0], [0.22, 0.98, 0], [-0.06, 0.92, 0], [-0.14, 0.72, 0]], (t) => 0.085 * (1 - Math.max(0, t - 0.55) * 1.9) + 0.006, { steps: 26, sides: 8 }), of)],
  /** The claw of a crab */
  pincer: ({ of = S.coral, teeth = S.ivory } = {}) => [bit(ico(0.3, 1), of, { p: [0, 0.18, 0], s: [1, 1.2, 0.7] }), bit(tube([[-0.12, 0.3, 0], [-0.3, 0.6, 0], [-0.2, 0.95, 0], [0.02, 1.12, 0]], (t) => 0.17 * (1 - t) ** 0.6 + 0.01, { steps: 12, sides: 8 }), of), bit(tube([[0.14, 0.3, 0], [0.32, 0.54, 0], [0.28, 0.8, 0], [0.12, 0.96, 0]], (t) => 0.13 * (1 - t) ** 0.6 + 0.01, { steps: 10, sides: 8 }), of), ...[[-0.14, 0.62, -80], [-0.08, 0.78, -96], [0.19, 0.56, 80], [0.2, 0.72, 96]].map(([x, y, r]) => bit(cone(0.05, 0.12, 5), teeth, { p: [x, y, 0], r: [0, 0, r] }))],
  /** Two hands in one roll of fur */
  muff: ({ of = S.fur, inside = S.red } = {}) => [bit(loft([[-0.5, 0.26, 0.26], [-0.4, 0.38, 0.36], [0, 0.44, 0.4], [0.4, 0.38, 0.36], [0.5, 0.26, 0.26]].map(([y, w, d]) => oval(w, d, 16, 1).map(([x, , z]) => [y * 1.3, x + 0.2, z]))), of), ...both(() => [bit(cyl(0.24, 0.2, 0.06, 14).rotateZ(Math.PI / 2), inside, { p: [0.65, 0.2, 0] }), ...Array.from({ length: 14 }, (_, i) => at(bit(cone(0.07, 0.2, 5), of, { p: [0, 0.31, 0], r: [0, 0, -40], ao: 0 }), { p: [0.6, 0.2, 0], r: [i * 26, 0, 0] }))])],
  /** Woven of twigs */
  wicker: ({ of = S.bark, leaf = S.leaf, pose = 'claw' } = {}) => { const h = palm(of, { pose }); return [onBones(h, (l, w, name, joint) => [bit(tube([[-w * 0.5, -0.04, 0], [w * 0.3, l * 0.5, 0.02], [0, l * 1.06, 0]], (t) => w * 0.72 * (1 - (joint === 2 ? t * 0.8 : 0)), { steps: 5, sides: 6 }), of, { vary: 0.2 }), bit(tube([[w * 0.6, 0, -0.03], [-w * 0.4, l * 0.5, -0.05], [w * 0.2, l, 0]], w * 0.4, { steps: 5, sides: 5 }), of, { vary: 0.2 })]), ...[-0.16, -0.08, 0, 0.08, 0.16].flatMap((x, i) => [bit(tube([[x * 0.5, -0.25, 0], [x * 1.1, 0.1, -0.06], [x * 1.25, 0.46, -0.02]], 0.055, { steps: 7, sides: 6 }), of, { vary: 0.2 }), i % 2 && bit(slab([[0, 0], [0.08, 0.1], [0, 0.26], [-0.08, 0.1]], 0.03, 0.01), leaf, { p: [x, 0.2, -0.12], r: [-20, 0, x * 300] })])]; },
  bones: ({ of = S.bone, tie = S.leather, pose = 'claw' } = {}) => { const h = palm(of, { pose }); return [onBones(h, (l, w) => bit(lathe([[0, -0.01], [w * 0.75, l * 0.04], [w * 0.45, l * 0.25], [w * 0.42, l * 0.7], [w * 0.7, l * 0.9], [0, l]], 7), of)), ...[-0.15, -0.05, 0.05, 0.15].map((x) => bit(tube([[x * 0.55, 0.06, 0], [x * 0.9, 0.25, -0.02], [x * 1.15, 0.45, 0]], (t) => 0.034 + 0.02 * Math.abs(2 * t - 1), { steps: 6, sides: 6 }), of)), bit(ico(0.12), of, { p: [0, 0.02, 0], s: [1, 0.7, 0.7] }), ...both(() => bit(tube([[0.05, 0, 0], [0.07, -0.3, 0], [0.05, -0.6, 0]], (t) => 0.04 + 0.024 * Math.abs(2 * t - 1), { steps: 6, sides: 6 }), of)), bit(strap(0.15, 0.1, 0.09, { n: 10 }), tie, { p: [0, -0.1, 0] })]; },
};

const round = (n, make) => Array.from({ length: n }, (_, i) => at(make(i), { r: [0, (i * 360) / n, 0] }));
/** From the wrist down. */
export const CUFF = {
  flared: ({ of = S.steel, trim = S.brass, long = 0.55 } = {}) => [bit(lathe([[0.3, -long], [0.31, -long + 0.04], [0.19, -0.12], [0.17, 0.02], [0.14, 0.02]], 16), of), bit(torusOf(0.3, 0.035, 20).rotateX(Math.PI / 2), trim, { p: [0, -long + 0.02, 0] }), bit(torusOf(0.175, 0.03, 16).rotateX(Math.PI / 2), trim, { p: [0, 0, 0] })],
  folded: ({ of = S.leather, inside = S.linen, button = S.brass } = {}) => [bit(lathe([[0.17, -0.2], [0.16, 0.02]], 14), of), bit(lathe([[0.2, -0.02], [0.3, -0.08], [0.34, -0.36], [0.28, -0.38], [0.18, -0.18]], 14), inside, { vary: 0.12 }), bit(ico(0.05), button, { p: [0.06, -0.14, -0.31] })],
  fur: ({ of = S.fur, seed = 1 } = {}) => { const rand = seeded(seed); return [bit(torusOf(0.2, 0.12, 16).rotateX(Math.PI / 2), of, { p: [0, -0.12, 0], s: [1, 1.2, 1] }), ...Array.from({ length: 34 }, () => { const a = rand() * 360; return at(bit(cone(0.065, 0.24, 5), of, { p: [0, 0, 0.29], r: [118 + rand() * 50, 0, 0], ao: 0 }), { p: [0, -0.04 - rand() * 0.2, 0], r: [0, a, 0] }); })]; },
  strapped: ({ of = S.leather, strap: band = S.tan, buckle = S.brass, n = 3 } = {}) => [bit(lathe([[0.22, -0.72], [0.2, -0.4], [0.15, -0.02], [0.16, 0.04]], 14), of), ...Array.from({ length: n }, (_, i) => [bit(strap(0.17 + i * 0.022, 0.165 + i * 0.022, 0.09, { n: 12, lip: 0.02 }), band, { p: [0, -0.14 - i * 0.2, 0] }), bit(slab([[-0.06, 0.07], [0.06, 0.07], [0.06, -0.07], [-0.06, -0.07]], 0.05, 0.015, [[[-0.03, 0.03], [-0.03, -0.03], [0.03, -0.03], [0.03, 0.03]]]), buckle, { p: [0.04, -0.095 - i * 0.2, -0.2 - i * 0.022] })])],
  /** A shield for the forearm */
  bracer: ({ of = S.steel, trim = S.leather, mark = [] } = {}) => [bit(lathe([[0.17, -0.7], [0.13, 0]], 12), trim), bit(sheet((u, v) => { const a = Math.PI + (u - 0.5) * 2.7; const r = 0.19 + 0.07 * v; return [Math.sin(a) * r, 0.1 - v * 0.95 + 0.22 * Math.abs(u - 0.5) ** 1.5 * (v < 0.5 ? -1 : 1), Math.cos(a) * r]; }, 12, 8), of), at(mark, { p: [0, -0.34, -0.26], r: [0, 180, 0], s: 0.34 })],
  spiked: ({ of = S.blackhide, thorn = S.steel, rows = 3 } = {}) => [bit(lathe([[0.21, -0.6], [0.15, 0.03]], 14), of), ...Array.from({ length: rows }, (_, j) => round(8, () => bit(cone(0.045, 0.2, 5).rotateX(Math.PI / 2), thorn, { p: [0, -0.1 - j * 0.19, 0.24 + j * 0.018] })))],
  rolled: ({ of = S.wool, band = S.red } = {}) => [0, 1, 2].map((i) => bit(torusOf(0.17 + i * 0.012, 0.055, 16).rotateX(Math.PI / 2), i === 1 ? band : of, { p: [0, -0.02 - i * 0.095, 0], s: [1, 1, 1] })),
  chain: ({ of = S.iron, n = 5 } = {}) => [bit(lathe([[0.2, -0.24], [0.22, -0.2], [0.21, -0.04], [0.18, 0], [0.16, 0]], 14), of), links([[0.16, -0.16, -0.14], [0.24, -0.4, -0.12], [0.2, -0.2 - n * 0.11, -0.04]], of, { link: 0.14, thick: 0.036 })],
  /** A cone of cloth with a slit, for a knight or a falconer */
  trumpet: ({ of = S.redhide, edge = S.gold, tassel } = {}) => [bit(sheet((u, v) => { const a = 0.3 + u * (Math.PI * 2 - 0.6); const r = 0.16 + 0.24 * v ** 1.4; return [Math.sin(a) * r, 0.02 - v * 0.62 - 0.1 * v * Math.cos(a), Math.cos(a) * r]; }, 24, 7), of), bit(tube(path(16, (t) => { const a = 0.3 + t * (Math.PI * 2 - 0.6); return [Math.sin(a) * 0.4, -0.6 - 0.1 * Math.cos(a), Math.cos(a) * 0.4]; }), 0.03, { steps: 26, sides: 5 }), edge), tassel && [bit(ico(0.05), edge, { p: [-0.12, -0.52, -0.38] }), bit(taper(0.05, 0.12, 0.24, 0.05, 0.1), tassel, { p: [-0.12, -0.68, -0.38] })]],
  roped: ({ of = S.linen, under = S.leather } = {}) => [bit(lathe([[0.2, -0.5], [0.15, 0.02]], 12), under), rope(path(24, (t) => { const a = t * Math.PI * 2 * 4; const r = 0.19 + 0.03 * t; return [Math.sin(a) * r, 0 - t * 0.42, Math.cos(a) * r]; }), 0.032, of, { turns: 34, steps: 110 })],
};
