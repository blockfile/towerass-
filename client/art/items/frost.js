/** Equipment of the frost: old ice, white fur, silver and dark blue leather. */
import * as THREE from 'three';
import { blade, bone, chain, cloth, cut, cyl, diagonal, fur, gem, glint, gold, group, ice, ico, jewel, lathe, leather, loft, mirrored, oval, part, put, rough, sheet, slab, solid, steel, stone, strap, torus, tube, wood, wrap } from '../kit.js';
import { flame, lit } from '../light.js';

/** Old ice is dark in its heart and only lets light out at the edges. `half` is the half width of the blade. */
const heart = (half, deep = '#0f3fb0', edge = '#a4e6ff') => {
  const [a, b, c] = [new THREE.Color(deep), new THREE.Color(edge), new THREE.Color()];
  return (x, y) => c.lerpColors(a, b, THREE.MathUtils.clamp((Math.abs(x) / half) ** 1.8 * 0.95 + Math.max(0, y - 0.8) * 0.45, 0, 1));
};

const SILVER = { tip: '#dce8fb' };
/** A crystal standing on its root: height, half width; dark at the root unless told otherwise. */
const crystal = (h, w, o = {}) => part(lathe([[w * 0.72, 0], [w, h * 0.22], [w * 0.82, h * 0.68], [0, h]], 6), '#1f62d0', { tip: '#d8f6ff', vary: 0.16, ao: 0, ...o });
/** An icicle hanging from its root, with the swellings that dripping leaves. */
const icicle = (h, w, o = {}) => part(lathe([[0, -h], [w * 0.34, -h * 0.66], [w * 0.4, -h * 0.6], [w * 0.62, -h * 0.34], [w * 0.7, -h * 0.28], [w, 0], [w * 0.6, h * 0.05], [0, h * 0.06]], 6), '#e4faff', { tip: '#2f78dc', vary: 0.14, ao: 0, ...o });
const snow = () => cloth({ grain: [6, 6, 6], tint: 0.12, bump: 0.7, inner: '#a8c8ff', innerPower: 0.16 });

