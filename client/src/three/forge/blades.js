/**
 * Parts of swords. The hand closes round y = -0.21; the guard lies at 0, the blade rises from 0.06 to about 1.4 and is a quarter as wide.
 *
 *   sword({ blade: BLADE.leaf({ of: S.steel }), guard: GUARD.wings({ of: S.gold }), grip: GRIP.cord({ of: S.hide }), pommel: POMMEL.ring() })
 *
 * Every blade takes long, wide, thick, of (its stuff) and back (the colour of the half that turns away from the light).
 */
import * as THREE from 'three';
import { around, at, bend, bit, both, cord, fine, flat, links, snap, wave } from './bits.js';
import { blade, box, circle, cone, count, cyl, ico, isPicture, lathe, octa, path, slab, taper, torusOf, tube, twice } from './shapes.js';
import { S } from './stuff.js';

const ROOT = 0.06;
/** Light on the left half, dark and purer on the right: a blade in one colour sinks into the panel. */
export function halves(of, back, w) {
  const lift = isPicture() ? 0 : 0.22;
  const [a, b, c] = [new THREE.Color(of.tip), new THREE.Color(back ?? of.back ?? of.low).lerp(new THREE.Color(of.tip), (back ? 0 : 0.1) + lift), new THREE.Color()];
  return (x) => c.lerpColors(a, b, THREE.MathUtils.smoothstep(x, -w * 0.3, w * 0.55));
}
/** rows: [0..1 along the blade, left, right] in shares of `wide`. */
export function forged(rows, { long = 1.3, wide = 0.19, thick = 0.13, flat: f = 0.36, of = S.steel, back, root = ROOT } = {}) {
  return bit(blade(rows.map(([y, l, r]) => [root + y * long, l * wide, r * wide]), thick, f), of, { color: halves(of, back, wide), ao: 0.04, vary: 0.05, tag: 'edge' });
}
/** The same from an outline of [x share, y share]: for blades with hooks, holes and barbs. */
export function plated(outline, { long = 1.3, wide = 0.19, thick = 0.1, of = S.steel, back, root = ROOT } = {}) {
  return bit(slab(outline.map(([x, y]) => [x * wide, root + y * long]), thick, Math.min(thick * 0.45, 0.045)), of, { color: halves(of, back, wide), ao: 0.04, vary: 0.05, tag: 'edge' });
}
/** A groove, an inlay or a line of runes down the middle. */
export const fuller = (from, to, w, of = S.iron, { thick = 0.128, tip = w * 0.3 } = {}) => bit(slab([[-w, from], [w, from], [w * 0.7, to - 0.1], [tip * 0.3, to], [-tip * 0.3, to], [-w * 0.7, to - 0.1]], thick, 0.012), of);

