/** Equipment of the wastes: sun-bleached bone, red clay, hammered copper, glowing marrow. */
import * as THREE from 'three';
import { bone, box, cloth, cut, cyl, diagonal, gem, glass, gold, group, hand, ico, jewel, lathe, leather, loft, mirrored, moss, oval, part, put, rough, sheet, slab, solid, steel, stone, strap, surface, taper, torus, tube, wood, wrap } from '../kit.js';
import { lit, star } from '../light.js';

const COPPER = { tip: '#f0a468' };
const BONE = { tip: '#fbf0d2' };
/** Two knuckles at the end of a long bone, side by side along x. */
const knuckles = (x, y, r, z = 0) => [-1, 1].map((side) => part(rough(ico(r, 1), r * 0.07, side + 4), '#c9ac7c', { p: [x + side * r * 0.72, y, z], s: [1, 1.05, 0.95], ...BONE }));
/** Straight runs through evenly spaced values, a little rounded: (0..1) => value. */
const along = (list) => (v) => { const x = Math.min(0.9999, Math.max(0, v)) * (list.length - 1); const i = Math.floor(x); return THREE.MathUtils.lerp(list[i], list[i + 1], THREE.MathUtils.smoothstep(x - i, 0, 1) * 0.5 + (x - i) * 0.5); };

