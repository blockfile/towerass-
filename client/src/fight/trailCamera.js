import { OrthographicCamera } from 'three';
import { TravelHeading } from '../lib/travelHeading.js';

// Only manual motion is camera-relative. Pathfinding and network positions stay in world space.
export function rotateMove(x, z, yaw) {
  if (!yaw) return [x, z];
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [x * c + z * s, z * c - x * s];
}

export function entryAngle(lab) {
  if (!lab.atlas) return 0;
  const n = lab.atlas.nodes[0];
  const lane = lab.legs[0].find(c => c.k === 'lane' && c.ax === n.x && c.az === n.z);
  return lane ? Math.atan2(n.x - lane.bx, n.z - lane.bz) : 0;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const blend = (a, b, dt) => b + (a - b) * Math.exp(-6 * dt);

export class TrailCamera {
  yaw = 0;
  angle = 0;
  constructor({ touch = false } = {}) {
    this.touch = touch;
    this.pitch = touch ? .22 : .405;
  }
  zoom = 1;
  close = false;
  danger = 0;
  iso = false;
  activeLens = null;

  // Picking, nameplates, particles and the final render all share this lens.
  // The stair climb and the boss reveal author their own perspective shots.
  lens(game, perspective) {
    // Steering can start the climb later in this very frame.
    const gate = game.path?.gate;
    if (!this.iso || !game.me || game.path?.climb || (gate?.climb != null && gate.list) || game.boss?.arrival) {
      this.activeLens = null;
      return perspective;
    }
    this.activeLens = this.ortho ??= new OrthographicCamera(-10, 10, 7, -7, .1, 260);
    this.activeLens.userData = perspective.userData;
    return this.activeLens;
  }

  frameIso({ camera, size, focus }, zoom, aside) {
    // Match the tactical camera's framing at the floor, without foreshortening.
    const height = 7.35 * zoom, width = height * size.width / size.height;
    if (camera.top !== height || camera.right !== width) {
      camera.left = -width;
      camera.right = width;
      camera.top = height;
      camera.bottom = -height;
      camera.updateProjectionMatrix();
    }
    camera.position.set(focus.x + aside, 15.6, focus.z + 14.18);
  }

  heading = new TravelHeading();

  releaseSteering() {
    this.heading.reset();
    this.bearing = this.lane = null;
  }

  switchView() {
    this.releaseSteering();
    this.iso = !!this.allowIso && !this.close && !this.iso;
    if (!this.iso) this.close = !this.close;
    this.yaw = this.close ? this.angle : 0;
  }

  turn(dx, dy, width) {
    this.releaseSteering();
    this.iso = false;
    this.close = true;
    this.angle -= dx * 5.6 / Math.max(540, width);
    this.pitch = clamp(this.pitch + dy * .004, .04, 1.1);
    this.yaw = this.angle;
    this.manualUntil = performance.now() + 2400;
  }

  scroll(delta) {
    if (this.close) this.zoom = clamp(this.zoom * Math.exp(clamp(delta, -150, 150) * .0014), .68, 2.1);
  }

  frame(game, dt, time) {
    const { path, camera, me, size } = game;
    // Match the first path even when the entrance faces east or west.
    // The separate boss chamber starts with the full tactical framing.
    const trail = path?.follow ? path.lab : null;
    if (trail !== this.trail) {
      this.trail = trail;
      this.releaseSteering();
      this.roads = null;
      this.angle = trail ? entryAngle(trail) : 0;
      this.close = !!trail && !this.iso;
      this.danger = 0;
    }
    const follow = this.close && me && !path?.climb;
    this.yaw = follow ? this.angle : 0;
    const fov = follow ? 54 : 40;
    if (!camera.isOrthographicCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.near = follow ? .14 : 1;
      camera.updateProjectionMatrix();
      game.framed = false;
    }
    if (!follow) return false;
    if (this.heading.angle !== null) {
      this.yaw = this.angle = this.heading.angle;
    } else if ((path?.auto != null || this.bearing != null) && performance.now() > (this.manualUntil || 0)) {
      const diff = (this.bearing ?? me.yaw + Math.PI) - this.angle;
      this.angle += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-3.2 * dt));
      this.yaw = this.angle;
    }
    const threat = !trail || game.foes().some(f => Math.hypot(f.x - me.x, f.z - me.z) < 9);
    this.danger = blend(this.danger, threat ? 1 : 0, dt * .67);
    const narrow = clamp(size.height / size.width - .85, 0, 1);
    const pitch = Math.min(1.22, this.pitch + this.danger * .34);
    const distance = ((this.touch ? 6.8 : 7.65) + narrow * 1.8 + this.danger * (4.8 + narrow * 2)) * this.zoom;
    const radius = distance * Math.cos(pitch);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    // Keep the feet above the action bar even at the closest zoom.
    const lift = trail?.floorId === 100 ? .028 : .13;
    const y = .62 + distance * (lift - .055 * this.danger);
    const tremor = game.shake * .11;
    game.shake *= Math.exp(-7.5 * dt);
    camera.position.set(me.x + s * radius + tremor * Math.sin(time * 71),
      y + distance * Math.sin(pitch) + tremor * Math.sin(time * 83), me.z + c * radius);
    // Aim down the path, easing the bias out as the camera frames a fight.
    const ahead = this.touch ? 0 : Math.min(1.45, radius*.21)*(1-this.danger);
    camera.lookAt(me.x-s*ahead, y, me.z-c*ahead);
    camera.updateMatrixWorld();
    return true;
  }
}
