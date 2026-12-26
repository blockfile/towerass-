/** Equipment of the forest: bark, living wood, moss, light like fireflies. */
import * as THREE from 'three';
import { GEM } from '../../src/three/gear.js';
import { bark, blade, bone, bowl, box, cloth, cyl, diagonal, gem, glass, gold, group, hand, ico, jewel, lathe, leather, loft, moss, oval, part, put, rough, sheet, slab, solid, steel, strap, torus, tube, wood, wrap } from '../kit.js';
import { halo, lit, ring } from '../light.js';

const LEAF = { tip: '#bfe46c' };
/** A leaf with a folded middle, its stalk at the origin: length, half width, how far its tip bends back. */
const leaf = (l, w, bend = 0.2) => sheet((u, v) => { const x = (u - 0.5) * 2; return [x * w * Math.sin(Math.PI * v ** 0.75) ** 0.8, v * l, Math.abs(x) * w * 0.35 - bend * l * v * v]; }, 4, 6);
const foliage = () => moss({ grain: [5, 5, 5], bump: 0.4 });
const growth = (points, from, to, o) => tube(points, (t) => from + (to - from) * t, o);

export default {
  'fo.sword': (s) => {
    s.look({ fill: 0.92 });
    // The blade sweeps to one side; seen across, it runs from bark over red heart to a pale edge.
    const sweep = (y) => 0.62 * (Math.max(0, y) / 1.55) ** 2;
    const [back, heart, edge, c] = [new THREE.Color('#4a1a1c'), new THREE.Color('#9c2f1c'), new THREE.Color('#ffe2a0'), new THREE.Color()];
    const rows = Array.from({ length: 12 }, (_, i) => { const t = i / 11; const y = t * 1.55; const w = 0.16 + 0.07 * Math.sin(Math.PI * t * 0.9); const thin = Math.max(0, (t - 0.72) / 0.28) ** 1.6; return [y, sweep(y) - w * (1 - thin * 0.9), sweep(y) + w * (1 - thin * 1.08)]; });
    const across = (x, y) => { const k = (sweep(y) - x) / 0.2; return c.copy(back).lerp(heart, THREE.MathUtils.smoothstep(k, -0.9, -0.3)).lerp(edge, THREE.MathUtils.smoothstep(k, 0.0, 0.75)); };
    return diagonal(group(
      solid(part(blade(rows, 0.12, 0.5), across, { ao: 0, vary: 0.06 }), wood({ grain: [22, 1.6, 22], tint: 0.4, rough: 0.45 })),
      solid([
        // Roots for a guard: one closes over the hand.
        part(tube([[0.44, 0.2, 0], [0.26, 0.05, 0.02], [0, 0.0, 0.05], [-0.26, 0.0, 0.03], [-0.39, -0.16, 0], [-0.35, -0.44, 0], [-0.08, -0.64, 0]], (t) => 0.1 - 0.035 * t, { steps: 18, sides: 7 }), '#5c3a22', { tip: '#c99a5c' }),
        part(growth([[0.12, 0.05, 0.08], [0.0, 0.14, 0.1], [-0.16, 0.2, 0.08]], 0.05, 0.02, { steps: 6 }), '#6b4426', { tip: '#c79a5e' }),
        part(rough(ico(0.12, 1), 0.015, 3), '#5c3a22', { p: [0, -0.63, 0], tip: '#c99a5c' }),
      ], bark()),
      solid([part(cyl(0.075, 0.07, 0.56, 8), '#24401c', { p: [0, -0.3, 0] }), ...wrap(0.077, -0.54, -0.04, 5, '#5d8a34', 0.032)], leather()),
      solid(part(gem(0.095, 0.15, 6).rotateX(Math.PI / 2), '#2fd87c', { p: [0, 0.01, 0.14] }), jewel({ inner: '#b8ffd0', innerPower: 1.3 })),
      solid([part(leaf(0.44, 0.13), '#2f6b2c', { p: [0.36, 0.18, 0.03], r: [0, 0, -0.5], ...LEAF }), part(leaf(0.32, 0.1), '#2f6b2c', { p: [0.3, 0.12, 0.06], r: [0.2, 0, -1.5], ...LEAF })], foliage()),
    ), { lean: 56, roll: 14 });
  },
  'fo.daggers': (s) => {
    s.look({ fill: 0.92 });
    // Like the halves of a pair of shears about to close on a thread.
    const [low, high, c] = [new THREE.Color('#3f8f64'), new THREE.Color('#ecfae0'), new THREE.Color()];
    const half = (cutting) => group(
      solid(part(blade([[0.06, -0.1, 0.1], [0.22, -0.17, 0.14], [0.5, -0.22, 0.2], [0.84, -0.18, 0.21], [1.16, -0.07, 0.17], [1.5, 0.07, 0.08]], 0.13, 0.3), (x) => c.lerpColors(low, high, THREE.MathUtils.smoothstep(x * cutting, -0.08, 0.16)), { ao: 0, vary: 0.06, s: [cutting, 1, 1] }), steel({ metal: 0.6 })),
      solid([
        part(slab([[-0.22, 0.14], [-0.28, 0.04], [-0.12, -0.05], [0.12, -0.05], [0.28, 0.04], [0.22, 0.14], [0, 0.07]], 0.17, 0.045), '#7a5a22', { tip: '#ecc878' }),
        part(torus(0.17, 0.052, 12), '#7a5a22', { p: [0, -0.6, 0], tip: '#ecc878' }),
      ], gold()),
      solid([part(cyl(0.085, 0.08, 0.38, 8), '#8f8a78', { p: [0, -0.23, 0] }), ...wrap(0.09, -0.42, -0.05, 4, '#e2dfca', 0.042)], cloth()),
    );
    return diagonal(group(put(half(-1), { p: [0.24, 0, 0.1], r: [0, -22, 24] }), put(half(1), { p: [-0.24, 0, -0.1], r: [0, -14, -24] })), { lean: -45, roll: 0 });
  },
  'fo.staff': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0.05, 0.3, 0.4], GEM.forest, 2, 0.7);
    // The branch has grown into the shape of an ear.
    const rim = [[0.02, 0.06, 0.06], [-0.14, 0.12, 0.09], [-0.28, 0.26, 0.09], [-0.32, 0.46, 0.06], [-0.2, 0.68, 0.05], [0.06, 0.78, 0.05], [0.34, 0.68, 0.05], [0.49, 0.4, 0.05], [0.44, 0.08, 0.05], [0.29, -0.18, 0.05], [0.16, -0.4, 0.04], [-0.02, -0.52, 0.03], [-0.18, -0.42, 0.05], [-0.22, -0.22, 0.07]];
    const fold = [[0.0, 0.56, 0.05], [0.18, 0.52, 0.1], [0.27, 0.34, 0.12], [0.25, 0.1, 0.12], [0.12, -0.12, 0.11], [-0.04, -0.24, 0.1]];
    const PALE = { tip: '#f0cd94', ao: 0.08 };
    return diagonal(group(
      solid([
        part(slab(rim.slice(2).map(([x, y]) => [x * 0.96, y * 0.96]), 0.12, 0.03), '#3f2420', { p: [0, 0, -0.06], tip: '#6e452e', ao: 0 }),
        part(tube(rim, (t) => 0.05 + 0.045 * Math.sin(Math.PI * Math.min(1, t * 1.25)), { steps: 44, sides: 7 }), '#7a4e2c', PALE),
        part(tube(fold, (t) => 0.04 + 0.045 * Math.sin(Math.PI * t), { steps: 20, sides: 7 }), '#8a5c34', PALE),
        part(rough(ico(0.17, 1), 0.012, 4), '#8a5c34', { p: [-0.02, -0.36, 0.03], s: [0.95, 0.95, 0.5], ...PALE }),
        part(rough(ico(0.09, 1), 0.01, 8), '#8a5c34', { p: [-0.21, -0.04, 0.07], s: [0.8, 1.2, 0.8], ...PALE }),
      ], wood({ grain: [9, 5, 9], tint: 0.34 })),
      solid([
        part(tube([[0.24, -0.1, -0.06], [0.12, -0.44, -0.08], [0.06, -0.74, -0.04], [0.14, -1.05, 0], [0.06, -1.45, 0]], (t) => 0.13 - 0.03 * Math.sin(Math.PI * t), { steps: 18, sides: 7 }), '#4a2c20', { tip: '#a8744a', ao: 0 }),
        part(growth([[0.08, -0.8, 0], [-0.1, -0.7, 0.04], [-0.3, -0.72, 0.06]], 0.075, 0.03, { steps: 6 }), '#4a2c20', { tip: '#a8744a' }),
      ], bark()),
      solid(part(rough(ico(0.12, 1), 0.01, 5), '#1f9a68', { p: [0.04, 0.14, 0.07], tip: '#c8ffe4' }), jewel({ inner: '#a8ffd8', innerPower: 1.6 })),
      solid([
        part(leaf(0.48, 0.16), '#2f6b2c', { p: [-0.29, -0.71, 0.06], r: [0, 0.2, 0.55], ...LEAF }), part(leaf(0.38, 0.13), '#2f6b2c', { p: [-0.28, -0.73, 0.08], r: [0.2, 0.2, 1.9], ...LEAF }),
        part(leaf(0.36, 0.13), '#2f6b2c', { p: [0.42, 0.62, 0.02], r: [0, 0, -0.7], ...LEAF }),
      ], foliage()),
    ), { lean: -24, roll: -14 });
  },
  'fo.mace': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([-0.35, -0.75, 1.0], '#dfe6ff', 1.2, 1.0);
    // A moonflower hangs with its mouth down, and so does a bell: five petals of blued steel grown together, each curled out into a flange.
    const petal = (k, y0) => (u, v) => {
      const a = u * Math.PI * 2;
      // 1 at the point of a petal, 0 where two of them meet.
      const point = 1 - 2 * Math.abs(((u * 5) % 1) - 0.5);
      const flare = Math.max(0, v - 0.62) / 0.38;
      const r = (0.17 + 0.37 * Math.sin(Math.min(1, v * 1.5) * 1.57) * (1 - 0.1 * (1 - point) * v) + (0.03 + 0.42 * point) * flare ** 1.2) * k;
      return [Math.sin(a) * r, y0 - v * 0.74 - 0.12 * point * flare, Math.cos(a) * r];
    };
    const [deep, blue, silver, c] = [new THREE.Color('#1c2a7a'), new THREE.Color('#5a78d8'), new THREE.Color('#e4ecff'), new THREE.Color()];
    const outside = petal(1, 0.1);
    const steelBlue = (x, y) => { const k = THREE.MathUtils.smoothstep(y, -0.65, 0.05); return k < 0.6 ? c.lerpColors(deep, blue, k / 0.6) : c.lerpColors(blue, silver, (k - 0.6) / 0.4); };
    const rim = tube(Array.from({ length: 60 }, (_, i) => outside(i / 60, 1)), 0.058, { closed: true, steps: 120, sides: 6 });
    // The folds between the petals are ribs of bright metal.
    const rib = (i) => { const u = i / 5; return part(tube([0.05, 0.3, 0.55, 0.75, 0.96].map((v) => { const p = outside(u, v); return [p[0] * 1.02, p[1], p[2] * 1.02]; }), 0.035, { steps: 10, sides: 5 }), '#7a8cc8', { tip: '#ffffff', ao: 0 }); };
    const sepal = (i) => { const a = (i / 5) * Math.PI * 2 + 0.2; return part(leaf(0.42, 0.17, 0.1), '#2f6b2c', { p: [Math.sin(a) * 0.14, 0.2, Math.cos(a) * 0.14], r: [Math.cos(a) * 2.1, 0, -Math.sin(a) * 2.1], ...LEAF }); };
    return put(group(put(group(
      solid(part(sheet(outside, 50, 12), steelBlue, { ao: 0, vary: 0.08 }), steel({ metal: 0.5, rough: 0.4 })),
      solid(part(sheet(petal(0.93, 0.06), 50, 8), '#2a2470', { tip: '#5a58b8', ao: 0 }), steel({ metal: 0.2, rough: 0.7 })),
      solid([part(rim, '#a8b6e0', { tip: '#ffffff', ao: 0 }), ...[0, 1, 2, 3, 4].map(rib)], steel()),
      put(solid(part(ico(0.24, 2), '#c8d4f4', { tip: '#ffffff', vary: 0.03, ao: 0 }), bone({ rough: 0.2, inner: '#dfe6ff', innerPower: 0.8, tint: 0.06 })), { p: [0, -0.8, 0] }),
      solid([0, 1, 2, 3, 4].map(sepal), foliage()),
      solid([part(lathe([[0.15, 0.12], [0.24, 0.15], [0.24, 0.27], [0.15, 0.3]], 10), '#6a769c', { tip: '#e4ebfb' }), part(lathe([[0.12, 1.16], [0.19, 1.19], [0.19, 1.28], [0.12, 1.31]], 10), '#6a769c', { tip: '#e4ebfb' })], steel()),
      solid([
        part(tube([[0, 0.2, 0], [0.03, 0.55, 0], [-0.03, 0.85, 0], [0.01, 1.22, 0]], (t) => 0.165 - 0.03 * Math.sin(Math.PI * t), { steps: 12, sides: 8 }), '#4a2a1c', { tip: '#a87848' }),
        part(rough(ico(0.21, 1), 0.03, 7), '#4a2a1c', { p: [0, 1.4, 0], tip: '#b98a54' }),
      ], bark()),
      solid(part(tube(Array.from({ length: 16 }, (_, i) => { const a = i * 0.8 + 1; return [Math.sin(a) * 0.19, 0.3 + i * 0.052, Math.cos(a) * 0.19]; }), 0.045, { steps: 44, sides: 6 }), '#4f8a34', LEAF), foliage()),
    ), { r: [-9, 0, 0] })), { r: [0, 0, -40] });
  },
  'fo.lute': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0, -0.02, 0.3], GEM.forest, 0.9, 0.55);
    const half = [[0.03, -0.8], [0.19, -0.64], [0.38, -0.4], [0.46, -0.12], [0.4, 0.14], [0.24, 0.36], [0.1, 0.52]];
    const outline = [...half, ...half.map(([x, y]) => [-x, y]).reverse()];
    const inner = (k) => outline.map(([x, y]) => [x * k, (y + 0.1) * k - 0.1]);
    const rib = (x, y, z) => new THREE.Color(Math.round(Math.atan2(x, -z) * 3.2) % 2 ? '#3f2a1c' : '#6e4a2a');
    const vein = (points) => part(tube(points, (t) => 0.02 * (1 - t * 0.5), { steps: 6, sides: 5 }), '#8a6a2c', { ao: 0 });
    const twig = (points, r) => part(growth(points, r, 0.03, { steps: 8, sides: 7 }), '#5c3a24', { tip: '#b98a54', ao: 0 });
    const spray = (p, turn, l = 0.42) => part(leaf(l, l * 0.32), '#2f6b2c', { p, r: [0.1, 0, turn], ...LEAF });
    return diagonal(group(
      solid(part(bowl(outline, 0.32), rib, { ao: 0.3, vary: 0.1 }), wood()),
      solid(part(slab(inner(0.95), 0.07, 0.015), '#8f8a34', { p: [0, 0, 0.03], tip: '#f4e6a0', vary: 0.05, ao: 0.12 }), wood()),
      solid([
        part(tube(outline.map(([x, y]) => [x, y, 0.03]), 0.045, { closed: true, steps: 36, sides: 6 }), '#5c3a24', { tip: '#a87a48', ao: 0 }),
        // The neck is a bough as it grew, forked at its end.
        twig([[0, 0.4, 0.0], [0.02, 0.64, 0], [-0.02, 0.86, -0.02], [0.05, 1.02, -0.04], [0.2, 1.18, -0.06], [0.26, 1.34, -0.06]], 0.115),
        twig([[0, 0.88, -0.03], [-0.12, 1.02, -0.04], [-0.28, 1.1, -0.06]], 0.085),
        part(torus(0.155, 0.045, 11), '#5c3a24', { p: [0, 0.0, 0.07], tip: '#c99a5c', s: [1, 1.15, 1] }),
        part(box(0.32, 0.07, 0.08), '#4a2e20', { p: [0, -0.42, 0.09] }),
      ], bark()),
      solid([vein([[0.2, -0.05, 0.068], [0.3, 0.04, 0.068], [0.34, 0.14, 0.066]]), vein([[-0.2, -0.05, 0.068], [-0.3, 0.04, 0.068], [-0.34, 0.14, 0.066]]), vein([[0.18, -0.3, 0.068], [0.3, -0.2, 0.068], [0.38, -0.08, 0.066]]), vein([[-0.18, -0.3, 0.068], [-0.3, -0.2, 0.068], [-0.38, -0.08, 0.066]])], wood()),
      solid(part(cyl(0.14, 0.14, 0.02, 12).rotateX(Math.PI / 2), '#0f2018', { p: [0, 0, 0.066], s: [1, 1.15, 1] }), leather()),
      put(lit(ico(0.075, 0), '#5fffb0', 1.5), { p: [0, 0, 0.09] }),
      ...[-0.055, 0, 0.055].map((x) => put(lit(box(0.013, 1.2, 0.013), '#f4ffd8', 0.9), { p: [x, 0.19, 0.125] })),
      solid([spray([0.26, 1.3, -0.04], 0.1, 0.46), spray([0.23, 1.22, -0.02], -1.2, 0.42), spray([-0.28, 1.09, -0.04], 1.25, 0.42), spray([-0.24, 1.07, -0.02], 0.15, 0.4)], foliage()),
    ), { lean: 36, roll: -20, tilt: -14 });
  },
  'fo.armor': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0, 0.12, 1.0], '#8affb0', 1.4, 0.9);
    const brown = (i) => (i % 2 ? ['#3f271f', '#a27848'] : ['#4d3024', '#bd9058']);
    // Planks of bark stand around the chest, wide at the shoulders and narrow at the waist.
    const plank = (i) => {
      const a = i * 0.43;
      const top = 0.56 - Math.max(0, 0.3 - Math.abs(i) * 0.13) + s.rand() * 0.04;
      const [low, high] = brown(i + 4);
      return part(slab([[-0.145, top], [0, top + 0.05], [0.145, top - 0.02], [0.15, 0.1], [0.105, -0.52], [-0.105, -0.52], [-0.15, 0.1]], 0.13, 0.04), low, { p: [Math.sin(a) * 0.53, 0, Math.cos(a) * 0.36], r: [0.1 * Math.cos(a), a, -Math.sin(a) * 0.24], tip: high, vary: 0.12 });
    };
    const tasset = (i) => {
      const a = i * 0.62;
      return part(slab([[-0.17, 0.14], [0.17, 0.14], [0.19, -0.12], [0.02, -0.33], [-0.19, -0.14]], 0.12, 0.04), '#2b1a1a', { p: [Math.sin(a) * 0.46, -0.68, Math.cos(a) * 0.36], r: [-0.16 * Math.cos(a), a, Math.sin(a) * 0.2], tip: '#80573a', vary: 0.12 });
    };
    /** Three plates of bark over each shoulder, the highest on top. */
    const plates = (side) => [2, 1, 0].map((i) => {
      const [low, high] = brown(i);
      return part(slab([[-0.31, 0.12], [-0.05, 0.21], [0.29, 0.13], [0.3, -0.08], [0.03, -0.25], [-0.29, -0.1]], 0.17, 0.055), low, { p: [side * (0.6 + i * 0.12), 0.5 - i * 0.19, 0.14 - i * 0.02], r: [-0.42, side * 0.5, side * (-0.32 - i * 0.22)], s: 1.1 - i * 0.13, tip: high });
    });
    const cushion = (x, y, z, k, seed) => part(rough(ico(k, 2), k * 0.15, seed), '#33591f', { p: [x, y, z], s: [1.45, 0.62, 1.15], r: [0, 0, x > 0 ? -0.3 : 0.3], tip: '#b3d455', ao: 0.5, vary: 0.12 });
    /** A flat curtain of moss with an uneven hem, hanging over the edge of a plate. */
    const drape = (x, y, z, w, l, turn) => part(sheet((u, v) => [(u - 0.5) * w * (1 - v * 0.25), -v * l * (0.45 + 0.55 * Math.abs(Math.sin(u * 7.3 + x * 9))), 0.05 * Math.sin(Math.PI * u) + 0.05 * Math.sin(v * 2.4)], 7, 4), '#27481b', { p: [x, y, z], r: [-0.1, turn, x > 0 ? -0.3 : 0.3], tip: '#93bd44', ao: 0 });
    const leaf = (p, r, k = 1) => part(slab([[0, 0], [0.12 * k, 0.13 * k], [0.1 * k, 0.28 * k], [0, 0.44 * k], [-0.1 * k, 0.28 * k], [-0.12 * k, 0.13 * k]], 0.045, 0.016), '#2f6b2c', { p, r, tip: '#bfe46c' });
    const root = (points, r = 0.05) => part(tube(points, (t) => r * (1 - t * 0.55), { steps: 8, sides: 6 }), '#6b4426', { tip: '#c79a5e', ao: 0 });
    const oval = (parts) => parts.map((g) => g.scale(1, 1, 0.72));
    return put(group(
      solid(oval([part(lathe([[0.4, -0.55], [0.5, 0.1], [0.52, 0.4], [0.34, 0.46]], 10), '#1f121c')]), leather()),
      solid([...[-3, 3, -2, 2, -1, 1, 0].map(plank), ...[-1.4, 1.4, -0.5, 0.5].map(tasset), ...plates(-1), ...plates(1)], bark()),
      solid(oval([part(lathe([[0.5, -0.57], [0.555, -0.55], [0.555, -0.39], [0.5, -0.37]], 12), '#5a2a22')]), leather()),
      solid(part(slab([[-0.13, 0.11], [0.13, 0.11], [0.15, 0], [0.13, -0.11], [-0.13, -0.11], [-0.15, 0]], 0.1, 0.035), '#b8823c', { p: [0, -0.47, 0.42], tip: '#f4cf86' }), gold()),
      // A living root for a collar; four more hold the heart.
      solid([
        part(tube([[-0.38, 0.62, 0.12], [-0.28, 0.5, 0.36], [0, 0.31, 0.47], [0.28, 0.5, 0.36], [0.38, 0.62, 0.12]], 0.07, { steps: 12 }), '#7a5230', { tip: '#d8ad70' }),
        root([[-0.09, 0.14, 0.5], [-0.24, 0.24, 0.45], [-0.33, 0.2, 0.42], [-0.42, 0.29, 0.36]]), root([[0.09, 0.14, 0.5], [0.22, 0.2, 0.46], [0.34, 0.27, 0.42], [0.43, 0.24, 0.35]]),
        root([[-0.07, -0.06, 0.5], [-0.16, -0.15, 0.47], [-0.14, -0.27, 0.46], [-0.24, -0.36, 0.42]]), root([[0.07, -0.06, 0.5], [0.13, -0.18, 0.48], [0.22, -0.23, 0.45], [0.22, -0.36, 0.43]]),
        part(tube(Array.from({ length: 6 }, (_, i) => [Math.sin(i * 1.047) * 0.17, 0.05 + Math.cos(i * 1.047) * 0.18, 0.47]), 0.055, { closed: true, steps: 12 }), '#6b4426', { tip: '#c79a5e' }),
      ], wood()),
      solid(part(gem(0.14, 0.2, 6).rotateX(Math.PI / 2), '#2fd87c', { p: [0, 0.05, 0.49] }), jewel({ inner: '#b8ffd0', innerPower: 1.5 })),
      solid([
        cushion(-0.58, 0.69, 0.14, 0.24, 3), cushion(-0.82, 0.56, 0.17, 0.17, 6), cushion(0.6, 0.69, 0.14, 0.24, 21), cushion(0.83, 0.55, 0.17, 0.16, 24),
        drape(-0.62, 0.62, 0.45, 0.42, 0.3, -0.5), drape(-0.88, 0.48, 0.34, 0.24, 0.26, -0.8), drape(0.63, 0.61, 0.45, 0.4, 0.26, 0.5), drape(0.88, 0.47, 0.34, 0.24, 0.3, 0.8),
      ], moss()),
      solid([leaf([0.44, 0.7, 0.34], [0.4, 0.2, 0.1], 1.05), leaf([0.5, 0.7, 0.36], [0.7, 0, -0.95], 0.95)], moss({ grain: [5, 5, 5], bump: 0.4 })),
    ), { r: [6, -20, 0] });
  },
  'fo.helmet': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0, -0.12, 1.0], '#8affb0', 1.4, 0.7);
    const N = 11;
    // Shards of bark stand in a ring, the tallest in front, no two alike.
    const shard = (i) => {
      const a = (i / N) * Math.PI * 2;
      const front = (Math.cos(a) + 1) / 2;
      const h = 0.62 + front * 0.42 + (i % 2 ? -0.2 : 0.06) + s.rand() * 0.08;
      const lean = (s.rand() - 0.5) * 0.06;
      return part(slab([[-0.19, 0], [0.19, 0], [0.2, h * 0.5], [0.12, h * 0.78], [0.03 + lean, h], [-0.07, h * 0.86], [-0.18, h * 0.6]], 0.14, 0.04), i % 2 ? '#4d3024' : '#3f271f', { p: [Math.sin(a) * 0.6, -0.3, Math.cos(a) * 0.54], r: [0.16 * Math.cos(a), a, -0.16 * Math.sin(a)], tip: i % 2 ? '#c4965a' : '#a27848', vary: 0.12 });
    };
    const circle = (r, y, turn, wave) => tube(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.sin(a) * (r + 0.03 * Math.sin(a * 4 + turn)), y + wave * Math.sin(a * 4 + turn), Math.cos(a) * (r + 0.03 * Math.sin(a * 4 + turn)) * 0.9]; }), 0.062, { closed: true, steps: 48, sides: 6 });
    const cap = (x, y, z, k) => [part(cyl(0.035 * k, 0.045 * k, 0.16 * k, 6), '#c8b48c', { p: [x, y, z] }), part(lathe([[0.14 * k, 0], [0.13 * k, 0.05 * k], [0.07 * k, 0.11 * k], [0, 0.13 * k]], 9), '#b8442c', { p: [x, y + 0.06 * k, z], tip: '#ff9a5c' })];
    return put(group(
      solid(Array.from({ length: N }, (_, i) => shard(i)), bark()),
      solid([part(circle(0.7, -0.2, 0, 0.05), '#6b4426', { tip: '#d2a566', ao: 0 }), part(circle(0.7, -0.2, Math.PI, 0.05), '#5a3822', { tip: '#b98a50', ao: 0 }),
        part(tube(Array.from({ length: 6 }, (_, i) => [Math.sin(i * 1.047) * 0.18, -0.1 + Math.cos(i * 1.047) * 0.19, 0.71]), 0.055, { closed: true, steps: 12 }), '#6b4426', { tip: '#d2a566' })], wood()),
      solid(part(gem(0.15, 0.22, 6).rotateX(Math.PI / 2), '#2fd87c', { p: [0, -0.1, 0.74] }), jewel({ inner: '#b8ffd0', innerPower: 1.5 })),
      solid([part(leaf(0.52, 0.17), '#2f6b2c', { p: [-0.6, -0.16, 0.42], r: [0.1, -0.5, 0.5], ...LEAF }), part(leaf(0.4, 0.14), '#2f6b2c', { p: [-0.58, -0.18, 0.46], r: [0.3, -0.5, 1.7], ...LEAF }), part(leaf(0.42, 0.14), '#2f6b2c', { p: [0.62, -0.16, 0.38], r: [0.1, 0.5, -0.7], ...LEAF })], foliage()),
      solid(part(rough(ico(0.17, 2), 0.025, 9), '#33591f', { p: [0.42, -0.24, 0.55], s: [1.4, 0.6, 0.8], tip: '#b3d455', ao: 0.4 }), moss()),
      solid([...cap(0.36, -0.16, 0.66, 1), ...cap(0.5, -0.15, 0.58, 0.7)], leather()),
    ), { r: [20, -16, 0] });
  },
  'fo.gloves': (s) => {
    s.look({ fill: 0.93 });
    const FAT = 1.26;
    const glove = hand('#74462a', { curl: [0.1, 0.12, 0.16, 0.24], thumb: 0.8, spread: 0.8, fat: FAT, cuff: 0.34, vary: 0.07 });
    const smooth = THREE.MathUtils.smoothstep;
    // One briar, twice round the hand from the wrist up. Its last turn lies on the knuckles and carries the thorns.
    const limb = (y) => [0.15 + 0.115 * smooth(y, 0, 0.3), 0.13 - 0.02 * smooth(y, 0.2, 0.42)];
    const wind = (k) => { const y = -0.34 + k * 0.82; const a = 1.5 - k * 15.4; const [w, d] = limb(y); return new THREE.Vector3(Math.sin(a) * (w * FAT + 0.045), y + 0.07 * Math.sin(a), -Math.cos(a) * (d * FAT + 0.035)); };
    const [pale, red, c] = [new THREE.Color('#e4eca0'), new THREE.Color('#d01c3c'), new THREE.Color()];
    const thorn = (k, l, r) => {
      const p = wind(k);
      const out = new THREE.Vector3(p.x * 0.9, 0.2, p.z).normalize();
      const g = part(tube([[0, -0.03, 0], [0, l * 0.5, 0], [0, l, 0]], (t) => r * (1 - t) ** 0.8 + 0.002, { steps: 6, sides: 6 }), (x, y) => c.lerpColors(pale, red, smooth(y / l, 0.05, 0.5)), { ao: 0, vary: 0.06 });
      return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out)).translate(...p.toArray());
    };
    return put(group(
      solid([glove, part(strap(0.2, 0.17, 0.3, { flare: 0.86, lip: 0.035 }), '#5e3a24', { p: [0, -0.62, 0], tip: '#a8743e' })], leather()),
      solid(part(tube(Array.from({ length: 34 }, (_, i) => wind(i / 33)), 0.08, { steps: 90, sides: 7 }), '#5a8a24', { tip: '#d0ec84', ao: 0, vary: 0.1 }), wood({ rough: 0.5 })),
      solid([thorn(0.835, 0.3, 0.085), thorn(0.872, 0.34, 0.095), thorn(0.908, 0.36, 0.1), thorn(0.943, 0.34, 0.095), thorn(0.978, 0.3, 0.085)], bone({ rough: 0.4 })),
      solid(part(leaf(0.46, 0.18), '#2f6b2c', { p: [0.12, -0.32, -0.22], r: [-0.3, Math.PI, 1.15], ...LEAF }), foliage()),
    ), { r: [-6, 158, -26] });
  },
  'fo.boots': (s) => {
    s.look({ fill: 0.92 });
    const suede = (x, y) => new THREE.Color('#5a4326').lerp(new THREE.Color('#d0ae6c'), THREE.MathUtils.smoothstep(y, 0.02, 0.95));
    /** Outline of the foot standing across its length: how far forward, middle height, half width, half height. */
    const across = ([z, y, w, h]) => oval(w, h, 12, 0.9).map(([x, , q]) => [x, y + q, z]);
    const around = ([y, w, d, z]) => oval(w, d, 12, 0.95).map(([x, , q]) => [x, y, q + z]);
    /** A cuff of leaves folded down over the edge. */
    const flap = (i) => { const a = i * 0.785 + 0.4; return part(leaf(0.36, 0.15, 0.12).rotateX(2.45).rotateY(a), '#8fbc48', { p: [Math.sin(a) * 0.17, 0.95, Math.cos(a) * 0.2 - 0.03], tip: '#2f6b2c', ao: 0 }); };
    const boot = () => group(
      solid([
        part(loft([[-0.27, 0.17, 0.09, 0.1], [-0.2, 0.2, 0.17, 0.19], [0, 0.22, 0.19, 0.22], [0.22, 0.2, 0.21, 0.19], [0.44, 0.17, 0.19, 0.15], [0.62, 0.16, 0.13, 0.11], [0.75, 0.2, 0.07, 0.07], [0.82, 0.29, 0.045, 0.05], [0.79, 0.38, 0.025, 0.03]].map(across)), suede, { ao: 0.1, vary: 0.07 }),
        part(loft([[0.2, 0.175, 0.23, 0], [0.36, 0.15, 0.2, -0.02], [0.54, 0.15, 0.18, -0.03], [0.76, 0.18, 0.21, -0.03], [0.96, 0.2, 0.23, -0.03], [0.96, 0.15, 0.18, -0.03], [0.8, 0.13, 0.16, -0.03]].map(around)), suede, { ao: 0.1, vary: 0.07 }),
      ], leather({ rough: 0.85, tint: 0.34 })),
      solid(part(rough(loft([[-0.33, 0.02, 0.1, 0.07], [-0.22, 0.03, 0.2, 0.09], [0.1, 0.03, 0.23, 0.1], [0.42, 0.03, 0.22, 0.09], [0.62, 0.05, 0.14, 0.07], [0.72, 0.09, 0.05, 0.04]].map(across)), 0.018, 4), '#2f5a20', { tip: '#a8d050', ao: 0.4, vary: 0.14 }), moss()),
      solid([0, 1, 2, 3, 4, 5, 6, 7].map(flap), foliage()),
      solid([part(strap(0.165, 0.215, 0.07), '#4a2c20', { p: [0, 0.42, -0.02], tip: '#8a5a38' })], leather()),
      solid(part(gem(0.065, 0.1, 6).rotateX(Math.PI / 2), '#2fd87c', { p: [0, 0.45, 0.22] }), jewel({ inner: '#b8ffd0', innerPower: 1.5 })),
    );
    return put(group(put(boot(), { p: [0, 0, 0.26], r: [0, 66, 0] }), put(boot(), { p: [-0.3, 0.02, -0.3], r: [0, 44, 0] })), { r: [18, 0, 0] });
  },
  'fo.ring': (s) => {
    s.look({ fill: 0.92 });
    // A slice of a young tree: every year a dark line and a pale one.
    const years = [[0.36, 0.2], [0.4, 0.24], [0.47, 0.24], [0.49, 0.215], [0.52, 0.215], [0.54, 0.24], [0.62, 0.24], [0.64, 0.215], [0.67, 0.215], [0.69, 0.24], [0.79, 0.24], [0.81, 0.2]];
    const uneven = (g) => { const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const [x, z] = [pos.getX(i), pos.getZ(i)]; const a = Math.atan2(x, z); const k = 1 + 0.045 * Math.sin(a * 2 + 0.6) + 0.025 * Math.sin(a * 5); pos.setX(i, x * k); pos.setZ(i, z * k); } return g; };
    const flat = (g) => uneven(g).rotateX(Math.PI / 2);
    const [pale, dark, inner, c] = [new THREE.Color('#f2c67c'), new THREE.Color('#6a2f16'), new THREE.Color('#cf8a48'), new THREE.Color()];
    const grown = (x, y, z) => { const r = Math.hypot(x, y); const line = z < 0.228 && z > 0.2 && r > 0.42; return line ? c.copy(dark) : c.lerpColors(inner, pale, THREE.MathUtils.smoothstep(r, 0.35, 0.8)); };
    const crack = (deg, r0, r1, w) => part(slab([[r0, -w], [r1, -w * 0.15], [r1, w * 0.15], [r0, w]], 0.02, 0.004), '#3a1a12', { p: [0, 0, 0.236], r: [0, 0, deg / 57.3], ao: 0 });
    const tuft = (deg, k, seed) => part(rough(ico(k, 2), k * 0.16, seed), '#33591f', { p: [Math.cos(deg / 57.3) * 0.86, Math.sin(deg / 57.3) * 0.86, 0.08], s: [1.2, 1, 1.1], tip: '#b3d455', ao: 0.4 });
    return put(group(
      solid(part(flat(lathe([...years, [0.81, -0.2], [0.36, -0.2], [0.36, 0.2]], 34)), grown, { ao: 0, vary: 0.06 }), wood({ grain: [6, 6, 6], tint: 0.18 })),
      solid([crack(205, 0.38, 0.76, 0.045), crack(318, 0.38, 0.64, 0.03)], leather()),
      solid(part(rough(flat(lathe([[0.79, -0.23], [0.9, -0.2], [0.92, 0], [0.9, 0.2], [0.8, 0.235], [0.78, 0.18]], 26)), 0.022, 6), '#3f271f', { tip: '#a87c4c', ao: 0.1, vary: 0.14 }), bark()),
      solid([tuft(222, 0.15, 3), tuft(240, 0.12, 8), tuft(206, 0.1, 5)], moss()),
      solid(part(growth([[0.1, 0.84, 0.02], [0.12, 1.02, 0.04], [0.06, 1.2, 0.05]], 0.06, 0.035, { steps: 6 }), '#5c7a2c', { tip: '#a8c85a' }), wood()),
      solid([part(leaf(0.52, 0.18), '#2f6b2c', { p: [0.07, 1.16, 0.05], r: [0.2, 0, -0.95], ...LEAF }), part(leaf(0.46, 0.16), '#2f6b2c', { p: [0.07, 1.16, 0.05], r: [0.2, 0, 0.8], ...LEAF })], foliage()),
      solid(part(rough(ico(0.075, 1), 0.006, 2), '#1f9a68', { p: [0.06, 1.2, 0.1], tip: '#d8ffe8' }), jewel({ inner: '#a8ffd8', innerPower: 1.7 })),
    ), { r: [-6, -30, 0] });
  },
  'fo.necklace': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0.36, -0.42, 0.6], '#d8ff5a', 2.6, 1);
    const LID = { tip: '#e6c67a' };
    const shape = oval(0.42, 0.5, 14, 1).map(([x, , y]) => [x, y]);
    const shell = (inside) => [
      solid([part(slab(shape, 0.12, 0.045), '#7a5a24', LID), part(tube(shape.map(([x, y]) => [x * 0.93, y * 0.93, 0.08]), 0.05, { closed: true, steps: 28, sides: 6 }), '#8a6628', { ...LID, ao: 0 })], gold()),
      solid(part(slab(shape.map(([x, y]) => [x * 0.82, y * 0.82]), 0.04, 0.01), inside[0], { p: [0, 0, 0.06], tip: inside[1], ao: 0.1 }), steel({ metal: 0.2, rough: 0.6 })),
    ];
    const wing = (side) => part(leaf(0.4, 0.13, 0), '#8fc8a0', { p: [side * 0.04, 0.05, 0.17], r: [0.25, 0, side * -0.85], tip: '#f0ffe8', ao: 0 });
    // The firefly rests in the open half; what shines is its tail.
    const fly = group(
      solid([wing(-1), wing(1)], cloth({ inner: '#d8ffb0', innerPower: 0.6 })),
      solid([part(ico(0.1, 1), '#2c1c22', { p: [0, 0.07, 0.17], s: [0.9, 1.1, 0.9], tip: '#7a4a38' }), part(ico(0.075, 1), '#2c1c22', { p: [0, 0.2, 0.17], tip: '#8a3a2c' })], leather()),
      put(lit(lathe([[0, -0.24], [0.08, -0.2], [0.12, -0.1], [0.12, 0.0], [0.07, 0.08], [0, 0.09]], 9), '#d6ff3a', 1.7, 0.35), { p: [0, -0.07, 0.19] }),
      put(halo(0.42, { color: '#c8ff4a', power: 0.7 }), { p: [0, -0.14, 0.24] }),
    );
    const vine = (side) => part(tube([[side * 0.03, 0.1, 0], [side * 0.18, 0.42, 0], [side * 0.46, 0.78, -0.02], [side * 0.6, 1.12, -0.05]], 0.05, { steps: 14, sides: 6, twist: 6 }), '#4a6a24', { tip: '#a8c85a', ao: 0 });
    return put(group(
      put(group(...shell(['#7a3f2c', '#c07a4c']), solid([part(leaf(0.62, 0.2, 0), '#b88a34', { p: [0, -0.32, 0.09], tip: '#ffeaa8', ao: 0 })], gold())), { p: [-0.4, -0.38, 0.12], r: [0, 24, 0] }),
      put(group(...shell(['#142c22', '#2c5a40']), fly), { p: [0.4, -0.38, 0.04], r: [0, -14, 0] }),
      solid([part(cyl(0.06, 0.06, 0.5, 8), '#8a6628', { p: [0, -0.38, 0], ...LID }), part(torus(0.1, 0.04, 10), '#8a6628', { p: [0, 0.02, 0], ...LID })], gold()),
      solid([vine(-1), vine(1), part(leaf(0.3, 0.11), '#2f6b2c', { p: [-0.36, 0.66, 0.03], r: [0.1, 0, 1.1], ...LEAF }), part(leaf(0.3, 0.11), '#2f6b2c', { p: [0.44, 0.76, 0.03], r: [0.1, 0, -1.3], ...LEAF })], foliage()),
    ), { r: [6, 0, 0] });
  },
  'fo.artifact': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0, -0.4, 0.2], GEM.forest, 2, 1);
    const wall = (k) => [[0, -0.74], [0.46, -0.74], [0.58, -0.62], [0.6, -0.44], [0.52, -0.16], [0.36, 0.12], [0.22, 0.34], [0.17, 0.46], [0.18, 0.6]].map(([r, y]) => [r * k, y]);
    // One sound, over and over: each ring a little smaller and fainter than the last.
    const echo = [[-0.5, 0.45, 0.045, 1.9], [-0.23, 0.37, 0.036, 1.2], [0.0, 0.27, 0.03, 0.8], [0.2, 0.18, 0.024, 0.5]].map(([y, r, w, power]) => put(ring(r, w, { color: '#6fffc0', power }), { p: [0, y, 0], r: [-90, 0, 0] }));
    return put(group(
      solid(part(lathe(wall(0.96), 16, Math.PI).rotateY(Math.PI / 2), '#0c3a34', { tip: '#1f6a54', ao: 0 }), jewel({ inner: '#3fd8a0', innerPower: 0.2, sky: 0.3 })),
      ...echo,
      put(lit(ico(0.1, 1), '#c8ffe4', 2, 0.4), { p: [0, -0.5, 0] }), put(halo(0.34, { color: '#5fffb8', power: 0.7 }), { p: [0, -0.48, 0.1] }),
      solid(part(lathe(wall(1), 16), '#bfeedd', { vary: 0.05, ao: 0 }), glass({ inner: '#b8ffe0', innerPower: 0.45 })),
      solid([part(lathe([[0.18, 0.54], [0.25, 0.56], [0.25, 0.64], [0.19, 0.66]], 12), '#7fc0a4', { tip: '#e8fff4' })], jewel({ sky: 0.6, innerPower: 0.3 })),
      solid(part(rough(lathe([[0.15, 0.5], [0.17, 0.66], [0.21, 0.72], [0.22, 0.9], [0.15, 0.95], [0, 0.96]], 10), 0.012, 3), '#6b4426', { tip: '#d8ac6c' }), wood()),
      solid([...[0.44, 0.5].map((y) => part(torus(0.215, 0.034, 14).rotateX(Math.PI / 2), '#8a6a3a', { p: [0, y, 0], tip: '#e0c284', ao: 0 }))], cloth()),
      solid([part(leaf(0.46, 0.17), '#2f6b2c', { p: [0.2, 0.46, 0.12], r: [0.4, 0, -2.1], ...LEAF }), part(leaf(0.36, 0.14), '#2f6b2c', { p: [0.17, 0.47, 0.16], r: [0.5, 0, -2.9], ...LEAF })], foliage()),
      put(lit(sheet((u, v) => { const a = -0.85 + u * 0.2 * Math.sin(Math.PI * v); const y = 0.06 - v * 0.58; const r = 0.42 + 0.19 * v ** 0.6; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, 2, 6), '#eafff4', 1.3)),
    ), { r: [17, 0, -8] });
  },
};