export default {
  'fr.sword': () => {
    // The blade bends back towards its point; its edge lies on the outer side.
    const bend = (y) => -0.3 * Math.max(0, y - 0.2) ** 1.7;
    const rows = [[0.06, -0.2, 0.22], [0.4, -0.22, 0.28], [0.8, -0.24, 0.38], [1.08, -0.25, 0.47], [1.26, -0.24, 0.45], [1.43, -0.18, 0.28], [1.66, -0.03, -0.01]].map(([y, l, r]) => [y, l + bend(y), r + bend(y)]);
    const [bright, blue, c] = [new THREE.Color('#c3d2ee'), new THREE.Color('#3a68cc'), new THREE.Color()];
    const temper = (x, y) => c.lerpColors(bright, blue, THREE.MathUtils.smoothstep(x - bend(y), 0, 0.12));
    const brass = { tip: '#f2cf86' };
    // Ice has closed over the root of the blade: a lump with the steel still showing through, and crystals that grow on.
    const lump = [[0.1, 0.2, 0.15, 0], [0.2, 0.3, 0.21, 0.02], [0.42, 0.33, 0.22, 0.03], [0.6, 0.25, 0.17, 0.05], [0.7, 0.12, 0.11, 0.08]].map(([y, w, d, x]) => oval(w, d, 7, 1).map(([u, , v]) => [u + x, y + u * 0.16, v]));
    return diagonal(group(
      solid(part(blade(rows, 0.15, 0.4), temper, { ao: 0, vary: 0.05 }), steel()),
      solid([
        part(slab([[-0.3, 0.1], [-0.36, 0.0], [-0.2, -0.09], [0.2, -0.09], [0.4, -0.02], [0.38, 0.09], [0.1, 0.12]], 0.28, 0.06), '#8a5626', brass),
        part(tube([[0.33, 0, 0], [0.47, -0.16, 0], [0.45, -0.4, 0], [0.26, -0.6, 0], [0.02, -0.64, 0]], 0.062, { squash: 1.9, steps: 10, sides: 6 }), '#8a5626', brass),
        part(lathe([[0.03, -0.73], [0.11, -0.69], [0.13, -0.59], [0.08, -0.52]], 8), '#8a5626', brass),
      ], gold()),
      solid([part(cyl(0.08, 0.075, 0.48, 8), '#1c2654', { p: [0, -0.3, 0] }), ...wrap(0.081, -0.52, -0.1, 5, '#4a62ac', 0.03)], leather()),
      solid(part(rough(loft(lump), 0.025, 7), '#4fa8f0', { tip: '#bdeaff', vary: 0.16, ao: 0 }), ice({ clear: 0.42, side: THREE.FrontSide, innerPower: 0.9 })),
      solid([crystal(0.44, 0.12, { p: [-0.2, 0.24, 0.08], r: [0.1, 0.2, 0.75] }), crystal(0.34, 0.1, { p: [-0.2, 0.46, 0.06], r: [0, 0.2, 0.4] }), crystal(0.56, 0.13, { p: [0.22, 0.3, 0.1], r: [0.1, 0, -0.95] }), crystal(0.4, 0.11, { p: [0.2, 0.52, 0.1], r: [0.1, 0, -0.5] })], ice()),
    ), { lean: -52, roll: 8 });
  },
  'fr.daggers': () => {
    const haft = (w, guard) => group(
      solid([part(slab(guard, 0.17, 0.045), '#6474a8', { tip: '#dce8fb' }), part(lathe([[0.02, -0.5], [0.09, -0.45], [0.075, -0.37], [0.045, -0.33]], 6), '#6474a8', { tip: '#dce8fb' })], steel()),
      solid([part(cyl(w, w * 0.9, 0.3, 7), '#232f63', { p: [0, -0.19, 0] }), ...wrap(w * 1.03, -0.34, -0.07, 4, '#4a62ac', 0.024)], leather()),
      solid(part(gem(0.07, 0.1, 6).rotateX(Math.PI / 2), '#8fe6ff', { p: [0, 0.02, 0.09] }), jewel()),
    );
    // Shiver: long and thin, notched like frost on a window. Shard: short and broad, broken off.
    const shiver = group(
      solid(part(blade([[0.04, -0.1, 0.1], [0.36, -0.12, 0.085], [0.43, -0.08, 0.085], [0.84, -0.095, 0.06], [0.91, -0.06, 0.06], [1.62, 0, 0.01]], 0.16, 0.3), heart(0.12, '#1a55c8', '#e2faff'), { vary: 0.1, ao: 0 }), ice()),
      haft(0.055, [[-0.25, 0.16], [-0.3, 0.09], [-0.2, -0.03], [0, -0.08], [0.2, -0.03], [0.3, 0.09], [0.25, 0.16], [0.12, 0.08], [-0.12, 0.08]]),
    );
    const shard = group(
      solid(part(blade([[0.04, -0.14, 0.14], [0.34, -0.21, 0.17], [0.41, -0.14, 0.19], [0.74, -0.21, 0.2], [0.82, -0.13, 0.19], [1.02, -0.13, 0.11], [1.16, -0.12, -0.05]], 0.22, 0.42), heart(0.21, '#0a2a90', '#86ccf8'), { vary: 0.12, ao: 0 }), ice()),
      haft(0.07, [[-0.32, 0.17], [-0.38, 0.09], [-0.26, -0.04], [0, -0.1], [0.26, -0.04], [0.38, 0.09], [0.32, 0.17], [0.18, 0.08], [-0.18, 0.08]]),
    );
    return group(put(shiver, { p: [0.5, -0.54, 0.16], r: [0, 12, 41] }), put(shard, { p: [-0.46, -0.5, -0.16], r: [0, -10, -41] }));
  },
  'fr.staff': (s) => {
    s.look({ fill: 0.92 });
    // Wool on a distaff, only that somebody has been spinning the northern lights: a curtain wound round it, its end still loose.
    const girth = (k) => 0.1 + 0.25 * Math.sin(Math.PI * Math.min(1, k * 0.95 + 0.04)) ** 0.8;
    const strands = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return part(tube(Array.from({ length: 6 }, (_, j) => { const k = j / 5; const r = girth(k) * 0.92; const b = a + k * 0.7; return [Math.cos(b) * r, 0.2 + k * 1.05, Math.sin(b) * r]; }), (t) => 0.09 * (1 - 0.45 * t), { sides: 5, steps: 7 }), i % 2 ? '#3a3a96' : '#4b48b0', { tip: '#c4b8f4', ao: 0 }); });
    const WOUND = 0.66;
    const curtain = (from, to) => sheet((u, v) => {
      const wound = Math.min(1, u / WOUND);
      const free = Math.max(0, u - WOUND) / (1 - WOUND);
      const a = Math.PI * 4 - 10.2 * (1 - wound);
      const r = 0.4 + 0.035 * Math.sin(a * 3);
      const h = 0.27 * (1 - 0.75 * free ** 2);
      const y = 1.02 - wound * 0.7 + (from + (to - from) * v) * h + 0.03 * Math.sin(a * 3);
      // The loose end leaves on a tangent and waves on.
      return [Math.sin(a) * r + free * 1.15, y - 0.16 * Math.sin(free * 5.6) + free * 0.1, Math.cos(a) * r - free * 0.3 + 0.12 * Math.sin(free * 7)];
    }, 84, 2);
    s.lamp([0.2, 0.7, 0.8], '#5fffb0', 1.2, 1.2);
    return diagonal(group(
      solid([part(tube([[0, -1.0, 0], [0.02, -0.6, 0.01], [-0.01, 0, 0], [0, 0.4, 0]], (t) => 0.065 + 0.02 * t, { sides: 7, steps: 8 }), '#2a2456', { tip: '#6a6ab8', ao: 0 }), ...strands], wood()),
      solid([part(curtain(0.12, 0.5), '#18a86a', { ao: 0, vary: 0.1 }), part(curtain(0.5, 0.78), '#1f8fd0', { ao: 0, vary: 0.1 }), part(curtain(0.78, 1), '#7a48e0', { ao: 0, vary: 0.1 })], cloth({ inner: '#ffffff', innerPower: 0.8, grain: [4, 4, 4] })),
      lit(curtain(0, 0.14), '#7dffb0', 1.5, 0.1),
      solid([
        part(lathe([[0.06, 0.04], [0.19, 0.08], [0.22, 0.15], [0.1, 0.21]], 8), '#6474a8', SILVER), part(lathe([[0.06, 1.18], [0.15, 1.22], [0.12, 1.3], [0.03, 1.33]], 8), '#6474a8', SILVER),
        part(lathe([[0.05, -0.28], [0.1, -0.24], [0.1, -0.17], [0.05, -0.13]], 8), '#6474a8', SILVER), part(lathe([[0, -1.18], [0.11, -1.03], [0.085, -0.93]], 8), '#6474a8', SILVER),
      ], steel()),
      solid(crystal(0.32, 0.12, { p: [0, 1.29, 0] }), ice()),
    ), { lean: 40, roll: 8 });
  },
  'fr.mace': () => {
    // The tongue of a bell: eye, rod, ball and the short tail under it. It leans; the icicles on it hang straight down.
    const LEAN = -46;
    const at = (y, x = 0) => { const a = (LEAN * Math.PI) / 180; return [Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y]; };
    const iron = { tip: '#8492bc' };
    const hang = (y, x, h, w, z = 0) => { const [u, v] = at(y, x); return icicle(h, w, { p: [u, v, z] }); };
    const ball = 0.72;
    const cap = put(group(solid(cut(part(rough(ico(0.45, 2), 0.02, 4), '#b9cdf0', { tip: '#ffffff', vary: 0.05, ao: 0.2 }), [-0.35, 1, -0.1], 0.13), snow())), { p: [...at(ball), 0] });
    return group(
      put(group(
        solid([
          part(lathe([[0.075, -0.75], [0.07, -0.2], [0.1, 0.2], [0.16, 0.36]], 8), '#262c4a', { ...iron, ao: 0 }),
          part(rough(ico(0.42, 2), 0.012, 3), '#262c4a', { p: [0, ball, 0], ...iron }),
          part(lathe([[0.2, 1.06], [0.15, 1.16], [0.17, 1.28], [0.1, 1.34], [0, 1.35]], 8), '#343c60', iron),
          part(torus(0.15, 0.055, 10), '#343c60', { p: [0, -0.92, 0], ...iron }),
        ], steel({ rough: 0.5, metal: 0.55, grain: [5, 5, 5], tint: 0.26 })),
        solid(part(lathe([[0.42, ball - 0.07], [0.455, ball - 0.05], [0.455, ball + 0.05], [0.42, ball + 0.07]], 14), '#6474a8', SILVER), steel()),
        solid([part(cyl(0.095, 0.095, 0.5, 8), '#1c2654', { p: [0, -0.4, 0] }), ...wrap(0.098, -0.64, -0.15, 5, '#3f58a4', 0.035)], leather()),
      ), { r: [0, 0, LEAN] }),
      cap,
      solid([hang(ball - 0.36, 0.1, 0.5, 0.09, 0.1), hang(ball - 0.24, 0.27, 0.78, 0.12, 0.12), hang(ball - 0.05, 0.38, 0.52, 0.1, 0.1), hang(ball + 0.16, 0.36, 0.66, 0.1, 0.05), hang(0.16, 0.08, 0.4, 0.075, 0.06), hang(-0.04, 0.07, 0.26, 0.06, 0.05)], ice()),
    );
  },
  'fr.lute': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0, 0.1, 0.6], '#8fd8ff', 1.2, 1.3);
    const dark = { tip: '#6f8cf0' };
    const top = (x) => 0.74 + 0.16 * Math.sin((x + 0.62) * 4.4 + 0.5) - 0.08 * x;
    const box = (x) => 0.56 + 1.3 * (x - 0.6);
    const neck = Array.from({ length: 9 }, (_, i) => { const x = -0.72 + (i / 8) * 1.4; return [x, top(x), 0]; });
    const drift = Array.from({ length: 7 }, (_, i) => { const x = -0.74 + (i / 6) * 0.8; return [x, top(x) + 0.085, 0.02]; });
    return put(group(
      solid([
        part(tube(neck, (t) => 0.115 - 0.03 * t, { sides: 6, steps: 16, squash: 1.2 }), '#22358a', { ...dark, ao: 0 }),
        part(tube([[-0.68, 0.8, 0], [-0.78, 0.3, 0], [-0.74, -0.3, 0], [-0.58, -0.9, 0]], (t) => 0.1 + 0.03 * Math.sin(t * Math.PI), { sides: 6, steps: 10 }), '#22358a', { ...dark, ao: 0 }),
        part(tube([[0.66, 0.66, 0], [0.32, 0.18, 0], [-0.12, -0.4, 0], [-0.56, -0.94, 0]], (t) => 0.1 + 0.1 * t, { sides: 6, steps: 8, squash: 1.3 }), '#22358a', { ...dark, ao: 0 }),
      ], wood()),
      solid([
        part(tube([[-0.68, 0.62, 0], [-0.7, 0.54, 0]], 0.135, { sides: 7, steps: 2 }), '#6474a8', SILVER), part(tube([[-0.71, -0.42, 0], [-0.69, -0.5, 0]], 0.135, { sides: 7, steps: 2 }), '#6474a8', SILVER),
        part(rough(ico(0.15, 1), 0.01), '#6474a8', { p: [0.68, 0.68, 0], ...SILVER }), part(slab([[-0.3, 0.1], [0.24, 0.12], [0.3, -0.02], [0.18, -0.12], [-0.26, -0.12], [-0.34, 0]], 0.44, 0.06), '#6474a8', { p: [-0.55, -0.98, 0], ...SILVER }),
      ], steel()),
      solid(part(tube(drift, (t) => 0.03 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.1)) + 0.02 * Math.sin(t * 17), { sides: 7, steps: 14, squash: 1.35 }), '#a9c0ee', { tip: '#ffffff', ao: 0, vary: 0.05 }), snow()),
      solid(Array.from({ length: 6 }, (_, i) => { const x = -0.53 + i * 0.19; return icicle((top(x) - box(x)) * [0.84, 0.7, 0.88, 0.7, 0.84, 0.8][i], 0.098 - i * 0.005, { p: [x, top(x) - 0.05, 0.02] }); }), ice()),
    ), { r: [4, -18, 0] });
  },
  'fr.helmet': (s) => {
    s.look({ fill: 0.93 });
    s.lamp([-0.2, -0.1, 1.3], '#cfe4ff', 0.6, 0.9);
    const smooth = THREE.MathUtils.smoothstep;
    const STEEL = { tip: '#e6eefc', ao: 0 };
    /** Face plate: angle and height to a point on it. It folds to an edge in the middle and narrows to the chin. */
    const face = (a, y, out = 0) => { const k = Math.abs(a); const low = smooth(-y, 0.1, 0.9); const r = 0.6 - 0.16 * low + out + 0.14 * Math.max(0, 1 - k / 0.7) * (1 - 0.3 * low); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
    const pane = (corner, out) => sheet((u, v) => { const [p, q, r, t] = corner; const m = (i) => THREE.MathUtils.lerp(THREE.MathUtils.lerp(p[i], q[i], u), THREE.MathUtils.lerp(t[i], r[i], u), v); return face(m(0), m(1), out); }, 8, 4);
    // Cheeks, brow and the bar between the eyes leave two slanted openings.
    const plates = [-1, 1].flatMap((k) => [
      pane([[0, -0.92], [k * 1.35, -0.6], [k * 1.35, -0.16], [k * 0.2, -0.38]], 0.05),
      pane([[0, 0.14], [k * 1.4, 0.14], [k * 1.4, 0.02], [k * 0.2, -0.14]], 0.05),
      pane([[k * 1.02, -0.3], [k * 1.4, -0.3], [k * 1.4, 0.05], [k * 1.1, 0.05]], 0.05),
      pane([[0, -0.94], [k * 0.2, -0.42], [k * 0.2, 0.02], [0, 0.2]], 0.07),
    ]);
    const edge = (list, r) => part(tube(list.map(([a, y]) => face(a, y, 0.055)), r, { steps: 18, sides: 5 }), '#8a9ac8', { tip: '#ffffff', ao: 0 });
    /** A crystal of the crest: they stand in one line from brow to neck. */
    const shard = (z, y, h, w, back) => part(lathe([[w * 0.5, -0.1], [w, h * 0.3], [w * 0.8, h * 0.62], [0, h]], 6), (x, q) => { const k = THREE.MathUtils.clamp((Math.abs(x) / w) ** 1.6 * 0.8 + smooth(q / h, 0.5, 1) * 0.7, 0, 1); return new THREE.Color('#1444b4').lerp(new THREE.Color('#c8f2ff'), k); }, { p: [0, y, z], r: [-back, 0, 0], s: [0.8, 1, 1.15], vary: 0.14, ao: 0 });
    // Fur along the brow: short locks in two rows.
    const lock = (a, y, k, out) => part(blade([[-0.17 * k, 0.0, 0.03], [-0.08 * k, -0.075, 0.085], [0.05, -0.1, 0.1], [0.14, -0.05, 0.05]], 0.13, 0), '#a8bce8', { p: [Math.sin(a) * (0.63 + out), y, Math.cos(a) * (0.63 + out)], r: [-0.25, a, (s.rand() - 0.5) * 0.5], tip: '#ffffff', ao: 0, vary: 0.08 });
    return put(group(
      solid(part(lathe([[0.42, -0.58], [0.52, -0.3], [0.56, 0.1], [0.3, 0.3]], 14), '#0c0a26', { ao: 0 }), stone({ tint: 0 })),
      solid(part(lathe([[0.62, 0.08], [0.63, 0.24], [0.56, 0.44], [0.4, 0.62], [0.2, 0.71], [0, 0.74]], 14), '#34468c', { tip: '#aebcea', ao: 0 }), steel()),
      // The back of the bowl comes down to the neck.
      solid(part(lathe([[0.5, -0.62], [0.54, -0.58], [0.6, -0.2], [0.62, 0.14]], 12, Math.PI * 2 - 2.5).rotateY(1.25), '#34468c', { tip: '#8c9cd8', ao: 0 }), steel()),
      solid(plates.map((g) => part(g, '#6474a4', { ...STEEL, vary: 0.07 })), steel()),
      solid([-1, 1].flatMap((k) => [edge([[k * 0.18, -0.15], [k * 0.6, -0.08], [k * 1.05, 0.0]], 0.027), edge([[k * 0.18, -0.38], [k * 0.6, -0.31], [k * 1.05, -0.24]], 0.027)]), steel()),
      solid([shard(0.44, 0.46, 0.5, 0.15, -0.5), shard(0.24, 0.6, 0.68, 0.18, -0.1), shard(0.0, 0.66, 0.9, 0.21, 0.24), shard(-0.26, 0.58, 1.06, 0.23, 0.62), shard(-0.48, 0.4, 1.1, 0.22, 1.0)], ice()),
      solid([...Array.from({ length: 20 }, (_, i) => lock((i / 20) * Math.PI * 2 + 0.1, 0.18, 1, 0)), ...Array.from({ length: 20 }, (_, i) => lock((i / 20) * Math.PI * 2, 0.26, 0.9, 0.02))], fur({ inner: '#a8c8ff', innerPower: 0.2 })),
    ), { r: [6, -22, 0] });
  },
  'fr.armor': (s) => {
    s.look({ fill: 0.94 });
    // A coat of blue leather under the winter hide of a mammoth. Its tusks lie along the collar and meet in a clasp.
    const lock = (p, r, w, h, end, root) => part(blade([[-h, 0.02, 0.05], [-h * 0.55, -w * 0.72, w * 0.8], [-h * 0.12, -w, w], [0.1, -w * 0.6, w * 0.6]], 0.17, 0), end, { p, r, tip: root, vary: 0.1, ao: 0 });
    const wide = (y) => 0.54 + 0.12 * THREE.MathUtils.smoothstep(y, -0.3, 0.3) + 0.12 * THREE.MathUtils.smoothstep(-y, 0.2, 0.8);
    const on = (a, y, out = 0) => [Math.sin(a) * (wide(y) + out), y, Math.cos(a) * (wide(y) * 0.62 + out)];
    const hem = (n, y, h, out, tones) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n - 0.5) * 3.5; return lock(on(a, y + (s.rand() - 0.5) * 0.04, out), [-0.2 * Math.cos(a), a, Math.sin(a) * 0.12 + (s.rand() - 0.5) * 0.24], 0.15, h * (0.9 + s.rand() * 0.25), ...tones); });
    const [WHITE, GREY] = [['#94a8dc', '#ffffff'], ['#5a6ea8', '#c4d2f2']];
    /** Fur over the shoulders: rows of long locks, grey below and white above. */
    const pelt = (side) => [[0.92, 0.12, 0.26, GREY, 0.56], [0.88, 0.32, 0.34, WHITE, 0.5], [0.74, 0.5, 0.42, WHITE, 0.46], [0.5, 0.66, 0.5, WHITE, 0.4]].flatMap(([x, y, lean, tones, h], k) => Array.from({ length: 6 }, (_, i) => {
      const f = i / 5 - 0.42;
      return lock([side * (x - Math.abs(f) * 0.14), y + 0.03 * Math.sin(i * 2 + k), f * 0.86 + 0.08], [-0.5 * f - 0.1, side * (0.7 - f * 1.3), side * lean + (s.rand() - 0.5) * 0.2], 0.17, h * (0.9 + s.rand() * 0.2), ...tones);
    }));
    const tusk = (side) => part(tube([[side * 0.1, 0.02, 0.66], [side * 0.34, 0.04, 0.72], [side * 0.58, 0.24, 0.66], [side * 0.66, 0.56, 0.54], [side * 0.56, 0.88, 0.42]], (t) => 0.125 * (1 - t * 0.86), { sides: 8, steps: 18 }), '#c09a68', { tip: '#fffbe8', ao: 0, vary: 0.05 });
    const seam = (x) => part(tube([0.5, 0.1, -0.3, -0.7].map((y) => on(x, y, 0.02)), 0.035, { steps: 8, sides: 5 }), '#5a74d0', { tip: '#a8bcff', ao: 0 });
    return put(group(
      solid([part(loft(Array.from({ length: 9 }, (_, i) => { const y = -0.86 + i * 0.19; return Array.from({ length: 16 }, (_, k) => on((k / 16) * Math.PI * 2, y)); })), '#141c58', { tip: '#3a52b8', vary: 0.08, ao: 0.1 })], leather()),
      solid([seam(-0.62), seam(0.62)], leather()),
      solid([part(loft([[-0.24, 0.05], [-0.21, 0.075], [-0.1, 0.075], [-0.07, 0.05]].map(([y, o]) => Array.from({ length: 16 }, (_, k) => on((k / 16) * Math.PI * 2, y, o)))), '#0f1340', { tip: '#2a3a8c' })], leather()),
      solid([...hem(11, -0.72, 0.42, 0.05, GREY), ...hem(11, -0.6, 0.34, 0.09, WHITE), ...pelt(-1), ...pelt(1)], fur({ inner: '#a8c8ff', innerPower: 0.2 })),
      solid([tusk(-1), tusk(1)], bone()),
      solid([
        part(slab([[-0.24, 0.15], [0, 0.24], [0.24, 0.15], [0.24, -0.13], [0, -0.24], [-0.24, -0.13]], 0.16, 0.05), '#6474a8', { p: [0, 0.02, 0.74], ...SILVER }),
        part(slab([[-0.13, 0.1], [0.13, 0.1], [0.13, -0.1], [-0.13, -0.1]], 0.09, 0.03), '#6474a8', { p: on(0, -0.155, 0.09), ...SILVER }),
      ], steel()),
      solid(part(gem(0.135, 0.18, 6).rotateX(Math.PI / 2), '#6fdcff', { p: [0, 0.02, 0.84] }), jewel()),
    ), { r: [8, -12, 0] });
  },
  'fr.gloves': (s) => {
    s.look({ fill: 0.94 });
    // A pair of mitts in white fur: the back of one, the blue palm of the other.
    const mitt = (palm) => {
      const body = [[0, 0.2, 0.15, 0], [0.18, 0.27, 0.19, 0], [0.42, 0.32, 0.2, -0.01], [0.66, 0.29, 0.18, -0.02], [0.84, 0.19, 0.12, -0.02], [0.92, 0.07, 0.05, -0.02]].map(([y, w, d, x]) => oval(w, d, 10, 0.9).map(([u, , v]) => [u + x, y, v]));
      const thumb = [[-0.04, 0.1, 0.1], [0.12, 0.14, 0.13], [0.28, 0.13, 0.12], [0.41, 0.05, 0.05]].map(([y, w, d]) => oval(w, d, 8, 0.9).map(([u, , v]) => [u, y, v]));
      const tuft = (i, n, y, h, r) => { const a = ((i + 0.5) / n) * Math.PI * 2; return part(blade([[-h, 0, 0.02], [-h * 0.5, -0.085, 0.085], [0, -0.11, 0.11], [0.1, -0.06, 0.06]], 0.1, 0.2), '#8aa4e0', { p: [Math.sin(a) * r, y, Math.cos(a) * r * 0.8], r: [-0.4 * Math.cos(a), a, 0.4 * Math.sin(a)], tip: '#ffffff', ao: 0 }); };
      const white = { tip: '#ffffff', vary: 0.06, ao: 0.1 };
      return [
        [[part(rough(loft(body), 0.012, 3), '#9db4e8', white), part(rough(loft(thumb), 0.01, 5), '#9db4e8', { p: [0.24, 0.2, 0.02], r: [0, 0, -0.75], ...white }), ...Array.from({ length: 11 }, (_, i) => tuft(i, 11, 0.02, 0.26, 0.27)), ...Array.from({ length: 11 }, (_, i) => tuft(i + 0.5, 11, -0.12, 0.24, 0.28))], fur({ inner: '#a8c8ff', innerPower: 0.2 })],
        [[part(strap(0.235, 0.19, 0.13, { lip: 0.035 }), '#1f318c', { p: [0, 0.04, 0], tip: '#6f8cf0' }), ...(palm ? [part(slab([[-0.2, 0.22], [-0.25, 0.46], [-0.18, 0.7], [0, 0.8], [0.15, 0.7], [0.22, 0.46], [0.18, 0.24]], 0.1, 0.04), '#1f318c', { p: [-0.01, 0.01, 0.18], tip: '#6f8cf0' }), part(slab([[-0.07, -0.02], [-0.08, 0.2], [0, 0.29], [0.08, 0.2], [0.07, -0.02]], 0.06, 0.025), '#1f318c', { p: [0.32, 0.26, 0.13], r: [0, 0, -0.75], tip: '#6f8cf0' })] : [])], leather()],
      ];
    };
    const wear = (parts, flip) => group(parts.map(([list, m]) => solid(flip ? mirrored(list) : list, m)));
    return group(put(wear(mitt(true), true), { p: [-0.3, -0.18, -0.2], r: [-6, 14, 17] }), put(wear(mitt(false)), { p: [0.3, -0.46, 0.2], r: [-6, -12, -14] }));
  },
  'fr.boots': (s) => {
    s.look({ fill: 0.92 });
    // Greaves polished until they blind; the plate over each knee is a pair of snow goggles.
    const c = new THREE.Color();
    const [white, blue] = [new THREE.Color('#eef4ff'), new THREE.Color('#5a7ee0')];
    const polished = (x) => c.lerpColors(white, blue, THREE.MathUtils.smoothstep(x, 0.06, 0.2));
    const mirror = () => steel({ metal: 0.15, rough: 0.25, tint: 0.05, bump: 0.1, inner: '#cfe0ff', innerPower: 0.35 });
    const dark = { tip: '#4a68d8' };
    const ring = (y, w, d, z = 0) => oval(w, d, 10, 0.85).map(([u, , v]) => [u, y, v + z]);
    const greave = () => group(
      solid([part(loft([ring(-0.5, 0.2, 0.23), ring(-0.2, 0.2, 0.23), ring(0.15, 0.24, 0.26), ring(0.46, 0.26, 0.26)]), '#16205c', dark), part(loft([ring(-0.82, 0.23, 0.5, 0.24), ring(-0.7, 0.23, 0.5, 0.24), ring(-0.58, 0.2, 0.36, 0.13), ring(-0.44, 0.19, 0.23, 0)]), '#16205c', dark)], leather()),
      solid([
        part(loft([[-0.44, 0.1, 0.18], [-0.3, 0.2, 0.2], [0.08, 0.28, 0.25], [0.3, 0.2, 0.25]].map(([y, w, z]) => [[-w, y, 0.02], [-w * 0.75, y, z * 0.75], [0, y, z + 0.1], [w * 0.75, y, z * 0.75], [w, y, 0.02], [0, y, 0.06]])), polished, { ao: 0.12, vary: 0.03 }),
        part(loft([ring(-0.8, 0.25, 0.27, 0.52), ring(-0.66, 0.24, 0.26, 0.5), ring(-0.52, 0.12, 0.13, 0.42)]), polished, { ao: 0.2, vary: 0.03 }),
        part(slab([[-0.36, 0.08], [-0.24, 0.2], [0.24, 0.2], [0.36, 0.08], [0.34, -0.1], [0.2, -0.2], [0.06, -0.12], [-0.06, -0.12], [-0.2, -0.2], [-0.34, -0.1]], 0.2, 0.06), polished, { p: [0, 0.42, 0.3], ao: 0.12, vary: 0.03 }),
      ], mirror()),
      solid(part(slab([[-0.28, 0.035], [0.28, 0.035], [0.28, -0.035], [0.05, -0.022], [-0.05, -0.022], [-0.28, -0.035]], 0.03, 0.008), '#0a0a2c', { p: [0, 0.43, 0.405] }), leather({ tint: 0 })),
      // What little gets through the slit is still too bright.
      put(lit(slab([[-0.2, -0.014], [0.2, -0.014], [0.2, 0.014], [-0.2, 0.014]], 0.02, 0.004), '#7fdcff', 1.8, 0.3), { p: [0, 0.434, 0.425] }),
      solid(part(loft([ring(0.42, 0.265, 0.27), ring(0.62, 0.3, 0.3), ring(0.96, 0.25, 0.25)]), '#7f98d8', { tip: '#e8f0ff', ao: 0 }), fur()),
      solid([0, 1].flatMap((k) => Array.from({ length: 9 }, (_, i) => { const a = ((i + k / 2) / 9) * Math.PI * 2; return part(blade([[-0.2, 0, 0.02], [-0.1, -0.1, 0.1], [0.02, -0.12, 0.12], [0.12, -0.06, 0.06]], 0.14, 0.2), '#8aa4e0', { p: [Math.sin(a) * (0.31 - k * 0.03), 0.8 + k * 0.12, Math.cos(a) * (0.31 - k * 0.03)], r: [-0.5 * Math.cos(a), a, 0.5 * Math.sin(a)], tip: '#ffffff', ao: 0 }); })), fur({ inner: '#a8c8ff', innerPower: 0.2 })),
    );
    return group(put(greave(), { p: [-0.36, -0.06, 0.2], r: [12, -40, 2] }), put(greave(), { p: [0.4, 0.1, -0.3], r: [12, -32, -2] }));
  },
  'fr.ring': (s) => {
    s.look({ fill: 0.92 });
    // Everybody before you is a notch in the band. The last one is only just being filled.
    const W = 0.42;
    const [R, T] = [0.74, 0.16];
    const at = (a, r, z) => [Math.sin(a) * r, Math.cos(a) * r, z];
    /** A piece of the band from angle to angle, its edges broken. */
    const arc = (from, to, r0, r1, w, n) => loft(Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; const b = 0.05; return [[r0, -w + b], [r0, w - b], [r0 + b, w], [r1 - b, w], [r1, w - b], [r1, -w + b], [r1 - b, -w], [r0 + b, -w]].map(([r, z]) => at(a, r, z)); }));
    const [step, half] = [0.36, 0.088];
    const notches = [-2, -1, 0, 1, 2].map((i) => i * step - 0.06);
    const edges = [notches[0] - step / 2 - 0.09, ...notches.flatMap((a) => [a - half, a + half]), notches[4] + step / 2 + 0.09];
    const blocks = [0, 2, 4, 6, 8, 10].map((i) => part(arc(edges[i], edges[i + 1], R - T, R + T, W, 3), '#7a88b8', { tip: '#eef3ff', ao: 0, vary: 0.05 }));
    const light = (a, k) => lit(arc(a - half - 0.01, a + half + 0.01, R - T * 0.4, R + T * (0.1 + 0.55 * k), W * 0.94, 2), k > 0.5 ? '#1ea0ff' : '#1c50c0', k > 0.5 ? 1.7 : 0.9, k > 0.5 ? 0.12 : 0);
    s.lamp([0.1, 1.0, 0.9], '#7fd8ff', 1.4, 0.9);
    return put(group(
      solid([part(arc(edges.at(-1), edges[0] + Math.PI * 2, R - T, R + T, W, 26), '#5a6aa0', { tip: '#dfe8fb', ao: 0, vary: 0.06 }), ...blocks, part(arc(edges[0] - 0.05, edges.at(-1) + 0.05, R - T, R - T * 0.45, W, 14), '#46568c', { tip: '#8c9cd0', ao: 0 })], steel()),
      ...notches.map((a, i) => light(a, i < 4 ? 1 : 0.45)),
      solid(part(rough(ico(0.15, 1), 0.012, 3), '#2f7ae0', { p: at(notches[2] + step / 2, R + T + 0.09, 0), tip: '#e8fbff', ao: 0 }), ice()),
    ), { r: [58, -22, 0] });
  },
  'fr.necklace': (s) => {
    s.look({ fill: 0.94 });
    // Resin closed over somebody's breath. It still hangs there: one curl of frost, and needles where it touched the wall.
    s.lamp([0.1, -0.4, 1.1], '#ffd070', 1.0, 1.1);
    const wall = [[0.02, -1.04], [0.34, -0.98], [0.58, -0.78], [0.67, -0.48], [0.6, -0.16], [0.44, 0.12], [0.29, 0.38], [0.18, 0.62]];
    const [deep, mid, pale, c] = [new THREE.Color('#7a2c06'), new THREE.Color('#e07c0c'), new THREE.Color('#ffcf58'), new THREE.Color()];
    // Light gathers low and to the right, opposite to where it comes in.
    const resin = (x, y) => { const k = THREE.MathUtils.clamp(Math.hypot((x - 0.18) * 1.1, (y + 0.6) * 0.9) / 0.85, 0, 1); return k < 0.5 ? c.lerpColors(pale, mid, k * 2) : c.lerpColors(mid, deep, k * 2 - 1); };
    const [white, blue] = [new THREE.Color('#ffffff'), new THREE.Color('#6ab4ff')];
    // It came in from below, thick and white, ran round the wall and rolled up, bluer the longer it hung there.
    const at = (t) => { const a = -2.0 + t * 8.6; const r = 0.39 * (1 - t) ** 0.85 + 0.035; return [0.03 + Math.cos(a) * r, -0.44 + Math.sin(a) * r * 1.05, 0.62 - 0.22 * Math.max(0, Math.sin(a) * r) + 0.05 * t]; };
    const swirl = Array.from({ length: 22 }, (_, i) => at(i / 21));
    const cool = (x, y) => { const d = Math.hypot(x - 0.03, y + 0.44); return c.lerpColors(blue, white, THREE.MathUtils.smoothstep(d - 0.1 * Math.max(0, y + 0.44), 0.1, 0.36)); };
    const needle = (x, y, turn, l) => put(lit(lathe([[0, -0.02], [0.03, 0.03], [0, l]], 4), '#d8f2ff', 1.3, 0.3), { p: [x, y, 0.56], r: [0, 0, turn] });
    const arm = (side) => chain([[side * 0.08, 0.82, 0], [side * 0.36, 1.04, -0.02], [side * 0.72, 1.28, -0.06]], { link: 0.25, thick: 0.06, color: '#a4b4e0' });
    return put(group(
      solid(part(rough(lathe(wall, 10), 0.025, 3), resin, { vary: 0.12, ao: 0 }), jewel({ inner: '#ffb03a', innerPower: 0.4, bump: 0.2, sky: 0.5 })),
      solid(part(tube(swirl, (t) => 0.13 * Math.min(1, 0.45 + t * 5) * (1 - t * 0.6), { steps: 60, sides: 8 }), cool, { ao: 0, vary: 0.04 }), cloth({ inner: '#e8f4ff', innerPower: 0.7, tint: 0.08 })),
      ...[[0.5, -0.5, -80, 0.15], [0.46, -0.68, -115, 0.15], [-0.42, -0.36, 80, 0.15], [-0.4, -0.2, 55, 0.15], [0.42, -0.22, -50, 0.15]].map((x) => needle(...x)),
      put(glint(0.06, 0.2, '#fff6dc', 1.3), { p: [-0.34, 0.04, 0.5], r: [0, -30, -24] }),
      solid([
        part(lathe([[0.2, 0.46], [0.28, 0.51], [0.26, 0.64], [0.16, 0.72], [0, 0.74]], 9), '#6474a8', SILVER),
        part(torus(0.12, 0.055, 9), '#6474a8', { p: [0, 0.81, 0], ...SILVER }), arm(-1), arm(1),
      ], steel()),
    ), { r: [6, -10, 0] });
  },
  'fr.artifact': (s) => {
    s.look({ fill: 0.94 });
    // One flake, as thick as a hand, with a flame shut in its middle that it does not mind.
    s.lamp([0, 0, 0.8], '#ff9a3c', 1.2, 0.7);
    const arm = (i) => {
      const branch = (y, l, w) => [-1, 1].map((side) => part(slab([[-w, 0], [w, 0], [w * 0.9, l * 0.75], [0, l], [-w * 0.9, l * 0.75]], 0.13, 0.05), '#0f48c4', { p: [0, y, 0], r: [0, 0, side * -1.02], tip: '#c8f2ff', ao: 0 }));
      return [part(slab([[-0.09, 0.24], [0.09, 0.24], [0.085, 0.8], [0.13, 0.92], [0, 1.14], [-0.13, 0.92], [-0.085, 0.8]], 0.2, 0.06), '#0a3cb8', { tip: '#e8fbff', ao: 0 }), ...branch(0.42, 0.34, 0.08), ...branch(0.67, 0.27, 0.07)].map((g) => g.rotateZ((i * Math.PI) / 3));
    };
    const hex = (r) => Array.from({ length: 6 }, (_, i) => [Math.sin((i * Math.PI) / 3) * r, Math.cos((i * Math.PI) / 3) * r]);
    return put(group(
      solid(Array.from({ length: 6 }, (_, i) => arm(i)), ice()),
      solid(part(torus(0.29, 0.085, 6), '#4a9cf0', { tip: '#ffffff', ao: 0 }), ice()),
      lit(slab(hex(0.26), 0.05, 0.01), '#ff7a1c', 1.1, 0.05),
      put(flame(0.36, 0.5, { seed: 4, licks: 1.4, body: 0.4, sway: 0.4, colors: ['#c4341e', '#ff8a24', '#ffc04a', '#fff0b0'] }), { p: [0, -0.24, 0.1] }),
    ), { r: [-14, 24, 12] });
  },
};
