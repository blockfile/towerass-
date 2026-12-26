/**
 * Parts of lutes. The middle of the soundboard is the origin, the strings face +Z; a body reaches from about -0.62 to 0.5 and
 * is 0.95 wide. The neck stands on it, the head on the neck. In the hand the neck is as long as fingers need it.
 *
 *   lute({ body: BODY.pear({ wood: S.oak, face: S.honey }), neck: NECK.plain({ of: S.dark }), head: PEGBOX.scroll({ of: S.dark }) })
 */
import { at, bit, both, cord, fine, flat } from './bits.js';
import { bowl, box, cone, cyl, ico, isPicture, lathe, octa, path, slab, taper, torusOf, tube, twice } from './shapes.js';
import { S, glow } from './stuff.js';

const NECK_LONG = () => (isPicture() ? 0.56 : 1.05);
const joint = (o) => ({ joint: o });
const grown = (outline, k, y = 0) => outline.map(([x, v]) => [x * k, (v - y) * k + y]);

/**
 * Any outline becomes a body: { of its ribs, face, rim, depth, hole: [x, y, r] or null, light in the hole, bridge: y, top: where the
 * neck stands, flat: true for a box instead of a bowl, angular: true where the outline has real corners }.
 */
export function hollowed(outline, { wood = S.oak, face = S.honey, rim = S.brass, depth = 0.32, hole = [0, 0, 0.13], light, bridge = -0.4, top = 0.46, flat: boxy = false, angular = false, bar = S.dark, rose } = {}) {
  const small = grown(outline, 0.94, -0.06);
  return [
    boxy ? bit(slab(outline, depth, 0.05), wood, { p: [0, 0, -depth / 2 + 0.02] }) : bit(bowl(isPicture() ? outline : outline.filter((_, i) => outline.length < 13 || i % 2 === 0), depth), wood, { ao: 0.3, vary: 0.16 }),
    bit(slab(small, 0.07, 0.015), face, { p: [0, 0, 0.03], vary: 0.05, ao: 0.12 }),
    rim && bit(isPicture() && !angular ? tube(outline.map(([x, y]) => [x, y, 0.03]), 0.034, { closed: true, steps: 40, sides: 5 }) : slab(grown(outline, angular ? 1.05 : 1.02, -0.06), 0.06, 0.02), rim, { ao: 0, tag: 'trim' }),
    bar && bit(box(0.34, 0.07, 0.08), bar, { p: [0, bridge, 0.09] }),
    hole && [bit(cyl(hole[2], hole[2], 0.02, 14).rotateX(Math.PI / 2), S.ink, { p: [hole[0], hole[1], 0.067] }), bit(torusOf(hole[2] * 1.1, 0.032, 14), rose ?? rim ?? S.brass, { p: [hole[0], hole[1], 0.075] }), light && bit(octa(hole[2] * 0.6), glow(light, 1.5), { p: [hole[0], hole[1], 0.09] })],
    joint({ top, bridge }),
  ];
}
const curve = (points, n = 22) => { const g = new Array(n); const p = points; for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * (p.length - 1); const k = Math.min(p.length - 2, Math.floor(t)); const f = t - k; const [a, b, c, d] = [p[Math.max(0, k - 1)], p[k], p[k + 1], p[Math.min(p.length - 1, k + 2)]]; g[i] = [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)); } return g; };
/** Outline from its right half, corners rounded off. */
export const rounded = (half, n = 14) => twice(curve(half, isPicture() ? n : Math.round(n * 0.6)));

