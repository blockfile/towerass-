/**
 * The building kit for enemies: shapes, ready ways of moving, and `creature`, which makes a body of them.
 * How to use it stands in README.md next to this file; what an Actor expects of a body in ../actor.js.
 *
 *   export const inkImp = creature((rig) => {
 *     const body = rig.joint(null, 0, 0.6, 0);
 *     rig.put(body, [part(...), ...]);
 *     return [twoLegs(rig, { body, ... }), pose(body, { wind: [-0.3, 0, 0] })];
 *   }, { size: 0.9 });
 *
 * Every frame all joints go back to where they were built, then the movers add to them one after the other. A mover is
 * (a) => void; `a` says what the creature is doing, each from 0 to 1:
 *   wind, strike    drawing back for a blow, and landing it        rise, slam     the same for a heavy blow
 *   crouch, fly     the same for a leap or a charge                draw, loose    the same for a spell or a throw
 *   guard, hit, death                                              go             walking;  calm  doing nothing at all
 *   tense, burst    whichever wind-up, whichever blow              live           1 - death
 *   time in seconds;  past: 0..1 after the blow has landed;  breath, shake, sway: ready swings (-1..1), sway in step
 */
import * as THREE from 'three';
import { ease, ico, lerp, part, plate, solidMaterial } from './forms.js';
import { tremble } from '../monsters/common.js';
import { SIDES, TAU, TINY, along, footfall, gesture, lantern, lit, puppet } from '../monsters/rig.js';
import { mesh, sheet, tube } from '../shapes.js';

export { box, cone, cyl, dodeca, ico, lerp, octa, part, plate, taper, torus } from './forms.js';
export { belly, chain, ellipse, grade, limb, mirror, rough, shade } from '../monsters/common.js';
export { FLAT, SIDES, TAU, along, coat, disc, hull, lit, turned } from '../monsters/rig.js';
export { loft, slab, tube } from '../shapes.js';

// ================================================================ the creature

/**
 *   hardFloor  follow the lowest corner during a fall, for rigid models with projecting points
 *   size      display size of the whole               light     how strongly its light shines
 *   rough, metal   surface, 0..1                      clear     0..1 for ghosts, glass and water: how solid it looks
 *   tint      [colour, 0..1] a faint light of its own, for dark things on dark floors
 *   height    where its health bar goes, if the top of its shape is wrong for that
 *   throws    look of what it throws, see actor.js; `mouth` in its own units
 */
export const creature = (build, { size = 1, light = 1.6, rough = 0.75, metal = 0.08, clear, tint, height, throws, hardFloor = false } = {}) => (decorate) => {
  const solid = solidMaterial({ roughness: rough, metalness: metal, ...(clear && { transparent: true, opacity: clear }), ...(tint && { emissive: tint[0], emissiveIntensity: tint[1] }) });
  const glow = lantern(light);
  const made = puppet(solid);
  const rig = { ...made, solid, glow, shine: (j, parts) => made.put(j, parts, glow), hidden: new Set(), late: [], stay: [] };
  const movers = [build(rig)].flat(3).filter(Boolean);
  const { top, far } = extent(rig);
  if (typeof decorate === 'function') movers.push(decorate(rig, height ?? top, size));
  for (const j of rig.joints) j.userData.at = j.position.clone();
  rig.finish((far * 1.5 + 0.8) * size, size);

  const a = {};
  const frame = rig.joints[0].parent;
  let lies = null;
  function act() {
    for (const j of rig.joints) {
      j.position.copy(j.userData.at);
      j.rotation.set(0, 0, 0);
      j.scale.setScalar(1);
    }
    for (const move of movers) move(a);
    for (const settle of rig.late) settle(a);
  }
  return {
    object: rig.object, materials: [solid], height: (height ?? top) * size,
    throws: throws && { ...throws, mouth: throws.mouth.map((n) => n * size) },
    animate(p) {
      // However it falls, it stays above the ground on the way and lies on it in the end.
      if (p.death && !hardFloor) lies ??= [0, 1 / 3, 2 / 3, 1].map((death) => {
        if (!death) return 0;
        feel(a, { ...p, death }, size);
        act();
        const low = underside(rig, frame, death === 1) * size;
        return death < 1 ? Math.max(0, -low) : -low;
      });
      feel(a, p, size);
      glow.level(a.live * (1 + (rig.object.userData.rage ?? 0) * .8) * (0.92 + Math.sin(a.time * 2.4) * 0.08 + a.tense * 0.6 + a.burst * 0.3));
      act();
      const k = Math.min(2, Math.floor(a.death * 3));
      if (hardFloor && a.death) {
        // A tumbling weapon can touch the floor between any two of the usual samples.
        const lift = -underside(rig, frame, true) * size;
        frame.position.y = Math.max(lift, Math.min(0, lift) * a.death ** 3);
      } else frame.position.y = a.death && lerp(lies[k], lies[k + 1], a.death * 3 - k);
      for (const j of rig.stay) j.position.y -= frame.position.y / size;
    },
  };
};

/** Top of the shape and its furthest point, as it was built. */
function extent({ layers, hidden }) {
  let [top, far] = [0, 0];
  for (const parts of layers.values()) for (const g of parts) {
    const { position: at, skinIndex } = g.attributes;
    for (let i = 0; i < at.count; i++) {
      if (hidden.has(skinIndex.getX(i))) continue;
      top = Math.max(top, at.getY(i));
      far = Math.max(far, Math.hypot(at.getX(i), at.getY(i), at.getZ(i)));
    }
  }
  return { top, far };
}

