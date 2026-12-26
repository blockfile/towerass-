/** Equipment of the entrance hall: plain steel, worn leather, a cold violet lamp. */
import * as THREE from 'three';
import { GEM, METAL } from '../../src/three/gear.js';
import { blade, bone, bowl, box, chain, cloth, cyl, diagonal, gem, gold, group, hand, jewel, lathe, leather, loft, mirrored, octa, oval, part, put, sheet, slab, solid, steel, strap, taper, torus, tube, wood, wrap } from '../kit.js';
import { band, lit, ring } from '../light.js';

const BRASS = { tip: '#ecc27c' };
const IRON = { tip: '#aab4cc' };
/** A window with a pointed arch: half width, height of the straight part, height of the point. */
const arch = (w, h, top) => [[-w, 0], [w, 0], [w, h], [w * 0.62, h + (top - h) * 0.55], [0, top], [-w * 0.62, h + (top - h) * 0.55], [-w, h]];
/** Light is not measured when a picture is framed: this keeps a place free for it, from corner to corner. */
const room = (...corners) => {
  const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3)));
  m.visible = false;
  return m;
};
/** A blow to a shape at `at`: pushed in by `deep` in the middle, swollen a little at the rim `r`, untouched beyond. */
const dent = (g, at, r, deep, way) => {
  const pos = g.attributes.position;
  const [v, c, d] = [new THREE.Vector3(), new THREE.Vector3(...at), new THREE.Vector3(...way).normalize()];
  for (let i = 0; i < pos.count; i++) {
    const q = v.fromBufferAttribute(pos, i).distanceTo(c) / r;
    pos.setXYZ(i, ...v.addScaledVector(d, deep * (Math.exp(-4 * q * q) - 0.2 * Math.exp(-(((q - 1) / 0.28) ** 2)))));
  }
  return g;
};

