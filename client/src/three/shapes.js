/** Shapes that the primitives in kit.js cannot make: for enemies and for the painted pictures (../../art). */
import * as THREE from 'three';

const V = (p) => (p.isVector3 ? p : new THREE.Vector3(...p));

/** A geometry from corners, without the triangles that have no area and so no direction. */
export function mesh(v) {
  const out = [];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < v.length; i += 9) {
    a.fromArray(v, i); b.fromArray(v, i + 3); c.fromArray(v, i + 6);
    if (b.clone().sub(a).cross(c.clone().sub(a)).length() > 1e-7) out.push(...v.slice(i, i + 9));
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
}

/** Flat outline with thickness and a cut edge. */
export function slab(points, depth = 0.08, bevel = 0.02) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: Math.max(depth - bevel * 2, 0.001), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 });
  return g.translate(0, 0, -depth / 2 + bevel);
}
/** Branch, horn, rope, strand: a tube through points. `radius` is a number or (0..1) => number; `squash` flattens it. */
export function tube(points, radius, { sides = 6, steps = 12, closed = false, squash = 1, twist = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(V), closed);
  const { normals, binormals } = curve.computeFrenetFrames(steps, closed);
  const rings = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const c = curve.getPointAt(closed && i === steps ? 0 : t);
    const k = closed && i === steps ? 0 : i;
    const r = typeof radius === 'function' ? radius(t) : radius;
    return Array.from({ length: sides }, (_, s) => {
      const a = (s / sides) * Math.PI * 2 + twist * t;
      return c.clone().addScaledVector(normals[k], Math.cos(a) * r).addScaledVector(binormals[k], Math.sin(a) * r * squash).toArray();
    });
  });
  const v = [];
  for (let i = 0; i < steps; i++) for (let s = 0; s < sides; s++) {
    const n = (s + 1) % sides;
    v.push(...rings[i][s], ...rings[i][n], ...rings[i + 1][n], ...rings[i][s], ...rings[i + 1][n], ...rings[i + 1][s]);
  }
  if (!closed) for (let s = 1; s < sides - 1; s++) {
    v.push(...rings[0][0], ...rings[0][s + 1], ...rings[0][s]);
    v.push(...rings[steps][0], ...rings[steps][s], ...rings[steps][s + 1]);
  }
  return mesh(v);
}
/** Cloth, leaves, wings, pages: (u, v) => [x, y, z] with u and v from 0 to 1. */
export function sheet(at, across = 6, along = 8) {
  const v = [];
  for (let i = 0; i < across; i++) for (let j = 0; j < along; j++) {
    const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => at(x / across, y / along));
    v.push(...((i + j) % 2 ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...b, ...d, ...b, ...c, ...d]));
  }
  return mesh(v);
}

/** Skin over closed outlines of equal length, one after the other; `caps` closes the ends. Limbs, gourds, hulls. */
export function loft(rings, caps = true) {
  const n = rings[0].length;
  const middle = (ring) => ring.reduce((sum, p) => sum.add(new THREE.Vector3(...p)), new THREE.Vector3()).divideScalar(n);
  const [o, a, b] = [middle(rings[0]), ...rings[0].slice(0, 2).map((p) => new THREE.Vector3(...p))];
  // Outlines may run either way round: the skin has to face outwards.
  if (a.sub(o).cross(b.sub(o)).dot(middle(rings.at(-1)).sub(o)) < 0) rings = rings.map((r) => [...r].reverse());
  const v = [];
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]];
    v.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  if (caps) for (let k = 1; k < n - 1; k++) {
    v.push(...rings[0][0], ...rings[0][k + 1], ...rings[0][k]);
    v.push(...rings.at(-1)[0], ...rings.at(-1)[k], ...rings.at(-1)[k + 1]);
  }
  return mesh(v);
}
