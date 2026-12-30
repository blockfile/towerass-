/**
 * The town's camera: low behind the hero so that the Tower stands over everything, turned by hand, never inside a house.
 * Two other views blend with it: the descent from the Tower, and the map, from above.
 */
import * as THREE from 'three';
import { TOWN_BOUNDS, townHeight } from '@ascension/shared';
import { TravelHeading } from '../lib/travelHeading.js';
import { clamp, damp } from '../three/kit.js';
import { besideLamp, firstPennant, firstWall } from './sight.js';

const FOV = 50;
const HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const NEAREST = 3.2;
const FARTHEST = 17;
/** Below the horizon the camera looks up the Tower from the ground, above it down on the hero. */
const PITCH = [-0.55, 1.15];
const ARRIVAL = 8.4;

// Equally timed camera and subject marks in Lastlight. Follow the crown down
// the west face, skim past the two skiffs and turn over the roofs into the square.
const marks = [
  //     Eye               Look at
  [-94, 416,  32,         0, 391,   0],
  [-93, 402,  53,         0, 378,   0],
  [-92, 346,  79,         0, 302,   0],
  [-93, 245,  99,         0, 163,   0],
  [-95, 124, 111,       -15,  19,  24],
  [-94,  41, 115,       -63,   0,  72],
  [-90,  10, 109,       -78,   1,  96],
  [-80,   4,  96,       -62,   2,  79],
  [-62,  11,  93,       -30,   4,  81],
  [-40,  17,  96,         0,   3,  89],
  [-19,  16, 103,         0,   2,  96],
  [ -5,   9, 107,         0,   2,  97],
  [  0,   5, 107,         0,   2,  97],
];
const flight = new THREE.CatmullRomCurve3(marks.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom');
// Interpolate unit bearings so the distant Tower and nearby boat have equal influence as the camera tilts.
const bearings = new THREE.CatmullRomCurve3(marks.map(([x, y, z, tx, ty, tz]) =>
  new THREE.Vector3(tx - x, ty - y, tz - z).normalize()), false, 'catmullrom');
/** The map shows the whole walkable town with room for labels. */
const MAP = { x: 0, z: (TOWN_BOUNDS.z0 + TOWN_BOUNDS.z1) / 2 + 2, wide: 62, deep: 58, tilt: 1.08 };
const EDGE = 2.5;
/** Air between the camera and a wall. Less than a hero's own width, so that a hero at a wall is not inside it. */
const PAD = 0.38;
/** Closer than this the camera does not come for the sake of pennants. */
const CLOSEST = 3.4;

const A = new THREE.Vector3();
const B = new THREE.Vector3();
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const gentle = (t) => t * t * t * (t * (6 * t - 15) + 10);

/** How far a point is outside the walkable ground, whose corners are round. */
function outside(x, z) {
  const b = TOWN_BOUNDS;
  // No buildings behind the beach. Let the camera follow out over the
  // water, then ease back in around the two headlands.
  const reach = 13 * THREE.MathUtils.smoothstep(z,42,57) * (1-THREE.MathUtils.smoothstep(z,100,114));
  const dx = Math.max(b.x0 - reach + b.corner - x, x - b.x1 + b.corner, 0);
  const dz = Math.max(b.z0 + b.corner - z, z - b.z1 + b.corner, 0);
  return Math.hypot(dx, dz) - b.corner;
}

export class TownCamera {
  constructor({ calm = false, touch = false } = {}) {
    this.calm = calm;
    this.heading = new TravelHeading();
    this.yaw = 0;
    this.pitch = touch ? .145 : .285;
    this.wanted = 10.4;
    this.dist = this.wanted;
    this.away = this.wanted;
    this.focus = new THREE.Vector3();
    this.turnedAt = -9;
    this.clock = 0;
    this.above = 0;
    this.mapOn = false;
    this.arrival = null;
    this.eye = new THREE.Vector3();
  }

  /**
   * Stand behind a hero who looks along `yaw`, at once. With a house at their back, as in front of a door, stand more to
   * one side: where there is room and no lamp in the way, and rather where the Tower is in view.
   */
  behind(x, z, yaw) {
    this.heading.reset();
    const back = yaw + Math.PI;
    this.focus.set(x, townHeight(x, z), z);
    A.set(x, this.focus.y + 1.62 + this.dist * 0.085, z);
    const toTower = Math.atan2(-x, -z);
    let best = -Infinity;
    let chosen = back;
    for (let i = -6; i <= 6; i++) {
      this.yaw = back + i * 0.25;
      this.away = this.room(A, this.pitch, this.dist);
      const lamp = besideLamp(A, { x: x + Math.sin(this.yaw) * this.away, z: z + Math.cos(this.yaw) * this.away });
      const score = this.away / this.dist - Math.abs(i) * 0.055 + 0.12 * Math.cos(this.yaw + Math.PI - toTower) - (lamp ? 0.2 : 0);
      if (score > best) [best, chosen] = [score, this.yaw];
    }
    this.yaw = wrap(chosen);
    this.away = this.room(A, this.pitch, this.dist);
  }
  arrive() {
    this.arrival = { t: 0 };
  }
  /** Consume the first press and cut directly to the hero on the next frame. */
  skip() {
    if (!this.arrival || this.arrival.t === 1) return false;
    this.arrival.t = 1;
    return true;
  }
  get arriving() {
    return !!this.arrival;
  }

  turn(dx, dy) {
    if (this.mapOn) return;
    this.heading.reset();
    this.turnedAt = this.clock;
    this.yaw = wrap(this.yaw - dx * 0.0052);
    this.pitch = clamp(this.pitch + dy * 0.0042, ...PITCH);
  }
  zoom(factor) {
    if (!this.mapOn) this.wanted = clamp(this.wanted * factor, NEAREST, FARTHEST);
  }

  /** Screen directions to directions on the ground. */
  toGround(ix, iz, dt) {
    const a = this.above > 0.5 ? 0 : this.yaw;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const move = [ix * c + iz * s, -ix * s + iz * c];
    if (this.mapOn || this.above > 0 || this.clock - this.turnedAt < 1.4) {
      this.heading.reset();
      return move;
    }
    return this.heading.steer(...move, a, dt) ?? move;
  }

  /** How far back the camera can go from the hero's head before it meets a wall, the ground or the edge of town. */
  room(from, pitch, want) {
    const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
    const at = (d) => B.set(from.x + Math.sin(this.yaw) * cp * d, from.y + sp * d, from.z + Math.cos(this.yaw) * cp * d);
    let far = want;
    const hit = firstWall(from, at(far), PAD).t;
    if (hit < 1) far *= hit;
    if (sp < 0) far = Math.min(far, (from.y - this.focus.y - 0.4) / -sp);
    if (outside(at(far).x, B.z) > EDGE) {
      let near = 0;
      for (let i = 0; i < 9; i++) {
        const mid = (near + far) / 2;
        if (outside(at(mid).x, B.z) > EDGE) far = mid;
        else near = mid;
      }
      far = near;
    }
    return Math.max(0.25, far);
  }

  /** hero = { x, y, z, yaw, speed, sent, seat }; sent: on the way to a door or a person, or just there. */
  update(dt, camera, size, hero) {
    this.clock += dt;
    if (this.camera !== camera) {
      this.camera = camera;
      Object.assign(camera, { fov: FOV, near: 0.3, far: 3200 });
      camera.updateProjectionMatrix();
    }
    const { focus } = this;
    focus.x = damp(focus.x, hero.x, 13, dt);
    focus.z = damp(focus.z, hero.z, 13, dt);
    focus.y = damp(focus.y, hero.y, 8, dt);

    // Scripted walks face their destination. A held side turn follows the
    // player's heading independently of wall sliding and camera collision.
    if (hero.sent) {
      const off = wrap(hero.yaw + Math.PI - this.yaw);
      this.yaw = wrap(this.yaw + clamp(off * 1.6, -1.9, 1.9) * dt);
    } else if (this.heading.angle !== null) this.yaw = wrap(this.heading.angle);

    const narrow = size.width / size.height < 0.8 ? 1.18 : 1;
    this.dist = damp(this.dist, this.wanted * narrow, 9, dt);
    // Keep the seated hero above the action prompt, even at the closest zoom.
    this.seatDrop = damp(this.seatDrop ?? 0, hero.seat?.sitting ? 1.52 : hero.seat ? 0.68 : 0, 8, dt);
    A.set(focus.x, focus.y + 1.62 + this.dist * 0.085 - this.seatDrop * clamp(1 + 2 * this.pitch, 0, 1), focus.z);
    let { pitch } = this;
    let room = this.room(A, pitch, this.dist);
    if (room < this.dist * 0.75 && pitch > -0.1) {
      // With its back to a wall the camera rises and looks down over the hero.
      pitch += (0.75 - room / this.dist) * 0.45;
      room = this.room(A, pitch, this.dist);
    }
    this.lift = damp(this.lift ?? pitch, pitch, room < this.dist * 0.75 ? 9 : 5, dt);
    const cp = Math.cos(this.lift);
    // Out of a wall at once, from behind the pennants without haste.
    let haste = room < this.away ? 24 : 2.6;
    const clear = firstPennant(A, B.set(A.x + Math.sin(this.yaw) * cp * room, A.y + Math.sin(this.lift) * room, A.z + Math.cos(this.yaw) * cp * room)) * room - 0.5;
    if (clear > CLOSEST && clear < room) {
      if (this.away <= room) haste = clear < this.away ? 5 : 2.6;
      room = clear;
    }
    this.away = damp(this.away, room, haste, dt);
    const { eye } = this;
    eye.set(A.x + Math.sin(this.yaw) * cp * this.away, A.y + Math.sin(this.lift) * this.away, A.z + Math.cos(this.yaw) * cp * this.away);
    eye.y = Math.max(eye.y, townHeight(eye.x, eye.z) + 0.4);
    /** Too close to see past: the hero steps out of the picture. */
    this.inside = this.away < 1.25;

    if (this.arrival) this.descend(dt, A);
    camera.position.copy(eye);
    M.lookAt(eye, A, UP);
    camera.quaternion.setFromRotationMatrix(M);

    const goal = this.mapOn ? 1 : 0;
    if (this.above !== goal) this.above = this.calm ? goal : clamp(this.above + (goal ? dt : -dt) / 0.95, 0, 1);
    if (this.above > 0) this.rise(camera, size);
    camera.updateMatrixWorld();
  }

  /** Hand the shot back to the live, collision-checked camera over the last two marks. */
  descend(dt, target) {
    const s = this.arrival;
    s.t = Math.min(1, s.t + dt / ARRIVAL);
    if (s.t >= 1) {
      this.arrival = null;
      return;
    }
    const remaining = (1 - s.t) * (marks.length - 1);
    const weight = gentle(Math.min(1, remaining / 2));
    const { eye } = this;
    target.sub(eye).normalize();
    eye.lerp(flight.getPoint(s.t, B), weight);
    target.lerp(bearings.getPoint(s.t, B), weight).add(eye);
  }

  rise(camera, size) {
    const k = gentle(this.above);
    const d = Math.max(MAP.deep / HALF, MAP.wide / (HALF * (size.width / size.height)));
    B.set(MAP.x, Math.sin(MAP.tilt) * d, MAP.z + Math.cos(MAP.tilt) * d);
    M.lookAt(B, A.set(MAP.x, 0, MAP.z), UP);
    camera.position.lerp(B, k);
    camera.quaternion.slerp(Q.setFromRotationMatrix(M), k);
  }
}
