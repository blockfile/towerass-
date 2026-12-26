/**
 * A piece of equipment is a list of bits: a shape, what it is made of, and where it sits. Lists may hold lists. From one list the
 * painter makes the picture (client/art/forged.js) and the game the weapon in the hand (hand.js).
 *
 *   bit(blade(rows, 0.12), S.steel, { p: [0, 0.1, 0], r: [0, 0, 20], s: 1.2 })      position, rotation in degrees, scale
 *   at(bits, { p, r, s })   bend(bits, 40)   twist(bits, 90)   snap(bits, 0.9)   mirror(bits)   dip(bits, '#2cb890', 0.6, 0.4)
 */
import * as THREE from 'three';
import { cut as cutParts, count, isPicture, mirrored, part, seeded, torusOf, tube } from './shapes.js';

const { degToRad } = THREE.MathUtils;
const matrix = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r.map(degToRad))), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s)));
const LIT = new Set(['jewel', 'ice', 'glass']);
const mix = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

/**
 * vary: how much facets differ, ao: how dark its lower end is, color: (x, y, z) => colour instead of the stuff's own two.
 * tag: 'edge' what cuts, 'orb' the light of a staff, 'strings' of a lute, 'trim' shows the rarity in the hand.
 */
export function bit(geo, of, { p, r, s, vary, ao, color, tag, low = of.low, tip = of.tip } = {}) {
  // There is no light in the hand that bleaches colours, so they start brighter; what the picture lights from within, more so.
  const [from, to] = isPicture() ? [low, tip] : LIT.has(of.m) ? [mix(low, tip, 0.55), tip] : [mix(low, tip, 0.3), mix(low, tip, 0.85)];
  const g = part(geo, color ?? from, { tip: color ? undefined : to, vary: vary ?? 0.09, ao: ao ?? (of.glow ? 0 : 0.08) });
  return { g: g.applyMatrix4(matrix({ p, r, s })), of, tag };
}
/** Something of light that only the picture has: `flame`, `band`, `ring`, `star`, `halo`, `sparks`, `bolt` of client/art/light.js with what it takes. */
export const fx = (kind, args, place = {}) => ({ fx: kind, args, place });
/** A lamp in the picture. What glows should light its neighbours. */
export const lampAt = (at, color, power = 2, reach = 1.5) => ({ lamp: [at, color, power, reach] });

export const flat = (bits) => [bits].flat(Infinity).filter(Boolean);
/** Only in the picture: rivets, stitches, engraving, everything smaller than a finger. Give a function, so that the game does not build it. */
export const fine = (make) => (isPicture() ? flat(make()) : []);

