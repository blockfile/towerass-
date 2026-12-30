/**
 * People in the town. Forty of them have to fit into one frame, so each is drawn as a single skinned mesh: the jointed
 * hero from three/humanoid.js, baked together, with every joint as a bone. Gear, colours and clips stay the same.
 *   Wardrobe   the one material and one baked body per class and gear, shared by everyone who looks alike
 *   Figure     one person: mesh, pose, gait, clips
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { weaponHere } from '../three/forge/load.js';
import { SPRINT, TOWN_SPEED } from '@ascension/shared';
import { characterLight } from '../three/atelier.js';
import { travelPose } from '../three/travel.js';
import { buildHero, clipOf, layFeathers, poseHumanoid } from '../three/humanoid.js';
import { clamp, damp, lerp, smoothstep, solidMaterial } from '../three/kit.js';
import { coverage } from '../three/surfaces.js';

const TAU = Math.PI * 2;
const IDENTITY = new THREE.Matrix4();

// ================================================================ baking

/** Nobody walks through town with a drawn sword: weapons go on the back or the belt. */
function stow({ joints: j }, classId) {
  if (classId === 'monk') return;
  const held = (joint) => joint.children.find((o) => o.isGroup && !Object.values(j).includes(o));
  const put = (parent, o, p, r) => {
    parent.add(o);
    o.position.set(...p);
    o.rotation.set(...r);
  };
  const main = held(j.lute ?? j.handR);
  if (classId === 'warrior') {
    put(j.chest, main, [-0.33, 0.72, -0.25], [0, 0, -2.62]);
    put(j.chest, held(j.foreL), [0.02, 0.27, -0.32], [0.06, Math.PI, 0]);
  } else if (classId === 'assassin') {
    put(j.hips, main, [-0.2, 0.05, -0.1], [-2.6, 0, -0.25]);
    put(j.hips, held(j.handL), [0.2, 0.05, -0.1], [-2.6, 0, 0.25]);
  } else if (classId === 'archer') put(j.chest, main, [0, 0.26, -0.38], [0, 0, 0.75]);
  else if (classId === 'necromancer') put(j.chest, main, [-.047, .226, -.324], [.14, Math.PI, .28]);
  else if (classId === 'mage') put(j.chest, main, [0.02, 0.08, -0.32], [0, 0, 0.5]);
  // The lute shows its face, neck over the right shoulder.
  else if (classId === 'bard') put(j.chest, main, [0.06, 0.1, -0.3], [0.08, Math.PI, 0.55]);
  else put(j.chest, main, [0.12, 0.08, -0.31], [0, 0, 0.45]);
}
function disarm({ joints: j }) {
  for (const joint of [j.handR, j.handL, j.foreL, j.lute].filter(Boolean)) for (const o of [...joint.children]) if (o.isGroup && !Object.values(j).includes(o)) o.removeFromParent();
}

