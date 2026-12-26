/**
 * Parts of maces. The handle runs from y = -1.08 to 0.02, the hand closes at -0.54. A head stands on y = 0 and is about 1 high.
 *
 *   mace({ head: MACE.flanged({ of: S.steel }), handle: HANDLE.cord({ of: S.hide }) })
 */
import { around, at, bit, clock, cord, fine, flat, links, rough } from './bits.js';
import { box, cone, count, cyl, dodeca, ico, isPicture, lathe, slab, taper, torusOf, tube } from './shapes.js';
import { S, glow } from './stuff.js';

/** A handle is thinner in the hand than under a head that fills the picture. */
const R = (r) => (isPicture() ? r : r * 0.62);
const foot = (of, y = -1.0) => bit(lathe([[0.03, -0.1], [0.12, -0.07], [0.17, 0.02], [0.12, 0.12], [0.09, 0.14]].map(([r, q]) => [R(r) * 1.1, q]), 8), of, { p: [0, y, 0] });
const collar = (of, r = 0.15) => bit(lathe([[R(0.1), -0.12], [R(r), -0.09], [R(r * 1.2), 0], [R(r), 0.05]], 8), of, { p: [0, -0.02, 0], tag: 'trim' });

export const HANDLE = {
  cord: ({ of = S.leather, wound = S.tan, fit = S.brass } = {}) => [bit(cyl(R(0.115), R(0.105), 1.0, 8), of, { p: [0, -0.5, 0] }), cord(R(0.118), -0.86, -0.26, 5, wound, R(0.045)), foot(fit), collar(fit)],
  wood: ({ of = S.oak, fit = S.iron } = {}) => [bit(lathe([[0.09, -1.08], [0.13, -1.02], [0.1, -0.88], [0.12, -0.5], [0.09, -0.12], [0.1, 0.04]].map(([r, y]) => [R(r), y]), 9), of), fit && collar(fit)],
  /** A branch with its bark on */
  branch: ({ of = S.bark } = {}) => [bit(tube([[0.02, -1.1, 0], [-0.03, -0.7, 0], [0.03, -0.3, 0], [0, 0.06, 0]], (t) => R(0.115 + 0.02 * Math.sin(t * 17)), { steps: 12, sides: 7 }), of), bit(cyl(R(0.14), R(0.14), 0.07, 8), S.brass, { p: [0, -0.1, 0], tag: 'trim' })],
  iron: ({ of = S.iron, ring = true } = {}) => [bit(cyl(R(0.085), R(0.09), 1.0, 6), of, { p: [0, -0.48, 0] }), cord(R(0.095), -0.84, -0.3, 6, S.hide, R(0.045)), ring ? bit(torusOf(R(0.15), R(0.045), 10), of, { p: [0, -1.1, 0] }) : foot(of), collar(of, 0.13)],
  bone: ({ of = S.bone } = {}) => [bit(cyl(R(0.09), R(0.1), 0.95, 8), of, { p: [0, -0.5, 0] }), ...[-1, 1].map((s) => bit(ico(R(0.12)), of, { p: [s * R(0.085), -1.02, 0] })), cord(R(0.1), -0.4, -0.16, 3, S.redhide, R(0.04)), collar(S.copper, 0.13)],
  rope: ({ of = S.linen, fit = S.dark } = {}) => [bit(cyl(R(0.1), R(0.1), 1.0, 8), fit, { p: [0, -0.5, 0] }), cord(R(0.105), -0.94, -0.1, 11, of, R(0.05)), bit(ico(R(0.15)), of, { p: [0, -1.06, 0] }), bit(cyl(R(0.14), R(0.14), 0.06, 8), S.brass, { p: [0, -0.04, 0], tag: 'trim' })],
  gold: ({ of = S.gold, wound = S.redhide } = {}) => [bit(lathe([[0.02, -1.14], [0.12, -1.06], [0.15, -0.98], [0.07, -0.88], [0.11, -0.8], [0.09, -0.5], [0.11, -0.22], [0.16, -0.14], [0.1, -0.06], [0.14, 0.03]].map(([r, y]) => [R(r), y]), 9), of), cord(R(0.105), -0.76, -0.28, 5, wound, R(0.045)), bit(cyl(R(0.15), R(0.15), 0.06, 8), of, { p: [0, -0.14, 0], tag: 'trim' })],
};