/** Height of its lowest parts as it is now; a few corners may stick out below. */
function underside({ joints, layers, hidden }, frame, exact = false) {
  frame.updateMatrixWorld(true);
  const down = frame.matrixWorld.clone().invert();
  const at = joints.map((j) => new THREE.Matrix4().multiplyMatrices(down, j.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(j.userData.rest.clone().negate())));
  const heights = [];
  let low = Infinity;
  for (const parts of layers.values()) for (const g of parts) {
    const { position, skinIndex, skinWeight } = g.attributes;
    for (let i = 0; i < position.count; i++) if (!hidden.has(skinIndex.getX(i))) {
      // The floor contact must follow the same blend as the visible skin.
      let y = 0;
      for (let k = 0; k < 4; k++) {
        const weight = skinWeight.getComponent(i, k);
        if (!weight) continue;
        const transform = at[skinIndex.getComponent(i, k)];
        y += weight * V.fromBufferAttribute(position, i).applyMatrix4(transform).y;
      }
      if (exact) low = Math.min(low, y);
      else heights.push(y);
    }
  }
  return exact ? low : Float32Array.from(heights).sort()[Math.floor(heights.length * 0.03)];
}

function feel(a, { time, attack, heavy, leap, cast, guard, hit, death, past, walk, stride }, size) {
  const up = Math.max(0, -attack);
  const down = Math.max(0, attack);
  const { draw, loose } = gesture(cast, past);
  const live = 1 - death;
  const go = walk * live;
  const tense = Math.max(up, draw);
  const burst = Math.max(down, loose);
  Object.assign(a, {
    time, guard, hit, death, past, live, go, tense, burst, draw, loose, sway: 0,
    wind: heavy || leap ? 0 : up, strike: heavy || leap ? 0 : down, rise: heavy ? up : 0, slam: heavy ? down : 0, crouch: leap ? up : 0, fly: leap ? down : 0,
    stride: stride / size, breath: Math.sin(time * 2) * live, shake: tremble(time, tense), calm: live * (1 - go) * (1 - Math.max(tense, burst, hit, guard)),
  });
}

const V = new THREE.Vector3();
const Q = new THREE.Quaternion();
/** Where a point of a joint's space is now, in the creature's own. */
function where(j, [x, y, z], out = V) {
  out.set(x, y, z);
  for (let o = j; o.userData.at; o = o.parent) out.multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);
  return out;
}
function turnOf(j, out = Q) {
  out.identity();
  for (let o = j; o.userData.at; o = o.parent) out.premultiply(o.quaternion);
  return out;
}

// ================================================================ moving any joint

const MOMENTS = ['rest', 'wind', 'strike', 'rise', 'slam', 'crouch', 'fly', 'draw', 'loose', 'guard', 'hit', 'death', 'go', 'live', 'calm', 'tense', 'burst', 'past'];
/** A misspelt moment would never move anything, and nobody would know why. */
function checked(who, moments) {
  for (const [name, by] of Object.entries(moments)) {
    if (!MOMENTS.includes(name)) throw new Error(`${who}: there is no moment "${name}", only ${MOMENTS.join(', ')}`);
    if (by && (!Array.isArray(by) || !by.every(Number.isFinite))) throw new Error(`${who}: ${name} wants a list of numbers, not ${JSON.stringify(by)}`);
  }
  return moments;
}
const FALLBACK = { rise: ['wind', 1], slam: ['strike', 1], crouch: ['wind', 0.6], fly: ['strike', 0.8], draw: ['wind', 0.7], loose: ['strike', 0.7] };
/**
 * Moves a joint by what the creature is doing: { wind: [rx, ry, rz, x, y, z, bigger], strike: [...], ... }, for any value
 * of `a` from 0 to 1, and `rest` for always. Trailing zeros can be left out. Heavy blows, leaps and spells follow wind and
 * strike when they are not given; `rise: 0` and the like stop that.
 */
export function pose(j, moments) {
  const all = { ...checked('pose', moments) };
  for (const [name, [from, k]] of Object.entries(FALLBACK)) if (all[name] === undefined && all[from]) all[name] = all[from].map((n) => n * k);
  const list = Object.entries(all).filter(([, v]) => v);
  return (a) => {
    for (const [name, [rx = 0, ry = 0, rz = 0, x = 0, y = 0, z = 0, more = 0]] of list) {
      const k = name === 'rest' ? 1 : a[name];
      if (!k) continue;
      j.rotation.x += rx * k;
      j.rotation.y += ry * k;
      j.rotation.z += rz * k;
      j.position.x += x * k;
      j.position.y += y * k;
      j.position.z += z * k;
      if (more) j.scale.multiplyScalar(Math.max(TINY, 1 + more * k));
    }
  };
}
/**
 * Makes a joint, and all that hangs on it, wider and higher: { draw: [0.2, 0.1], death: [0.4, -0.8] } is a fifth wider and a
 * tenth higher while it draws, and in the end a flat heap. The same moments as pose, `rest` too; nothing follows anything.
 */
export function stretch(j, moments) {
  const list = Object.entries(checked('stretch', moments));
  return (a) => {
    for (const [name, [wide = 0, high = 0]] of list) {
      const k = name === 'rest' ? 1 : a[name];
      if (!k) continue;
      const w = Math.max(TINY, 1 + wide * k);
      j.scale.x *= w;
      j.scale.y *= Math.max(TINY, 1 + high * k);
      j.scale.z *= w;
    }
  };
}
/** Swings a joint for ever: [rx, ry, rz, x, y, z] there and back, `speed` in radians per second. It stops in death. */
export const swing = (j, [rx = 0, ry = 0, rz = 0, x = 0, y = 0, z = 0], speed = 2, lag = 0) => (a) => {
  const k = Math.sin(a.time * speed - lag) * a.live;
  j.rotation.x += rx * k;
  j.rotation.y += ry * k;
  j.rotation.z += rz * k;
  j.position.x += x * k;
  j.position.y += y * k;
  j.position.z += z * k;
};
/** Swings a joint in step with the feet. Put it after the way of walking. `twice`: once for each foot instead of once for both. */
export const inStep = (j, [rx = 0, ry = 0, rz = 0, x = 0, y = 0, z = 0], { lag = 0, twice } = {}) => (a) => {
  const k = Math.sin((a.turns ?? 0) * TAU * (twice ? 2 : 1) - lag) * a.go;
  j.rotation.x += rx * k;
  j.rotation.y += ry * k;
  j.rotation.z += rz * k;
  j.position.x += x * k;
  j.position.y += y * k;
  j.position.z += z * k;
};
/**
 * Keeps a point of a joint, in the joint's own space, at least `r` above the ground by lifting the joint: the head of a
 * hammer, a hand, a pail. Put it after everything else that moves the joint and what carries it.
 */