const make = (outline, own = {}) => (o = {}) => hollowed(typeof outline === 'function' ? outline(o) : outline, { ...own, ...o });
export const BODY = {
  pear: make(() => rounded([[0.03, -0.62], [0.27, -0.55], [0.43, -0.38], [0.47, -0.14], [0.4, 0.1], [0.24, 0.33], [0.1, 0.5]])),
  round: make(() => rounded([[0.03, -0.6], [0.32, -0.52], [0.52, -0.28], [0.55, -0.02], [0.46, 0.22], [0.28, 0.4], [0.1, 0.5]]), { hole: [0, 0.04, 0.15] }),
  /** Pointed at both ends */
  leaf: make(() => rounded([[0, -0.76], [0.18, -0.52], [0.38, -0.24], [0.42, 0.02], [0.32, 0.26], [0.16, 0.42], [0.08, 0.54]]), { hole: [0, -0.02, 0.11] }),
  /** A waist, like a small guitar */
  waist: make(() => rounded([[0.04, -0.62], [0.3, -0.6], [0.47, -0.42], [0.44, -0.18], [0.29, -0.02], [0.36, 0.18], [0.3, 0.38], [0.1, 0.5]], 18), { depth: 0.24, flat: true, hole: [0, -0.02, 0.12] }),
  /** Straight cuts, no two the same */
  shard: make([[0.1, 0.5], [0.3, 0.3], [0.52, 0.06], [0.36, -0.3], [0.06, -0.66], [-0.2, -0.5], [-0.5, -0.16], [-0.36, 0.2], [-0.1, 0.5]].reverse(), { angular: true, hole: [0, -0.02, 0.11] }),
  /** Three corners */
  kite: make([[0.08, 0.5], [0.6, -0.5], [0.52, -0.6], [-0.52, -0.6], [-0.6, -0.5], [-0.08, 0.5]].reverse(), { angular: true, depth: 0.22, flat: true, hole: [0, -0.16, 0.12], bridge: -0.44 }),
  /** A box that held something else before */
  box: make([[0.4, 0.4], [0.42, -0.56], [-0.42, -0.56], [-0.4, 0.4]].reverse(), { angular: true, depth: 0.3, flat: true, hole: [0, 0, 0.14], top: 0.4 }),
  /** Long and narrow like a boat */
  boat: make(() => rounded([[0.02, -0.78], [0.18, -0.64], [0.26, -0.4], [0.27, -0.1], [0.22, 0.2], [0.13, 0.42], [0.08, 0.52]]), { depth: 0.36, hole: null, bridge: -0.46 }),
  heart: make(() => rounded([[0.02, 0.36], [0.18, 0.46], [0.4, 0.42], [0.55, 0.2], [0.5, -0.08], [0.28, -0.4], [0.02, -0.7]].reverse(), 18), { hole: [0, 0.06, 0.13], top: 0.34, bridge: -0.36 }),
  /** Flat and quite round: a moon, a shield, a clock */
  disc: make(() => path(isPicture() ? 28 : 12, (t) => { const a = -Math.PI / 2 + t * Math.PI * 2 * (isPicture() ? 27 / 28 : 11 / 12); return [Math.cos(a) * 0.53, -0.08 + Math.sin(a) * 0.53]; }), { depth: 0.2, flat: true, hole: [0, -0.02, 0.1], top: 0.42 }),
  /** Horned shoulders */
  horned: make(() => rounded([[0.03, -0.6], [0.34, -0.54], [0.5, -0.32], [0.42, -0.08], [0.4, 0.1], [0.56, 0.36], [0.52, 0.44], [0.28, 0.26], [0.1, 0.34]], 20), { depth: 0.2, flat: true, hole: [0, -0.06, 0.12], top: 0.3 }),
  /** The shell of something that lived in it */
  shell: ({ plates = S.horn, ...o } = {}) => [hollowed(rounded([[0.03, -0.56], [0.32, -0.5], [0.5, -0.28], [0.52, 0], [0.42, 0.24], [0.2, 0.4]]), { wood: S.greenhide, face: S.linen, rim: plates, hole: [0, 0.02, 0.12], top: 0.36, ...o }), ...both((s) => [0, 1, 2, 3].map((i) => bit(taper(0.1, 0.26, 0.2, 0.08, 0.14), plates, { p: [s * Math.cos(-0.9 + i * 0.52) * 0.54, Math.sin(-0.9 + i * 0.52) * 0.5 - 0.06, -0.05], r: [0, 0, s * (-90 + ((-0.9 + i * 0.52) * 180) / Math.PI)] })))],
  /** No neck: two arms and a bar across, strings between them */
  lyre: ({ arms = S.gold, bowl: of = S.oak, face = S.honey, bar = S.gold, ...o } = {}) => [at(hollowed(rounded([[0.03, -0.62], [0.3, -0.56], [0.44, -0.36], [0.4, -0.16], [0.2, -0.06], [0.03, -0.05]]), { wood: of, face, rim: bar, hole: [0, -0.24, 0.1], bar: null, ...o }), {}).filter((b) => !b.joint), ...both((s) => bit(tube([[s * 0.3, -0.24, 0], [s * 0.5, 0.1, 0], [s * 0.46, 0.46, 0], [s * 0.34, 0.78, 0], [s * 0.44, 1.08, 0]], (t) => 0.085 * (1 - t * 0.5), { steps: 16, sides: 7 }), arms)), bit(cyl(0.05, 0.05, 1.0, 8).rotateZ(Math.PI / 2), bar, { p: [0, 0.82, 0] }), ...[-1, 1].map((s) => bit(ico(0.08), bar, { p: [s * 0.52, 0.82, 0] })), bit(box(0.36, 0.06, 0.08), bar, { p: [0, -0.4, 0.09] }), joint({ strings: [-0.4, 0.82, 0.1, 0.17] })],
  /** A leaning neck, a pillar, strings that get shorter */
  harp: ({ of = S.oak, pillar = of, knob = S.gold } = {}) => [bit(tube([[-0.3, -0.7, 0], [0.1, -0.2, 0], [0.42, 0.5, 0], [0.5, 0.86, 0]], (t) => 0.13 - t * 0.03, { steps: 10, sides: 6 }), of), bit(tube([[0.5, 0.84, 0], [0.22, 0.72, 0], [-0.06, 0.92, 0], [-0.36, 0.8, 0], [-0.5, 0.56, 0]], (t) => 0.1 - 0.03 * Math.sin(t * 3), { steps: 14, sides: 6 }), of), bit(tube([[-0.48, 0.62, 0], [-0.56, 0.1, 0], [-0.44, -0.4, 0], [-0.28, -0.74, 0]], 0.075, { steps: 10, sides: 7 }), pillar), bit(ico(0.13), knob, { p: [0.52, 0.9, 0] }), bit(taper(0.3, 0.42, 0.12, 0.26, 0.34), of, { p: [-0.26, -0.78, 0] }), joint({ harp: [[-0.38, -0.4, 0.7], [-0.25, -0.42, 0.76], [-0.11, -0.28, 0.82], [0.03, -0.12, 0.78], [0.17, 0.08, 0.72], [0.29, 0.3, 0.72]] })],
};