export default {
  'en.sword': () => {
    const [bright, blue, c] = [new THREE.Color('#c4cde2'), new THREE.Color('#5f86cc'), new THREE.Color()];
    // The half that turns away from the light is blued, so that it holds against a violet panel.
    const temper = (x) => c.lerpColors(bright, blue, THREE.MathUtils.smoothstep(x, -0.06, 0.1));
    return diagonal(group(
      solid([part(blade([[0.1, -0.19, 0.19], [0.58, -0.185, 0.185], [0.64, -0.185, 0.135], [0.7, -0.18, 0.18], [1.0, -0.165, 0.165], [1.34, 0, 0]], 0.13, 0.36), temper, { ao: 0.06, vary: 0.04 }), part(slab([[-0.04, 0.1], [0.04, 0.1], [0.026, 0.86], [0, 0.98], [-0.026, 0.86]], 0.128, 0.012), '#3d4570')], steel()),
      solid([
        part(slab([[-0.37, 0.12], [-0.42, 0.02], [-0.34, -0.06], [-0.1, -0.02], [0, -0.09], [0.1, -0.02], [0.34, -0.06], [0.42, 0.02], [0.37, 0.12], [0.13, 0.09], [0, 0.18], [-0.13, 0.09]], 0.18, 0.04), '#a8703a', BRASS),
        part(lathe([[0.02, -0.6], [0.09, -0.56], [0.12, -0.48], [0.095, -0.4], [0.05, -0.37]], 8), '#a8703a', BRASS),
      ], gold()),
      solid([part(cyl(0.065, 0.06, 0.34, 8), '#4a2824', { p: [0, -0.21, 0] }), ...wrap(0.066, -0.37, -0.06, 5, '#84492f', 0.026)], leather()),
      solid(part(gem(0.08, 0.12, 6).rotateX(Math.PI / 2), GEM.entrance, { p: [0, 0.045, 0.09] }), jewel()),
      solid(part(cyl(0.062, 0.062, 0.03, 8), METAL.entrance, { p: [0, -0.055, 0] }), steel()),
    ), { roll: 26 });
  },
  'en.daggers': (s) => {
    s.look({ rim: '#7fe0c0', fill: 0.92 });
    // Both hang point down and drip: wet and green as far as they stood in the drain.
    const [dry, wet, c] = [new THREE.Color('#b4bdd6'), new THREE.Color('#2cb890'), new THREE.Color()];
    const damp = (x, y) => c.lerpColors(dry, wet, THREE.MathUtils.smoothstep(y + x * 0.6, 0.42, 0.62));
    const knife = [
      [[part(blade([[0.08, -0.2, 0.2], [0.3, -0.225, 0.215], [0.37, -0.15, 0.215], [0.46, -0.24, 0.22], [0.53, -0.165, 0.225], [0.62, -0.25, 0.225], [0.84, -0.24, 0.225], [1.1, -0.12, 0.155], [1.3, 0.02, 0.05]], 0.14, 0.4), damp, { ao: 0, vary: 0.07 })], steel()],
      [[
        part(slab([[-0.3, 0.12], [-0.33, 0], [-0.2, -0.04], [0.2, -0.04], [0.33, 0.0], [0.4, 0.16], [0.28, 0.12], [0.2, 0.08], [-0.2, 0.08]], 0.2, 0.045), '#7a4a26', BRASS),
        part(torus(0.12, 0.048, 9), '#8a5a2c', { p: [0, -0.54, 0], ...BRASS }),
        part(cyl(0.1, 0.1, 0.07, 8), '#7a4a26', { p: [0, -0.39, 0], ...BRASS }),
      ], gold()],
      [[part(cyl(0.095, 0.085, 0.34, 8), '#33222c', { p: [0, -0.21, 0] }), ...wrap(0.098, -0.36, -0.05, 4, '#7a5a4a', 0.036)], leather()],
    ];
    const one = (side) => group(knife.map(([parts, m]) => solid(side > 0 ? parts : mirrored(parts), m)));
    const drop = (k) => lathe([[0, -0.11], [0.075, -0.085], [0.1, -0.03], [0.08, 0.04], [0.03, 0.13], [0, 0.2]].map(([r, y]) => [r * k, y * k]), 8);
    const fallen = (x, y, k) => part(drop(k), '#1fb488', { p: [x, y, 0.1], tip: '#b8ffe0', ao: 0 });
    s.lamp([0, -0.75, 0.5], '#5cf0b8', 1.2, 0.9);
    return group(
      put(one(1), { p: [-0.54, 0.46, 0.08], r: [0, 24, 205] }), put(one(-1), { p: [0.54, 0.46, -0.08], r: [0, 18, 155] }),
      solid([fallen(0, -1.0, 1.3)], jewel({ inner: '#5cf0b8', innerPower: 0.9 })),
    );
  },
  'en.staff': (s) => {
    const post = [[0.7, -1.1, 0], [0.52, -0.5, 0], [0.29, 0.25, 0], [0.14, 0.76, 0], [-0.06, 1.05, 0], [-0.36, 1.09, 0], [-0.56, 0.92, 0], [-0.52, 0.72, 0]];
    const six = (make) => Array.from({ length: 6 }, (_, i) => make((i * Math.PI) / 3 + 0.26));
    const lantern = group(
      solid([
        part(lathe([[0.1, -0.56], [0.36, -0.52], [0.4, -0.44], [0.32, -0.38]], 6), '#2f2d44', { ...IRON, r: [0, 0.26 + Math.PI / 6, 0] }),
        part(lathe([[0.34, 0.24], [0.44, 0.24], [0.44, 0.31], [0.2, 0.56], [0.1, 0.62]], 6), '#34324c', { ...IRON, r: [0, 0.26 + Math.PI / 6, 0] }),
        ...six((a) => part(taper(0.075, 0.075, 0.66, 0.075, 0.075), '#3a3852', { p: [Math.sin(a + Math.PI / 6) * 0.33, -0.08, Math.cos(a + Math.PI / 6) * 0.33], r: [0, a + Math.PI / 6, 0], tip: '#8c96b4' })),
      ], steel()),
      solid([part(torus(0.1, 0.035, 9), '#8a5a2c', { p: [0, 0.72, 0], r: [0, 0.5, 0], ...BRASS }), part(lathe([[0.13, 0.55], [0.12, 0.64], [0, 0.66]], 6), '#8a5a2c', BRASS), part(lathe([[0, -0.68], [0.08, -0.62], [0.06, -0.55]], 6), '#8a5a2c', BRASS)], gold()),
      put(lit(cyl(0.3, 0.3, 0.66, 6), '#6a48f0', 0.95, 0), { p: [0, -0.08, 0], r: [0, 45, 0] }),
      ...[[1.15, '#a48cff', 1.5, 0.05, 0.28], [0.6, '#f0eaff', 2, 0.4, 0.42]].map(([k, color, power, white, z]) => put(lit(lathe([[0, -0.2], [0.1, -0.15], [0.13, -0.05], [0.09, 0.08], [0.03, 0.2], [0, 0.26]], 8), color, power, white), { p: [0.02, -0.33 + k * 0.2, z], s: k })),
    );
    s.lamp([-0.5, -0.2, 1.0], '#a58bff', 2.4, 1.3);
    return group(
      solid([part(tube(post, (t) => 0.11 - 0.05 * t, { steps: 26, sides: 7 }), '#5a3528', { tip: '#c08a58', ao: 0.1, vary: 0.08 })], wood()),
      solid([[-0.94, 0.118, 0.17], [-0.08, 0.112, 0.17], [0.62, 0.1, 0.11]].map(([y, r, h], i) => part(cyl(r, r + 0.012, h, 8), '#8a5a2c', { p: [[0.655, 0.39, 0.185][i], y, 0], r: [0, 0, 0.3], ...BRASS })), gold()),
      put(lantern, { p: [-0.52, -0.24, 0.06], r: [12, 0, 0], s: 1.28 }),
    );
  },
  'en.mace': (s) => {
    s.look({ fill: 0.94 });
    // A little chapel of steel on a stick. Its buttresses are the flanges that strike.
    const [w, d, eaves, ridge] = [0.36, 0.33, 0.56, 1.06];
    s.lamp([0, 0.4, 0.95], '#a58bff', 1.4, 0.8);
    /** A heavy blade that stands out from the wall under the eaves, its edge ground bright. */
    const flange = (side) => {
      const at = (k) => [[0, -0.1], [0.24 * k, -0.08], [0.56 * k, 0.12], [0.6 * k, 0.24], [0.3 * k, 0.46], [0, 0.5]].map(([x, y]) => [x * side, y]);
      return [part(slab(at(0.72), 0.34, 0.06), '#4c567c', { p: [side * (w - 0.04), 0, 0.06], tip: '#a8b5d8', ao: 0 }), part(slab(at(1), 0.16, 0.07), '#8792b4', { p: [side * (w - 0.04), 0, 0.06], tip: '#ffffff', ao: 0 })];
    };
    const roof = (k, y, depth, low, tip) => part(slab([[-(w + 0.13) * k, eaves - 0.06 + y], [-(w + 0.03) * k, eaves - 0.18 + y], [0, ridge - 0.06 + y], [(w + 0.03) * k, eaves - 0.18 + y], [(w + 0.13) * k, eaves - 0.06 + y], [0, ridge + 0.18 + y]], depth, 0.035), low, { tip, ao: 0 });
    return put(group(
      solid([
        part(slab([[-w, 0.04], [w, 0.04], [w, eaves], [0, ridge], [-w, eaves]], d * 2, 0.02), '#6a7498', { tip: '#c2cce4', ao: 0 }),
        part(slab([[-w - 0.03, -0.12], [w + 0.03, -0.12], [w - 0.02, 0.08], [-w + 0.02, 0.08]], d * 2 + 0.16, 0.035), '#4a5476', { tip: '#aeb9d6' }),
        flange(-1), flange(1),
        part(slab(arch(0.29, 0.3, 0.74), 0.08, 0.03), '#333c60', { p: [0, 0.12, d + 0.02], tip: '#7886ae' }),
        part(taper(0.22, 0.3, 0.2, 0.22, 0.3), '#66708f', { p: [0, ridge + 0.12, 0], tip: '#d6deee' }),
      ], steel()),
      solid([roof(1, 0, d * 2 + 0.12, '#16205a', '#3a58c0'), part(lathe([[0.22, 0], [0.22, 0.06], [0.13, 0.15], [0, 0.58]], 6), '#1f2c74', { p: [0, ridge + 0.2, 0], tip: '#a8bcf8' })], steel({ metal: 0.4 })),
      // Its edge catches the light: the gable is the outline that is read.
      solid(roof(1.04, 0.02, 0.13, '#a0acd0', '#ffffff').translate(0, 0, d + 0.1), steel({ metal: 0.5 })),
      put(lit(slab(arch(0.215, 0.27, 0.62), 0.02, 0.004), '#7a44ff', 2.0, 0.08), { p: [0, 0.18, d + 0.065] }),
      solid([part(box(0.05, 0.6, 0.03), '#262e4e', { p: [0, 0.47, d + 0.08] }), part(box(0.42, 0.05, 0.03), '#262e4e', { p: [0, 0.44, d + 0.08] })], steel()),
      solid([
        part(lathe([[0.13, -0.3], [0.25, -0.23], [0.32, -0.12], [0.28, -0.04]], 8), '#a8703a', BRASS),
        part(lathe([[0.04, -1.08], [0.17, -1.04], [0.23, -0.92], [0.18, -0.8], [0.12, -0.77]], 8), '#a8703a', BRASS),
      ], gold()),
      solid([part(cyl(0.145, 0.135, 0.56, 8), '#4a2824', { p: [0, -0.54, 0] }), ...wrap(0.148, -0.78, -0.3, 4, '#84492f', 0.054)], leather()),
    ), { r: [6, -12, 20] });
  },
  'en.lute': (s) => {
    // A pear with a short neck: at true length the body would be too small to read.
    const half = [[0.05, -0.62], [0.27, -0.55], [0.43, -0.38], [0.47, -0.14], [0.4, 0.1], [0.24, 0.33], [0.1, 0.5]];
    const pear = [...half, ...half.map(([x, y]) => [-x, y]).reverse()];
    const inner = (k) => pear.map(([x, y]) => [x * k, (y + 0.1) * k - 0.1]);
    const rib = (x, y, z) => new THREE.Color(Math.round(Math.atan2(x, -z) * 3.2) % 2 ? '#5c2f22' : '#8c5232');
    s.lamp([0, 0.02, 0.3], GEM.entrance, 0.35, 0.5);
    return diagonal(group(
      solid([
        part(bowl(pear, 0.34), rib, { ao: 0.3, vary: 0.1 }),
        part(slab(inner(0.95), 0.07, 0.015), '#a8641f', { p: [0, 0, 0.03], tip: '#ffdf98', vary: 0.05, ao: 0.15 }),
        part(taper(0.13, 0.17, 0.62, 0.1, 0.13), '#3f2526', { p: [0, 0.74, 0], tip: '#6b4034' }),
        part(taper(0.15, 0.14, 0.42, 0.09, 0.11), '#3f2526', { p: [0, 1.14, -0.15], r: [-0.95, 0, 0], tip: '#7a4a38' }),
        part(box(0.34, 0.07, 0.07), '#4a2a26', { p: [0, -0.4, 0.085] }),
      ], wood()),
      solid([
        part(tube([...pear].map(([x, y]) => [x, y, 0.03]), 0.034, { closed: true, steps: 36, sides: 5 }), '#a8703a', { ...BRASS, ao: 0 }),
        part(torus(0.15, 0.035, 12), '#c9904c', { p: [0, 0.0, 0.075], ...BRASS }),
        ...[0.62, 0.76, 0.9].map((y) => part(box(0.17, 0.028, 0.15), '#d8a860', { p: [0, y, 0] })),
        ...[-1, 1].flatMap((side) => [0, 1, 2].map((i) => part(taper(0.1, 0.04, 0.17, 0.06, 0.05), '#c9904c', { p: [side * 0.13, 1.05 + i * 0.085, -0.06 - i * 0.11], r: [0, 0, side * -1.57], tip: '#f0cf90' }))),
        part(octa(0.09), '#c9904c', { p: [0, 1.29, -0.33], ...BRASS }),
      ], gold()),
      solid(part(cyl(0.135, 0.135, 0.02, 12).rotateX(Math.PI / 2), '#1c1020', { p: [0, 0, 0.066] }), leather()),
      put(lit(octa(0.08), GEM.entrance, 1.5), { p: [0, 0, 0.09] }),
      ...[-0.055, 0, 0.055].map((x) => put(lit(box(0.012, 1.3, 0.012), '#fff0cc', 0.9), { p: [x, 0.27, 0.115] })),
    ), { lean: -40, roll: -32 });
  },
  'en.helmet': (s) => {
    s.look({ fill: 0.9 });
    const smooth = THREE.MathUtils.smoothstep;
    const [low, high, c] = [new THREE.Color('#4f5a7c'), new THREE.Color('#d6deee'), new THREE.Color()];
    /** Bare steel, dull where a blow has struck it. */
    const beaten = (hit) => (x, y, z) => c.lerpColors(low, high, smooth(y - x * 0.3, -0.55, 0.7)).multiplyScalar(0.66 + 0.34 * smooth(Math.hypot(x - hit[0], y - hit[1], z - hit[2]), 0.1, 0.3));
    /** The visor is a wedge: two flat cheeks that meet in an edge. Angle (0 is the edge) and height to a point on it. */
    const face = (a, y, k = 1) => {
      const r = (0.55 + 0.1 * smooth(y, -0.6, 0.05) + 0.62 * Math.cos(Math.max(-1.4, Math.min(1.4, (y + 0.06) * 1.9))) * Math.max(0, 1 - Math.abs(a) / 1.3) ** 1.5) * k;
      return [Math.sin(a) * r * 0.94, y, Math.cos(a) * r];
    };
    const wedge = (y0, y1, n, k) => sheet((u, v) => face(-1.55 + u * 2.6, y0 + (y1 - y0) * v, k), 50, n);
    /** The brow leans back until it lies on the dome. */
    const brow = sheet((u, v) => { const a = -1.55 + u * 2.75; const p = face(a, 0.17); const k = v; return [p[0] + (Math.sin(a) * 0.56 - p[0]) * k, 0.17 + v * 0.27, p[2] + (Math.cos(a) * 0.56 - p[2]) * k]; }, 44, 4);
    const edge = (y, r) => tube(Array.from({ length: 21 }, (_, i) => face(-1.5 + i * 0.13, y, 1.01)), r, { steps: 40, sides: 5 });
    const blow = (g) => dent(g, face(-0.8, -0.2), 0.3, 0.2, [0.75, -0.05, -0.6]);
    const dome = dent(lathe([[0.6, -0.1], [0.63, 0.06], [0.63, 0.18], [0.61, 0.28], [0.57, 0.38], [0.52, 0.47], [0.45, 0.56], [0.37, 0.64], [0.28, 0.71], [0.18, 0.77], [0.09, 0.81], [0, 0.83]], 48), [-0.4, 0.56, 0.3], 0.3, 0.17, [0.6, -0.75, -0.25]);
    /** A slot to breathe through, lying on the cheek. */
    const slot = (a, y, h) => {
      const [p, q] = [face(a - 0.04, y), face(a + 0.04, y)];
      return part(slab([[-0.034, -h], [0.034, -h], [0.034, h], [-0.034, h]], 0.05, 0.008), '#150c20', { p: face(a, y, 1.005), r: [0, -Math.atan2(q[2] - p[2], q[0] - p[0]), 0], ao: 0 });
    };
    const comb = [[-0.62, 0.1], [-0.58, 0.42], [-0.38, 0.72], [-0.08, 0.92], [0.26, 0.84], [0.5, 0.62], [0.62, 0.34], [0.5, 0.36], [0.3, 0.6], [0, 0.74], [-0.3, 0.6], [-0.5, 0.36]];
    /** What struck it slid off first: a groove with a bright lower lip. */
    const scratch = (from, to, on) => [[0.02, 0, '#3a3660'], [0.014, -0.026, '#f4f8ff']].map(([r, down, tone]) => part(tube([0, 0.33, 0.66, 1].map((k) => on(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + down)), (t) => r * (0.25 + 0.75 * t), { steps: 8, sides: 5 }), tone, { ao: 0, vary: 0 }));
    const scratches = [...scratch([-1.42, -0.5], [-1.0, -0.3], (a, y) => face(a, y, 1.012)), ...scratch([-0.16, 0.5], [-0.62, 0.58], (a, y) => { const r = Math.sqrt(Math.max(0, 1 - (y / 0.84) ** 2)) * 0.7; return [Math.sin(a) * r, y, Math.cos(a) * r]; })];
    s.lamp([0.3, 0.14, 1.1], '#a58bff', 1.3, 0.6);
    return put(group(
      solid([
        part(dome, beaten([-0.3, 0.44, 0.14]), { vary: 0.06, ao: 0 }),
        part(blow(wedge(-0.62, 0.05, 18)), beaten([-0.44, -0.18, 0.42]), { vary: 0.06, ao: 0.1 }),
        part(brow, '#7f8bac', { tip: '#e8eefa', ao: 0 }),
        part(lathe([[0.52, -0.86], [0.7, -0.82], [0.6, -0.7], [0.53, -0.56], [0.53, -0.4]], 18), '#3d4768', { tip: '#8b96b4' }),
      ], steel({ grain: [6, 4, 6] })),
      solid(scratches, steel()),
      solid([part(wedge(-0.02, 0.18, 2, 0.93), '#120a1c', { ao: 0 }), ...[[-0.17, -0.26, 0.14], [-0.31, -0.26, 0.14], [-0.45, -0.28, 0.12]].map((x) => slot(...x))], leather()),
      ...[-0.6, 0.16].map((a) => put(lit(sheet((u, v) => face(a + u * 0.36, 0.075 + 0.07 * v, 0.955), 4, 1), '#7a48ff', 2.2, 0.06))),
      solid([
        part(blow(edge(0.05, 0.034)), '#a8703a', { ...BRASS, ao: 0 }), part(edge(0.17, 0.03), '#a8703a', { ...BRASS, ao: 0 }),
        part(slab(comb.map(([z, y]) => [-z, y]), 0.09, 0.03).rotateY(Math.PI / 2), '#a8703a', BRASS),
        ...[-1, 1].flatMap((side) => [part(cyl(0.14, 0.14, 0.09, 10).rotateZ(Math.PI / 2), '#a8703a', { p: [side * 0.64, 0.11, -0.04], ...BRASS }), part(octa(0.08), '#ecc27c', { p: [side * 0.7, 0.11, -0.04] })]),
      ], gold()),
    ), { r: [10, 32, -4] });
  },
  'en.armor': (s) => {
    s.look({ fill: 0.92, brush: 1.05, dab: 1.4, keep: 0.1 });
    /** Half width and half depth of the shirt at a height. */
    const wide = (y) => 0.47 + 0.09 * THREE.MathUtils.smoothstep(y, 0, 0.5) + 0.12 * THREE.MathUtils.smoothstep(-y, 0.2, 0.75);
    const shirt = (y, a, out = 0) => [Math.sin(a) * (wide(y) + out), y, Math.cos(a) * (wide(y) * 0.62 + out)];
    const shade = (y) => new THREE.Color('#6a7492').lerp(new THREE.Color('#ccd5e8'), THREE.MathUtils.smoothstep(y, -0.8, 0.6));
    const link = (at, turn, tilt, y) => part(torus(0.066, 0.024, 7), shade(y), { p: at, r: [tilt, turn, 0], s: [1.12, 0.95, 1], ao: 0.35, vary: 0.12 });
    const rows = Array.from({ length: 13 }, (_, j) => {
      const y = 0.52 - j * 0.103;
      return Array.from({ length: 12 }, (_, i) => { const a = (i + (j % 2) / 2 - 5.75) * 0.262; return link(shirt(y, a, 0.02), a, 0.35, y); });
    });
    const sleeve = (side) => {
      const turn = side * 0.72;
      const [ux, uy] = [Math.sin(turn), -Math.cos(turn)];
      return Array.from({ length: 5 }, (_, j) => Array.from({ length: 5 }, (_, i) => {
        const a = (i + (j % 2) / 2 - 2.2) * 0.5;
        const l = 0.06 + j * 0.1;
        const r = 0.215;
        const out = Math.sin(a) * r;
        return link([side * 0.5 + ux * l - uy * out, 0.47 + uy * l + ux * out, Math.cos(a) * r + 0.02], a, 0.2, 0.45 + uy * l + ux * out);
      }));
    };
    const hoop = (y, h, out, seg = 20) => [[0, 0], [h * 0.15, 0.025], [h * 0.85, 0.025], [h, 0]].map(([k, o]) => Array.from({ length: seg }, (_, i) => { const p = shirt(y, (i / seg) * Math.PI * 2, out + o); return [p[0], y + k, p[2]]; }));
    const arm = (side, r, from, to) => part(tube([0, 1].map((k) => { const l = from + (to - from) * k; return [side * (0.5 + Math.sin(0.72) * l), 0.47 - Math.cos(0.72) * l, 0]; }), r, { sides: 10, steps: 1 }), '#5e2233', { tip: '#a04a52', ao: 0.2 });
    return put(group(
      solid([part(lathe([[0.63, -0.9], [0.55, -0.4], [0.47, -0.05], [0.53, 0.45], [0.3, 0.62], [0.2, 0.66]], 14).scale(1, 1, 0.62), '#1c1430'), ...[-1, 1].map((side) => part(tube([[side * 0.4, 0.52, 0], [side * 0.86, 0.08, 0]], 0.205, { sides: 10, steps: 1 }), '#1c1430'))], leather()),
      solid([...rows, ...[-1, 1].map(sleeve)], steel({ rough: 0.42 })),
      // The padded coat below shows at hem, sleeves and neck.
      solid([
        ...Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * 0.36; return part(slab([[-0.13, 0.2], [0.13, 0.2], [0.13, -0.1], [0.08, -0.17], [-0.08, -0.17], [-0.13, -0.1]], 0.12, 0.05), '#5e2233', { p: shirt(-0.88, a, -0.02), r: [0, a, 0], tip: '#a04a52' }); }),
        arm(-1, 0.225, 0.5, 0.66), arm(1, 0.225, 0.5, 0.66),
        part(tube([[-0.3, 0.68, -0.02], [-0.2, 0.6, 0.2], [0, 0.52, 0.31], [0.2, 0.6, 0.2], [0.3, 0.68, -0.02], [0.18, 0.72, -0.2], [-0.18, 0.72, -0.2]], 0.075, { closed: true, steps: 18 }), '#7a2e40', { tip: '#c0646a' }),
      ], cloth()),
      solid([part(loft(hoop(-0.2, 0.17, 0.05)), '#4a2824', { tip: '#8a5238' })], leather()),
      solid([part(slab([[-0.15, 0.13], [0.15, 0.13], [0.15, -0.13], [-0.15, -0.13]], 0.09, 0.03), '#a8703a', { p: [0, -0.115, 0.4], ...BRASS })], gold()),
      solid(part(gem(0.075, 0.12, 6).rotateX(Math.PI / 2), GEM.entrance, { p: [0, -0.115, 0.46] }), jewel()),
    ), { r: [6, -18, 0] });
  },
  'en.gloves': (s) => {
    s.look({ fill: 0.92 });
    const FAT = 1.2;
    const glove = hand('#7a3f24', { curl: [0.76, 0.78, 0.8, 0.82], thumb: 0.5, spread: 0.12, fat: FAT, cuff: 0.14, vary: 0.07 });
    // The rope runs through the fist: three strands laid round each other.
    const strand = (k) => part(tube(Array.from({ length: 23 }, (_, i) => { const x = -0.62 + (i * 1.24) / 22; const a = x * 7.5 + (k * Math.PI * 2) / 3; return [x, 0.37 + Math.sin(a) * 0.066, 0.16 + Math.cos(a) * 0.066]; }), 0.074, { steps: 44, sides: 6 }), (x) => new THREE.Color(k === 1 ? '#c9a05a' : '#e2c07c').multiplyScalar(0.92 + 0.08 * Math.sin(x * 9)), { vary: 0.1, ao: 0 });
    const plates = glove.bones.filter(([name, joint]) => name !== 'thumb' && joint === 1).map(([, , m, l, w]) => part(slab([[-w * 0.95, l * 0.02], [w * 0.95, l * 0.02], [w * 1.02, l * 0.6], [0, l * 1.0], [-w * 1.02, l * 0.6]], 0.07, 0.024).translate(0, 0, -w * 1.05).applyMatrix4(m), '#6c7694', { tip: '#e2e9f7', ao: 0 }));
    const band = (y, w, d, h, low, tip, flare) => part(strap(w * FAT, d * FAT, h, { flare, lip: 0.03, n: 12 }), low, { p: [0, y, 0], tip });
    return put(group(
      solid([0, 1, 2].map(strand), cloth({ grain: [16, 16, 16], tint: 0.3, bump: 0.8 })),
      solid([
        glove,
        part(strap(0.27, 0.23, 0.56, { flare: 0.62, lip: 0.02, n: 12 }), '#5a2a1e', { p: [0, -0.62, 0], tip: '#a8623a' }),
      ], leather()),
      solid([band(-0.12, 0.135, 0.115, 0.13, '#33203a', '#6a5080', 1)], leather()),
      solid([
        part(slab([[-0.1, 0.09], [0.1, 0.09], [0.1, -0.09], [-0.1, -0.09]], 0.07, 0.025), '#a8703a', { p: [0.02, -0.055, 0.17], ...BRASS }),
        ...[-0.75, -0.25, 0.25, 0.75].map((a) => part(octa(0.045), '#c9904c', { p: [Math.sin(a) * 0.29, -0.52, Math.cos(a) * 0.25], ...BRASS })),
      ], gold()),
      solid(plates, steel()),
    ), { r: [18, 16, 26] });
  },
  'en.boots': (s) => {
    s.look({ fill: 0.92 });
    // One skin over flat outlines from the sole up: height, half width, half depth, how far it sits forward.
    const row = ([y, w, d, z]) => oval(w, d, 14, 0.85).map(([x, , q]) => [x, y, q + z]);
    const [dry, high, wet, c] = [new THREE.Color('#6e3f28'), new THREE.Color('#c08450'), new THREE.Color('#1c4a50'), new THREE.Color()];
    const soaked = (x, y) => c.lerpColors(dry, high, THREE.MathUtils.smoothstep(y, 0.55, 1.35)).lerp(wet, 1 - THREE.MathUtils.smoothstep(y + 0.05 * Math.sin(x * 14), 0.5, 0.6));
    const boot = () => group(
      solid([
        part(loft([[0.06, 0.2, 0.44, 0.2], [0.14, 0.205, 0.45, 0.2], [0.24, 0.195, 0.41, 0.17], [0.34, 0.17, 0.3, 0.07], [0.46, 0.155, 0.22, 0], [0.62, 0.165, 0.2, -0.02], [0.85, 0.2, 0.22, -0.03], [1.1, 0.215, 0.23, -0.02], [1.34, 0.225, 0.24, 0]].map(row)), soaked, { ao: 0.1, vary: 0.07 }),
        part(loft([[1.12, 0.3, 0.31, 0], [1.17, 0.31, 0.325, 0], [1.42, 0.265, 0.28, 0], [1.48, 0.25, 0.265, 0], [1.46, 0.2, 0.22, 0], [1.3, 0.2, 0.22, 0]].map(row), false), '#8a5434', { tip: '#e0ab70', ao: 0.25 }),
      ], leather({ rough: 0.42 })),
      solid([part(loft([[-0.06, 0.2, 0.46, 0.2], [0.0, 0.225, 0.48, 0.2], [0.08, 0.215, 0.47, 0.2]].map(row)), '#1a1622', { tip: '#3c3448' }), part(strap(0.185, 0.235, 0.1, { n: 12 }), '#2c1a22', { p: [0, 0.48, -0.0], tip: '#5a3c40' }), part(cyl(0.175, 0.175, 0.02, 14), '#160c16', { p: [0, 1.4, 0], s: [1.15, 1, 1.2] })], leather()),
      solid([part(slab([[-0.09, 0.09], [0.09, 0.09], [0.09, -0.09], [-0.09, -0.09]], 0.06, 0.025), '#a8703a', { p: [0.19, 0.53, 0.09], r: [0, 1.15, 0], ...BRASS })], gold()),
    );
    const pool = (k, y, h) => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; const r = k * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5)); return [Math.sin(a) * r * 1.02, y + h, Math.cos(a) * r * 0.82]; });
    return put(group(
      put(boot(), { p: [-0.02, 0, 0.27], r: [0, -78, 0] }), put(boot(), { p: [0.34, 0, -0.26], r: [0, -52, 0] }),
      solid([part(loft([pool(0.76, -0.12, 0), pool(0.86, -0.06, 0), pool(0.83, 0, 0.02)]), '#0f4a5c', { tip: '#1f8088', ao: 0, vary: 0.1 })], jewel({ inner: '#4fe0d0', innerPower: 0.12 })),
      ...[[0.76, 0.028, 0.32], [0.5, 0.022, 0.4]].map(([r, w, gaps], i) => put(ring(r, w, { color: '#7ff0e0', power: 0.7, gaps, seed: i + 3 }), { p: [0, 0.035, 0], r: [-90, 0, 0] })),
    ), { r: [16, 0, 0] });
  },
  'en.ring': (s) => {
    s.look({ fill: 0.9 });
    const shield = [[-0.3, 0.36], [0, 0.42], [0.3, 0.36], [0.32, 0.02], [0.2, -0.26], [0, -0.42], [-0.2, -0.26], [-0.32, 0.02]];
    const chevron = (y) => part(slab([[-0.23, 0.1], [0, -0.07], [0.23, 0.1], [0.23, 0.0], [0, -0.17], [-0.23, 0.0]], 0.09, 0.028), '#a8703a', { p: [0, y, 0.79], tip: '#ffdf9a' });
    return put(group(
      solid([
        part(lathe([[0.55, -0.22], [0.6, -0.28], [0.7, -0.28], [0.73, -0.24], [0.7, -0.18], [0.7, 0.18], [0.73, 0.24], [0.7, 0.28], [0.6, 0.28], [0.55, 0.22], [0.55, -0.22]], 26), '#6c7694', { tip: '#d8e0f0', ao: 0.1, vary: 0.07 }),
        part(slab(shield, 0.14, 0.045), '#66708f', { p: [0, 0, 0.71], tip: '#dbe3f4' }),
      ], steel()),
      solid(part(slab(shield.map(([x, y]) => [x * 0.8, y * 0.8]), 0.1, 0.02), '#3a1f86', { p: [0, 0, 0.75], tip: '#7a58e0', ao: 0.3 }), steel({ metal: 0.2, rough: 0.35, sky: 0.8 })),
      solid([0.13, -0.05].map(chevron), gold()),
    ), { r: [32, -24, 8] });
  },
  'en.necklace': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([-0.62, 0.36, 0.6], '#9ac4ff', 2.4, 1.1);
    const arm = (side) => chain([[side * 0.1, 0.4, 0], [side * 0.36, 0.86, -0.02], [side * 0.7, 1.3, -0.06]], { link: 0.29, thick: 0.066, color: '#a9b3cc' });
    /** Fire that gives no warmth: `k` its size, in a colour of its own. */
    const cold = (k, color, power, white, z) => put(lit(lathe([[0, -0.3], [0.17, -0.2], [0.23, -0.02], [0.19, 0.16], [0.1, 0.34], [0.03, 0.5], [0, 0.58]], 9), color, power, white), { p: [0, 0.3 * k, z], r: [0, 0, 4], s: k });
    return put(group(
      solid([
        part(lathe([[0.26, -0.5], [0.34, -0.47], [0.25, -0.38], [0.2, -0.32], [0.46, -0.18], [0.6, -0.02], [0.58, 0.1], [0.44, 0.2], [0.2, 0.26], [0.1, 0.27]], 14).scale(1, 1, 0.85), '#5c688c', { tip: '#eef3fd' }),
        // The spout turns up like the neck of a goose.
        part(tube([[-0.34, -0.1, 0], [-0.62, -0.1, 0], [-0.82, 0.0, 0], [-0.88, 0.2, 0]], (t) => 0.23 - 0.11 * Math.sin(Math.PI * Math.min(1, t * 0.72)), { steps: 9, sides: 9 }), '#5c688c', { tip: '#eef3fd' }),
        arm(-1), arm(1),
      ], steel()),
      solid([
        part(lathe([[0.45, 0.17], [0.47, 0.22], [0.3, 0.32], [0.1, 0.37], [0, 0.38]], 12).scale(1, 1, 0.85), '#a8703a', BRASS),
        part(torus(0.12, 0.05, 9), '#c9904c', { p: [0, 0.42, 0], ...BRASS }),
        part(torus(0.24, 0.075, 12), '#a8703a', { p: [0.68, -0.02, 0], ...BRASS }),
        part(lathe([[0.13, 0], [0.21, 0.03], [0.19, 0.1], [0.12, 0.1]], 9), '#a8703a', { p: [-0.88, 0.18, 0], ...BRASS }),
      ], gold()),
      put(group(cold(1, '#5a9cff', 1.35, 0.05, 0), cold(0.66, '#e4f4ff', 1.9, 0.5, 0.2)), { p: [-0.88, 0.3, 0.02] }),
    ), { r: [12, 14, 0] });
  },
  'en.artifact': (s) => {
    s.look({ fill: 0.92 });
    const wax = (x, y) => new THREE.Color('#9a86a8').lerp(new THREE.Color('#fbeee0'), THREE.MathUtils.smoothstep(y, -0.3, 0.6));
    const drip = (a, y, l, r) => part(tube([[Math.sin(a) * 0.305, y, Math.cos(a) * 0.305], [Math.sin(a) * 0.345, y - l * 0.5, Math.cos(a) * 0.345], [Math.sin(a) * 0.335, y - l, Math.cos(a) * 0.335]], (t) => r * (0.7 + 0.5 * t), { steps: 5, sides: 7 }), wax, { ao: 0 });
    s.lamp([0.12, 0.7, 0.4], '#a58bff', 1.8, 0.7);
    return put(group(
      solid([
        part(lathe([[0.3, -0.62], [0.36, -0.6], [0.4, -0.52], [0.64, -0.42], [0.7, -0.34], [0.66, -0.33], [0.56, -0.4], [0.3, -0.46], [0, -0.46]], 16), '#4a5474', { tip: '#c9d2e8' }),
        part(torus(0.18, 0.058, 12), '#6c7694', { p: [0.78, -0.32, 0], ...IRON }),
      ], steel()),
      solid(part(lathe([[0.38, -0.46], [0.41, -0.42], [0.41, -0.3], [0.36, -0.24], [0.3, -0.24]], 12), '#a8703a', BRASS), gold()),
      solid([
        part(lathe([[0.31, -0.44], [0.32, 0], [0.305, 0.5], [0.325, 0.58], [0.28, 0.63], [0.19, 0.55], [0, 0.53]], 14), wax, { ao: 0.05, vary: 0.05 }),
        drip(-0.6, 0.6, 0.5, 0.058), drip(0.15, 0.6, 0.3, 0.062), drip(0.85, 0.6, 0.62, 0.058),
      ], bone({ inner: '#ffb0c0' })),
      solid(part(tube([[0, 0.5, 0], [-0.01, 0.68, 0], [0.02, 0.82, 0], [0.1, 0.93, 0.02], [0.17, 0.92, 0.03]], (t) => 0.055 - 0.014 * t, { steps: 9, sides: 6 }), '#1c1220', { tip: '#4a3040', ao: 0 }), cloth()),
      put(lit(octa(0.066), '#a58bff', 2.6, 0.4), { p: [0.18, 0.92, 0.04] }),
      band([[0.18, 0.97, 0.02], [0.1, 1.08, 0.02], [0.2, 1.21, 0.02], [0.08, 1.34, 0.02], [0.15, 1.46, 0.02]], { wide: (t) => 0.035 + 0.05 * t, color: '#8f7ad8', power: 0.5, fade: [0.08, 0.5] }),
      room([0.1, 1.32, 0]),
    ), { r: [16, -16, 0] });
  },
};
