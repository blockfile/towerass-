import * as THREE from 'three';
import { attach, bake, cone, cyl, glowMaterial, joint, lightbit, octa, part, plate, rough as jitter, solidMaterial, taper, torus } from '../kit.js';

const UP = new THREE.Vector3(0, 1, 0);
const WHITE = new THREE.Color('#ffffff');
const dir = new THREE.Vector3();
const quat = new THREE.Quaternion();
const euler = new THREE.Euler();

/** kit's rough(), without the split seam: vertices that differ only by -0 or rounding noise move together. */
export function rough(geo, amount, seed) {
  const a = geo.attributes.position.array;
  for (let i = 0; i < a.length; i++) a[i] = Math.round(a[i] * 1e4) / 1e4 + 0;
  return jitter(geo, amount, seed);
}

/** Tapered stick from point a to point b. */
export function limb(a, b, r0, r1, color, { seg = 5, muscle = false, ...o } = {}) {
  dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = dir.length();
  euler.setFromQuaternion(quat.setFromUnitVectors(UP, dir.normalize()));
  let shape;
  if (muscle && Math.max(r0, r1) >= .095) {
    // Extra cross-sections let the skin flex between a pair of moving joints.
    shape = new THREE.CylinderGeometry(r1, r0, len, Math.max(seg, 6), 3);
    const pos = shape.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = .5 + pos.getY(i) / (len || 1);
      const scale = .91 + .23 * Math.sin(Math.PI * t) * (1.42 - t);
      pos.setX(i, pos.getX(i) * scale);
      pos.setZ(i, pos.getZ(i) * scale);
    }
  } else shape = cyl(r1, r0, len, seg);
  return part(shape, color, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: [euler.x, euler.y, euler.z], ...o });
}
/** Several limbs through a list of points, thinning from r0 to r1. */
export const chain = (pts, r0, r1, color, o) =>
  pts.slice(1).map((p, i) => limb(pts[i], p, r0 + ((r1 - r0) * i) / (pts.length - 1), r0 + ((r1 - r0) * (i + 1)) / (pts.length - 1), color, o));

/** Split the attack value into wind-up and strike, both 0..1. */
export const swing = (attack) => [Math.max(0, -attack), Math.max(0, attack)];
/** Shiver while a blow is held at full wind-up: the player's cue. */
export const tremble = (time, wind) => (wind > 0.8 ? Math.sin(time * 46) * 0.018 * (wind - 0.8) * 5 : 0);

export const mirror = (points, s) => points.map(([x, y]) => [x * s, y]);

/** Colour graded over height, for fur, bark and slime. */
export function grade(from, to, y0, y1) {
  const a = new THREE.Color(from);
  const b = new THREE.Color(to);
  const out = new THREE.Color();
  return (x, y) => out.copy(a).lerp(b, THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1));
}

/** Two colours split across the body: `front` where z is past z1, `back` before z0. For bellies and throats. */
export function belly(back, front, z0, z1) {
  const g = grade(back, front, z0, z1);
  return (x, y, z) => g(x, z);
}

const held = new THREE.Quaternion();
const local = new THREE.Quaternion();
const flip = new THREE.Quaternion();
/**
 * Keep something carried in a hand upright whatever the arm does. `arm` lists the joints from the root to the hand;
 * turn and roll are rotations about X and Z in the root's space (0, 0: hangs straight down; turn PI: stands straight up).
 * free 0..1 blends to the rotation (x, y, z) in the hand itself, where the object extends the arm.
 */
export function carry(item, arm, turn, roll, free, x = 0, y = 0, z = 0) {
  held.identity();
  for (const j of arm) held.multiply(j.quaternion);
  held.invert().multiply(flip.setFromEuler(euler.set(turn, 0, roll)));
  item.quaternion.copy(held).slerp(local.setFromEuler(euler.set(x, y, z)), free);
}