export const above = (j, point = [0, 0, 0], r = 0.05) => (a) => {
  const low = r - where(j, point).y;
  if (low <= 0 || a.death) return;
  j.position.add(V.set(0, low, 0).applyQuaternion(turnOf(j.parent).invert()));
};
/** A head that looks about while nothing happens, in jerks like a bird or smoothly. */
export const glance = (j, { wide = 0.4, jerky = false, speed = 0.7 } = {}) => (a) => {
  const t = jerky ? Math.floor(a.time * speed * 2.2) * 2.4 : a.time * speed;
  j.rotation.y += Math.sin(t) * wide * a.calm;
  j.rotation.x += Math.sin(t * 1.7 + 1) * wide * 0.25 * a.calm;
};
/**
 * A chain of joints that hangs or trails: tail, braid, tentacle, chain, cloth. Each follows the one before a moment later.
 *   sway   [rx, ry, rz] of its idle swing        speed   radians per second      lag   how much later each joint is
 *   drag   turn about X in full walk             whip    turn about X or Y at the blow, first against it
 */
export const trail = (joints, { sway = [0, 0.2, 0], speed = 2, lag = 0.7, drag = 0, whip = [0, 0, 0], limp = [0, 0, 0] } = {}) => (a) => {
  joints.forEach((j, i) => {
    const k = Math.sin(a.time * speed - i * lag) * a.live + Math.sin(a.stride * 4 - i * lag) * a.go * 0.5;
    const w = a.burst - a.tense * 0.8;
    j.rotation.x += sway[0] * k + drag * a.go + whip[0] * w + limp[0] * a.death;
    j.rotation.y += sway[1] * k + whip[1] * w + limp[1] * a.death;
    j.rotation.z += sway[2] * k + whip[2] * w + limp[2] * a.death;
  });
};

/**
 * What a whole body does in every moment: breathe, draw back, lunge, duck, reel, fall. All ways of moving below take these.
 *   rear   how far it leans back and then forward, in radians      push   how far it moves with that
 *   sink   how deep it ducks before a leap                         twist  turn away from a blow, for things that swing an arm
 *   fall   side | back | front | sink: how it dies; it always comes to lie on the ground
 */
function heave(j, { rear = 0.3, push = 0.16, sink = 0.12, twist = 0, breathe = 0.012, fall = 'side' } = {}) {
  return (a) => {
    j.position.x += a.shake;
    j.position.y += a.breath * breathe - (a.crouch + a.guard) * sink + a.fly * sink * 0.7 + a.rise * sink * 0.4 - a.slam * sink * 0.8;
    j.position.z += (a.strike + a.slam + a.loose * 0.4 - a.wind * 0.8 - a.rise * 0.6 - a.draw * 0.5 - a.hit * 0.8) * push;
    j.rotation.x += (a.strike * 1.1 + a.slam * 1.4 + a.loose * 0.7 + a.crouch * 0.3 - a.wind - a.rise * 1.4 - a.draw * 0.7 - a.fly * 0.4) * rear - a.hit * 0.28 + a.guard * 0.14;
    j.rotation.y += (a.wind - a.strike) * twist;
    if (fall === 'side') j.rotation.z += a.death * 1.5;
    else if (fall === 'back') j.rotation.x -= a.death * 1.45;
    else if (fall === 'front') j.rotation.x += a.death * 1.4;
    else if (fall === 'sink') j.scale.set(1 + a.death * 0.2, 1 - a.death * 0.55, 1 + a.death * 0.2);
  };
}

// ================================================================ legs

/**
 * Feet that stand still on the ground while the body passes over them, and knees between them and their hips.
 * list: { s, from, hip, at: [x, z], phase, front } with front 1, 0 or -1 for forelegs, middle legs and hind legs
 */
