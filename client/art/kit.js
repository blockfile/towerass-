/**
 * Surfaces and placing for pictures. The shapes come from the game: ../src/three/kit.js and ../src/three/forge/shapes.js.
 *
 *   solid([part(shape, colour, { p, r, s }), ...], steel())   one object of one material; `parts` bake into one mesh
 *   group(a, b, ...)                                          several of them together
 *
 * Shapes point along +Y and face +Z, like everything in the game.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lit } from './light.js';
import { grain, loft, mirrored, oval, part, slab } from '../src/three/forge/shapes.js';

export { box, cone, cyl, dodeca, glowMaterial, ico, octa, plate, rough, seeded, taper, torus } from '../src/three/kit.js';
export { blade, bowl, chain, cut, gem, lathe, loft, mirrored, oval, part, resetGrain, sheet, slab, strap, tube, wrap } from '../src/three/forge/shapes.js';

export function solid(parts, material) {
  const m = new THREE.Mesh(mergeGeometries([parts].flat(3)), material);
  m.castShadow = !material.transparent;
  m.receiveShadow = true;
  // Glass has a layer of its own: light inside it still glows.
  if (material.transparent) m.layers.set(2);
  return m;
}
export const group = (...objects) => new THREE.Group().add(...objects.flat());
/** Place an object: position, rotation in degrees, scale. */
export function put(o, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  o.position.set(...p);
  o.rotation.set(...r.map(THREE.MathUtils.degToRad));
  o.scale.setScalar(s);
  return o;
}
/** A long thing on the diagonal: its top to the upper right (or left), turned about its own length so that it shows a side. */
export function diagonal(o, { lean = -45, roll = 25, tilt = 0 } = {}) {
  return put(group(put(o, { r: [0, roll, 0] })), { r: [tilt, 0, lean] });
}
/**
 * Broken ground lying flat, its top at y = 0: a middle stone and rings of blocks around it, as [outer radius, number of blocks].
 * Seen in a square it wants to be tipped up by 30 to 40 degrees. Light laid under it shines through the gaps.
 */
