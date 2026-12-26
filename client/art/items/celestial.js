/** Equipment of the celestial ruins: ivory marble, gold, night-blue enamel, and light where something is missing. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blade, chain, cloth, cut, cyl, diagonal, gem, gold, group, hand, ico, jewel, lathe, leather, loft, octa, oval, part, put, rough, sheet, slab, solid, steel, stone, surface, taper, torus, tube, wrap } from '../kit.js';
import { band, halo, lit, star } from '../light.js';

const GOLD = { tip: '#ffe6a0' };
const IVORY = { tip: '#fff8e8' };
const marble = (o) => surface({ rough: 0.42, grain: [3, 3, 3], tint: 0.14, bump: 0.25, puff: 0.5, inner: '#ffd8a0', innerPower: 0.12, ...o });
const enamel = (o) => steel({ metal: 0.2, rough: 0.35, tint: 0.24, sky: 0.8, ...o });

export default {
  'ce.sword': (s) => {
    s.look({ fill: 0.92 });
    // A gold line parts day from night. The guard is the arc the sun climbs, with the sun at noon in its middle.
    const [day, noon, night, deep, c] = [new THREE.Color('#f0dcb4'), new THREE.Color('#fffaf0'), new THREE.Color('#4a5ce8'), new THREE.Color('#1c1a66'), new THREE.Color()];
    const half = (x, y) => (x < 0 ? c.lerpColors(day, noon, THREE.MathUtils.smoothstep(y, 0.1, 1.3)) : c.lerpColors(deep, night, THREE.MathUtils.smoothstep(x, 0.0, 0.2)));
    const rows = [[0.06, -0.17, 0.17], [0.3, -0.18, 0.18], [0.76, -0.26, 0.26], [1.02, -0.275, 0.275], [1.26, -0.2, 0.2], [1.62, 0, 0]];
    const on = (t, r) => { const a = Math.PI * (1.06 + t * 0.88); return { p: [Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0], a }; };
    const ticks = [0.08, 0.21, 0.34, 0.66, 0.79, 0.92].map((t) => part(slab([[-0.05, -0.08], [0.05, -0.08], [0.03, 0.08], [-0.03, 0.08]], 0.1, 0.02), '#b87a24', { p: on(t, 0.67).p, r: [0, 0, on(t, 0.67).a - Math.PI / 2], ...GOLD }));
    s.lamp([0, 0.0, 0.7], '#ffdc80', 1.6, 0.9);
    return diagonal(group(
      solid(part(blade(rows, 0.16, 0), half, { ao: 0, vary: 0.05 }), steel({ metal: 0.1, rough: 0.35, tint: 0.08 })),
      solid([
        part(slab([[-0.032, 0.1], [0.032, 0.1], [0.024, 1.2], [0, 1.4], [-0.024, 1.2]], 0.19, 0.01), '#e0a03c', GOLD),
        part(tube(Array.from({ length: 13 }, (_, i) => on(i / 12, 0.56).p), (t) => 0.085 - 0.035 * Math.abs(t * 2 - 1), { sides: 6, steps: 20, squash: 1.4 }), '#a86c1c', { ...GOLD, ao: 0 }), ...ticks,
        part(torus(0.16, 0.05, 12), '#b87a24', { p: [0, -0.06, 0.02], s: [1, 1, 1.6], ...GOLD }),
        part(lathe([[0.03, -0.74], [0.11, -0.7], [0.13, -0.61], [0.07, -0.54]], 8), '#b87a24', GOLD),
      ], gold()),
      solid([part(cyl(0.075, 0.065, 0.42, 8), '#26246c', { p: [0, -0.38, 0] }), ...wrap(0.075, -0.57, -0.2, 4, '#5a58c0', 0.032)], leather()),
      put(lit(ico(0.13, 1), '#ffd46a', 1.8, 0.3), { p: [0, -0.06, 0.04] }),
    ), { lean: -36, roll: -14 });
  },
  'ce.daggers': () => {
    // Two moons hooked into each other, one waxing and one waning, each with a grip round its middle.
    const [R, TIP, D] = [0.64, 0.8, 0.34];
    const inner = Math.hypot(R * Math.cos(TIP) - D, R * Math.sin(TIP));
    const open = Math.atan2(R * Math.sin(TIP), R * Math.cos(TIP) - D);
    const rim = (u, r, from, x) => { const a = from + u * (Math.PI * 2 - from * 2); return [x + Math.cos(a) * r, Math.sin(a) * r]; };
    const face = (side) => sheet((u, v) => {
      const [[a, b], [e, f]] = [rim(u, inner, open, D), rim(u, R, TIP, 0)];
      const high = Math.sin(Math.PI * u) ** 0.5;
      return [a + (e - a) * v, b + (f - b) * v, side * [0.03, 0.1, 0.075, 0][Math.round(v * 3)] * high];
    }, 22, 3);
    const middle = (t, r = (R + inner - D) / 2) => { const a = Math.PI + t; return [Math.cos(a) * r, Math.sin(a) * r, 0]; };
    const moon = (low, tip, cord) => group(
      solid([1, -1].map((side) => part(face(side), low, { tip, ao: 0, vary: 0.06 })), steel({ metal: 0.2, rough: 0.35, tint: 0.1, inner: '#ffe8c0', innerPower: 0.2 })),
      solid(part(tube([-0.3, -0.15, 0, 0.15, 0.3].map((t) => middle(t)), 0.19, { sides: 8, steps: 6, squash: 0.75 }), cord[0], { tip: cord[1], ao: 0 }), leather()),
      solid([-0.36, 0.36].map((t) => part(torus(0.2, 0.05, 10).rotateX(Math.PI / 2), '#b87a24', { p: middle(t), r: [0, 0, t], ...GOLD, s: [1, 1, 0.8] })), gold()),
    );
    return group(
      put(moon('#e8dcc4', '#ffffff', ['#26246c', '#6a68d8']), { p: [-0.03, 0.34, 0.12], r: [10, 12, -45] }),
      put(moon('#e8a02c', '#ffe79a', ['#26246c', '#6a68d8']), { p: [0.03, -0.34, -0.12], r: [10, 12, 135] }),
    );
  },
  'ce.staff': (s) => {
    s.look({ fill: 0.94 });
    // A small sun, and two worlds going round it on hoops of brass.
    const C = 0.84;
    const hoop = (r, tilt, w) => part(torus(r, w, 28), '#b87a24', { p: [0, C, 0], r: tilt, ...GOLD, ao: 0 });
    const world = (r, tilt, a, size, low, tip) => { const p = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0).applyEuler(new THREE.Euler(...tilt)); return part(ico(size, 2), low, { p: [p.x, p.y + C, p.z], tip, ao: 0, vary: 0.06 }); };
    const [A, B] = [[1.2, 0.3, 0], [0.25, 0.9, 0]];
    s.lamp([0, C - 0.1, 0.5], '#ffd070', 2, 1.4);
    return diagonal(group(
      solid(part(lathe([[0.07, -0.86], [0.09, -0.4], [0.1, 0.1], [0.08, 0.3]], 8), '#b8a68a', IVORY), marble()),
      solid([
        hoop(0.66, A, 0.055), hoop(0.6, B, 0.055),
        part(lathe([[0.08, 0.04], [0.18, 0.09], [0.21, 0.18], [0.1, 0.27]], 8), '#b87a24', GOLD), part(lathe([[0.07, -0.42], [0.14, -0.37], [0.14, -0.28], [0.07, -0.23]], 8), '#b87a24', GOLD), part(lathe([[0, -1.08], [0.15, -0.92], [0.1, -0.8]], 8), '#b87a24', GOLD),
        part(cyl(0.036, 0.036, 1.2, 6), '#b87a24', { p: [0, C, 0], ...GOLD }), part(octa(0.12), '#b87a24', { p: [0, C + 0.68, 0], ...GOLD }),
      ], gold()),
      solid([world(0.66, A, 3.55, 0.22, '#1c2c98', '#8fb4ff'), world(0.66, A, 0.1, 0.16, '#8a2c54', '#ffb8a0')], enamel()),
      put(lit(ico(0.27, 2), '#ffc23a', 1.7, 0.35), { p: [0, C, 0] }), put(halo(0.5, { color: '#ffb84a', power: 0.5 }), { p: [0, C, 0.1] }),
    ), { lean: -38, roll: 14 });
  },
  'ce.mace': (s) => {
    s.look({ fill: 0.94 });
    // A stone out of the sky, split by its own heat. What it trails stands behind it like a flag.
    const rock = rough(ico(0.62, 1), 0.075, 5).attributes.position;
    const [low, high, hot, c] = [new THREE.Color('#1c1a4e'), new THREE.Color('#8078d4'), new THREE.Color('#ff9a3a'), new THREE.Color()];
    const shape = new THREE.BufferGeometry().setAttribute('position', rock);
    const ball = (x, y) => c.lerpColors(low, high, THREE.MathUtils.smoothstep(y - x * 0.7, -0.5, 0.8)).lerp(hot, 0.55 * THREE.MathUtils.smoothstep(-x + y * 0.5, 0.5, 0.75));
    const crack = (line, z, power = 2) => lit(slab([...line.map(([x, y, w]) => [x + w * 0.6, y - w]), ...line.map(([x, y, w]) => [x - w * 0.6, y + w]).reverse()], 0.5, 0.01).translate(0, 0, z), '#ffd86a', power, 0.55);
    /** One tongue of the tail: `w` wide at the stone, `l` long, bent upwards. */
    const tail = (w, l, bend, z) => loft(Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      const [x, y] = [-t * l, bend * t * t];
      const h = w * (1 - t) ** 0.75 * (1 + 0.16 * Math.sin(t * 7 + z * 9)) + 0.004;
      const n = 2 * bend * t / l;
      return [[x - n * h, y - h, z], [x, y, z + h * 0.42], [x + n * h, y + h, z], [x, y, z - h * 0.42]];
    }));
    const fire = (inner, k) => jewel({ inner, innerPower: k, sky: 0.3, rough: 0.5 });
    s.lamp([0.35, 0.75, 1.0], '#ff9a3c', 1.2, 0.9);
    const HX = 0.44;
    const HY = 0.5;
    return group(
      put(group(
        solid(part(tail(0.56, 1.62, 0.5, -0.1), '#c8380c', { tip: '#ff9a2c', ao: 0 }), fire('#ff6a1a', 0.7)),
        solid(part(tail(0.4, 1.22, 0.36, 0.06), '#ff9a1c', { tip: '#ffc850', ao: 0 }), fire('#ffb030', 0.8)),
        lit(tail(0.24, 0.92, 0.24, 0.2), '#fff0c0', 1.7, 0.4),
      ), { p: [HX - 0.18, HY + 0.12, -0.05], r: [0, 0, -14] }),
      put(group(
        solid(part(shape, ball, { vary: 0.16, ao: 0 }), stone({ bump: 0.6 })),
        crack([[-0.42, 0.24, 0.01], [-0.26, 0.12, 0.05], [-0.14, 0.14, 0.06], [0.0, -0.06, 0.08], [0.16, -0.08, 0.06], [0.26, -0.3, 0.045], [0.24, -0.44, 0.01]], 0.42),
        crack([[-0.02, 0.46, 0.01], [0.1, 0.32, 0.045], [0.26, 0.28, 0.055], [0.36, 0.1, 0.045], [0.48, 0.06, 0.01]], 0.36),
      ), { p: [HX, HY, 0.1] }),
      put(group(
        solid(part(lathe([[0.1, -1.4], [0.095, -1.0], [0.12, -0.1]], 8), '#7a86b4', { tip: '#eef2ff', ao: 0 }), steel()),
        solid([part(cyl(0.125, 0.125, 0.5, 8), '#1f1f6c', { p: [0, -1.28, 0] }), ...wrap(0.127, -1.5, -1.06, 4, '#4a4ab8', 0.046)], leather()),
        solid([part(lathe([[0, -1.78], [0.17, -1.7], [0.19, -1.58], [0.11, -1.5]], 8), '#b87a24', GOLD), part(lathe([[0.1, -1.06], [0.17, -1.03], [0.17, -0.94], [0.1, -0.9]], 8), '#b87a24', GOLD), part(lathe([[0.1, -0.7], [0.22, -0.64], [0.34, -0.5], [0.3, -0.42]], 9), '#b87a24', GOLD)], gold()),
      ), { p: [HX, HY, 0], r: [0, 20, -45] }),
    );
  },
  'ce.lute': (s) => {
    s.look({ fill: 0.94 });
    // Only the frame of a lute is left. What was wood is open sky, and the strings are light.
    const half = [[0.05, -0.66], [0.3, -0.58], [0.47, -0.38], [0.51, -0.12], [0.42, 0.14], [0.24, 0.36], [0.09, 0.54]];
    const pear = [...half, ...half.map(([x, y]) => [-x, y]).reverse()];
    const hoop = (k, z, r, o) => tube(pear.map(([x, y]) => [x * k, y * k, z]), r, { closed: true, steps: 40, sides: 6, ...o });
    s.lamp([0, -0.3, 0.6], '#ffe9a0', 1.6, 1.2);
    return diagonal(group(
      solid(part(hoop(1, -0.06, 0.085, { squash: 1.6 }), '#1c1c78', { tip: '#5a68f0', ao: 0 }), enamel()),
      solid([part(taper(0.13, 0.17, 0.66, 0.11, 0.14), '#b09c80', { p: [0, 0.8, 0], ...IVORY }), part(taper(0.15, 0.14, 0.42, 0.09, 0.12), '#b09c80', { p: [0, 1.2, -0.15], r: [-0.95, 0, 0], ...IVORY })], marble()),
      solid([
        part(hoop(1, 0.09, 0.042), '#b87a24', { ...GOLD, ao: 0 }),
        part(tube([[-0.46, -0.32, 0.02], [-0.22, -0.42, 0.06], [0, -0.45, 0.08], [0.22, -0.42, 0.06], [0.46, -0.32, 0.02]], 0.055, { sides: 6, steps: 10 }), '#b87a24', { ...GOLD, ao: 0 }),
        ...[-1, 1].flatMap((side) => [0, 1, 2].map((i) => part(octa(0.075), '#b87a24', { p: [side * 0.15, 1.1 + i * 0.085, -0.05 - i * 0.11], s: [1.2, 0.8, 0.8], ...GOLD }))),
        part(slab([[-0.1, -0.05], [0.1, -0.05], [0.08, 0.05], [-0.08, 0.05]], 0.2, 0.02), '#b87a24', { p: [0, 1.08, 0], ...GOLD }), part(octa(0.11), '#b87a24', { p: [0, 1.38, -0.36], ...GOLD }),
      ], gold()),
      ...[-2, -1, 0, 1, 2].map((i) => { const [a, b] = [new THREE.Vector3(i * 0.03, 1.08, 0.11), new THREE.Vector3(i * 0.125, -0.42, 0.12)]; const m = a.clone().add(b).divideScalar(2); return put(lit(cyl(0.012, 0.022, a.distanceTo(b), 5), '#ffe08a', 2.4, 0.4), { p: m.toArray(), r: [0, 0, (Math.atan2(b.x - a.x, a.y - b.y) * 180) / Math.PI] }); }),
    ), { lean: 38, roll: 24 });
  },
  'ce.helmet': (s) => {
    s.look({ fill: 0.94 });
    // Five moons stand round a thin band, from the first sliver over the full one to the last.
    const at = (a, y, r = 0.68) => [Math.sin(a) * r, y, Math.cos(a) * r];
    const [pale, dark, c] = [new THREE.Color('#fff4d8'), new THREE.Color('#2a2c96'), new THREE.Color()];
    /** `shade`: how far night has come over it from the side, 0 for a full moon. */
    const moon = (a, size, shade, y = 0.22) => { const [x, h, z] = at(a, y + size); return part(ico(size, 3), (u, v) => c.lerpColors(pale, dark, shade ? THREE.MathUtils.smoothstep((-Math.sign(a) * (u - x)) / size + 0.45 * ((v - h) / size) ** 2, 0.62 - shade * 1.5, 0.78 - shade * 1.5) : 0), { p: [x, h, z], ao: 0, vary: 0.04 }); };
    s.lamp([0, 0.45, 1.4], '#ffeeb0', 1.2, 1.0);
    return put(group(
      solid([
        part(lathe([[0.62, -0.14], [0.7, -0.14], [0.75, 0.0], [0.72, 0.14], [0.64, 0.14], [0.62, -0.14]], 22), '#b87a24', { ...GOLD, ao: 0.1 }),
        ...[[0, 0.11], [-0.66, 0.08], [0.66, 0.08], [-1.25, 0.06], [1.25, 0.06]].map(([a, r]) => part(lathe([[r * 1.3, 0.1], [r * 0.6, 0.18], [r * 1.5, 0.28]], 8), '#b87a24', { p: at(a, 0), ...GOLD })),
      ], gold()),
      solid(Array.from({ length: 9 }, (_, i) => part(octa(0.075), '#3a44c8', { p: at((i - 4) * 0.38, 0.0, 0.73), s: [0.8, 1.2, 0.8], tip: '#9ab4ff' })), jewel()),
      solid([moon(-0.66, 0.19, 0.5), moon(0.66, 0.19, 0.5), moon(-1.25, 0.14, 0.95), moon(1.25, 0.14, 0.95)], marble()),
      solid(moon(0, 0.27, 0), marble({ inner: '#fff0b8', innerPower: 0.9 })), put(halo(0.46, { color: '#ffe9a0', power: 0.5 }), { p: at(0, 0.49, 0.7) }),
    ), { r: [20, -10, 4] });
  },
  'ce.armor': (s) => {
    s.look({ fill: 0.94 });
    // The night sky with a collar. It stands open in front; the chart is stitched on the broad side.
    const profile = [[0, 0.26, 0.6], [0.07, 0.5, 0.56], [0.15, 0.7, 0.42], [0.3, 0.73, 0.18], [0.6, 0.8, -0.28], [1, 1.0, -0.9]];
    const along = (v) => { const i = v >= 1 ? profile.length - 2 : profile.findLastIndex(([t]) => t <= v); const [[t0, r0, y0], [t1, r1, y1]] = [profile[i], profile[i + 1]]; const k = (v - t0) / (t1 - t0); return [r0 + (r1 - r0) * k, y0 + (y1 - y0) * k]; };
    /** The cloth at `a`, counted from the front, and `v` down from the neck. */
    const drape = (a, v, out = 0) => {
      const [r, y] = along(v);
      const k = r + (0.08 * Math.sin(a * 6 + 0.6) + 0.03 * Math.sin(a * 13)) * Math.max(0, v - 0.18) + out;
      return [Math.sin(a) * k + 0.1 * v * v, y - 0.06 * v * Math.cos(a * 3), Math.cos(a) * k * 0.6];
    };
    const gap = (v) => 0.16 + 0.36 * v ** 1.3;
    const spread = (u, v) => gap(v) + u * (Math.PI * 2 - 2 * gap(v));
    const [deep, blue, c] = [new THREE.Color('#17175e'), new THREE.Color('#4650e4'), new THREE.Color()];
    const night = (x, y) => c.lerpColors(blue, deep, THREE.MathUtils.smoothstep(x * 0.7 - y * 0.5, -0.5, 0.7));
    const hem = (side) => part(sheet((u, v) => drape((side > 0 ? 1 : -1) * (gap(v) + (u - 0.15) * 0.09), v, 0.02), 1, 16), '#b87a24', { ...GOLD, ao: 0 });
    const chart = [[0.62, 0.3], [0.86, 0.36], [0.92, 0.5], [1.12, 0.57], [0.94, 0.78], [1.26, 0.88], [1.42, 0.66]];
    const pin = ([a, v]) => { const [x, y, z] = drape(a, v, 0.05); return new THREE.Vector3(x, y, z); };
    const lines = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]].map(([i, j]) => lit(tube([pin(chart[i]), pin(chart[i].map((x, n) => (x + chart[j][n]) / 2)), pin(chart[j])], 0.015, { sides: 4, steps: 6 }), '#ffd878', 1.5, 0.1));
    const wing = (side) => slab([[0, 0], [0.3, -0.02], [0.4, 0.5], [0.12, 0.38], [-0.02, 0.14]].map(([x, y]) => [x * side, y]), 0.08, 0.03);
    return put(group(
      solid(part(sheet((u, v) => drape(spread(u, v), v), 56, 16), night, { ao: 0, vary: 0.06 }), cloth({ grain: [3, 5, 3], tint: 0.14 })),
      solid(part(sheet((u, v) => drape(spread(u, v), v, -0.05), 40, 10), '#2a0f3e', { ao: 0 }), cloth()),
      solid([hem(1), hem(-1), part(sheet((u, v) => drape(spread(u, 1), 0.95 + v * 0.06, 0.02), 56, 1), '#b87a24', { ...GOLD, ao: 0 })], gold()),
      // The collar stands up behind the neck and folds open in front.
      solid([part(sheet((u, v) => { const a = 0.75 + u * (Math.PI * 2 - 1.5); const r = 0.27 + 0.15 * v; return [Math.sin(a) * r * 1.1, 0.56 + v * (0.4 + 0.06 * Math.cos(a)), Math.cos(a) * r * 0.85]; }, 16, 3), '#b8a486', { ...IVORY, ao: 0 }), ...[-1, 1].map((side) => part(wing(side), '#b8a486', { p: [side * 0.1, 0.5, 0.26], r: [-0.12, side * 0.5, side * -0.12], ...IVORY }))], marble()),
      solid([part(torus(0.13, 0.045, 10), '#b87a24', { p: [0, 0.42, 0.42], r: [-0.3, 0, 0], ...GOLD }), ...[-1, 1].map((side) => part(slab([[-0.2, 0.06], [0.2, 0.09], [0.2, -0.09], [-0.2, -0.06]], 0.08, 0.03), '#b87a24', { p: [side * 0.28, 0.44, 0.37], r: [-0.3, side * 0.5, side * 0.05], ...GOLD }))], gold()),
      solid(part(gem(0.11, 0.15, 6).rotateX(Math.PI / 2), '#ffd878', { p: [0, 0.42, 0.45], r: [-0.3, 0, 0] }), jewel()),
      ...lines, ...chart.map((x, i) => put(star([0.14, 0.12, 0.13, 0.18, 0.13, 0.14, 0.16][i], { color: '#fff0c0', power: 2.2, thin: 0.36 }), { p: pin(x).add(new THREE.Vector3(0, 0, 0.05)).toArray() })),
    ), { r: [8, -30, 0] });
  },
  'ce.gloves': (s) => {
    s.look({ fill: 0.94 });
    // Plates of ivory that have let go of each other. Only light keeps the shape of a hand.
    const pose = { curl: [0.12, 0.16, 0.24, 0.34], thumb: 0.8, spread: 0.7 };
    const inner = hand('#ffd070', { ...pose, fat: 0.92, cuff: 0.34 });
    const plate = ([name, joint, m, l, w]) => part(loft([[0.1, 1.2], [0.24, 1.42], [0.78, 1.36], [0.9, 1.1]].map(([y, k]) => oval(w * k, w * k, 8).map(([x, , z]) => [x, y * l, z]))).translate(0, joint * 0.05 + 0.03, 0).applyMatrix4(m), '#7d6a70', { tip: '#fff2d8', ao: 0, vary: 0.05 });
    const cap = ([, joint, m, l, w]) => (joint < 2 ? [] : [part(octa(w * 0.9), '#b87a24', { ...GOLD, s: [1, 1.3, 1] }).translate(0, l * 1.36, 0).applyMatrix4(m)]);
    const back = slab([[-0.24, 0.12], [-0.27, 0.34], [-0.19, 0.44], [0, 0.48], [0.19, 0.46], [0.26, 0.36], [0.2, 0.12], [0, 0.04]], 0.12, 0.05);
    s.lamp([0, 0.2, 0.5], '#ffd070', 1, 1);
    return put(group(
      lit(mergeGeometries(inner.map((g) => { const k = g.clone(); k.deleteAttribute('color'); return k; })), '#ffb02c', 1.9, 0.3),
      solid([...inner.bones.map(plate), part(back, '#7d6a70', { p: [0, 0.02, -0.12], tip: '#fff2d8', vary: 0.05 }), part(lathe([[0.18, -0.36], [0.22, -0.33], [0.27, -0.14], [0.24, -0.1]], 10), '#7d6a70', { s: [1, 1, 0.85], tip: '#fff2d8' })], marble()),
      solid([
        ...inner.bones.flatMap(cap),
        part(lathe([[0.22, -0.56], [0.35, -0.54], [0.33, -0.44], [0.22, -0.41]], 12), '#b87a24', { s: [1, 1, 0.85], ...GOLD }),
        part(slab([[-0.1, 0], [0, 0.13], [0.1, 0], [0, -0.13]], 0.08, 0.03), '#b87a24', { p: [0, 0.28, -0.2], ...GOLD }),
      ], gold()),
      solid(part(gem(0.055, 0.08, 6).rotateX(-Math.PI / 2), '#7f8cff', { p: [0, 0.28, -0.25] }), jewel()),
    ), { r: [-8, 160, -20] });
  },
  'ce.boots': (s) => {
    s.look({ fill: 0.94 });
    /** One outline of the boot: height, middle, half length, half width; its toe towards +X. */
    const row = ([y, x, l, w]) => Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * Math.PI * 2; return [x + Math.cos(a) * l, y, Math.sin(a) * w * (1 - 0.32 * Math.max(0, Math.cos(a)) ** 3)]; });
    const boot = (dim) => group(
      solid([
        part(loft([[0.1, 0.17, 0.5, 0.235], [0.2, 0.17, 0.5, 0.235], [0.3, 0.13, 0.45, 0.225], [0.42, 0.04, 0.32, 0.21], [0.56, -0.03, 0.235, 0.2], [0.72, -0.05, 0.22, 0.2]].map(row)), dim ? '#141a5c' : '#1b2278', { tip: dim ? '#3a4cb8' : '#5a70ec', ao: 0, vary: 0.08 }),
        part(loft([[0.88, -0.05, 0.225, 0.205], [1.12, -0.05, 0.25, 0.23], [1.34, -0.05, 0.28, 0.255], [1.5, -0.05, 0.3, 0.27]].map(row)), dim ? '#141a5c' : '#1b2278', { tip: dim ? '#3a4cb8' : '#5a70ec', ao: 0, vary: 0.08 }),
      ], leather({ rough: 0.42 })),
      solid([
        part(loft([[-0.02, 0.18, 0.52, 0.245], [0.02, 0.18, 0.55, 0.265], [0.12, 0.18, 0.54, 0.26], [0.15, 0.18, 0.5, 0.24]].map(row)), '#b8a486', { ...IVORY, ao: 0 }),
        // A cap of marble over the toe.
        ...cut(part(loft([[0.12, 0.18, 0.52, 0.255], [0.24, 0.17, 0.51, 0.25], [0.34, 0.12, 0.45, 0.24], [0.43, 0.04, 0.34, 0.2]].map(row)), '#b8a486', { ...IVORY, ao: 0 }), [1, 0.35, 0], 0.42),
        // The cuff opens like the capital of a column.
        part(loft([[1.36, -0.05, 0.29, 0.265], [1.42, -0.05, 0.36, 0.33], [1.58, -0.05, 0.42, 0.385], [1.64, -0.05, 0.4, 0.365], [1.62, -0.05, 0.3, 0.27], [1.4, -0.05, 0.26, 0.24]].map(row), false), '#b8a486', { ...IVORY, ao: 0.1 }),
      ], marble()),
      solid(part(loft([[1.45, -0.05, 0.28, 0.25], [1.46, -0.05, 0.28, 0.25]].map(row)), '#0c0a2c', { ao: 0 }), leather()),
      solid([part(loft([[0.7, -0.05, 0.24, 0.215], [0.73, -0.05, 0.275, 0.25], [0.87, -0.05, 0.275, 0.25], [0.9, -0.05, 0.24, 0.215]].map(row)), '#b87a24', { ...GOLD, ao: 0 })], gold()),
    );
    // The step gives way under the front foot.
    const block = (pts, y0, y1, low, tip) => part(loft([[y0, 0.97], [y0 + 0.04, 1], [y1 - 0.04, 1], [y1, 0.97]].map(([y, k]) => pts.map(([x, z]) => [x * k, y, z * k]))), low, { tip, ao: 0, vary: 0.06 });
    const STONE = ['#6a5ca8', '#efe8ff'];
    return put(group(
      put(boot(true), { p: [-0.56, 0, -0.3], r: [0, 8, 0] }), put(boot(false), { p: [0.06, 0, 0.26], r: [0, 16, 0] }),
      solid(block([[-1.12, -0.62], [0.42, -0.62], [0.34, -0.3], [0.5, -0.06], [0.36, 0.2], [0.48, 0.5], [0.38, 0.72], [-1.12, 0.72]], -0.36, -0.03, ...STONE), marble()),
      put(solid(block([[-0.24, -0.4], [0.36, -0.44], [0.36, 0.4], [-0.18, 0.42], [-0.3, 0.12], [-0.12, -0.14]], -0.16, 0.16, ...STONE), marble()), { p: [0.94, -0.46, 0.2], r: [-6, 8, -32] }),
    ), { r: [16, -20, 0] });
  },
  'ce.ring': (s) => {
    s.look({ fill: 0.92 });
    // Its stone is a world with a hoop of its own, and a moon that never stops going round.
    const at = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return [Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0]; });
    const rim = (z) => part(tube(at.map(([x, y]) => [x, y, z]), 0.06, { closed: true, steps: 36, sides: 6 }), '#b87a24', { ...GOLD, ao: 0.3 });
    const W = [0, 0.9, 0];
    const clouds = ['#c9824e', '#f4dcae', '#e0a86a', '#fbeccb'].map((x) => new THREE.Color(x));
    s.lamp([0.5, 1.0, 0.7], '#ffe9a0', 1.0, 0.9);
    return put(group(
      solid(part(tube(at, 0.1, { closed: true, steps: 36, sides: 8, squash: 1.8 }), '#1c1c78', { tip: '#5a68f0', ao: 0.2 }), enamel()),
      solid([rim(0.17), rim(-0.17), part(lathe([[0.22, -0.32], [0.14, -0.23], [0.27, -0.14], [0.22, -0.08]], 10), '#b87a24', { p: W, ...GOLD }), part(torus(0.54, 0.062, 24), '#c88a2c', { p: W, r: [1.25, -0.32, 0], s: [1, 1, 0.55], ...GOLD, ao: 0 })], gold()),
      solid(part(ico(0.36, 3), (x, y) => clouds[Math.abs(Math.floor((y - W[1] + x * 0.35) * 8 + 20)) % 4], { p: W, ao: 0, vary: 0.04 }), marble()),
      put(lit(ico(0.12, 2), '#fff0b8', 1.5, 0.4), { p: [0.5, 1.09, 0.24] }),
    ), { r: [2, 26, -4] });
  },
  'ce.necklace': (s) => {
    s.look({ fill: 0.94 });
    // Somebody stopped before the last ray: its frame is there, the gold is not, and the fire shows.
    const [R, r, Z] = [0.8, 0.36, 0.26];
    const corner = (k, z = 0) => { const a = Math.PI / 2 + (k * Math.PI) / 5; const l = k % 2 ? r : R; return [Math.cos(a) * l, Math.sin(a) * l, z]; };
    const facet = (k, side) => { const [a, b, m] = [corner(k), corner(k + 1), [0, 0, side * Z]]; return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(side > 0 ? [...m, ...a, ...b] : [...m, ...b, ...a], 3)); };
    // Facets are counted from the upper ray against the clock; 7, 8 and 9 were never made.
    const made = [0, 1, 2, 3, 4, 5, 6];
    const rod = (a, b, w) => part(tube([a, b], w, { sides: 5, steps: 1 }), '#b87a24', { ...GOLD, ao: 0 });
    const links = (side) => chain([[side * 0.08, 0.98, 0], [side * 0.34, 1.16, 0], [side * 0.68, 1.42, -0.04]], { link: 0.17, thick: 0.045, color: '#d9a94e' });
    s.lamp([0.3, 0.0, 0.6], '#ffb03c', 1.6, 1.1);
    return put(group(
      solid(made.flatMap((k) => [part(facet(k, 1), ['#ffe7ac', '#d8902c'][k % 2], { ao: 0, vary: 0.05 }), part(facet(k, -1), '#a8701c', { ao: 0 })]), gold({ metal: 0.1, rough: 0.4, inner: '#ff9a3c', innerPower: 0.5 })),
      solid([
        ...Array.from({ length: 10 }, (_, k) => rod(corner(k), corner(k + 1), 0.04)), ...Array.from({ length: 10 }, (_, k) => rod(corner(k), [0, 0, Z], k % 2 ? 0.024 : 0.034)),
        ...Array.from({ length: 5 }, (_, k) => part(ico(0.065, 1), '#b87a24', { p: corner(k * 2), ...GOLD })),
        part(torus(0.1, 0.04, 9), '#b87a24', { p: [0, 0.92, 0], r: [0, 0.6, 0], ...GOLD }), ...links(-1), ...links(1),
      ], gold()),
      put(star(0.34, { color: '#ffc45a', power: 2.6, thin: 0.3 }), { p: [0.27, 0.07, 0.0], r: [0, 0, 18] }), put(halo(0.5, { color: '#ff9a3c', power: 0.9 }), { p: [0.27, 0.07, 0.02] }),
    ), { r: [6, -12, 0] });
  },
  'ce.artifact': (s) => {
    s.look({ fill: 0.94 });
    // A watch case that keeps a piece of the night instead of the time.
    const shell = (h) => lathe([[0, -h], [0.44, -h + 0.01], [0.68, -h * 0.4], [0.73, 0.05], [0.67, 0.1], [0.6, 0.06], [0.56, -0.01], [0, -0.03]], 20).rotateX(Math.PI / 2);
    const figure = [[-0.1, 0.42], [-0.38, 0.14], [0.06, 0.04], [0.14, -0.26], [-0.14, -0.4], [0.42, 0.02]];
    const up = 0.16;
    const line = (i, j) => lit(tube([[...figure[i], up], [...figure[j], up]], 0.02, { sides: 4, steps: 1 }), '#ffd878', 1.5, 0.1);
    const [deep, blue] = [new THREE.Color('#0e0f4a'), new THREE.Color('#5a5cf0')];
    s.lamp([0, -0.3, 0.8], '#9ab0ff', 1.0, 1.1);
    const lower = put(group(
      solid(part(shell(0.18), '#b87a24', { ...GOLD, ao: 0.1 }), gold()),
      solid(part(cyl(0.575, 0.575, 0.02, 20).rotateX(Math.PI / 2), (x, y) => new THREE.Color().lerpColors(deep, blue, THREE.MathUtils.clamp(Math.hypot(x + 0.2, y - 0.2) * 0.9, 0, 1)), { ao: 0 }), enamel({ sky: 0.4 })),
      line(0, 1), line(1, 2), line(0, 2), line(2, 3), line(3, 4), line(2, 5),
      ...figure.map(([x, y], i) => put(star([0.17, 0.14, 0.2, 0.14, 0.15, 0.16][i], { color: '#fff0c0', power: 2.2, thin: 0.36 }), { p: [x, y, up + 0.03] })),
    ), { p: [0.08, -0.4, 0.14], r: [-20, 6, 0] });
    // The lid leans back; on its inside a sun is engraved.
    const lid = put(group(
      solid([part(shell(0.12), '#b87a24', { ...GOLD, ao: 0.1 }), part(torus(0.2, 0.03, 14), '#fff0b8', { p: [0, 0, 0.0] }), ...Array.from({ length: 10 }, (_, i) => part(slab([[-0.035, 0.28], [0.035, 0.28], [0, i % 2 ? 0.42 : 0.5]], 0.05, 0.01), '#fff0b8', { r: [0, 0, i * 0.628], ao: 0 }))], gold({ sky: 1.6 })),
    ), { p: [-0.02, 0.5, -0.32], r: [-2, 6, 0] });
    return put(group(
      lower, lid,
      solid([part(cyl(0.075, 0.075, 0.42, 8).rotateZ(Math.PI / 2), '#b87a24', { p: [0.04, 0.23, -0.08], ...GOLD })], gold()),
    ), { r: [14, -16, 38] });
  },
};