function legs(rig, list, { step, lift, duty, bend, leg, color, shin, shoe, rear = 0, reach = 0 }) {
  const all = list.map((l) => {
    const foot = rig.joint(null, l.at[0], 0, l.at[1]);
    const knee = rig.joint(null, 0, 0, 0);
    const out = [bend[0] * l.s, bend[1], bend[2] * (l.front < 0 ? (bend[3] ?? 1) : 1)];
    const hip = l.from.userData.rest.toArray().map((n, i) => n + l.hip[i]);
    knee.position.set((hip[0] + l.at[0]) / 2 + out[0], hip[1] / 2 + out[1], (hip[2] + l.at[1]) / 2 + out[2]);
    knee.userData.rest.copy(knee.position);
    if (leg) {
      rig.span(l.from, l.hip, knee, [0, 0, 0], leg[0], leg[1], color, { seg: 5 });
      rig.span(knee, [0, 0, 0], foot, [0, 0.03, 0], leg[1], leg[2], shin ?? color, { seg: 5 });
    }
    if (shoe) rig.put(foot, [shoe(l.s, l.front)].flat(3));
    return { ...l, foot, knee, out, own: foot.userData.rest.clone().sub(l.from.userData.rest).toArray() };
  });
  const end = new THREE.Vector3();
  const flat = new THREE.Quaternion();
  rig.late.push((a) => {
    for (const { from, hip, foot, knee, out, own } of all) {
      const q = turnOf(from, flat);
      if (a.death) {
        // Dead legs belong to the body, wherever it rolls.
        where(from, own, end);
        end.y = Math.max(0.05, end.y);
        foot.position.lerp(end, a.death);
        foot.quaternion.slerp(q, a.death);
      }
      where(from, hip, end);
      knee.position.set(...out).applyQuaternion(q).add(end.add(foot.position).multiplyScalar(0.5));
      knee.position.y = Math.max(0.04, knee.position.y);
    }
  });
  return (a) => {
    const turns = (a.stride * duty) / step;
    a.turns = turns;
    a.sway = Math.sin(turns * TAU) * a.go;
    for (const { s, foot, at, phase, front } of all) {
      const [ahead, up] = footfall(turns + phase, step, duty);
      const lead = s > 0 ? 1 : -0.5;
      const ahoof = front > 0 ? a.rise : 0;
      foot.position.set(
        at[0] + s * (a.guard + a.crouch) * 0.04,
        up * lift * a.go + a.fly * (front < 0 ? 0.12 : 0.22) + ahoof * rear,
        at[1] + ahead * a.go + a.fly * (front || 0.4 * lead) * 0.22 + (front ? 0 : (a.strike + a.slam - (a.wind + a.rise) * 0.6) * lead * reach) + ahoof * rear * 0.15 - a.hit * 0.05,
      );
      foot.rotation.x += a.fly * (front < 0 ? 0.9 : -0.4) - up * 0.5 * a.go + ahoof * 0.7;
    }
  };
}
const legOptions = { step: 0.5, lift: 0.14, duty: 0.6, bend: [0, 0, 0.1] };

/**
 * Two legs. Everything in the space of `body` or on the ground, for the right side (x > 0); the left is its mirror.
 *   hip   [x, y, z] in the body         foot   [x, z] on the ground         shoe   (side) => parts, their sole at y = 0
 *   leg   [thigh, knee, ankle] radii    color, shin   of the leg            bend   [out, up, ahead] where the knee goes
 *   step  length of a step              lift   height of a step             bob, roll   how the body goes along
 */
export function twoLegs(rig, { body, hip, foot = [hip[0], 0], bob = 0.04, roll = 0.09, ...o }) {
  const walk = legs(rig, SIDES.map((s) => ({ s, from: body, hip: [s * hip[0], hip[1], hip[2]], at: [s * foot[0], foot[1]], phase: s > 0 ? 0.5 : 0, front: 0 })), { reach: 0.16, ...legOptions, ...o });
  const all = heave(body, o);
  return (a) => {
    walk(a);
    body.position.y += Math.abs(a.sway) * bob;
    body.rotation.z += a.sway * roll;
    body.rotation.x += a.go * 0.06;
    all(a);
  };
}

const GAITS = { trot: [0, 0.5, 0.5, 0], amble: [0, 0.5, 0.75, 0.25], bound: [0, 0.06, 0.5, 0.56] };
/**
 * Four legs. `body` carries the hind legs, `chest` (a joint of the body, or the body again) the forelegs.
 *   front, back   { hip: [x, y, z] in chest or body, foot: [x, z] }         gait   trot | amble | bound (hares, frogs)
 *   rear          how high the forefeet go before a heavy blow              arch   how much the back bends in a bound
 */
export function fourLegs(rig, { body, chest = body, front, back, gait = 'trot', bob = 0.03, roll = 0.03, arch = 0.25, rear = 0.4, ...o }) {
  const phases = GAITS[gait];
  const list = [[back, body, -1], [front, chest, 1]].flatMap(([l, from, f], k) => SIDES.map((s, i) => ({ s, from, hip: [s * l.hip[0], l.hip[1], l.hip[2]], at: [s * l.foot[0], l.foot[1]], phase: phases[k * 2 + i], front: f })));
  const bound = gait === 'bound';
  const walk = legs(rig, list, { ...legOptions, duty: bound ? 0.42 : 0.55, rear, ...o });
  const all = heave(body, { rear: 0.35, ...o });
  return (a) => {
    walk(a);
    if (bound) {
      const w = Math.cos((a.turns - 0.1) * TAU) * a.go;
      body.position.y += (0.5 - 0.5 * Math.cos(a.turns * TAU * 2)) * bob * a.go;
      body.rotation.x += w * arch * 0.6;
      if (chest !== body) chest.rotation.x -= w * arch;
    } else {
      body.position.y += Math.abs(a.sway) * bob;
      body.rotation.z += a.sway * roll;
    }
    all(a);
  };
}

/**
 * Six legs or more, or any other number: insects, crabs, things that walk on their roots.
 *   hips   [[x, y, z], ...] in the body, one side; or `ring: n` legs all round, `hip: [r, y]`, `foot: r`
 *   foot   how far beyond its hip each foot stands, as [out, ahead times its own z]
 */
export function manyLegs(rig, { body, hips, ring, hip, foot = [0.4, 1.5], bob = 0.02, ...o }) {
  const list = ring
    ? Array.from({ length: ring }, (_, i) => {
      const [x, z] = [Math.sin(((i + 0.5) / ring) * TAU), Math.cos(((i + 0.5) / ring) * TAU)];
      return { s: 1, from: body, hip: [x * hip[0], hip[1], z * hip[0]], at: [x * foot, z * foot], phase: (i % 2) * 0.5, front: 0, way: [x, z] };
    })
    : hips.flatMap(([x, y, z], i) => SIDES.map((s) => ({ s, from: body, hip: [s * x, y, z], at: [s * (x + foot[0]), z * foot[1]], phase: ((i + (s > 0 ? 1 : 0)) % 2) * 0.5, front: 0 })));
  const bend = o.bend ?? [0.12, 0.3, 0];
  const walk = ring ? list.map((l) => legs(rig, [l], { ...legOptions, step: 0.4, ...o, bend: [l.way[0] * bend[0], bend[1], l.way[1] * bend[0]] })) : [legs(rig, list, { ...legOptions, step: 0.4, ...o, bend })];
  const all = heave(body, { rear: 0.2, fall: 'back', ...o });
  return (a) => {
    for (const w of walk) w(a);
    body.position.y += Math.sin(a.turns * TAU * 2) * bob * a.go;
    all(a);
  };
}