const each = (bits, change) => flat(bits).map((b) => (b.g ? { ...b, g: change(b.g) } : b));
/** Place, turn (degrees) and scale a whole list. */
export function at(bits, place) {
  const m = matrix(place);
  return flat(bits).map((b) => {
    if (b.g) return { ...b, g: b.g.applyMatrix4(m) };
    if (b.lamp) return { lamp: [new THREE.Vector3(...b.lamp[0]).applyMatrix4(m).toArray(), ...b.lamp.slice(1)] };
    return { ...b, inside: [m, ...(b.inside ?? [])] };
  });
}
/** Move every corner: (v) => changes the vector. Cuts long faces first, every `step` along Y, or they would stay straight. */
export function warp(bits, change, { step = isPicture() ? 0.07 : 0.2 } = {}) {
  const v = new THREE.Vector3();
  return each(sliced(bits, step), (g) => {
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      change(v.fromBufferAttribute(pos, i));
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  });
}
/** The same bits, their faces cut across every `step` along Y. */
function sliced(bits, step) {
  return each(bits, (g) => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    let rest = [g];
    const done = [];
    for (let y = min.y + step; y < max.y - step * 0.3; y += step) {
      done.push(...cutParts(rest, [0, -1, 0], -y));
      rest = cutParts(rest, [0, 1, 0], y);
    }
    return joined([...done, ...rest]);
  });
}
function joined(list) {
  if (list.length === 1) return list[0];
  const g = new THREE.BufferGeometry();
  for (const name of Object.keys(list[0].attributes)) {
    const out = new Float32Array(list.reduce((n, x) => n + x.attributes[name].array.length, 0));
    let i = 0;
    for (const x of list) { out.set(x.attributes[name].array, i); i += x.attributes[name].array.length; }
    g.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  return g;
}

/** Bends towards +X (or -X) by `angle` degrees between the heights `from` and `to`; what lies above goes on straight. */
export function bend(bits, angle, { from = 0.1, to = 1.3 } = {}) {
  const a = degToRad(angle);
  if (Math.abs(a) < 1e-3) return flat(bits);
  const R = (to - from) / a;
  return warp(bits, (v) => {
    if (v.y <= from) return;
    const t = Math.min(1, (v.y - from) / (to - from)) * a;
    const over = Math.max(0, v.y - to);
    const x = v.x;
    v.x = R * (1 - Math.cos(t)) + Math.cos(t) * x + Math.sin(t) * over;
    v.y = from + R * Math.sin(t) - Math.sin(t) * x + Math.cos(t) * over;
  });
}
/** Turns round its own length, `angle` degrees between two heights. */
export function twist(bits, angle, { from = 0, to = 1 } = {}) {
  return warp(bits, (v) => {
    const t = degToRad(angle) * THREE.MathUtils.clamp((v.y - from) / (to - from), 0, 1);
    const { x, z } = v;
    v.x = x * Math.cos(t) + z * Math.sin(t);
    v.z = z * Math.cos(t) - x * Math.sin(t);
  });
}
/** Snakes from side to side. */
export const wave = (bits, size = 0.06, turns = 1.5, { from = 0.1, to = 1.3 } = {}) => warp(bits, (v) => { const t = Math.max(0, (v.y - from) / (to - from)); v.x += Math.sin(t * turns * Math.PI * 2) * size * Math.min(1, t * 3); });
/** Wider or thinner along its height: (y) => factor. */
export const swell = (bits, k) => warp(bits, (v) => { const f = k(v.y); v.x *= f; v.z *= f; });
/** Sheared towards +X the higher it gets. */
export const lean = (bits, k) => each(bits, (g) => g.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, k, 0, 0, 0)));
/** Every corner a little out of place: hewn, beaten, grown. */
export function rough(bits, amount = 0.015, seed = 1) {
  return each(bits, (g) => {
    const rand = seeded(seed);
    const seen = new Map();
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const key = p.map((n) => Math.round(n * 1000) + 0).join();
      if (!seen.has(key)) seen.set(key, p.map(() => (rand() - 0.5) * 2 * amount));
      const d = seen.get(key);
      pos.setXYZ(i, p[0] + d[0], p[1] + d[1], p[2] + d[2]);
    }
    return g;
  });
}
/** The other one of a pair, or the other half. */
export const mirror = (bits) => flat(bits).map((b) => {
  if (b.g) return { ...b, g: mirrored([b.g])[0] };
  if (b.lamp) return { lamp: [[-b.lamp[0][0], ...b.lamp[0].slice(1)], ...b.lamp.slice(1)] };
  return { ...b, inside: [new THREE.Matrix4().makeScale(-1, 1, 1), ...(b.inside ?? [])] };
});
/** Itself and its mirror image. Give a function that builds the half at +X; it gets 1. */
export const both = (make) => [flat(make(1)), mirror(make(1))];
/** Itself `n` times round the Y axis. */
export const around = (n, make, from = 0) => Array.from({ length: n }, (_, i) => at(make(i), { r: [0, from + (i * 360) / n, 0] }));
/** Itself `n` times round the Z axis, like the hours of a clock. */
export const clock = (n, make, from = 0) => Array.from({ length: n }, (_, i) => at(make(i), { r: [0, 0, -from - (i * 360) / n] }));

