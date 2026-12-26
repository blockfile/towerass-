/**
 * Parts of staffs. A head stands on y = 0, is about 1.1 high and 0.9 wide; the shaft hangs below it.
 * In the picture only a piece of the shaft shows, in the hand all of it.
 *
 *   staff({ head: HEAD.claw({ of: S.gold }), shaft: SHAFT.twisted({ of: S.dark }) })
 *
 * Every staff needs one thing that shines, tagged 'orb': `orb('#ffb43a', [0, 0.6, 0], 0.16)`. It turns and flares in the hand.
 */
import { around, at, bit, both, clock, cord, fine, flat, lampAt } from './bits.js';
import { box, cone, cyl, gem, ico, isPicture, lathe, octa, path, seeded, sheet, slab, taper, torusOf, tube } from './shapes.js';
import { S, glow } from './stuff.js';

/** The light of the staff. `shape`: a geometry round the origin instead of the round stone. */
export const orb = (color, p = [0, 0.6, 0], r = 0.15, { shape, power = 1.7, white = 0.25, lamp = 1.6 } = {}) => [bit(shape ?? ico(r, 1), glow(color, power, white), { p, tag: 'orb' }), lampAt([p[0], p[1], p[2] + 0.5], color, lamp, 1.4)];

/** For a shaft of your own: it hangs from y = 0 down to -LONG(), a third of it in the picture, and is R(0.075) thick. */
export const LONG = () => (isPicture() ? 0.95 : 2.97);
/** A shaft is thinner in the hand than under a head that fills the picture. */
export const R = (r) => (isPicture() ? r * 1.12 : r * 0.8);
const down = (n, f) => path(n, (t) => f(t, -LONG() * t));
const collar = (y, r, of, h = 0.07, tag) => bit(cyl(R(r), R(r) * 1.06, h, 8), of, { p: [0, y, 0], tag });
/** Collar under the head (shows the rarity), one in the middle, a foot. */
const fittings = (of, r = 0.1) => [collar(-0.06, r * 1.25, of, 0.09, 'trim'), collar(-0.62, r * 1.2, of), bit(cone(R(r), 0.16, 7), of, { p: [0, -LONG() - 0.05, 0], r: [180, 0, 0] })];