/** One geometry for a whole body. `fab` holds metalness, roughness and whether the facet glows. */
function bakeBody(classId, look, armed) {
  const model = buildHero(classId, look, { stowed: true });
  if (armed) stow(model, classId);
  else disarm(model);
  const root = model.object;
  // What only a great skill lights up is dark here, and a feather has no bones of its own.
  model.surge?.(0);
  layFeathers(model.feathers);
  const moving = [...Object.values(model.joints), ...model.capeSegs];
  if (armed && model.orb) {
    // A staff's stone turns by itself, so it needs a bone of its own.
    const hub = new THREE.Group();
    hub.position.copy(model.orb.position);
    model.orb.parent.add(hub);
    model.orb.position.set(0, 0, 0);
    hub.add(model.orb);
    moving.push(hub);
    model.orbBone = hub;
  }
  root.updateMatrixWorld(true);
  const keep = new Set([root]);
  for (const m of moving) for (let o = m; !keep.has(o); o = o.parent) keep.add(o);
  const bones = [];
  const meshes = [];
  root.traverse((o) => {
    if (keep.has(o)) bones.push(o);
    if (o.isMesh && o.visible) meshes.push(o);
  });

  const pieces = meshes.map((mesh) => {
    let at = mesh.parent;
    while (!keep.has(at)) at = at.parent;
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(name)) g.deleteAttribute(name);
    g.applyMatrix4(mesh.matrixWorld);
    const n = g.attributes.position.count;
    const { color, metalness = 0, roughness = 1 } = mesh.material;
    const glows = mesh.material.isMeshBasicMaterial ? 1 : 0;
    const tint = g.attributes.color ?? new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3);
    for (let i = 0; i < n; i++) tint.setXYZ(i, tint.getX(i) * color.r, tint.getY(i) * color.g, tint.getZ(i) * color.b);
    g.setAttribute('color', tint);
    g.setAttribute('fab', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [metalness, roughness, glows][i % 3]), 3));
    // The moving fabric already has joint weights. Remap its local joint
    // numbers into the town skeleton before batching it with the armour.
    if (mesh.isSkinnedMesh) {
      const remap = mesh.skeleton.bones.map(joint => bones.indexOf(joint));
      const { skinIndex, skinWeight } = mesh.geometry.attributes;
      const jointIds = Uint8Array.from(skinIndex.array, id => remap[id]);
      const weights = Uint8Array.from(skinWeight.array, w => Math.round(w * 255));
      for (let i = 0; i < weights.length; i += 4) weights[i + 1] = 255 - weights[i];
      g.setAttribute('skinIndex', new THREE.BufferAttribute(jointIds, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4, true));
      return g;
    }
    const bone = bones.indexOf(at);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint8Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : bone)), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(Uint8Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 255)), 4, true));
    return g;
  });
  const geometry = mergeGeometries(pieces);
  const inverses = bones.map((b) => b.matrixWorld.clone().invert());
  const indexOf = (o) => bones.indexOf(o);
  const plan = {
    geometry, inverses, root, height: model.height, drape: model.drape,
    joints: Object.fromEntries(Object.entries(model.joints).map(([name, o]) => [name, indexOf(o)])),
    capeSegs: model.capeSegs.map(indexOf),
    orb: model.orbBone ? indexOf(model.orbBone) : -1,
  };
  // What is left of the model is its bare skeleton, to be copied for each wearer.
  for (const m of meshes) m.removeFromParent();
  root.traverse((o) => {
    for (const c of [...o.children]) if (!keep.has(c)) c.removeFromParent();
  });
  return plan;
}

/**
 * The lit, faceted material of the heroes, with metal, cloth and glow told apart per facet instead of per mesh.
 * Whoever stands between the camera and `mine`, my hero's place in the view, is seen through.
 */
