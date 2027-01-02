/**
 * Everything that flies, on the room's clock. A hero's shots look like the skill they came from; a boss uses its element.
 * Only hostile shots carry a red ring on the ground.
 *   shots.add(e, own, by)   from a 'shots' event, `by` the unit it comes from;  shots.take(id) removes one and returns it
 *   shots.update(now, dt, camera, vfx)   once a frame
 *   lob, showLanding   for what an enemy throws onto a place instead of at someone
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ATTACK_STYLE } from './attackStyle.js';
import { ELEMENTS, ENEMIES, forward } from '@ascension/shared';
import { ease } from '../three/kit.js';
import { fxOf } from '../three/spells.js';
import { AFTER_HERO, UPRIGHT } from '../three/swarm.js';
import { softDot } from '../three/textures.js';
import { focusOf } from '../three/skillTrails.js';
import { arrowShape, facets, noteShape } from '../three/vfx.js';

const FOE = new THREE.Color('#ff2f49').multiplyScalar(1.7);
const FOE_SPARK = '#ff4a5f';
const FLY_AT = 0.75;
/** A shot leaves the mouth and has come down to its usual height this much later, in seconds. */
const SETTLE = 0.35;
const X_AXIS = new THREE.Vector3(1,0,0);
const UP = new THREE.Vector3(0, 1, 0);
const LYING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const M = new THREE.Matrix4();
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const Q = new THREE.Quaternion();
const TURN = new THREE.Quaternion();
const rockTurn = new THREE.Euler();

/** Unlit, so that shots glow in any light; each facet has its own shade to keep them solid. */
function flying(geometry, max) {
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: true, side: THREE.DoubleSide }), max);
  mesh.setColorAt(0, FOE);
  mesh.renderOrder = AFTER_HERO;
  return mesh;
}
/** A blob in a high arc from the thrower's mouth, there exactly when the blow lands. */
export function lob(vfx, look, foe, spot, life) {
  const [height, ahead] = look.mouth;
  const [fx, fz] = forward(foe.rawYaw);
  vfx.wisp(new THREE.Vector3(foe.x + fx * ahead, height, foe.z + fz * ahead), new THREE.Vector3(spot.x, 0.15, spot.z), look.tint, { life, size: 0.2 * look.size, arc: 2.4, trail: 0.06, power: 1, pace: (k) => k });
}
/** What a cast leaves where it lands. */
export function showLanding(vfx, look, spot, r) {
  const at = new THREE.Vector3(spot.x, 0.25, spot.z);
  if (look.lands === 'splash') {
    vfx.emit({ at, n: 34, color: look.tint, power: 1.3, speed: r * 2.4, up: 3.4, gravity: 9, life: 0.7, size: 0.085, spread: 0.3 });
    vfx.emit({ at, n: 10, color: look.spark, speed: r * 1.6, up: 2.4, gravity: 9, life: 0.6, size: 0.05, spread: 0.3 });
    vfx.disc(at.setY(0.06), look.tint, { r: r * 0.85, life: 0.5, power: 0.5 });
    return;
  }
  vfx.puff(at.setY(0.45), look.tint, { n: 12, r: 0.6, spread: r * 0.6, life: 1, rise: 0.8, opacity: 0.4 });
  vfx.emit({ at, n: 30, color: look.spark, power: 1.5, speed: r * 0.9, up: 1.6, gravity: 0.4, drag: 2.2, life: 1.2, size: 0.04, spread: r * 0.7 });
}
function knife() {
  const blade = new THREE.OctahedronGeometry(1).scale(.31,1.06,.084).translate(0,.36,0);
  const guard = new THREE.OctahedronGeometry(1).scale(.46,.114,.15).translate(0,-.51,0);
  const handle = new THREE.CylinderGeometry(.093,.077,.64,6).translate(0,-.87,0).toNonIndexed();
  const hilt = new THREE.OctahedronGeometry(1).scale(.147,.21,.14).translate(0,-1.22,0);
  return facets(mergeGeometries([blade,guard,handle,hilt]),{base:.64,side:.32,up:.19});
}
const octa = (x, y, z) => facets(new THREE.OctahedronGeometry(1, 0)).scale(x, y, z);

