/** Equipment of the Unknown Realm: pale metal nobody mined, night that holds its shape, a pink light that comes from the wrong side. */
import * as THREE from 'three';
import { blade, bone, box, cloth, cyl, diagonal, gem, group, hand, ico, jewel, lathe, leather, loft, mirrored, octa, oval, part, put, rough, sheet, skin, slab, solid, steel, stone, strap, surface, taper, torus, tube, wood, wrap } from '../kit.js';
import { lit, star } from '../light.js';

const PALE = { tip: '#fbf4ff' };
const DUSK = { tip: '#8f7cd0' };
const pale = (o) => steel({ metal: 0.45, rough: 0.4, inner: '#ff9ad0', innerPower: 0.06, ...o });
/** Dark in the middle, pink where it turns away. */
const night = (o) => surface({ rough: 0.3, metal: 0.2, grain: [3, 3, 3], tint: 0.2, bump: 0.2, puff: 0.3, inner: '#ff5aa8', innerPower: 1.6, innerEdge: 1.6, ...o });
/** Both halves of an outline whose right half is given from bottom to top. */
const both = (half) => [...half, ...half.map(([x, y]) => [-x, y]).reverse()];
/** An outline moved inwards by d; it runs counterclockwise. */
const inset = (pts, d) => pts.map((p, i) => {
  const [a, b] = [pts[(i + pts.length - 1) % pts.length], pts[(i + 1) % pts.length]];
  const n = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
  const [m, k] = [n(a, p), n(p, b)];
  const s = d / Math.max(0.35, 1 + m[0] * k[0] + m[1] * k[1]);
  return [p[0] + (m[0] + k[0]) * s, p[1] + (m[1] + k[1]) * s];
});
/** A flat outline with a hole of the same shape, `w` wide all round. */
const hollow = (pts, w, depth) => {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(new THREE.Path(inset(pts, w).map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
};

export default {
  // The last argument is an exclamation mark: a dot of light, and a blade that has never touched its hilt.
  'un.sword': (s) => {
    s.look({ fill: 0.93 });
    const [bright, far, c] = [new THREE.Color('#ece6fc'), new THREE.Color('#4a26a8'), new THREE.Color()];
    const temper = (x) => c.lerpColors(bright, far, THREE.MathUtils.smoothstep(x, -0.01, 0.05));
    s.lamp([0, 0.12, 0.5], '#ff5aa8', 3, 0.9);
    return diagonal(group(
      solid(part(blade([[0.36, -0.08, 0.08], [1.4, -0.33, 0.33], [1.48, -0.34, 0.3], [1.9, -0.31, -0.27]], 0.2, 0.06), temper, { ao: 0, vary: 0.05 }), pale({ metal: 0.7 })),
      solid(part(ico(0.2, 1), '#ff2f86', { p: [0, 0.1, 0], tip: '#ffb0d4' }), jewel({ inner: '#ff8ac0', innerPower: 1.8 })),
      solid([
        part(slab(both([[0, -0.3], [0.14, -0.28], [0.4, -0.12], [0.5, 0.16], [0.36, 0.06], [0.2, -0.1], [0, -0.14]]), 0.18, 0.045), '#2c1a6c', PALE),
        part(lathe([[0, -1.0], [0.1, -0.94], [0.13, -0.86], [0.09, -0.77], [0.05, -0.74]], 7), '#2c1a6c', PALE),
      ], pale()),
      solid([part(cyl(0.062, 0.066, 0.46, 8), '#24164a', { p: [0, -0.5, 0], tip: '#4a3488' }), ...wrap(0.068, -0.72, -0.3, 5, '#8a6ad8', 0.026)], leather()),
    ), { roll: 24 });
  },
  // Left is a dagger. Other is the place where a dagger ought to be.
  'un.daggers': (s) => {
    s.look({ fill: 0.93 });
    const all = both([[0.07, -0.66], [0.13, -0.56], [0.07, -0.46], [0.07, -0.16], [0.32, -0.2], [0.34, -0.04], [0.15, 0.04], [0.2, 0.4], [0.17, 0.82], [0, 1.24]]);
    const outline = all.filter(([x, y], i) => !(x === 0 && i >= all.length / 2));
    const [bright, far, c] = [new THREE.Color('#ece4ff'), new THREE.Color('#7a58d0'), new THREE.Color()];
    const left = group(
      solid(part(blade([[0.02, -0.16, 0.16], [0.4, -0.2, 0.2], [0.82, -0.17, 0.17], [1.24, 0, 0]], 0.15, 0.32), (x) => c.lerpColors(bright, far, THREE.MathUtils.smoothstep(x, -0.04, 0.12)), { ao: 0, vary: 0.05 }), pale({ metal: 0.7 })),
      solid([part(slab(both([[0, -0.12], [0.1, -0.16], [0.32, -0.22], [0.34, -0.04], [0.14, 0.05], [0, 0.1]]), 0.2, 0.05), '#2c1a6c', PALE), part(lathe([[0.02, -0.68], [0.11, -0.63], [0.13, -0.56], [0.06, -0.46]], 7), '#2c1a6c', PALE)], pale()),
      solid([part(cyl(0.062, 0.058, 0.32, 8), '#24164a', { p: [0, -0.3, 0] }), ...wrap(0.066, -0.45, -0.15, 4, '#8a6ad8', 0.026)], leather()),
    );
    const other = group(
      solid(part(hollow(outline, 0.052, 0.16), '#2c1c5e', { tip: '#6a4cc0', ao: 0 }), night({ innerPower: 0.8 })),
      put(lit(hollow(inset(outline, 0.012), 0.03, 0.17), '#ff5aa4', 1.5, 0.1), { p: [0, 0, 0.006] }),
    );
    return group(
      put(group(put(left, { r: [0, 18, 0] })), { p: [-0.5, -0.02, 0], r: [0, 0, -45] }),
      put(group(put(other, { r: [0, -14, 0] })), { p: [0.52, 0.02, 0], r: [0, 0, 135] }),
    );
  },
  // One arm of the fork has made up its mind and flowers. The other is still a suggestion.
  'un.staff': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([0, 0.72, 0.8], '#ff6ab0', 1.6, 0.9);
    // One arm has made up its mind to bloom. The other has been thought away as far as the third cut.
    const bark = { tip: '#a48ee6', vary: 0.14, ao: 0 };
    const bough = new THREE.CatmullRomCurve3([[0.02, 0.1, 0], [0.38, 0.42, 0], [0.62, 0.76, 0], [0.66, 1.16, 0], [0.54, 1.56, 0]].map((p) => new THREE.Vector3(...p)));
    const piece = (from, to, r0, r1) => tube([0, 0.5, 1].map((k) => bough.getPointAt(from + (to - from) * k)), (t) => r0 + (r1 - r0) * t, { sides: 6, steps: 3 });
    const seam = (t, r) => { const [p, d] = [bough.getPointAt(t), bough.getTangentAt(t)]; return put(lit(cyl(r, r, 0.2, 6), '#ff4aa0', 2.2, 0.4), { p: p.toArray(), r: [0, 0, -Math.atan2(d.x, d.y) * 57.3] }); };
    const cloud = (x, y, z, r, i) => part(rough(ico(r, 2), r * 0.14, i + 2), '#c2186c', { p: [x, y, z], tip: '#ff9ccc', ao: 0.1, vary: 0.14 });
    /** Five round petals about a yellow heart, turned by `r` radians. */
    const flower = ([x, y, z], k, r) => {
      const place = (g) => g.scale(k, k, k).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(x, y, z));
      const petal = (i) => part(sheet((u, v) => { const w = (u - 0.5) * 2; const l = 0.04 + v * (0.25 - 0.035 * (1 - Math.abs(w)) * v); return [w * 0.15 * Math.sin(Math.PI * Math.min(1, v * 0.68 + 0.14)), l, 0.13 * v ** 1.6 + 0.03 * Math.abs(w)]; }, 4, 5), '#e8408c', { r: [0, 0, (i / 5) * Math.PI * 2], tip: '#ffe0f0', ao: 0, vary: 0.05 });
      return { petals: Array.from({ length: 5 }, (_, i) => place(petal(i))), heart: place(part(ico(0.06, 1), '#ffb020', { p: [0, 0, 0.05], tip: '#fff0a0', ao: 0 })) };
    };
    const blooms = [[[-0.76, 1.46, 0.2], 1.25, [-0.3, -0.35, 0.3]], [[-0.4, 1.12, 0.36], 1.5, [0.1, 0.25, 0.9]], [[-0.94, 0.98, 0.26], 1.2, [0.2, -0.5, 0.1]], [[-0.56, 0.66, 0.34], 1.15, [0.35, -0.1, 0.6]], [[-0.36, 1.56, 0.1], 0.9, [-0.5, 0.3, 0.2]]].map((x) => flower(...x));
    return diagonal(group(
      solid([
        part(tube([[0.06, -1.34, 0], [-0.03, -0.98, 0], [0.05, -0.6, 0], [-0.03, -0.24, 0], [0.0, 0.16, 0]], (t) => 0.15 + 0.05 * t, { sides: 7, steps: 12 }), '#2a1a66', bark),
        part(tube([[-0.01, 0.08, 0], [-0.34, 0.42, 0], [-0.6, 0.8, 0], [-0.62, 1.2, 0]], (t) => 0.19 - t * 0.08, { sides: 7, steps: 9 }), '#2a1a66', bark),
        part(piece(0, 0.34, 0.19, 0.18), '#2a1a66', bark),
        part(rough(ico(0.09, 1), 0.01, 2), '#5a44a0', { p: [0.1, -0.5, 0.12], ...bark }), part(lathe([[0.05, -1.5], [0.17, -1.44], [0.2, -1.32], [0.14, -1.24]], 7), '#5a44a0', { p: [0.06, 0, 0], ...bark }),
      ], wood({ tint: 0.34 })),
      solid([piece(0.42, 0.58, 0.18, 0.17), piece(0.665, 0.8, 0.165, 0.155), piece(0.88, 1, 0.15, 0.13)].map((g) => part(g, '#2a1a66', bark)), wood({ tint: 0.34 })),
      seam(0.38, 0.14), seam(0.622, 0.13), seam(0.84, 0.12),
      solid([cloud(-0.6, 1.34, -0.04, 0.34, 0), cloud(-0.82, 1.14, -0.02, 0.28, 1), cloud(-0.46, 1.0, 0, 0.27, 2), cloud(-0.66, 0.84, 0.02, 0.24, 3)], cloth({ inner: '#ff6ab8', innerPower: 0.4, grain: [9, 9, 9] })),
      solid(blooms.map((b) => b.petals), cloth({ inner: '#ff8ac8', innerPower: 0.4 })),
      solid(blooms.map((b) => b.heart), cloth()),
      solid(part(ico(0.23, 2), '#ff2f86', { p: [0.02, 0.64, 0.06], tip: '#ffc8e0', ao: 0 }), jewel({ inner: '#ff8ac0', innerPower: 1.4 })),
    ), { lean: 22, roll: 6 });
  },
  // Three dots: from this it follows.
  'un.mace': (s) => {
    s.look({ fill: 0.93 });
    const dots = [[0, 0.58], [-0.5, -0.29], [0.5, -0.29]];
    s.lamp([0.2, 0.95, 0.35], '#ff5aa8', 3, 1.1);
    return group(put(group(
      solid([
        part(lathe([[0, -1.24], [0.12, -1.2], [0.19, -1.08], [0.12, -0.96]], 7), '#2c1a6c', PALE),
        part(slab(both([[0, -0.16], [0.13, -0.2], [0.4, 0], [0.5, 0.26], [0.34, 0.16], [0.18, 0.02], [0, 0.06]]), 0.24, 0.06), '#2c1a6c', { p: [0, 0.02, 0], ...PALE }),
        part(cyl(0.16, 0.12, 0.14, 7), '#2c1a6c', { p: [0, -0.18, 0], ...PALE }),
      ], pale()),
      solid([part(cyl(0.1, 0.115, 0.86, 8), '#2a1a5c', { p: [0, -0.6, 0], tip: '#7a5cd4' }), ...wrap(0.118, -0.96, -0.3, 5, '#9a7ae4', 0.036)], leather()),
    ), { r: [0, 0, -20] }), put(group(
      solid(dots.slice(1).map(([x, y], i) => part(rough(ico(0.34, 1), 0.012, i + 2), '#12083a', { p: [x, y, 0], tip: '#d8ccff', vary: 0.16, ao: 0 })), pale({ metal: 0.5 })),
      solid(part(rough(ico(0.34, 1), 0.012, 9), '#e01a78', { p: [0, dots[0][1], 0], tip: '#ffc4e0', vary: 0.16 }), jewel({ inner: '#ff8ac0', innerPower: 1.7 })),
      ...dots.map(([x, y], i) => { const [u, v] = dots[(i + 1) % 3]; const l = Math.hypot(u - x, v - y); return put(lit(box(l, 0.06, 0.06), '#ff4a9c', 1.7, 0.15), { p: [(x + u) / 2, (y + v) / 2, 0], r: [0, 0, (Math.atan2(v - y, u - x) * 180) / Math.PI] }); }),
    ), { p: [0.2, 0.62, 0.1] }));
  },
  // Nobody has touched it yet and its strings are already swinging.
  'un.lute': (s) => {
    s.look({ fill: 0.94 });
    const body = both([[0.14, -0.76], [0.42, -0.6], [0.58, -0.22], [0.5, 0.12], [0.26, 0.34], [0.1, 0.52]]);
    s.lamp([0, 0, 0.4], '#ff4a9c', 1.6, 0.8);
    const chip = (x, y, z, turn, k) => part(slab([[-0.13, -0.12], [0.11, -0.08], [0.03, 0.18]], 0.09, 0.03), '#4a3488', { p: [x, y, z], r: [0.3, turn * 0.4, turn], s: k, ...PALE });
    const swing = (amp) => lit(tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [Math.sin(Math.PI * t) * amp, -0.48 + t * 1.56, 0.13 + Math.sin(Math.PI * t) * 0.03]; }), 0.021, { sides: 4, steps: 18 }), '#ff8ac0', 1.8, 0.3);
    return diagonal(group(
      solid(part(loft([[1, 0], [0.86, 0.5], [0.4, 1]].map(([k, z]) => body.map(([x, y]) => [x * k, y * k, -z * 0.32]))), '#1f1344', { vary: 0.2, ao: 0.1, ...DUSK }), night({ innerPower: 0.7 })),
      solid(part(slab(inset(body, 0.05), 0.07, 0.015), '#1a0e40', { p: [0, 0, 0.03], tip: '#5a40b4', vary: 0.1, ao: 0 }), wood({ tint: 0.3 })),
      solid(part(taper(0.15, 0.2, 0.7, 0.1, 0.13), '#1c0f44', { p: [0, 0.76, 0], tip: '#4a329c' }), leather()),
      solid([
        part(tube(body.flatMap(([x, y], i) => { const [u, v] = body[(i + 1) % body.length]; return [0.06, 0.5, 0.94].map((t) => [x + (u - x) * t, y + (v - y) * t, 0.03]); }), 0.042, { closed: true, steps: 72, sides: 5 }), '#2c1a6c', { ...PALE, ao: 0 }),
        ...[0.62, 0.8, 0.96].map((y) => part(box(0.2, 0.03, 0.15), '#7a64c0', { p: [0, y, 0], ...PALE })),
        // The head splits like a tongue; two pegs on either side.
        part(slab([[-0.1, 0], [0.1, 0], [0.15, 0.26], [0.2, 0.56], [0.05, 0.36], [-0.03, 0.36], [-0.24, 0.5], [-0.15, 0.24]], 0.14, 0.04), '#2c1a6c', { p: [0, 1.1, -0.01], r: [-0.35, 0, 0], ...PALE }),
        ...[-1, 1].flatMap((k) => [0, 1].map((i) => part(taper(0.12, 0.05, 0.2, 0.07, 0.06), '#2c1a6c', { p: [k * 0.2, 1.16 + i * 0.16, -0.03 - i * 0.05], r: [0, 0, k * -1.5], ...PALE }))),
        part(box(0.4, 0.09, 0.09), '#2c1a6c', { p: [0, -0.48, 0.09], ...PALE }),
        part(box(0.23, 0.06, 0.17), '#2c1a6c', { p: [0, 1.08, 0.03], ...PALE }),
        part(torus(0.17, 0.035, 9), '#2c1a6c', { p: [0, -0.02, 0.075], ...PALE }),
        chip(0.74, -0.42, 0, 0.5, 1.1), chip(-0.74, -0.38, 0.02, 2.2, 1), chip(-0.6, 0.4, 0, -0.6, 0.95),
      ], pale()),
      solid(part(cyl(0.155, 0.155, 0.02, 9).rotateX(Math.PI / 2), '#0c0526', { p: [0, -0.02, 0.066], ao: 0 }), leather()),
      swing(-0.2), swing(-0.07), swing(0.07), swing(0.2),
    ), { lean: -40, roll: -24 });
  },
  // Second hand. A third of it no longer lights, someone has bandaged it, and it needs a wire to stay up.
  'un.helmet': (s) => {
    s.look({ fill: 0.92 });
    const R = 0.78;
    const at = (a, r = R) => [Math.sin(a) * r * (1 + 0.05 * Math.sin(a * 3 + 1)), 0.07 * Math.sin(a * 2 + 0.6) - 0.1 * Math.exp(-(((a - 5.5) / 0.35) ** 2)), Math.cos(a) * r];
    const arc = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n));
    s.lamp([-0.3, 0.1, 0.5], '#ffb070', 4, 1.6);
    const top = put(group(
      put(lit(tube(arc(-1.75, 1.35, 16), 0.12, { sides: 8, steps: 26 }), '#ffbe7a', 1.7, 0.45)),
      solid([part(tube(arc(1.5, 4.4, 14), 0.115, { sides: 7, steps: 18 }), '#3a2a78', { tip: '#a890e0', vary: 0.16, ao: 0 })], pale({ rough: 0.7, metal: 0.2 })),
      solid([1.42, 4.48].map((a) => part(torus(0.135, 0.045, 9), '#2c1a6c', { p: at(a), r: [0, a + Math.PI / 2, 0], ...PALE })), pale()),
      solid([0.52, 0.72, 0.9].map((a, i) => part(torus(0.135, 0.06, 9), ['#a58aa8', '#8f7598', '#a58aa8'][i], { p: at(a), r: [0, a + Math.PI / 2, 0.24 - i * 0.2], tip: '#fff2ea', ao: 0 })), cloth()),
      solid([part(sheet((u, v) => { const [x, y, z] = at(0.72); return [x + (u - 0.5) * 0.16 + v * 0.1, y - 0.1 - v * 0.34, z + 0.12 + 0.05 * Math.sin(v * 5)]; }, 2, 4), '#a58aa8', { tip: '#fff2ea', ao: 0 })], cloth()),
    ), { p: [0, 0.52, 0], r: [24, 0, 13] });
    const band = put(group(
      solid(part(lathe([[0.5, 0], [0.56, 0], [0.58, 0.3], [0.52, 0.3], [0.5, 0]], 18), '#2a1a5c', { tip: '#7f68c8', ao: 0.1 }), leather()),
      solid([part(torus(0.57, 0.05, 18).rotateX(Math.PI / 2), '#2c1a6c', { p: [0, 0, 0], ...PALE }), part(torus(0.58, 0.05, 18).rotateX(Math.PI / 2), '#2c1a6c', { p: [0, 0.3, 0], ...PALE }), part(slab(both([[0, -0.2], [0.13, 0], [0, 0.24]]), 0.1, 0.035), '#2c1a6c', { p: [0, 0.15, 0.6], ...PALE })], pale()),
      solid(part(gem(0.075, 0.1, 6).rotateX(Math.PI / 2), '#ff2f86', { p: [0, 0.16, 0.66] }), jewel({ inner: '#ff8ac0', innerPower: 1.4 })),
    ), { p: [0, -0.62, 0], r: [16, 0, -4] });
    const wire = solid(part(tube([[0.1, -0.42, -0.5], [0.16, -0.1, -0.66], [-0.08, 0.1, -0.6], [0.14, 0.32, -0.62], [0.04, 0.56, -0.6]], 0.035, { steps: 18, sides: 6 }), '#8a78c8', { ...PALE, ao: 0 }), pale());
    return put(group(top, band, wire), { r: [4, -18, 0] });
  },
  // Count the corners. Count them again.
  'un.armor': (s) => {
    s.look({ fill: 0.93 });
    const A = 0.3;
    const cell = [A * Math.SQRT2, A * 1.2247];
    const tilt = new THREE.Matrix4().makeRotationX(0.6155).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 4));
    const cube = (col, row, z) => part(box(A, A, A).applyMatrix4(tilt), '#36208c', { p: [col * cell[0], -row * cell[1], z], vary: 0.1, ao: 0, tip: '#e4d8ff' });
    const rows = [[0, [-1.5, 1.5]], [1, [-2, -1, 1, 2]], [2, [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]], [3, [-3, -1, 0, 1, 3]], [4, [-1.5, -0.5, 0.5, 1.5]], [5, [-2, -1, 0, 1, 2]]];
    s.lamp([0, 0.35, 0.6], '#ff5aa8', 2, 0.9);
    return put(group(
      solid(rows.flatMap(([row, cols]) => cols.map((col) => cube(col, row - 2.5, 0.12 - (Math.abs(col) / 3) ** 2 * 0.5))), stone({ tint: 0.14, bump: 0.3, rough: 0.6 })),
      solid(part(slab(both([[0, -0.5], [0.42, -0.5], [0.5, 0.62], [0.2, 0.82]]), 0.3, 0.05), '#1a0e3c', { p: [0, 0.1, -0.2], ao: 0 }), night({ innerPower: 0.5 })),
      solid([-1, 1].map((k) => part(slab([[0.02, -0.12], [0.2, 0.62], [0.42, 0.86], [0.5, 0.56], [0.36, 0.5], [0.42, 0.36]].map(([x, y]) => [x * k, y]), 0.1, 0.035), '#2c1a6c', { p: [0, 0.12, 0.3], r: [0, k * 0.2, 0], ...PALE })), pale()),
    ), { r: [4, -16, 0] });
  },
  // Palm up, a thumb on either side: neither a left hand nor a right one.
  'un.gloves': (s) => {
    s.look({ fill: 0.92 });
    const make = { curl: [0.16, 0.1, 0.1, 0.16], thumb: 0.95, spread: 0.75, fat: 1.12, cuff: 0.3, vary: 0.03 };
    const right = hand('#7a5cb0', make);
    const recolour = (g) => { const [a, b] = [new THREE.Color('#b0507e'), new THREE.Color('#ffe2cf')]; const q = new THREE.Color(); const [p, k] = [g.attributes.position, g.attributes.color]; for (let i = 0; i < p.count; i++) { q.lerpColors(a, b, THREE.MathUtils.smoothstep(p.getY(i), -0.1, 0.95)); k.setXYZ(i, q.r, q.g, q.b); } return g; };
    const line = (points, w) => lit(tube(points, (t) => w * (1 - t * 0.5), { sides: 5, steps: 12 }), '#ff2f8e', 1.5, 0.05);
    s.lamp([0, 0.2, 0.45], '#ff5aa8', 0.6, 0.5);
    /** Sewn on at the wrist: whoever wears them has two hands of his own already. */
    const stitch = (a) => { const at = (y, out) => [Math.sin(a + y * 0.7) * (0.145 + out), y, Math.cos(a + y * 0.7) * (0.115 + out)]; return part(tube([at(-0.09, 0), at(-0.03, 0.035), at(0.05, 0.035), at(0.11, 0)], 0.026, { steps: 6, sides: 5 }), '#2a0f4c', { tip: '#5a3a9c', ao: 0 }); };
    return put(group(
      solid([-1.2, -0.6, 0, 0.6, 1.2].map(stitch), leather()),
      solid([...right, ...mirrored(right.at(-1)), ...mirrored(right[2])].map(recolour), skin({ inner: '#ff7ab0', innerPower: 0.25 })),
      line([[0.2, 0.34, 0.1], [0.06, 0.29, 0.1], [-0.02, 0.16, 0.12], [-0.02, 0.02, 0.12]], 0.03),
      line([[-0.21, 0.32, 0.1], [-0.08, 0.35, 0.1], [0.04, 0.38, 0.1], [0.13, 0.42, 0.08]], 0.028),
      solid([part(loft([[-0.42, 0.26, 0.2], [-0.38, 0.28, 0.22], [-0.16, 0.2, 0.15], [-0.08, 0.17, 0.125]].map(([y, w, d]) => oval(w, d, 12).map(([x, , z]) => [x, y, z]))), '#1c0f44', { tip: '#6a50b8' })], leather()),
      solid([part(strap(0.28, 0.22, 0.11, { lip: 0.03, n: 12 }), '#2c1a6c', { p: [0, -0.46, 0], ...PALE }), part(strap(0.185, 0.14, 0.08, { lip: 0.03, n: 12 }), '#2c1a6c', { p: [0, -0.15, 0], ...PALE }), part(octa(0.075), '#2c1a6c', { p: [0, -0.26, 0.19], ...PALE })], pale()),
    ), { r: [-12, -16, 10] });
  },
  // The knee looks one way and the toes the other. In between the leather is wrung like a cloth.
  'un.boots': (s) => {
    s.look({ fill: 0.93 });
    const turned = (w, d, y, turn, fold = 0, x = 0) => Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) / 12) * Math.PI * 2; const k = 1 + (i % 2 ? fold : -fold); return [x + Math.cos(a + turn) * w * k, y, Math.sin(a + turn) * d * k]; });
    const wrung = Array.from({ length: 9 }, (_, i) => { const t = i / 8; const w = 0.21 - 0.095 * Math.sin(Math.PI * t); return turned(w, w, 0.74 - t * 0.48, t * Math.PI * 1.2, 0.24 * Math.sin(Math.PI * t)); });
    const along = (path) => loft(path.map(([x, y, w, h]) => oval(w, h, 12, 0.85).map(([u, , v]) => [x, y + v, u])));
    const spiral = (from) => lit(tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; const a = from + t * Math.PI * 1.2; const q = 0.225 - 0.09 * Math.sin(Math.PI * t); return [Math.cos(a) * q, 0.74 - t * 0.48, Math.sin(a) * q]; }), 0.028, { steps: 16, sides: 5 }), '#ff3a94', 1.5, 0);
    const boot = () => group(
      solid([
        part(loft([turned(0.2, 0.2, 0.74, 0), turned(0.24, 0.23, 0.88, 0, 0, 0.01), turned(0.28, 0.27, 1.1, 0, 0, 0.02), turned(0.31, 0.3, 1.3, 0, 0, 0.03)]), '#24125c', { tip: '#8f74e0', ao: 0.1 }),
        part(loft(wrung), '#2c1870', { tip: '#8468d8', ao: 0, vary: 0.16 }),
        part(along([[0.24, 0.17, 0.1, 0.1], [0.18, 0.18, 0.18, 0.16], [-0.05, 0.2, 0.19, 0.18], [-0.3, 0.15, 0.2, 0.14], [-0.52, 0.12, 0.19, 0.11], [-0.7, 0.11, 0.13, 0.08], [-0.76, 0.1, 0.06, 0.04]]), '#24125c', { tip: '#8f74e0', ao: 0.1 }),
      ], leather()),
      solid([
        part(loft([-0.04, 0.05].map((y) => [[0.28, 0.1], [0.14, 0.2], [-0.3, 0.22], [-0.56, 0.2], [-0.8, 0.09], [-0.8, -0.09], [-0.56, -0.2], [-0.3, -0.22], [0.14, -0.2], [0.28, -0.1]].map(([x, z]) => [x, y, z]))), '#1c0f44', DUSK),
        part(box(0.2, 0.14, 0.34), '#1c0f44', { p: [0.16, -0.08, 0], ...DUSK }),
      ], leather()),
      solid([
        part(along([[-0.48, 0.12, 0.2, 0.13], [-0.56, 0.12, 0.2, 0.12], [-0.72, 0.11, 0.14, 0.09], [-0.79, 0.1, 0.07, 0.045]]), '#2c1a6c', { ...PALE, ao: 0 }),
        part(slab(both([[0, -0.34], [0.13, -0.18], [0.21, 0.1], [0.15, 0.24], [0, 0.4]]), 0.13, 0.05).rotateY(Math.PI / 2), '#2c1a6c', { p: [0.33, 1.2, 0], r: [0, 0, -0.1], ...PALE }),
        part(torus(0.31, 0.045, 12).rotateX(Math.PI / 2), '#2c1a6c', { p: [0.03, 1.3, 0], ...PALE }),
        part(strap(0.225, 0.215, 0.08, { lip: 0.025, n: 12 }), '#2c1a6c', { p: [0, 0.75, 0], ...PALE }),
      ], pale()),
      solid(part(gem(0.08, 0.11, 6).rotateZ(-Math.PI / 2), '#ff2f86', { p: [0.42, 1.22, 0] }), jewel({ inner: '#ff8ac0', innerPower: 1.5 })),
      solid(part(lathe([[0, 0], [0.27, 0.001]], 12), '#12082a', { p: [0.03, 1.31, 0], ao: 0 }), leather()),
      spiral(0.3), spiral(0.3 + Math.PI),
    );
    return put(group(put(boot(), { p: [0, 0, 0.36], r: [0, 8, 0] }), put(boot(), { p: [-0.36, 0, -0.36], r: [0, -8, 0] })), { r: [16, 226, 0] });
  },
  // Outside it is a ring. Where its inside should be there is a night with stars in it.
  'un.ring': (s) => {
    s.look({ fill: 0.9 });
    const lay = (g) => g.rotateX(Math.PI / 2);
    const [R, W] = [0.6, 0.34];
    const [near, deep, c] = [new THREE.Color('#7a2ab8'), new THREE.Color('#0c0526'), new THREE.Color()];
    const sky = (a, z, r, turn = 0) => {
      const o = star(r, { color: '#ffd8ee', power: 2.2, thin: 0.24 });
      o.position.set(Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03), z);
      o.lookAt(0, 0, z);
      o.rotateZ(turn);
      return o;
    };
    s.lamp([0, 0, 0.1], '#ff4a9c', 1.6, 0.9);
    return put(group(
      solid([
        part(lay(lathe([[R + 0.02, -W], [R + 0.12, -W * 1.02], [R + 0.17, -W * 0.72], [R + 0.17, W * 0.72], [R + 0.12, W * 1.02], [R + 0.02, W]], 18)), '#2c1a6c', { tip: '#faf4ff', ao: 0, vary: 0.1 }),
      ], pale({ metal: 0.6 })),
      solid(part(lay(lathe([[R + 0.02, -W], [R, -W * 0.6], [R, 0], [R, W * 0.6], [R + 0.02, W]], 24)), (x, y, z) => c.lerpColors(deep, near, (Math.abs(z) / W) ** 1.6), { ao: 0, vary: 0.05 }), surface({ rough: 0.9, tint: 0.1, bump: 0, sky: 0, inner: '#9a3aff', innerPower: 0.5 })),
      ...[-W, W].map((z) => put(lit(torus(R + 0.02, 0.028, 40), '#ff3a94', 1.5, 0.05), { p: [0, 0, z * 1.01] })),
      sky(-0.25, -0.04, 0.17), sky(0.62, 0.08, 0.09, 0.3), sky(-1.0, 0.06, 0.1, 0.4), sky(2.9, 0, 0.12), sky(-1.75, -0.08, 0.12, 0.2),
      solid([-1, 1].map((k) => part(slab([[0, -0.1], [0.56, -0.26], [0.42, -0.02], [0.3, 0.2], [0.2, 0.22], [0.12, 0.06], [0, 0.03]].map(([x, y]) => [x * k, y]), 0.42, 0.06), '#2c1a6c', { p: [0, R + 0.22, 0], ...PALE, ao: 0 })), pale()),
      solid(part(gem(0.3, 0.46, 8), '#e01a78', { p: [0, R + 0.4, 0], tip: '#ffb0d8', vary: 0.3 }), jewel({ inner: '#ff7ab8', innerPower: 1.1 })),
    ), { r: [12, 40, 6] });
  },
  // It knows you. It was there before you had words.
  'un.necklace': (s) => {
    s.look({ fill: 0.94 });
    const ring = (w, d, y, q = 0.75) => oval(w, d, 14, q).map(([x, , z]) => [x, y, z]);
    const milk = { tip: '#fffaf0', vary: 0.05 };
    s.lamp([0, -0.05, 0.75], '#ff5aa8', 0.7, 0.5);
    const cord = (k) => part(tube([[k * 0.06, 0.52, 0], [k * 0.26, 0.7, 0], [k * 0.56, 0.88, -0.02], [k * 0.74, 1.2, -0.06]], 0.062, { steps: 10, sides: 6, twist: 9 }), '#3a2678', { tip: '#a890e0', ao: 0 });
    return put(group(
      solid([
        part(loft([ring(0.3, 0.24, -0.42), ring(0.42, 0.34, -0.26), ring(0.5, 0.4, 0), ring(0.52, 0.4, 0.2), ring(0.44, 0.34, 0.36), ring(0.3, 0.24, 0.4)]), '#c8aac0', milk),
        ...[[-0.26, 0.2], [0.26, 0.2], [-0.25, -0.18], [0.25, -0.18]].map(([x, z], i) => part(rough(ico(0.23, 1), 0.012, i + 3), '#ead8dc', { p: [x, 0.3, z], s: [1, 0.72, 0.9], ...milk })),
        ...[-1, 1].flatMap((k) => [1, -1].map((f) => part(tube([[k * 0.22, -0.26, f * 0.12], [k * 0.33, -0.5, f * 0.12], [k * 0.37, -0.7, f * 0.1], [k * 0.35, -0.84, f * 0.08]], (t) => 0.2 - t * 0.13, { steps: 7, sides: 8 }), '#9a7aa4', { tip: '#f4e8ea' }))),
      ], bone({ inner: '#ff9ac0', innerPower: 0.2, tint: 0.14 })),
      // An eye, half asleep
      solid(part(slab([[-0.36, 0], [-0.19, 0.13], [0, 0.175], [0.19, 0.13], [0.36, 0], [0.19, -0.14], [0, -0.19], [-0.19, -0.14]], 0.06, 0.02), '#1a0b34', { p: [0, -0.02, 0.4], ao: 0 }), night({ innerPower: 0.2 })),
      put(lit(cyl(0.155, 0.155, 0.03, 12).rotateX(Math.PI / 2), '#ff2f8e', 1.4, 0.05), { p: [0, -0.015, 0.43] }),
      solid(part(slab([[0, -0.13], [0.045, 0], [0, 0.13], [-0.045, 0]], 0.03, 0.005), '#1a0b34', { p: [0, -0.015, 0.455], ao: 0 }), leather()),
      solid([part(lathe([[0.2, 0.36], [0.22, 0.42], [0.12, 0.5], [0.08, 0.56], [0, 0.57]], 8), '#2c1a6c', PALE), part(torus(0.1, 0.035, 10), '#2c1a6c', { p: [0, 0.62, 0], r: [0, 0.5, 0], ...PALE })], pale()),
      solid([cord(-1), cord(1)], leather()),
    ), { r: [8, -16, 5] });
  },
  // A hundred floors were drawn. The top sheet is blank, and something shines through from the ones below.
  'un.artifact': (s) => {
    s.look({ fill: 0.92, dab: 1 });
    const [w, h] = [1.3, 1.62];
    const bend = (x, y, { roll = true, peel = true } = {}) => {
      let z = 0;
      if (peel) {
        // The lower right corner comes up along a line across the sheet.
        const n = [0.74, -0.67];
        const d = x * n[0] + y * n[1] - 0.36;
        const q = 0.17;
        if (d > 0) { const a = Math.min(d / q, 2.7); const rest = Math.max(0, d - q * 2.7); const l = q * Math.sin(a) + rest * Math.cos(2.7); x += (l - d) * n[0]; y += (l - d) * n[1]; z += q * (1 - Math.cos(a)) + rest * Math.sin(2.7); }
      }
      const top = h / 2 - 0.42;
      if (roll && y > top) { const a = (y - top) / 0.105; const q = 0.105 - a * 0.004; y = top + q * Math.sin(a); z += q * (1 - Math.cos(a)); }
      return [x, y, z + 0.05 * Math.sin(x * 2.2 + y)];
    };
    const page = (o) => sheet((u, v) => bend((u - 0.5) * w, (0.5 - v) * h, o), 22, 30);
    const [low, high, c] = [new THREE.Color('#a88ac8'), new THREE.Color('#fff4ee'), new THREE.Color()];
    s.lamp([0.45, -0.55, 0], '#ff4a9c', 1.2, 0.6);
    const line = (pts) => lit(tube(pts.flatMap(([x, y], i) => { const n = pts[i + 1]; return n ? [0.04, 0.5, 0.96].map((t) => [x + (n[0] - x) * t, y + (n[1] - y) * t, 0]) : [[x, y, 0]]; }), 0.022, { steps: 60, sides: 4 }), '#ff5aa4', 1.8, 0.3);
    return put(group(
      solid(part(page(), (x, y) => c.lerpColors(low, high, THREE.MathUtils.smoothstep(y - x * 0.5, -1.0, 0.7)), { ao: 0, vary: 0 }), cloth({ tint: 0.05, bump: 0.1, puff: 1, inner: '#ffd8ea', innerPower: 0.15 })),
      put(solid(part(sheet((u, v) => [(u - 0.5) * w, (0.5 - v) * h - 0.05, 0], 6, 8), '#2a1a78', { tip: '#5038b0', ao: 0 }), cloth({ tint: 0.1, puff: 1 })), { p: [0.05, -0.04, -0.07], r: [0, 0, -4] }),
      put(line([[-0.05, -0.75], [0.12, -0.75], [0.12, -0.6], [0.27, -0.6], [0.27, -0.45], [0.42, -0.45], [0.42, -0.3], [0.57, -0.3], [0.57, -0.1]]), { p: [0.05, -0.04, -0.045], r: [0, 0, -4] }),
    ), { r: [-6, -16, 10] });
  },
};
