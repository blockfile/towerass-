/** Assassin: Venom is green, Shadow is violet. */
import * as THREE from 'three';
import { blade, bone, cloth, cut, cyl, glass, glint, gold, group, hand, ico, jewel, lathe, leather, loft, oval, part, put, rough, sheet, slab, solid, steel, stone, strap, taper, torus, tube, wrap } from '../kit.js';
import { band, burst, halo, lit, ring, slash, strip } from '../light.js';

const VENOM = { tip: '#c8f84a', ao: 0 };
const venom = (o) => jewel({ inner: '#a8ff3a', innerPower: 0.6, ...o });
/** A heavy drop, its point up. */
const drop = (x, y, k, lean = 0) => put(solid(part(lathe([[0, -0.3], [0.13, -0.26], [0.2, -0.14], [0.19, -0.02], [0.1, 0.16], [0.02, 0.4]], 8), '#2f7a10', { ...VENOM, vary: 0.12 }), venom()), { p: [x, y, 0.25], r: [0, 0, lean], s: k });
/** The way a blade went round `at`, from one angle to another in degrees. `wide(t)` is half its width, thickest where the blade is now; its outer edge keeps the distance `r`. */
export function trail([x, y], r, from, to, wide, o) {
  const points = Array.from({ length: 13 }, (_, i) => { const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180; const d = r - wide(i / 12); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });
  const m = slash(points, o);
  m.geometry = strip(points, wide);
  return m;
}
/**
 * Smoke, painted in four tones from dark to light: round puffs [x, y, radius, how far in front] in one sheet, lit from `light`.
 * Solid puffs look like broccoli or wool; these have no texture and fray at their edge.
 */