/**
 * An arm: a hand joint in the space of `from`, and an elbow that follows it. Move the hand with pose(arm.hand, ...).
 *   s   side, -1 or 1        shoulder, hand   [x, y, z] for the right side        r   [shoulder, elbow, wrist] radii
 *   bend   [out, up, ahead]: where the elbow goes
 */
export function arm(rig, { s = 1, from, shoulder, hand, r = [0.07, 0.06, 0.05], color, sleeve = color, bend = [0.08, -0.05, -0.08] }) {
  const root = [s * shoulder[0], shoulder[1], shoulder[2]];
  const palm = rig.joint(from, s * hand[0], hand[1], hand[2]);
  const mid = () => [0, 1, 2].map((i) => (root[i] + palm.position.getComponent(i)) / 2 + bend[i] * (i ? 1 : s));
  const elbow = rig.joint(from, ...mid());
  rig.span(from, root, elbow, [0, 0, 0], r[0], r[1], sleeve, { seg: 6 });
  rig.span(elbow, [0, 0, 0], palm, [0, 0, 0], r[1], r[2], color, { seg: 6 });
  rig.late.push(() => elbow.position.set(...mid()));
  return { s, hand: palm, elbow };
}

// ================================================================ without legs

/** Turns something that stands on the ground about the edges of its w x d foot, so that no corner sinks into the floor. */
export function tip(j, rx, rz, w, d) {
  const [cx, cz] = [Math.cos(rx), Math.cos(rz)];
  j.rotation.x += rx;
  j.rotation.z += rz;
  j.position.y += (Math.abs(Math.sin(rx)) * d + Math.abs(Math.sin(rz)) * w) / 2;
  j.position.z += (Math.sign(rx) * d * (1 - cx)) / 2;
  j.position.x -= (Math.sign(rz) * w * (1 - cz)) / 2;
}
/** Falls over like a cupboard: slowly, then all at once, with a small bounce. */
const topple = (k) => (k < 0.75 ? (k / 0.75) ** 2.6 : 1 - Math.sin(((k - 0.75) / 0.25) * Math.PI) * 0.07);

/**
 * Things that have no legs and walk all the same, from corner to corner: cupboards, statues, chess pieces, headstones.
 *   base   a joint at (0, 0, 0) that carries everything       w, d   size of its foot
 *   rock   how far it leans at each step                      bow    how far it bows in a blow, in radians
 *   fall   back | front | side
 */
export function march(rig, { base, w, d, step = 0.6, rock = 0.14, turn = 0.2, bow = 0.5, jump = 0.3, fall = 'back' }) {
  return (a) => {
    a.turns = a.stride / (step * 2);
    a.sway = Math.sin(a.turns * TAU) * a.go;
    const end = topple(a.death) * (Math.PI / 2);
    const lean = (a.strike + a.slam * 1.5 + a.loose * 0.5 - a.wind * 0.6 - a.rise * 0.8 - a.draw * 0.4 - a.crouch * 0.4 + a.fly * 0.3) * bow - a.hit * 0.25 - a.guard * 0.12;
    base.position.x += a.shake;
    base.position.y += a.fly * jump * 0.5;
    base.rotation.y += Math.cos(a.turns * TAU) * turn * a.go;
    tip(base, lean * a.live + (fall === 'back' ? -end : fall === 'front' ? end : 0), a.sway * rock + (fall === 'side' ? end : 0), w, d);
  };
}

/**
 * Hopping on one foot or on none: jars, stamps, mushrooms, fleas. Lands flat and springs up again.
 *   base     a joint at (0, 0, 0) that carries everything      far, high   length and height of a hop
 *   squash   how much it gives when it lands, 0 for iron       pound       how high it goes before a heavy blow
 *   lean     how much it nods on the way                       rear        how far it leans back before a blow, in radians
 *   w, d     size of its foot                                  fall        back | front | side | sink
 */
export function hop(rig, { base, far = 0.9, high = 0.35, squash = 0.2, pound = 0.4, lean = 0.14, rear = 0.3, w = 0.5, d = w, fall = 'side' }) {
  const duty = 0.34;
  return (a) => {
    a.turns = a.stride / far;
    const t = a.turns - Math.floor(a.turns);
    const [ahead, up] = footfall(a.turns, far * duty, duty);
    a.sway = up * a.go;
    const land = t < duty ? Math.sin((t / duty) * Math.PI) * a.go : 0;
    const nod = t < duty ? 0 : -Math.cos(((t - duty) / (1 - duty)) * Math.PI) * a.go;
    const flat = Math.max(land, a.crouch, a.wind * 0.6, a.draw * 0.7, a.guard) * squash + Math.max(a.strike, a.slam) * squash * 0.8 + (fall === 'sink' ? a.death * 0.6 : 0);
    const long = (up * a.go * 0.5 + a.fly * 0.7 + a.loose * 0.6 + a.rise * 0.5) * squash;
    base.scale.set(1 + flat * 0.5 - long * 0.3, 1 - flat + long, 1 + flat * 0.5 - long * 0.3);
    base.position.x += a.shake;
    base.position.y += up * high * a.go + a.rise * pound;
    base.position.z += ahead * a.go + (a.strike + a.slam) * 0.12 - a.wind * 0.1;
    const end = fall === 'sink' ? 0 : topple(a.death) * (Math.PI / 2);
    tip(base, nod * lean + a.strike * 0.35 - (a.wind + a.rise + a.crouch * 0.8 + a.draw * 0.7) * rear + a.loose * 0.15 - a.hit * 0.25 + (fall === 'back' ? -end : fall === 'front' ? end : 0), fall === 'side' ? end : 0, w, d);
  };
}