export const BLADE = {
  /** Straight, two edges, a long point */
  arming: (o = {}) => [forged([[0, -1, 1], [0.55, -0.92, 0.92], [0.8, -0.8, 0.8], [1, 0, 0]], o)],
  /** Broad as a plank with a deep groove */
  broad: ({ groove = S.iron, ...o } = {}) => { const { long = 1.2, wide = 0.26 } = o; return [forged([[0, -1, 1], [0.72, -0.94, 0.94], [0.84, -0.8, 0.8], [1, 0, 0]], { ...o, long, wide }), fuller(ROOT + 0.04, ROOT + long * 0.72, wide * 0.24, groove)]; },
  /** Narrow at the root, swelling like a leaf */
  leaf: (o = {}) => [forged([[0, -0.5, 0.5], [0.12, -0.46, 0.46], [0.32, -0.72, 0.72], [0.58, -1.12, 1.12], [0.74, -1, 1], [0.88, -0.56, 0.56], [1, 0, 0]], { wide: 0.22, flat: 0.1, ...o })],
  /** One edge, bent back */
  saber: ({ curve = 34, ...o } = {}) => bend([forged([[0, -0.7, 0.8], [0.3, -0.72, 0.95], [0.7, -0.7, 1], [0.88, -0.6, 0.75], [1, -0.28, -0.2]], { flat: 0.5, long: 1.4, ...o })], -curve, { from: 0.1, to: 1.4 }),
  /** Grows heavier towards a clipped point */
  falchion: (o = {}) => [forged([[0, -0.6, 0.62], [0.35, -0.66, 0.85], [0.62, -0.72, 1.35], [0.76, -0.74, 1.5], [0.8, -0.2, 1.5], [1, 0.95, 1.1]], { wide: 0.21, flat: 0.45, ...o })],
  /** A kitchen's idea of a sword */
  cleaver: ({ hole = true, ...o } = {}) => {
    const { long = 1.15, wide = 0.27 } = o;
    const eye = [wide * 0.5, ROOT + long * 0.84];
    return [plated([[-0.45, 0], [0.45, 0], [0.5, 0.14], [1.35, 0.2], [1.42, 0.95], [1.2, 1], [-0.42, 0.96]], { ...o, long, wide, thick: 0.11 }), hole && at([bit(torusOf(0.065, 0.02, 10), S.iron), bit(cyl(0.06, 0.06, 0.13, 10).rotateX(Math.PI / 2), S.ink)], { p: [...eye, 0] })];
  },
  /** A needle with a square section */
  rapier: (o = {}) => [forged([[0, -1, 1], [0.1, -1.05, 1.05], [0.14, -0.72, 0.72], [0.9, -0.42, 0.42], [1, 0, 0]], { long: 1.55, wide: 0.1, thick: 0.13, flat: 0, ...o })],
  /** Snakes like fire */
  flame: ({ turns = 1.7, size = 0.075, ...o } = {}) => wave([forged([[0, -0.8, 0.8], [0.6, -0.86, 0.86], [0.84, -0.6, 0.6], [1, 0, 0]], { long: 1.4, wide: 0.19, ...o })], size, turns, { from: 0.1, to: 1.46 }),
  /** Long, narrow, its point cut at a slant */
  slant: ({ curve = 13, ...o } = {}) => bend([forged([[0, -0.75, 0.75], [0.86, -0.72, 0.72], [0.88, -0.72, 0.7], [1, -0.68, -0.6]], { long: 1.48, wide: 0.13, flat: 0.55, ...o })], -curve, { from: 0.1, to: 1.5 }),
  /** Straight, then a sickle */
  sickle: (o = {}) => [plated([[-0.4, 0], [0.4, 0], [0.42, 0.36], [1.1, 0.42], [1.9, 0.56], [2.2, 0.74], [1.95, 0.9], [1.3, 1], [1.62, 0.84], [1.6, 0.7], [1.1, 0.6], [0.2, 0.56], [-0.42, 0.44]], { wide: 0.2, thick: 0.13, ...o })],
  /** A broad moon at the end of a narrow root */
  scimitar: ({ curve = 26, ...o } = {}) => bend([forged([[0, -0.5, 0.5], [0.3, -0.56, 0.66], [0.6, -0.7, 1.1], [0.74, -0.76, 1.36], [0.78, -0.34, 1.4], [0.9, -0.1, 1.05], [1, 0.1, 0.18]], { long: 1.34, wide: 0.2, flat: 0.4, ...o })], -curve, { from: 0.2, to: 1.4 }),
  /** Two hands long, with lugs above the guard */
  great: ({ of = S.steel, ...o } = {}) => [forged([[0, -0.7, 0.7], [0.14, -0.7, 0.7], [0.18, -1.7, 1.7], [0.235, -1, 1], [0.86, -0.86, 0.86], [1, 0, 0]], { long: 1.6, wide: 0.16, flat: 0.4, of, ...o })],
  /** Teeth on one side or both */
  saw: ({ teeth = 6, both: two = false, ...o } = {}) => {
    const { long = 1.3, wide = 0.2 } = o;
    const edge = Array.from({ length: teeth * 2 }, (_, i) => [i % 2 ? 0.62 : 1.18, 0.1 + (0.74 * (i + (i % 2 ? 0.1 : 0.8))) / (teeth * 2)]);
    const left = two ? edge.map(([x, y]) => [-x, y]) : [[-0.8, 0.86]];
    return [plated([[-0.7, 0], [0.7, 0], ...edge, [0.72, 0.86], [0, 1], ...(two ? [[-0.72, 0.86]] : []), ...left.reverse()], { ...o, long, wide, thick: 0.12 })];
  },
  /** Flat to the end: it was never meant to stab */
  square: (o = {}) => { const { long = 1.25, wide = 0.23, of = S.steel } = o; return [forged([[0, -0.8, 0.8], [0.9, -1, 1], [0.97, -0.96, 0.96], [1, -0.7, 0.7]], { ...o, long, wide, flat: 0.62, of }), ...[-0.5, 0, 0.5].map((x) => bit(cyl(0.032, 0.032, 0.14, 8).rotateX(Math.PI / 2), S.ink, { p: [x * wide, ROOT + long * 0.88, 0] }))]; },
  /** Two points where others have one */
  forked: (o = {}) => [plated([[-0.8, 0], [0.8, 0], [0.86, 0.5], [1.3, 0.74], [1.15, 1], [0.62, 0.8], [0.1, 0.56], [-0.02, 0.56], [-0.5, 0.86], [-0.8, 1.05], [-1.22, 0.76], [-0.86, 0.5]], { wide: 0.2, thick: 0.13, ...o })],
  /** Somebody else's last fight */
  broken: ({ at: y = 0.92, seed = 1, ...o } = {}) => snap([forged([[0, -1, 1], [0.8, -0.95, 0.95], [1, -0.6, 0.6]], { wide: 0.23, ...o }), fuller(0.12, 1.2, 0.05)], y, { jag: 0.3, wide: 0.24, seed }),
  /** Horn, tusk, claw: round, bent, pointed */
  tusk: ({ long = 1.35, wide = 0.15, curve = 0.42, of = S.bone } = {}) => [bit(tube([[0, ROOT, 0], [0.05, long * 0.3, 0], [-0.02, long * 0.65, 0], [-curve, long, 0]], (t) => wide * (1 - t) ** 0.7 + 0.004, { steps: 14, sides: 8, squash: 0.7 }), of, { tag: 'edge' })],
  /** Grown, not forged */
  crystal: ({ long = 1.3, wide = 0.17, of = S.ice, more = 3 } = {}) => {
    const shard = (h, w, p, r) => bit(lathe([[w * 0.6, 0], [w, h * 0.3], [w * 0.74, h * 0.74], [0, h]], 6).scale(1, 1, 0.6), of, { p, r: [0, 15, r], ao: 0, vary: 0.16, tag: 'edge' });
    return [shard(long, wide, [0, ROOT, 0], 0), ...[[0.1, 0.1, -32, 0.55], [-0.1, 0.14, 28, 0.45], [0.1, 0.42, -24, 0.4], [-0.1, 0.5, 30, 0.34]].slice(0, more).map(([x, y, r, k]) => shard(long * k, wide * 0.62, [x, y, 0.03], r))];
  },
  /** Two thin blades with air between them */
  twin: (o = {}) => { const { long = 1.3, wide = 0.3, of = S.steel } = o; const one = (s) => forged([[0, -0.2, 0.2], [0.8, -0.2, 0.2], [1, s * 0.14, s * 0.16]].map(([y, l, r]) => [y, l + s * 0.62, r + s * 0.62]), { ...o, of, long, wide, flat: 0 }); return [one(-1), one(1), ...[0.2, 0.62].map((y) => bit(box(wide * 1.3, 0.07, 0.08), S.iron, { p: [0, ROOT + long * y, 0] }))]; },
  /** The end turns into a hook that catches what it missed */
  hook: (o = {}) => [plated([[-0.5, 0], [0.5, 0], [0.54, 0.66], [0.9, 0.84], [1.6, 0.86], [2.05, 0.72], [1.9, 0.56], [2.5, 0.7], [2.3, 0.94], [1.4, 1.04], [0.2, 1], [-0.52, 0.76]], { wide: 0.17, thick: 0.12, ...o })],
  /** Two edges with a slot of light, glass or air down the middle */
  hollow: ({ fill, ...o } = {}) => { const { long = 1.3, wide = 0.24 } = o; const half = (s) => plated([[0.3, 0], [0.9, 0], [1, 0.7], [0.01, 1], [0.01, 0.86], [0.46, 0.7], [0.36, 0.16]].map(([x, y]) => [x * s, y]).sort(() => 0), { ...o, long, wide }); return [half(1), half(-1), fill && bit(slab([[-0.36, 0.1], [0.36, 0.1], [0.42, 0.7], [0, 0.88], [-0.42, 0.7]].map(([x, y]) => [x * wide, ROOT + y * long]), 0.05, 0.01), fill)]; },
};

