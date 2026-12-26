/** Weaver’s Hollow: everything here was spun, tied or left hanging. */
import * as THREE from 'three';
import { around, at, bit, both, fine, lampAt, rough } from '../../src/three/forge/bits.js';
import { look, pair } from '../../src/three/forge/frame.js';
import { circle, cone, cyl, ico, lathe, loft, oval, path, seeded, slab, torusOf, tube } from '../../src/three/forge/shapes.js';
import { S, dyed, glow, stuff } from '../../src/three/forge/stuff.js';
import { onBody, wrapped } from '../parts/armor.js';
import { palm } from '../parts/gloves.js';
import { hoop } from '../parts/rings.js';

const FUZZ = stuff('fur', '#c08a3c', '#fff0b0');
const ROSE = stuff('cloth', '#8c1c50', '#ff86ac', { o: { inner: '#ff70a0', innerPower: 0.12 } });
const CREAM = stuff('cloth', '#d8a450', '#fff2b4', { o: { inner: '#ffe08a', innerPower: 0.12 } });
const ROOT = stuff('bark', '#6a2c1c', '#d88a58');
const OAKLEAF = stuff('gold', '#5a6a1c', '#d8dc6c');

export default {
  // Moths ate every coat in the hollow. In the end they were sorry, and one of them was large enough: two wings over the shoulders,
  // two for tails, its fur for a collar.
  'f6.armor': () => {
    // An outline three times: dark edge, rose, cream, and an eye that looks at whoever attacks.
    const wing = (points, middle, eye) => {
      const inner = (k) => points.map(([x, y]) => [middle[0] + (x - middle[0]) * k, middle[1] + (y - middle[1]) * k]);
      return [
        bit(slab(points, 0.06, 0.025), ROSE, { vary: 0.14 }),
        bit(slab(inner(0.74), 0.06, 0.02), CREAM, { p: [0, 0, 0.03], vary: 0.12 }),
        at([bit(slab(circle(0.15, 14), 0.05, 0.015), S.plum), bit(slab(circle(0.1, 12), 0.05, 0.015), S.amber, { p: [0.0, 0, 0.03] }), bit(slab(circle(0.055, 10), 0.05, 0.015), S.ink, { p: [0, 0, 0.055] }), bit(ico(0.026), S.diamond, { p: [-0.02, 0.025, 0.085] })], { p: [eye[0], eye[1], 0.06], s: eye[2] }),
      ];
    };
    const feeler = () => bit(tube([[0.07, 0, 0], [0.16, 0.22, 0.02], [0.34, 0.38, 0.03], [0.5, 0.36, 0.03]], (t) => 0.032 - 0.016 * t, { steps: 10, sides: 5 }), S.redwood);
    const comb = () => path(8, (t) => [0.1 + t * 0.37, 0.12 + 0.27 * Math.sin(t * 2)]).map(([x, y], i) => bit(slab([[-0.022, 0], [0.022, 0], [0.012, 0.15], [-0.012, 0.15]], 0.025, 0.006), S.redwood, { p: [x, y, 0.02], r: [0, 0, 24 - i * 10] }));
    return [
      // Its body: velvet in soft bands, open down the front like any coat
      [[0.62, 0.2], [0.24, -0.14], [-0.1, -0.48], [-0.44, -0.84]].map(([top, low], i) => wrapped([[top, 0.01], [top - 0.08, 0.06], [(top + low) / 2, 0.075], [low, 0.03]], FUZZ, { low: i % 2 ? '#e8a04c' : '#f0c878', tip: i % 2 ? '#ffd48c' : '#fff6d0', vary: 0.08, ao: 0 })),
      both(() => bit(tube([0.62, 0.3, -0.1, -0.5, -0.86].map((y) => onBody(y, 0.09 + 0.1 * Math.max(0, -y - 0.1), 0.1)), 0.045, { steps: 16, sides: 6 }), ROSE)),
      [0.34, 0.1, -0.14, -0.38].map((y) => bit(ico(0.06, 1), S.gold, { p: onBody(y, 0, 0.13), s: [1, 1, 0.6] })),
      bit(lathe([[0.25, 0.66], [0.2, 0.6], [0, 0.5]], 18).scale(1, 1, 0.68), S.ink),
      both(() => [
        // Lower wings: the tails of the coat
        at(wing([[-0.04, 0.12], [0.3, 0.16], [0.56, -0.02], [0.66, -0.34], [0.56, -0.62], [0.44, -0.6], [0.4, -0.98], [0.2, -0.94], [0.04, -0.52]], [0.32, -0.3], [0.36, -0.36, 0.95]), { p: [0.2, -0.26, 0.36], r: [4, 24, 6] }),
        // Upper wings: they lie over the shoulders and end in a point.
        at(wing([[-0.02, 0.02], [0.24, 0.24], [0.62, 0.28], [1.02, 0.06], [0.98, -0.16], [0.84, -0.26], [0.72, -0.5], [0.4, -0.62], [0.14, -0.42]], [0.48, -0.12], [0.6, -0.1, 1.25]), { p: [0.18, 0.42, 0.4], r: [2, 26, -10] }),
        at([feeler(), comb()], { p: [0.03, 0.66, 0.2], r: [0, 8, 0], s: 1.15 }),
      ]),
      // The collar
      [[0.3, 0.6, 0.36, 26, 118], [0.24, 0.66, 0.28, 20, 86]].map(([r, y, long, n, down], k) => around(n, () => bit(cone(0.085, long, 6), FUZZ, { p: [0, 0, r + long * 0.32], r: [down, 0, 0], low: '#d8b070', tip: '#fffdf0', ao: 0 }), k * 7).map((b) => at(b, { p: [0, y, 0.02], s: [1, 1, 0.86] }))),
      look({ turn: [4, -14, 0] }),
    ];
  },

  // They stood by the door a summer too long. Now they hold on to the ground, and the ground to them.
  'fo2.boots': () => {
    const root = (points, r = 0.06) => bit(tube(points, (t) => r * (1 - t) ** 0.6 + 0.012, { steps: 12, sides: 6 }), ROOT, { ao: 0, vary: 0.18 });
    const clog = (seed) => {
      const rand = seeded(seed);
      return [
        // Cut from one block, its toe turned up
        bit(loft([[-0.27, 0.1, 0.12, 0.2], [-0.2, 0.17, 0.2, 0.22], [0, 0.21, 0.25, 0.25], [0.22, 0.225, 0.24, 0.23], [0.44, 0.215, 0.2, 0.2], [0.64, 0.16, 0.15, 0.22], [0.82, 0.09, 0.1, 0.33], [0.92, 0.025, 0.03, 0.47]].map(([z, w, h, y]) => oval(w, h, 14, 0.85).map(([x, , v]) => [x, y + v, z]))), dyed(S.honey, '#c86a10', '#ffd05a')),
        bit(cyl(0.15, 0.15, 0.03, 16), S.ink, { p: [0, 0.475, -0.02], s: [1, 1, 1.35] }), bit(torusOf(0.155, 0.04, 20).rotateX(Math.PI / 2), S.honey, { p: [0, 0.475, -0.02], s: [1, 1, 1.35], low: '#ffc04a', tip: '#ffe9a0' }),
        // Somebody painted a tulip on each, for Sundays.
        at([bit(slab([[0, -0.14], [0.11, -0.04], [0.13, 0.12], [0.05, 0.05], [0, 0.14], [-0.05, 0.05], [-0.13, 0.12], [-0.11, -0.04]], 0.05, 0.015), S.red, { low: '#c01838', tip: '#ff5a6a' }), both(() => bit(slab([[0, -0.2], [0.1, -0.1], [0.17, -0.12], [0.08, -0.24]], 0.04, 0.01), S.leaf))], { p: [0.21, 0.24, 0.5], r: [-8, 74, 0], s: 0.85 }),
        // A pot’s worth of roots in the shape of the sole, and lower
        ...Array.from({ length: 5 }, (_, i) => bit(tube(path(12, (t) => { const a = t * Math.PI * 2 * (11 / 12) + i; const k = 1 - i * 0.09; return [Math.sin(a) * 0.21 * k, -0.06 - i * 0.07 + 0.035 * Math.sin(a * 3 + i * 2), 0.2 + Math.cos(a) * 0.45 * k]; }), 0.062, { closed: true, steps: 26, sides: 6 }), ROOT, { ao: 0, vary: 0.22 })),
        // Their ends, torn out of the ground
        ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.3; const [x, z] = [Math.sin(a) * 0.17, 0.2 + Math.cos(a) * 0.36]; const [u, w] = [rand() * 0.3 - 0.15, 0.46 + rand() * 0.18]; return root([[x, -0.24, z], [x * 1.35, -0.34, z + u * 0.3], [x * 1.2 + u * 0.8, -w, z + u], [x * 1.7 + u * 1.6, -w - 0.08, z + u * 1.6]], 0.07); }),
        root([[0, -0.16, 0.6], [0.02, -0.14, 0.82], [0, -0.32, 0.96], [0.06, -0.34, 1.12]], 0.07),
        // One has climbed over the instep and tied itself.
        root([[0.2, -0.08, 0.36], [0.26, 0.18, 0.3], [0.15, 0.44, 0.26], [-0.06, 0.47, 0.27], [-0.25, 0.22, 0.34], [-0.21, -0.04, 0.42]], 0.075), root([[0.02, 0.45, 0.27], [0.12, 0.6, 0.3], [0.28, 0.62, 0.36]], 0.055),
      ];
    };
    return pair(clog(4), clog(9), { pose: [{ p: [-0.36, 0, 0.34], r: [20, -64, 0] }, { p: [0.42, 0.46, -0.36], r: [20, -56, 14] }] });
  },

  // The seal of a very small, very old family. It has been buried for the winter and forgotten more than once.
  'fo2.ring': () => {
    const LEAF = [[0, -0.08], [0.09, -0.02], [0.07, 0.1], [0.2, 0.12], [0.21, 0.24], [0.12, 0.3], [0.25, 0.38], [0.22, 0.52], [0.11, 0.54], [0.12, 0.68], [0, 0.78]];
    const leaf = () => [bit(slab([...LEAF, ...LEAF.slice(1, -1).map(([x, y]) => [-x, y]).reverse()], 0.09, 0.035), OAKLEAF), bit(tube([[0, -0.1, 0.05], [0, 0.6, 0.06]], 0.022, { steps: 3, sides: 5 }), S.gold)];
    return [
      hoop((t) => 0.085 + 0.045 * Math.cos(t * Math.PI * 2) ** 2, S.gold, { r: (t) => 0.58 + 0.012 * Math.sin(t * 25) }),
      fine(() => [0.3, 0.42, 0.55, 0.66].map((t) => at(bit(ico(0.06), S.gold), { p: [Math.sin(t * 6.283) * 0.68, Math.cos(t * 6.283) * 0.68, 0.03] }))),
      both(() => at(leaf(), { p: [0.2, 0.6, -0.06], r: [0, -14, -62], s: 0.92 })),
      at([
        bit(lathe([[0, -0.64], [0.05, -0.56], [0.24, -0.42], [0.38, -0.14], [0.4, 0.1], [0.34, 0.22]], 13), dyed(S.honey, '#b0540c', '#ffc860')),
        bit(lathe([[0.38, 0.06], [0.48, 0.1], [0.49, 0.22], [0.4, 0.38], [0.2, 0.5], [0, 0.53]], 13), S.bark, { low: '#4a2c1c' }),
        // Its cap: scale over scale
        ...[[0.5, 0.17, 11, 10], [0.45, 0.31, 10, 34], [0.31, 0.43, 7, 58]].map(([r, y, n, tilt], j) => around(n, () => bit(slab([[-0.11, 0.07], [0.11, 0.07], [0.1, -0.02], [0, -0.12], [-0.1, -0.02]], 0.06, 0.02), S.bark, { p: [0, y, r], r: [-tilt, 0, 0], low: '#5a3820', tip: '#c09258', vary: 0.2 }), j * 17)),
        bit(tube([[0, 0.5, 0], [0.01, 0.62, 0], [0.12, 0.76, 0]], 0.06, { steps: 6 }), S.bark),
      ], { p: [0, 1.0, 0.08], r: [6, 0, -10], s: 0.92 }),
      look({ turn: [10, -22, 3] }),
    ];
  },

  // She held the whole hollow like this, between two hands, and waited for somebody to take the threads over from her.
  'b.broodmother': () => {
    const GLOVE = dyed(S.purple, '#3c1470', '#a870f0');
    const glove = () => palm(GLOVE, { pose: 'open', curl: [0.12, 0.1, 0.12, 0.14], thumb: 0.8, spread: 1.25, fat: 1.16, cuff: 0.1 });
    const place = { p: [0.74, -0.5, 0], r: [-4, -30, 6] };
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...place.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...place.r.map(THREE.MathUtils.degToRad))), new THREE.Vector3(1, 1, 1));
    // Where the string lies: round the middle of each finger
    const tips = Object.fromEntries(glove().bones.filter(([, joint]) => joint === (name === 'thumb' ? 1 : 0)).map(([name, , bone, l]) => [name, new THREE.Vector3(0, l * 0.8, 0).applyMatrix4(bone).applyMatrix4(m).toArray()]));
    const left = ([x, y, z]) => [-x, y, z];
    const SILK = glow('#ffe9f6', 1.15, 0.1);
    const thread = (a, b, sag = 0.03) => bit(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2 + 0.02], b], 0.019, { steps: 8, sides: 5 }), SILK, { ao: 0 });
    const loopAt = (p) => bit(torusOf(0.075, 0.024, 10).rotateX(Math.PI / 2), SILK, { p, r: [0, 0, p[0] > 0 ? 6 : -6] });
    const [one, two, three, four, thumb] = [0, 1, 2, 3, 'thumb'].map((k) => tips[k]);
    const heart = [0, 0.02, 0.16];
    const leg = (s, a, b, c) => bit(tube([[s * 0.06, 0.02, 0.05], [s * a[0], a[1], 0.12], [s * b[0], b[1], 0.06], [s * c[0], c[1], 0.02]], (t) => 0.034 - 0.016 * t, { steps: 9, sides: 5 }), dyed(S.ebony, '#3a1c50', '#9070c0'));
    return [
      both(() => [
        at([
          glove(),
          bit(lathe([[0.26, -0.44], [0.2, -0.26], [0.15, -0.04], [0.16, 0.03]], 14), GLOVE),
          bit(torusOf(0.265, 0.045, 18).rotateX(Math.PI / 2), S.silver, { p: [0, -0.42, 0] }), bit(torusOf(0.165, 0.03, 16).rotateX(Math.PI / 2), S.silver, { p: [0, 0.0, 0] }),
        ], place),
        [one, two, four, thumb].map(loopAt),
      ]),
      // Cradle: two long threads, and four that cross
      thread(one, left(one), 0.1), thread(two, left(two), 0.02),
      thread(thumb, left(one)), thread(left(thumb), one), thread(four, left(two)), thread(left(four), two), thread(thumb, left(four)), thread(left(thumb), four), thread(thumb, left(thumb), -0.05),
      // Who sits in the middle of it
      at([
        rough(bit(ico(0.2, 1), S.ruby, { p: [0, -0.16, 0.02], s: [0.95, 1.12, 0.9], low: '#8c0c34', tip: '#ff5a7c' }), 0.008, 2),
        bit(slab([[-0.075, 0.1], [0.075, 0.1], [0.018, 0], [0.075, -0.1], [-0.075, -0.1], [-0.018, 0]], 0.04, 0.01), glow('#ffe08a', 1.3, 0.05), { p: [0, -0.16, 0.195] }),
        bit(ico(0.115, 1), S.ebony, { p: [0, 0.1, 0.05], low: '#3a1c50', tip: '#9070c0' }),
        both(() => [bit(ico(0.026, 0), glow('#ffe08a', 1.8), { p: [0.045, 0.13, 0.15] }), leg(1, [0.22, 0.26], [0.36, 0.2], [0.42, 0.44]), leg(1, [0.24, 0.12], [0.42, 0.04], [0.54, 0.18]), leg(1, [0.24, -0.02], [0.42, -0.12], [0.52, -0.3]), leg(1, [0.18, -0.12], [0.32, -0.3], [0.34, -0.54])]),
      ], { p: heart, s: 0.86 }),
      lampAt([0, 0.2, 0.7], '#ffd0f0', 1, 1.4),
      look({ turn: [6, 0, 0] }),
    ];
  },
};
