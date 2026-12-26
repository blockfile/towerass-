/** Combat effects: a pool of glowing shards plus short-lived meshes (arcs, rings, bolts, pillars). */
import * as THREE from 'three';
import { box, cone, ease, glowMaterial, ico, lerp, octa, plate } from './kit.js';
import { softDot } from './textures.js';

const MAX = 900;
const UP = new THREE.Vector3(0, 1, 0);
const v = new THREE.Vector3();
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const s = new THREE.Vector3();
const col = new THREE.Color();
const rnd = (a, b) => a + Math.random() * (b - a);

export const FX = {
  slash: { color: '#fff0d8', spark: '#ffcf8a' },
  impact: { color: '#ffd9a0', spark: '#ff9447' },
  whirl: { color: '#ffe3bd', spark: '#ffb066' },
  execute: { color: '#ff6a4a', spark: '#ff9447' },
  venom: { color: '#9be36a', spark: '#6fcf5a' },
  shadow: { color: '#b48cff', spark: '#7c5bd6' },
  knives: { color: '#d8ecff', spark: '#8fd0ff', travel: 0.2, shape: 'knife' },
  arcane: { color: '#b79bff', spark: '#9a7bff', travel: 0.26, shape: 'bolt' },
  fire: { color: '#ffae52', spark: '#ff6a2a', travel: 0.32, shape: 'bolt', size: 1.7 },
  frost: { color: '#bfeaff', spark: '#7fd0ff' },
  starfall: { color: '#ffe6a8', spark: '#c9a0ff', travel: 0.42, shape: 'star', size: 1.6 },
  holy: { color: '#ffeab0', spark: '#ffd36a' },
  radiance: { color: '#ffeab0', spark: '#ffd36a' },
  judgement: { color: '#fff1c4', spark: '#ffcf5e', travel: 0.28, shape: 'blade' },
  heal: { color: '#b6f5c8', spark: '#6fe0a0' },
  ward: { color: '#8ff0dc', spark: '#5cc8b0' },
  quake: { color: '#ffc58a', spark: '#c9a27a' },
  thorns: { color: '#cde07a', spark: '#8fb04a', travel: 0.22, shape: 'thorn' },
  web: { color: '#f2f6ff', spark: '#cfe0ff', travel: 0.26, shape: 'bolt' },
  howl: { color: '#a8f0ea', spark: '#6fd0c8' },
};
export const travelTime = (fx) => FX[fx]?.travel ?? 0;