/** What lies on the side that `normal` points to. */
export const cut = (bits, normal, d = 0) => each(bits, (g) => cutParts([g], normal, d)[0]).filter((b) => !b.g || b.g.attributes.position.count);
/** What lies under a broken line from left to right, [[x, y], ...], or above it with `above`. For breaks, nicks, torn hems. */
export function under(bits, line, above = false) {
  const s = above ? -1 : 1;
  const steps = [[-99, line[0][1]], ...line, [99, line.at(-1)[1]]];
  return steps.slice(1).flatMap(([x1, y1], i) => {
    const [x0, y0] = steps[i];
    if (x1 - x0 < 1e-6) return [];
    const k = (y1 - y0) / (x1 - x0);
    return cut(cut(cut(bits, [1, 0, 0], x0), [-1, 0, 0], -x1), [k * s, -s, 0], (k * x0 - y0) * s / Math.hypot(k, 1));
  });
}
/** Broken off at height y in splinters `jag` high; `wide` is the half width there. `above` keeps the upper part. */
export function snap(bits, y, { jag = 0.12, wide = 0.2, above = false, seed = 1 } = {}) {
  const rand = seeded(seed);
  return under(bits, Array.from({ length: 6 }, (_, i) => [wide * (-1 + i * 0.4 + (i % 5 ? (rand() - 0.5) * 0.24 : 0)), y + (i % 2 ? 1 : -1) * jag * (0.3 + rand() * 0.5)]), above);
}
/** A nick in an edge at height y: from x `deep` inwards. */
export function notch(bits, y, { x = 0.2, deep = 0.08, wide = 0.1 } = {}) {
  const s = Math.sign(x);
  const line = (k) => { const l = [[x - s * deep, y], [x + s * 0.1, y + k * wide * 0.5 * (1 + 0.1 / deep)]]; return s > 0 ? l : l.reverse(); };
  const beyond = (part) => cut(part, [s, 0, 0], Math.abs(x) - deep);
  return [cut(bits, [-s, 0, 0], deep - Math.abs(x)), under(beyond(bits), line(-1)), under(beyond(bits), line(1), true)];
}
/** Another colour from height `from` on, fully at `to`: wet, burnt, frosted, dipped. */
export function dip(bits, color, from, to, { x: across = 0 } = {}) {
  const [c, d] = [new THREE.Color(), new THREE.Color(color)];
  return each(sliced(bits, 0.12), (g) => {
    const { position: pos, color: col } = g.attributes;
    for (let i = 0; i < pos.count; i++) {
      const t = THREE.MathUtils.smoothstep((pos.getY(i) + pos.getX(i) * across - from) / (to - from), 0, 1);
      c.fromBufferAttribute(col, i).lerp(d, t);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    return g;
  });
}
/** Single facets in another colour: rust, lichen, patches, sparks in stone. `share` of all. */
export function speckle(bits, color, share = 0.15, seed = 1) {
  const d = new THREE.Color(color);
  return each(bits, (g) => {
    const rand = seeded(seed);
    const col = g.attributes.color;
    for (let i = 0; i < col.count; i += 3) if (rand() < share) for (let k = i; k < i + 3; k++) col.setXYZ(k, d.r, d.g, d.b);
    return g;
  });
}

// ------------------------------------------------------------------ small things everybody needs

/** Links along a curve, every other one on its side. */
export function links(points, of, { link = 0.2, thick = 0.045, closed = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed);
  const n = Math.max(2, Math.round(curve.getLength() / (link * 1.25)));
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    const m = new THREE.Matrix4().compose(curve.getPointAt(t), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), curve.getTangentAt(t)), new THREE.Vector3(1, 1, 1))
      .multiply(new THREE.Matrix4().makeRotationX(i % 2 ? 1.35 : 0.2)).multiply(new THREE.Matrix4().makeScale(1.25, 0.85, 1));
    return bit(torusOf(link * 0.6, thick, 9).applyMatrix4(m), of, { ao: 0 });
  });
}
/** Pearls, bones, coins on a string: make(i, t) at even steps along a curve, turned along it. */
export function beads(points, n, make, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed);
  return Array.from({ length: n }, (_, i) => {
    const t = closed ? i / n : n === 1 ? 0.5 : i / (n - 1);
    const m = new THREE.Matrix4().compose(curve.getPointAt(t), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangentAt(t)), new THREE.Vector3(1, 1, 1));
    return flat(make(i, t)).map((b) => ({ ...b, g: b.g.applyMatrix4(m) }));
  });
}
/** Cord round something: n turns of radius r between the heights a and b. */
export const cord = (r, a, b, n, of, thick = 0.026) => Array.from({ length: count(n, 3) }, (_, i, all = count(n, 3)) => bit(torusOf(r, isPicture() ? thick : thick * 1.3, 8).rotateX(Math.PI / 2 + 0.22), of, { p: [0, a + ((b - a) * (i + 0.5)) / all, 0] }));
/** Rope: strands laid round each other along a curve that runs mostly in X or in Y. `of` may be a list: one stuff per strand in turn. */
export function rope(points, r, of, { strands = 3, turns = 6, steps = 40 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const stuffs = [of].flat();
  if (!isPicture()) return bit(tube(points, r * 1.7, { sides: 5, steps: 8 }), stuffs[0]);
  const { normals, binormals } = curve.computeFrenetFrames(steps, false);
  return Array.from({ length: strands }, (_, k) => bit(tube(Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * turns * Math.PI * 2 + (k * Math.PI * 2) / strands;
    return curve.getPointAt(i / steps).addScaledVector(normals[i], Math.cos(a) * r * 0.85).addScaledVector(binormals[i], Math.sin(a) * r * 0.85).toArray();
  }), r, { steps: steps * 2, sides: 6 }), stuffs[k % stuffs.length], { ao: 0 }));
}
/** Rivets, studs, pearls: a round head at each place. */
export const studs = (places, r, of) => fine(() => places.map((p) => bit(new THREE.IcosahedronGeometry(r, 1), of, { p })));