/** Between hand and blade. `of` its stuff, `wide` half its width, `inlay` a stone or a second metal. */
export const GUARD = {
  bar: ({ of = S.brass, wide = 0.36, knob = of } = {}) => [bit(taper(wide * 1.7, wide * 1.7, 0.1, 0.13, 0.15), of), ...[-1, 1].map((s) => bit(ico(0.085), knob, { p: [s * wide, 0, 0] }))],
  flared: ({ of = S.brass, wide = 0.42 } = {}) => [bit(slab(twice([[0, 0.14], [wide * 0.32, 0.08], [wide * 0.9, 0.12], [wide, 0.02], [wide * 0.82, -0.07], [wide * 0.24, -0.03], [0, -0.09]]), 0.18, 0.04), of)],
  /** Horns towards the point */
  horns: ({ of = S.brass, wide = 0.4, up = 0.34 } = {}) => both((s) => bit(tube([[0, -0.01, 0], [s * wide * 0.6, -0.03, 0], [s * wide, up * 0.4, 0], [s * wide * 0.92, up, 0]], (t) => 0.085 * (1 - t * 0.85), { steps: 9, sides: 6 }), of)),
  /** Drooping towards the hand */
  drooped: ({ of = S.brass, wide = 0.38, down = 0.26 } = {}) => [bit(slab(twice([[0, 0.1], [wide * 0.6, 0.06], [wide, -down * 0.5], [wide * 0.94, -down], [wide * 0.74, -down * 0.6], [wide * 0.4, -0.06], [0, -0.08]]), 0.17, 0.045), of)],
  /** A cage round the whole hand */
  basket: ({ of = S.steel, r = 0.25, low = -0.44 } = {}) => [bit(lathe([[0.1, 0.06], [r * 0.9, 0.03], [r, -0.05], [r * 0.9, -0.07]], 12), of), ...around(count(6, 4), () => bit(tube([[r * 0.94, -0.04, 0], [r * 1.08, -0.18, 0], [r * 0.8, -0.34, 0], [0.05, low, 0]], 0.034, { steps: 7, sides: 5 }), of), 30)],
  disc: ({ of = S.iron, r = 0.25, holes = 4 } = {}) => [bit(lathe([[0.06, -0.035], [r, -0.03], [r * 1.04, 0], [r, 0.03], [0.06, 0.05]], 14), of), ...fine(() => around(holes, () => bit(cyl(0.045, 0.045, 0.09, 8), S.ink, { p: [r * 0.62, 0, 0] })))],
  /** A bow from guard to pommel */
  knuckle: ({ of = S.brass, wide = 0.32, low = -0.5 } = {}) => [bit(slab([[-wide * 0.9, 0.08], [-wide, 0], [-wide * 0.6, -0.06], [wide * 0.8, -0.06], [wide * 0.9, 0.08]], 0.2, 0.05), of), bit(tube([[wide * 0.8, 0, 0], [wide * 1.15, -0.14, 0], [wide * 1.05, low * 0.75, 0], [wide * 0.4, low, 0], [0.02, low, 0]], 0.055, { squash: 1.8, steps: 10, sides: 6 }), of)],
  wings: ({ of = S.gold, wide = 0.5, feathers = 4 } = {}) => [bit(ico(0.12), of), ...both((s) => Array.from({ length: feathers }, (_, i) => bit(slab([[0, -0.04], [s * wide * (1 - i * 0.17), 0.03 + i * 0.02], [s * wide * (1.02 - i * 0.17), 0.12 + i * 0.03], [s * wide * 0.5, 0.09], [0, 0.07]], 0.1 - i * 0.012, 0.025), of, { p: [0, i * 0.055 - 0.03, 0], r: [0, 0, s * (4 + i * 13)] })))],
  scroll: ({ of = S.brass, wide = 0.38 } = {}) => [bit(ico(0.1), of), bit(tube([[-wide * 0.72, -0.13, 0], [-wide * 0.98, -0.13, 0], [-wide * 0.98, 0.04, 0], [-wide * 0.5, 0.05, 0], [wide * 0.5, -0.05, 0], [wide * 0.98, -0.04, 0], [wide * 0.98, 0.14, 0], [wide * 0.7, 0.13, 0]], 0.055, { steps: 22, sides: 6 }), of)],
  shells: ({ of = S.gold, r = 0.3 } = {}) => [bit(ico(0.09), of), ...both(() => Array.from({ length: 5 }, (_, i) => bit(taper(0.11, 0.04, r, 0.1, 0.06), of, { p: [0.04 + Math.cos((i - 2) * 0.36) * r * 0.55, Math.sin((i - 2) * 0.36) * r * 0.55, 0.03], r: [0, 0, -90 + ((i - 2) * 0.36 * 180) / Math.PI] })))],
  /** Tines, twigs, antlers */
  tines: ({ of = S.horn, wide = 0.44 } = {}) => both((s) => [bit(tube([[0, 0, 0], [s * wide * 0.5, 0.02, 0.02], [s * wide, 0.2, 0]], (t) => 0.07 * (1 - t * 0.8), { steps: 7 }), of), bit(tube([[s * wide * 0.45, 0.02, 0.02], [s * wide * 0.6, -0.16, 0.04]], (t) => 0.05 * (1 - t * 0.9), { steps: 4, sides: 5 }), of), bit(tube([[s * wide * 0.3, 0.01, 0], [s * wide * 0.42, 0.22, 0]], (t) => 0.05 * (1 - t * 0.9), { steps: 4, sides: 5 }), of)]),
  spiked: ({ of = S.iron, n = 7, r = 0.2 } = {}) => [bit(torusOf(r * 0.8, 0.06, 12).rotateX(Math.PI / 2), of), ...around(count(n, 5), () => bit(cone(0.055, 0.2, 5), of, { p: [r * 1.2, 0, 0], r: [0, 0, -90] }))],
  /** One ring on the side for a finger */
  ring: ({ of = S.steel, wide = 0.3 } = {}) => [bit(cyl(0.045, 0.045, wide * 2, 7).rotateZ(Math.PI / 2), of), bit(torusOf(0.13, 0.04, 10), of, { p: [0, 0.02, 0.14], r: [70, 0, 0] }), ...[-1, 1].map((s) => bit(cone(0.075, 0.12, 6), of, { p: [s * wide, 0, 0], r: [0, 0, s * 90] }))],
  /** No more than a block where the blade begins */
  collar: ({ of = S.brass, wide = 0.15, high = 0.16 } = {}) => [bit(taper(wide * 2, wide * 1.5, high, 0.24, 0.2), of)],
  crown: ({ of = S.gold, wide = 0.27, points = 7 } = {}) => [bit(lathe([[wide * 0.7, -0.08], [wide * 0.86, -0.06], [wide, 0.1], [wide * 0.9, 0.1], [wide * 0.6, -0.04]], 14), of), ...around(count(points, 5), () => bit(cone(0.06, 0.2, 4), of, { p: [wide * 0.94, 0.17, 0], r: [0, 0, -8] }))],
  leaves: ({ of = S.leaf, wide = 0.4 } = {}) => both((s) => [[0, 1, -0.02], [40, 0.72, 0.03], [-34, 0.7, 0.03]].map(([r, k, z]) => bit(slab([[0, 0], [s * wide * 0.4, 0.11], [s * wide, 0], [s * wide * 0.4, -0.1]], 0.05, 0.02), of, { p: [s * 0.04, 0.02, z], r: [0, 0, s * r], s: k }))),
};