/** Bend a two-part leg so its foot stays at (y, z) in the space `body` stands in. bend 1: knee forward, -1: knee back. */
export function plant(body, hip, knee, l1, l2, y, z, bend) {
  const f = body.rotation.x;
  const [c, s] = [Math.cos(f), Math.sin(f)];
  const dy = y - (body.position.y + hip.position.y * c - hip.position.z * s);
  const dz = z - (body.position.z + hip.position.y * s + hip.position.z * c);
  const d = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002);
  hip.rotation.x = Math.atan2(-dz, -dy) - bend * Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) - f;
  knee.rotation.x = bend * (Math.PI - Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)));
}

/** Darken (k < 1) or move towards white (k > 1). */
export function shade(color, k) {
  const c = new THREE.Color(color);
  if (k <= 1) c.multiplyScalar(k);
  else c.lerp(WHITE, k - 1);
  return `#${c.getHexString()}`;
}
/**
 * Named colours of one body. spec: { name: [default, role, k] }. With a palette, `role` (main, dark, accent, glow)
 * replaces the default, shaded by k. Entries without a role never change.
 */
export function tones(palette, spec) {
  const out = {};
  for (const [name, [color, role, k = 1]] of Object.entries(spec)) out[name] = role && palette?.[role] ? shade(palette[role], k) : color;
  return out;
}

/** Glow whose brightness can be driven per frame with level(k). */
export function lamp(color, power, o) {
  const m = glowMaterial(color, power, o);
  const base = m.color.clone();
  m.level = (k) => m.color.copy(base).multiplyScalar(Math.max(0.03, k));
  return m;
}
/** One lightbit from several placed parts. */
export function lights(parent, parts, material) {
  const g = bake(parts.flat());
  g.deleteAttribute('color');
  return lightbit(parent, g, material);
}

// ------------------------------------------------------------------ adornments

/** n points round an ellipse, as [x, z, angle]. */
export const ellipse = (n, rx, rz) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * Math.PI * 2) * rx, Math.cos((i / n) * Math.PI * 2) * rz, (i / n) * Math.PI * 2]);