/**
 * Snakes, worms, eels, ribbons: a line of joints that winds along the way its head has taken.
 *   spine   [[y, z], ...] from the head to the tail, where the middle of the body lies at rest; z must fall
 *   wave    length of one winding        amp    how wide it winds         rear   how high the front goes before a blow
 * Returns { joints, base, weigh, move }: hang the body on it with rig.soft(s.base, [part(hull(...), ...)], s.weigh).
 */
export function slither(rig, { spine, wave = 1.6, amp = 0.16, rear = 0.35, lunge = 0.6, low = 0.1 }) {
  const base = rig.joint(null, 0, 0, 0);
  const joints = spine.map(([y, z]) => rig.joint(base, 0, y, z));
  const n = joints.length - 1;
  const k = TAU / wave;
  const move = (a) => {
    a.sway = Math.sin(a.stride * k) * a.go;
    joints.forEach((j, i) => {
      const [y, z] = spine[i];
      const front = (1 - i / n) ** 1.6;
      const wide = amp * (0.35 + 0.65 * Math.min(1, (i / n) * 2)) * (1 - a.fly * 0.7);
      const at = (z + a.stride) * k + Math.sin(a.time * 0.9) * 0.25 * a.live;
      const up = a.wind + a.rise * 1.5 + a.draw * 0.8 + a.crouch * 0.3;
      const out = a.strike + a.slam + a.fly * 0.6 + a.loose * 0.5;
      j.position.x += Math.sin(at) * wide + a.shake * front;
      j.position.y = lerp(Math.max(Math.min(y, low), y + a.breath * 0.02 * front + up * rear * front - out * rear * 0.5 * front - a.guard * y * 0.4 * front), low, a.death);
      j.position.z += (out * lunge - up * lunge * 0.5 - a.hit * 0.2) * front;
      j.rotation.y += Math.atan(Math.cos(at) * wide * k) * (1 - front * 0.6);
      j.rotation.x += (out * 0.5 - up * 0.35 - a.hit * 0.4) * front;
      j.rotation.z += ease(Math.min(1, Math.max(0, a.death * 1.6 - (i / n) * 0.6))) * Math.PI * 0.85;
    });
  };
  return { base, joints, move, weigh: along(2, joints, spine.map(([, z]) => z)) };
}

/** Joints for a pair of wings at [x, y, z] of the body, right side: { s, arm, tip }, the tip `reach` further out. Build in the plane of the ground: that is the side the fight sees. */
export const wingPair = (rig, body, [x, y, z], reach) => SIDES.map((s) => {
  const root = rig.joint(body, s * x, y, z);
  root.rotation.order = 'YXZ';
  const end = rig.joint(root, s * reach, 0, 0);
  end.rotation.order = 'YXZ';
  return { s, arm: root, tip: end };
});
/**
 * On wings. Before a blow they close over its back, with it they beat down.
 *   beat   beats per second        spread   how far up they go         dive   how deep it comes down when it strikes
 *   fold   how far they close, 0 for stiff wings
 */
export function flight(rig, { body, wings, beat = 1.6, spread = 0.7, dive = 0.3, fold = 1, bob = 0.07, ...o }) {
  const all = heave(body, { rear: 0.4, push: 0.22, sink: 0, fall: 'none', ...o });
  return (a) => {
    const still = 1 - Math.max(a.tense, a.burst, a.guard) * 0.85;
    const w = a.time * beat * TAU;
    const up = Math.sin(w) * a.live * still;
    const late = Math.sin(w - 0.9) * a.live * still;
    const shut = (Math.max(a.wind, a.rise, a.draw) + a.crouch * 0.7) * fold;
    body.position.y += -up * bob + Math.sin(a.time * 1.4) * 0.05 * a.live + a.tense * 0.18 - (a.strike + a.slam * 1.2 + a.fly) * dive - a.guard * 0.12;
    body.position.x += Math.sin(a.time * 1.1) * 0.06 * a.calm;
    all(a);
    body.rotation.x += a.go * 0.2;
    body.rotation.y += a.death * (2 - a.death) * 1.4;
    body.rotation.z += Math.sin(a.time * 1.1) * 0.08 * a.calm + Math.sin(a.death * 15) * 0.3 * a.live;
    for (const { s, arm: root, tip: end } of wings) {
      const lift = 0.15 + up * spread + shut * 1.15 - a.burst * 0.4 - a.guard * 0.4 + a.hit * 0.6;
      root.rotation.x -= body.rotation.x * 0.5 * a.live;
      root.rotation.y += s * (a.fly * 0.7 + a.guard * 0.3 + a.death * 0.2);
      root.rotation.z += s * lerp(lift, 0.04 + (s > 0 ? 0.1 : 0), a.death);
      end.rotation.y += s * a.fly * 0.3;
      end.rotation.z += s * lerp(late * spread * 0.7 + shut * 0.3 - a.burst * 0.25, -0.05, a.death);
    }
  };
}

/**
 * Hanging in the air without wings: ghosts, lanterns, eyes, books. Leans into its way and sinks to the ground in the end.
 *   bob    how much it goes up and down        lean   into the walk         fall, rear, push   as in the other ways
 */