/** A neck stands on y = 0; \`long\` it is as long as the hand or the picture wants it. */
const frets = (of, w = 0.17) => [0.14, 0.36, 0.56, 0.74].map((k) => bit(box(w, 0.028, 0.15), of, { p: [0, NECK_LONG() * k, 0] }));
export const NECK = {
  plain: ({ of = S.dark, fret = S.brass, wide = 0.15 } = {}) => [bit(taper(wide * 0.86, wide * 1.12, NECK_LONG() + 0.08, 0.1, 0.13), of, { p: [0, NECK_LONG() / 2, 0] }), fret && frets(fret, wide * 1.12)],
  /** Round as a branch */
  branch: ({ of = S.bark, twig = S.leaf } = {}) => [bit(tube([[0, -0.06, 0], [0.02, NECK_LONG() * 0.5, 0], [0, NECK_LONG() + 0.04, 0]], (t) => 0.075 - t * 0.012, { steps: 6, sides: 7 }), of), twig && bit(slab([[0, 0], [0.1, 0.12], [0, 0.32], [-0.1, 0.12]], 0.03, 0.01), twig, { p: [0.05, NECK_LONG() * 0.6, 0], r: [0, 0, -52] })],
  /** Bound with gut or cloth instead of frets */
  bound: ({ of = S.oak, wound = S.linen } = {}) => [bit(cyl(0.065, 0.08, NECK_LONG() + 0.08, 8), of, { p: [0, NECK_LONG() / 2, 0] }), ...[0.14, 0.36, 0.56, 0.74].map((k) => cord(0.08, NECK_LONG() * k - 0.03, NECK_LONG() * k + 0.03, isPicture() ? 2 : 1, wound, 0.02).slice(0, isPicture() ? 2 : 1))],
  bone: ({ of = S.bone } = {}) => [bit(lathe([[0.09, -0.04], [0.065, NECK_LONG() * 0.3], [0.06, NECK_LONG() * 0.7], [0.1, NECK_LONG()]], 8), of), fine(() => [0.3, 0.5, 0.7].map((k) => bit(torusOf(0.075, 0.016, 8).rotateX(Math.PI / 2), S.redhide, { p: [0, NECK_LONG() * k, 0] })))],
};
const pegs = (of, z = -0.1, y0 = 0.08, step = 0.1, w = 0.12) => [-1, 1].flatMap((s) => [0, 1, 2].slice(0, isPicture() ? 3 : 2).map((i) => bit(taper(0.09, 0.035, 0.15, 0.05, 0.04), of, { p: [s * w, y0 + i * step, z - i * 0.03], r: [0, 0, -s * 90] })));
/** The head stands on the end of the neck, y = 0. */
export const PEGBOX = {
  /** Bent back, as lutes have it */
  bent: ({ of = S.dark, peg = S.brass } = {}) => [at([bit(taper(0.15, 0.14, 0.44, 0.09, 0.11), of, { p: [0, 0.2, 0] }), pegs(peg, 0)], { p: [0, 0, -0.02], r: [-50, 0, 0] }), bit(octa(0.09), peg, { p: [0, 0.3, -0.36] })],
  scroll: ({ of = S.dark, peg = S.ivory } = {}) => [bit(taper(0.13, 0.15, 0.3, 0.1, 0.12), of, { p: [0, 0.14, -0.02] }), pegs(peg, 0, 0.06, 0.09), bit(tube(path(16, (t) => { const a = Math.PI * 1.5 - t * 8.2; const r = 0.15 * (1 - t * 0.72); return [-0.02 + Math.cos(a) * r * 1.1, 0.4 + Math.sin(a) * r, 0]; }), 0.05, { steps: 26, sides: 6 }), of)],
  /** Flat and broad with pegs in its face */
  paddle: ({ of = S.oak, peg = S.brass } = {}) => [bit(slab(twice([[0, 0.5], [0.12, 0.46], [0.19, 0.38], [0.15, 0.06], [0.07, -0.02]]), 0.09, 0.025), of, { p: [0, 0, -0.02], r: [-14, 0, 0] }), ...[-1, 1].flatMap((s) => [0, 1].map((i) => bit(ico(0.05), peg, { p: [s * 0.08, 0.14 + i * 0.16, 0.05 - i * 0.04] })))],
  /** Two horns */
  fork: ({ of = S.horn, peg = S.brass } = {}) => [...both((s) => bit(tube([[0, -0.02, 0], [s * 0.12, 0.14, 0], [s * 0.26, 0.26, 0], [s * 0.22, 0.52, 0]], (t) => 0.075 * (1 - t * 0.75), { steps: 9, sides: 6 }), of)), bit(cyl(0.025, 0.025, 0.42, 6).rotateZ(Math.PI / 2), peg, { p: [0, 0.2, 0.03] })],
  spear: ({ of = S.steel, peg = S.brass } = {}) => [bit(slab(twice([[0, 0.58], [0.15, 0.22], [0.06, 0.04]]), 0.09, 0.035), of), pegs(peg, 0, 0.04, 0.07, 0.1)],
  /** A small head: bird, horse or snake, looking ahead */
  beak: ({ of = S.oak, eye = '#ffd98a', bill = S.brass } = {}) => [bit(tube([[0, -0.03, 0], [0, 0.16, -0.05], [0, 0.32, 0.02]], (t) => 0.085 + t * 0.03, { steps: 6, sides: 7 }), of), bit(cone(0.09, 0.3, 5), bill, { p: [-0.18, 0.34, 0.04], r: [0, 0, 100] }), ...[-1, 1].map((s) => bit(ico(0.032, 0), glow(eye, 1.5), { p: [-0.05, 0.37, 0.02 + s * 0.1] })), pegs(bill, -0.03, 0.02, 0.08, 0.12)],
  leafy: ({ of = S.leaf, stem = S.bark } = {}) => [bit(cyl(0.05, 0.06, 0.14, 7), stem, { p: [0, 0.04, 0] }), ...[[-34, 1], [36, 0.94], [2, 0.8]].map(([r, k], i) => bit(slab([[0, 0], [0.15, 0.2], [0, 0.52], [-0.15, 0.2]], 0.04, 0.015), of, { p: [0, 0.08, i * 0.03 - 0.03], r: [-10, 0, r], s: k }))],
  /** A crown, a ring, a wheel: something round */
  hoop: ({ of = S.gold, inside } = {}) => [bit(torusOf(0.18, 0.05, 14), of, { p: [0, 0.2, 0] }), inside && bit(ico(0.1), inside, { p: [0, 0.2, 0] }), pegs(of, 0, 0.02, 0.001, 0.12).filter((_, i) => i % 3 === 0)],
};