/** What the hand holds, from -0.04 down by `long`. `of` the core, `wound` what goes round it. */
const core = (of, r, long, sides = 8) => bit(cyl(r, r * 0.92, long, sides), of, { p: [0, -0.04 - long / 2, 0] });
export const GRIP = {
  cord: ({ of = S.leather, wound = S.tan, long = 0.34, r = 0.064, n = 5 } = {}) => [core(of, r, long), cord(r + 0.002, -0.03 - long, -0.06, n, wound)],
  /** Turned on a lathe: swellings and rings */
  turned: ({ of = S.oak, long = 0.36, r = 0.07 } = {}) => [bit(lathe([[r * 0.7, -0.04 - long], [r * 1.05, -0.04 - long * 0.85], [r * 0.7, -0.04 - long * 0.7], [r * 1.12, -0.04 - long * 0.42], [r * 0.7, -0.04 - long * 0.14], [r, -0.04]], 9), of)],
  /** Square, cut from one piece */
  plain: ({ of = S.oak, long = 0.36, r = 0.062, band } = {}) => [bit(taper(r * 2, r * 1.7, long, r * 2.2, r * 1.9), of, { p: [0, -0.04 - long / 2, 0] }), band && bit(box(r * 2.4, 0.05, r * 2.6), band, { p: [0, -0.04 - long * 0.5, 0] })],
  /** Two bars laid round each other */
  twisted: ({ of = S.gold, long = 0.36, r = 0.05 } = {}) => [0, 1].map((k) => bit(tube(path(9, (t) => [Math.cos(t * 9 + k * Math.PI) * r * 0.7, -0.04 - long * t, Math.sin(t * 9 + k * Math.PI) * r * 0.7]), r, { steps: 18, sides: 6 }), of)),
  /** Discs of bone or leather on a bar */
  stacked: ({ of = S.bone, wound = S.dark, long = 0.36, r = 0.068, n = 6 } = {}) => Array.from({ length: count(n, 4) }, (_, i, all = count(n, 4)) => bit(cyl(r * (i % 2 ? 0.86 : 1.08), r * (i % 2 ? 0.86 : 1.08), long / all, 8), i % 2 ? wound : of, { p: [0, -0.04 - (long * (i + 0.5)) / all, 0] })),
  /** Cloth wound over it, one end loose */
  rag: ({ of = S.red, long = 0.34, r = 0.07, tail = 0.3 } = {}) => [core(of, r, long), cord(r, -0.03 - long, -0.05, 4, of, 0.04), bit(slab([[0, 0], [0.09, 0], [0.13, -tail * 0.6], [0.06, -tail], [0.03, -tail * 0.8], [-0.03, -tail]], 0.03, 0.01), of, { p: [0.05, -long, 0.05], r: [0, 0, 24] })],
  /** Two hands long */
  long: ({ of = S.hide, wound = S.tan, r = 0.06 } = {}) => [core(of, r, 0.52), cord(r + 0.002, -0.54, -0.06, 7, wound), bit(torusOf(r * 1.2, 0.026, 8).rotateX(Math.PI / 2), S.brass, { p: [0, -0.3, 0], tag: 'trim' })],
};
/** The end of the grip. Modelled hanging from y = 0. */
export const POMMEL = {
  ball: ({ of = S.brass, r = 0.12 } = {}) => [bit(lathe([[r * 0.2, -r * 2], [r * 0.75, -r * 1.7], [r, -r], [r * 0.8, -r * 0.35], [r * 0.45, 0]], 8), of)],
  wheel: ({ of = S.brass, r = 0.13, boss } = {}) => [bit(cyl(r, r, 0.12, 12).rotateX(Math.PI / 2), of, { p: [0, -r * 0.85, 0] }), boss && bit(octa(r * 0.5), boss, { p: [0, -r * 0.85, 0.05] })],
  ring: ({ of = S.brass, r = 0.12 } = {}) => [bit(torusOf(r, 0.045, 10), of, { p: [0, -r - 0.02, 0] })],
  spike: ({ of = S.steel, long = 0.24 } = {}) => [bit(cyl(0.08, 0.09, 0.07, 7), of, { p: [0, -0.03, 0] }), bit(cone(0.075, long, 6), of, { p: [0, -0.05 - long / 2, 0], r: [180, 0, 0] })],
  /** Four claws and a stone */
  stone: ({ of = S.gold, gem = S.ruby, r = 0.1 } = {}) => [bit(cyl(0.075, 0.09, 0.05, 8), of, { p: [0, -0.02, 0] }), bit(ico(r, 0), gem, { p: [0, -0.04 - r, 0], s: [1, 1.15, 1] }), ...fine(() => around(4, () => bit(tube([[r * 0.8, -0.02, 0], [r * 1.12, -r * 0.9, 0], [r * 0.7, -r * 1.7, 0]], 0.022, { steps: 5, sides: 5 }), of), 20))],
  fishtail: ({ of = S.brass } = {}) => [bit(slab(twice([[0, 0], [0.05, 0], [0.16, -0.17], [0.09, -0.2], [0, -0.13]]), 0.1, 0.03), of)],
  bud: ({ of = S.brass, cup = S.dark } = {}) => [bit(lathe([[0.05, 0], [0.12, -0.05], [0.11, -0.1]], 9), cup), bit(lathe([[0, -0.27], [0.04, -0.23], [0.095, -0.15], [0.1, -0.08]], 9), of)],
  lobes: ({ of = S.gold } = {}) => [bit(box(0.24, 0.05, 0.12), of, { p: [0, -0.03, 0] }), ...[-1, 0, 1].map((i) => bit(ico(i ? 0.065 : 0.085), of, { p: [i * 0.08, i ? -0.08 : -0.11, 0] }))],
  hook: ({ of = S.horn } = {}) => [bit(tube([[0, 0.02, 0], [0.01, -0.1, 0], [0.1, -0.19, 0], [0.21, -0.12, 0]], (t) => 0.075 * (1 - t * 0.8), { steps: 7 }), of)],
  tassel: ({ of = S.red, knot = S.gold } = {}) => [bit(ico(0.07), knot, { p: [0, -0.05, 0] }), bit(lathe([[0.03, -0.08], [0.06, -0.14], [0.1, -0.4], [0.05, -0.4]], 7), of), ...fine(() => around(7, () => bit(taper(0.03, 0.045, 0.3, 0.02, 0.02), of, { p: [0.085, -0.27, 0], r: [0, 0, 8] })))],
  bell: ({ of = S.brass } = {}) => [bit(torusOf(0.045, 0.018, 7), of, { p: [0, -0.03, 0] }), bit(lathe([[0.13, -0.27], [0.12, -0.23], [0.08, -0.13], [0.05, -0.08], [0, -0.07]], 10), of), bit(ico(0.04), S.iron, { p: [0, -0.28, 0] })],
  chain: ({ of = S.steel, end = S.brass } = {}) => [links([[0, 0.02, 0], [0.03, -0.14, 0], [0.13, -0.24, 0.02]], of, { link: 0.09, thick: 0.02 }), bit(ico(0.06), end, { p: [0.16, -0.28, 0.02] })],
};

