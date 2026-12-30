/**
 * Creatures with one skin over many joints: any number of moving parts costs one draw call per material.
 * Joints are plain groups. They must not be turned or scaled before finish(), which takes that pose as the resting one.
 */
import * as THREE from 'three';
import { bake, ease, joint as group, part } from '../foes/forms.js';
import { grade, lamp, limb } from './common.js';

export const TAU = Math.PI * 2;
export const SIDES = [-1, 1];
/** Turn that lays a plate on the ground: its y becomes z. */
export const FLAT = [Math.PI / 2, 0, 0];
/** As good as gone: a scale of 0 would break the normals. */
export const TINY = 0.001;
const IDENTITY = new THREE.Matrix4();

/**
 *   joint(parent, x, y, z)                a joint; without a parent it stands on the creature itself
 *   put(joint, parts, material)           parts that move with one joint, placed in its space
 *   soft(joint, parts, weigh, material)   parts that bend: weigh(x, y, z) -> [[joint, share], ...], at most four
 *   span(A, a, B, b, r0, r1, color, o)    a limb between a point on joint A and a point on joint B, wherever they go
 *   finish(reach, size)                   builds the meshes; reach is a radius nothing ever leaves, size scales the whole
 *   joints, layers                        everything made so far: the joints, and the parts of each material
 */
export function puppet(solid) {
  const object = new THREE.Group();
  const frame = group(object);
  const joints = [];
  const layers = new Map();

  function joint(parent, x = 0, y = 0, z = 0) {
    const j = group(parent ?? frame, x, y, z);
    j.userData.rest = parent ? parent.userData.rest.clone().add(j.position) : j.position.clone();
    j.userData.bone = joints.push(j) - 1;
    return j;
  }
  function skin(g, weigh, material) {
    const pos = g.attributes.position;
    const index = new Uint16Array(pos.count * 4);
    const weight = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i++) {
      weigh(pos.getX(i), pos.getY(i), pos.getZ(i)).forEach(([j, share], k) => {
        index[i * 4 + k] = j.userData.bone;
        weight[i * 4 + k] = share;
      });
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
    if (!layers.has(material)) layers.set(material, []);
    layers.get(material).push(g);
  }
  const place = (g, j) => g.translate(...j.userData.rest.toArray());

  function soft(j, parts, weigh, material = solid) {
    for (const g of [parts].flat(2)) {
      skin(g, weigh, material);
      place(g, j);
    }
  }
  const put = (j, parts, material) => soft(j, parts, () => [[j, 1]], material);

  function span(A, a, B, b, r0, r1, color, o) {
    const from = A.userData.rest.clone().add(new THREE.Vector3(...a));
    const way = B.userData.rest.clone().add(new THREE.Vector3(...b)).sub(from);
    const lengthSq = way.lengthSq();
    const shape = limb(from.toArray(), from.clone().add(way).toArray(), r0, r1, color, { ...o, muscle: true });
    skin(shape, (x, y, z) => {
      const dot = (x - from.x) * way.x + (y - from.y) * way.y + (z - from.z) * way.z;
      const t = THREE.MathUtils.clamp(dot / (lengthSq || 1), 0, 1);
      return t <= .5 ? [[A, 1 - t], [B, t]] : [[B, t], [A, 1 - t]];
    }, solid);
  }

  function finish(reach, size = 1) {
    object.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(joints);
    frame.scale.setScalar(size);
    for (const [material, parts] of layers) {
      const mesh = new THREE.SkinnedMesh(bake(parts), material);
      mesh.bind(skeleton, IDENTITY);
      mesh.castShadow = !material.isMeshBasicMaterial;
      mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, reach * 0.3, 0), reach);
      object.add(mesh);
    }
  }
  return { object, joint, put, soft, span, finish, joints, layers };
}

/** Weights along one axis (0 x, 1 y, 2 z): each joint has full say at its own stop and shares the way to the next. */
export const along = (axis, joints, stops) => (...p) => {
  const down = stops[1] < stops[0] ? -1 : 1;
  const v = p[axis] * down;
  const next = stops.findIndex((s) => s * down > v);
  if (next === 0) return [[joints[0], 1]];
  if (next < 0) return [[joints.at(-1), 1]];
  const k = (v - stops[next - 1] * down) / ((stops[next] - stops[next - 1]) * down);
  return [[joints[next - 1], 1 - k], [joints[next], k]];
};

// ---- shapes