export class Shots {
  constructor(root) {
    this.all = new Map();
    this.looks = {
      arrow: flying(arrowShape(), 120),
      ember: flying(facets(new THREE.IcosahedronGeometry(1,1), {up:.36,side:.23,base:.97}), 60),
      fang: flying(octa(.69, 2.9, .65), 180),
      edge: flying(octa(1.45, 1.9, .27), 180),
      pearl: flying(facets(new THREE.IcosahedronGeometry(1, 1)), 180),
      coal: flying(facets(new THREE.IcosahedronGeometry(1)), 180),
      gem: flying(octa(1, 1, 1), 260), blade: flying(knife(), 120), lance: flying(octa(0.55, 3.6, 0.55), 24), note: flying(noteShape(), 40) };
    this.marks = new THREE.InstancedMesh(new THREE.RingGeometry(0.72, 1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2f49', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }), 260);
    this.marks.renderOrder = 3;
    this.halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), 60);
    this.halos.setColorAt(0, FOE);
    this.meshes = [...Object.values(this.looks), this.marks, this.halos];
    for (const m of this.meshes) {
      m.count = 0;
      m.frustumCulled = false;
      root.add(m);
    }
  }

  /** One of each in sight, so that the graphics card has prepared them, or none. */
  rehearse(on) {
    for (const m of this.meshes) m.count = on ? 1 : 0;
  }

  add({ side, fx: name, r, born, until, list, arrow, paid }, own, by) {
    const foe = side === 'foe';
    const look = by?.throws;
    const style = (by?.view?.boss || by?.view?.miniboss) && ATTACK_STYLE[ENEMIES[by.view.enemyId].property];
    /** A skill learned well throws brighter things with a longer trail. */
    const rich = by?.lastCast?.fx === name ? by.lastCast.rich : 0;
    const fx = foe ? null : fxOf(name);
    const kind = foe
      ? { foe, own, mesh: this.looks.gem, color: FOE, spark: look?.spark ?? FOE_SPARK, size: r * (look?.size ?? 1), stretch: 1.5, trail: (look?.trail ?? 0) * 0.6, halo: look ? r * 5.5 : 0, glow: look && new THREE.Color(look.tint).multiplyScalar(0.75), from: look?.mouth[0] ?? FLY_AT }
      : { foe, own, fx: name, rich, mesh: this.looks[fx.shot.look], color: new THREE.Color(fx.color).multiplyScalar(own ? 1.7 : 1.1), spark: fx.spark, size: r * fx.shot.size, stretch: 2.4, trail: fx.shot.trail * (own ? 1 : 0.4) * (1 + rich * 0.6), halo: ((fx.shot.halo ?? 0) + (rich ? 1.6 + rich * 0.7 : 0)) * r, glow: new THREE.Color(fx.spark).multiplyScalar(own ? 0.8 : 0.4), from: FLY_AT };
    if (!foe) {
      if (name === 'knives') kind.color.multiplyScalar(.82);
      kind.meshMagic = ['fire','arcane','soulBolt'].includes(name);
      if (by?.actor?.model?.joints) {
        const origin = focusOf(by.actor, V);
        kind.from = THREE.MathUtils.clamp(origin.y, .64, 2.6);
      }
    }
    if (foe && style) Object.assign(kind, {
      color: new THREE.Color(style.light), mesh: this.looks[style.shot], size: r,
      halo: r * 6, glow: new THREE.Color(style.color), spark: style.color, trail: .42,
    });
    const tint = ELEMENTS[arrow]?.color;
    const charged = tint && { ...kind, spark: tint, color: new THREE.Color(tint).multiplyScalar(1.8), glow: new THREE.Color(tint), halo: 7 * r };
    list.forEach(([id, x, z, vx, vz], i) => {
      this.all.set(id, { ...(charged && i < paid ? charged : kind), by: by?.id, r, born, until, x, z, vx, vz });
    });
  }
  withdraw(by) {
    for (const [id, s] of this.all) if (s.by === by) this.all.delete(id);
  }
  take(id) {
    const s = this.all.get(id);
    this.all.delete(id);
    return s;
  }
  clear(keepHeroShots = false) {
    if (!keepHeroShots) return this.all.clear();
    for (const [id, shot] of this.all) if (shot.foe) this.all.delete(id);
  }