/** Strings from the bridge to the end of the neck, or where the body says. */
function strung(j, light, n) {
  const w = isPicture() ? 0.014 : 0.018;
  const line = (x0, y0, x1, y1, z) => bit(box(w, Math.hypot(x1 - x0, y1 - y0), 0.012), glow(light, 0.95), { p: [(x0 + x1) / 2, (y0 + y1) / 2, z], r: [0, 0, (Math.atan2(x0 - x1, y1 - y0) * 180) / Math.PI], tag: 'strings' });
  if (j.harp) return j.harp.map(([x, a, b]) => line(x, a, x + 0.02, b, 0));
  const [from, to, z, wide] = j.strings ?? [j.bridge, j.top + NECK_LONG(), 0.125, 0.055];
  return Array.from({ length: n }, (_, i) => { const k = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; return line(k * wide * 1.3, from, k * wide, to, z); });
}
export function lute({ body, neck = NECK.plain(), head = PEGBOX.bent(), strings = 3, string = '#fff0cc', more }) {
  const parts = flat(body);
  const { joint: j } = parts.find((b) => b.joint);
  const bits = parts.filter((b) => !b.joint);
  const own = j.harp || j.strings;
  return flat([bits, !own && at(neck, { p: [0, j.top, 0] }), !own && at(head, { p: [0, j.top + NECK_LONG(), 0] }), strung(j, string, isPicture() ? strings : strings + 1), more]);
}