export function paving(rings, colors, { gap = 0.03, deep = 0.16, lift = 0.04, vary = 0.14, tip, rand = grain } = {}) {
  const spot = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
  const row = ([r, n], last) => Array.from({ length: n }, (_, i) => ({ a: ((i + (rand() - 0.5) * 0.5) / n) * Math.PI * 2, r: r * (1 + (rand() - 0.5) * (last ? 0.12 : 0.2)) }));
  const rows = rings.map((r, i) => row(r, i === rings.length - 1));
  const between = (list, from, to) => list.filter((c) => { const d = (c.a - from + Math.PI * 4) % (Math.PI * 2); return d > 0.02 && d < ((to - from + Math.PI * 4) % (Math.PI * 2)) - 0.02; }).sort((a, b) => ((a.a - from + Math.PI * 4) % (Math.PI * 2)) - ((b.a - from + Math.PI * 4) % (Math.PI * 2)));
  /** Where a ring of corners is crossed in the direction `a`. */
  const edge = (list, a) => { const d = (c) => Math.abs(((c.a - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); const [p, q] = [...list].sort((x, y) => d(x) - d(y)); return (p.r * d(q) + q.r * d(p)) / (d(p) + d(q)); };
  const blocks = [rows[0].map((c) => spot(c.r, c.a))];
  for (let k = 1; k < rows.length; k++) rows[k].forEach((c, i) => {
    const next = rows[k][(i + 1) % rows[k].length];
    blocks.push([spot(c.r, c.a), spot(next.r, next.a), spot(edge(rows[k - 1], next.a), next.a), ...between(rows[k - 1], c.a, next.a).reverse().map((p) => spot(p.r, p.a)), spot(edge(rows[k - 1], c.a), c.a)]);
  });
  return blocks.map((b, i) => {
    const [mx, mz] = [0, 1].map((k) => b.reduce((sum, p) => sum + p[k], 0) / b.length);
    const size = Math.max(...b.map(([x, z]) => Math.hypot(x - mx, z - mz)));
    const [up, tx, tz] = [(rand() - 0.5) * 2 * lift, (rand() - 0.5) * lift * 2, (rand() - 0.5) * lift * 2];
    const layer = (k, y) => b.map(([x, z]) => [mx + (x - mx) * k, y + up + (x - mx) * tx + (z - mz) * tz, mz + (z - mz) * k]);
    const k = 1 - gap / size;
    return part(loft([layer(k, -deep), layer(k, -0.03), layer(k - 0.035 / size, 0)]), colors[i % colors.length], { vary, tip, ao: 0.3 });
  });
}

/**
 * An open right hand, its palm to the viewer, fingers along +Y, thumb at +X, wrist at the origin, about 1 long. Turn it by 180 degrees
 * to see the back with its knuckles. Returns parts, and in `bones` where everything is: [finger 0..3 or 'thumb', joint, matrix, length,
 * half width], for wraps, plates and rings.
 *   curl    how far each finger closes, 0 straight to 1 a fist: a number or [first, middle, ring, little]
 *   thumb   0 laid against the palm to 1 spread;   spread  how far the fingers fan out;   left  mirrors it (bones stay right)
 *   fat     1 for skin, about 1.2 for gloves;      cuff    length of the forearm below the wrist
 */
export function hand(color, { curl = 0.2, thumb = 0.6, spread = 0.4, left = false, fat = 1, cuff = 0.3, vary = 0.035 } = {}) {
  const out = [];
  const bones = [];
  const step = (m, [x, y, z], [rx, ry, rz]) => m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  const at = new THREE.Vector3();
  const add = (rings, o) => out.push(part(loft(rings), color, { vary, ao: 0, ...o }));
  const ring = (m, y, w, d) => oval(w, d).map(([x, , z]) => at.set(x, y, z).applyMatrix4(m).toArray());
  /** A finger of three bones: a little thicker at its joints, soft at the tip. Every bone starts bent by `bend`. */
  const finger = (name, start, lengths, w, bend) => {
    let m = start;
    const rings = [ring(m, -0.05, w * 0.95, w * 0.9)];
    lengths.forEach((l, k) => {
      const [a, b] = [w * (1 - k * 0.09), w * (1 - (k + 1) * 0.09)];
      bones.push([name, k, m, l, (a + b) / 2]);
      if (k) {
        // The skin of a joint sits halfway between the two bones.
        const half = step(m, [0, 0, 0], [-bend[k] / 2, 0, 0]);
        rings.push(ring(half, 0, a * 1.07, a * 1.04));
      }
      rings.push(ring(m, l * 0.3, a * 0.98, a * 0.95), ring(m, l * 0.72, b * 0.98, b * 0.93));
      if (k === lengths.length - 1) rings.push(ring(m, l * 0.93, b * 0.76, b * 0.7), ring(m, l * 1.04, b * 0.34, b * 0.3));
      else m = step(m, [0, l, 0], [bend[k + 1], 0, 0]);
    });
    add(rings);
  };
  const f = fat;
  const body = (rows) => rows.map(([y, x, w, d, z = 0]) => oval(w * f, d * f, 10).map(([u, , v]) => [u + x * f, y, v + z]));
  if (cuff) add(body([[-cuff, 0, 0.125, 0.095], [0.02, 0, 0.115, 0.08]]));
  add(body([[-0.02, 0, 0.115, 0.08], [0.09, 0.005, 0.155, 0.088], [0.24, 0.006, 0.205, 0.085], [0.36, 0.002, 0.212, 0.076, -0.006], [0.43, 0, 0.2, 0.062, -0.012], [0.47, 0, 0.17, 0.04, -0.012]]));
  // Balls of thumb and little finger, and the pads under the fingers: they leave a hollow in the palm.
  const pad = (x, y, z, sx, sy, sz, r = 0) => out.push(part(new THREE.IcosahedronGeometry(1, 1), color, { p: [x * f, y, z * f], s: [sx * f, sy, sz * f], r: [0, 0, r], vary, ao: 0 }));
  pad(0.1, 0.17, 0.04, 0.09, 0.16, 0.062, 0.35);
  pad(-0.12, 0.18, 0.035, 0.075, 0.17, 0.056, -0.08);
  pad(0, 0.38, 0.028, 0.2, 0.075, 0.05);
  const curls = Array.isArray(curl) ? curl : [curl, curl, curl, curl];
  [[0.153, 0.42, 0.95, 0.059], [0.052, 0.45, 1.05, 0.061], [-0.05, 0.44, 0.98, 0.059], [-0.15, 0.4, 0.78, 0.053]].forEach(([x, y, l, w], i) => {
    const c = curls[i] * 1.5;
    pad(x, y - 0.03, -0.042, 0.052, 0.07, 0.036);
    finger(i, step(new THREE.Matrix4(), [x * f, y, -0.004], [c * 0.75, 0, -(x / 0.15) * spread * 0.32]), [0.21 * l, 0.15 * l, 0.12 * l], w * f, [0, c, c * 0.85]);
  });
  finger('thumb', step(new THREE.Matrix4(), [0.11 * f, 0.09, 0.045 * f], [0.32, 0.6, -0.42 - thumb * 0.62]), [0.2, 0.15, 0.13], 0.063 * f, [0, 0.16, 0.24]);
  const parts = left ? mirrored(out) : out;
  parts.bones = bones;
  return parts;
}

/** Reflection of a window: two slanted bars of light to lay on glass or a pearl. Give it to `put`. */
export const glint = (w, h, color = '#ffffff', power = 1.6) => group([[0, 1], [0.95, 0.45]].map(([x, k]) => put(lit(slab([[-w * 0.5 * k - w * 0.2, -h * 0.5], [w * 0.5 * k - w * 0.2, -h * 0.5], [w * 0.5 * k + w * 0.2, h * 0.5], [-w * 0.5 * k + w * 0.2, h * 0.5]], 0.01, 0.002), color, power), { p: [x * w, 0, 0] })));

// ------------------------------------------------------------------ surfaces

const SKIN = /* glsl */ `
  varying vec3 vOwn; varying vec3 vSoft;
  uniform vec3 uGrain; uniform vec4 uSkin; uniform vec4 uInner; uniform vec2 uClear;
  float h3(vec3 p) { p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1)), f.x), f.y), f.z);
  }
  float grit(vec3 p) { return n3(p) * .55 + n3(p * 2.3 + 7.) * .3 + n3(p * 5.1 + 3.) * .15; }
`;

/**
 * Painted surface. grain: how often the texture repeats across, along and through; tint: how much it stains the colour,
 * bump: how much it dents the light, puff: how round each facet looks (0 flat, 1 a pillow);
 * inner: light coming out of the material towards its edges (ice, wax, bone); clear: opacity seen from the front, for glass.
 */
export function surface({ rough = 0.8, metal = 0, grain = [4, 4, 4], tint = 0.2, bump = 0.3, puff = 0.4, warm = 0.3, inner = null, innerPower = 1, innerEdge = 2, clear = 1, sky = 1, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness: rough, metalness: metal, envMapIntensity: sky, ...(clear < 1 && { transparent: true, depthWrite: false }), ...o });
  const c = new THREE.Color(inner ?? '#000');
  const uniforms = { uGrain: { value: new THREE.Vector3(...grain) }, uSkin: { value: new THREE.Vector4(tint, bump, puff, warm) }, uInner: { value: new THREE.Vector4(c.r * innerPower, c.g * innerPower, c.b * innerPower, innerEdge) }, uClear: { value: new THREE.Vector2(clear, 0) } };
  m.customProgramCacheKey = () => 'painted';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOwn; varying vec3 vSoft;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position * length(modelMatrix[1].xyz); vSoft = normalMatrix * normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${SKIN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dent = grit(vOwn * uGrain);
        diffuseColor.rgb *= 1. + uSkin.x * (dent - .5) * 3.2;
        diffuseColor.rgb *= 1. + uSkin.x * uSkin.w * (n3(vOwn * 1.7 + 4.) - .5) * vec3(1.6, 0., -1.6);`)
      .replace('#include <normal_fragment_maps>', `
        normal = normalize(mix(normal, normalize(vSoft) * faceDirection, uSkin.z));
        // The side away from the light sinks into plum, whatever the material.
        diffuseColor.rgb *= mix(vec3(.24, .13, .34), vec3(1.1), smoothstep(-.3, .62, dot(normal, vec3(-.52, .62, .59))));
        vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1);
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(dent) * r1 + dFdy(dent) * r2) * uSkin.y * .12);`)
      .replace('#include <emissivemap_fragment>', `
        float graze = 1. - saturate(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance += uInner.rgb * diffuseColor.rgb * (.25 + pow(graze, uInner.w) * 1.6);
        diffuseColor.a *= mix(uClear.x, 1., pow(graze, 1.6));`);
  };
  return m;
}
export const steel = (o) => surface({ rough: 0.36, metal: 0.8, sky: 1.3, grain: [9, 2.2, 9], tint: 0.16, bump: 0.25, puff: 0.4, ...o });
export const gold = (o) => surface({ rough: 0.33, metal: 0.82, sky: 1.2, grain: [5, 5, 5], tint: 0.14, bump: 0.2, puff: 0.5, warm: 0.6, ...o });
export const bone = (o) => surface({ rough: 0.62, grain: [7, 2.4, 7], tint: 0.24, bump: 0.5, puff: 0.6, inner: '#ff9a5c', innerPower: 0.16, warm: 0.8, ...o });
export const bark = (o) => surface({ rough: 0.95, grain: [11, 1.6, 11], tint: 0.42, bump: 1.4, puff: 0.35, ...o });
export const wood = (o) => surface({ rough: 0.68, grain: [14, 1.3, 14], tint: 0.26, bump: 0.35, puff: 0.45, ...o });
export const stone = (o) => surface({ rough: 0.92, grain: [5, 5, 5], tint: 0.28, bump: 0.9, puff: 0.3, ...o });
export const leather = (o) => surface({ rough: 0.6, grain: [6, 6, 6], tint: 0.26, bump: 0.5, puff: 0.6, warm: 0.6, ...o });
export const cloth = (o) => surface({ rough: 1, grain: [3, 9, 3], tint: 0.2, bump: 0.4, puff: 0.6, inner: '#ffffff', innerPower: 0.08, ...o });
export const fur = (o) => surface({ rough: 1, grain: [16, 4, 16], tint: 0.34, bump: 1.6, puff: 0.7, inner: '#ffffff', innerPower: 0.12, ...o });
export const moss = (o) => surface({ rough: 1, grain: [13, 13, 13], tint: 0.45, bump: 1.6, puff: 0.7, inner: '#d8ff7a', innerPower: 0.18, ...o });
export const coral = (o) => surface({ rough: 0.7, grain: [12, 12, 12], tint: 0.24, bump: 0.8, puff: 0.6, inner: '#ff8a7a', innerPower: 0.22, ...o });
export const ice = (o) => surface({ rough: 0.16, metal: 0.05, grain: [3, 1.6, 3], tint: 0.24, bump: 0.35, puff: 0.2, sky: 0.5, inner: '#a8e8ff', innerPower: 1.5, innerEdge: 1.4, ...o });
export const jewel = (o) => surface({ rough: 0.1, metal: 0.1, grain: [2, 2, 2], tint: 0.2, bump: 0, puff: 0.1, inner: '#ffffff', innerPower: 0.8, innerEdge: 0.6, ...o });
export const glass = (o) => surface({ rough: 0.08, metal: 0, grain: [2, 2, 2], tint: 0.1, bump: 0.1, puff: 0.6, inner: '#ffffff', innerPower: 0.2, clear: 0.06, side: THREE.FrontSide, ...o });
export const skin = (o) => surface({ rough: 0.6, grain: [3, 3, 3], tint: 0.12, bump: 0.15, puff: 0.65, inner: '#ff6a4a', innerPower: 0.2, warm: 0.6, ...o });