  update(now, dt, camera, vfx) {
    for (const m of this.meshes) m.count = 0;
    const { marks, halos } = this;
    const { gem, note } = this.looks;
    for (const [id, s] of this.all) {
      if (now > s.until) {
        this.all.delete(id);
        continue;
      }
      const { mesh, size } = s;
      if (now < s.born || mesh.count >= mesh.instanceMatrix.count) continue;
      const age = now - s.born;
      V.set(s.x + s.vx * age, FLY_AT + (s.from - FLY_AT) * (1 - ease(Math.min(1, age / SETTLE))), s.z + s.vz * age);
      if (mesh === note) Q.copy(camera.quaternion).multiply(UPRIGHT).multiply(TURN.setFromAxisAngle(UP, Math.sin(age * 11) * 0.35));
      else if (s.foe) Q.setFromAxisAngle(UP, Math.atan2(s.vx, s.vz)).multiply(LYING);
      if (!s.foe && mesh !== note) {
        const fly = Math.min(1, age / Math.max(.01, s.until-s.born));
        const arc = mesh === this.looks.arrow ? .43 : s.meshMagic ? .12 : .23;
        V.y += arc * fly * (1 - fly);
        const slope = (arc*(1-2*fly) / Math.max(.01,s.until-s.born) -
          (s.from-FLY_AT)*6*Math.min(1,age/SETTLE)*Math.max(0,1-age/SETTLE)/SETTLE);
        Q.setFromAxisAngle(UP, Math.atan2(s.vx,s.vz)).multiply(
          TURN.setFromAxisAngle(X_AXIS, Math.PI/2-Math.atan2(slope,Math.hypot(s.vx,s.vz))));
        if (mesh === this.looks.blade || s.meshMagic) Q.multiply(TURN.setFromAxisAngle(UP, age*(s.meshMagic ? 10 : 24)));
        if (s.own || !vfx.calm && vfx.particleScale >= .75) vfx.trails.wake(s,V,age,camera,vfx.calm || vfx.particleScale < .75);
      }
      if (mesh === this.looks.coal) Q.setFromEuler(rockTurn.set(age * 5, age * 8, 0));
      if (mesh === gem) S.set(size * 1.15, size * s.stretch, size * 1.15);
      else if (mesh === this.looks.ember) S.set(size*.87,size*(1.53+.23*Math.sin(age*39)),size*.87);
      else S.setScalar(mesh === note ? size * 2.4 : size);
      mesh.setMatrixAt(mesh.count, M.compose(V, Q, S));
      mesh.setColorAt(mesh.count++, s.color);
      if (s.halo && halos.count < halos.instanceMatrix.count) {
        halos.setColorAt(halos.count, s.glow);
        halos.setMatrixAt(halos.count++, M.compose(V, Q.copy(camera.quaternion).multiply(UPRIGHT), S.setScalar(s.halo)));
      }
      if (s.trail) vfx.emit({ at: V, n: s.trail * dt * 60, color: s.spark, speed: 0.5, up: 0.2, gravity: 0, life: 0.3, size: 0.05 * Math.min(1.6, s.r * 3), spread: s.r * 0.5 });
      if (s.foe) marks.setMatrixAt(marks.count++, M.compose(V.setY(0.045), Q.identity(), S.setScalar(s.r * 1.25)));
    }
    for (const m of this.meshes) {
      if (!m.count) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    for (const m of this.meshes) {
      m.removeFromParent();
      m.geometry.dispose();
      m.material.dispose();
      m.dispose();
    }
  }
}
