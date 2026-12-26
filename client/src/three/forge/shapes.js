/**
 * Shapes for equipment, shared by the painter (client/art) and the weapons in the heroes' hands.
 * They point along +Y and face +Z. In the hand they are made of fewer triangles: see `setDetail`.
 */
import * as THREE from 'three';
import { part as plainPart, seeded } from '../kit.js';

/** 1 for a picture. In the hand curves get this share of their corners, and cut edges and cords are left out. */
let level = 1;
export const setDetail = (k) => (level = k);
export const isPicture = () => level === 1;
/** How many corners or steps something round gets. */
export const count = (n, least = 3) => (level === 1 ? n : Math.max(Math.min(n, least), Math.round(n * level)));

export const V = (p) => (p.isVector3 ? p : new THREE.Vector3(...p));
export let grain = seeded(1);
export const resetGrain = (seed) => (grain = seeded(seed));

/** Normals averaged where corners meet. The surface shader leans towards them, so light runs over a facet instead of filling it. */
export function softNormals(g) {
  g.computeVertexNormals();
  const pos = g.attributes.position;
  const n = g.attributes.normal;
  const sums = new Map();
  const key = (i) => `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;
  const at = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    if (!sums.has(k)) sums.set(k, new THREE.Vector3());
    sums.get(k).add(at.fromBufferAttribute(n, i));
  }
  for (const s of sums.values()) s.normalize();
  for (let i = 0; i < pos.count; i++) n.setXYZ(i, ...sums.get(key(i)));
  return g;
}

/**
 * A shape in one colour, placed: p position, r rotation in radians, s scale. `tip`: colour at its upper end (before turning),
 * vary: how much facets differ, ao: how dark its lower end gets.
 */
export function part(geo, color, { vary = 0.1, tip, ...o } = {}) {
  let paint = color;
  if (tip) {
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox;
    const [a, b] = [new THREE.Color(color), new THREE.Color(tip)];
    const pos = geo.attributes.position;
    const share = Float32Array.from({ length: pos.count }, (_, i) => (pos.getY(i) - min.y) / (max.y - min.y || 1));
    const order = geo.index ? geo.index.array : share.map((_, i) => i);
    let n = 0;
    const c = new THREE.Color();
    paint = () => c.lerpColors(a, b, share[order[n++]]);
  }
  const g = plainPart(geo, paint, { ...o, vary: 0 });
  const c = g.attributes.color;
  for (let i = 0; i < c.count; i += 3) {
    const k = 1 + (grain() - 0.5) * 2 * vary;
    const h = (grain() - 0.5) * vary * 0.7;
    for (let j = i; j < i + 3; j++) c.setXYZ(j, c.getX(j) * k * (1 + h), c.getY(j) * k, c.getZ(j) * k * (1 - h));
  }
  return isPicture() ? softNormals(g) : g;
}

// ------------------------------------------------------------------ shapes

/**
 * A blade from rows [y, left x, right x], bottom to top. `flat` is the share of its width that stays flat in the middle:
 * 0 gives a ridge, 0.5 a flat with a ground edge on each side.
 */
export function blade(rows, thick = 0.05, flat = 0) {
  const v = [];
  const ring = ([y, l, r]) => {
    const m = (l + r) / 2;
    const w = ((r - l) / 2) * flat;
    const t = Math.min(thick, (r - l) * 0.9) / 2;
    return [[l, y, 0], [m - w, y, t], [m + w, y, t], [r, y, 0], [m + w, y, -t], [m - w, y, -t]];
  };
  const tri = (a, b, c) => v.push(...a, ...b, ...c);
  for (let i = 0; i < rows.length - 1; i++) {
    const [a, b] = [ring(rows[i]), ring(rows[i + 1])];
    for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6;
      tri(a[k], a[n], b[n]);
      tri(a[k], b[n], b[k]);
    }
  }
  const foot = ring(rows[0]);
  for (let k = 1; k < 5; k++) tri(foot[0], foot[k + 1], foot[k]);
  const top = ring(rows.at(-1));
  for (let k = 1; k < 5; k++) tri(top[0], top[k], top[k + 1]);
  return mesh(v);
}
/** A geometry from corners, without the triangles that have no area and so no direction. */
function mesh(v) {
  const out = [];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < v.length; i += 9) {
    a.fromArray(v, i); b.fromArray(v, i + 3); c.fromArray(v, i + 6);
    if (b.clone().sub(a).cross(c.clone().sub(a)).length() > 1e-7) out.push(...v.slice(i, i + 9));
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
}

/** Turned on a lathe: profile of [radius, y], bottom to top. Bells, jars, rings, cups, gems. */
export function lathe(profile, seg = 10, arc = Math.PI * 2) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), count(seg, 5), 0, arc).toNonIndexed();
  return mesh([...g.attributes.position.array]);
}
/** Flat outline with thickness and a cut edge; `holes` are outlines too. */
export function slab(points, depth = 0.08, bevel = 0.02, holes = []) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes = holes.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  if (!isPicture()) return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(depth - bevel * 2, 0.001), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 });
  return g.translate(0, 0, -depth / 2 + bevel);
}
/** Branch, horn, rope, strand: a tube through points. `radius` is a number or (0..1) => number; `squash` flattens it. */
export function tube(points, radius, { sides = 6, steps = 12, closed = false, squash = 1, twist = 0 } = {}) {
  sides = count(sides, 4);
  steps = count(steps, 4);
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
  across = count(across, 1);
  along = count(along, 1);
  const v = [];
  for (let i = 0; i < across; i++) for (let j = 0; j < along; j++) {
    const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => at(x / across, y / along));
    v.push(...((i + j) % 2 ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...b, ...d, ...b, ...c, ...d]));
  }
  return mesh(v);
}
/** Links along a curve, every other one turned on its side. */
export function chain(points, { link = 0.09, thick = 0.02, color = '#c9a253', closed = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(V), closed);
  const n = Math.max(2, Math.round(curve.getLength() / (link * 1.25)));
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    const m = new THREE.Matrix4().compose(curve.getPointAt(t), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), curve.getTangentAt(t)), new THREE.Vector3(1, 1, 1));
    m.multiply(new THREE.Matrix4().makeRotationX(i % 2 ? 1.35 : 0.2)).multiply(new THREE.Matrix4().makeScale(1.25, 0.85, 1));
    return part(new THREE.TorusGeometry(link * 0.6, thick, 5, 8).applyMatrix4(m), color, { ao: 0 });
  });
}
/** Cut stone, wide side up. */
export const gem = (r, h = r * 1.5, seg = 6) => lathe([[0, -h * 0.6], [r, h * 0.05], [r * 0.95, h * 0.16], [r * 0.6, h * 0.4], [0, h * 0.4]], seg);
/** Cord round a grip: n turns of radius r from y = a to b. */
export const wrap = (r, a, b, n, color, thick = 0.016) => Array.from({ length: n }, (_, i) => part(new THREE.TorusGeometry(r, thick, 5, 8).rotateX(Math.PI / 2 + 0.22), color, { p: [0, a + ((b - a) * (i + 0.5)) / n, 0], ao: 0.1 }));

/** Skin over closed outlines of equal length, one after the other; `caps` closes the ends. Limbs, gourds, hulls. */
export function loft(rings, caps = true) {
  // Half the corners will do in the hand.
  if (!isPicture() && rings[0].length > 8) rings = rings.map((r) => r.filter((_, i) => i % 2 === 0));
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
/** Hollow back of an instrument, a boat, a leaf: the outline drawn in towards -Z, so that every rib is a facet. */
export const bowl = (outline, depth) => loft([[1, 0], [0.9, 0.42], [0.66, 0.8], [0.3, 1]].map(([k, z]) => outline.map(([x, y]) => [x * k, y * k, -z * depth])));

/** The same parts seen in a mirror: a left hand from a right one, the other boot of a pair. */
export function mirrored(parts) {
  return [parts].flat(3).map((part) => {
    const g = part.clone();
    for (const [name, a] of Object.entries(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < 3; k++) {
      const flip = k === 0 && name !== 'color' ? -1 : 1;
      a.setComponent(i, k, a.getComponent(i, k) * flip);
      const [second, third] = [a.getComponent(i + 1, k), a.getComponent(i + 2, k)];
      a.setComponent(i + 1, k, third * flip);
      a.setComponent(i + 2, k, second * flip);
    }
    return g;
  });
}
/** What is left of the parts on the side of a plane that `normal` points to. For things split, broken or sunk into another. */
export function cut(parts, normal, at = 0) {
  const n = V(normal).clone().normalize();
  return [parts].flat(3).map((part) => {
    const names = Object.keys(part.attributes);
    const out = Object.fromEntries(names.map((k) => [k, []]));
    const corner = (i) => ({ d: n.x * part.attributes.position.getX(i) + n.y * part.attributes.position.getY(i) + n.z * part.attributes.position.getZ(i) - at, v: names.map((k) => [0, 1, 2].map((c) => part.attributes[k].getComponent(i, c))) });
    for (let i = 0; i < part.attributes.position.count; i += 3) {
      const poly = [];
      const tri = [corner(i), corner(i + 1), corner(i + 2)];
      tri.forEach((a, k) => {
        const b = tri[(k + 1) % 3];
        if (a.d >= 0) poly.push(a.v);
        if (a.d >= 0 !== b.d >= 0) { const t = a.d / (a.d - b.d); poly.push(a.v.map((x, j) => x.map((q, c) => q + (b.v[j][c] - q) * t))); }
      });
      for (let k = 1; k < poly.length - 1; k++) for (const v of [poly[0], poly[k], poly[k + 1]]) v.forEach((x, j) => out[names[j]].push(...x));
    }
    const g = new THREE.BufferGeometry();
    for (const k of names) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], 3));
    return g;
  });
}

/** Outline of a limb: half width w, half depth d; `square` 1 is round, less is boxier. One ring for `loft`. */
export const oval = (w, d, n = 8, square = 0.75) => Array.from({ length: n }, (_, i) => {
  const a = ((i + 0.5) / n) * Math.PI * 2;
  const p = (x) => Math.sign(x) * Math.abs(x) ** square;
  return [p(Math.cos(a)) * w, 0, p(Math.sin(a)) * d];
});
/** A closed band round a limb: strap, bandage, cuff, belt. Its lower edge at y = 0, `flare` widens the upper one. */
export const strap = (w, d, h, { flare = 1, lip = 0.012, n = 10 } = {}) => loft([[0, 0.94], [h * 0.12, 1], [h * 0.88, flare], [h, flare * 0.94]].map(([y, k], i) => oval((w + (i % 3 ? lip : 0)) * k, (d + (i % 3 ? lip : 0)) * k, n).map(([x, , z]) => [x, y, z])));
// The game's own basic shapes, with fewer corners in the hand.
export { box, dodeca, octa, plate, seeded, taper } from '../kit.js';
export const cyl = (top, bottom, h, seg = 8) => new THREE.CylinderGeometry(top, bottom, h, count(seg, 5));
export const cone = (r, h, seg = 6) => new THREE.ConeGeometry(r, h, count(seg, 4));
export const ico = (r, detail = 1) => new THREE.IcosahedronGeometry(r, level === 1 ? detail : Math.min(detail, r > 0.16 ? 1 : 0));
export const torusOf = (r, thick, seg = 12, arc = Math.PI * 2) => new THREE.TorusGeometry(r, thick, count(5, 3), count(seg, 6), arc);
/** Outline from its right half, top to bottom or bottom to top. */
export const twice = (half) => [...half, ...half.filter(([x]) => x).map(([x, y]) => [-x, y]).reverse()];
/** n corners round a middle. */
export const circle = (r, n = 16, x = 0, y = 0) => Array.from({ length: count(n, 6) }, (_, i) => { const a = (i / count(n, 6)) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
/** An outline or a blade seen in steps: n points of (t) => [x, y]. */
export const path = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