export default {
  'wa.sword': () => {
    // A cleaver of a blade: thick back, broad belly, the point cut away. The honed edge is a part of its own, so that it stays crisp.
    const rows = [[0.1, -0.15, 0.12], [0.35, -0.155, 0.17], [0.62, -0.17, 0.3], [0.84, -0.19, 0.41], [1.0, -0.215, 0.45], [1.05, -0.06, 0.45], [1.17, 0.1, 0.43], [1.4, 0.3, 0.33]];
    const honed = (y) => 0.05 + 0.07 * THREE.MathUtils.smoothstep(y, 0.1, 0.8) * (1 - 0.8 * THREE.MathUtils.smoothstep(y, 1.1, 1.38));
    const body = rows.map(([y, l, r]) => [[l, y, 0.06], [r - honed(y), y, 0.05], [r - honed(y), y, -0.05], [l, y, -0.06]]);
    const edge = rows.map(([y, , r]) => [[r - honed(y), y, 0.05], [r, y, 0], [r - honed(y), y, -0.05]]);
    const ring = (y, x) => part(torus(0.075, 0.028, 10), '#b8683a', { p: [x, y, 0], r: [0, 0.5, 0], tip: '#ffd0a0', ao: 0 });
    return diagonal(group(
      solid(part(loft(body), '#8a4426', { tip: '#e09a62', vary: 0.12, ao: 0.1 }), gold({ grain: [5, 5, 5], bump: 0.45, tint: 0.2 })),
      solid(part(slab([[-0.09, 0.2], [-0.03, 0.2], [0.06, 0.8], [0.0, 0.88], [-0.08, 0.8]], 0.135, 0.01), '#3d1a1c', { tip: '#6a342c', ao: 0 }), leather()),
      solid(part(loft(edge), '#e8c8a0', { tip: '#fff4e0', vary: 0.04, ao: 0 }), steel({ metal: 0.5 })),
      solid([ring(0.44, -0.18), ring(0.64, -0.195), ring(0.84, -0.215), part(lathe([[0.08, 0], [0.27, 0.0], [0.31, 0.05], [0.25, 0.11], [0.1, 0.13]], 9), '#9a5228', COPPER)], gold()),
      solid([part(tube([[0, 0.02, 0], [0.01, -0.18, 0], [-0.01, -0.4, 0]], (t) => 0.085 - 0.02 * Math.sin(Math.PI * t), { sides: 8, steps: 6 }), '#b89a6c', BONE), ...knuckles(-0.01, -0.46, 0.12)], bone()),
      solid(wrap(0.085, -0.3, -0.03, 4, '#8a2f28', 0.036), leather()),
    ), { roll: -24, tilt: -6 });
  },
  'wa.daggers': (s) => {
    s.look({ fill: 0.95 });
    /** A claw of a vulture, honed along its inner edge, in a grip of leather. Where they meet, a ruff of its feathers. */
    const talon = (dark) => {
      const line = new THREE.CatmullRomCurve3([[0, 0.0, 0], [0.03, 0.3, 0], [-0.03, 0.62, 0], [-0.24, 0.94, 0], [-0.58, 1.14, 0], [-0.98, 1.14, 0]].map((p) => new THREE.Vector3(...p)));
      const rows = Array.from({ length: 17 }, (_, i) => {
        const t = i / 16;
        const [p, d] = [line.getPointAt(t), line.getTangentAt(t)];
        // To the inside of the bend.
        const n = new THREE.Vector3(-d.y, d.x, 0);
        const w = 0.33 * (1 - t) ** 0.6 + 0.004;
        const at = (k, z) => p.clone().addScaledVector(n, k * w).setZ(z * w).toArray();
        return { body: [at(-1, 0.22), at(-0.45, 0.6), at(0.25, 0.42), at(0.25, -0.42), at(-0.45, -0.6), at(-1, -0.22)], edge: [at(0.25, 0.42), at(1.05, 0), at(0.25, -0.42)] };
      });
      const feather = (turn, z, l, low, high) => part(sheet((u, v) => { const x = (u - 0.5) * 2; const w = 0.2 * Math.sin(Math.PI * Math.min(1, v * 0.84 + 0.12)) ** 0.7; return [x * w, v * l, 0.05 * (1 - Math.abs(x)) - 0.12 * v * v]; }, 4, 7), low, { p: [0, -0.12, z], r: [0.4, 0, turn], tip: high, ao: 0, vary: 0.1 });
      return group(
        solid(part(loft(rows.map((r) => r.body)), dark ? '#1c1220' : '#241622', { tip: dark ? '#54404c' : '#7a5a5a', ao: 0, vary: 0.12 }), surface({ rough: 0.26, metal: 0.3, grain: [6, 3, 6], tint: 0.2, bump: 0.3, puff: 0.35, sky: 1.4 })),
        solid(part(loft(rows.map((r) => r.edge)), '#d8b07a', { tip: '#fff6e0', ao: 0, vary: 0.05 }), bone({ rough: 0.35 })),
        solid([part(tube([[0, 0.06, 0], [0.01, -0.26, 0], [0.05, -0.56, 0], [0.12, -0.78, 0]], (t) => 0.19 - 0.03 * Math.sin(Math.PI * t), { sides: 8, steps: 7 }), '#3a1c1a', { tip: '#7a4230' }), ...wrap(0.185, -0.56, -0.2, 2, '#6a3022', 0.05)], leather()),
        solid(part(torus(0.17, 0.075, 10), '#a0562a', { p: [0.19, -0.94, 0], ...COPPER }), gold()),
        solid([feather(0.7, 0.12, 0.56, '#5a3420', '#c8965a'), feather(-0.7, 0.12, 0.58, '#5a3420', '#c8965a'), feather(0.02, 0.22, 0.68, '#8a6238', '#fff0cc')], cloth({ grain: [14, 4, 14], tint: 0.3 })),
        solid(part(lathe([[0.19, -0.14], [0.27, -0.1], [0.27, 0.03], [0.19, 0.07]], 9), '#a0562a', { p: [0, -0.06, 0], ...COPPER }), gold()),
      );
    };
    return group(put(talon(false), { p: [-0.1, -0.42, 0.34], r: [0, -10, 34], s: 1.12 }), put(talon(true), { p: [0.3, 0.42, -0.4], r: [0, -10, 34], s: 0.92 }));
  },
  'wa.staff': (s) => {
    s.look({ fill: 0.94, keyPower: 3.4 });
    // A bubble of sea-green glass on the pipe, the last of the melt still glowing inside, one thread of it running down.
    const stops = ['#fff0a8', '#ffb030', '#f05a18', '#a81c28'].map((x) => new THREE.Color(x));
    const c = new THREE.Color();
    const heat = (t) => { const k = THREE.MathUtils.clamp(t, 0, 0.999) * 3; return c.lerpColors(stops[Math.floor(k)], stops[Math.floor(k) + 1], k % 1); };
    const bubble = [[0.07, 0.36], [0.17, 0.42], [0.2, 0.5], [0.15, 0.58], [0.26, 0.68], [0.44, 0.84], [0.51, 1.04], [0.48, 1.24], [0.36, 1.4], [0.16, 1.47], [0, 1.47]];
    const melt = [[0.05, 0.4], [0.12, 0.45], [0.13, 0.51], [0.1, 0.58], [0.2, 0.7], [0.32, 0.86], [0.36, 1.03], [0.28, 1.2], [0.12, 1.29], [0, 1.3]];
    const pipe = (y) => heat(1 - THREE.MathUtils.smoothstep(y, -0.2, 0.36) * 0.8).multiplyScalar(0.4 + 0.6 * THREE.MathUtils.smoothstep(y, -0.1, 0.36));
    const molten = () => jewel({ inner: '#ff6a1a', innerPower: 1.1, innerEdge: 1.6, sky: 0.3 });
    s.lamp([-0.1, 0.35, 0.6], '#ff8a3a', 1.2, 1.3);
    return diagonal(group(
      solid(part(lathe(melt, 12), (x, y, z) => heat(0.08 + Math.hypot(x + 0.06, y - 0.82, z - 0.36) * 1.3), { ao: 0, vary: 0.1 }), molten()),
      solid(part(lathe(bubble, 14), '#2f9a86', { tip: '#8ff0d0', vary: 0.1, ao: 0 }), glass({ inner: '#5ff0c8', innerPower: 0.9, clear: 0.12 })),
      lit(sheet((u, v) => { const a = -0.95 + (u - 0.5) * 0.32 * Math.sin(Math.PI * v); const y = 1.34 - v * 0.52; const r = 0.52 - 0.3 * Math.abs(y - 1.06) ** 1.5; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, 2, 7), '#eafff4', 1.4),
      // Straight down in the picture is down and to the right along the pipe.
      solid(part(tube([[0.2, 0.94, 0.26], [0.34, 0.76, 0.26], [0.46, 0.6, 0.24], [0.56, 0.5, 0.22], [0.64, 0.42, 0.22]], (t) => 0.1 * (1 - t) ** 1.2 + 0.016 + 0.055 * Math.exp(-(((t - 0.86) / 0.11) ** 2)), { steps: 18, sides: 8 }), (x, y) => heat(0.62 - (0.8 - y) * 1.1), { ao: 0, vary: 0.08 }), molten()),
      solid([part(cyl(0.06, 0.06, 1.25, 8), (x, y) => pipe(y), { p: [0, -0.22, 0], ao: 0 }), part(lathe([[0.05, -1.0], [0.13, -0.97], [0.065, -0.81]], 8), '#9a5228', COPPER), part(lathe([[0.06, 0.24], [0.14, 0.27], [0.13, 0.34], [0.07, 0.37]], 8), '#b8602a', { tip: '#ffc070' })], gold()),
      solid(part(lathe([[0.05, -0.7], [0.13, -0.66], [0.11, -0.4], [0.13, -0.12], [0.05, -0.08]], 8), '#5c2f22', { tip: '#a86a40' }), wood()),
      solid(wrap(0.118, -0.54, -0.24, 3, '#8a2f28', 0.038), leather()),
    ), { roll: 0 });
  },
  'wa.mace': (s) => {
    s.look({ fill: 0.92 });
    const salt = () => surface({ rough: 0.3, grain: [5, 5, 5], tint: 0.22, bump: 0.5, puff: 0.08, sky: 0.8, inner: '#ffa088', innerPower: 0.9, innerEdge: 1.1 });
    const cube = ([x, y, z, k, a, b]) => part(slab([[-k / 2, -k / 2], [k / 2, -k / 2], [k / 2, k / 2], [-k / 2, k / 2]], k, k * 0.09), '#b0565e', { p: [x, y, z], r: [a, b, a * 0.6], tip: '#ffeee6', vary: 0.12, ao: 0.3 });
    const end = (side) => [[0.45, 0.0, 0, 0.42, 0, 0], [0.55, 0.16, 0.14, 0.26, 0.2, 0.3], [0.58, -0.12, 0.13, 0.24, -0.25, 0.2], [0.52, 0.06, -0.15, 0.24, 0.3, -0.2]].map(([x, ...q]) => cube([x * side, ...q]));
    const band = (x) => part(lathe([[0.2, -0.06], [0.3, -0.045], [0.3, 0.045], [0.2, 0.06]], 8).rotateZ(Math.PI / 2), '#9a5228', { p: [x, 0, 0], ...COPPER });
    return diagonal(group(
      put(group(solid([...end(-1), ...end(1)], salt()), solid([part(cyl(0.25, 0.25, 0.4, 8).rotateZ(Math.PI / 2), '#7a3c26', { tip: '#d88c58' }), band(-0.2), band(0.2)], gold({ grain: [5, 5, 5], bump: 0.4 }))), { p: [0, 0.6, 0] }),
      solid(part(lathe([[0.02, -0.72], [0.11, -0.68], [0.125, -0.58], [0.07, -0.5], [0.085, -0.28], [0.1, -0.05], [0.08, 0.2], [0.11, 0.4]], 9), '#5c2f22', { tip: '#a86a40' }), wood()),
      solid(part(lathe([[0.1, 0.24], [0.16, 0.28], [0.15, 0.36], [0.1, 0.4]], 8), '#9a5228', COPPER), gold()),
    ), { roll: -24, tilt: 6 });
  },
  'wa.lute': (s) => {
    const half = [[0.06, -0.6], [0.32, -0.52], [0.5, -0.3], [0.54, -0.04], [0.46, 0.2], [0.28, 0.4], [0.1, 0.52]];
    const round = [...half, ...half.map(([x, y]) => [-x, y]).reverse()];
    const inner = (k) => round.map(([x, y]) => [x * k, y * k]);
    s.lamp([0, 0.04, 0.3], '#ff7a30', 0.7, 0.6);
    const back = [[1, 0], [0.9, 0.42], [0.66, 0.8], [0.3, 1]].map(([k, z]) => round.map(([x, y]) => [x * k, y * k, -z * 0.34]));
    /** A rib that comes round from behind and holds the belly. */
    const rib = (deg) => { const a = deg / 57.3; const at = (r, z) => [Math.sin(a) * r, -Math.cos(a) * r - 0.04, z]; return part(tube([at(0.4, -0.22), at(0.6, -0.06), at(0.6, 0.07), at(0.4, 0.1)], (t) => 0.055 * (1 - t * 0.45), { steps: 8 }), '#b89a6c', { ...BONE, ao: 0 }); };
    return diagonal(group(
      solid([
        part(loft(back), '#5a2018', { tip: '#9a4a30', ao: 0.3 }),
        part(slab(inner(0.95), 0.07, 0.015), '#a84f22', { p: [0, 0, 0.03], tip: '#ffb070', vary: 0.05, ao: 0.15 }),
        part(taper(0.13, 0.17, 0.46, 0.1, 0.13), '#3a1c1e', { p: [0, 0.68, 0], tip: '#6b3430' }),
        part(taper(0.15, 0.14, 0.42, 0.09, 0.11), '#3a1c1e', { p: [0, 1.0, -0.15], r: [-1.1, 0, 0], tip: '#7a4a38' }),
      ], wood()),
      solid([...[-64, -32, 0, 32, 64].map(rib), part(tube([[-0.2, -0.3, 0.09], [0, -0.33, 0.13], [0.2, -0.3, 0.09]], 0.05), '#b89a6c', BONE), ...[-1, 1].flatMap((side) => [0, 1].map((i) => part(rough(ico(0.075, 1), 0.006, i), '#b89a6c', { p: [side * 0.16, 0.92 + i * 0.13, -0.05 - i * 0.18], s: [1.35, 0.62, 0.62], ...BONE })))], bone()),
      solid([part(torus(0.15, 0.035, 12), '#9a5228', { p: [0, 0.06, 0.075], ...COPPER }), part(tube([...round].map(([x, y]) => [x, y, 0.03]), 0.03, { closed: true, steps: 36, sides: 5 }), '#8a4a28', { ...COPPER, ao: 0 })], gold()),
      solid(part(cyl(0.135, 0.135, 0.02, 12).rotateX(Math.PI / 2), '#1c0c14', { p: [0, 0.06, 0.066] }), leather()),
      put(lit(ico(0.06, 0), '#ff9a4a', 1.6), { p: [0, 0.06, 0.08] }),
      ...[-0.09, -0.03, 0.03, 0.09].map((x) => put(lit(box(0.022, 1.15, 0.018), '#fff0d0', 0.95), { p: [x, 0.27, 0.115] })),
    ), { roll: 20, tilt: -10, lean: 40 });
  },
  'wa.ring': (s) => {
    s.look({ fill: 0.88 });
    s.lamp([0, 0.95, 0.55], '#ff7a30', 3, 1.2);
    const at = (deg, r = 0.6, z = 0) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r, z];
    const band = Array.from({ length: 13 }, (_, i) => at(122 + (i * 296) / 12));
    const thick = (t) => 0.14 + 0.06 * Math.abs(t * 2 - 1) ** 2.4;
    // Each end of the band is the head of a bone, two knuckles wide.
    const head = (deg) => [0.09, -0.1].map((z, i) => part(rough(ico(0.2, 1), 0.014, i + 3), '#c9ac7c', { p: at(deg, 0.66, z), s: [0.95, 1.05, 0.85], tip: '#fbf0d2' }));
    const cord = (deg, r) => part(torus(r, 0.034, 10).rotateX(Math.PI / 2), '#5c1f24', { p: at(deg), r: [0, 0, (deg * Math.PI) / 180 + 0.06], tip: '#a34434', ao: 0 });
    return put(group(
      solid([part(tube(band, thick, { sides: 8, steps: 28 }), '#b89a6c', { tip: '#ecdcb4', vary: 0.12, ao: 0.4 }), ...head(124), ...head(56)], bone()),
      solid([...[143, 151, 159].map((d, i) => cord(d, 0.19 - i * 0.008)), ...[37, 29, 21].map((d, i) => cord(d, 0.19 - i * 0.008))], leather()),
      solid(part(gem(0.33, 0.6, 6), '#e23a10', { p: [0, 0.84, 0.02], tip: '#ffb648', vary: 0.34 }), jewel({ inner: '#ff8a3a', innerPower: 1 })),
    ), { r: [-12, 32, 0] });
  },
  'wa.gloves': () => {
    const FAT = 1.24;
    const glove = hand('#6e2723', { curl: [0.14, 0.2, 0.26, 0.36], thumb: 0.7, spread: 0.75, fat: FAT, cuff: 0.36, vary: 0.08 });
    const linen = (i) => ['#a37c4e', '#8f6a42', '#b08c5c'][i % 3];
    /** Bandage round arm or palm: height, width of the band, half width and depth of the limb, tilt. */
    const turn = ([y, h, w, d, tilt], i) => part(strap(w * FAT, d * FAT, h, { lip: 0.024 }), linen(i), { p: [0, y, 0], r: [0.06, 0, tilt], tip: '#fbe8bf', ao: 0.4, vary: 0.05 });
    const arm = [[-0.42, 0.15, 0.152, 0.12, 0.12], [-0.29, 0.14, 0.142, 0.112, -0.12], [-0.17, 0.14, 0.132, 0.104, 0.14], [-0.05, 0.12, 0.134, 0.098, -0.06], [0.1, 0.13, 0.188, 0.106, 0.24], [0.23, 0.13, 0.226, 0.098, -0.14]].map(turn);
    const fingers = glove.bones.filter(([name, joint]) => name !== 'thumb' && joint === 0).map(([, , m, l, w], i) => part(strap(w * 1.05, w * 1.05, l * 0.6, { lip: 0.018, n: 8 }).translate(0, l * 0.32, 0).applyMatrix4(m), linen(i), { tip: '#fbe8bf', ao: 0.3 }));
    // One loose end hangs from the knot at the wrist.
    const end = (x, l, turn) => part(sheet((u, v) => [x + (u - 0.5) * 0.15 + turn * v * v, -0.02 - v * l - 0.05 * Math.abs(u - 0.5) * (v > 0.9 ? 2 : 0), -0.19 - 0.07 * Math.sin(v * 5)], 2, 6), '#8f6a42', { tip: '#fbe8bf', ao: 0 });
    return put(group(
      solid(glove, cloth()),
      solid([...arm, ...fingers, end(-0.02, 0.5, 0.1)], cloth({ grain: [4, 16, 4], bump: 0.7 })),
      solid(part(cyl(0.12, 0.12, 0.06, 8).rotateX(Math.PI / 2), '#9a5228', { p: [-0.03, 0.0, -0.18], tip: '#ffc48c' }), gold()),
      solid(part(gem(0.065, 0.09, 6).rotateX(-Math.PI / 2), '#ff8a3a', { p: [-0.03, 0.0, -0.22] }), jewel()),
    ), { r: [-8, 194, 28] });
  },
  'wa.helmet': (s) => {
    s.look({ fill: 0.92 });
    s.lamp([0.15, -0.2, 1.05], '#ff9a3a', 0.5, 0.6);
    /** One turn of cloth round the head: a flat pleated roll. `slant` lifts its left side, `nod` its front. */
    const turn = (r, y, thick, tall, slant, nod, low, high) => {
      const n = 44;
      return part(loft(Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const fat = 1 + 0.12 * Math.cos(a) + 0.07 * Math.sin(a * 3 + y * 9);
        return Array.from({ length: 21 }, (_, k) => {
          const b = (k / 21) * Math.PI * 2;
          const pleat = fat * (1 + 0.075 * Math.cos(b * 7 + a * 2));
          const out = r + Math.cos(b) * thick * pleat;
          return [Math.sin(a) * out, y + Math.sin(b) * tall * pleat - slant * Math.sin(a) + nod * Math.cos(a), Math.cos(a) * out * 0.92];
        });
      }), false), low, { tip: high, vary: 0.05, ao: 0 });
    };
    const [OCHRE, RUST] = [['#8a4a12', '#ffcf74'], ['#5e1016', '#e84a30']];
    /** Hammered plate from temple to temple, folded to an edge over the nose: angle and height to a point on it. */
    const face = (a, y, out = 0) => { const k = Math.abs(a); const low = THREE.MathUtils.smoothstep(-y, -0.05, 1.05); const r = 0.64 - 0.3 * low + out + (0.26 - 0.06 * low) * Math.max(0, 1 - k / 1.05); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
    const mask = (y0, y1, out = 0) => sheet((u, v) => { const a = (u - 0.5) * 2.9; const k = Math.abs(a); return face(a, y0(k) + (y1(k) - y0(k)) * v, out); }, 20, 5);
    const rim = (y) => tube(Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - 0.5) * 2.8; return face(a, y(Math.abs(a)), 0.015); }), 0.035, { steps: 28, sides: 5 });
    const chin = (k) => -0.62 - 0.32 * Math.max(0, 1 - k * 0.95);
    const HAMMERED = { tip: '#ffae74', vary: 0.14, ao: 0 };
    const RIM = { tip: '#ffd09a', ao: 0 };
    const end = (u, v) => [0.5 + v * 0.9, 0.24 + 0.2 * Math.sin(v * 5.4 + 0.3) * (0.3 + v) + (u - 0.5) * (0.26 + 0.26 * v) + 0.1 * v, -0.36 + 0.12 * Math.sin(v * 7 + u * 3)];
    return put(group(
      solid(part(lathe([[0.36, -0.8], [0.5, -0.3], [0.52, 0.1], [0.4, 0.5]], 14), '#1c0c18', { ao: 0 }), leather()),
      solid([
        part(sheet(end, 5, 14), RUST[0], { tip: RUST[1], vary: 0.06, ao: 0 }),
        // Every turn crosses the one below it over the brow.
        turn(0.68, 0.32, 0.28, 0.21, 0.14, 0.05, ...OCHRE),
        turn(0.68, 0.5, 0.28, 0.2, -0.2, -0.02, ...RUST),
        turn(0.48, 0.6, 0.3, 0.24, 0.2, 0.05, ...OCHRE),
        turn(0.26, 0.75, 0.3, 0.2, -0.13, 0.03, ...OCHRE),
        // A veil round the neck.
        turn(0.44, -0.74, 0.18, 0.18, 0.05, -0.3, ...OCHRE),
      ], cloth({ grain: [3, 8, 3] })),
      solid([
        part(mask(() => -0.15, () => 0.24), '#7a3014', HAMMERED), part(mask(chin, () => -0.33), '#7a3014', HAMMERED),
        part(rim(() => -0.14), '#a0562a', RIM), part(rim(() => -0.34), '#a0562a', RIM), part(rim(chin), '#a0562a', RIM),
      ], gold({ grain: [5, 5, 5], bump: 0.5, rough: 0.42 })),
      lit(mask(() => -0.34, () => -0.14, -0.04), '#ff9a14', 2.4, 0.3),
    ), { r: [2, -28, 0] });
  },
  'wa.armor': (s) => {
    s.look({ fill: 0.93 });
    const smooth = THREE.MathUtils.smoothstep;
    const wide = (y) => 0.47 + 0.17 * smooth(y, -0.3, 0.32) + 0.07 * smooth(-y, 0.35, 0.7) - 0.24 * smooth(y, 0.46, 0.74);
    const on = (a, y, out) => [Math.sin(a) * (wide(y) + out), y, Math.cos(a) * (wide(y) * 0.66 + out)];
    /** A plate like a dune: its long slope rises to a wavy crest that catches the sun and drops into shade behind it. */
    const crest = (a, i) => 0.085 * Math.sin(a * 1.5 + i * 2.1) + 0.03 * Math.sin(a * 3.4 + i);
    const dune = (y0, h, i) => {
      const slope = (from, to, n) => sheet((u, k) => {
        const v = from + (to - from) * k;
        const a = (u - 0.5) * 4.6;
        const lift = 0.05 + 0.13 * Math.min(1, v / 0.82) - 0.1 * smooth(v, 0.84, 1);
        return on(a, y0 + h * v + crest(a, i) * (0.35 + 0.65 * v), lift);
      }, 26, n);
      return [part(slope(0, 0.7, 5), '#8f5a3a', { tip: '#d8a468', vary: 0.07, ao: 0.3 }), part(slope(0.7, 1, 3), '#e0b070', { tip: '#fff2cc', vary: 0.05, ao: 0 })];
    };
    const sand = (o) => surface({ rough: 0.78, grain: [4, 9, 4], tint: 0.2, bump: 0.55, puff: 0.5, warm: 0.6, inner: '#ffb060', innerPower: 0.1, ...o });
    const COPPER_RIM = { tip: '#ffc088', ao: 0 };
    const hoop = (y, r, k, thick, dip = 0) => part(tube(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return [Math.sin(a) * r, y - dip * Math.cos(a), Math.cos(a) * r * k]; }), thick, { closed: true, steps: 28, sides: 7 }), '#9a4a22', COPPER_RIM);
    /** Shoulder: one shell of stone with a copper edge. */
    const shoulder = (side) => {
      const cap = (k, y) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 0.3 * k, y, Math.cos(a) * 0.36 * k]; });
      const pose = { p: [side * 0.68, 0.36, 0], r: [0, 0, side * -0.62] };
      return { shell: [part(loft([cap(1, -0.2), cap(1.06, -0.05), cap(0.96, 0.12), cap(0.6, 0.26), cap(0.1, 0.31)]), '#a87246', { ...pose, tip: '#fff0c8', vary: 0.08, ao: 0.1 })], edge: part(tube(cap(1.05, -0.2), 0.05, { closed: true, steps: 24, sides: 6 }), '#9a4a22', { ...pose, ...COPPER_RIM }) };
    };
    const [left, right] = [-1, 1].map(shoulder);
    const strip = (i) => { const a = i * 0.66; return part(slab([[-0.19, 0.16], [0.19, 0.16], [0.21, -0.2], [0, -0.34], [-0.21, -0.2]], 0.1, 0.035), '#3a1c1c', { p: [Math.sin(a) * 0.5, -0.76, Math.cos(a) * 0.36 - Math.abs(i) * 0.02], r: [-0.14 * Math.cos(a), a, Math.sin(a) * 0.16], tip: '#8a5a3c' }); };
    const sash = sheet((u, v) => { const a = -0.72 + v * 1.45; const y = 0.68 - v * 1.12 + (u - 0.5) * 0.26 + 0.02 * Math.sin(v * 9 + u * 5); const [x, , z] = on(a, y, 0.2); return [x, y, z + 0.03 * Math.sin(u * 9)]; }, 5, 14);
    return put(group(
      solid(part(lathe([[0.5, -0.74], [0.5, -0.2], [0.6, 0.3], [0.52, 0.56], [0.32, 0.72]], 14).scale(1, 1, 0.68), '#2a1418', { tip: '#4e2826' }), leather()),
      solid([-2, 2, -1, 1, 0].map(strip), leather()),
      solid([...dune(-0.6, 0.38, 0), ...dune(-0.26, 0.4, 1), ...dune(0.1, 0.48, 2), left.shell, right.shell], sand()),
      solid([left.edge, right.edge, hoop(0.7, 0.35, 0.74, 0.07, 0.08), hoop(-0.62, 0.62, 0.7, 0.075, 0.03)], gold({ grain: [5, 5, 5], bump: 0.4 })),
      solid(part(sash, '#7a0c1c', { tip: '#f04a3c', vary: 0.07, ao: 0 }), cloth()),
      solid(part(cyl(0.13, 0.13, 0.09, 8).rotateX(Math.PI / 2), '#9a4a22', { p: on(0.72, -0.46, 0.2), r: [0, 0.7, 0], ...COPPER_RIM }), gold()),
    ), { r: [6, -12, 0] });
  },
  'wa.boots': (s) => {
    s.look({ fill: 0.92 });
    // Seen from above: soles of thick leather, everything else is straps.
    const foot = [[-0.13, -0.78], [-0.21, -0.62], [-0.19, -0.3], [-0.2, 0.05], [-0.29, 0.36], [-0.27, 0.62], [-0.12, 0.8], [0.08, 0.84], [0.24, 0.72], [0.29, 0.46], [0.24, 0.12], [0.2, -0.25], [0.21, -0.6], [0.12, -0.78]];
    const sole = foot.map(([x, y]) => [x * 1.08, y * 1.03]);
    const red = { tip: '#ec5a40', ao: 0, vary: 0.08 };
    /** A strap over the foot, from edge to edge, `up` high. */
    const over = (a, b, up, w) => part(tube([[a[0], a[1], -0.02], [a[0] * 0.92, a[1], up * 0.6], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.05, up], [b[0] * 0.92, b[1], up * 0.6], [b[0], b[1], -0.02]], w, { steps: 12, sides: 6, squash: 0.45 }), '#7a1a1c', red);
    const sandal = [
      [[part(slab(sole, 0.15, 0.03), '#3d1a1c', { p: [0, 0, -0.11], tip: '#7a3c2a' }), part(slab(foot, 0.08, 0.02), '#a8622a', { tip: '#ffd898', ao: 0, vary: 0.05 }), part(slab([[-0.13, -0.68], [-0.15, -0.5], [-0.1, -0.36], [0.1, -0.36], [0.15, -0.5], [0.13, -0.68]], 0.09, 0.005), '#8f5028', { ao: 0 }), part(slab([[-0.2, 0.36], [-0.17, 0.56], [0.02, 0.66], [0.18, 0.56], [0.2, 0.36], [0, 0.26]], 0.09, 0.005), '#a05a28', { ao: 0 })], leather()],
      [[
        over([-0.3, 0.3], [0.29, 0.26], 0.26, 0.09), over([-0.22, -0.02], [0.23, -0.06], 0.3, 0.08),
        part(tube([[-0.02, 0.62, 0.0], [-0.02, 0.5, 0.17], [0, 0.28, 0.3], [0, 0.0, 0.34], [0, -0.14, 0.36]], 0.075, { steps: 12, sides: 6, squash: 0.5 }), '#7a1a1c', red),
        // The band round the ankle stands up from the heel.
        ...[-1, 1].map((k) => part(tube([[k * 0.2, -0.46, -0.04], [k * 0.225, -0.44, 0.3]], 0.075, { steps: 3, squash: 0.6 }), '#6a161a', red)),
        part(loft([[1, 0], [1.08, 0.16], [0.86, 0.16], [0.8, 0], [1, 0]].map(([k, z]) => oval(0.23 * k, 0.3 * k, 14).map(([x, , y]) => [x, y, z])), false), '#7a1a1c', { p: [0, -0.42, 0.24], r: [0.14, 0, 0], ...red }),
      ], leather()],
      [[part(cyl(0.095, 0.095, 0.06, 8).rotateX(Math.PI / 2), '#9a5228', { p: [0, 0.29, 0.36], r: [-0.2, 0, 0], ...COPPER }), part(torus(0.1, 0.034, 8), '#b8683a', { p: [0.26, -0.42, 0.3], r: [0, 1.4, 0], ...COPPER })], gold()],
    ];
    const pose = (side) => put(group(sandal.map(([parts, m]) => solid(side > 0 ? parts : mirrored(parts), m))), { p: [side * 0.36, side * 0.12, side * -0.12], r: [-28, side * -10 + 10, side * -14] });
    return put(group(pose(1), pose(-1)), { r: [0, 0, 8] });
  },
  'wa.necklace': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([0, -0.3, 0.75], '#ff7a30', 0.8, 0.7);
    /** Petals of one ring. `lean`: 0 closed to 1.5 lying flat. The rim is dry and gold. */
    const ring = (n, from, len, wide, lean, turn) => Array.from({ length: n }, (_, i) => {
      const a0 = (i / n) * Math.PI * 2 + turn;
      const petal = (v0, v1) => sheet((u, k) => {
        const v = v0 + (v1 - v0) * k;
        const x = u * 2 - 1;
        const a = a0 + x * wide * (0.6 + 0.4 * v);
        const l = len * v * (1 - 0.26 * x * x) * (1 + 0.05 * Math.sin(u * 11 + i * 3));
        const r = from + l * Math.sin(lean) + 0.07 * v ** 4 + (x > 0 ? 0.035 * v : 0);
        return [Math.sin(a) * r, l * Math.cos(lean) - 0.05 * v ** 5, Math.cos(a) * r];
      }, 6, v1 - v0 > 0.5 ? 4 : 1);
      return [part(petal(0, 0.9), '#4a0716', { tip: '#d02c3c', ao: 0, vary: 0.1 }), part(petal(0.9, 1), '#a85a34', { tip: '#f0bc7c', ao: 0, vary: 0.08 })];
    });
    const leaf = (x, turn) => part(sheet((u, v) => { const w = 0.21 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.08)) ** 0.8 * (1 + 0.12 * Math.sin(v * 22)); return [(u - 0.5) * 2 * w, v * 0.8, 0.12 * Math.abs(u - 0.5) * 2 + 0.2 * v * v]; }, 4, 8), '#4a4a20', { p: [x, -0.32, -0.06], r: [0.1, 0, turn], tip: '#c8b45a', ao: 0 });
    const cord = [[-0.06, -0.02, -0.12], [-0.34, 0.36, -0.1], [-0.46, 0.84, -0.12], [-0.3, 1.2, -0.2], [0, 1.32, -0.26], [0.3, 1.2, -0.2], [0.46, 0.84, -0.12], [0.34, 0.36, -0.1], [0.06, -0.02, -0.12]];
    const curve = new THREE.CatmullRomCurve3(cord.map((p) => new THREE.Vector3(...p)));
    const bead = (t, r) => { const [p, d] = [curve.getPointAt(t), curve.getTangentAt(t)]; return part(rough(ico(r, 1), r * 0.06, Math.round(t * 50)), '#b89a6c', { p: p.toArray(), r: [0, 0, Math.atan2(d.y, d.x)], s: [1.25, 0.95, 0.95], ...BONE }); };
    return put(group(
      solid(part(tube(cord, 0.05, { steps: 40, sides: 6 }), '#6e2320', { tip: '#c05a40', ao: 0 }), leather()),
      solid([bead(0.13, 0.12), bead(0.2, 0.1), bead(0.8, 0.1), bead(0.87, 0.12)], bone()),
      solid([leaf(-0.2, 1.15), leaf(0.2, -1.15), leaf(-0.12, 2.3), leaf(0.12, -2.3)], moss({ grain: [6, 6, 6], bump: 0.6 })),
      put(group(
        solid([ring(5, 0.12, 0.5, 0.78, 1.32, 0.2), ring(5, 0.1, 0.46, 0.8, 0.95, 0.85), ring(4, 0.08, 0.42, 0.95, 0.6, 0.3), ring(3, 0.05, 0.4, 1.15, 0.26, 1.0), ring(2, 0.03, 0.36, 1.5, 0.08, 0.2)], cloth({ inner: '#ff5a3a', innerPower: 0.25, grain: [6, 6, 6] })),
        put(lit(ico(0.055, 0), '#ff9a3a', 1.8), { p: [0, 0.3, 0] }),
      ), { p: [0, -0.34, 0.06], r: [66, 0, 0] }),
    ), { r: [0, -8, 0] });
  },
  'wa.artifact': (s) => {
    s.look({ fill: 0.9, keyPower: 3 });
    // Noon in a jar: a dune, and the sun straight above it.
    const wall = (k) => [[0, -0.72], [0.36, -0.7], [0.48, -0.6], [0.52, -0.36], [0.53, 0.04], [0.47, 0.26], [0.34, 0.4], [0.31, 0.5]].map(([r, y]) => [r * k, y * (k * 0.5 + 0.5)]);
    const sand = lathe([[0.45, -0.66], [0.49, -0.52], [0.42, -0.46], [0.25, -0.41], [0, -0.38]], 14);
    const pos = sand.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > -0.48) pos.setY(i, pos.getY(i) + 0.1 * Math.sin(pos.getX(i) * 5 + pos.getZ(i) * 2 + 0.6));
    s.lamp([0, 0.02, 0.62], '#ffb83a', 2.4, 1.2);
    s.lamp([0, 0.06, 0], '#ffd070', 2, 1);
    // Cloth over the mouth: a lid, tied at the neck, spreading below the cord.
    const frill = sheet((u, v) => { const a = u * Math.PI * 2; const wave = Math.sin(a * 6); const low = Math.max(0, v - 0.6) / 0.4; const r = v < 0.4 ? 0.39 * Math.sqrt(v / 0.4) : v < 0.6 ? 0.39 - 0.05 * ((v - 0.4) / 0.2) : 0.34 + low * (0.24 + 0.05 * wave); const y = v < 0.4 ? 0.7 - 0.07 * (v / 0.4) ** 2 : v < 0.6 ? 0.63 - 0.17 * ((v - 0.4) / 0.2) : 0.46 - low * (0.17 + 0.05 * wave); return [Math.sin(a) * r, y, Math.cos(a) * r]; }, 36, 10);
    return put(group(
      solid(part(sand, '#a8622a', { tip: '#ffd890', ao: 0.2 }), stone({ grain: [9, 9, 9], bump: 0.4 })),
      put(group(put(star(0.42, { color: '#ffb030', power: 1.5, thin: 0.34, points: 6 }), { r: [0, 0, 15] }), put(lit(ico(0.2, 1), '#ffd860', 2.0, 0.5), { p: [0, 0, 0.08] })), { p: [0, -0.05, 0.05] }),
      solid(part(lathe(wall(1), 14), '#e8c88a', { vary: 0.06, ao: 0 }), glass({ inner: '#ffe0a0', innerPower: 0.7, clear: 0.05 })),
      lit(sheet((u, v) => { const a = -0.55 + (u - 0.5) * 0.2 * Math.sin(Math.PI * v); const y = 0.2 - v * 0.7; return [Math.sin(a) * 0.54, y, Math.cos(a) * 0.54]; }, 2, 6), '#fffbe8', 1.3),
      solid(part(frill, '#7a1c20', { tip: '#e8604a', vary: 0.06, ao: 0 }), cloth()),
      solid([part(torus(0.365, 0.045, 14).rotateX(Math.PI / 2), '#a0703c', { p: [0, 0.5, 0], tip: '#ffe8b8' }), part(torus(0.36, 0.045, 14).rotateX(Math.PI / 2), '#8a5a30', { p: [0, 0.43, 0], tip: '#ffe0a8' })], cloth()),
      solid(part(cyl(0.12, 0.12, 0.05, 8).rotateX(Math.PI / 2), '#9a5228', { p: [0.02, 0.43, 0.43], r: [-0.2, 0, 0], ...COPPER }), gold()),
    ), { r: [14, -12, 0] });
  },
};
