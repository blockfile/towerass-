/**
 * Many short-lived things in one draw call. A Swarm draws every copy of one geometry; nothing is created on the graphics
 * card while a fight runs, so an effect can never cause a stutter.
 *
 * An item is { p, q, s, c, life, age, step }: position, rotation, scale, colour, and step(item, k, dt) with its age k from
 * 0 to 1. Additive swarms fade by darkening their colour. An item without `life` stays until `gone` is set on it.
 *   face   true to turn toward the camera, with `roll` around the line of sight
 *   look, state   four numbers each for the shader in decals.js
 */
import * as THREE from 'three';

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const R = new THREE.Quaternion();
const C = new THREE.Color();
const AXIS = new THREE.Vector3(0, 1, 0);
/** Turns a shape lying on the ground (its front toward +Z) upright, its front up, its face to the camera. */
export const UPRIGHT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1));

/**
 * Solid effects are drawn after the player's own hero. Drawn before, they would count as a wall in front of it, and the
 * outline that shows a hidden hero would shine through them (see haunt in fight/game.js).
 */
export const AFTER_HERO = 3;

export class Swarm {
  constructor(parent, geometry, material, max, { order = material.transparent ? 0 : AFTER_HERO, decal = false } = {}) {
    this.max = max;
    this.items = [];
    const mesh = (this.mesh = new THREE.InstancedMesh(geometry, material, max));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, C.set('#fff'));
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    if (decal) {
      for (const name of ['look', 'state']) {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
        a.setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute(name, a);
      }
    }
    this.decal = decal;
    parent.add(mesh);
  }

  add({ at, color = '#fff', power = 1, size = 1, life = Infinity, delay = 0, face = false, roll = 0, q = null, look = null, state = null, step = null }) {
    // When there is too much at once, the oldest passing effect gives way; what stays is never dropped.
    if (this.items.length >= this.max) {
      const i = this.items.findIndex((o) => o.life !== Infinity);
      if (i < 0) return null;
      this.items.splice(i, 1);
    }
    const o = {
      p: new THREE.Vector3(at.x, at.y, at.z), q: q ? q.clone() : new THREE.Quaternion(), s: typeof size === 'number' ? new THREE.Vector3(size, size, size) : size.clone(),
      c: new THREE.Color(color).multiplyScalar(power), fade: 1, life, age: -delay, face, roll, look, state, step, gone: false,
    };
    this.items.push(o);
    return o;
  }

  update(dt, camera) {
    const { mesh, items } = this;
    let n = 0;
    let kept = 0;
    for (const o of items) {
      o.age += dt;
      if (o.gone || o.age >= o.life) continue;
      items[kept++] = o;
      if (o.age < 0) continue;
      o.step?.(o, o.life === Infinity ? 0 : o.age / o.life, dt);
      if (o.fade <= 0.002) continue;
      let { q } = o;
      if (o.face && camera) q = Q.copy(camera.quaternion).multiply(UPRIGHT).multiply(R.setFromAxisAngle(AXIS, o.roll));
      mesh.setMatrixAt(n, M.compose(o.p, q, o.s));
      mesh.setColorAt(n, this.decal ? o.c : C.copy(o.c).multiplyScalar(o.fade));
      if (this.decal) {
        o.state[0] = o.fade;
        mesh.geometry.attributes.look.array.set(o.look, n * 4);
        mesh.geometry.attributes.state.array.set(o.state, n * 4);
      }
      n++;
    }
    items.length = kept;
    mesh.count = n;
    if (!n) return;
    for (const a of [mesh.instanceMatrix, mesh.instanceColor, ...(this.decal ? [mesh.geometry.attributes.look, mesh.geometry.attributes.state] : [])]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
  }

  clear() {
    this.items.length = 0;
    this.mesh.count = 0;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}