export function float(rig, { body, bob = 0.07, lean = 0.22, speed = 1.7, ...o }) {
  const all = heave(body, { rear: 0.35, push: 0.24, sink: 0.2, breathe: 0, ...o });
  return (a) => {
    body.position.y += Math.sin(a.time * speed) * bob * a.live * (1 - a.tense * 0.8) + a.tense * 0.1;
    body.rotation.x += a.go * lean;
    body.rotation.z += Math.sin(a.time * speed * 0.6) * 0.05 * a.live;
    all(a);
  };
}

/**
 * Wheels, barrels, coins, balls. `wheel`, a joint of `body`, turns about its X axis as far as the way it goes.
 *   body   a joint at (0, r, 0), in the middle of the wheel; it does not turn        r   radius of the wheel
 */
export function roll(rig, { body, wheel, r, rear = 0.25 }) {
  return (a) => {
    a.turns = a.stride / (r * TAU);
    a.sway = Math.sin(a.stride * 2) * a.go;
    wheel.rotation.x += a.stride / r - (a.wind + a.crouch * 1.6 + a.rise + a.draw * 0.5) * 0.9 + (a.strike + a.slam + a.fly * 2.4) * 1.6;
    body.position.x += a.shake;
    body.position.y += a.rise * 0.35 + a.fly * 0.06 + a.breath * 0.005;
    body.position.z += (a.strike + a.slam) * 0.22 - (a.wind + a.crouch * 1.5) * 0.18 - a.hit * 0.12;
    body.rotation.x += (a.strike * 0.8 + a.slam - a.wind - a.rise - a.crouch * 0.5) * rear - a.hit * 0.2 + a.go * 0.06;
    // It runs down like a coin: round and round, flatter and flatter.
    const down = topple(a.death);
    body.rotation.y += a.death * 2.4;
    body.rotation.z += a.sway * 0.08 + down * (Math.PI / 2) * 0.98;
  };
}

/**
 * Many small things that act as one: bees, coins, leaves, letters, sparks.
 *   parts   (i) => parts of one of them, at its own origin             at     [y, r] height of the middle and size of the cloud
 *   speed   of the circling                                            face   they look where they fly
 * They draw into a ball before a blow, shoot forward in it, spread to a ring in a spell and fall to the ground in the end.
 */
export function swarm(rig, n, parts, { at: [y, r], speed = 1.4, face = true, thick = 0.45, far = 1.2 }) {
  const all = Array.from({ length: n }, (_, i) => {
    const j = rig.joint(null, Math.sin(i * 2.4) * r * 0.8, y + Math.sin(i * 1.7) * r * thick, Math.cos(i * 2.4) * r * 0.8);
    rig.put(j, [parts(i)].flat(3));
    return { j, a0: i * 2.4, orbit: 0.45 + 0.55 * ((i * 0.618) % 1), up: Math.sin(i * 1.7), pace: (i % 3 ? 1 : -0.8) * (0.8 + 0.4 * ((i * 0.37) % 1)), k: i / n };
  });
  return (a) => {
    const ball = Math.max(a.wind, a.rise, a.crouch, a.draw * 0.6);
    const dart = Math.max(a.strike, a.fly);
    for (const { j, a0, orbit, up, pace, k } of all) {
      const w = a0 + a.time * speed * pace * (1 + ball * 0.6) * a.live;
      const wide = r * orbit * (1 - ball * 0.65 - dart * 0.55 + a.loose * 0.7 + a.slam * 0.6 + a.hit * 0.5 + a.death * 0.5);
      const drop = Math.min(1, a.death * (1.3 + k)) ** 2;
      j.position.set(
        Math.sin(w) * wide + a.shake * 2,
        lerp(y + up * r * thick * (1 - ball * 0.5 - a.slam * 0.8) + Math.sin(a.time * 3 + a0) * 0.04 + a.rise * 0.6 - (dart * 0.3 + a.slam * 0.7) * y * 0.6 - a.guard * y * 0.25, 0.05, drop),
        Math.cos(w) * wide * (1 + dart) + (dart * (1 - k * 0.7) - ball * 0.25) * far - a.go * k * 0.35,
      );
      if (face) j.rotation.y += w + (pace > 0 ? Math.PI / 2 : -Math.PI / 2);
      j.rotation.z += Math.sin(a.time * 5 + a0) * 0.2 * a.live + drop * 1.4;
    }
  };
}

// ================================================================ small things most creatures need

/**
 * Two eyes that shine out of dark sockets, and blink. at: [x, y, z] of the right one in the space of `head`, on its skin.
 *   look   round | slit | angry | sad | wide        r   half their width        turn   how far each looks outwards
 *   one    true: a single eye in the middle
 */