const ADORN = {
  crown({ head: { j, p, r } }, c, solid) {
    const g = joint(j, ...p);
    attach(g, [
      part(cyl(r * 0.92, r * 0.86, r * 0.3, 9), c.metal, { p: [0, 0, 0] }),
      ...ellipse(9, r * 0.9, r * 0.9).map(([x, z, a], i) => part(taper(r * 0.03, r * 0.36, r * (i % 3 ? 0.62 : 1.15), r * 0.03, r * 0.13), c.metal, { p: [x, r * (i % 3 ? 0.42 : 0.68), z], r: [0, a, 0] })),
    ], solid);
    lights(g, ellipse(3, r * 0.93, r * 0.93).map(([x, z]) => part(octa(r * 0.16), '#fff', { p: [x, r * 0.05, z] })), c.lamp);
  },
  horns({ head: { j, p, r } }, c, solid) {
    attach(joint(j, ...p), [-1, 1].flatMap((s) => [
      part(torus(r * 0.24, r * 0.07, 7), c.metal, { p: [s * r * 0.92, -r * 0.15, -r * 0.05], r: [0, Math.PI / 2, 0] }),
      ...chain([[s * r * 0.75, -r * 0.2, -r * 0.05], [s * r * 1.5, r * 0.15, -r * 0.35], [s * r * 2.0, r * 0.95, -r * 0.3], [s * r * 1.95, r * 1.75, r * 0.2], [s * r * 1.6, r * 2.25, r * 0.7]], r * 0.3, r * 0.03, c.bone, { seg: 6 }),
    ]), solid);
  },
  halo({ head: { j, p, r } }, c) {
    const g = joint(j, p[0], p[1] + r * 0.6, p[2] - r * 1.1);
    g.rotation.x = -0.45;
    const spin = joint(g);
    lights(spin, [part(torus(r * 1.75, r * 0.055, 26), '#fff'), ...ellipse(12, r * 1.98, r * 1.98).map(([x, y, a], i) => part(cone(r * 0.075, r * (i % 3 ? 0.3 : 0.75), 4), '#fff', { p: [x * (i % 3 ? 1 : 1.12), y * (i % 3 ? 1 : 1.12), 0], r: [0, 0, -a] }))], c.lamp);
    return ({ time }) => (spin.rotation.z = time * 0.25);
  },
  spikes({ spine: { j, pts } }, c, solid) {
    attach(j, pts.flatMap(([x, y, z, rx = 0, rz = 0, s = 1]) => [part(cone(0.11 * s, 0.62 * s, 4), c.metal, { p: [x, y + 0.12 * s, z], r: [rx, 0, rz] }), part(cone(0.075 * s, 0.34 * s, 4), c.dark, { p: [x + 0.1 * s, y + 0.02 * s, z + 0.06 * s], r: [rx + 0.3, 0, rz - 0.4] })]), solid);
  },
  crystals({ spine: { j, pts } }, c) {
    const facet = solidMaterial({ emissive: c.glow, emissiveIntensity: 0.55, roughness: 0.3 });
    attach(j, pts.flatMap(([x, y, z, rx = 0, rz = 0, s = 1], i) => [[0, 0, 0, 1], [0.13, -0.03, 0.05, 0.62], [-0.11, -0.05, -0.06, 0.5]].map(([dx, dy, dz, k], n) =>
      part(octa(0.14 * s * k), shade(c.glow, 0.75), { p: [x + dx * s, y + (0.16 * k + dy) * s, z + dz * s], r: [rx + (n - 1) * 0.35, i, rz + (n === 0 ? 0 : n === 1 ? -0.5 : 0.5)], s: [0.8, 2.5, 0.8] }))), facet);
    lights(j, pts.map(([x, y, z, rx = 0, rz = 0, s = 1]) => part(octa(0.055 * s), '#fff', { p: [x, y + 0.26 * s, z], r: [rx, 0, rz], s: [0.8, 2.6, 0.8] })), c.lamp);
  },
  wings({ back: { j, p, size } }, c, solid) {
    const pair = [-1, 1].map((s) => {
      const g = joint(j, p[0] + s * 0.12 * size, p[1], p[2]);
      g.rotation.order = 'YXZ';
      attach(g, [
        ...chain([[0, 0, 0], [s * 0.55 * size, 0.42 * size, 0], [s * 1.25 * size, 0.6 * size, 0]], 0.075 * size, 0.03 * size, c.dark, { seg: 5 }),
        ...[[1.2, 0.58, -0.62, 1.05], [0.98, 0.54, -0.42, 1.12], [0.76, 0.48, -0.25, 1.05], [0.54, 0.4, -0.12, 0.92], [0.32, 0.25, -0.02, 0.74]].map(([x, y, tilt, len], i) =>
          part(plate([[-0.1, 0], [0.1, 0], [0.12, -len * 0.7], [0, -len], [-0.1, -len * 0.7]].map(([a, b]) => [a * size, b * size]), 0.035 * size), i % 2 ? c.metal : c.cloth, { p: [s * x * size, y * size, (i % 2 ? -0.03 : 0.02) * size], r: [0, 0, -s * tilt], ao: 0.35 })),
      ], solid);
      return { s, g };
    });
    return ({ time, attack, cast, guard, hit, death }) => {
      const [wind, strike] = swing(attack);
      for (const { s, g } of pair) g.rotation.set(0.15 + death * 0.5, s * (0.38 - wind * 0.5 + strike * 0.35 - cast * 0.3 + guard * 0.7), s * (0.1 + Math.sin(time * 1.8) * 0.09 * (1 - death) + wind * 0.55 - strike * 0.5 + cast * 0.4 - hit * 0.4 - death * 0.9));
    };
  },
  chains({ waist: { j, p, r, tilt = 0.18, hang = 0.9 } }, c, solid) {
    const g = joint(j, ...p);
    g.rotation.z = tilt;
    const n = Math.max(12, Math.round((r[0] + r[1]) * 11));
    const link = ((r[0] + r[1]) * Math.PI) / n / 1.45;
    attach(g, ellipse(n, r[0], r[1]).map(([x, z, a], i) => part(torus(link, link * 0.32, 6), i % 2 ? c.iron : c.metal, { p: [x, 0, z], r: [i % 2 ? 1.45 : 0.15, a, 0], s: [1.35, 1, 1] })), solid);
    const tails = [[1, 0.45], [-1, -0.3]].map(([s, z]) => {
      const t = joint(g, s * r[0] * 0.96, 0, z * r[1]);
      const count = Math.max(4, Math.round(hang / (link * 1.9)));
      attach(t, [...Array.from({ length: count }, (_, i) => part(torus(link, link * 0.32, 6), i % 2 ? c.iron : c.metal, { p: [0, -(i + 0.7) * link * 1.85, 0], r: [0, i % 2 ? Math.PI / 2 : 0, 0], s: [1, 1.35, 1] })), part(torus(link * 1.7, link * 0.5, 8, Math.PI * 1.6), c.iron, { p: [0, -(count + 1.6) * link * 1.85, 0] })], solid);
      return { t, s };
    });
    return ({ time, attack, death }) => tails.forEach(({ t, s }, i) => t.rotation.set(Math.sin(time * 1.5 + i) * 0.1 - attack * 0.45, 0, s * 0.12 + Math.sin(time * 1.1 + i * 2) * 0.08 + death * s * 0.6 - tilt));
  },
  banner({ back: { j, p, size } }, c, solid) {
    const g = joint(j, p[0] + 0.02 * size, p[1], p[2] - 0.06 * size);
    g.rotation.set(-0.3, 0, 0.1);
    attach(g, [limb([0, -0.5 * size, 0], [0, 1.75 * size, 0], 0.04 * size, 0.032 * size, c.dark), limb([-0.5 * size, 1.55 * size, 0.04 * size], [0.5 * size, 1.55 * size, 0.04 * size], 0.03 * size, 0.03 * size, c.metal), part(cone(0.08 * size, 0.26 * size, 4), c.metal, { p: [0, 1.88 * size, 0] })], solid);
    const top = joint(g, 0, 1.53 * size, 0.06 * size);
    attach(top, [part(taper(0.88 * size, 0.84 * size, 0.6 * size, 0.025 * size, 0.025 * size), c.cloth, { p: [0, -0.3 * size, 0], vary: 0.05 })], solid);
    lights(top, [part(plate([[0, 0.17], [0.12, 0], [0, -0.17], [-0.12, 0]].map(([x, y]) => [x * size, y * size]), 0.04 * size), '#fff', { p: [0, -0.34 * size, 0] })], c.lamp);
    const low = joint(top, 0, -0.6 * size, 0);
    attach(low, [-0.28, 0, 0.28].map((x, i) => part(plate([[-0.14, 0], [0.14, 0], [0.12, -0.38 - (i % 2) * 0.14], [0, -0.55 + (i % 2) * 0.12], [-0.12, -0.42]].map(([a, b]) => [a * size, b * size]), 0.025 * size), i % 2 ? c.cloth : c.dark, { p: [x * size, 0, 0] })), solid);
    return ({ time, attack }) => {
      top.rotation.x = 0.28 + Math.sin(time * 1.6) * 0.08 + attack * 0.25;
      low.rotation.x = Math.sin(time * 1.6 - 0.9) * 0.16 + attack * 0.3;
    };
  },
};
export const ADORNMENTS = Object.keys(ADORN);

/**
 * Dress a body. `mounts` says where things go:
 *   head  { j, p, r }        top of the head and its half-width    crown, horns, halo
 *   back  { j, p, size }     between the shoulders                 wings, banner
 *   spine { j, pts }         [x, y, z, rx, rz, size]               spikes, crystals
 *   waist { j, p, r, hang }  ellipse around the body               chains
 * `look` is { metal, cloth, dark, bone, glow }. Returns a per-frame function taking the animate() values.
 */
export function dress(list = [], mounts, look, solid) {
  const c = { iron: '#5a5d6e', bone: '#e2d8c0', ...look, lamp: lamp(look.glow, 1.8) };
  const ticks = [...new Set(list)].map((name) => ADORN[name]?.(mounts, c, solid)).filter(Boolean);
  return (p) => {
    c.lamp.level((1 - p.death) * (0.9 + Math.sin(p.time * 2) * 0.1 + Math.max(0, -p.attack) * 0.6));
    for (const t of ticks) t(p);
  };
}
/** Adornment colours: from the palette if there is one, else the body's own. */
export const lookFrom = (palette, own) => (palette ? { metal: palette.accent, cloth: palette.main, dark: palette.dark, glow: palette.glow } : own);