export function smoke(puffs, colors, { seed = 1, fray = 0.16, soft = 0.1, light = [-0.48, 0.66, 0.58] } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { puff: { value: puffs.map(([x, y, r, z = 0]) => new THREE.Vector4(x, y, r, z)) }, tone: { value: colors.map((c) => new THREE.Color(c)) }, seed: { value: seed }, fray: { value: fray }, soft: { value: soft }, light: { value: new THREE.Vector3(...light) } },
    vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 q; uniform vec4 puff[${puffs.length}]; uniform vec3 tone[4]; uniform float seed, fray, soft; uniform vec3 light;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 p = q + (vec2(noise(q * 3. + seed), noise(q * 3. + seed + 9.)) - .5) * fray * 1.4 + (vec2(noise(q * 9. + seed), noise(q * 9. + seed + 5.)) - .5) * fray * .5;
        float top = -9., cover = 0.; vec3 n = vec3(0., 0., 1.);
        for (int i = 0; i < ${puffs.length}; i++) {
          vec2 d = (p - puff[i].xy) / puff[i].z;
          float k = 1. - dot(d, d);
          if (k <= 0.) continue;
          cover = max(cover, k);
          float z = sqrt(k) * puff[i].z + puff[i].w;
          // Where two puffs meet they flow into each other.
          n = mix(n, vec3(d, sqrt(k)), smoothstep(-soft, soft, z - top));
          top = max(top, z);
        }
        float v = dot(n, light) * .5 + .42 + (noise(q * 5. + seed * 2.) - .5) * .2;
        vec3 c = mix(tone[0], tone[1], smoothstep(.35 - soft, .35 + soft, v));
        c = mix(c, tone[2], smoothstep(.61 - soft, .61 + soft, v));
        c = mix(c, tone[3], smoothstep(.85 - soft, .85 + soft, v));
        float a = smoothstep(.0, .3, cover);
        gl_FragColor = vec4(c * a, a);
      }`,
  }));
  m.layers.set(1);
  m.frustumCulled = false;
  return m;
}

export default {
  deathmark: (s) => {
    s.look({ drift: [0, 0, 0.62, 0], keyPower: 2.8 });
    s.ground({ at: [0, 0.05], glow: 1.05, spread: 0.68, streak: 0.4, angle: 36, planes: 0.25 });
    const face = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.1, -0.34, 0.04));
    const bony = { tip: '#c9b8ec', vary: 0.06 };
    const both = (make) => [-1, 1].map(make);
    const skull = [
      part(rough(ico(0.5, 2), 0.014, 4), '#3d2f6c', { p: [0, 0.2, -0.07], s: [0.96, 0.96, 1.02], ...bony }),
      // An angry brow, cheekbones, jaw and a row of teeth
      ...both((side) => part(slab([[0, 0.02], [0.2, 0.11], [0.4, 0.13], [0.42, 0.02], [0.22, -0.03], [0.02, -0.12]].map(([x, y]) => [x * side, y]), 0.18, 0.05), '#5a4a90', { p: [0, 0.16, 0.44], r: [0, side * 0.38, 0], ...bony })),
      ...both((side) => part(slab([[-0.14, 0.07], [0.1, 0.12], [0.16, 0.03], [0.05, -0.12], [-0.12, -0.12]].map(([x, y]) => [x * side, y]), 0.2, 0.05), '#4a3b7e', { p: [side * 0.29, -0.2, 0.3], r: [0.1, side * 0.5, 0], ...bony })),
      part(taper(0.5, 0.4, 0.26, 0.42, 0.34), '#4a3b7e', { p: [0, -0.3, 0.2], ...bony }),
      ...[-0.16, -0.054, 0.054, 0.16].map((x) => part(taper(0.1, 0.085, 0.2, 0.1, 0.08), '#7a6ab0', { p: [x, -0.5, 0.34 - x * x * 2.4], tip: '#efe4fb' })),
    ].map((g) => g.applyMatrix4(face));
    const hollow = (o) => part(slab(o.points, 0.1, 0.02), '#12061c', { ...o, ao: 0 });
    const holes = [
      ...both((side) => hollow({ points: [[-0.15, -0.02], [-0.04, 0.12], [0.15, 0.14], [0.17, -0.04], [0.05, -0.15], [-0.1, -0.13]].map(([x, y]) => [x * side, y]), p: [side * 0.2, 0.0, 0.38], r: [0.05, side * 0.36, 0] })),
      hollow({ points: [[0, 0.11], [0.08, -0.07], [0, -0.03], [-0.08, -0.07]], p: [0, -0.2, 0.43] }),
    ].map((g) => g.applyMatrix4(face));
    const eyes = both((side) => lit(ico(0.052, 1), '#ff3355', 2.2).translateX(side * 0.21).translateY(-0.02).translateZ(0.46)).map((m) => (m.geometry.applyMatrix4(m.matrix.compose(m.position, m.quaternion, m.scale).premultiply(face)), m.position.set(0, 0, 0), m));
    // One cut runs down through an eye. What lies beyond it begins to slide.
    const a = 60 / 57.3;
    const n = [Math.sin(a), -Math.cos(a), 0];
    const side = (k, eye, p) => put(group(solid(cut(skull, n.map((x) => x * k), 0.115 * k), bone({ inner: '#ff4a70', innerPower: 0.2 })), solid(cut(holes, n.map((x) => x * k), 0.115 * k), stone({ tint: 0, inner: '#ff1f50', innerPower: 0.6 })), eye), { p, s: 1.16 });
    s.add(side(-1, eyes[0], [-0.06, 0.0, 0]), side(1, [], [0.06, -0.1, 0]));
    s.add(slash([[0.84, 1.08, 0.8], [0.5, 0.52, 0.8], [0.15, -0.04, 0.8], [-0.24, -0.56, 0.8], [-0.74, -1.06, 0.8]], { wide: 0.2, color: '#ff3a5e', dark: '#6a0f3c', power: 3, seed: 5, tear: 0.7 }));
    s.lamp([0.2, 0.0, 0.85], '#ff2f58', 3.5, 1.1);
  },
  twinFangs: (s) => {
    s.look({ drift: [0, 0, 0.7, 0], keyPower: 3.6 });
    s.ground({ at: [0.1, 0.05], spread: 0.8, streak: 0.6, angle: 40, planes: 0.5 });
    // Two cuts, one right after the other: each blade still at the end of its way.
    const dagger = ([low, high]) => {
      const rows = Array.from({ length: 9 }, (_, i) => { const t = i / 8; const mid = 0.24 * t * t; const w = 0.17 * (1 - t) ** 0.5; return [0.08 + t * 0.95, mid - w, mid + w]; });
      return group(
        solid([part(blade(rows, 0.16, 0.2), low, { tip: high, ao: 0.05, vary: 0.05 })], steel()),
        solid([part(slab([[-0.28, 0.14], [-0.33, 0], [-0.12, -0.07], [0.12, -0.07], [0.33, 0], [0.28, 0.14], [0, 0.06]], 0.2, 0.045), '#8a6a34', { tip: '#ecc880' }), part(lathe([[0.02, -0.5], [0.1, -0.45], [0.12, -0.38], [0.08, -0.32], [0.05, -0.3]], 7), '#8a6a34', { tip: '#ecc880' })], gold()),
        solid([part(cyl(0.07, 0.065, 0.28, 8), '#1f4a5c', { p: [0, -0.17, 0] }), ...wrap(0.071, -0.31, -0.05, 3, '#3f8298', 0.034)], leather()),
      );
    };
    const cutting = (way, at, lean, k, z, tones, light) => {
      s.add(slash(way.map(([x, y]) => [x, y, z - 0.1]), { wide: 0.27 * k, tear: 0.6, seed: 4 + k * 3, ...light }));
      s.add(put(group(put(dagger(tones), { r: [0, 12, 0] })), { p: [...at, z], r: [0, 0, lean], s: k }));
    };
    cutting([[-0.96, -0.06], [-0.68, 0.4], [-0.22, 0.74], [0.5, 0.92]], [-0.27, 0.36], -46, 0.66, -0.2, ['#6a80bc', '#d4defa'], { color: '#8fa6ee', dark: '#34488c', power: 1.0 });
    cutting([[-0.94, -1.0], [-0.6, -0.38], [0.0, 0.05], [0.94, 0.3]], [-0.08, -0.42], -50, 0.96, 0.2, ['#8a9cd0', '#ffffff'], { color: '#c4d4fc', dark: '#4a68b0', power: 1.8 });
  },
  venomBlade: (s) => {
    s.look({ drift: [0, 0, 0.6, 0], keyPower: 3 });
    s.ground({ at: [0.15, 0.1], spread: 0.75, streak: 0.8, angle: 34, planes: 0.7 });
    const long = 1.3;
    const rows = [[0.08, -0.16, 0.16], [0.5, -0.21, 0.17], [0.9, -0.2, 0.12], [1.2, -0.12, 0.05], [long, -0.03, -0.01]];
    const slime = [[0.0, 0.3], [0.17, 0.3], [0.19, 0.6], [0.14, 0.95], [0.06, 1.2], [-0.02, 1.31], [-0.12, 1.2], [-0.05, 1.0], [-0.1, 0.8], [0.0, 0.62], [-0.08, 0.45]];
    s.add(put(group(
      solid(part(blade(rows, 0.14, 0.3), '#5a6f86', { tip: '#c4d6dc', ao: 0.1, vary: 0.05 }), steel()),
      solid(part(slab(slime, 0.19, 0.05), '#2f7a10', { ...VENOM, vary: 0.1 }), venom({ innerPower: 0.5 })),
      solid([part(slab([[-0.3, 0.14], [-0.34, 0], [-0.1, -0.05], [0.1, -0.05], [0.34, 0], [0.3, 0.14], [0, 0.06]], 0.2, 0.045), '#5a4a34', { tip: '#c4a868' }), part(lathe([[0.02, -0.56], [0.09, -0.51], [0.11, -0.44], [0.08, -0.38], [0.05, -0.36]], 7), '#5a4a34', { tip: '#c4a868' })], gold()),
      solid([part(cyl(0.065, 0.06, 0.34, 8), '#1f2a3c', { p: [0, -0.2, 0] }), ...wrap(0.066, -0.36, -0.05, 4, '#46586e', 0.03)], leather()),
    ), { p: [-0.37, -0.27, 0.1], r: [-6, 14, -58], s: 1.12 }));
    s.add(drop(0.14, -0.46, 0.85), drop(0.46, -0.2, 0.62), drop(0.76, 0.02, 0.45));
    s.lamp([0.3, -0.1, 0.6], '#9bff3a', 2, 1);
    for (const [y, x, w] of [[0.2, -0.6, 0.06], [-0.74, -0.4, 0.05]]) s.add(band([[x - 0.5, y - 0.32, -0.1], [x, y, -0.1], [x + 0.35, y + 0.22, -0.1]], { wide: (t) => w * t, color: '#8fdc4a', power: 1, fade: [0.7, 0.05] }));
  },
  numbingDart: (s) => {
    s.look({ drift: [0, 0, 0.78, 0], keyPower: 3 });
    s.ground({ at: [-0.25, -0.2], spread: 0.75, streak: 0.8, angle: 45, planes: 0.7 });
    const feather = (a) => part(slab([[0.05, 0.42], [0.13, 0.4], [0.42, 0.7], [0.45, 1.2], [0.24, 1.04], [0.05, 1.0]], 0.06, 0.018), '#156a5a', { r: [0, a, 0], tip: '#a4ffd4', vary: 0.12, ao: 0 });
    for (const [d, r] of [[0.04, 0.26], [0.3, 0.44]]) s.add(put(ring(r, 0.045, { color: '#8fffd0', power: 1.4 }), { p: [-0.68 + d * 0.7, -0.68 + d * 0.7, 0.1], r: [50, -50, 0] }));
    s.add(put(group(
      solid([part(lathe([[0, -1.02], [0.055, -0.66], [0.085, -0.36]], 6), '#8fa4b8', { tip: '#f4fbff' }), part(lathe([[0.09, -0.4], [0.17, -0.32], [0.17, -0.2], [0.13, -0.15]], 8), '#5a6f86', { tip: '#c4d6dc' }), part(lathe([[0.13, 0.26], [0.17, 0.3], [0.17, 0.4], [0.08, 0.46]], 8), '#5a6f86', { tip: '#c4d6dc' })], steel()),
      solid(part(lathe([[0.13, -0.2], [0.22, -0.08], [0.22, 0.16], [0.13, 0.3]], 9), '#0f8a5a', { tip: '#7dffc0', vary: 0.14, ao: 0 }), jewel({ inner: '#5affb0', innerPower: 0.8 })),
      solid(part(cyl(0.06, 0.07, 0.6, 7), '#2a3a4c', { p: [0, 0.72, 0] }), leather()),
      solid([0, 1, 2, 3].map((i) => feather((i * Math.PI) / 2 + 0.5)), cloth()),
    ), { p: [-0.02, -0.02, 0.1], r: [8, 0, -45], s: 0.98 }));
  },
  toxicology: (s) => {
    s.look({ drift: [0, 0.2, 0, 2], keyPower: 3 });
    s.ground({ at: [0, 0.0], spread: 0.8, planes: 0.3 });
    const cap = [[0, -0.1], [0.5, -0.13], [0.6, -0.04], [0.58, 0.12], [0.44, 0.34], [0.22, 0.48], [0, 0.52]];
    const spot = (deg, y, r) => { const a = deg / 57.3; const i = cap.findIndex(([, h], k) => k > 2 && h > y); const [[r0, y0], [r1, y1]] = [cap[i - 1], cap[i]]; const k = (y - y0) / (y1 - y0); const d = r0 + (r1 - r0) * k; return part(ico(r, 1), '#c8b46a', { p: [Math.sin(a) * d, y, Math.cos(a) * d], s: [1, 0.8, 0.7], r: [0, a, 0], tip: '#fff6c8', ao: 0 }); };
    const shroom = (k) => group(
      solid(part(lathe(cap, 14), '#1c4a10', { tip: '#e6e83a', vary: 0.14, ao: 0.3 }), leather({ inner: '#c8ff3a', innerPower: 0.2, rough: 0.4 })),
      solid([spot(-34, 0.2, 0.15), spot(20, 0.27, 0.12), spot(2, 0.03, 0.09), spot(-70, 0.06, 0.1), spot(58, 0.07, 0.13), spot(-14, 0.45, 0.1)], bone()),
      solid([part(tube([[0.02, -0.95 * k, 0], [-0.04, -0.6 * k, 0.03], [0.02, -0.1, 0]], (t) => 0.19 - 0.06 * Math.sin(Math.PI * t), { sides: 8, steps: 8 }), '#4f5a4a', { tip: '#e4e8a8', ao: 0.3 }), part(lathe([[0.13, -0.22], [0.3, -0.36], [0.32, -0.4], [0.13, -0.3]], 10), '#6a7048', { tip: '#f4f0b8' })], bone()),
    );
    s.add(put(shroom(1), { p: [-0.1, 0.24, 0.1], r: [10, -10, 5], s: 1.12 }));
    s.add(put(shroom(0.8), { p: [0.56, -0.42, 0.35], r: [8, 20, -14], s: 0.52 }));
    // The gills shine down on the stem.
    s.lamp([-0.12, 0.02, 0.6], '#b8ff4a', 1.8, 0.8);
  },
  venomCloud: (s) => {
    s.look({ drift: [0, 0, 0, 2], keyPower: 3 });
    s.ground({ at: [0.1, 0.1], glow: 0.95, spread: 0.75, planes: 0.3 });
    const dark = ['#0f2418', '#1f451c', '#376e20', '#64a02c'];
    const thick = ['#1f4a1c', '#48861f', '#8cc434', '#dcf47a'];
    s.add(put(smoke([[-0.5, 0.42, 0.4], [0.1, 0.66, 0.36], [0.74, 0.5, 0.34], [0.78, -0.1, 0.36]], dark, { seed: 3, fray: 0.2 }), { p: [0, 0, -0.4] }));
    s.add(smoke([[-0.02, -0.36, 0.2, 0.1], [0.24, -0.22, 0.3, 0.12], [0.5, 0.12, 0.4, 0.1], [0.12, 0.42, 0.4, 0.05], [-0.34, 0.22, 0.32, 0.0]], thick, { seed: 8, fray: 0.1 }));
    const curl = (x, y, r, from, turns, way) => band(Array.from({ length: 24 }, (_, i) => { const t = i / 23; const a = (from + way * t * turns) / 57.3; const k = r * (1 - 0.85 * t); return [x + Math.cos(a) * k, y + Math.sin(a) * k, 0.35]; }), { wide: (t) => 0.075 * (1 - t) + 0.02, color: '#3a7a1c', power: 0.2, soft: 0.9, fade: [0.4, 0.1] });
    s.add(curl(0.5, 0.12, 0.33, -80, 400, 1), curl(0.12, 0.42, 0.33, -30, 400, 1), curl(-0.34, 0.22, 0.26, 10, 400, 1));
    // The neck is broken off.
    const flask = [[0, -0.4], [0.2, -0.36], [0.34, -0.22], [0.39, -0.02], [0.33, 0.18], [0.18, 0.31], [0.13, 0.38]];
    const neck = sheet((u, v) => { const a = u * Math.PI * 2; const h = 0.2 + 0.26 * Math.abs(((u * 4.5 + 0.3) % 1) - 0.4); return [Math.sin(a) * 0.13, 0.38 + v * h, Math.cos(a) * 0.13]; }, 27, 2);
    s.add(put(group(
      solid(cut(part(lathe(flask.slice(0, 6).map(([r, y]) => [r * 0.9, y * 0.9]), 12), '#1f5a10', { tip: '#8ccc24', vary: 0.14, ao: 0 }), [0.848, -0.53, 0], -0.02), venom({ innerPower: 0.5 })),
      solid([part(lathe(flask, 12), '#c8f4d8', { vary: 0.05, ao: 0 }), part(neck, '#e4ffe8', { ao: 0 })], glass({ inner: '#d8ffe0', innerPower: 0.4, clear: 0.08 })),
      solid(part(torus(0.15, 0.035, 12).rotateX(Math.PI / 2), '#8a6a34', { p: [0, 0.37, 0], tip: '#ecc880' }), gold()),
      put(glint(0.05, 0.16, '#f4fff0', 1.4), { p: [-0.2, 0.06, 0.36], r: [0, -20, 40] }),
    ), { p: [-0.52, -0.5, 0.35], r: [12, 0, -58], s: 1 }));
    s.lamp([-0.1, -0.3, 0.8], '#c8ff5a', 2, 1);
  },
  rupture: (s) => {
    s.look({ drift: [0, 0, 0, 1], keyPower: 3 });
    s.ground({ at: [0, 0], glow: 1.05, spread: 0.72, planes: 0.3 });
    // A drop of poison gives way along a crack, and what it held shoots out on both sides.
    const TURN = 40 / 57.3;
    /** A tongue of liquid along `line`: broad at its root, thin in the middle, a heavy round head. */
    const spurt = (line, k) => {
      const curve = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0)));
      const wide = (t) => k * (t < 0.62 ? 0.2 - 0.14 * Math.sin((t / 0.62) * Math.PI * 0.5) : t < 0.84 ? 0.06 + 0.055 * Math.sin(((t - 0.62) / 0.22) * Math.PI * 0.5) : 0.115 * Math.sqrt(Math.max(0, 1 - ((t - 0.84) / 0.16) ** 2)));
      const side = (d) => Array.from({ length: 22 }, (_, i) => { const t = i / 21; const [p, q] = [curve.getPointAt(t), curve.getTangentAt(t)]; return [p.x - q.y * wide(t) * d, p.y + q.x * wide(t) * d]; });
      return part(slab([...side(-1), ...side(1).reverse().slice(1, -1)], 0.2, 0.05), '#4a9a18', { tip: '#c4ee3a', vary: 0.1, ao: 0 });
    };
    const bead = (x, y, k) => part(ico(k, 1), '#5aa81c', { p: [x, y, 0.05], tip: '#dcf85a', vary: 0.1, ao: 0 });
    s.add(put(solid([
      spurt([[0, 0], [-0.36, 0.28], [-0.52, 0.58], [-0.6, 0.92]], 1.1), spurt([[0, 0], [-0.44, 0.16], [-0.76, 0.32], [-0.98, 0.38]], 1.25), spurt([[0, -0.1], [-0.4, 0.0], [-0.7, 0.02], [-0.86, -0.06]], 0.8),
      spurt([[0, -0.1], [0.4, -0.36], [0.68, -0.52], [0.98, -0.56]], 1.25), spurt([[0, -0.1], [0.3, -0.46], [0.46, -0.72], [0.5, -0.98]], 1.05), spurt([[0, 0], [0.44, -0.1], [0.72, -0.12], [0.88, -0.04]], 0.8),
      bead(-0.84, 0.76, 0.075), bead(0.84, -0.86, 0.08), bead(-0.36, 0.9, 0.05), bead(0.98, -0.28, 0.05),
    ], venom({ innerPower: 0.3 })), { p: [0, -0.04, -0.3], s: 0.98 }));
    const whole = part(lathe([[0, -0.7], [0.26, -0.65], [0.45, -0.47], [0.52, -0.23], [0.47, 0.02], [0.34, 0.27], [0.19, 0.51], [0.06, 0.76], [0, 0.86]], 12), '#3f8a14', { tip: '#e4f85a', vary: 0.16, ao: 0 });
    const n = [-Math.sin(TURN), Math.cos(TURN), 0];
    const at = -0.1;
    const half = (k) => put(solid(cut(whole, n.map((x) => x * k), at * k), venom({ innerPower: 0.35 })), { p: [k * (n[0] + Math.cos(TURN)) * 0.045, k * (n[1] + Math.sin(TURN)) * 0.045, 0] });
    s.add(half(1), half(-1));
    // Along the crack: x runs down its length, y is its width.
    const zig = [[-0.52, 0.0, 0], [-0.34, -0.05, 0.05], [-0.27, 0.07, 0.06], [-0.07, -0.09, 0.12], [0.02, 0.09, 0.16], [0.19, -0.07, 0.09], [0.27, 0.05, 0.06], [0.48, 0.02, 0]];
    const jag = (k) => slab([...zig.map(([x, y, w]) => [x, y - w * k]), ...zig.slice(1, -1).flatMap(([x, y, w], i) => (i === 3 ? [[x - 0.06, y + w * k], [x + 0.03, y + w * k + 0.3 * k ** 0.5], [x + 0.06, y + w * k]] : [[x, y + w * k]])).reverse()], 0.02, 0.004);
    const along = (m, z) => put(m, { p: [n[0] * at, n[1] * at, z], r: [0, 0, TURN * 57.3] });
    s.add(along(solid(part(jag(1.35), '#123a0c', { ao: 0 }), leather({ rough: 0.5 })), 0.53), along(lit(jag(0.9), '#e8f43a', 1.7, 0.2), 0.56), along(lit(jag(0.45), '#fffbd0', 2.6, 0.6), 0.58));
    s.add(put(halo(0.6, { color: '#e4ff5a', power: 0.5 }), { p: [0, -0.1, 0.65] }));
    s.lamp([0, -0.05, 0.9], '#e8ff5a', 1.4, 1);
  },
  opening: (s) => {
    s.look({ drift: [0, 0, 0, 1], keyPower: 3 });
    s.ground({ at: [0, 0], spread: 0.85, planes: 0.3 });
    const lid = (k, reach, low) => sheet((u, v) => {
      const x = (u - 0.5) * 1.9;
      const open = Math.max(0, 1 - (x / 0.86) ** 2) * (k > 0 ? 0.36 : 0.3);
      const y = k * (open + v * reach * Math.max(0.12, 1 - (x / 1.08) ** 2)) - x * 0.06;
      return [x, y, 0.32 * Math.cos(x * 1.3) + 0.22 * Math.sin(Math.min(1, v * 1.4) * Math.PI) * Math.max(0.2, 1 - x * x) - v * 0.24 + low];
    }, 13, 4);
    const [rim, mid, c] = [new THREE.Color('#2f7a10'), new THREE.Color('#f0f45a'), new THREE.Color()];
    const iris = (x, y) => c.lerpColors(mid, rim, THREE.MathUtils.smoothstep(Math.hypot(x, y), 0.12, 0.44));
    s.add(put(group(
      solid(part(lathe([[0.66, -0.3], [0.62, -0.1], [0.46, 0.1], [0.24, 0.2], [0, 0.23]], 22).rotateX(Math.PI / 2), iris, { p: [0, 0, 0], ao: 0, vary: 0.2 }), jewel({ inner: '#c8ff3a', innerPower: 0.7 })),
      put(solid(part(slab([[0, 0.38], [0.055, 0.18], [0.075, 0], [0.055, -0.18], [0, -0.36], [-0.055, -0.18], [-0.075, 0], [-0.055, 0.18]], 0.06, 0.02), '#0c1410', { ao: 0 }), leather()), { p: [0, 0, 0.25] }),
      put(lit(slab([[-0.05, 0.05], [0.05, 0.07], [0.04, -0.05], [-0.04, -0.04]], 0.02, 0.004), '#ffffff', 2), { p: [-0.17, 0.17, 0.27] }),
      solid([part(lid(1, 0.5, 0), '#1f4a1a', { tip: '#7fb84a', vary: 0.22, ao: 0.1 }), part(lid(-1, 0.36, -0.02), '#1a3a1a', { tip: '#5a9440', vary: 0.22, ao: 0.1 })], leather({ rough: 0.45, puff: 0.3 })),
    ), { r: [0, -10, 4], s: 1.02 }));
  },
  thousandStings: (s) => {
    s.look({ drift: [0, 0, 0, 1], keyPower: 3 });
    s.ground({ at: [0, 0], glow: 1.2, spread: 0.6, planes: 0.3 });
    // Every needle is dipped in venom up to its middle.
    const needle = (long) => group(
      solid(part(lathe([[0, 0], [0.05, 0.03], [0.085, 0.18], [0.05, long * 0.6]], 6), '#2f5060', { tip: '#d8ecf0', vary: 0.12, ao: 0 }), steel({ metal: 0.5 })),
      solid(part(lathe([[0.05, long * 0.54], [0.058, long * 0.6], [0, long]], 6), '#2f9a2a', { ...VENOM, tip: '#d0ff7a' }), venom({ inner: '#6aff7a', innerPower: 0.8 })),
    );
    for (let i = 0; i < 12; i++) s.add(put(group(put(needle([0.86, 0.62, 0.78, 0.66][i % 4]), { p: [0, 0.15, 0], r: [i % 2 ? 20 : -6, i * 40, 0] })), { r: [0, 0, i * 30 + 8] }));
    s.add(put(halo(0.45, { color: '#7dff8a', power: 0.9 }), { p: [0, 0, 0.1] }), put(burst({ n: 11, inner: 0.1, outer: 0.32, color: '#c8ffb0', power: 1.8, seed: 2 }), { p: [0, 0, 0.3] }));
    s.lamp([0, 0, 0.4], '#7dff7a', 2, 1);
  },
  fanOfKnives: (s) => {
    s.look({ drift: [0, -0.9, 0, 1], keyPower: 3.4 });
    s.ground({ at: [0, 0.1], glow: 1.05, spread: 0.75, planes: 0.3 });
    const knife = () => group(
      solid([part(blade([[0.9, -0.09, 0.09], [1.14, -0.125, 0.125], [1.4, -0.085, 0.085], [1.66, 0, 0]], 0.1, 0.1), '#767cb8', { tip: '#f4f5ff', ao: 0.05, vary: 0.05 }), part(slab([[-0.1, 0.92], [-0.12, 0.86], [0.12, 0.86], [0.1, 0.92]], 0.14, 0.02), '#4a4478', { tip: '#a8a4dc' })], steel()),
      solid(part(cyl(0.05, 0.042, 0.26, 6), '#3a2450', { p: [0, 0.74, 0], tip: '#8a62a8' }), leather()),
    );
    // Seven, thrown from one hand: every knife draws a thread of light from where they left it.
    for (let i = -3; i <= 3; i++) {
      const out = Math.abs(i) % 2 ? 0 : 0.06;
      s.add(put(group(
        put(knife(), { p: [0, out, 0], r: [0, 18, 0] }),
        band([[0, 0.14, -0.1], [0, 0.4, -0.1], [0, 0.66 + out, -0.1]], { wide: (t) => 0.012 + 0.03 * t, color: '#a9a4ff', power: 1.2, fade: [0.6, 0.05] }),
      ), { p: [0, -0.92, 0.12 - Math.abs(i) * 0.04], r: [0, 0, -i * 14], s: 0.97 }));
    }
  },
  shadowstep: (s) => {
    s.look({ drift: [0, 0, 1.4, 0], keyPower: 3.6 });
    s.ground({ at: [-0.45, 0.2], glow: 1.1, spread: 0.7, planes: 0.4 });
    // The dark opens no wider than an arm needs.
    const lens = (k, w) => Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return [Math.sin(a) ** 1.3 * w * k, Math.cos(a) * 0.98, 0]; });
    s.add(put(group(
      solid(part(slab([...lens(1, 0.3).slice(0, -1), ...lens(-1, 0.3).reverse().slice(0, -1)].map(([x, y]) => [x, y]), 0.02, 0.004), '#0a0316', { ao: 0 }), cloth({ innerPower: 0, tint: 0 })),
      band(lens(1, 0.33), { wide: (t) => 0.02 + 0.07 * Math.sin(Math.PI * t), color: '#9a6cff', power: 1.7, soft: 0.8, fade: [0.05, 0.05] }),
      band(lens(-1, 0.33), { wide: (t) => 0.02 + 0.07 * Math.sin(Math.PI * t), color: '#9a6cff', power: 1.7, soft: 0.8, fade: [0.05, 0.05] }),
    ), { p: [-0.52, 0.08, -0.35], r: [0, 10, 8] }));
    const [night, sleeve, c] = [new THREE.Color('#05010c'), new THREE.Color('#5a68b0'), new THREE.Color()];
    const fist = [
      solid(hand('#3a2c54', { left: true, curl: [0.96, 1, 1, 1], thumb: 0.05, spread: 0, fat: 1.2, cuff: 0.3 }), leather({ rough: 0.5 })),
      solid([part(strap(0.19, 0.16, 0.64, { flare: 0.86, lip: 0.05 }), (x, y) => c.lerpColors(night, sleeve, THREE.MathUtils.smoothstep(y, 0.22, 0.5)), { p: [0, -0.8, 0], ao: 0 })], cloth()),
      solid([part(strap(0.17, 0.145, 0.11, { lip: 0.035 }), '#8a6a34', { p: [0, -0.2, 0], tip: '#ecc880' })], gold()),
    ];
    const knife = group(
      solid(part(blade([[0.3, -0.13, 0.13], [0.62, -0.16, 0.14], [0.94, -0.12, 0.09], [1.24, 0, 0.03]], 0.12, 0.3), '#7a78b8', { tip: '#f4f0ff', ao: 0.05, vary: 0.05 }), steel()),
      solid([part(slab([[-0.27, 0.34], [-0.31, 0.22], [0.31, 0.22], [0.27, 0.34]], 0.2, 0.04), '#8a6a34', { tip: '#ecc880' }), part(lathe([[0.02, -0.44], [0.1, -0.4], [0.12, -0.33], [0.06, -0.27]], 8), '#8a6a34', { tip: '#ecc880' })], gold()),
      solid(part(cyl(0.07, 0.07, 0.56, 8), '#5a2f7c', { tip: '#9a62b8' }), leather()),
    );
    s.add(put(group(put(group(...fist, put(knife, { p: [0, 0.5, 0.1], r: [0, 0, -66] })), { r: [0, 0, -90] })), { p: [-0.17, 0.34, 0.1], r: [0, -30, 0], s: 0.96 }));
    s.add(put(smoke([[-0.92, -0.6, 0.34], [-0.5, -0.78, 0.36, 0.05], [-0.08, -0.86, 0.26], [0.24, -1.0, 0.2]], ['#150a30', '#2a1a5c', '#4f36a0', '#8a68dc'], { seed: 4, fray: 0.14 }), { p: [0, 0, 0.0] }));
    s.lamp([-0.5, 0.2, 0.3], '#9a6cff', 2.5, 0.8);
  },
  keenEdge: (s) => {
    s.look({ drift: [0, 0, -0.9, 0], keyPower: 3.6 });
    s.ground({ at: [0, 0.1], spread: 0.8, planes: 0.3 });
    // A knife with one edge, and that edge ground to a line of light.
    const rows = [[0.08, -0.17, 0.15], [0.36, -0.18, 0.21], [0.66, -0.18, 0.23], [0.94, -0.17, 0.2], [1.18, -0.14, 0.11], [1.42, -0.1, -0.08]];
    const [dull, ground, c] = [new THREE.Color('#5a50a0'), new THREE.Color('#f4eeff'), new THREE.Color()];
    const side = (y) => { const i = Math.max(1, rows.findIndex(([h]) => h >= y - 1e-6)); const [[y0, , a], [y1, , b]] = [rows[i - 1], rows[i]]; return a + ((b - a) * (y - y0)) / (y1 - y0); };
    const line = [...rows.map(([y, , r]) => [r + 0.012, y]), ...rows.map(([y, , r]) => [r - 0.03, y]).reverse()];
    s.add(put(group(put(group(
      solid(part(blade(rows, 0.15, 0.28), (x, y) => c.lerpColors(dull, ground, THREE.MathUtils.smoothstep(x, side(y) - 0.17, side(y) - 0.09)), { vary: 0.05, ao: 0.05 }), steel({ rough: 0.3 })),
      lit(slab(line, 0.03, 0.004), '#efe4ff', 1.7, 0.4),
      // Light runs along it and is brightest where it would touch first.
      band(rows.map(([y, , r]) => [r - 0.004, y, 0.1]), { wide: (t) => 0.012 + 0.062 * Math.sin(Math.PI * t) ** 3, color: '#ecd8ff', power: 2.4, fade: [0.2, 0.2] }),
      solid([part(slab([[-0.27, 0.12], [-0.33, 0.04], [-0.27, -0.05], [0.27, -0.05], [0.36, 0.06], [0.42, 0.2], [0.3, 0.14]], 0.22, 0.045), '#8a6a34', { tip: '#ecc880' }), part(lathe([[0.02, -0.66], [0.1, -0.6], [0.125, -0.52], [0.09, -0.45], [0.05, -0.43]], 7), '#8a6a34', { tip: '#ecc880' })], gold()),
      solid([part(cyl(0.085, 0.075, 0.4, 8), '#3a1f5c', { p: [0, -0.24, 0] }), ...wrap(0.086, -0.43, -0.06, 4, '#7a4fa8', 0.036)], leather()),
    ), { r: [0, -14, 0] })), { p: [0.24, -0.34, 0.1], r: [0, 0, 38], s: 1.1 }));
    s.add(put(halo(0.5, { color: '#dcb8f2', power: 0.9 }), { p: [-0.1, 0.48, 0.4] }));
  },
  smokeVeil: (s) => {
    s.look({ drift: [0, 0, 0, 2], keyPower: 2.8 });
    s.ground({ at: [0, 0.15], glow: 1.1, spread: 0.7, planes: 0.3 });
    const dim = ['#1c1840', '#2f2a5c', '#4a4480', '#6f68a4'];
    const pale = ['#262048', '#4a4278', '#7d76b0', '#c0baea'];
    s.add(put(smoke([[-0.7, 0.3, 0.32], [-0.5, 0.66, 0.24], [0.72, 0.36, 0.34], [0.5, 0.74, 0.2], [-0.8, -0.2, 0.36], [0.84, -0.16, 0.36]], dim, { seed: 5, fray: 0.3 }), { p: [0, 0, -0.5] }));
    // A hood with nobody in it but two eyes; below the shoulders there is only smoke.
    const rim = [[0, 0.5], [0.16, 0.36], [0.27, 0.12], [0.26, -0.14], [0.14, -0.36], [0, -0.44], [-0.14, -0.36], [-0.26, -0.14], [-0.27, 0.12], [-0.16, 0.36]];
    const ring = (y, w, d, z = 0) => oval(w, d, 14, 1).map(([x, , v]) => [x, y, v + z]);
    s.add(put(group(
      solid([
        part(loft([ring(-0.9, 0.85, 0.4), ring(-0.5, 0.66, 0.38), ring(-0.3, 0.44, 0.36), ring(-0.1, 0.45, 0.4), ring(0.2, 0.46, 0.42), ring(0.46, 0.36, 0.38, -0.04), ring(0.68, 0.2, 0.24, -0.1), ring(0.84, 0.05, 0.07, -0.16)]), '#2a2450', { tip: '#8a80b8', vary: 0.1, ao: 0.1 }),
        part(tube([...rim].map(([x, y]) => [x, y, 0.42 - Math.max(0, y - 0.1) * 0.24 - x * x * 0.9]), 0.075, { closed: true, steps: 30, sides: 7 }), '#4a4278', { tip: '#c4bce8', ao: 0 }),
      ], cloth()),
      solid(part(slab(rim.map(([x, y]) => [x * 0.98, y * 0.98]), 0.04, 0.01), '#0a0616', { p: [0, 0.02, 0.44], r: [-0.1, 0, 0], ao: 0 }), cloth({ innerPower: 0, tint: 0 })),
      ...[-1, 1].map((k) => put(lit(slab([[-0.09, 0.055], [0.03, 0.02], [0.09, -0.03], [0.03, -0.045], [-0.07, -0.02]].map(([x, y]) => [-k * x, y]), 0.03, 0.006), '#e4d8ff', 2.4, 0.5), { p: [k * 0.115, 0.06, 0.49], s: 1.15 })),
    ), { p: [0, 0.12, 0], r: [2, -12, 0], s: 1.04 }));
    s.add(put(smoke([[-0.5, -0.36, 0.26], [-0.78, -0.5, 0.3, 0.05], [-0.22, -0.56, 0.28, 0.12], [0.16, -0.46, 0.24, 0.08], [0.46, -0.3, 0.22], [0.76, -0.46, 0.32, 0.04], [0.42, -0.62, 0.28, 0.14], [-0.52, -0.84, 0.34, 0.2], [0.02, -0.88, 0.36, 0.24], [0.62, -0.9, 0.36, 0.2], [-0.95, -0.9, 0.3, 0.14], [1.0, -0.84, 0.28, 0.14]], pale, { seed: 11, fray: 0.3 }), { p: [0, 0, 0.6], s: 0.95 }));
  },
  afterimage: (s) => {
    s.look({ drift: [0, 0, 1.4, 0], keyPower: 3 });
    s.ground({ at: [0.1, 0.1], spread: 0.85, planes: 0.3 });
    // A mask, and where it was a moment ago, and a moment before that.
    const width = (y) => { const rows = [[-0.8, 0.06], [-0.74, 0.17], [-0.5, 0.29], [-0.14, 0.41], [0.2, 0.46], [0.48, 0.42], [0.66, 0.31], [0.76, 0.17], [0.8, 0.05]]; const i = Math.min(rows.length - 1, Math.max(1, rows.findIndex(([h]) => h >= y))); const [[y0, a], [y1, b]] = [rows[i - 1], rows[i]]; return a + ((b - a) * (y - y0)) / (y1 - y0); };
    const bump = (x, w) => Math.exp(-((x / w) ** 2));
    /** Height of the mask at a point of its front: round, with a nose and brows. */
    const high = (x, y) => 0.34 * Math.sqrt(Math.max(0, 1 - (x / width(y)) ** 2)) + 0.2 * bump(x, 0.07) * bump(y + 0.16, y > -0.16 ? 0.24 : 0.07) + 0.07 * bump(y - 0.24 - Math.abs(x) * 0.35, 0.08);
    const both = (make) => [-1, 1].map(make);
    const shell = (low, tip) => part(sheet((u, v) => { const y = -0.8 + 1.6 * v; const x = width(y) * Math.sin((u - 0.5) * Math.PI); return [x, y, high(x, y)]; }, 14, 20), low, { tip, vary: 0.05, ao: 0.1 });
    /** A slanted slit that lies on the mask; `k`: which side, `m`: how much of it. */
    const slit = (k, m, up) => sheet((u, v) => { const a = 0.5 + (u - 0.5) * m; const x = 0.09 + 0.25 * a; const y = 0.05 + 0.1 * a + (v - 0.45) * 0.17 * m * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, u))) ** 0.7; return [k * x, y, high(x, y) + up]; }, 7, 2);
    const mouth = (up) => sheet((u, v) => { const x = (u - 0.5) * 0.26; const y = -0.48 + (v - 0.5) * 0.05 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, u))) + 0.5 * x * x; return [x, y, high(x, y) + up]; }, 6, 1);
    const cuts = () => [...both((k) => part(slit(k, 1, 0.012), '#120824', { ao: 0 })), part(mouth(0.012), '#120824', { ao: 0 })];
    const echo = (low, tip, clear) => group(solid(shell(low, tip), glass({ inner: '#a884ff', innerPower: 0.35, clear, sky: 0.3 })), solid(cuts(), glass({ innerPower: 0, clear: 0.6, sky: 0 })));
    s.add(put(echo('#1f1058', '#4a2fa0', 0.3), { p: [-0.6, 0.03, -0.6], r: [0, 16, 8], s: 0.9 }), put(echo('#33207c', '#6f52cc', 0.5), { p: [-0.22, 0.02, -0.2], r: [0, 16, 3], s: 0.98 }));
    s.add(put(group(solid(shell('#7f6cb4', '#f4ecff'), bone({ rough: 0.45, inner: '#b99cf5', innerPower: 0.25 })), solid(cuts(), leather({ inner: '#000000' })), ...both((k) => lit(slit(k, 0.55, 0.03), '#c8a8ff', 2, 0.4))), { p: [0.27, 0, 0.3], r: [0, 18, -4], s: 1.08 }));
  },
  moonless: (s) => {
    s.look({ drift: [0, 0, 0, 1], keyPower: 1.6, edge: 0.3 });
    s.ground({ at: [0, 0], glow: 1.05, spread: 0.6, planes: 0.3 });
    // The moon is there, but it gives no light. Five cuts fly off around it.
    s.add(put(halo(0.8, { color: '#7f86ff', power: 1 }), { p: [0, 0, -0.5] }), put(lit(slab(oval(0.46, 0.46, 40, 1).map(([x, , y]) => [x, y]), 0.02, 0.004), '#9aa0ff', 1.8, 0.3), { p: [0.015, -0.02, -0.44] }));
    s.add(solid(part(rough(ico(0.43, 3), 0.012, 4), '#0d0722', { tip: '#2c2258', vary: 0.12, ao: 0 }), stone({ tint: 0.5, bump: 1.4 })));
    for (let i = 0; i < 5; i++) {
      const at = (r, a) => { const w = (i * 72 + a) / 57.3; return [Math.cos(w) * r, Math.sin(w) * r, 0.5]; };
      s.add(slash([at(1.12, 0), at(0.92, 28), at(0.72, 58), at(0.52, 96)], { wide: 0.17, flip: true, color: '#d8d8ff', dark: '#4038b8', power: 2.1, tear: 0.6, seed: i + 2 }));
    }
  },
};