export function eyes(rig, head, [x, y, z], { r = 0.06, look = 'round', color = '#ffd45a', socket = '#2a2034', turn = 0.3, tilt = -0.1, one = false } = {}) {
  const shapes = {
    round: Array.from({ length: 14 }, (_, i) => [Math.sin((i / 14) * TAU) * 0.94, Math.cos((i / 14) * TAU) * 1.04]),
    wide: Array.from({ length: 16 }, (_, i) => [Math.sin((i / 16) * TAU) * 1.16, Math.cos((i / 16) * TAU) * 1.07]),
    slit: [[-1, 0.1], [0, 0.42], [1, 0.1], [0, -0.32]],
    angry: [[-1, -0.05], [-0.7, 0.2], [1, 0.75], [0.9, -0.25], [0, -0.6]],
    sad: [[-1, 0.55], [0.9, 0.15], [0.9, -0.25], [0, -0.6], [-0.9, -0.2]],
  };
  const lids = [];
  for (const s of one ? [1] : SIDES) {
    // The shapes have their inner corner on the left.
    const outline = (k) => shapes[look].map(([u, v]) => [u * r * k * s, v * r * k]);
    const place = (dz) => ({ p: [one ? 0 : s * x, y, z + dz], r: [tilt, one ? 0 : s * turn, 0], ao: 0 });
    rig.put(head, [part(plate(outline(1.5), 0.03), socket, place(0))]);
    const lid = rig.joint(head, one ? 0 : s * x, y, z);
    lid.userData.eye = r;
    rig.shine(lid, [lit(plate(outline(0.95), 0.03), color, { ...place(0.018), p: [0, 0, 0.018] })]);
    if (look === 'round' || look === 'wide') {
      const angle = [tilt, one ? 0 : s * turn, 0];
      const at = (x, y, z) => {
        const pt = new THREE.Vector3(x, y, z).applyEuler(new THREE.Euler(...angle));
        return [pt.x, pt.y, pt.z + .018];
      };
      rig.put(lid, [part(new THREE.CircleGeometry(r, 14), '#191829', {
        p: at(0,0,.017), r: angle, s: [.54,.72,1], ao: 0, vary: 0,
      })]);
      rig.shine(lid, [lit(new THREE.CircleGeometry(.205*r, 8), '#fffae5', {
        p: at(-.19*r,.31*r,.019), r: angle,
      }), lit(new THREE.CircleGeometry(.094*r, 6),color,{p:at(.17*r,-.32*r,.019), r:angle})]);
    }
    lids.push(lid);
  }
  return (a) => {
    const t = a.time % 4.3;
    const shut = Math.max(t < 0.16 ? Math.sin((t / 0.16) * Math.PI) : 0, a.hit * 0.8, a.death > 0.6 ? 1 : 0);
    for (const lid of lids) lid.scale.y = Math.max(0.05, 1 - shut) * (1 + a.tense * 0.25);
  };
}

/**
 * Something that leaves the body with a spell or a heavy blow and is gone again: dust, spores, ink, sparks, feathers.
 * parts are built where they are at their widest, round `at`; it goes `to` further on the way.
 */
export function spray(rig, parts, { at = [0, 0.5, 0], to = [0, 0.1, 0.5], light = false, heavy = false } = {}) {
  const j = rig.joint(null, ...at);
  rig.hidden.add(j.userData.bone);
  if (light) rig.shine(j, parts);
  else rig.put(j, parts);
  return (a) => {
    const now = Math.max(a.loose, heavy ? a.slam : 0);
    const k = now > 0 ? (a.past ? 0.35 + 0.65 * Math.min(1, a.past * 1.5) : now * 0.35) : 0;
    const gone = a.past > 0.66 ? 1 - (a.past - 0.66) / 0.34 : 1;
    j.scale.setScalar(Math.max(TINY, k * gone));
    j.position.x += to[0] * k;
    j.position.y += to[1] * k;
    j.position.z += to[2] * k;
    j.rotation.y += k * 0.7;
  };
}

/**
 * What is left on the ground when it dies, growing out of the fall: a puddle, a heap of sand, loose thread. `parts` are
 * built on the ground (y from 0) round `at` [x, z], and grow while `death` goes from `from` to `till`. Not in light: that
 * goes out with the creature.
 */
export function remains(rig, parts, { at: [x, z] = [0, 0], from = 0.2, till = 0.8 } = {}) {
  const j = rig.joint(null, x, 0, z);
  rig.hidden.add(j.userData.bone);
  rig.stay.push(j);
  rig.put(j, parts);
  return (a) => j.scale.setScalar(Math.max(TINY, ease(Math.min(1, Math.max(0, (a.death - from) / (till - from))))));
}

/** Cloth, leaf, page, fin: (u, v) => [x, y, z] with u and v from 0 to 1, to be seen from both sides. */
export function cloth(at, across = 3, down = 4) {
  const front = [...sheet(at, across, down).attributes.position.array];
  const back = [...sheet((u, v) => at(1 - u, v), across, down).attributes.position.array];
  return mesh([...front, ...back]);
}
/**
 * A robe, a skirt, a bell of cloth, seen from both sides: `n` folds, each as deep as `deep` times its radius, and
 * `profile` [[y, radius], ...] from the top down. a0 to a1 leaves a gap: 0 is in front, a turn is TAU.
 */
export const folds = (n, profile, deep = 0.1, a0 = 0, a1 = TAU) => cloth((u, v) => {
  const k = v * (profile.length - 1);
  const i = Math.min(profile.length - 2, Math.floor(k));
  const [y, r] = [0, 1].map((c) => lerp(profile[i][c], profile[i + 1][c], k - i));
  const a = a0 + (a1 - a0) * u;
  const wide = r * (1 + (Math.round(u * n * 2) % 2 ? deep : -deep) * (0.3 + v * 0.7));
  return [Math.sin(a) * wide, y, Math.cos(a) * wide];
}, n * 2, profile.length - 1);

/**
 * Parts of a hand for the joint that arm() gives: a palm, fingers that reach ahead, and a thumb on the inner side.
 *   s   side, as in arm        r   of the palm        fingers   how many        long   times the usual length
 *   curl   which way the fingers bend: 1 up, as if to be given something; -1 down, as claws
 */
export function hand(s, color, { r = 0.13, fingers = 3, long = 1, curl = -0.6 } = {}) {
  const finger = (x, turn, reach) => {
    const at = (out, up) => [x + Math.sin(turn) * out * r * long, up * curl * r, Math.cos(turn) * out * r * long];
    return part(tube([at(0.3, 0), at(1.5 * reach, 0.35), at(2.1 * reach, 1.3)], (t) => r * (0.34 - t * 0.12), { sides: 4, steps: 3 }), color);
  };
  return [
    part(ico(r, 0), color, { s: [1.1, 0.8, 1.1] }),
    ...Array.from({ length: fingers }, (_, i) => {
      const k = fingers > 1 ? (i / (fingers - 1)) * 2 - 1 : 0;
      return finger(k * r * 0.75, k * 0.3, 1 - Math.abs(k) * 0.12);
    }),
    finger(-s * r * 0.6, -s * 1.1, 0.75),
  ];
}