export const SHAFT = {
  straight: ({ of = S.oak, fit = S.brass, r = 0.075 } = {}) => [bit(cyl(R(r), R(r) * 1.1, LONG(), 8), of, { p: [0, -LONG() / 2, 0] }), fit && fittings(fit, r)],
  /** A branch as it grew, with the stump of a twig */
  gnarled: ({ of = S.bark, fit = null, r = 0.09, bends = 0.06 } = {}) => [bit(tube(down(7, (t, y) => [Math.sin(t * 7 + 0.4) * bends * (t > 0.02 ? 1 : 0), y, Math.cos(t * 5) * bends * 0.5 * t]), (t) => R(r) * (1 + 0.16 * Math.sin(t * 19) + t * 0.15), { steps: 20, sides: 7 }), of), bit(tube([[0.02, -0.5, 0], [0.13, -0.4, 0.03], [0.17, -0.32, 0.03]], R(r) * 0.5, { steps: 4, sides: 5 }), of), fit && collar(-0.06, r * 1.3, fit, 0.09, 'trim')],
  /** Two or three rods laid round each other */
  twisted: ({ of = S.dark, second = of, fit = S.brass, r = 0.05, n = 2, turns = 2.4 } = {}) => [...Array.from({ length: n }, (_, k) => bit(tube(down(isPicture() ? 16 : 22, (t, y) => { const a = t * turns * Math.PI * 2 * (isPicture() ? 1 : 2) + (k * Math.PI * 2) / n; return [Math.cos(a) * R(r) * 0.95, y, Math.sin(a) * R(r) * 0.95]; }), R(r), { steps: isPicture() ? 34 : 40, sides: 6 }), k ? second : of)), fit && collar(-0.05, r * 2.3, fit, 0.1, 'trim')],
  /** Bamboo, reeds, bones of a tail: joint after joint */
  jointed: ({ of = S.pale, ring = S.oak, r = 0.075, step = 0.32 } = {}) => Array.from({ length: Math.round(LONG() / step) }, (_, i, all = Math.round(LONG() / step)) => { const h = LONG() / all; return [bit(lathe([[R(r) * 0.92, 0], [R(r) * 0.84, h * 0.5], [R(r) * 1.08, h * 0.96], [R(r) * 0.92, h]], 8), of, { p: [0, -h * (i + 1), 0], ao: 0.3 }), i % 2 === 0 && collar(-h * i - 0.02, r * 1.15, ring, 0.045, i ? undefined : 'trim')]; }),
  /** Square, flat or eight-sided, with inlays */
  square: ({ of = S.redwood, fit = S.gold, r = 0.075, inlay } = {}) => [bit(taper(R(r) * 1.8, R(r) * 1.9, LONG(), R(r) * 1.8, R(r) * 1.9), of, { p: [0, -LONG() / 2, 0] }), ...[-0.05, -0.6, -LONG()].map((y, i) => bit(box(R(r) * 2.4, 0.1, R(r) * 2.4), fit, { p: [0, y, 0], tag: i ? undefined : 'trim' })), inlay && fine(() => [-0.2, -0.34, -0.48].map((y) => bit(octa(0.05), inlay, { p: [0, y, r * 0.9], s: [0.7, 1, 0.5] })))],
  /** One vertebra on another */
  spine: ({ of = S.bone, r = 0.085 } = {}) => [bit(cyl(R(0.03), R(0.03), LONG(), 5), S.horn, { p: [0, -LONG() / 2, 0] }), ...Array.from({ length: Math.round(LONG() / 0.2) }, (_, i) => [bit(taper(R(r) * 1.7, R(r) * 2.1, 0.12, R(r) * 1.6, R(r) * 1.9), of, { p: [0, -0.1 - i * 0.2, 0] }), bit(cone(R(0.05), 0.2, 4), of, { p: [R(r) * 1.4, -0.12 - i * 0.2, 0], r: [0, 0, -115] })])],
  /** A pole with cloth or leather wound round it where it is held */
  wound: ({ of = S.oak, wrap = S.red, fit = S.brass, r = 0.075 } = {}) => [bit(cyl(R(r), R(r) * 1.1, LONG(), 8), of, { p: [0, -LONG() / 2, 0] }), cord(R(r) * 1.05, -LONG() * 0.62, -0.24, 9, wrap, 0.05), fittings(fit, r)],
  /** Something living climbs it */
  climbed: ({ of = S.bark, vine = S.leaf, r = 0.07, leaves = 4 } = {}) => [bit(tube(down(5, (t, y) => [Math.sin(t * 6) * 0.03, y, 0]), R(r), { steps: 10, sides: 7 }), of), bit(tube(down(14, (t, y) => [Math.cos(t * 13) * R(r) * 1.35, y, Math.sin(t * 13) * R(r) * 1.35]), R(0.03), { steps: 26, sides: 5 }), vine), ...Array.from({ length: leaves }, (_, i) => bit(slab([[0, 0], [0.09, 0.1], [0, 0.26], [-0.09, 0.1]], 0.02, 0.006), vine, { p: [(i % 2 ? 1 : -1) * R(r), -0.24 - i * 0.26, 0.06], r: [10, 0, (i % 2 ? -1 : 1) * 62] })), collar(-0.05, r * 1.3, S.brass, 0.05, 'trim')],
  /** Cut from ice or stone: facets, no fittings */
  faceted: ({ of = S.ice, r = 0.08 } = {}) => [bit(lathe([[0, -LONG() - 0.14], [R(r) * 0.9, -LONG() * 0.9], [R(r) * 0.7, -LONG() * 0.5], [R(r), -LONG() * 0.25], [R(r) * 0.8, 0]], 6), of, { vary: 0.2 })],
};

