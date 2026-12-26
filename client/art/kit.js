/**
 * Shapes and surfaces for pictures: the game's geometry kit (../src/three/kit.js) plus what a closer look needs.
 *
 *   solid([part(shape, colour, { p, r, s }), ...], steel())   one object of one material; `parts` bake into one mesh
 *   group(a, b, ...)                                          several of them together
 *
 * Shapes point along +Y and face +Z, like everything in the game.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lit } from './light.js';
import { part as plainPart, seeded } from '../src/three/kit.js';

export { box, cone, cyl, dodeca, glowMaterial, ico, octa, plate, rough, seeded, taper, torus } from '../src/three/kit.js';

const V = (p) => (p.isVector3 ? p : new THREE.Vector3(...p));
let grain = seeded(1);
export const resetGrain = (seed) => (grain = seeded(seed));

/** Normals averaged where corners meet. The surface shader leans towards them, so light runs over a facet instead of filling it. */
function softNormals(g) {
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
  return softNormals(g);
}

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
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg, 0, arc).toNonIndexed();
  return mesh([...g.attributes.position.array]);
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
