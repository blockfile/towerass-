/** Bard: Hymns are amber, Dirges are violet and rose. */
import * as THREE from 'three';
import { blade, bone, box, cloth, cone, cut, cyl, gold, group, ice, ico, jewel, lathe, leather, loft, oval, part, put, rough, sheet, slab, solid, steel, stone, surface, taper, torus, tube, wood } from '../kit.js';
import { band, burst, flame, halo, lit, ring, sparks, star } from '../light.js';

const DEG = Math.PI / 180;
const both = (half) => [...half, ...half.filter(([x]) => x).map(([x, y]) => [-x, y]).reverse()];
/** The head of a note, a tilted egg. */
const noteHead = (w, h, d) => slab(oval(w, h, 14, 1).map(([x, , y]) => [x, y]), d, d * 0.26);
/** Points on a circle, from one angle to another. */
const arc = (x, y, r, from, to, z = 0, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * DEG; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });

export default {
  chord: (s) => {
    s.look({ drift: [0, 0, 0.45, 0], keyPower: 3.8 });
    s.ground({ at: [0.0, -0.05], glow: 1, spread: 0.66, streak: 0.5, angle: 25, planes: 0.3 });
    // The moment before the note: the plectrum has the middle string at its sharpest bend.
    const RISE = 0.46;
    const at = [-0.1, -0.5];
    const string = (from, to, color, power) => lit(tube([[...from, 0], [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0], [...to, 0]], 0.045, { sides: 8, steps: 4 }), color, power, 0.25);
    for (const k of [0.4, -0.74]) s.add(string([-1.2, -1.2 * RISE + k], [1.2, 1.2 * RISE + k], '#ffb040', 1.25));
    s.add(put(group(string([-1.2, -1.2 * RISE - 0.04], at, '#ffd078', 1.8), string(at, [1.2, 1.2 * RISE - 0.04], '#ffd078', 1.8)), { p: [0, 0, 0.12] }));
    const pick = [[0, -0.66], [0.13, -0.5], [0.36, -0.02], [0.44, 0.22], [0.36, 0.4], [0.18, 0.47], [0, 0.49]];
    s.add(put(group(
      solid(part(slab(both(pick), 0.15, 0.05), '#8a2416', { tip: '#ff9a5a', vary: 0.12 }), surface({ rough: 0.25, grain: [3, 3, 3], tint: 0.4, bump: 0.1, inner: '#ff8a4a', innerPower: 0.35 })),
      solid(part(slab(both([[0, 0.0], [0.11, 0.14], [0, 0.3]]), 0.18, 0.03), '#c98f2c', { p: [0, 0, 0.01], tip: '#ffe8a4' }), gold()),
    ), { p: [0.13, 0.14, 0.45], r: [10, -14, -20], s: 1.06 }));
    s.add(put(burst({ n: 11, inner: 0.1, outer: 0.44, color: '#ffc878', power: 2.2, seed: 4, turn: 30 }), { p: [-0.09, -0.49, 0.62] }));
    s.lamp([-0.05, -0.4, 0.9], '#ffc070', 2.4, 1.2);
  },

  hymnOfValor: (s) => {
    s.look({ drift: [0, 0, 0.3, 0], keyPower: 4.4 });
    s.ground({ at: [0.1, 0.12], glow: 0.95, spread: 0.66, planes: 0.2 });
    const line = (y) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [-1.05 + t * 2.1, y + Math.sin(t * 5.4 + 0.4) * 0.1 + (t - 0.5) * 0.3, -0.35]; });
    for (const y of [-0.2, 0.18]) s.add(band(line(y), { wide: 0.055, color: '#d9802c', power: 0.6, seed: y, fade: [0.25, 0.25] }));
    // A note whose stem ends in the point of a blade and whose flag is a pennant, hemmed in gold.
    const flag = (from, to, off = 0) => sheet((u, v) => {
      const k = from + (to - from) * u;
      const w = 0.62 * (1 - v) ** 0.72;
      return [0.05 + Math.sin(v * 1.9) * 0.66, 0.68 - v * 0.34 - v * v * 0.56 - (k - 0.3) * w, 0.04 + off + 0.13 * Math.sin(v * 8.5 + k * 1.6) * Math.min(1, v * 4)];
    }, 4, 14);
    s.add(put(group(
      solid([
        part(blade([[-0.66, -0.085, 0.085], [0.66, -0.085, 0.085], [0.98, 0, 0]], 0.17, 0.3), '#b87a1e', { tip: '#fff0c0' }),
        part(slab(oval(0.42, 0.29, 14, 1).map(([x, , y]) => [x, y]), 0.42, 0.11), '#8a5210', { p: [-0.27, -0.6, 0.03], r: [0, 0, 0.42], tip: '#ffdc84', vary: 0.04 }),
        part(flag(0, 0.1, 0.02), '#c98a2a', { tip: '#ffe49a', ao: 0 }), part(flag(0.9, 1, 0.02), '#c98a2a', { tip: '#ffe49a', ao: 0 }),
      ], gold({ puff: 0.75 })),
      solid(part(flag(0, 1), '#8f1020', { tip: '#e0303a', vary: 0.08, ao: 0.1 }), cloth({ inner: '#ff6a3a', innerPower: 0.18, puff: 0.4 })),
    ), { p: [0.03, 0.09, 0.1], r: [6, -14, -6], s: 0.9 }));
    s.lamp([0.3, 0.3, 0.9], '#ffcf80', 1.5, 2);
  },

  quickstep: (s) => {
    s.look({ drift: [0, 0, 0.12, 0], keyPower: 4 });
    s.ground({ at: [0.15, 0.0], glow: 0.95, spread: 0.72, streak: 0.8, angle: 6, planes: 0.6 });
    // Two joined notes on the run: their stems are legs, their heads are shoes.
    const rows = [[0, 0.1, 0.33, 0.13], [0.09, 0.1, 0.36, 0.15], [0.19, 0.04, 0.27, 0.14], [0.29, -0.05, 0.16, 0.12], [0.4, -0.08, 0.12, 0.1], [0.48, -0.08, 0.14, 0.12]];
    const shoe = (turn, p) => put(group(
      solid([
        part(loft(rows.map(([y, x, l, w]) => Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) / 12) * Math.PI * 2; return [x + Math.cos(a) * l, y, Math.sin(a) * w * (1 - 0.45 * Math.max(0, Math.cos(a)) ** 2)]; }))), '#147a5e', { tip: '#a8ffd8', vary: 0.07 }),
        part(tube([[0.32, 0.07, 0], [0.5, 0.06, 0], [0.6, 0.18, 0], [0.52, 0.29, 0]], (t) => 0.09 * (1 - t * 0.7), { steps: 8 }), '#1c8c6c', { tip: '#a8ffd8' }),
      ], leather({ warm: 0.1 })),
      solid([part(loft([[0.42, 1], [0.45, 1.16], [0.53, 1.2], [0.56, 1]].map(([y, k]) => oval(0.14 * k, 0.12 * k, 10).map(([x, , z]) => [x - 0.08, y, z]))), '#a8701f', { tip: '#ffe49a' }), part(ico(0.075, 1), '#d89a34', { p: [0.5, 0.33, 0], tip: '#fff0b4' }), part(slab([[-0.24, -0.05], [0.42, -0.05], [0.4, 0.03], [-0.24, 0.03]], 0.26, 0.03), '#7a4a14', { tip: '#d89a40' })], gold()),
    ), { p, r: [6, -14, turn] });
    // Both stems lean the same way, or the pair would no longer read as notes.
    const stem = (x, y, top) => part(tube([[x, y, 0], [x + (top - y) * 0.3, top, 0]], 0.085, { sides: 6, steps: 1 }), '#9a4e08', { tip: '#ffd45c', ao: 0 });
    s.add(put(group(
      put(group(shoe(-40, [0, 0, 0])), { p: [-0.72, -0.5, 0], s: 0.86 }), put(group(shoe(10, [0, 0, 0])), { p: [0.26, -0.52, 0.04], s: 0.86 }),
      solid([stem(-0.5, -0.16, 0.62), stem(0.12, -0.16, 0.74), part(slab([[-0.37, 0.34], [0.4, 0.48], [0.55, 0.84], [-0.24, 0.7]], 0.22, 0.05), '#9a4e08', { p: [0, 0, 0.02], tip: '#ffcc4c' })], gold({ puff: 0.6, metal: 0.4 })),
    ), { p: [0.06, -0.02, 0] }));
    for (const [y, x, w, l] of [[0.5, -0.42, 0.055, 0.62], [0.14, -0.56, 0.08, 0.52], [-0.22, -0.7, 0.055, 0.36]]) s.add(band([[x - l, y - 0.05, -0.2], [x - l * 0.5, y - 0.02, -0.2], [x, y, -0.2]], { wide: (t) => w * t, color: '#7fe8c0', power: 1.1, fade: [0.7, 0.03] }));
    s.lamp([0.2, 0.2, 1], '#c8ffe4', 0.8, 1.6);
  },

  carryingVoice: (s) => {
    s.look({ drift: [0, 0, 0.4, 0], keyPower: 3.6 });
    s.ground({ at: [0.2, 0.25], glow: 1.1, spread: 0.7, planes: 0.25 });
    const [back, belly, c] = [new THREE.Color('#a84a14'), new THREE.Color('#ffe2a0'), new THREE.Color()];
    // Light below the throat and on the breast, russet on the back.
    const coat = (x, y) => c.lerpColors(back, belly, THREE.MathUtils.smoothstep(x * 0.95 - y * 0.32, -0.12, 0.14));
    const feather = (l, w, low, high, o) => part(slab([[-w * 0.4, 0], [w * 0.4, 0], [w * 0.6, l * 0.5], [w * 0.35, l * 0.9], [0, l], [-w * 0.45, l * 0.85], [-w * 0.6, l * 0.45]], 0.07, 0.025), low, { tip: high, ao: 0, ...o });
    const slice = (x, y, r, turn, k = 0.9) => oval(r, r * k, 10, 1).map(([u, , v]) => [x + Math.cos(turn) * u, y + Math.sin(turn) * u, v]);
    s.add(put(group(
      solid(part(loft([[-0.44, -0.36, 0.09, -0.75], [-0.3, -0.26, 0.24, -0.7], [-0.1, -0.12, 0.35, -0.6], [0.04, 0.06, 0.36, -0.45], [0.09, 0.24, 0.29, -0.25], [0.12, 0.38, 0.25, -0.05], [0.14, 0.52, 0.22, 0.1], [0.13, 0.63, 0.12, 0.1]].map(([x, y, r, t]) => slice(x, y, r, t))), coat, { vary: 0.08, ao: 0 }), surface({ rough: 0.9, grain: [9, 4, 9], tint: 0.24, bump: 0.8, puff: 0.6, inner: '#ffb060', innerPower: 0.15 })),
      solid([
        feather(0.62, 0.2, '#c8843a', '#6a2410', { p: [-0.36, -0.28, -0.06], r: [0, 0, 128 * DEG] }), feather(0.66, 0.2, '#b06a2a', '#5a1c10', { p: [-0.36, -0.3, 0.02], r: [0, 0, 141 * DEG] }),
        ...[[0.78, 0.24, 146, 0.0, '#c8702c', '#4a160e'], [0.68, 0.26, 156, 0.035, '#d88438', '#5e1e10'], [0.54, 0.28, 166, 0.07, '#eca04c', '#7a2c12'], [0.36, 0.3, 172, 0.1, '#ffd488', '#a84e1c']].map(([l, w, turn, z, low, high]) => feather(l, w, low, high, { p: [0.03, 0.2, 0.33 + z], r: [0.04, -0.12, turn * DEG] })),
      ], surface({ rough: 0.8, grain: [12, 3, 12], tint: 0.2, bump: 0.6 })),
      solid([part(cone(0.085, 0.32, 5), '#e8a030', { p: [0.45, 0.63, 0], r: [0, 0, -58 * DEG], tip: '#fff0b0' }), part(cone(0.065, 0.24, 5), '#b8701c', { p: [0.42, 0.44, 0], r: [0, 0, -100 * DEG], tip: '#ffd080' })], bone()),
      solid(part(ico(0.052, 1), '#1a0a18', { p: [0.24, 0.57, 0.19] }), stone({ tint: 0 })), put(lit(ico(0.017, 0), '#ffffff', 1.6), { p: [0.24, 0.59, 0.24] }),
      solid([part(tube([[-1.1, -0.62, -0.05], [-0.4, -0.5, 0.0], [0.3, -0.53, 0], [1.1, -0.4, -0.05]], 0.085, { steps: 10 }), '#4a2418', { tip: '#b87a48' }), ...[0.02, 0.16].map((x) => part(tube([[x - 0.02, -0.2, 0.08], [x + 0.02, -0.36, 0.1], [x + 0.03, -0.47, 0.08]], 0.028, { steps: 4 }), '#d08a30'))], wood()),
    ), { p: [-0.22, -0.02, 0.1], r: [0, -10, 0], s: 1.0 }));
    for (const [r, power] of [[0.36, 1.2], [0.54, 0.8], [0.72, 0.5]]) s.add(band(arc(0.16, 0.5, r, -8, 62, 0), { wide: 0.032, taper: false, color: '#ffc060', power, fade: [0.25, 0.25] }));
  },

  hearthsong: (s) => {
    s.look({ drift: [0, -0.1, 0, 1], keyPower: 2.6 });
    s.ground({ at: [0, 0.0], glow: 0.9, spread: 0.7, planes: 0.3 });
    const tones = ['#6a4a58', '#7c5a64', '#5c4050'];
    const block = (p, turn, w, h, i) => part(rough(slab([[-w, -h], [w, -h], [w * 0.94, h], [-w * 0.94, h]], 0.42, 0.05), 0.016, i + 3), tones[i % 3], { p, r: [0, 0, turn], tip: '#c89c8c', vary: 0.14 });
    // A stone hearth. The fire in it is a note, and its flag is a flame.
    const vault = Array.from({ length: 7 }, (_, i) => { const a = (12 + i * 26) * DEG; return block([Math.cos(a) * 0.72, 0.08 + Math.sin(a) * 0.62, 0], a - Math.PI / 2, 0.17, 0.155 + (i === 3 ? 0.05 : 0), i); });
    const posts = [-1, 1].flatMap((side) => [0, 1, 2].map((i) => block([side * 0.76, -0.08 - i * 0.29, 0], 0, 0.19, 0.135, i + (side > 0 ? 5 : 0))));
    s.add(put(group(
      solid(part(slab([[-0.62, -0.9], [0.62, -0.9], [0.62, 0.2], [0.42, 0.6], [0, 0.76], [-0.42, 0.6], [-0.62, 0.2]], 0.05), '#2a0a18'), stone()),
    ), { p: [0, 0, -0.35] }));
    s.add(put(halo(0.95, { color: '#ff6a20', power: 0.9 }), { p: [0.02, -0.3, -0.28] }));
    const deep = ['#5a0f1c', '#a81f1a', '#e0481c', '#ff8a2c'];
    const hot = ['#a01c1a', '#f0581c', '#ffa030', '#ffe08a'];
    for (const [x, w, h, seed, colors, lean, z] of [[-0.26, 0.5, 0.8, 4, deep, 6, -0.25], [0.28, 0.52, 0.86, 9, deep, -6, -0.25], [0.02, 0.6, 0.7, 14, deep, 0, -0.24], [-0.4, 0.3, 0.46, 21, hot, 5, -0.12], [0.42, 0.3, 0.5, 27, hot, -5, -0.12]]) s.add(put(flame(w, h, { seed, licks: 1.8, body: 0.24, sway: 0.4, colors }), { p: [x, -0.8, z], r: [0, 0, lean] }));
    s.add(solid([...vault, ...posts, part(rough(slab([[-1.12, -1.2], [1.12, -1.2], [1.1, -0.88], [-1.1, -0.88]], 0.62, 0.06), 0.015, 8), '#5c4050', { p: [0, 0, 0.06], tip: '#b88a80' })], stone()));
    s.add(group(
      put(lit(noteHead(0.25, 0.18, 0.2), '#ffd070', 2.4, 0.5), { p: [-0.13, -0.42, 0.1], r: [0, 0, 24] }),
      put(lit(blade([[-0.42, -0.045, 0.045], [0.36, -0.045, 0.045], [0.46, 0, 0.045]], 0.08, 0.4), '#ffc860', 2.2, 0.5), { p: [0.08, 0, 0.1] }),
      put(lit(slab([[0.03, 0.46], [0.1, 0.28], [0.3, 0.14], [0.4, -0.04], [0.38, -0.3], [0.31, -0.14], [0.2, -0.02], [0.03, 0.04]], 0.08, 0.02), '#ff7414', 2, 0.1), { p: [0.05, 0, 0.12] }),
    ));
    s.lamp([0, -0.25, 0.35], '#ff8a3c', 6, 1.8);
  },

  crescendo: (s) => {
    s.look({ drift: [0, 0, 0.7, 0], keyPower: 3 });
    s.ground({ at: [0.4, 0.1], glow: 1.1, spread: 0.66, planes: 0.3 });
    // The song gathers itself up like a breaker: five voices, close together at first, wide apart where they turn over the one note they carry.
    const [x, y] = [0.16, 0.12];
    const tones = ['#c84c14', '#e2701a', '#f59228', '#ffb444'];
    tones.forEach((color, j) => {
      const r = 0.8 - j * 0.115;
      const low = -0.52 - j * 0.1;
      // The outermost voice rises first; each one inside it runs on a little longer before it turns up.
      s.add(put(band([[-1.2, -0.72 - j * 0.045, 0], [x - r - 0.62 + j * 0.05, low - 0.06, 0], [x - r - 0.2 + j * 0.03, low + 0.2, 0], [x - r - 0.01, y - 0.2, 0], ...arc(x, y, r, 172, [2, 16, 34, 56][j], 0, 10)], { wide: (t) => 0.035 + 0.06 * Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.95)) ** 0.7 * (1 - THREE.MathUtils.smoothstep(t, 0.8, 1) * 0.9), color, power: 0.6 + j * 0.2, soft: 0.3, fade: [0.1, 0.01], seed: j + 2, steps: 90 }), { p: [0, 0, -0.3 + j * 0.03] }));
    });
    s.add(put(halo(0.7, { color: '#ffb850', power: 0.8 }), { p: [0.4, -0.2, -0.1] }));
    s.add(put(group(solid([
      part(noteHead(0.35, 0.25, 0.3), '#e08a14', { p: [-0.16, -0.48, 0], r: [0, 0, 24], tip: '#ffd858', vary: 0.04 }),
      part(slab([[0.04, -0.46], [0.15, -0.42], [0.15, 0.62], [0.04, 0.62]], 0.16, 0.03), '#f0a020', { tip: '#ffe684' }),
      part(slab([[0.05, 0.64], [0.15, 0.62], [0.24, 0.42], [0.5, 0.2], [0.56, -0.08], [0.46, -0.24], [0.44, -0.02], [0.32, 0.12], [0.1, 0.24]], 0.14, 0.04), '#f0a020', { tip: '#ffe684' }),
    ], jewel({ inner: '#ffb030', innerPower: 0.45 }))), { p: [0.3, -0.12, 0.3], r: [4, -16, -6], s: 0.92 }));
    s.lamp([0.2, 0.2, 0.9], '#ffdc90', 2, 1.4);
  },

  onTheBeat: (s) => {
    s.look({ drift: [0, 0, 1.4, 0], keyPower: 3.4 });
    s.ground({ at: [0.1, 0.1], glow: 1.1, spread: 0.68, planes: 0.25 });
    const wall = (k) => [[-0.6 * k, -0.62 * k], [0.6 * k, -0.62 * k], [0.24 * k, 0.72 * k], [-0.24 * k, 0.72 * k]];
    // A metronome, its pendulum caught at the turn.
    s.add(put(group(
      solid([part(taper(0.5, 1.24, 1.36, 0.34, 0.76), '#4a1f16', { p: [0, 0.03, 0], tip: '#b8683a', vary: 0.08 }), part(slab([[-0.76, -0.8], [0.76, -0.8], [0.72, -0.62], [-0.72, -0.62]], 0.96, 0.05), '#3a1814', { tip: '#8a4a2c' })], wood()),
      put(group(
        solid(part(slab(wall(0.86).map(([x, y]) => [x, y]), 0.05, 0.02), '#b08a5c', { p: [0, 0.02, 0], tip: '#fff0cc', vary: 0.04 }), bone()),
        solid([-0.32, -0.12, 0.08, 0.28].map((y, i) => part(slab([[-0.2 + i * 0.025, -0.025], [0.2 - i * 0.025, -0.025], [0.2 - i * 0.025, 0.025], [-0.2 + i * 0.025, 0.025]], 0.02, 0.005), '#5a2a1c', { p: [0, y, 0.035] })), wood()),
      ), { p: [0, 0.03, 0.31], r: [-8.6, 0, 0] }),
      solid([part(lathe([[0.33, 0.7], [0.36, 0.76], [0.2, 0.84], [0.07, 0.88], [0.09, 0.97], [0, 1.02]], 4).rotateY(Math.PI / 4).scale(1, 1, 0.7), '#a8701f', { tip: '#ffe49a' }), ...[-1, 1].map((side) => part(ico(0.1, 1), '#a8701f', { p: [side * 0.6, -0.86, 0.36], tip: '#ffe49a' }))], gold()),
      put(group(
        solid([part(box(0.05, 1.44, 0.05), '#d8b468', { p: [0, 0.62, 0], tip: '#fff6d0' }), part(cyl(0.09, 0.09, 0.08, 10).rotateX(Math.PI / 2), '#a8701f', { tip: '#ffe49a' })], gold()),
        solid(part(slab([[-0.17, -0.13], [0.17, -0.13], [0.12, 0.15], [-0.12, 0.15]], 0.16, 0.045), '#c88420', { p: [0, 0.86, 0.02], tip: '#fff0b0' }), gold()),
      ), { p: [0, -0.5, 0.52], r: [0, 0, -27] }),
    ), { p: [-0.04, -0.06, 0], r: [8, -20, 0], s: 0.86 }));
    for (const [r, power] of [[0.98, 1.6], [1.14, 1]]) s.add(band(arc(-0.02, -0.5, r, 38, 62, 0.6), { wide: 0.034, taper: false, color: '#ffd070', power, fade: [0.2, 0.2] }));
    s.lamp([0.43, 0.3, 0.9], '#ffc870', 2, 0.9);
  },

  anthem: (s) => {
    s.look({ drift: [0, 0, 0.5, 0], keyPower: 4 });
    s.ground({ at: [0.62, 0.5], glow: 1.35, spread: 0.95, rays: 18, planes: 0.5 });
    // A herald’s trumpet with the banner of the climb: a tower.
    const l = 1.62;
    const horn = lathe([[0, -0.02], [0.1, 0], [0.12, 0.07], [0.055, 0.15], [0.06, l * 0.55], [0.09, l * 0.7], [0.15, l * 0.82], [0.27, l * 0.93], [0.4, l], [0.42, l + 0.02], [0.36, l + 0.02], [0.2, l * 0.88]], 14);
    s.add(put(group(
      solid([part(horn, '#8f5214', { tip: '#ffe79a', vary: 0.07 }), ...[0.2, 0.62].map((k) => part(lathe([[0.05, -0.07], [0.125, -0.04], [0.125, 0.04], [0.05, 0.07]], 10), '#d8942c', { p: [0, l * k, 0], tip: '#fff0b4' }))], gold({ puff: 0.6 })),
      put(lit(lathe([[0, 0], [0.3, 0.001]], 14), '#ffe09a', 2.2, 0.5), { p: [0, l * 0.95, 0] }),
    ), { p: [-0.84, -0.12, 0.1], r: [22, 0, -62] }));
    const banner = (k, off, low = 0, high = 1) => sheet((u, v) => { const x = (u - 0.5) * k; const w = low + (high - low) * v; return [-0.24 + x * 0.78, 0.2 + x * 0.38 - w * (0.94 - (0.5 - Math.abs(u - 0.5)) * 0.34 * k), off + 0.07 * Math.sin(u * 6 + w * 3.4) * w]; }, 6, 7);
    s.add(put(group(
      solid(part(banner(1, 0), '#4a78e8', { tip: '#122a8c', ao: 0, vary: 0.06 }), cloth({ inner: '#6a90ff', innerPower: 0.18, puff: 0.4 })),
      solid([part(banner(1.02, 0.02, 0.88, 1), '#ffe08a', { tip: '#c07c20', ao: 0 }), part(banner(1.02, 0.02, 0, 0.08), '#ffe08a', { ao: 0 }), part(slab(both([[0, -0.24], [0.13, -0.24], [0.1, -0.1], [0.08, 0.06], [0.14, 0.08], [0.14, 0.2], [0.07, 0.2], [0.07, 0.13], [0, 0.13]]), 0.05, 0.015), '#c07c20', { p: [-0.24, -0.16, 0.1], tip: '#ffeaa0', s: 1.1 })], gold({ metal: 0.4 })),
    ), { p: [0, 0, 0.18] }));
    s.add(put(burst({ n: 13, inner: 0.2, outer: 0.8, color: '#ffc070', power: 1.8, seed: 9, turn: 28 }), { p: [0.66, 0.6, -0.1] }));
    s.lamp([0.6, 0.6, 0.9], '#ffd090', 2.6, 1.4);
  },

  dissonance: (s) => {
    s.look({ drift: [0, 0, 0.1, 0], keyPower: 3.4 });
    s.ground({ at: [0.05, 0.0], glow: 1.15, spread: 0.7, streak: 0.5, angle: 0, planes: 0.7 });
    // The neck of a lute: three strings hold, the fourth tears and both ends fly back.
    const string = (points, color, power, r) => lit(tube(points.map((p) => [...p, 0]), r, { sides: 8, steps: 60 }), color, power, 0.3);
    const torn = (points) => [[1, '#f04cc8', 1.3], [0.5, '#ffe0f6', 2]].map(([k, color, power], i) => put(string(points, color, power, (t) => k * (0.085 - 0.05 * t ** 1.5)), { p: [0, 0, 0.34 + i * 0.09] }));
    s.add(put(group(
      solid([part(slab([[-1.6, -0.5], [1.6, -0.42], [1.6, 0.42], [-1.6, 0.5]], 0.24, 0.05), '#3a1a50', { tip: '#8a58a8', vary: 0.1 })], wood()),
      solid([-0.98, -0.42, 0.12, 0.62, 1.08].map((x) => part(slab([[-0.035, -0.47], [0.035, -0.47], [0.035, 0.47], [-0.035, 0.47]], 0.3, 0.02), '#9a6428', { p: [x, 0, 0.02], tip: '#ffe0a0' })), gold()),
      ...[-0.32, -0.1, 0.32].map((y) => put(string([[-1.6, y], [0, y], [1.6, y]], '#c88ae8', 0.9, 0.026), { p: [0, 0, 0.2] })),
      ...torn([[-1.6, 0.12], [-0.7, 0.12], [-0.3, 0.16], [-0.08, 0.36], [-0.1, 0.68], [-0.32, 0.86], [-0.58, 0.8], [-0.66, 0.6]]),
      ...torn([[1.6, 0.12], [0.8, 0.1], [0.42, 0.04], [0.2, -0.16], [0.18, -0.5], [0.38, -0.76], [0.66, -0.76], [0.78, -0.56]]),
      put(burst({ n: 13, inner: 0.1, outer: 0.5, color: '#ff5ad0', power: 2, seed: 9 }), { p: [0.06, 0.1, 0.5] }),
    ), { r: [0, 0, 24] }));
    s.lamp([0.1, 0.1, 0.9], '#ff7ad8', 2.4, 1.2);
  },

  lullaby: (s) => {
    s.look({ drift: [0.1, 0.1, 0, 2], keyPower: 3.4, rim: '#93a5f5' });
    s.ground({ at: [0.1, 0.1], glow: 0.95, spread: 0.7, planes: 0.2, haze: 0.8 });
    // The moon has gone to sleep with a note hanging from its horn.
    const path = arc(0.08, 0.04, 0.6, 62, 298, 0, 14);
    s.add(put(group(
      solid(part(tube(path, (t) => 0.035 + 0.255 * Math.sin(Math.PI * t) ** 0.85, { sides: 10, steps: 22, squash: 0.62 }), '#5f74c8', { tip: '#fdf6e0', vary: 0.06, ao: 0 }), stone({ inner: '#c4d4ff', innerPower: 0.35, warm: 0.4, bump: 0.6 })),
      solid([part(tube(arc(-0.46, 0.18, 0.12, 195, 345, 0.32, 6), 0.032, { steps: 8, sides: 5 }), '#1b1850'), ...[215, 270, 325].map((a) => part(tube([[-0.46 + Math.cos(a * DEG) * 0.12, 0.18 + Math.sin(a * DEG) * 0.12, 0.32], [-0.46 + Math.cos(a * DEG) * 0.19, 0.18 + Math.sin(a * DEG) * 0.2, 0.31]], 0.024, { steps: 1, sides: 5 }), '#1b1850')), part(tube(arc(-0.32, -0.18, 0.09, 190, 330, 0.3, 5), 0.026, { steps: 6, sides: 5 }), '#1b1850')], stone({ tint: 0 })),
    ), { p: [-0.02, 0.0, 0] }));
    s.add(put(lit(cyl(0.012, 0.012, 0.52, 5), '#c8d4ff', 1.2), { p: [0.36, 0.33, 0.05] }));
    s.add(put(group(
      solid([part(noteHead(0.2, 0.145, 0.2), '#7a58c0', { p: [-0.1, -0.42, 0], r: [0, 0, 0.4], tip: '#ffe8fa', vary: 0.05 }), part(slab([[-0.035, -0.4], [0.035, -0.4], [0.035, 0.14], [-0.035, 0.14]], 0.1, 0.02), '#7a58c0', { p: [0.055, 0, 0], tip: '#ffe8fa' }), part(slab([[0.02, 0.14], [0.1, 0.02], [0.24, -0.06], [0.29, -0.26], [0.19, -0.16], [0.02, -0.1]], 0.09, 0.02), '#7a58c0', { p: [0.05, 0, 0], tip: '#ffe8fa' })], steel({ metal: 0.4 })),
    ), { p: [0.3, 0.02, 0.1], r: [0, -14, 7], s: 1.12 }));
    s.add(put(star(0.13, { color: '#dfe6ff', power: 1.8, thin: 0.24 }), { p: [0.72, 0.56, -0.1] }), put(star(0.085, { color: '#c4d0ff', power: 1.5, thin: 0.26 }), { p: [-0.78, 0.66, -0.1] }));
    s.lamp([0.3, 0.1, 0.7], '#a8b8ff', 1.2, 1);
  },

  perfectPitch: (s) => {
    s.look({ drift: [0, 0.1, Math.PI / 2, 0], keyPower: 3.8 });
    s.ground({ at: [0, 0.2], glow: 1.2, spread: 0.66, planes: 0.25 });
    const u = [[-0.28, 0.86, 0], [-0.29, 0.4, 0], [-0.29, 0.02, 0], [-0.2, -0.22, 0], [0, -0.31, 0], [0.2, -0.22, 0], [0.29, 0.02, 0], [0.29, 0.4, 0], [0.28, 0.86, 0]];
    // One line of light stands between the prongs, exactly in the middle.
    s.add(put(ring(0.46, 0.028, { color: '#c49af0', power: 0.7 }), { p: [0, 0.3, -0.3] }), put(ring(0.68, 0.024, { color: '#a878e0', power: 0.4 }), { p: [0, 0.3, -0.35] }));
    s.add(put(group(
      solid([part(tube(u, 0.115, { sides: 8, steps: 30 }), '#5a4690', { tip: '#f4e8ff', vary: 0.06, ao: 0.1 }), part(lathe([[0, -1.0], [0.1, -0.97], [0.13, -0.88], [0.09, -0.8], [0.075, -0.4], [0.13, -0.34], [0.1, -0.24]], 8), '#4a3880', { tip: '#d8c4f8' })], steel()),
      solid([part(torus(0.105, 0.04, 10).rotateX(Math.PI / 2), '#b0702c', { p: [0, -0.42, 0], tip: '#ffe0a0' }), ...[-0.29, 0.29].map((x) => part(torus(0.12, 0.034, 10).rotateX(Math.PI / 2), '#b0702c', { p: [x, 0.66, 0], tip: '#ffe0a0' }))], gold()),
      band([[0, -0.16, 0.02], [0, 0.4, 0.02], [0, 1.0, 0.02]], { wide: 0.05, taper: false, color: '#ecd0ff', power: 2.6, fade: [0.12, 0.3] }),
    ), { p: [0, 0.0, 0.1], r: [4, -16, 0], s: 0.94 }));
    s.lamp([0, 0.3, 0.35], '#d8a8ff', 2.4, 1);
  },

  dirgeOfDoubt: (s) => {
    s.look({ drift: [0, 0, 0.78, 0], keyPower: 3.4 });
    s.ground({ at: [0.0, 0.05], glow: 1.05, spread: 0.7, planes: 0.3 });
    // A good sword, and a song that has wound itself round it until it gave way.
    const rows = [[-1.06, -0.02, 0.02], [-0.72, -0.22, 0.22], [-0.6, -0.225, 0.225], [-0.52, -0.225, 0.11], [-0.44, -0.23, 0.23], [-0.1, -0.235, 0.235], [0.0, -0.235, 0.235], [0.2, -0.13, 0.24], [0.28, -0.24, 0.24], [0.62, -0.24, 0.24]];
    const steelOf = [part(blade(rows, 0.13, 0.36), '#4a3a6c', { tip: '#c4bcdc', vary: 0.1, ao: 0 }), part(slab([[-0.04, -0.62], [0.04, -0.62], [0.045, 0.6], [-0.045, 0.6]], 0.135, 0.01), '#2f2450', { ao: 0 })];
    const n = [0.34, 0.94, 0];
    s.add(put(group(put(group(
      solid(cut(steelOf, n, -0.1), steel()),
      put(solid(cut(steelOf, n.map((x) => -x), 0.1), steel()), { p: [0.05, -0.06, 0], r: [0, 0, -9] }),
      lit(slab([[-0.24, -0.02], [-0.08, -0.1], [0.02, -0.07], [0.22, -0.2], [0.04, -0.13], [-0.07, -0.16]], 0.15, 0.004), '#d8a0ff', 2, 0.4),
      solid([part(slab([[-0.42, 0.6], [-0.46, 0.72], [-0.36, 0.8], [0, 0.76], [0.36, 0.8], [0.46, 0.72], [0.42, 0.6], [0.14, 0.64], [0, 0.56], [-0.14, 0.64]], 0.22, 0.05), '#6a3a54', { tip: '#d8a49c' }), part(lathe([[0.05, 1.08], [0.1, 1.12], [0.12, 1.2], [0.08, 1.27], [0, 1.3]], 8), '#6a3a54', { tip: '#d8a49c' })], gold()),
      solid(part(cyl(0.07, 0.075, 0.36, 8), '#2f1838', { p: [0, 0.93, 0], tip: '#7a4a78' }), leather()),
    ), { r: [0, -16, 0] })), { p: [-0.05, -0.07, 0], r: [0, 0, -45], s: 0.98 }));
    const wind = (r0) => Array.from({ length: 80 }, (_, i) => {
      const t = i / 79;
      const y = -0.66 + t * 1.12;
      const a = t * Math.PI * 2 * 2.5 + 2.6;
      return [Math.cos(a) * r0 * 1.12, y, Math.sin(a) * r0 * 0.62];
    });
    s.add(put(group(
      lit(tube(wind(0.34), (t) => 0.1 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))) ** 0.35, { sides: 8, steps: 140 }), '#7a2ce8', 1.5, 0.08),
      lit(tube(wind(0.342), (t) => 0.034 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))) ** 0.35, { sides: 6, steps: 140 }).translate(0, 0.014, 0.06), '#e4c4ff', 2, 0.4),
    ), { p: [-0.05, -0.07, 0], r: [0, 0, -45], s: 0.98 }));
    s.lamp([-0.1, -0.1, 0.8], '#b07aff', 1.6, 1);
  },

  shatterpoint: (s) => {
    s.look({ drift: [0, 0, 0.05, 0], keyPower: 3 });
    s.ground({ at: [0.1, 0.2], glow: 1.1, spread: 0.75, streak: 0.7, angle: 4, planes: 0.8 });
    // One clear note, and the glass can no longer hold.
    const profile = [[0, -0.98], [0.36, -0.98], [0.38, -0.92], [0.12, -0.84], [0.06, -0.74], [0.1, -0.56], [0.06, -0.42], [0.1, -0.3], [0.34, -0.14], [0.47, 0.12], [0.5, 0.4], [0.46, 0.76], [0.42, 0.76], [0.45, 0.4], [0.42, 0.14], [0.28, -0.08], [0, -0.14]];
    const c = new THREE.Color();
    const crystal = (x, y) => c.set('#5a1c80').lerp(new THREE.Color('#ffc8ee'), THREE.MathUtils.clamp((Math.abs(x) * 2) ** 2.6 * 0.7 + Math.max(0, y - 0.55) * 1.6, 0, 1));
    const glassy = [part(lathe(profile, 10), crystal, { vary: 0.18, ao: 0 })];
    const pieces = [[[-1, 0.45, 0], 0.02, [-0.05, 0.02, 0], 4], [[1, 0.6, 0], 0.16, [0.17, 0.1, 0], -15]];
    const upper = cut(glassy, [0, 1, 0], -0.2);
    s.add(put(group(
      solid(cut(glassy, [0, -1, 0], 0.2), ice({ inner: '#ff8ad8', innerPower: 0.5 })),
      ...pieces.map(([n, at, p, turn]) => put(solid(cut(upper, n, at), ice({ inner: '#ff8ad8', innerPower: 0.5 })), { p, r: [0, 0, turn] })),
    ), { p: [-0.02, -0.02, 0], r: [8, 0, 0], s: 0.9 }));
    s.add(band([[-1.1, 0.2, 0.55], [-0.4, 0.22, 0.55], [0.3, 0.23, 0.55], [1.1, 0.25, 0.55]], { wide: (t) => 0.085 - 0.03 * t, color: '#ff6ac0', power: 3, soft: 0.45, fade: [0.12, 0.04] }));
    s.add(put(burst({ n: 11, inner: 0.13, outer: 0.6, color: '#ffa8dc', power: 2, seed: 5 }), { p: [0.12, 0.23, 0.6] }));
    const bit = (k, p, r) => put(solid(part(slab([[-0.5 * k, -0.35 * k], [0.55 * k, -0.1 * k], [-0.1 * k, 0.6 * k]], 0.06, 0.02), '#c84ab0', { tip: '#ffe4f6', ao: 0 }), ice({ inner: '#ffb0e8', innerPower: 1 })), { p, r });
    s.add(bit(0.24, [0.74, 0.62, 0.3], [20, 20, 10]), bit(0.18, [0.82, -0.08, 0.35], [-20, 30, 70]), bit(0.15, [0.6, -0.34, 0.3], [10, -30, 150]), bit(0.16, [0.42, 0.84, 0.2], [30, 0, 40]));
    s.lamp([0.12, 0.23, 0.9], '#ff8ad0', 1.6, 1.1);
  },

  heckler: (s) => {
    s.look({ drift: [0, 0, 0.8, 0], keyPower: 3.4 });
    s.ground({ at: [0, 0.05], glow: 1.15, spread: 0.68, planes: 0.25 });
    // A fool’s mask, one half laughing at the other.
    const face = [[0, -0.78], [0.2, -0.68], [0.36, -0.44], [0.45, -0.1], [0.46, 0.2], [0.36, 0.34], [0, 0.4]];
    const shell = (side) => part(loft([[1, 0, 0], [0.92, 0.12, 0], [0.6, 0.24, 0], [0.25, 0.3, 0]].map(([k, z]) => both(face).map(([x, y]) => [x * k, -0.1 + (y + 0.1) * k, z]))), side > 0 ? '#7a1c5c' : '#b89ab8', { tip: side > 0 ? '#f078b8' : '#fff4ec', vary: 0.06 });
    const half = (side) => cut(shell(side), [side, 0, 0], 0);
    const dark = (points, p, r) => part(slab(points, 0.16, 0.02), '#1c0618', { p, r, ao: 0 });
    const eye = (side) => dark([[-0.13, 0.0], [-0.07, 0.09], [0.06, 0.11], [0.15, 0.02], [0.06, -0.02], [-0.06, -0.03]].map(([x, y]) => [x * side, y]), [side * 0.2, 0.06, 0.2], [0, side * 0.42, side * 0.18]);
    const grin = [[-0.3, -0.26], [-0.16, -0.36], [0, -0.39], [0.16, -0.36], [0.3, -0.26], [0.2, -0.5], [0, -0.6], [-0.2, -0.5]];
    const hornOf = (points, low, high) => part(tube(points, (t) => 0.24 * (1 - t * 0.72), { sides: 9, steps: 12, squash: 0.75 }), low, { tip: high, ao: 0.1, vary: 0.07 });
    const bell = (x, y, z) => part(ico(0.105, 1), '#b0702c', { p: [x, y, z], tip: '#ffe8a4', ao: 0 });
    s.add(put(group(
      solid([hornOf([[0.12, 0.3, 0.02], [0.44, 0.56, 0], [0.76, 0.5, 0], [0.84, 0.16, 0.04]], '#a87ab0', '#fff0f4'), hornOf([[-0.12, 0.3, 0.02], [-0.44, 0.56, 0], [-0.76, 0.5, 0], [-0.84, 0.16, 0.04]], '#6a1450', '#e868ac'), hornOf([[0, 0.3, -0.06], [-0.03, 0.6, -0.06], [0.08, 0.84, -0.04], [0.26, 0.86, 0]], '#3f1a5c', '#b48ae0')], cloth()),
      solid([half(1), half(-1)], bone({ inner: '#ff9ad0', innerPower: 0.1 })),
      solid([eye(1), eye(-1), dark(grin, [0, 0, 0.21], [0, 0, 0])], stone({ tint: 0 })),
      solid([-0.15, -0.05, 0.05, 0.15].map((x) => part(taper(0.085, 0.07, 0.11, 0.05, 0.05), '#e8d0d8', { p: [x, -0.42 - (0.15 - Math.abs(x)) * 0.12, 0.3], tip: '#ffffff', ao: 0 })), bone()),
      solid([part(tube([[-0.45, 0.2, 0.06], [-0.26, 0.33, 0.24], [0, 0.38, 0.3], [0.26, 0.33, 0.24], [0.45, 0.2, 0.06]], 0.055, { steps: 12 }), '#b0702c', { tip: '#ffe8a4' }), bell(0.85, 0.06, 0.05), bell(-0.85, 0.06, 0.05), bell(0.33, 0.83, 0.02)], gold()),
    ), { p: [0, -0.03, 0], r: [2, -14, 6], s: 0.92 }));
    s.lamp([0, -0.1, 1], '#ffb0d8', 0.8, 1.2);
  },

  requiem: (s) => {
    s.look({ drift: [0, 0.05, 0, 1], keyPower: 3.4 });
    s.ground({ at: [0, 0.0], glow: 1.2, spread: 0.8, planes: 0.6 });
    // A bell for the dead, and the waves that go out from it.
    [[0.62, 0.05, '#ff9ae8', 1.5, 0], [0.86, 0.045, '#c45ce0', 1.1, 0.3], [1.1, 0.045, '#8a3cc0', 0.8, 0.34]].forEach(([r, w, color, power, gaps], i) => s.add(put(ring(r, w, { color, power, gaps, seed: i + 3 }), { p: [0, -0.06, -0.4 - i * 0.05] })));
    const wall = [[0.5, -0.52], [0.6, -0.5], [0.58, -0.38], [0.44, -0.16], [0.36, 0.12], [0.33, 0.34], [0.24, 0.5], [0.1, 0.57], [0, 0.58]];
    s.add(put(group(
      solid([part(lathe(wall, 14), '#3a1a5c', { tip: '#c898f0', vary: 0.08 })], steel({ metal: 0.6, warm: 0.4 })),
      solid([
        ...[[0.47, -0.2, 0.034], [0.345, 0.3, 0.03]].map(([r, y, w]) => part(torus(r, w, 14).rotateX(Math.PI / 2), '#a8602c', { p: [0, y, 0], tip: '#ffd89a' })),
        part(torus(0.58, 0.05, 14).rotateX(Math.PI / 2), '#a8602c', { p: [0, -0.48, 0], tip: '#ffd89a' }),
        part(torus(0.12, 0.05, 10), '#a8602c', { p: [0, 0.68, 0], tip: '#ffd89a' }),
      ], gold()),
      put(lit(lathe([[0, 0], [0.5, 0.001]], 14), '#7a1c9c', 1.1, 0.1), { p: [0, -0.5, 0] }),
      put(lit(ico(0.15, 1), '#ffb0f0', 2.4, 0.5), { p: [0.12, -0.58, 0.12] }),
    ), { p: [0, 0.0, 0.1], r: [-16, 0, 16], s: 1.02 }));
    s.lamp([0.15, -0.65, 0.6], '#ff8ae8', 4, 1.2);
  },
};