/** Closed faceted skin over a stack of rings with the same number of points; a ring may be a single point. */
function wrap(rings) {
  const out = [];
  const tri = (a, b, c) => out.push(...a, ...b, ...c);
  const centre = (ring) => [0, 1, 2].map((i) => ring.reduce((sum, p) => sum + p[i], 0) / ring.length);
  if (rings[0].length > 1) rings = [[centre(rings[0])], ...rings];
  if (rings.at(-1).length > 1) rings = [...rings, [centre(rings.at(-1))]];
  for (let i = 1; i < rings.length; i++) {
    const [a, b] = [rings[i - 1], rings[i]];
    const n = Math.max(a.length, b.length);
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      if (a.length === 1) tri(a[0], b[m], b[k]);
      else if (b.length === 1) tri(a[k], a[m], b[0]);
      else if ((i + k) % 2) tri(a[k], a[m], b[m]), tri(a[k], b[m], b[k]);
      else tri(a[k], a[m], b[k]), tri(a[m], b[m], b[k]);
    }
  }
  // Whichever way the rings run, the faces must look outwards.
  let volume = 0;
  for (let i = 0; i < out.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = out.slice(i, i + 9);
    volume += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  if (volume < 0) for (let i = 0; i < out.length; i += 9) for (let k = 0; k < 3; k++) [out[i + 3 + k], out[i + 6 + k]] = [out[i + 6 + k], out[i + 3 + k]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return g;
}
/** Body lying along Z. stations: [z, y, half width, half height]; `flat` presses the underside. */
export function hull(stations, sides = 8, flat = 1) {
  const seg = Math.max(14, sides);
  return wrap(stations.map(([z, y, rx, ry]) => (rx ? Array.from({ length: seg }, (_, k) => {
    const a = ((k + 0.5) / seg) * Math.PI * 2;
    const up = Math.cos(a);
    return [Math.sin(a) * rx, y + up * ry * (up < 0 ? flat : 1), z];
  }) : [[0, y, z]])));
}
/** Turned on a lathe around Y. profile: [y, radius]. */
export function turned(profile, sides = 9) {
  const seg = Math.max(14, sides);
  return wrap(profile.map(([y, r]) => (r ? Array.from({ length: seg }, (_, k) => {
    const a = (k / seg) * Math.PI * 2;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  }) : [[0, y, 0]])));
}
/** Outline of a disc for plate(). */
export const disc = (r, n = 8, squash = 1) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * Math.PI * 2) * r, Math.cos((i / n) * Math.PI * 2) * r * squash]);
/** Fur, feathers or skin in three tones: pale below y0, dark above y1. */
export function coat(under, side, back, y0, y1) {
  const mid = (y0 + y1) / 2;
  const low = grade(under, side, y0, mid);
  const high = grade(side, back, mid, y1);
  return (x, y) => (y < mid ? low : high)(x, y);
}
/** All light of one creature in one draw call: the parts made by lit() bring the colours. */
export const lantern = (power) => lamp('#ffffff', power, { vertexColors: true });
/** A part of light: no shading, only its colour. */
export const lit = (geo, color, o) => part(geo, color, { ao: 0, vary: 0.05, ...o });

// ---- movement

/**
 * One foot of a walking creature. `turns` counts its steps. For `duty` of each step it stands and slides back over
 * `reach` as the body moves on, then it swings forward. Returns [how far ahead, lift 0..1].
 * A step carries the body reach / duty: turns = stride * duty / reach keeps feet from skating.
 */
export function footfall(turns, reach, duty = 0.6) {
  const t = turns - Math.floor(turns);
  if (t < duty) return [reach * (0.5 - t / duty), 0];
  const k = (t - duty) / (1 - duty);
  return [reach * (ease(k) - 0.5), Math.sin(k * Math.PI)];
}
/**
 * Split a spell gesture: `gather` is full while it is held and stays so until the impact, `draw` gives way to the
 * throw, `loose` is full at the impact. What was thrown is gone: on the way back to rest nothing is gathered again.
 */
export function gesture(cast, past = 0) {
  const loose = ease(Math.max(0, (cast - 0.68) / 0.32));
  if (past > 0) return { gather: loose, draw: 0, loose };
  const gather = ease(Math.min(1, cast / 0.6));
  return { gather, draw: gather * (1 - loose), loose };
}
/** Put a knee between a hip and a foot, pushed out by (x, y, z). All three stand in the same space. */
export const bendAt = (knee, hip, foot, x, y, z) => knee.position.set((hip[0] + foot.position.x) / 2 + x, (hip[1] + foot.position.y) / 2 + y, (hip[2] + foot.position.z) / 2 + z);
