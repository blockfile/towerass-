/** Equipment of the abyss: copper gone green, brass, coral, glass lit from within. */
import * as THREE from 'three';
import { blade, bone, cloth, coral, cyl, diagonal, gem, glint, gold, group, hand, ice, ico, jewel, lathe, leather, loft, moss, octa, oval, part, put, rough, sheet, skin, slab, solid, steel, stone, strap, surface, taper, torus, tube, wrap } from '../kit.js';
import { lit } from '../light.js';

/** Straight runs through evenly spaced values, a little rounded: (0..1) => value. */
const along = (list) => (v) => { const x = Math.min(0.9999, Math.max(0, v)) * (list.length - 1); const i = Math.floor(x); return THREE.MathUtils.lerp(list[i], list[i + 1], THREE.MathUtils.smoothstep(x - i, 0, 1) * 0.5 + (x - i) * 0.5); };

export default {
  'ab.helmet': (s) => {
    s.look({ fill: 0.9 });
    const green = new THREE.Color('#3f9c92');
    const copper = new THREE.Color('#7a4029');
    const c = new THREE.Color();
    // Copper stays brown where hands rub it, around the window and at the crown. Green runs down everywhere else.
    const patina = (x, y, z) => c.lerpColors(copper, green, THREE.MathUtils.clamp(Math.hypot(x, y - 0.08) * (z > 0 ? 2.1 : 3) - 0.62 + 0.3 * Math.sin(x * 7 + z * 5) * Math.sin(y * 6 + x * 3) - Math.max(0, y - 0.5) * 2.4, 0, 1));
    const front = (x, y, z, turn) => ({ p: [Math.sin(turn) * z, y, Math.cos(turn) * z], r: [0, turn, 0] });
    const port = (r, turn, z, y) => [
      part(torus(r, r * 0.24, 12), '#c99a4e', front(0, y, z, turn)),
      ...Array.from({ length: 6 }, (_, i) => part(octa(r * 0.15), '#eec877', { p: [Math.sin(turn) * (z + r * 0.18) + Math.cos(turn) * Math.cos(i * 1.047 + 0.5) * r * 1.02, y + Math.sin(i * 1.047 + 0.5) * r * 1.02, Math.cos(turn) * (z + r * 0.18) - Math.sin(turn) * Math.cos(i * 1.047 + 0.5) * r * 1.02], ao: 0 })),
    ];
    const pane = (r, turn, z, y) => put(lit(cyl(r, r, 0.03, 12).rotateX(Math.PI / 2), '#f08a14', 0.9, 0), { p: front(0, y, z, turn).p, r: [0, (turn * 180) / Math.PI, 0] });
    s.lamp([0, 0.1, 1.05], '#ffc860', 2, 1.1);
    return put(group(
      solid([part(lathe([[0.56, -0.62], [0.6, -0.5], [0.57, -0.1], [0.545, 0.2], [0.46, 0.48], [0.3, 0.66], [0.13, 0.74], [0, 0.75]], 14), patina, { ao: 0.25, vary: 0.12 })], steel({ grain: [4, 3, 4], tint: 0.34, rough: 0.5, metal: 0.55, warm: 0.7 })),
      solid([
        part(lathe([[0.55, -0.74], [0.78, -0.72], [0.8, -0.63], [0.62, -0.56], [0.58, -0.6]], 14), '#b98444', { tip: '#e0b266' }),
        ...Array.from({ length: 10 }, (_, i) => part(cyl(0.05, 0.055, 0.07, 6), '#eec877', { p: [Math.sin(i * 0.628 + 0.2) * 0.7, -0.6, Math.cos(i * 0.628 + 0.2) * 0.7], ao: 0 })),
        part(lathe([[0.16, 0.7], [0.2, 0.74], [0.17, 0.82], [0, 0.84]], 8), '#d3a457'),
        part(torus(0.13, 0.04, 10), '#e0b266', { p: [0, 0.95, 0], r: [0, 0.5, 0] }),
        ...port(0.33, 0, 0.57, 0.08),
        ...port(0.17, 1.15, 0.57, 0.12),
        ...port(0.17, -1.15, 0.57, 0.12),
        part(cyl(0.028, 0.028, 0.62, 6), '#c99a4e', { p: [0, 0.08, 0.64] }),
        part(cyl(0.028, 0.028, 0.62, 6), '#c99a4e', { p: [0, 0.08, 0.64], r: [0, 0, Math.PI / 2] }),
      ], gold()),
      pane(0.31, 0, 0.575, 0.08), pane(0.15, 1.15, 0.575, 0.12), pane(0.15, -1.15, 0.575, 0.12),
      put(lit(cyl(0.23, 0.23, 0.01, 10).rotateX(Math.PI / 2), '#ffc040', 1.7, 0.05), { p: [0.02, 0.04, 0.592] }), put(glint(0.1, 0.24, '#fffbe0', 1.4), { p: [-0.12, 0.17, 0.605], r: [0, 0, -28] }),
      solid([[-0.36, -0.46, 0.5, 0.17, 1], [-0.55, -0.4, 0.3, 0.12, 5], [0.34, 0.42, 0.34, 0.12, 9]].map(([x, y, z, r, seed]) => part(rough(lathe([[r * 1.1, -r * 0.2], [r, r * 0.5], [r * 0.6, r], [r * 0.36, r * 0.95], [r * 0.24, r * 0.3], [0, r * 0.2]], 9), r * 0.13, seed), '#a98a86', { p: [x, y, z], r: [1.05, Math.atan2(x, z), 0], tip: '#fdeee0', ao: 0.5 })), bone()),
      solid([part(tube([[-0.5, -0.55, 0.45], [-0.62, -0.3, 0.42], [-0.6, -0.08, 0.36], [-0.7, 0.1, 0.3]], (t) => 0.075 * (1 - t * 0.6), { steps: 6 }), '#e8705f'), part(tube([[-0.61, -0.26, 0.42], [-0.74, -0.16, 0.4], [-0.78, -0.02, 0.38]], (t) => 0.055 * (1 - t * 0.6), { steps: 4 }), '#f08a72')], coral()),
    ), { r: [14, -17, 4] });
  },
  'ab.sword': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0.2, 0.35, 0.6], '#4ff0d8', 0.8, 1.2);
    // The blade runs like a wave. Sea glass: deep green in its heart, foam along both edges.
    const middle = (y) => 0.055 * Math.sin(y * 8.2 + 0.4) * THREE.MathUtils.smoothstep(y, 0.1, 0.5);
    const half = (y) => (0.215 + 0.035 * Math.sin(y * 16.4 + 1.2)) * Math.min(1, (1.56 - y) / 0.5) ** 0.75 + 0.002;
    const rows = Array.from({ length: 15 }, (_, i) => { const y = 0.04 + (i / 14) * 1.515; return [y, middle(y) - half(y), middle(y) + half(y)]; });
    const [deep, sea, foam, c] = [new THREE.Color('#023c48'), new THREE.Color('#0f9484'), new THREE.Color('#d8fff0'), new THREE.Color()];
    const water = (x, y) => { const k = Math.min(1, Math.abs(x - middle(y)) / Math.max(0.03, half(y))); return k < 0.6 ? c.lerpColors(deep, sea, k / 0.6) : c.lerpColors(sea, foam, ((k - 0.6) / 0.4) ** 1.5); };
    /** Half of the guard: a wave that rolls over. */
    const wave = (side) => part(tube([[0, 0.02, 0], [side * 0.18, -0.02, 0], [side * 0.34, 0.03, 0], [side * 0.4, 0.15, 0], [side * 0.33, 0.23, 0], [side * 0.26, 0.17, 0]], (t) => 0.125 * (1 - t * 0.6), { steps: 16, sides: 7 }), '#9a6a2c', { tip: '#ffe098', ao: 0 });
    return diagonal(group(
      solid(part(blade(rows, 0.15, 0.34), water, { ao: 0, vary: 0.08 }), ice({ inner: '#7fffe0', innerPower: 1.1 })),
      lit(sheet((u, v) => { const y = 0.24 + v * 0.98; return [middle(y) + (u - 0.5) * 0.05 * (1 - v), y, 0.082]; }, 1, 14), '#aaffe8', 1.5),
      solid([wave(-1), wave(1), part(lathe([[0.02, -0.62], [0.1, -0.58], [0.13, -0.49], [0.1, -0.41], [0.06, -0.38]], 8), '#9a6a2c', { tip: '#ffe098' })], gold()),
      solid([part(cyl(0.07, 0.065, 0.36, 8), '#17304a', { p: [0, -0.22, 0] }), ...wrap(0.072, -0.38, -0.08, 5, '#2f7a86', 0.028)], leather()),
      solid(part(gem(0.1, 0.13, 6).rotateX(Math.PI / 2), '#ff8a72', { p: [0, 0.03, 0.1] }), jewel({ inner: '#ff9a80' })),
    ), { roll: -20 });
  },
  'ab.daggers': (s) => {
    s.look({ fill: 0.95 });
    const [back, side, belly, c] = [new THREE.Color('#0e2f48'), new THREE.Color('#1f8f94'), new THREE.Color('#e8f0b8'), new THREE.Color()];
    const spine = [[0, 0.16, 0], [0.02, -0.06, 0], [0.15, -0.34, 0], [0.12, -0.66, 0], [-0.1, -0.88, 0], [-0.16, -1.14, 0], [0.04, -1.36, 0]];
    const curve = new THREE.CatmullRomCurve3(spine.map((p) => new THREE.Vector3(...p)));
    const line = Array.from({ length: 60 }, (_, i) => curve.getPoint(i / 59));
    /** Skin: dark along the back, pale along the belly, wherever the eel turns. */
    const slick = (dim) => (x, y) => {
      const near = line.reduce((a, p, i) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2; return d < a.d ? { d, i } : a; }, { d: 9, i: 0 });
      const t = curve.getTangent(near.i / 59);
      const k = THREE.MathUtils.clamp(((x - line[near.i].x) * -t.y + (y - line[near.i].y) * t.x) / 0.42 + 0.42, 0, 1);
      return (k < 0.6 ? c.lerpColors(back, side, k / 0.6) : c.lerpColors(side, belly, (k - 0.6) / 0.4)).multiplyScalar(dim);
    };
    /** Upper or lower jaw, as outlines from the throat to the snout: [height, x, half width, half depth]. */
    const jaw = (rows) => loft(rows.map(([y, x, w, d]) => oval(w, d, 9, 0.8).map(([a, , b]) => [x + a, y, b])));
    const fin = sheet((u, v) => { const t = 0.12 + v * 0.7; const p = curve.getPoint(t); const d = curve.getTangent(t); const h = 0.1 + (0.24 + 0.04 * Math.sin(v * 24)) * u * Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04)) ** 0.6; return [p.x + d.y * h, p.y - d.x * h, 0]; }, 2, 18);
    const tooth = (x, y, z, turn) => part(lathe([[0.034, 0], [0.02, 0.07], [0, 0.13]], 5), '#e8e0c0', { p: [x, y, z], r: [0, 0, turn], tip: '#ffffff', ao: 0 });
    const eel = (dim) => group(
      // The fang is the blade: glass with light at its edge.
      solid(part(blade([[0.3, -0.13, 0.13], [0.6, -0.16, 0.16], [0.95, -0.15, 0.13], [1.35, -0.13, 0.04], [1.72, -0.12, -0.11]], 0.14, 0.12), dim < 1 ? '#3a90a8' : '#4ab8c8', { tip: dim < 1 ? '#b0f0f4' : '#f4ffff', ao: 0, vary: 0.07 }), bone({ rough: 0.2, inner: '#8ff8ff', innerPower: 0.7, tint: 0.12 })),
      solid([
        part(tube(spine, (t) => 0.21 * (1 - t) ** 0.42 + 0.012, { steps: 28, sides: 9 }), slick(dim), { ao: 0 }),
        part(jaw([[-0.02, -0.03, 0.2, 0.22], [0.2, -0.16, 0.17, 0.22], [0.42, -0.26, 0.12, 0.17], [0.6, -0.3, 0.07, 0.1], [0.66, -0.31, 0.03, 0.05]]), slick(dim), { ao: 0, vary: 0.08 }),
        part(jaw([[-0.02, 0.05, 0.18, 0.2], [0.18, 0.2, 0.11, 0.18], [0.36, 0.31, 0.07, 0.13], [0.5, 0.36, 0.03, 0.06]]), slick(dim), { ao: 0, vary: 0.08 }),
      ], leather({ rough: 0.35, sky: 1.2 })),
      solid(part(ico(0.16, 1), '#7a1c34', { p: [0.02, 0.2, 0], s: [1, 1, 0.9], tip: '#e05a60' }), leather()),
      solid([tooth(-0.17, 0.46, 0.1, -2.2), tooth(-0.1, 0.3, 0.14, -2.0), tooth(0.22, 0.32, 0.1, 1.9), tooth(0.27, 0.44, 0.06, 1.8)], bone()),
      solid(part(fin, '#a82c40', { tip: '#ff9478', ao: 0 }), coral()),
      put(lit(ico(0.085, 1), '#ffe84a', 1.7, 0.3), { p: [-0.13, 0.14, 0.21] }),
      solid(part(ico(0.036, 1), '#14081c', { p: [-0.12, 0.16, 0.29], ao: 0 }), leather()),
    );
    s.lamp([-0.1, 0.1, 1.0], '#8ff4ff', 0.6, 0.9);
    return group(put(eel(1), { p: [0.12, -0.34, 0.3], r: [0, 0, -52], s: 1.04 }), put(eel(0.7), { p: [-0.22, 0.42, -0.3], r: [0, 0, -52], s: 0.86 }));
  },
  'ab.staff': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([0.32, 0.32, 0.55], '#4ff0e0', 1.6, 1.1);
    const parts = [];
    /** A branch and everything that grows from it; the tips are pale and round. */
    const grow = (from, turn, length, r, left, bow = 0) => {
      const to = [from[0] + Math.sin(turn) * length, from[1] + Math.cos(turn) * length, from[2] + (s.rand() - 0.5) * 0.16];
      const mid = [(from[0] + to[0]) / 2 + Math.cos(turn) * bow, (from[1] + to[1]) / 2 - Math.sin(turn) * bow, (from[2] + to[2]) / 2];
      parts.push(part(tube([from, mid, to], (t) => r * (1 - t * 0.3), { steps: 6, sides: 7 }), left ? '#a8242e' : '#c83a3c', { tip: left ? '#f0604c' : '#ff9a80', ao: 0, vary: 0.1 }));
      if (!left) return parts.push(part(rough(ico(r * 0.98, 1), r * 0.1, parts.length), '#ff9a84', { p: to, tip: '#fff0e0', ao: 0 }));
      for (const [k, l] of [[-0.5 - s.rand() * 0.14, 0.8], [0.42 + s.rand() * 0.16, 0.86]]) grow(to, turn + k, length * l, r * 0.76, left - 1, k * 0.08);
    };
    grow([-0.06, 0.4, 0], -0.95, 0.36, 0.125, 2, -0.06);
    grow([0.06, 0.4, 0], 0.95, 0.36, 0.125, 2, 0.06);
    grow([0, 0.42, -0.08], 0.02, 0.5, 0.12, 2);
    const trunk = tube([[0.02, -1.0, 0], [-0.03, -0.6, 0], [0.03, -0.15, 0], [0, 0.44, 0]], (t) => 0.085 + t * 0.045, { steps: 14, sides: 8 });
    const bandAt = (y, r) => part(lathe([[r, y - 0.05], [r + 0.045, y - 0.03], [r + 0.045, y + 0.03], [r, y + 0.05]], 9), '#9a6a2c', { tip: '#ffe098' });
    return diagonal(group(
      solid([part(trunk, '#7a1a2c', { tip: '#e0503f', ao: 0 }), ...parts], coral()),
      solid([bandAt(0.2, 0.115), bandAt(-0.2, 0.1), part(lathe([[0, -1.12], [0.08, -1.04], [0.11, -0.92], [0.07, -0.86]], 8), '#9a6a2c', { tip: '#ffe098' })], gold()),
      put(group(lit(ico(0.19, 2), '#3fe8d8', 1.5, 0.3), put(lit(ico(0.09, 1), '#e8fffa', 1.8), { p: [-0.05, 0.05, 0.14] })), { p: [0, 0.66, 0.2] }),
    ), { roll: -10, lean: -42 });
  },
  'ab.mace': (s) => {
    s.look({ fill: 0.92 });
    const iron = { tip: '#a8c8d0', vary: 0.12 };
    // An anchor held by its ring: the arms are the head of the hammer, the stock is the guard.
    const arm = (side) => part(tube([[side * 0.06, 0.72, 0], [side * 0.34, 0.66, 0], [side * 0.6, 0.42, 0], [side * 0.7, 0.12, 0]], (t) => 0.15 - 0.055 * t, { steps: 9, sides: 6 }), '#2f4a60', { ...iron, ao: 0 });
    const fluke = (side) => part(slab([[-0.2, -0.02], [-0.02, 0.4], [0.17, -0.06], [0, -0.13]].map(([x, y]) => [x * side, y]), 0.15, 0.05), '#2f4a60', { p: [side * 0.71, 0.05, 0], r: [0, 0, side * 0.12 + Math.PI], s: [1, 1, 1], ...iron });
    const barnacle = ([x, y, z, r], i) => part(rough(lathe([[r * 1.1, -r * 0.3], [r, r * 0.5], [r * 0.62, r], [r * 0.36, r * 0.9], [r * 0.22, r * 0.2], [0, r * 0.1]], 8), r * 0.12, i + 3), '#a98a86', { p: [x, y, z], r: [1.2, 0, x * 0.8], tip: '#fdeee0', ao: 0.5 });
    return diagonal(group(
      solid([
        part(taper(0.17, 0.13, 1.25, 0.17, 0.13), '#2f4a60', { p: [0, 0.16, 0], ...iron }),
        part(slab([[-0.24, 0.02], [-0.17, 0.2], [0, 0.29], [0.17, 0.2], [0.24, 0.02], [0.12, -0.16], [-0.12, -0.16]], 0.36, 0.07), '#35546a', { p: [0, 0.68, 0], ...iron }),
        arm(-1), arm(1), fluke(-1), fluke(1),
        part(torus(0.15, 0.05, 10), '#2f4a60', { p: [0, -0.98, 0], r: [0, 0.5, 0], ...iron }),
      ], steel({ rough: 0.45, metal: 0.6, tint: 0.3, grain: [5, 5, 5] })),
      solid([part(cyl(0.065, 0.065, 0.8, 8).rotateZ(Math.PI / 2), '#8a5a28', { p: [0, -0.2, 0], tip: '#ecc27c' }), ...[-1, 1].map((k) => part(ico(0.11, 1), '#8a5a28', { p: [k * 0.42, -0.2, 0], tip: '#ffe098' }))], gold()),
      solid([part(cyl(0.085, 0.085, 0.5, 8), '#5a4030', { p: [0, -0.58, 0] }), ...wrap(0.09, -0.84, -0.3, 6, '#b08a54', 0.042)], cloth({ inner: '#ffd890' })),
      solid([[-0.4, 0.6, 0.12, 0.11], [-0.52, 0.46, 0.1, 0.075], [-0.27, 0.72, 0.13, 0.07]].map(barnacle), bone()),
      solid(part(gem(0.1, 0.15, 6).rotateX(Math.PI / 2), '#2fd8cc', { p: [0, 0.7, 0.18] }), jewel({ inner: '#8ffff0', innerPower: 1.5 })),
    ), { roll: -22, tilt: 4 });
  },
  'ab.lute': (s) => {
    s.look({ fill: 0.93 });
    // A real shell: a tube wound on a spiral, every turn half as wide again as the last. Its axis lies along x, the tip to the left.
    const TURNS = 4.4;
    const size = (t) => 0.68 ** ((1 - t) * TURNS);
    const angle = (t) => (t - 1) * TURNS * Math.PI * 2 - 0.45;
    const wind = (t, out = 0) => { const k = size(t); return new THREE.Vector3(0.3 - 1.12 * (1 - k), Math.sin(angle(t)) * k * (0.27 + out), Math.cos(angle(t)) * k * (0.27 + out)); };
    // `tube` counts along the length of the curve, and that grows as evenly as the shell does.
    const whorls = part(tube(Array.from({ length: 80 }, (_, i) => wind(-0.5 + (i / 79) * 1.5)), (t) => 0.34 * (size(-0.5) + (1 - size(-0.5)) * t), { steps: 130, sides: 8 }), '#b8604e', { tip: '#ffe6cc', vary: 0.08, ao: 0 });
    /** Spines sit on the shoulder of every turn. */
    const spines = [0, 1, 2, 5, 6, 7, 8, 9, 10].map((i) => { const t = 0.965 - i * 0.052; const k = size(t); return part(lathe([[0.12 * k, -0.05 * k], [0.06 * k, 0.12 * k], [0, 0.27 * k]], 6), '#d08070', { p: wind(t, 0.29).toArray(), r: [Math.PI / 2 - angle(t), 0, 0.35], tip: '#fff4e0', ao: 0 }); });
    // The mouth opens upwards, towards the player; the strings come out of it.
    const mouth = wind(1);
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.12, 0.8, 0.6).normalize());
    const set = (g) => g.applyMatrix4(new THREE.Matrix4().compose(mouth, turn, new THREE.Vector3(1.12, 1, 0.95)));
    const lip = set(lathe([[0.33, -0.12], [0.37, 0.1], [0.5, 0.24], [0.55, 0.3], [0.48, 0.31], [0.36, 0.2], [0.28, 0.06]], 14));
    const throat = set(lathe([[0.33, 0.16], [0.24, 0.07], [0, 0.03]], 14));
    const horn = (side) => part(tube([[side * 0.3 - 0.02, 0.18, -0.05], [side * 0.56, 0.44, -0.02], [side * 0.6, 0.8, 0], [side * 0.44, 1.1, 0], [side * 0.56, 1.36, 0]], (t) => 0.13 * (1 - t * 0.6), { steps: 14, sides: 7 }), '#a8503f', { tip: '#ffe4c8', ao: 0 });
    s.lamp([mouth.x, mouth.y + 0.32, mouth.z + 0.26], '#5ff0e0', 0.9, 0.6);
    return put(group(
      solid([whorls, ...spines, horn(-1), horn(1)], coral({ bump: 0.35, innerPower: 0.15 })),
      solid(part(lip, '#e0525e', { tip: '#ffc8b4', ao: 0 }), coral({ rough: 0.35, bump: 0.2 })),
      solid(part(throat, '#5a1030', { ao: 0 }), coral({ rough: 0.4, bump: 0.2 })),
      lit(set(lathe([[0.21, 0.085], [0, 0.05]], 12)), '#1fc8bc', 1.1, 0.3),
      solid([part(cyl(0.06, 0.06, 1.2, 8).rotateZ(Math.PI / 2), '#9a6a2c', { p: [0, 1.06, 0.05], tip: '#ffe098' }), ...[-1, 1].map((k) => part(ico(0.1, 1), '#9a6a2c', { p: [k * 0.62, 1.06, 0.05], tip: '#ffe098' }))], gold()),
      ...[-1.5, -0.5, 0.5, 1.5].map((k) => lit(tube([[mouth.x + k * 0.1, mouth.y + 0.14, mouth.z + 0.16], [k * 0.15, 1.06, 0.13]], 0.016, { steps: 2, sides: 4 }), '#eafff8', 1.1)),
    ), { r: [10, -10, -4] });
  },
  'ab.armor': (s) => {
    s.look({ fill: 0.92 });
    const wide = (y) => THREE.MathUtils.lerp(0.5, 0.62, THREE.MathUtils.smoothstep(y, -0.4, 0.3)) - 0.24 * THREE.MathUtils.smoothstep(y, 0.42, 0.72) + 0.06 * THREE.MathUtils.smoothstep(-y, 0.3, 0.8);
    const tones = [['#0f3a48', '#4fb0a8'], ['#13454e', '#6fd0b8'], ['#0f3a48', '#5fc0c0'], ['#3a2a28', '#b8845c']];
    /** A fish scale: its lower end round, standing off a little. */
    const scale = (k) => slab([[-0.1, 0.1], [0.1, 0.1], [0.115, -0.04], [0.06, -0.14], [0, -0.17], [-0.06, -0.14], [-0.115, -0.04]].map(([x, y]) => [x * k, y * k]), 0.06, 0.022);
    const tone = () => tones[[0, 1, 2, 1, 2, 0, 1, 3][Math.floor(s.rand() * 8)]];
    const coat = Array.from({ length: 8 }, (_, row) => { const y = -0.76 + row * 0.165; return Array.from({ length: 9 }, (_, i) => { const a = (i - 4 + (row % 2) * 0.5) * 0.36; const [low, high] = tone(); return part(scale(1.12), low, { p: [Math.sin(a) * wide(y) * 1.02, y, Math.cos(a) * wide(y) * 0.7], r: [-0.16 * Math.cos(a), a, 0], tip: high, vary: 0.1, ao: 0.3 }); }); });
    /** A wide short sleeve: rings of scales round the arm. */
    const sleeve = (side) => Array.from({ length: 4 }, (_, row) => { const d = 0.5 - row * 0.15; const lean = side * 0.72; return Array.from({ length: 7 }, (_, i) => { const a = (i - 3 + (row % 2) * 0.5) * 0.5; const r = 0.215 + d * 0.07; const m = new THREE.Matrix4().makeRotationZ(lean).setPosition(side * 0.44, 0.48, 0); const [low, high] = tone(); return part(scale(1), low, { r: [-0.16, a, 0], p: [Math.sin(a) * r, -d, Math.cos(a) * r], tip: high, vary: 0.1, ao: 0.3 }).applyMatrix4(m); }); });
    const lining = (side) => part(cyl(0.2, 0.25, 0.56, 10), '#141c30', { ao: 0 }).applyMatrix4(new THREE.Matrix4().makeRotationZ(side * 0.72).setPosition(side * 0.62, 0.27, 0));
    const barnacle = ([x, y, z, r], i) => part(rough(lathe([[r * 1.15, -r * 0.4], [r, r * 0.45], [r * 0.62, r], [r * 0.38, r * 0.9], [r * 0.24, r * 0.2], [0, r * 0.1]], 8), r * 0.12, i + 3), '#a08078', { p: [x, y, z], r: [0.95, 0, -(x - 0.2) * 0.9], tip: '#fff2e2', ao: 0.55 });
    const crust = [[0.5, 0.6, 0.24, 0.15], [0.7, 0.5, 0.22, 0.12], [0.32, 0.55, 0.38, 0.1], [0.55, 0.38, 0.36, 0.11], [0.38, 0.32, 0.46, 0.075], [0.76, 0.3, 0.27, 0.085], [0.27, 0.16, 0.49, 0.06]].map(barnacle);
    return put(group(
      solid([part(lathe([[0.54, -0.8], [0.47, -0.4], [0.58, 0.3], [0.5, 0.58], [0.3, 0.68]], 12).scale(1, 1, 0.66), '#141c30', { ao: 0 }), lining(-1), lining(1)], leather()),
      solid([...coat, ...sleeve(-1), ...sleeve(1)], steel({ rough: 0.42, metal: 0.5, tint: 0.24, grain: [5, 5, 5] })),
      // The brass collar of a diving dress, bolted down.
      solid([
        part(lathe([[0.42, 0.5], [0.46, 0.55], [0.4, 0.66], [0.31, 0.7], [0.31, 0.82], [0.36, 0.84], [0.36, 0.9], [0.27, 0.9], [0.25, 0.7]], 14).scale(1, 1, 0.78), '#9a6a2c', { tip: '#ffe098' }),
        ...[-1.2, -0.6, 0, 0.6, 1.2].map((a) => part(octa(0.05), '#c99a4e', { p: [Math.sin(a) * 0.43, 0.6, Math.cos(a) * 0.35], tip: '#fff0b8', ao: 0 })),
        part(lathe([[0.5, -0.36], [0.56, -0.34], [0.56, -0.24], [0.5, -0.22]], 14).scale(1, 1, 0.76), '#7a4a24', { tip: '#d8a45c' }),
        part(cyl(0.12, 0.12, 0.08, 8).rotateX(Math.PI / 2), '#9a6a2c', { p: [0, -0.29, 0.43], tip: '#ffe098' }),
      ], gold()),
      solid(part(gem(0.075, 0.11, 6).rotateX(Math.PI / 2), '#2fd8cc', { p: [0, -0.29, 0.48] }), jewel({ inner: '#8ffff0', innerPower: 1.4 })),
      solid(crust, bone()),
    ), { r: [6, -14, 0] });
  },
  'ab.gloves': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0.0, 0.42, 0.85], '#d8fff4', 0.35, 0.9);
    const FAT = 1.18;
    const [deep, teal, c] = [new THREE.Color('#163e5a'), new THREE.Color('#44b0b2'), new THREE.Color()];
    const glove = hand((x, y) => c.lerpColors(deep, teal, THREE.MathUtils.clamp(y * 0.95, 0, 1)), { curl: [0.4, 0.34, 0.34, 0.4], thumb: 0.95, spread: 1.3, fat: FAT, cuff: 0.3, vary: 0.08 });
    /** Where a finger is, from its root (0) to its tip (1). */
    const finger = (name) => { const joints = glove.bones.filter(([n]) => n === name).flatMap(([, k, m, l]) => [new THREE.Vector3().setFromMatrixPosition(m), ...(k === 2 ? [new THREE.Vector3(0, l, 0).applyMatrix4(m)] : [])]); return (t) => { const x = Math.min(2.999, t * 3); const i = Math.floor(x); return joints[i].clone().lerp(joints[i + 1], x - i); }; };
    /** Skin between two fingers, its free edge hanging in. */
    const web = (a, b, reach = 0.92) => { const [p, q] = [finger(a), finger(b)]; return part(sheet((u, v) => { const t = v * (reach - 0.3 * Math.sin(Math.PI * u)); const at = p(t).lerp(q(t), u); return [at.x, at.y, at.z - 0.02 - 0.03 * Math.sin(Math.PI * u)]; }, 5, 5), '#3fb0a4', { tip: '#c0ffe4', ao: 0, vary: 0.08 }); };
    const [cream, rose, sea] = [new THREE.Color('#fff0e0'), new THREE.Color('#f0a0b8'), new THREE.Color('#5fb8c0')];
    const sheen = (k) => (k < 0.5 ? c.lerpColors(cream, rose, Math.max(0, k) * 2) : c.lerpColors(rose, sea, Math.min(1, k * 2 - 1)));
    const bolts = Array.from({ length: 6 }, (_, i) => { const a = (i - 2.5) * 0.5; return part(octa(0.034), '#c99a4e', { p: [Math.sin(a) * 0.195, -0.17, Math.cos(a) * 0.165], tip: '#fff0b8', ao: 0 }); });
    return put(group(
      solid(glove, leather({ rough: 0.42, sky: 1.1 })),
      solid([web(0, 1), web(1, 2), web(2, 3), web('thumb', 0, 0.75)], coral({ rough: 0.45, bump: 0.2, inner: '#7affdc', innerPower: 0.35 })),
      solid([part(strap(0.17, 0.14, 0.13, { lip: 0.034, n: 12 }), '#9a6a2c', { p: [0, -0.235, 0], tip: '#ffe098' }), ...bolts], gold()),
      solid(part(strap(0.18, 0.15, 0.2, { flare: 0.86, lip: 0.03, n: 12 }), '#6a1a2c', { p: [0, -0.43, 0], tip: '#d8504a' }), cloth()),
      // The pearl: nacre runs from rose to sea green across it.
      solid(part(ico(0.19, 2), (x, y) => sheen(0.5 + (x - 0.02 - y + 0.34) * 1.9), { p: [0.02, 0.34, 0.25], ao: 0, vary: 0.05 }), jewel({ inner: '#ffe8f0', innerPower: 0.3, rough: 0.25, puff: 0.7, sky: 0.7 })),
      put(glint(0.05, 0.1, '#ffffff', 1.8), { p: [-0.05, 0.42, 0.43], r: [0, 0, -30] }),
    ), { r: [-12, 10, -16] });
  },
  'ab.boots': (s) => {
    s.look({ fill: 0.92 });
    // Toes along +z. The sole is a slab of lead as thick as a fist.
    const sole = [[-0.2, -0.5], [-0.27, -0.3], [-0.25, 0], [-0.31, 0.35], [-0.27, 0.66], [-0.1, 0.8], [0.1, 0.8], [0.27, 0.66], [0.31, 0.35], [0.25, 0], [0.27, -0.3], [0.2, -0.5]];
    const flat = (k, depth, y) => slab(sole.map(([x, z]) => [x * k, -z * k]), depth, 0.045).rotateX(-Math.PI / 2).translate(0, y, 0);
    /** Rings across the foot: how far forward, half width, height. */
    const over = (rows) => loft(rows.map(([z, w, h]) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * w, 0.13 + Math.sin(a) ** 0.8 * h, z]; })));
    const ring = (y, z, w, d) => oval(w, d, 10).map(([x, , v]) => [x, y, v + z]);
    const band = (y, z, w, d, h) => part(strap(w, d, h, { lip: 0.024, n: 10 }).translate(0, y, z), '#6a1a2c', { tip: '#e0604e', ao: 0.2 });
    const boot = [
      [[part(flat(1.07, 0.34, -0.05), '#2c3a58', { tip: '#93a8c8', vary: 0.12, ao: 0.3 }), ...[-1, 1].flatMap((k) => [-0.3, 0.02, 0.34].map((z) => part(ico(0.05, 0), '#c99a4e', { p: [k * (z > 0.1 ? 0.325 : 0.28), -0.04, z], tip: '#ffe8a8', ao: 0 })))], steel({ metal: 0.45, rough: 0.55, tint: 0.3, grain: [5, 5, 5] })],
      [[
        part(over([[-0.48, 0.1, 0.2], [-0.42, 0.2, 0.42], [-0.2, 0.225, 0.5], [0.05, 0.225, 0.42], [0.3, 0.25, 0.3], [0.5, 0.24, 0.24]]), '#123044', { tip: '#3f98a0' }),
        part(loft([ring(0.34, -0.17, 0.225, 0.26), ring(0.56, -0.2, 0.21, 0.23), ring(0.8, -0.2, 0.235, 0.255), ring(1.02, -0.19, 0.27, 0.29)]), '#123044', { tip: '#58b8b8' }),
      ], leather({ rough: 0.5 })],
      [[part(over([[0.34, 0.272, 0.3], [0.42, 0.285, 0.3], [0.6, 0.255, 0.25], [0.72, 0.17, 0.17], [0.77, 0.06, 0.08]]), '#9a6a2c', { tip: '#ffe098' }), part(cyl(0.1, 0.1, 0.05, 8).rotateZ(Math.PI / 2), '#9a6a2c', { p: [-0.27, 0.6, -0.18], tip: '#ffe098' }), part(cyl(0.1, 0.1, 0.05, 8).rotateZ(Math.PI / 2), '#9a6a2c', { p: [0.27, 0.6, -0.18], tip: '#ffe098' })], gold()],
      [[band(0.53, -0.2, 0.235, 0.255, 0.13), part(tube([[-0.24, 0.16, 0.16], [-0.2, 0.42, 0.14], [0, 0.56, 0.12], [0.2, 0.42, 0.14], [0.24, 0.16, 0.16]], 0.07, { steps: 12, squash: 0.45 }), '#6a1a2c', { tip: '#e0604e', ao: 0 })], leather()],
      [[part(loft([ring(0.94, -0.19, 0.27, 0.29), ring(0.98, -0.19, 0.32, 0.34), ring(1.1, -0.19, 0.325, 0.345), ring(1.15, -0.19, 0.28, 0.3), ring(1.05, -0.19, 0.2, 0.22)]), '#7a6248', { tip: '#f0dcb0' })], cloth()],
    ];
    const pose = (p, turn) => put(group(boot.map(([parts, m]) => solid(parts, m))), { p, r: [0, turn, 0] });
    return put(group(pose([0.12, 0, 0.2], -58), pose([0.5, 0.0, -0.52], -44)), { r: [16, 0, 0] });
  },
  'ab.ring': (s) => {
    s.look({ fill: 0.9 });
    s.lamp([-0.2, 0.85, 0.7], '#4ff0e0', 0.7, 0.8);
    // Mother of pearl: every colour of the sea, none of them for long.
    const stops = ['#ffe8d8', '#ff9fc0', '#b48cf0', '#6fc8f0', '#8ff0c8', '#fff4d0'].map((x) => new THREE.Color(x));
    const c = new THREE.Color();
    const nacre = (x, y, z) => { const k = (((Math.atan2(y, x) * 1.6 + z * 2.6 + Math.hypot(x, y) * 3) % 6) + 6) % 6; return c.lerpColors(stops[Math.floor(k)], stops[(Math.floor(k) + 1) % 6], k % 1); };
    // One turn of a band that rises like a wave at its end and breaks over the stone.
    const turn = Array.from({ length: 12 }, (_, i) => { const a = (92 + i * 28.5) / 57.3; return [Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0]; });
    const curve = new THREE.CatmullRomCurve3([...turn, [0.46, 0.66, 0], [0.4, 0.94, 0], [0.2, 1.14, 0], [-0.06, 1.15, 0], [-0.25, 1.0, 0], [-0.23, 0.86, 0]].map((p) => new THREE.Vector3(...p)));
    const wide = along([0.12, 0.13, 0.15, 0.18, 0.22, 0.26, 0.28, 0.26, 0.2, 0.12, 0.03]);
    const N = 60;
    const at = (t) => { const p = curve.getPointAt(t); const d = curve.getTangentAt(t); return [p, [d.y, -d.x], wide(t)]; };
    const ribbon = loft(Array.from({ length: N + 1 }, (_, i) => { const [q, n, w] = at(i / N); const th = 0.035 + w * 0.22; const ridge = i % 2 ? 0.01 : 0; const p = (k, z) => [q.x + n[0] * k, q.y + n[1] * k, z]; return [p(0, -w), p(th + ridge, -w * 0.8), p(th * 1.5 + ridge, 0), p(th + ridge, w * 0.8), p(0, w), p(-0.03, 0)]; }));
    const edge = (k) => part(tube(Array.from({ length: 34 }, (_, i) => { const [q, n, w] = at(i / 33); return [q.x + n[0] * 0.02, q.y + n[1] * 0.02, k * w]; }), (t) => 0.034 - t * 0.008, { steps: 60, sides: 5 }), '#9a6a2c', { tip: '#ffe098', ao: 0 });
    return put(group(
      solid(part(ribbon, nacre, { ao: 0, vary: 0.08 }), surface({ rough: 0.22, metal: 0.25, grain: [3, 3, 3], tint: 0.12, bump: 0.15, puff: 0.45, sky: 1.2, inner: '#ffe8ff', innerPower: 0.25 })),
      solid([edge(-1), edge(1)], gold()),
      solid(part(rough(ico(0.22, 1), 0.012, 3), '#0fa098', { p: [0.06, 0.9, 0.06], tip: '#b8fff4', vary: 0.22, ao: 0 }), jewel({ inner: '#6ffff0', innerPower: 1.1 })),
    ), { r: [-12, 26, 0] });
  },
  'ab.necklace': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([0, -0.6, 0.9], '#8ff4ff', 1.2, 0.8);
    const loop = new THREE.CatmullRomCurve3([[0, -0.1, 0.1], [-0.5, 0.06, 0.06], [-0.82, 0.4, 0], [-0.62, 0.76, -0.1], [0, 0.88, -0.16], [0.62, 0.76, -0.1], [0.82, 0.4, 0], [0.5, 0.06, 0.06]].map((p) => new THREE.Vector3(...p)), true);
    const N = 12;
    const bead = (_, i) => part(ico(i % 3 === 1 ? 0.22 : 0.185, 1), i % 3 === 1 ? '#a8303c' : '#0a4a50', { p: loop.getPointAt((i + 0.5) / N).toArray(), r: [i, i * 2, 0], tip: i % 3 === 1 ? '#ff9a80' : '#5fd8c0', ao: 0.2, vary: 0.12 });
    // One ribbon of kelp winds round the beads.
    const weed = sheet((u, v) => {
      const t = 0.46 + v * 0.42;
      const [p, d] = [loop.getPointAt(t), loop.getTangentAt(t)];
      const n = new THREE.Vector3(-d.y, d.x, 0);
      const a = v * Math.PI * 4.6 + 0.6;
      const w = 0.13 * Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04)) ** 0.4;
      return p.addScaledVector(n, Math.cos(a) * 0.25).addScaledVector(d, (u - 0.5) * 2 * w).setZ(p.z + Math.sin(a) * 0.25).toArray();
    }, 2, 60);
    /** Half a shell: a fan of ribs from the hinge up to a wavy rim, hollow towards the viewer (`deep` < 0: away from him). */
    const valve = (deep, k) => sheet((u, v) => {
      const a = (u - 0.5) * 3.3;
      const rib = Math.cos((u - 0.5) * Math.PI * 14);
      const r = v * k * (0.66 + 0.035 * rib * v);
      return [Math.sin(a) * r * 1.12, Math.cos(a) * r + 0.06 * v, -deep * Math.sin(Math.PI * Math.min(1, v * 0.72 + 0.1)) + 0.022 * rib * v];
    }, 56, 8);
    const nacre = () => surface({ rough: 0.25, metal: 0.1, grain: [3, 3, 3], tint: 0.16, bump: 0.2, puff: 0.5, inner: '#ffc8f0', innerPower: 0.5, sky: 1.1 });
    const [sea, cream, rose, c] = [new THREE.Color('#5fc8d0'), new THREE.Color('#fff4ec'), new THREE.Color('#e89ac8'), new THREE.Color()];
    const pearly = (x, y) => { const k = 0.5 + 0.5 * Math.sin(x * 6 + y * 7); return (k < 0.5 ? c.lerpColors(sea, cream, k * 2) : c.lerpColors(cream, rose, k * 2 - 1)).multiplyScalar(0.22 + 0.78 * THREE.MathUtils.smoothstep(Math.hypot(x, y), 0.16, 0.6)); };
    const half = (deep, back) => group(
      solid(part(valve(deep, 1), pearly, { vary: 0.06, ao: 0 }), nacre()),
      put(solid(part(valve(deep * 1.2, 1.12), '#1f4a58', { tip: '#8cc4bc', vary: 0.1, ao: 0 }), stone({ bump: 0.6 })), { p: [0, -0.03, back] }),
    );
    return put(group(
      solid(part(tube(Array.from({ length: 16 }, (_, i) => loop.getPointAt(i / 16).toArray()), 0.05, { closed: true, steps: 40, sides: 5 }), '#6a4c2c', { tip: '#e8c888', ao: 0 }), cloth()),
      solid(Array.from({ length: N }, bead), jewel({ rough: 0.2, inner: '#6fe8d8', innerPower: 0.35, puff: 0.5 })),
      solid(part(weed, '#4a6a1c', { tip: '#c8dc5a', ao: 0 }), moss({ grain: [6, 6, 6], bump: 0.4 })),
      // Dark between the halves, where they hold together.
      solid(part(ico(0.56, 2), '#143038', { p: [0, -0.92, -0.02], s: [1.05, 0.3, 0.3], tip: '#2a5660', ao: 0 }), stone()),
      put(half(0.18, -0.06), { p: [0, -0.96, 0], r: [-6, 0, 0], s: 1.24 }),
      put(half(-0.34, 0.07), { p: [0, -0.86, 0], r: [118, 0, 0], s: 1.24 }),
      put(solid(part(ico(0.26, 2), '#bfe6f4', { tip: '#ffffff', vary: 0.03, ao: 0 }), surface({ rough: 0.18, tint: 0.04, bump: 0, puff: 1, inner: '#aef4ff', innerPower: 0.9 })), { p: [0.02, -0.86, 0.42] }),
    ), { r: [6, -12, 0] });
  },
  'ab.artifact': (s) => {
    s.look({ fill: 0.92, keyPower: 2.8 });
    s.lamp([0.12, 0.2, 0.5], '#5ffff0', 3.2, 1.6);
    // The lower jaw of an anglerfish; its lamp still hangs in front of the teeth.
    const arc = (a, r = 1, y = 0) => [Math.sin(a) * 0.72 * r, -0.52 + y + 0.34 * (1 - Math.cos(a)) * 0.7, Math.cos(a) * 0.56 * r];
    const jaw = tube(Array.from({ length: 13 }, (_, i) => arc(-1.9 + i * 0.3167)), (t) => 0.13 + 0.12 * Math.sin(Math.PI * t), { steps: 26, sides: 8 });
    const gum = tube(Array.from({ length: 11 }, (_, i) => arc(-1.7 + i * 0.34, 0.92, 0.15)), (t) => 0.06 + 0.06 * Math.sin(Math.PI * t), { steps: 20, sides: 6 });
    const tooth = (i) => { const a = -1.62 + i * 0.36; const l = [0.36, 0.6, 0.44, 0.3][i % 4] * (1 - Math.abs(i - 4.5) * 0.04); const [x, y, z] = arc(a, 0.95, 0.16); return part(tube([[x, y - 0.04, z], [x * 1.08, y + l * 0.5, z * 1.12], [x * 0.94, y + l, z * 0.98]], (t) => 0.062 * (1 - t) ** 0.8 + 0.002, { steps: 6, sides: 6 }), '#7fb0b0', { tip: '#ffffff', ao: 0, vary: 0.06 }); };
    const stalk = tube([[-0.62, -0.3, -0.34], [-0.8, 0.12, -0.26], [-0.72, 0.62, -0.12], [-0.38, 0.96, 0.02], [0.02, 0.92, 0.1], [0.14, 0.62, 0.14]], (t) => 0.105 - 0.055 * t, { steps: 22, sides: 7 });
    const bulb = lathe([[0, -0.32], [0.14, -0.28], [0.25, -0.14], [0.27, 0.02], [0.2, 0.18], [0.09, 0.3], [0.06, 0.36]], 12);
    return put(group(
      solid([part(jaw, '#101c38', { tip: '#3f8a98', ao: 0 }), part(stalk, '#16284a', { tip: '#5fb0b0', ao: 0 }), part(ico(0.18, 1), '#101c38', { p: [-0.63, -0.32, -0.32], tip: '#3f8a98' })], leather({ rough: 0.45, sky: 1.2 })),
      solid(part(gum, '#5a1034', { tip: '#d0506a', ao: 0 }), skin()),
      solid(Array.from({ length: 10 }, (_, i) => tooth(i)), bone({ rough: 0.3, inner: '#a8fff4', innerPower: 0.5, tint: 0.12 })),
      put(group(lit(bulb, '#2fe0c8', 1.7, 0.3), put(lit(ico(0.15, 1), '#b8fff0', 1.7, 0.4), { p: [-0.01, -0.06, 0.15] })), { p: [0.14, 0.26, 0.16] }),
      solid(part(lathe([[0.07, 0], [0.12, 0.04], [0.1, 0.12], [0.05, 0.16]], 8), '#1f5a68', { p: [0.14, 0.54, 0.15], tip: '#8fe0d0' }), leather()),
    ), { r: [12, 20, 0] });
  },
};