const spike = (h, w, of) => bit(cone(w, h, 5), of, { p: [0, h / 2, 0] });
/** Directions spread evenly over a ball, as [turn, tilt] in degrees. */
const spread = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n; return [(i * 137.5) % 360, (Math.acos(y) * 180) / Math.PI]; });
const onBall = (n, r, make) => spread(n).filter(([, tilt]) => tilt < 150).map(([turn, tilt]) => at(at(at(make(), { p: [0, r, 0] }), { r: [0, 0, -tilt] }), { r: [0, turn, 0] }));

export const MACE = {
  /** Ball and thorns */
  star: ({ of = S.iron, thorn = S.steel, r = 0.36, n = 16, long = 0.26 } = {}) => at([bit(ico(r), of), onBall(count(n, 9), r * 0.92, () => spike(long, 0.085, thorn))], { p: [0, r + 0.02, 0] }),
  /** Six blades round a core */
  flanged: ({ of = S.steel, core = S.iron, n = 6, r = 0.42, high = 0.86 } = {}) => [bit(lathe([[0.1, 0], [0.15, high * 0.5], [0.1, high], [0, high + 0.12]], 8), core), ...around(n, () => bit(slab([[0.08, 0.04], [r * 0.6, 0.12], [r, high * 0.5], [r * 0.66, high * 0.82], [0.08, high * 0.98]], 0.075, 0.03), of), 12)],
  /** Block hammer */
  hammer: ({ of = S.steel, band = S.brass, wide = 0.56, high = 0.44 } = {}) => [bit(box(wide * 0.8, high * 0.8, high * 0.8), of, { p: [0, 0.36, 0] }), ...[-1, 1].map((s) => bit(taper(high, high * 0.8, wide * 0.36, high, high * 0.8), of, { p: [s * wide * 0.56, 0.36, 0], r: [0, 0, -s * 90] })), ...[-1, 1].map((s) => bit(box(0.07, high * 0.92, high * 0.92), band, { p: [s * wide * 0.28, 0.36, 0] })), bit(taper(0.12, 0.24, 0.16, 0.12, 0.24), band, { p: [0, 0.36 + high * 0.48, 0] })],
  /** A hammer on one side, a beak on the other */
  beaked: ({ of = S.steel, fit = S.brass } = {}) => [bit(box(0.3, 0.32, 0.3), fit, { p: [0, 0.32, 0] }), bit(taper(0.4, 0.26, 0.34, 0.4, 0.26), of, { p: [-0.32, 0.32, 0], r: [0, 0, 90] }), bit(tube([[0.12, 0.34, 0], [0.4, 0.38, 0], [0.62, 0.16, 0]], (t) => 0.15 * (1 - t * 0.94), { steps: 8, sides: 6 }), of), bit(cone(0.09, 0.4, 5), of, { p: [0, 0.68, 0] })],
  /** Barrel gavel with two rings */
  gavel: ({ of = S.redwood, ring = S.gold, r = 0.24, long = 0.8 } = {}) => at([bit(cyl(r, r, long, 12), of), ...[-1, 1].map((s) => [bit(cyl(r * 1.16, r * 1.16, 0.13, 12), of, { p: [0, s * long * 0.46, 0] }), bit(cyl(r * 1.1, r * 1.1, 0.055, 12), ring, { p: [0, s * long * 0.32, 0] })])], { p: [0, r + 0.02, 0], r: [0, 0, 90] }),
  /** A root that never learnt to be anything else */
  club: ({ of = S.bark, knots = 4, seed = 1 } = {}) => rough([bit(tube([[0, -0.1, 0], [0.03, 0.26, 0], [-0.03, 0.62, 0], [0.03, 0.98, 0]], (t) => 0.12 + 0.22 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.08)) ** 1.6, { steps: 14, sides: 9 }), of), ...Array.from({ length: knots }, (_, i) => bit(ico(0.12), of, { p: [Math.cos(i * 2.4 + seed) * 0.26, 0.42 + i * 0.13, Math.sin(i * 2.4 + seed) * 0.26] }))], 0.02, seed),
  bell: ({ of = S.brass, clapper = S.iron } = {}) => [bit(lathe([[0.1, 0], [0.24, 0.06], [0.28, 0.4], [0.36, 0.66], [0.48, 0.82], [0.44, 0.86], [0.3, 0.7]], 14), of), bit(torusOf(0.35, 0.03, 14).rotateX(Math.PI / 2), of, { p: [0, 0.62, 0] }), bit(ico(0.13), clapper, { p: [0, 0.86, 0] })],
  /** Smoke and embers behind bars */
  censer: ({ of = S.brass, light = '#ff9a34', r = 0.34 } = {}) => [bit(lathe([[0.08, 0], [r * 0.8, 0.12], [r, 0.3], [r * 0.96, 0.34]], 10), of), ...around(count(8, 5), () => bit(tube([[r * 0.96, 0.32, 0], [r * 1.0, 0.5, 0], [r * 0.6, 0.74, 0]], 0.036, { steps: 5, sides: 5 }), of)), bit(lathe([[r * 0.66, 0.7], [r * 0.7, 0.76], [r * 0.34, 0.9], [0.05, 0.94], [0.05, 1.04], [0, 1.08]], 10), of), bit(ico(r * 0.66), glow(light, 1.5, 0.1), { p: [0, 0.44, 0] })],
  /** Cut like a die with too many sides */
  facet: ({ of = S.slate, r = 0.42, vein } = {}) => [bit(dodeca(r), of, { p: [0, r, 0], r: [10, 20, 0], vary: 0.16 }), vein && fine(() => around(5, (i) => bit(box(0.03, 0.34, 0.03), vein, { p: [r * 0.8, r + (i % 2 ? 0.1 : -0.06), 0], r: [0, 0, i * 40] })))],
  /** Somebody's last argument, closed */
  fist: ({ of = S.steel, cuff = S.brass } = {}) => [bit(lathe([[0.12, 0], [0.24, 0.04], [0.22, 0.2]], 8), cuff), bit(taper(0.52, 0.42, 0.4, 0.34, 0.3), of, { p: [0, 0.42, 0] }), ...[-1.5, -0.5, 0.5, 1.5].map((i) => [bit(box(0.13, 0.2, 0.2), of, { p: [i * 0.135, 0.68, 0.02], r: [8, 0, 0] }), bit(box(0.125, 0.26, 0.13), of, { p: [i * 0.135, 0.52, 0.2], r: [-6, 0, 0] })]), bit(taper(0.14, 0.16, 0.34, 0.15, 0.16), of, { p: [0.12, 0.38, 0.27], r: [0, 0, 70] })],
  anvil: ({ of = S.iron } = {}) => [bit(slab([[-0.24, 0.02], [0.24, 0.02], [0.2, 0.14], [0.12, 0.24], [0.16, 0.4], [0.62, 0.5], [0.34, 0.66], [-0.4, 0.66], [-0.4, 0.44], [-0.14, 0.38], [-0.12, 0.24], [-0.2, 0.14]], 0.34, 0.05), of)],
  skull: ({ of = S.bone, light, crown } = {}) => at([bit(ico(0.36), of, { p: [0, 0.62, 0], s: [0.95, 0.96, 1.06] }), bit(taper(0.46, 0.34, 0.32, 0.38, 0.3), of, { p: [0, 0.28, 0.08] }), ...[-1, 1].map((s) => [bit(ico(0.12), S.ink, { p: [s * 0.15, 0.56, 0.28] }), light && bit(ico(0.055, 0), glow(light, 1.8), { p: [s * 0.15, 0.56, 0.4] })]), bit(cone(0.06, 0.13, 3), S.ink, { p: [0, 0.4, 0.31] }), ...fine(() => [-2, -1, 0, 1, 2].map((i) => bit(box(0.06, 0.1, 0.04), S.ivory, { p: [i * 0.07, 0.15, 0.27] }))), crown], {}),
  /** Scales of a bud, closed */
  bud: ({ of = S.bronze, tip = S.gold, rows = 4 } = {}) => [...Array.from({ length: rows }, (_, i) => around(count(7, 5), () => bit(slab([[-0.13, 0], [0.13, 0], [0.12, 0.16], [0, 0.3], [-0.12, 0.16]], 0.05, 0.02), of, { p: [0, 0.02 + i * 0.2, 0.12 + 0.2 * Math.sin((Math.PI * (i + 0.8)) / (rows + 0.4))], r: [22 - i * 15, 0, 0] }), i * 26)), bit(lathe([[0.1, 0], [0.24, 0.3], [0.2, 0.7], [0, 0.98]], 8), of), bit(cone(0.08, 0.2, 6), tip, { p: [0, 1.0, 0] })],
  /** A cog that has left its clock */
  gear: ({ of = S.brass, hub = S.iron, teeth = 9, r = 0.4 } = {}) => at([...clock(teeth, () => bit(taper(0.11, 0.17, 0.16, 0.2, 0.22), of, { p: [0, r * 1.06, 0] })), bit(torusOf(r * 0.84, 0.13, 18), of), bit(cyl(0.16, 0.16, 0.3, 8).rotateX(Math.PI / 2), hub), ...clock(4, () => bit(box(0.1, r * 0.8, 0.12), of, { p: [0, r * 0.4, 0] }), 20)], { p: [0, r * 1.1 + 0.02, 0] }),
  /** Ice, glass or ore broken from one piece */
  crystal: ({ of = S.amethyst, base = S.iron, n = 7 } = {}) => { const shard = (h, w) => lathe([[w * 0.7, 0], [w, h * 0.25], [w * 0.8, h * 0.7], [0, h]], 6); return [bit(lathe([[0.1, 0], [0.24, 0.08], [0.18, 0.18]], 8), base), bit(shard(0.98, 0.2), of, { p: [0, 0.08, 0], vary: 0.18 }), ...around(n, (i) => bit(shard(0.46 + (i % 3) * 0.12, 0.12), of, { p: [0.08, 0.1, 0], r: [0, 0, -38 - (i % 2) * 20], ao: 0, vary: 0.18 }))]; },
  drum: ({ of = S.redwood, skin = S.linen, cordage = S.tan, r = 0.34, high = 0.62 } = {}) => at([bit(cyl(r, r, high, 14), of), ...[-1, 1].map((s) => [bit(cyl(r * 1.04, r * 1.04, 0.06, 14), skin, { p: [0, s * high * 0.5, 0] }), bit(torusOf(r * 1.05, 0.035, 14).rotateX(Math.PI / 2), cordage, { p: [0, s * high * 0.42, 0] })]), ...fine(() => around(8, (i) => bit(cyl(0.018, 0.018, high * 0.86, 4), cordage, { p: [r * 1.03, 0, 0], r: [i % 2 ? 22 : -22, 0, 0] })))], { p: [0, r + 0.02, 0], r: [0, 30, 90] }),
  /** It swings, and nobody knows where to */
  flail: ({ of = S.iron, chain = S.steel, thorn = S.steel, r = 0.27, n = 12 } = {}) => [bit(lathe([[0.1, 0], [0.13, 0.06], [0.06, 0.12]], 8), of), links([[0, 0.1, 0], [0.06, 0.42, 0], [0.3, 0.6, 0], [0.52, 0.42, 0]], chain, { link: 0.13, thick: 0.034 }), at([bit(ico(r), of), onBall(count(n, 7), r * 0.92, () => spike(0.18, 0.07, thorn))], { p: [0.6, 0.12, 0] })],
  /** A face carved into the end of a post */
  totem: ({ of = S.oak, paint = S.red, eye = S.ivory } = {}) => [bit(taper(0.5, 0.4, 0.94, 0.42, 0.36), of, { p: [0, 0.48, 0] }), bit(slab([[-0.3, 0.1], [0, 0], [0.3, 0.1], [0.3, 0.2], [0, 0.12], [-0.3, 0.2]], 0.1, 0.03), of, { p: [0, 0.6, 0.23] }), ...[-1, 1].map((s) => [bit(ico(0.08), eye, { p: [s * 0.12, 0.6, 0.2] }), bit(slab([[0, 0], [s * 0.3, 0.12], [s * 0.26, 0.34], [0, 0.26]], 0.08, 0.025), paint, { p: [s * 0.22, 0.56, 0] })]), bit(taper(0.09, 0.14, 0.24, 0.12, 0.2), of, { p: [0, 0.46, 0.25] }), bit(box(0.3, 0.09, 0.1), S.ink, { p: [0, 0.2, 0.17] }), ...fine(() => [-1, 0, 1].map((i) => bit(box(0.06, 0.08, 0.05), eye, { p: [i * 0.09, 0.22, 0.22] })))],
  /** Long spines all over: sea urchin, chestnut, thistle */
  urchin: ({ of = S.violet, spine = of, r = 0.24, n = 34, long = 0.34 } = {}) => at([bit(ico(r), of), onBall(count(n, 16), r * 0.9, () => bit(cone(0.035, long, 4), spine, { p: [0, long / 2, 0] }))], { p: [0, r + long * 0.5, 0] }),
};

export const mace = ({ head, handle = HANDLE.cord(), more }) => flat([head, handle, more]);