const spiral = (turns, R0, R1, n = 26) => path(n, (t) => { const a = t * turns * Math.PI * 2; const r = R0 + (R1 - R0) * t; return [Math.cos(a) * r, Math.sin(a) * r]; });

export const HEAD = {
  /** Shepherd's crook, rolled up */
  crook: ({ of = S.oak, light = '#ffd98a', r = 0.085 } = {}) => { const curl = spiral(1.35, 0.4, 0.13).map(([x, y]) => [-0.02 - 0.4 + x, 0.52 + y, 0]); return [bit(tube([[0, 0, 0], [0, 0.26, 0], ...curl], (t) => r * (1 - t * 0.45), { steps: 40, sides: 7 }), of), orb(light, [-0.42, 0.52, 0], 0.11)]; },
  /** Claws or roots that hold a stone */
  claw: ({ of = S.gold, light = '#c49aff', n = 4, r = 0.24, out = 0.34 } = {}) => [bit(lathe([[0.08, 0], [0.14, 0.05], [0.1, 0.14]], 9), of), ...around(n, () => bit(tube([[0.05, 0.08, 0], [out, 0.3, 0], [out * 0.96, 0.66, 0], [out * 0.45, 0.98, 0]], (t) => 0.075 * (1 - t * 0.75), { steps: 9, sides: 6 }), of), 45), orb(light, [0, 0.52, 0], r)],
  /** A moon with something between its horns */
  crescent: ({ of = S.silver, light = '#fff0b8', open = 70, r = 0.44 } = {}) => { const a0 = ((90 + open / 2) * Math.PI) / 180; const span = ((360 - open) * Math.PI) / 180; const out = path(20, (t) => [Math.cos(a0 + span * t) * r, 0.5 + Math.sin(a0 + span * t) * r]); const inn = path(20, (t) => [Math.cos(a0 + span * (1 - t)) * r * 0.74, 0.5 + r * 0.2 + Math.sin(a0 + span * (1 - t)) * r * 0.74]); return [bit(slab([...out, ...inn.slice(1, -1)], 0.12, 0.035), of), orb(light, [0, 0.62, 0], 0.14)]; },
  /** A cage with a light in it */
  lantern: ({ of = S.iron, roof = of, light = '#ffc060', sides = 6, r = 0.26, high = 0.56 } = {}) => [bit(lathe([[0.08, 0], [r * 1.1, 0.06], [r * 1.15, 0.13], [r * 0.9, 0.15]], sides), of), ...around(sides, () => bit(box(0.05, high, 0.05), of, { p: [r * 0.96, 0.14 + high / 2, 0] }), 180 / sides), bit(lathe([[r * 1.2, 0.14 + high], [r * 1.25, 0.18 + high], [r * 0.5, 0.36 + high], [0.05, 0.42 + high]], sides), roof), bit(torusOf(0.06, 0.022, 8), roof, { p: [0, 0.48 + high, 0] }), orb(light, [0, 0.14 + high * 0.45, 0], 0.14, { shape: lathe([[0, -0.2], [0.13, -0.08], [0.11, 0.06], [0.03, 0.2], [0, 0.26]], 8) })],
  /** A fork in the branch, or antlers */
  fork: ({ of = S.bark, light = '#7affb0', tines = 2 } = {}) => [bit(tube([[0, -0.02, 0], [0, 0.2, 0]], 0.1, { steps: 3, sides: 7 }), of), ...both((s) => [bit(tube([[0, 0.12, 0], [s * 0.26, 0.36, 0], [s * 0.38, 0.68, 0], [s * 0.26, 1.06, 0]], (t) => 0.09 * (1 - t * 0.78), { steps: 11, sides: 6 }), of), ...Array.from({ length: tines }, (_, i) => bit(tube([[s * (0.24 + i * 0.12), 0.34 + i * 0.3, 0], [s * (0.44 + i * 0.1), 0.42 + i * 0.32, 0.04], [s * (0.54 + i * 0.04), 0.62 + i * 0.3, 0.04]], (t) => 0.055 * (1 - t * 0.8), { steps: 5, sides: 5 }), of))]), orb(light, [0, 0.55, 0], 0.15)],
  /** A cluster of crystals */
  crystals: ({ of = S.ice, light = '#d8f6ff', n = 6, seed = 1 } = {}) => { const rand = seeded(seed); const shard = (h, w) => lathe([[w * 0.6, 0], [w, h * 0.24], [w * 0.8, h * 0.72], [0, h]], 6); return [...around(n, (i) => bit(shard(0.5 + rand() * 0.4, 0.09 + rand() * 0.05), of, { p: [0.09, 0.02, 0], r: [0, i * 30, -24 - rand() * 22], ao: 0, vary: 0.18 })), orb(light, [0, 0.55, 0], 0.2, { shape: shard(1.05, 0.15).translate(0, -0.5, 0), power: 1.3, white: 0.1 })]; },
  /** A hoop with loose rings: it is heard before it is seen */
  rings: ({ of = S.brass, ring = S.gold, light = '#ffd98a', r = 0.38 } = {}) => [bit(torusOf(r, 0.06, 18), of, { p: [0, 0.5, 0], s: [1, 1.12, 1] }), bit(cyl(0.05, 0.06, 0.95, 7), of, { p: [0, 0.5, 0] }), bit(cone(0.09, 0.24, 6), of, { p: [0, 1.06, 0] }), ...both((s) => [0, 1].map((i) => bit(torusOf(0.13, 0.03, 12), ring, { p: [s * (r * 0.98 + i * 0.02), 0.62 - i * 0.24, i * 0.06], r: [10, 24 + i * 30, 0] }))), orb(light, [0, 0.52, 0], 0.13)],
  /** A snake round a stone */
  serpent: ({ of = S.verdigris, light = '#8affee', eye = '#ffe84a' } = {}) => [bit(tube([[0, -0.06, 0], ...path(18, (t) => { const a = t * 11.5; const r = 0.12 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.06)); return [Math.cos(a) * r, 0.08 + t * 0.78, Math.sin(a) * r]; }), [0.18, 1.0, 0.16], [0.34, 1.0, 0.24]], (t) => 0.075 * (0.75 + 0.3 * Math.sin(Math.PI * t)), { steps: 48, sides: 7 }), of), bit(ico(0.11), of, { p: [0.4, 1.0, 0.26], s: [1.5, 0.8, 1] }), ...[-1, 1].map((s) => bit(ico(0.028, 0), glow(eye, 1.6), { p: [0.44, 1.06, 0.26 + s * 0.08] })), orb(light, [0, 0.5, 0], 0.2)],
  /** Wings that open behind a stone */
  wings: ({ of = S.gold, light = '#fff2c0', feathers = 5 } = {}) => [bit(lathe([[0.07, 0], [0.12, 0.08], [0.07, 0.26]], 8), of), ...both((s) => Array.from({ length: feathers }, (_, i) => bit(slab([[0, -0.05], [s * 0.5, -0.02], [s * 0.62, 0.05], [s * 0.42, 0.09], [0, 0.07]], 0.06, 0.02), of, { p: [s * 0.04, 0.24 + i * 0.05, -0.05 + i * 0.012], r: [0, s * 12, s * (-6 + i * 19)], s: 1 - i * 0.07 }))), orb(light, [0, 0.46, 0.08], 0.17)],
  trident: ({ of = S.verdigris, light = '#8affee' } = {}) => { const prong = (x, h) => bit(slab([[-0.05, 0], [0.05, 0], [0.06, h - 0.24], [0.14, h - 0.26], [0, h], [-0.14, h - 0.26], [-0.06, h - 0.24]], 0.1, 0.03), of, { p: [x, 0.34, 0] }); return [prong(0, 0.86), prong(-0.38, 0.62), prong(0.38, 0.62), bit(tube([[-0.38, 0.42, 0], [-0.36, 0.24, 0], [0, 0.16, 0], [0.36, 0.24, 0], [0.38, 0.42, 0]], 0.06, { steps: 12, sides: 6 }), of), bit(cyl(0.07, 0.09, 0.4, 7), of, { p: [0, 0.16, 0] }), orb(light, [0, 0.3, 0.06], 0.14)]; },
  /** A bell hung from a bent arm */
  bell: ({ of = S.brass, arm = S.dark, light = '#ffd98a' } = {}) => [bit(tube([[0, 0, 0], [0, 0.6, 0], [-0.12, 0.98, 0], [-0.4, 1.0, 0], [-0.46, 0.84, 0]], (t) => 0.08 - t * 0.03, { steps: 18, sides: 7 }), arm), bit(lathe([[0.34, 0.02], [0.33, 0.08], [0.23, 0.2], [0.19, 0.42], [0.1, 0.54], [0, 0.56]], 12), of, { p: [-0.46, 0.22, 0] }), bit(torusOf(0.055, 0.02, 8), of, { p: [-0.46, 0.82, 0] }), orb(light, [-0.46, 0.2, 0], 0.11)],
  /** Horns of a ram, curled */
  horns: ({ of = S.horn, base = S.iron, light = '#ff8a4a' } = {}) => [bit(lathe([[0.08, 0], [0.16, 0.08], [0.15, 0.26], [0.09, 0.34]], 8), base), ...both((s) => bit(tube([[s * 0.06, 0.24, 0], [s * 0.24, 0.62, 0], [s * 0.5, 0.6, 0.04], [s * 0.56, 0.3, 0.1], [s * 0.38, 0.14, 0.16], [s * 0.28, 0.3, 0.2]], (t) => 0.12 * (1 - t * 0.85), { steps: 18, sides: 7 }), of)), orb(light, [0, 0.5, 0.04], 0.15)],
  /** Rays round a face of light */
  sun: ({ of = S.gold, light = '#ffe08a', rays = 12, r = 0.27, long = 0.24 } = {}) => at([bit(cyl(r, r, 0.12, 18).rotateX(Math.PI / 2), of), ...clock(rays, (i) => bit(slab([[-0.07, r * 0.86], [0.07, r * 0.86], [0, r + long * (i % 2 ? 0.62 : 1)]], 0.09, 0.03), of)), orb(light, [0, 0, 0.09], r * 0.66, { shape: cyl(r * 0.7, r * 0.7, 0.06, 16).rotateX(Math.PI / 2), white: 0.1 })], { p: [0, r + long * 0.62, 0] }),
  /** A flower half open */
  flower: ({ of = S.rose, leaf = S.leaf, light = '#ffe08a', petals = 6, open = 26 } = {}) => [bit(lathe([[0.07, 0], [0.13, 0.08], [0.1, 0.18]], 8), leaf), ...around(petals, () => bit(slab([[-0.05, 0], [-0.17, 0.32], [-0.12, 0.62], [0, 0.78], [0.12, 0.62], [0.17, 0.32], [0.05, 0]], 0.04, 0.014), of, { p: [0, 0.12, 0.08], r: [open, 0, 0], ao: 0.3 })), ...around(petals, () => bit(slab([[-0.05, 0], [-0.13, 0.26], [0, 0.6], [0.13, 0.26], [0.05, 0]], 0.04, 0.014), of, { p: [0, 0.12, 0.04], r: [open * 0.4, 0, 0], ao: 0.3 }), 180 / petals), orb(light, [0, 0.5, 0], 0.15)],
  hourglass: ({ of = S.brass, light = '#ffd98a' } = {}) => [...[0.04, 0.96].map((y) => bit(cyl(0.3, 0.3, 0.09, 10), of, { p: [0, y, 0] })), ...around(3, () => bit(cyl(0.032, 0.032, 0.9, 6), of, { p: [0.25, 0.5, 0] }), 30), bit(lathe([[0.2, 0.1], [0.22, 0.24], [0.05, 0.5], [0.22, 0.76], [0.2, 0.9]], 12), S.glass), orb(light, [0, 0.24, 0], 0.18, { shape: cone(0.19, 0.24, 10), white: 0.05 }), bit(cone(0.12, 0.18, 9), glow(light, 1.4, 0.05), { p: [0, 0.72, 0], r: [180, 0, 0] })],
  /** An open bowl that burns */
  brazier: ({ of = S.iron, light = '#ff9a34', r = 0.34 } = {}) => [bit(lathe([[0.07, 0], [0.1, 0.12], [r, 0.3], [r * 1.12, 0.46], [r * 0.98, 0.46], [r * 0.5, 0.36]], 10), of), ...around(5, () => bit(cone(0.05, 0.22, 4), of, { p: [r * 1.06, 0.54, 0], r: [0, 0, -14] })), orb(light, [0, 0.66, 0], 0.2, { shape: lathe([[0, -0.26], [0.2, -0.16], [0.24, 0], [0.14, 0.2], [0.04, 0.44], [0, 0.5]], 8), power: 1.5 })],
  /** Spokes and a rim */
  wheel: ({ of = S.oak, rim = S.iron, light = '#ffd98a', spokes = 8, r = 0.42 } = {}) => at([bit(torusOf(r, 0.065, 20), rim), ...clock(spokes, () => bit(taper(0.05, 0.07, r, 0.05, 0.07), of, { p: [0, r / 2, 0] })), orb(light, [0, 0, 0.02], 0.13)], { p: [0, r + 0.06, 0] }),
  /** A bundle of feathers or reeds */
  plume: ({ of = S.linen, tie = S.redhide, light = '#ffe08a', n = 7, wide = 74 } = {}) => [...Array.from({ length: n }, (_, i) => { const k = (i / (n - 1)) * 2 - 1; return bit(slab([[0, 0], [0.09, 0.3], [0.11, 0.62], [0, 0.84], [-0.11, 0.62], [-0.09, 0.3]], 0.04, 0.012), of, { p: [k * 0.04, 0.1, (i % 2) * 0.05 - 0.02], r: [0, 0, (-k * wide) / 2], s: 1 - Math.abs(k) * 0.16, ao: 0.35 }); }), cord(0.1, 0.02, 0.2, 3, tie, 0.035), orb(light, [0, 0.24, 0.12], 0.1)],
  /** A flag that is still carried */
  banner: ({ of = S.red, pole = S.oak, edge = S.gold, light = '#ffd98a', torn = 0.12 } = {}) => [bit(cyl(0.06, 0.07, 1.2, 7), pole, { p: [0, 0.56, 0] }), bit(cyl(0.035, 0.035, 0.8, 6).rotateZ(Math.PI / 2), pole, { p: [-0.3, 1.02, 0] }), bit(sheet((u, v) => [-0.66 + u * 0.62, 1.0 - v * (0.74 + torn * Math.abs(Math.sin(u * 9))), 0.05 * Math.sin(u * 7 + v * 3)], 12, 8), of), bit(box(0.64, 0.05, 0.05), edge, { p: [-0.35, 0.98, 0] }), orb(light, [0, 1.24, 0], 0.11, { shape: gem(0.12, 0.26, 6) })],
  key: ({ of = S.brass, light = '#ffd98a' } = {}) => [bit(cyl(0.075, 0.08, 0.7, 8), of, { p: [0, 0.3, 0] }), ...clock(3, () => bit(torusOf(0.17, 0.055, 12), of, { p: [0, 0.2, 0] }), 60).map((b) => at(b, { p: [0, 0.82, 0] })), bit(slab([[0.05, 0], [0.34, 0], [0.34, 0.12], [0.24, 0.12], [0.24, 0.2], [0.34, 0.2], [0.34, 0.34], [0.05, 0.34]], 0.1, 0.025), of, { p: [0, 0.02, 0] }), orb(light, [0, 0.82, 0], 0.1)],
  /** Two pans that never agree */
  scales: ({ of = S.brass, light = '#ffe08a', tip = 12 } = {}) => [bit(cyl(0.055, 0.075, 0.9, 7), of, { p: [0, 0.45, 0] }), at([bit(taper(1.0, 1.0, 0.07, 0.07, 0.08), of), ...[-1, 1].flatMap((s) => at([...[-1, 1].map((k) => bit(cyl(0.014, 0.014, 0.4, 4), of, { p: [k * 0.09, -0.2, 0], r: [0, 0, k * 26] })), bit(lathe([[0, -0.5], [0.16, -0.46], [0.22, -0.38], [0.18, -0.38]], 10), of)], { p: [s * 0.48, 0, 0], r: [0, 0, -tip] }))], { p: [0, 0.86, 0], r: [0, 0, tip] }), orb(light, [0, 1.02, 0], 0.12)],
  mushroom: ({ of = S.redhide, stem = S.ivory, spots = S.linen, light = '#a4ff8a' } = {}) => [bit(tube([[0, 0, 0], [0.05, 0.3, 0], [0, 0.62, 0]], (t) => 0.12 - 0.03 * Math.sin(t * 3), { steps: 7, sides: 8 }), stem), bit(lathe([[0.1, 0.52], [0.46, 0.5], [0.5, 0.58], [0.4, 0.8], [0.2, 0.96], [0, 1.0]], 14), of), ...fine(() => [[0.1, 0.86, 0.26], [-0.22, 0.78, 0.28], [0.32, 0.68, 0.22], [-0.02, 0.68, 0.44], [-0.36, 0.64, 0.2]].map((p) => bit(ico(0.06), spots, { p, s: [1, 0.7, 1] }))), orb(light, [0, 0.47, 0.16], 0.12), ...fine(() => around(8, () => bit(ico(0.035, 0), glow(light, 1.4), { p: [0.3, 0.5, 0] })))],
  /** A skull that has seen the way */
  skull: ({ of = S.bone, light = '#8affc8', horns } = {}) => [bit(cyl(0.09, 0.08, 0.3, 7), of, { p: [0, 0.12, 0] }), bit(ico(0.3), of, { p: [0, 0.6, 0], s: [0.95, 1, 1.05] }), bit(taper(0.36, 0.26, 0.26, 0.3, 0.24), of, { p: [0, 0.34, 0.08] }), ...[-1, 1].map((s) => bit(ico(0.095), S.ink, { p: [s * 0.12, 0.56, 0.24] })), bit(cone(0.05, 0.1, 3), S.ink, { p: [0, 0.42, 0.26] }), ...fine(() => [-2, -1, 0, 1, 2].map((i) => bit(box(0.045, 0.08, 0.03), S.ivory, { p: [i * 0.055, 0.23, 0.21] }))), orb(light, [-0.12, 0.56, 0.33], 0.05), bit(ico(0.05, 0), glow(light, 1.8), { p: [0.12, 0.56, 0.33] }), horns && both((s) => bit(tube([[s * 0.2, 0.74, 0], [s * 0.44, 0.86, 0], [s * 0.48, 1.12, 0]], (t) => 0.075 * (1 - t * 0.8), { steps: 7 }), horns))],
  /** A plain knob: for staffs whose shaft is the idea */
  knob: ({ of = S.brass, light = '#ffd98a', r = 0.2 } = {}) => [bit(lathe([[0.08, 0], [0.15, 0.05], [0.1, 0.12], [r * 0.8, 0.2]], 9), of), orb(light, [0, 0.2 + r, 0], r), ...around(3, () => bit(tube([[r * 0.7, 0.16, 0], [r * 1.12, 0.2 + r, 0], [r * 0.4, 0.22 + r * 2, 0]], 0.03, { steps: 8, sides: 5 }), of), 30)],
};

export const staff = ({ head, shaft = SHAFT.straight(), more }) => flat([head, shaft, more]);
