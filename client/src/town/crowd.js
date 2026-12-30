/**
 * Everyone standing or walking in the town, drawn: figures, their shadows, coming and going.
 * A body is { x, y, z, yaw, speed, turn, fig }; world.js moves it, this file makes it look alive and keeps it cheap:
 * people far away or out of sight are posed less often, and only the nearest few throw a real shadow.
 */
import * as THREE from 'three';
import { compactScene } from '../lib/graphics.js';
import { advanceJump } from '../three/travel.js';
import { loadWeapons, weaponHere } from '../three/forge/load.js';
import { damp, ease } from '../three/kit.js';
import { circleShadow } from '../three/textures.js';
import { HERO_SHADOW } from '../three/townYard.js';
import { Figure, Wardrobe } from './figure.js';

const MOST = 64;
const REAL_SHADOWS = 6;
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const view = new THREE.Frustum();
const sphere = new THREE.Sphere();
const turnBy = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Pose every n-th frame at this distance from the camera. */
const everyAt = (d) => (d < 15 ? 1 : d < 28 ? 2 : d < 48 ? 3 : 5);

export class Crowd {
  constructor(root) {
    this.root = root;
    this.wardrobe = new Wardrobe();
    this.compact = compactScene();
    this.bodies = new Set();
    this.frame = 0;
    this.shadowAt = 0;
    this.blobs = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: circleShadow(), transparent: true, depthWrite: false, opacity: 0.55, color: '#0d0716' }),
      MOST,
    );
    this.blobs.frustumCulled = false;
    this.blobs.renderOrder = 1;
    this.blobs.count = 0;
    root.add(this.blobs);
    this.next = 0;
  }

  /** `now` builds the figure at once; otherwise it appears within the next few frames, one new body a frame. */
  add({ classId, look, armed = true, x, z, y = 0, yaw = 0 }, { now = false, grown = false } = {}) {
    const b = { classId, look, armed, x, y, z, yaw, facing: yaw, speed: 0, turn: 0, fig: null, grow: grown ? 1 : 0, going: false, due: 0, id: this.next++, d: 0 };
    this.bodies.add(b);
    if (now) this.build(b);
    return b;
  }
  build(b) {
    // A weapon whose shape is still on the way: put on again when it is here.
    if (!weaponHere(b.look)) loadWeapons([b.look]).then(() => this.bodies.has(b) && weaponHere(b.look) && this.dress(b, b.look));
    b.fig = new Figure(this.wardrobe, b.classId, b.look, { armed: b.armed, phase: (b.id * 1.7) % 6 });
    b.fig.mesh.layers.enable(HERO_SHADOW);
    this.root.add(b.fig.mesh);
  }
  dress(b, look) {
    b.look = look;
    if (!b.fig) return;
    const { clip, clipTime, step } = b.fig;
    b.fig.dispose();
    this.build(b);
    Object.assign(b.fig, { clip, clipTime, step });
  }
  /** Fade away, then forget. */
  remove(b, { now = false } = {}) {
    b.going = true;
    if (now || !b.fig) this.drop(b);
  }
  drop(b) {
    b.fig?.dispose();
    this.bodies.delete(b);
  }

  /** `mine` is where my hero stands. */
  update(dt, time, camera, mine) {
    this.frame += 1;
    // Mirrored like the shader's view position: positive depth in front of the camera.
    this.wardrobe.mine.value.set(mine.x, mine.y + 1.1, mine.z).applyMatrix4(camera.matrixWorldInverse).negate();
    let built = false;
    for (const b of this.bodies) {
      if (b.fig) continue;
      const known = this.wardrobe.has(b.classId, b.look, b.armed);
      if (built && !known) continue;
      built ||= !known;
      this.build(b);
    }
    view.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let n = 0;
    for (const b of this.bodies) {
      const { fig } = b;
      if (!fig) continue;
      b.grow = b.going ? Math.max(0, b.grow - dt / 0.35) : Math.min(1, b.grow + dt / 0.45);
      if (b.going && b.grow <= 0) {
        this.drop(b);
        continue;
      }
      const before = b.facing;
      b.facing += turnBy(b.facing, b.yaw) * (1 - Math.exp(-11 * dt));
      b.turn = damp(b.turn, turnBy(before, b.facing) / Math.max(dt, 0.001), 14, dt);
      const jump = advanceJump(b, dt);
      if ((b.speed > 0.7 || jump) && !fig.free) fig.stop();

      const { mesh } = fig;
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.y = b.facing;
      const k = ease(b.grow);
      mesh.scale.set(0.35 + 0.65 * k, Math.max(0.001, k), 0.35 + 0.65 * k);
      b.d = V.set(b.x, b.y + 1, b.z).distanceTo(camera.position);
      // Preserve the aerial map and arrival. At street height a person at
      // the other end of town covers only a handful of phone pixels.
      const far = this.compact && camera.position.y < 14 && b.d > 45;
      b.seen = !far && view.intersectsSphere(sphere.set(V, 2));
      b.due += dt;
      if ((this.frame + b.id) % (b.seen ? everyAt(b.d) : 12) === 0) {
        fig.pose(Math.min(b.due, 0.25), time, b.speed, b.turn, jump);
        b.due = 0;
      }
      if (n < MOST && b.seen && !b.hidden) {
        this.blobs.setMatrixAt(n++, M.compose(V.set(b.x, b.y + 0.025, b.z), Q, S.setScalar(k)));
      }
      mesh.visible = !b.hidden && !far;
    }
    this.blobs.count = n;
    if (n) this.blobs.instanceMatrix.needsUpdate = true;
    if (time > this.shadowAt || time < this.shadowAt - 1) {
      this.shadowAt = time + 0.3;
      const near = [...this.bodies].filter((b) => b.fig).sort((a, b) => a.d - b.d);
      near.forEach((b, i) => (b.fig.mesh.castShadow = i < REAL_SHADOWS && b.d < 26));
    }
  }

  dispose() {
    for (const b of this.bodies) b.fig?.dispose();
    this.bodies.clear();
    this.wardrobe.dispose();
    this.blobs.removeFromParent();
    this.blobs.geometry.dispose();
    this.blobs.material.dispose();
    this.blobs.dispose();
  }
}