function bodyMaterial(mine) {
  const m = solidMaterial({ flatShading: false, alphaToCoverage: true });
  m.onBeforeCompile = (s, renderer) => {
    characterLight(s);
    s.uniforms.uMine = mine;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fab;\nvarying vec3 vFab;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFab = fab;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFab;\nuniform vec3 uMine;')
      .replace('#include <clipping_planes_fragment>', `if (vViewPosition.z < uMine.z - 1.) {
        vec2 off = (vViewPosition.xy / vViewPosition.z - uMine.xy / uMine.z) * uMine.z;
        float whole = .22 + .78 * smoothstep(.7, 1.7, length(off * vec2(1., .7)));
        ${coverage(renderer, 'whole')}
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFab.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFab.x;')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, diffuseColor.rgb, vFab.z );\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'town-body';
  return m;
}

export class Wardrobe {
  constructor() {
    this.mine = { value: new THREE.Vector3() };
    this.material = bodyMaterial(this.mine);
    this.bodies = new Map();
  }
  /** Is this body already baked, so that another wearer costs next to nothing? */
  has(classId, look, armed = true) {
    return this.bodies.has(this.key(classId, look, armed));
  }
  key(classId, look, armed) {
    return JSON.stringify([classId, armed, look ?? {}, weaponHere(look)]);
  }
  take(classId, look, armed) {
    const key = this.key(classId, look, armed);
    let body = this.bodies.get(key);
    if (!body) this.bodies.set(key, (body = { ...bakeBody(classId, look ?? {}, armed), key, wearers: 0 }));
    body.wearers += 1;
    return body;
  }
  giveBack(body) {
    body.wearers -= 1;
    if (body.wearers > 0) return;
    body.geometry.dispose();
    this.bodies.delete(body.key);
  }
  dispose() {
    for (const b of this.bodies.values()) b.geometry.dispose();
    this.bodies.clear();
    this.material.dispose();
  }
}

// ================================================================ how people stand and walk here

/** Standing about, not waiting for a blow. */
const AT_EASE = {
  warrior: { chest: [-0.03, -0.05, 0], head: [0.03, 0.03, 0], armR: [0.02, 0, -0.2], foreR: [-0.3, 0, 0.1], armL: [0.05, 0, 0.2], foreL: [-0.26, 0, -0.1], legR: [0.03, -0.15, -0.09], legL: [-0.06, 0.15, 0.09], shinL: [0.06, 0, 0] },
  assassin: { hips: [0, 0.18, 0.04], chest: [0.06, -0.12, -0.05], head: [0, -0.06, 0], armR: [0.12, 0, -0.32], foreR: [-0.85, 0, 0.55], armL: [0.08, 0, 0.14], foreL: [-0.3, 0, 0], legR: [0.02, -0.1, -0.12], legL: [-0.14, 0.2, 0.06], shinL: [0.2, 0, 0] },
  monk: { chest:[.01,.12,0], head:[0,-.1,0], armR:[-.13,0,-.22], foreR:[-.55,0,.28], armL:[-.12,0,.24], foreL:[-.62,0,-.25] },
  necromancer: { chest: [.035,.14,-.03], head: [.083,-.15,.02], armR: [-.34,0,-.28], foreR: [-.9,0,.63], armL: [-.15,0,.27], foreL: [-.36,0,-.12], legR: [.065,0,-.046], legL: [-.083,0,.052] },
  mage: { chest: [-0.02, 0.06, 0], head: [0.04, -0.04, 0], armR: [-0.42, 0, 0.02], foreR: [-1.2, 0, 0.62], armL: [-0.42, 0, -0.02], foreL: [-1.15, 0, -0.62], legR: [0.03, 0, -0.03], legL: [-0.03, 0, 0.03] },
  cleric: { chest: [0, -0.04, 0], head: [0.05, 0.03, 0], armR: [-0.3, 0, 0.02], foreR: [-0.95, 0, 0.6], armL: [-0.3, 0, -0.02], foreL: [-0.9, 0, -0.6], legR: [0.04, 0, -0.03], legL: [-0.05, 0, 0.03] },
  // One hand on the strap, one on the hip.
  archer: { hips: [0, .15, 0], chest: [0, .1, 0], head: [0, -.2, 0], armR: [.1, 0, -.16], foreR: [-.45, 0, .5], armL: [.1, 0, .28], foreL: [-1.2, 0, -.7], legR: [.05, -.22, -.11], legL: [-.1, .26, .12] },
  bard: { hips: [0, -0.16, -0.04], chest: [-0.03, 0.1, 0.05], head: [0.02, 0.08, 0.05], armR: [0.22, 0, -0.62], foreR: [-0.75, 0, 1.15], armL: [-0.5, 0, 0.06], foreL: [-1.95, 0, -0.62], legR: [0.04, -0.12, -0.08], legL: [-0.12, 0.2, 0.1], shinL: [0.14, 0, 0] },
};
const ARMS = ['armR', 'foreR', 'handR', 'armL', 'foreL', 'handL'];

/**
 * Walk and run, laid over the standing pose by `w` (0 = standing still). `f` is the step cycle in radians; the right leg is
 * furthest forward at a quarter turn. `run` goes from a stroll to full speed; `skip` names joints a gesture is using,
 * and a robe takes shorter steps.
 */
const GAIT = {};
function gait(j, f, w, run, bank, skip, robed) {
  const s = Math.sin(f);
  const c = Math.cos(f);
  const reach = robed ? lerp(.24, .32, run) : lerp(.4, .82, run);
  const lift = robed ? lerp(.24, .36, run) : lerp(.55, 1.35, run);
  const bent = lerp(0.08, 0.3, run);
  const lean = lerp(0.03, 0.2, run);
  const swing = lerp(0.38, 0.85, run);
  const elbow = lerp(-0.35, -1.45, run);
  GAIT.legR = [-reach * s - 0.14 * run, 0, -0.03];
  GAIT.legL = [reach * s - 0.14 * run, 0, 0.03];
  GAIT.shinR = [bent + lift * Math.max(0, Math.cos(f + 0.25)), 0, 0];
  GAIT.shinL = [bent + lift * Math.max(0, -Math.cos(f + 0.25)), 0, 0];
  GAIT.hips = [0, -0.12 * s * (0.6 + run), 0.03 * c - bank];
  GAIT.chest = [lean, 0.24 * s * (0.6 + run), -0.03 * c - bank * 0.4];
  GAIT.head = [-lean * 0.8, -0.1 * s, bank * 0.7];
  GAIT.armR = [swing * s + 0.08, 0, -0.16];
  GAIT.armL = [-swing * s + 0.08, 0, 0.16];
  GAIT.foreR = [elbow + 0.2 * s, 0, 0.12];
  GAIT.foreL = [elbow - 0.2 * s, 0, -0.12];
  GAIT.handR = GAIT.handL = [0, 0, 0];
  for (const name in GAIT) {
    if (skip?.[name]) continue;
    const r = j[name].rotation;
    const [x, y, z] = GAIT[name];
    r.set(lerp(r.x, x, w), lerp(r.y, y, w), lerp(r.z, z, w));
  }
  // Lowest with a foot under the body, highest between two steps.
  j.body.position.y += w * (lerp(0.012, 0.075, run) * -Math.cos(2 * f) - lerp(0.02, 0.05, run));
}

// ================================================================ one person

export class Figure {
  constructor(wardrobe, classId, look, { armed = true, phase = 0 } = {}) {
    this.wardrobe = wardrobe;
    this.classId = classId;
    this.phase = phase;
    this.robed = classId === 'mage' || classId === 'cleric' || classId === 'necromancer';
    this.body = wardrobe.take(classId, look, armed);
    this.height = this.body.height;
    const { root, inverses, geometry, joints, capeSegs, orb, drape } = this.body;
    // The skeleton stays outside the scene: it only moves when the pose changes, however far the hero walks.
    this.bones = root.clone(true);
    const nodes = [];
    this.bones.traverse((o) => nodes.push(o));
    this.rig = {
      joints: Object.fromEntries(Object.entries(joints).map(([name, i]) => [name, nodes[i]])),
      capeSegs: capeSegs.map((i) => nodes[i]),
      orb: nodes[orb],
      drape,
      stance: AT_EASE[classId],
    };
    this.skeleton = new THREE.Skeleton(nodes, inverses);
    // three.js would send every skeleton to the graphics card again each frame, changed or not.
    this.skeleton.update = () => {};
    this.mesh = new THREE.SkinnedMesh(geometry, wardrobe.material);
    this.mesh.bindMode = THREE.DetachedBindMode;
    this.mesh.bind(this.skeleton, IDENTITY);
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2);
    this.clip = null;
    this.clipTime = 0;
    this.step = phase;
    this.pace = 0;
    this.bank = 0;
    this.mix = 0;
    this.rising = false;
    this.pose(0, 0);
  }

  play(clip) {
    this.blend();
    this.clip = clip;
    this.clipTime = 0;
    this.rising = false;
  }
  /** Let go of a gesture. A held one, like sitting, is played backwards: people stand up. */
  stop() {
    if (!this.clip || this.rising) return;
    if (clipOf(this.rig, this.clip).hold) this.rising = true;
    else {
      this.blend();
      this.clip = null;
    }
  }
  /** Gestures that need the whole body end when the hero walks off. */
  get free() {
    return !this.clip || this.rising || !!clipOf(this.rig, this.clip).free;
  }
  /** Ease out of the present pose instead of jumping. */
  blend() {
    this.last = Object.values(this.rig.joints).map((o) => [Math.sin(o.rotation.x), Math.cos(o.rotation.x), Math.sin(o.rotation.y), Math.cos(o.rotation.y), o.rotation.z, o.position.y]);
    this.mix = 1;
  }

  /** `speed` over the ground in units a second, `turn` in radians a second. */
  pose(dt, time, speed = 0, turn = 0, jump = 0) {
    const { rig } = this;
    const j = rig.joints;
    const t = time + this.phase * 3.1;
    let c = null;
    if (this.clip) {
      c = clipOf(rig, this.clip);
      this.clipTime += this.rising ? -dt * 2.2 : dt;
      if (this.clipTime < 0 || (this.clipTime >= c.dur && !c.hold)) {
        this.clip = null;
        this.rising = false;
        c = null;
      } else this.clipTime = Math.min(this.clipTime, c.dur);
    }
    // Turning on the spot takes small steps too.
    this.pace = damp(this.pace, Math.max(speed, Math.min(1.1, Math.abs(turn) * 0.35)), 12, dt);
    this.bank = damp(this.bank, clamp(turn * 0.035 * Math.min(1, speed / 5), -0.16, 0.16), 6, dt);
    const w = this.free ? smoothstep(this.pace, 0.15, 1.3) : 0;
    this.step = (this.step + (dt * this.pace * TAU) / (1.05 + this.pace * (this.robed ? 0.3 : 0.36))) % TAU;

    poseHumanoid(rig, { time: t, clip: this.clip, clipTime: this.clipTime });
    if (j.hem) {
      j.hem.rotation.x += .066*w;
      j.hem.scale.y -= .086*w;
      j.hem.scale.z += .42*w;
      j.hem.rotation.z += .056*w*Math.sin(this.step);
    }
    if (!c) this.idle(j, t, 1 - w);
    if (w > 0) gait(j, this.step, w, smoothstep(this.pace, 2, 6.2), this.bank, c?.free ? c.keys : null, this.robed);
    const wind = w * smoothstep(this.pace, 1, 7);
    // A cloak lies on a bent back instead of standing off it.
    const bent = Math.max(0, j.chest.rotation.x - 0.25);
    rig.capeSegs.forEach((s, i) => {
      s.rotation.x = Math.max(0, s.rotation.x - bent * 0.7) + wind * (0.2 - i * 0.04 + Math.sin(t * 9 - i * 1.1) * 0.06);
      s.rotation.z += wind * Math.sin(t * 6.3 - i * 0.9) * 0.05;
    });
    if (this.mix > 0) {
      this.mix = Math.max(0, this.mix - dt / 0.2);
      const k = this.mix * this.mix;
      Object.values(j).forEach((o, i) => {
        const [sx, cx, sy, cy, z, y] = this.last[i];
        const r = o.rotation;
        r.set(Math.atan2(lerp(Math.sin(r.x), sx, k), lerp(Math.cos(r.x), cx, k)), Math.atan2(lerp(Math.sin(r.y), sy, k), lerp(Math.cos(r.y), cy, k)), lerp(r.z, z, k));
        o.position.y = lerp(o.position.y, y, k);
      });
    }
    travelPose(j, jump, smoothstep(this.pace, TOWN_SPEED, TOWN_SPEED * SPRINT), Math.sin(this.step));
    this.bones.updateMatrixWorld();
    THREE.Skeleton.prototype.update.call(this.skeleton);
  }

  /** Small things people do while they stand: shift their weight, look around, move their hands. */
  idle(j, t, k) {
    const sway = Math.sin(t * 0.55);
    j.hips.rotation.z += k * 0.022 * sway;
    j.chest.rotation.z -= k * 0.03 * sway;
    j.head.rotation.y += k * 0.34 * Math.sin(t * 0.31) * smoothstep(Math.sin(t * 0.17 + 1), -0.2, 0.6);
    j.head.rotation.x += k * 0.05 * Math.sin(t * 0.43 + 2);
    for (const name of ARMS) j[name].rotation.x += k * 0.02 * Math.sin(t * 0.8 + name.length);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.skeleton.dispose();
    this.wardrobe.giveBack(this.body);
  }
}