/** Puts a sword together. The pommel hangs from wherever the grip ends; `long` is the grip's length if you changed it. */
export const sword = ({ blade: b, guard, grip = GRIP.cord(), pommel, long = 0.34, more }) => flat([b, guard, grip, band(long), pommel && at(pommel, { p: [0, -0.04 - long, 0] }), more]);
/** The collar that shows the rarity in the hand. */
const band = (long, r = 0.074) => bit(cyl(r, r, 0.045, 8), S.brass, { p: [0, -0.02 - long, 0], tag: 'trim' });

// ------------------------------------------------------------------ daggers

/** The same units; a dagger ends near 1.1. Each returns one knife with its hilt. */
const haft = ({ guard, grip = GRIP.cord({ long: 0.32 }), pommel, long = 0.32 }) => flat([guard, grip, band(long), pommel && at(pommel, { p: [0, -0.04 - long, 0] })]);
export const KNIFE = {
  /** Long three-sided needle, tiny guard */
  stiletto: ({ of = S.steel, fit = S.brass, grip = S.dark } = {}) => [forged([[0, -1, 1], [0.1, -1, 1], [0.92, -0.5, 0.5], [1, 0, 0]], { long: 1.25, wide: 0.085, thick: 0.13, flat: 0, of }), haft({ guard: GUARD.bar({ of: fit, wide: 0.17 }), grip: GRIP.turned({ of: grip, long: 0.34 }), pommel: POMMEL.ball({ of: fit, r: 0.08 }), long: 0.34 })],
  /** Waves */
  kris: ({ of = S.steel, back, fit = S.gold, grip = S.dark } = {}) => [wave([forged([[0, -1.7, 1], [0.1, -1, 0.9], [0.8, -0.72, 0.72], [1, 0, 0]], { long: 1.1, wide: 0.16, of, back })], 0.055, 1.6, { from: 0.1, to: 1.15 }), haft({ guard: GUARD.collar({ of: fit, wide: 0.12, high: 0.1 }), grip: bend(GRIP.plain({ of: grip }), 0), pommel: POMMEL.hook({ of: grip }) })],
  /** A claw with a ring for the finger */
  claw: ({ of = S.steel, back, fit = S.iron, grip = S.hide } = {}) => [plated([[-0.55, 0], [0.6, 0], [0.62, 0.2], [0.2, 0.48], [-0.6, 0.74], [-1.9, 0.86], [-1.2, 0.58], [-0.7, 0.3]], { long: 1.0, wide: 0.24, thick: 0.13, of, back }), haft({ guard: GUARD.collar({ of: fit, wide: 0.13, high: 0.09 }), grip: GRIP.cord({ of: grip, wound: grip, long: 0.34 }), pommel: POMMEL.ring({ of: fit, r: 0.15 }), long: 0.34 })],
  /** Held across the fist */
  punch: ({ of = S.steel, back, fit = S.brass, grip = S.redhide } = {}) => [forged([[0, -1, 1], [0.2, -0.92, 0.92], [1, 0, 0]], { long: 1.05, wide: 0.27, thick: 0.15, flat: 0.2, of, back }), bit(box(0.6, 0.1, 0.18), fit, { p: [0, 0.02, 0] }), ...[-1, 1].map((s) => bit(taper(0.07, 0.09, 0.6, 0.12, 0.12), fit, { p: [s * 0.25, -0.28, 0] })), ...[-0.18, -0.36].map((y) => bit(cyl(0.055, 0.055, 0.44, 7).rotateZ(Math.PI / 2), grip, { p: [0, y, 0] }))],
  /** Straight handle, blade at a right angle */
  reaper: ({ of = S.steel, back, fit = S.iron, grip = S.oak } = {}) => [bit(cyl(0.06, 0.07, 1.3, 7), grip, { p: [0, 0.12, 0] }), bit(cyl(0.085, 0.085, 0.12, 8), fit, { p: [0, 0.68, 0] }), bit(slab([[0.1, 0.56], [0.1, 0.8], [-0.2, 0.86], [-0.55, 0.76], [-0.86, 0.46], [-0.5, 0.6], [-0.2, 0.62]], 0.08, 0.03), of, { color: halves(of, back, 0.3), tag: 'edge' }), cord(0.066, -0.42, -0.12, 4, S.tan)],
  /** Three prongs, no edge */
  sai: ({ of = S.steel, grip = S.redhide } = {}) => [bit(tube([[0, 0, 0], [0, 0.6, 0], [0, 1.25, 0]], (t) => 0.075 * (1 - t * 0.85), { sides: 6, steps: 6 }), of, { tag: 'edge' }), ...both((s) => bit(tube([[0, 0.03, 0], [s * 0.24, 0.02, 0], [s * 0.33, 0.2, 0], [s * 0.3, 0.52, 0]], (t) => 0.06 * (1 - t * 0.75), { steps: 9, sides: 6 }), of)), haft({ grip: GRIP.cord({ of: grip, wound: grip }), pommel: POMMEL.ball({ of, r: 0.09 }) })],
  /** Broad leaf, bare grip, ring */
  kunai: ({ of = S.iron, back, grip = S.linen } = {}) => [forged([[0, -0.34, 0.34], [0.1, -0.4, 0.4], [0.32, -1.1, 1.1], [1, 0, 0]], { long: 1.1, wide: 0.24, thick: 0.14, flat: 0, of, back }), haft({ guard: [bit(cyl(0.085, 0.075, 0.18, 7), of, { p: [0, 0.03, 0] })], grip: GRIP.cord({ of: grip, wound: grip }), pommel: POMMEL.ring({ of, r: 0.13 }) })],
  /** Short and heavy, for bones */
  chopper: ({ of = S.steel, back, fit = S.brass, grip = S.oak } = {}) => [plated([[-0.5, 0], [0.5, 0], [1.2, 0.12], [1.35, 0.72], [1.05, 0.88], [-0.52, 0.8]], { long: 1.0, wide: 0.24, thick: 0.12, of, back }), haft({ guard: GUARD.collar({ of: fit, wide: 0.12, high: 0.08 }), grip: GRIP.plain({ of: grip, band: fit }), pommel: POMMEL.fishtail({ of: fit }) })],
  /** Half of a pair of shears */
  shear: ({ of = S.steel, back } = {}) => [forged([[0, -0.5, 0.42], [0.3, -0.8, 0.7], [1, -0.65, -0.55]], { long: 1.15, wide: 0.19, thick: 0.1, flat: 0.4, of, back }), bit(cyl(0.07, 0.07, 0.18, 8).rotateX(Math.PI / 2), S.brass, { p: [0, 0.08, 0] }), bit(tube([[0, 0.08, 0], [0.05, -0.14, 0], [0.22, -0.26, 0], [0.24, -0.52, 0], [0.05, -0.64, 0], [-0.08, -0.5, 0], [-0.03, -0.28, 0], [0.05, -0.18, 0]], 0.055, { steps: 22, sides: 6 }), of)],
  /** A tooth on a stick */
  fang: ({ of = S.bone, fit = S.copper, grip = S.hide, curve = 0.3 } = {}) => [bit(tube([[0, 0, 0], [0.03, 0.3, 0], [-0.04, 0.68, 0], [-curve, 1.05, 0]], (t) => 0.17 * (1 - t) ** 0.75 + 0.004, { steps: 11, sides: 8 }), of, { tag: 'edge' }), haft({ guard: [bit(lathe([[0.11, -0.05], [0.2, -0.02], [0.2, 0.09], [0.16, 0.12]], 9), fit)], grip: GRIP.cord({ of: grip }), pommel: POMMEL.ball({ of: fit, r: 0.09 }) })],
  /** What was left after something broke */
  shard: ({ of = S.ice, grip = S.linen, seed = 1 } = {}) => [forged([[0, -0.8, 0.6], [0.24, -1.15, 0.95], [0.42, -0.9, 1.1], [0.7, -0.95, 0.55], [1, 0.1, 0.16]], { long: 1.05, wide: 0.2, thick: 0.18, flat: 0.1, of }), haft({ guard: [bit(cyl(0.1, 0.075, 0.16, 7), grip, { p: [0, 0.02, 0] })], grip: GRIP.rag({ of: grip, tail: 0.24 + seed * 0.02 }) })],
  /** Notched to catch blades */
  breaker: ({ of = S.steel, back, fit = S.steel, grip = S.bluehide } = {}) => [plated([[-0.7, 0], [0.6, 0], ...Array.from({ length: 5 }, (_, i) => [[1.15, 0.13 + i * 0.13], [1.15, 0.2 + i * 0.13], [0.35, 0.2 + i * 0.13], [0.35, 0.26 + i * 0.13]]).flat(), [0.8, 0.82], [0, 1], [-0.72, 0.82]], { long: 1.15, wide: 0.2, thick: 0.12, of, back }), haft({ guard: GUARD.drooped({ of: fit, wide: 0.28, down: 0.2 }), grip: GRIP.cord({ of: grip }), pommel: POMMEL.wheel({ of: fit, r: 0.1 }) })],
  /** Two blades, held in the middle */
  double: ({ of = S.steel, back, fit = S.brass, grip = S.hide } = {}) => [-1, 1].map((s) => at(bend([forged([[0, -0.6, 0.6], [0.4, -0.7, 0.9], [1, 0, 0]], { long: 0.8, wide: 0.17, of, back })], s * -30, { from: 0.1, to: 0.9 }), s > 0 ? {} : { p: [0, -0.42, 0], r: [0, 0, 180] })).concat([bit(cyl(0.065, 0.065, 0.42, 8), grip, { p: [0, -0.21, 0] }), cord(0.068, -0.38, -0.04, 4, S.tan), ...[0.02, -0.44].map((y) => bit(cyl(0.12, 0.12, 0.07, 9), fit, { p: [0, y, 0] })), band(0.12)]),
  /** A round blade with a grip across its middle */
  wheel: ({ of = S.steel, back, grip = S.redhide, teeth = 8 } = {}) => at([bit(slab(clockwise(teeth, 0.64, 0.5), 0.1, 0.035, [circle(0.3, 18)]), of, { color: halves(of, back, 0.5), tag: 'edge' }), bit(torusOf(0.31, 0.045, 18), of), bit(cyl(0.06, 0.06, 0.62, 7).rotateZ(Math.PI / 2), grip), cord(0.062, -0.2, 0.2, 4, S.tan).map((b) => at(b, { r: [0, 0, 90] }))], { p: [0, 0.1, 0] }),
  /** Bent for opening what is closed */
  hooked: ({ of = S.steel, back, fit = S.brass, grip = S.horn } = {}) => [plated([[-0.6, 0], [0.6, 0], [0.9, 0.5], [0.7, 0.9], [-0.3, 1.04], [-1.5, 0.94], [-1.1, 0.78], [-0.2, 0.84], [0.05, 0.72], [-0.2, 0.62], [-0.66, 0.6]], { long: 1.0, wide: 0.2, thick: 0.13, of, back }), haft({ guard: GUARD.bar({ of: fit, wide: 0.2 }), grip: GRIP.stacked({ of: grip }), pommel: POMMEL.bud({ of: fit }) })],
  /** Straight from the kitchen drawer or the workshop: a narrow triangle */
  trowel: ({ of = S.steel, back, grip = S.redwood, fit = S.brass } = {}) => [forged([[0, -0.2, 0.2], [0.18, -0.2, 0.2], [0.24, -1.25, 1.25], [0.32, -1.2, 1.2], [1, 0, 0]], { long: 1.1, wide: 0.24, thick: 0.1, flat: 0.5, of, back }), haft({ guard: GUARD.collar({ of: fit, wide: 0.08, high: 0.08 }), grip: GRIP.turned({ of: grip, long: 0.38, r: 0.09 }), long: 0.38 })],
};
/** A saw blade seen from the front: teeth between two radii. */
function clockwise(n, R, r) { return Array.from({ length: n * 2 }, (_, i) => { const a = ((i + (i % 2 ? 0.7 : 0)) / (n * 2)) * Math.PI * 2; return [Math.cos(a) * (i % 2 ? r : R), Math.sin(a) * (i % 2 ? r : R)]; }); }
export { band as rarityBand, clockwise as toothed };
