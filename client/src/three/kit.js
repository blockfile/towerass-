/**
 * Geometry kit: everything in the game is assembled from these faceted primitives.
 * Parts are baked into one vertex-coloured geometry per joint, so a whole character is about a dozen draw calls.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tmp = new THREE.Color();
let grain = 1;
/** Deterministic per-facet noise, so the same model always looks the same. */
const nextGrain = () => {
  grain = (grain * 16807) % 2147483647;
  return grain / 2147483647;
};

/** Seeded random for scene layout. */
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Place and colour a primitive. `color` is a CSS colour or (x, y, z) => THREE.Color.
 * `vary` is per-facet brightness noise; `ao` darkens the lower part, as if light came from above.
 */
export function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], vary = 0.09, ao = 0.22 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name);
  const scale = typeof s === 'number' ? [s, s, s] : s;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  const pos = g.attributes.position;
  const height = pos.count ? new Float32Array(pos.count) : [];
  for (let i = 0; i < pos.count; i++) height[i] = (pos.getY(i) - min.y) / (max.y - min.y || 1);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...scale)));
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 3) {
    const noise = 1 + (nextGrain() - 0.5) * 2 * vary;
    for (let v = i; v < i + 3; v++) {
      const c = typeof color === 'function' ? color(pos.getX(v), pos.getY(v), pos.getZ(v)) : tmp.set(color);
      const k = noise * (1 - ao * (1 - height[v]));
      colors[v * 3] = c.r * k;
      colors[v * 3 + 1] = c.g * k;
      colors[v * 3 + 2] = c.b * k;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export function bake(parts) {
  const g = mergeGeometries(parts.flat());
  g.computeVertexNormals();
  return g;
}

// ---- primitives (all centred unless noted)
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const ico = (r, detail = 0) => new THREE.IcosahedronGeometry(r, detail);
export const dodeca = (r) => new THREE.DodecahedronGeometry(r, 0);
export const octa = (r) => new THREE.OctahedronGeometry(r, 0);
export const cyl = (top, bottom, h, seg = 6) => new THREE.CylinderGeometry(top, bottom, h, seg);
export const cone = (r, h, seg = 5) => new THREE.ConeGeometry(r, h, seg);
export const torus = (r, tube, seg = 10, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, 4, seg, arc);

/** Box whose top and bottom differ in width and depth. */
export function taper(topW, bottomW, h, topD, bottomD, shiftZ = 0) {
  const g = new THREE.BoxGeometry(1, h, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const top = pos.getY(i) > 0;
    pos.setX(i, pos.getX(i) * (top ? topW : bottomW));
    pos.setZ(i, pos.getZ(i) * (top ? topD : bottomD) + (top ? shiftZ : 0));
  }
  return g;
}

/** Push vertices around so a primitive reads as rock or foliage. Shared corners move together. */
export function rough(geo, amount, seed = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.attributes.position;
  const rand = seeded(seed);
  const seen = new Map();
  for (let i = 0; i < pos.count; i++) {
    // + 0 turns -0 into 0, so both sides of a cylinder's seam get the same key.
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((n) => Math.round(n * 1000) + 0).join();
    if (!seen.has(key)) seen.set(key, [(rand() - 0.5) * 2 * amount, (rand() - 0.5) * 2 * amount, (rand() - 0.5) * 2 * amount]);
    const [x, y, z] = seen.get(key);
    pos.setXYZ(i, pos.getX(i) + x, pos.getY(i) + y, pos.getZ(i) + z);
  }
  return g;
}

/** Flat polygon with thickness, drawn in XY. */
export function plate(points, depth = 0.04) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

// ---- materials
export const solidMaterial = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.78, metalness: 0.08, ...o });

/** Unlit colour pushed past 1 so the bloom pass picks it up. */
export function glowMaterial(color, power = 2.2, o = {}) {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
  m.color.set(color).multiplyScalar(power);
  return m;
}

export function joint(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function attach(parent, parts, material) {
  const m = new THREE.Mesh(Array.isArray(parts) ? bake(parts) : parts, material);
  m.castShadow = true;
  parent.add(m);
  return m;
}
/** Small unlit shape. */
export function lightbit(parent, geo, material, p = [0, 0, 0], r = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...p);
  m.rotation.set(...r);
  parent.add(m);
  return m;
}

export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [].concat(o.material ?? [])) m.dispose();
  });
}

export const { damp, lerp, clamp, smoothstep } = THREE.MathUtils;
export const ease = (t) => t * t * (3 - 2 * t);