export class Vfx {
  constructor() {
    this.object = new THREE.Group();
    this.material = new THREE.MeshBasicMaterial({ toneMapped: false });
    this.shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), this.material, MAX);
    this.shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shards.frustumCulled = false;
    this.pool = Array.from({ length: MAX }, () => ({ life: 0 }));
    this.cursor = 0;
    m.makeScale(0, 0, 0);
    for (let i = 0; i < MAX; i++) {
      this.shards.setMatrixAt(i, m);
      this.shards.setColorAt(i, col.set('#fff'));
    }
    this.object.add(this.shards);
    this.light = new THREE.PointLight('#fff', 0, 9, 1.6);
    this.object.add(this.light);
    /** Brightness of arcs, rings, pillars and flares. Turned down for blows that must not outshine a warning. */
    this.gain = 1;
    this.live = [];
    this.domes = new Map();
    this.samples = new Map();
  }

  /** Throw shards. `dir` biases them; `gravity` pulls them down (negative lets them rise). */
  emit({ at, n = 12, color, power = 2, speed = 3, dir = null, up = 1.5, gravity = 6, life = 0.6, size = 0.05, spread = 0.12, drag = 1.5, inward = false }) {
    for (let i = 0; i < n; i++) {
      const p = this.pool[this.cursor];
      const id = this.cursor;
      this.cursor = (this.cursor + 1) % MAX;
      v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
      p.pos = new THREE.Vector3(at.x + v.x * spread, at.y + v.y * spread, at.z + v.z * spread);
      p.vel = v.clone().multiplyScalar(speed * rnd(0.35, 1) * (inward ? -1 : 1));
      if (dir) p.vel.addScaledVector(dir, speed * rnd(0.4, 1));
      p.vel.y += up * rnd(0.3, 1);
      p.life = p.max = life * rnd(0.6, 1.15);
      p.size = size * rnd(0.5, 1.4);
      p.gravity = gravity;
      p.drag = drag;
      p.spin = rnd(-9, 9);
      this.shards.setColorAt(id, col.set(color).multiplyScalar(power));
    }
    this.shards.instanceColor.needsUpdate = true;
  }

  /** Add a mesh that lives for `life` seconds. step(k, dt) gets its age from 0 to 1. */
  add(object, life, step, delay = 0) {
    object.visible = delay <= 0;
    this.object.add(object);
    this.live.push({ object, life, step, age: -delay });
    if (delay <= 0) step?.(0, 0);
    return object;
  }

  /** Effects started inside `fn` stay dim. */
  quietly(fn) {
    this.gain = 0.32;
    fn();
    this.gain = 1;
  }

  glow(at, color, intensity = 30) {
    this.light.position.copy(at);
    this.light.color.set(color);
    this.light.intensity = intensity * this.gain;
  }

  arc(at, color, { size = 1, roll = rnd(-0.8, 0.8), life = 0.26, flat = false, delay = 0, tilt = 0 } = {}) {
    const g = new THREE.RingGeometry(0.62, 0.95, 18, 1, 0, 2.6);
    const pos = g.attributes.position;
    // Taper both ends into points
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r = Math.hypot(x, y);
      const a = Math.atan2(y, x);
      const k = Math.sin((Math.min(2.6, Math.max(0, a)) / 2.6) * Math.PI);
      const nr = lerp(0.9, r, k);
      pos.setXY(i, Math.cos(a) * nr, Math.sin(a) * nr);
    }
    const mat = glowMaterial(color, 2.6 * this.gain, { transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.copy(at);
    const holder = mesh;
    if (flat) holder.rotation.set(-Math.PI / 2 + tilt, 0, roll);
    this.add(holder, life, (k) => {
      const e = ease(k);
      if (!flat && this.camera) holder.quaternion.copy(this.camera.quaternion).multiply(q.setFromAxisAngle(v.set(0, 0, 1), roll - 1.3 + e * 1.1));
      else if (flat) holder.rotation.z = roll + e * 5;
      holder.scale.setScalar(size * (0.7 + e * 0.5));
      mat.opacity = 1 - k * k;
    }, delay);
  }

  ring(at, color, { from = 0.2, to = 2.4, life = 0.5, width = 0.12, power = 2, delay = 0, vertical = false } = {}) {
    const mat = glowMaterial(color, power * this.gain, { transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(1 - width, 1, 40), mat);
    mesh.position.copy(at);
    if (!vertical) mesh.rotation.x = -Math.PI / 2;
    this.add(mesh, life, (k) => {
      if (vertical && this.camera) mesh.quaternion.copy(this.camera.quaternion);
      mesh.scale.setScalar(lerp(from, to, 1 - (1 - k) ** 2.4));
      mat.opacity = (1 - k) ** 1.4;
    }, delay);
  }

  pillar(at, color, { radius = 0.5, height = 5, life = 0.7, delay = 0 } = {}) {
    const mat = glowMaterial(color, 1.5 * this.gain, { transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.8, radius, height, 10, 1, true), mat);
    mesh.position.set(at.x, height / 2, at.z);
    this.add(mesh, life, (k) => {
      mesh.scale.set(1 - k * 0.75, 1, 1 - k * 0.75);
      mesh.rotation.y += 0.05;
      mat.opacity = 0.55 * (1 - k);
    }, delay);
  }

  flare(at, color, size = 1.6, life = 0.22) {
    const mat = new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(color).multiplyScalar(2.4 * this.gain), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(at);
    this.add(sprite, life, (k) => {
      sprite.scale.setScalar(size * (0.6 + k * 0.8));
      mat.opacity = 1 - k;
    });
  }

  /** Something flies from one point to another and leaves a trail. */
  bolt(from, to, fx) {
    const { color, spark, travel, shape, size = 1 } = FX[fx];
    const geo = { bolt: () => octa(0.13), star: () => octa(0.17), knife: () => plate([[-0.05, 0], [0.05, 0], [0, 0.42]], 0.02), thorn: () => cone(0.05, 0.42, 4), blade: () => plate([[-0.16, 0], [0, -0.5], [0.16, 0], [0.1, 2.2], [-0.1, 2.2]], 0.06) }[shape]();
    const start = from.clone();
    const end = to.clone();
    if (shape === 'star') start.set(end.x - 2.2 + rnd(-0.5, 0.5), 7.5, end.z - 1.5);
    if (shape === 'blade') {
      start.set(end.x, 6.5, end.z);
      end.y = 0.6;
    }
    const mesh = new THREE.Mesh(geo, glowMaterial(color, 2.4));
    const dir = end.clone().sub(start).normalize();
    if (shape === 'knife' || shape === 'thorn') mesh.quaternion.setFromUnitVectors(UP, dir);
    const arc = shape === 'bolt' ? 0.5 : 0;
    let trail = 0;
    this.add(mesh, travel, (k, dt) => {
      const e = shape === 'bolt' ? k : k * k * 0.4 + k * 0.6;
      mesh.position.lerpVectors(start, end, e);
      mesh.position.y += Math.sin(k * Math.PI) * arc;
      if (shape === 'bolt' || shape === 'star') {
        mesh.rotation.x += dt * 9;
        mesh.rotation.y += dt * 12;
        mesh.scale.setScalar(size);
      }
      trail += dt;
      while (trail > 0.012) {
        trail -= 0.012;
        this.emit({ at: mesh.position, n: shape === 'blade' ? 3 : 2, color: spark, speed: 0.5, up: 0.2, gravity: 0, life: 0.32, size: 0.045 * size, spread: 0.06 * size });
      }
      this.light.position.copy(mesh.position);
      this.light.color.set(color);
      this.light.intensity = 14;
    });
  }

  spikes(at, color, { n = 7, radius = 0.55, height = 0.8 } = {}) {
    const mat = glowMaterial(color, 1.15, { transparent: true, opacity: 0.85 });
    const group = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3);
      const h = height * rnd(0.6, 1.2);
      const c = new THREE.Mesh(cone(0.09, h, 4), mat);
      c.position.set(Math.cos(a) * radius * rnd(0.6, 1.1), h / 2, Math.sin(a) * radius * rnd(0.6, 1.1));
      c.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      group.add(c);
    }
    group.position.set(at.x, 0, at.z);
    this.add(group, 0.75, (k) => {
      group.scale.y = k < 0.15 ? ease(k / 0.15) : 1;
      mat.opacity = 0.85 * (1 - Math.max(0, (k - 0.5) / 0.5));
    });
  }

  rubble(at, n = 9, radius = 1) {
    const mat = new THREE.MeshStandardMaterial({ color: '#7d7188', flatShading: true });
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2);
      const mesh = new THREE.Mesh(ico(rnd(0.06, 0.17)), i ? mat.clone() : mat);
      const start = new THREE.Vector3(at.x + Math.cos(a) * radius * 0.3, 0, at.z + Math.sin(a) * radius * 0.3);
      const vx = Math.cos(a) * rnd(0.6, 2);
      const vz = Math.sin(a) * rnd(0.6, 2);
      const vy = rnd(2.4, 4.6);
      this.add(mesh, 0.85, (k) => {
        const t = k * 0.85;
        mesh.position.set(start.x + vx * t, Math.max(0.02, vy * t - 6.2 * t * t), start.z + vz * t);
        mesh.rotation.set(t * 9, t * 7, 0);
        mesh.scale.setScalar(1 - Math.max(0, (k - 0.7) / 0.3));
      });
    }
  }

  web(actor) {
    const at = actor.at(0.5);
    for (let i = 0; i < 4; i++) this.ring(at, '#eaf2ff', { from: actor.height * 0.7, to: actor.height * (0.18 + i * 0.12), life: 0.75, width: 0.04, power: 1.3, vertical: true });
    for (let i = 0; i < 6; i++) {
      const mat = glowMaterial('#eaf2ff', 1.2, { transparent: true });
      const bar = new THREE.Mesh(box(0.018, actor.height * 1.1, 0.018), mat);
      bar.position.copy(at);
      this.add(bar, 0.75, (k) => {
        if (this.camera) bar.quaternion.copy(this.camera.quaternion).multiply(q.setFromAxisAngle(v.set(0, 0, 1), (i / 6) * Math.PI));
        bar.scale.y = 1 - ease(k) * 0.4;
        mat.opacity = 1 - k;
      });
    }
  }

  /** A faint faceted dome stays around a unit for as long as it has a shield. */
  setShield(actor, share) {
    let d = this.domes.get(actor);
    if (share <= 0) {
      if (d) {
        this.domes.delete(actor);
        this.emit({ at: actor.at(0.5), n: 22, color: FX.ward.spark, speed: 3.5, size: 0.05, spread: actor.height * 0.35 });
        d.mesh.removeFromParent();
        d.mesh.geometry.dispose();
        d.mesh.material.dispose();
      }
      return;
    }
    if (!d) {
      const mat = glowMaterial(FX.ward.color, 1, { transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: false });
      const mesh = new THREE.Mesh(ico(1, 1), mat);
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(ico(1.002, 1)), new THREE.LineBasicMaterial({ color: FX.ward.color, transparent: true, opacity: 0.35 }));
      mesh.add(wire);
      this.object.add(mesh);
      d = { mesh, wire, pulse: 1 };
      this.domes.set(actor, d);
    }
    d.share = share;
    d.pulse = 1;
  }

  // ---------------------------------------------------------------- by skill

  /** Effects that start at the caster when the clip reaches its impact point. */
  launch(fx, source, targets) {
    const c = FX[fx] ?? FX.impact;
    const hand = source.at(0.72);
    if (c.travel) {
      targets.forEach((t) => this.bolt(hand, t.at(0.55), fx));
      this.flare(hand, c.color, 1);
      return;
    }
    const feet = source.at(0.02).setY(0.05);
    if (fx === 'whirl') {
      this.arc(source.at(0.45), c.color, { size: 2.3, flat: true, life: 0.42 });
      this.arc(source.at(0.6), c.color, { size: 1.9, flat: true, life: 0.42, roll: 2.6, tilt: 0.15 });
    } else if (fx === 'frost') {
      this.ring(feet, c.color, { to: 6.5, life: 0.75, width: 0.16 });
      this.ring(feet, c.spark, { to: 5, life: 0.75, width: 0.05, delay: 0.08 });
      this.emit({ at: source.at(0.4), n: 60, color: c.spark, speed: 7, up: 0.6, gravity: 1, life: 0.7, size: 0.055 });
    } else if (fx === 'radiance') {
      this.pillar(source.object.position, c.color, { radius: 0.7, height: 7, life: 0.9 });
      this.ring(feet, c.color, { to: 6, life: 0.8, width: 0.2 });
      this.emit({ at: source.at(0.8), n: 50, color: c.spark, speed: 5, up: 2, gravity: 1.5, life: 0.9, size: 0.05 });
    } else if (fx === 'howl') {
      for (let i = 0; i < 4; i++) this.ring(source.at(0.8), c.color, { to: 2.6 + i * 0.5, life: 0.65, width: 0.06, delay: i * 0.1, vertical: true });
    } else if (fx === 'quake') {
      this.ring(feet, c.color, { to: 4.6, life: 0.55, width: 0.2, power: 1.5 });
      this.rubble(source.object.position, 10, source.radius * 2);
    }
  }

  /** Effects on each target when it is struck, healed or shielded. */
  impact(fx, source, target) {
    const c = FX[fx] ?? FX.impact;
    const at = target.at(0.55);
    const dir = v.copy(target.object.position).sub(source.object.position).setY(0.1).normalize().clone();
    const big = Math.max(1, target.height / 2);
    const sparks = (n, o = {}) => this.emit({ at, n, color: c.spark, dir, speed: 4, up: 1.6, life: 0.5, size: 0.05, ...o });
    switch (fx) {
      case 'slash':
        this.arc(at, c.color, { size: 0.95 * big });
        sparks(12);
        break;
      case 'execute':
        this.arc(at, c.color, { size: 1.5 * big, roll: 0.5, life: 0.34 });
        this.arc(at, '#ffd0b0', { size: 1.4 * big, roll: 2.1, life: 0.34, delay: 0.05 });
        this.flare(at, c.color, 3);
        sparks(36, { speed: 6.5, life: 0.75, size: 0.065 });
        this.ring(target.at(0).setY(0.05), c.color, { to: 2.4 });
        break;
      case 'venom':
        this.arc(at, c.color, { size: 0.9 * big });
        sparks(20, { up: 2.6, gravity: 9, size: 0.06 });
        break;
      case 'shadow':
        this.arc(at, c.color, { size: 1.2 * big, roll: 0.3 });
        this.arc(at, c.spark, { size: 1.1 * big, roll: -1.1, delay: 0.06 });
        sparks(26, { gravity: -0.5, drag: 3, life: 0.8, size: 0.07 });
        break;
      case 'holy':
        this.arc(at, c.color, { size: 1.05 * big });
        this.pillar(target.object.position, c.color, { radius: 0.28, height: 3.4, life: 0.45 });
        sparks(16, { gravity: -1, life: 0.7 });
        break;
      case 'fire':
        this.flare(at, c.color, 3.4, 0.3);
        this.ring(at, c.color, { to: 1.9, life: 0.35, vertical: true });
        sparks(44, { dir: null, speed: 5.5, up: 2.2, gravity: 2.5, life: 0.75, size: 0.08 });
        break;
      case 'arcane':
        this.flare(at, c.color, 2);
        sparks(20, { dir: null, gravity: 0, drag: 3.5, life: 0.55 });
        break;
      case 'frost':
        this.spikes(target.object.position, c.color, { radius: target.radius * 1.25, height: target.height * 0.45 });
        sparks(18, { gravity: 4 });
        break;
      case 'starfall':
        this.flare(at, c.color, 3.2, 0.28);
        this.ring(target.at(0).setY(0.05), c.color, { to: 2.6, life: 0.5 });
        sparks(34, { dir: null, speed: 6, up: 3, size: 0.065, life: 0.8 });
        break;
      case 'judgement':
        this.pillar(target.object.position, c.color, { radius: 0.9, height: 8, life: 0.7 });
        this.ring(target.at(0).setY(0.05), c.color, { to: 3.2, life: 0.6, width: 0.2 });
        this.flare(at, c.color, 3.6, 0.3);
        sparks(40, { dir: null, speed: 6, up: 3, life: 0.9, size: 0.06 });
        break;
      case 'quake':
        this.rubble(target.object.position, 8, target.radius * 2);
        this.ring(target.at(0).setY(0.05), c.color, { to: 2.2, life: 0.4, power: 1.4 });
        sparks(14, { size: 0.06 });
        break;
      case 'web':
        this.web(target);
        break;
      case 'heal':
      case 'radiance':
      case 'ward':
        break;
      default:
        this.flare(at, c.color, 1.5 * big);
        this.ring(at, c.color, { to: 1.1 * big, life: 0.26, vertical: true, width: 0.2 });
        sparks(16);
    }
    if (!['heal', 'ward', 'radiance'].includes(fx)) this.glow(at.clone().setY(at.y + 0.5), c.spark, 26);
  }

  mend(target) {
    const c = FX.heal;
    this.ring(target.at(0).setY(0.05), c.color, { from: 0.9, to: 0.3, life: 0.6, width: 0.08 });
    this.emit({ at: target.at(0.25), n: 22, color: c.spark, speed: 0.7, up: 2.2, gravity: -1.4, life: 0.95, size: 0.045, spread: target.radius * 1.3 });
    this.glow(target.at(0.6), c.color, 12);
  }
  mana(target) {
    this.emit({ at: target.at(0.5), n: 14, color: '#6fb8ff', speed: 1.6, up: 0.8, gravity: -1, life: 0.6, size: 0.04, spread: target.radius * 1.6, inward: true });
  }
  tick(target, status) {
    const c = status === 'burn' ? FX.fire : FX.venom;
    this.emit({ at: target.at(0.4), n: 18, color: c.spark, speed: 1.2, up: status === 'burn' ? 2.4 : 1.4, gravity: status === 'burn' ? -1.5 : 4, life: 0.7, size: 0.055, spread: target.radius });
  }
  shatter(target) {
    this.emit({ at: target.at(0.35), n: 46, color: target.elite ? '#ff9447' : '#a99bc7', power: 1.6, speed: 2.2, up: 2.6, gravity: -0.6, drag: 1.8, life: 1.3, size: 0.06, spread: target.radius * 1.1 });
  }

  update(dt, time) {
    let changed = false;
    for (let i = 0; i < MAX; i++) {
      const p = this.pool[i];
      if (p.life <= 0) continue;
      changed = true;
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.vel.multiplyScalar(Math.exp(-p.drag * dt));
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < 0.03 && p.gravity > 0) {
        p.pos.y = 0.03;
        p.vel.y *= -0.35;
      }
      const k = Math.max(0, p.life / p.max);
      q.setFromAxisAngle(v.set(0.6, 0.7, 0.38), time * p.spin);
      m.compose(p.pos, q, s.setScalar(p.life <= 0 ? 0 : p.size * Math.min(1, k * 2.2)));
      this.shards.setMatrixAt(i, m);
    }
    if (changed) this.shards.instanceMatrix.needsUpdate = true;

    this.live = this.live.filter((e) => {
      e.age += dt;
      if (e.age < 0) return true;
      e.object.visible = true;
      e.step?.(Math.min(1, e.age / e.life), dt);
      if (e.age < e.life) return true;
      e.object.removeFromParent();
      e.object.traverse((o) => {
        if (!o.isSprite) o.geometry?.dispose();
        o.material?.dispose?.();
      });
      return false;
    });
    for (const [actor, d] of this.domes) {
      d.pulse = Math.max(0, d.pulse - dt * 1.6);
      actor.at(0.5, d.mesh.position);
      const r = Math.max(actor.height * 0.62, actor.radius * 1.5);
      d.mesh.scale.setScalar(r * (1 + d.pulse * 0.12));
      d.mesh.rotation.y = time * 0.25;
      d.mesh.material.opacity = 0.05 + d.pulse * 0.3;
      d.wire.material.opacity = 0.16 + 0.2 * d.share + d.pulse * 0.4;
    }
    this.light.intensity *= Math.exp(-7 * dt);
  }

  /**
   * Preparing an effect for the graphics card can take a tenth of a second, and three.js throws the preparation away
   * with the last material that used it. So before a fight every effect is drawn once, by rehearse(), and settle() then
   * keeps one material of each kind until the end.
   */
  rehearse(source, target) {
    for (const fx of Object.keys(FX)) {
      this.launch(fx, source, [target]);
      this.impact(fx, source, target);
    }
    this.pillar(target.object.position, '#fff');
    this.mend(target);
    this.setShield(target, 0.5);
    for (const e of this.live) {
      e.age = 0;
      e.object.visible = true;
      e.object.traverse((o) => (o.frustumCulled = false));
      e.step?.(0.3, 0);
    }
  }
  settle() {
    for (const d of this.domes.values()) this.live.push({ object: d.mesh });
    this.domes.clear();
    for (const { object } of this.live) {
      object.removeFromParent();
      object.traverse((o) => {
        if (!o.isSprite) o.geometry?.dispose();
        const m = o.material;
        if (!m) return;
        const kind = [m.type, m.transparent, m.side, m.blending, m.fog, m.flatShading, !!m.map].join();
        if (this.samples.has(kind)) m.dispose();
        else this.samples.set(kind, m);
      });
    }
    this.live = [];
    for (const p of this.pool) p.life = Math.min(p.life, 0.001);
    this.light.intensity = 0;
  }

  dispose() {
    for (const m of this.samples.values()) m.dispose();
    for (const e of this.live) e.object.traverse((o) => {
      if (!o.isSprite) o.geometry?.dispose();
      o.material?.dispose?.();
    });
    for (const d of this.domes.values()) {
      d.mesh.geometry.dispose();
      d.mesh.material.dispose();
      d.wire.geometry.dispose();
      d.wire.material.dispose();
    }
    this.shards.dispose();
    this.shards.geometry.dispose();
    this.material.dispose();
    this.object.removeFromParent();
  }
}
