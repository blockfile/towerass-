/**
 * Combat effects: glowing shards, flat shapes (decals.js) and a few solid ones, each kind drawn in one call from a pool
 * that exists before the fight starts. What a skill looks like is written in spells.js with the words defined here.
 *
 * `gain` is the brightness of whatever starts next and `thrift` the share of its shards. Effects of allies and blows that
 * must not outshine a warning start inside dimly().
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CLEAR, clearing, clearly } from './clear.js';
import { Decals } from './decals.js';
import { cone, ease, ico, lerp, octa, plate } from './kit.js';
import { AFTER_HERO, Swarm } from './swarm.js';
import { softDot } from './textures.js';
import { SkillTrails } from './skillTrails.js';
import { brushPool } from './brush.js';
import { Signs } from './vfxAilments.js';

const MAX = 1400;
const UP = new THREE.Vector3(0, 1, 0);
const v = new THREE.Vector3();
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const s = new THREE.Vector3();
const col = new THREE.Color();
const E = new THREE.Euler();
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

/** Bakes a shade into every facet, so that unlit shapes still look cut from stone. */
export function facets(geometry, { up = 0.3, side = 0.25, base = 0.78 } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const shade = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) shade.fill(base + up * n.getY(i) + side * n.getZ(i) - side * 0.7 * n.getX(i), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  return g;
}
// Positive Y points along the flight line. The shaft, split fletching and
// broadhead are one instance, shared by direct shots and falling volleys.
export function arrowShape() {
  const shaft = new THREE.CylinderGeometry(.068,.073,3.92,6).toNonIndexed();
  const tip = new THREE.OctahedronGeometry(1).scale(.34,.74,.14).translate(0,1.91,0);
  const vane = new THREE.OctahedronGeometry(1).scale(.27,.61,.09).translate(0,-1.58,0);
  return facets(mergeGeometries([shaft,tip,vane,vane.clone().rotateY(Math.PI/2)]));
}

/** An eighth note. */
export function noteShape() {
  const parts = [plate([[-0.3, -0.36], [-0.16, -0.5], [0.06, -0.46], [0.13, -0.3], [0, -0.16], [-0.22, -0.18]], 0.1), plate([[0.05, -0.34], [0.13, -0.34], [0.13, 0.5], [0.05, 0.5]], 0.08), plate([[0.12, 0.5], [0.4, 0.2], [0.36, 0.04], [0.12, 0.26]], 0.07)];
  return facets(mergeGeometries(parts), { up: 0.05, side: 0.2, base: 0.9 }).rotateX(-Math.PI / 2).rotateY(Math.PI);
}
/** A pale rim around a dark face, folded along the middle. */
function kite() {
  const half = (side, k, depth) => plate([[0, -0.62], [0.4 * side, 0.1], [0.34 * side, 0.46], [0, 0.6]].map(([x, y]) => [x * k, y * k]), depth).rotateY(-0.32 * side);
  const both = (k, depth) => mergeGeometries([half(1, k, depth), half(-1, k, depth)]);
  return mergeGeometries([facets(both(1, 0.07), { up: 0.2, side: 0.2, base: 1.05 }), facets(both(0.76, 0.12), { up: 0.1, side: 0.12, base: 0.34 })]);
}
const sword = () => facets(mergeGeometries([plate([[-0.2, 0.5], [0, 0], [0.2, 0.5], [0.13, 3], [-0.13, 3]], 0.1), plate([[-0.46, 3], [0.46, 3], [0.38, 3.18], [-0.38, 3.18]], 0.16), plate([[-0.07, 3.2], [0.07, 3.2], [0.07, 3.9], [-0.07, 3.9]], 0.1)]));
const plusLight = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };

/** A pillar of light: bright at the foot, gone at the top, and soft at the sides however wide it is. */
const column = () => new THREE.CylinderGeometry(0.8, 1, 1, 20, 1, true).translate(0, 0.5, 0);
const beaconMaterial = () => new THREE.ShaderMaterial({
  ...plusLight,
  uniforms: clearing,
  vertexShader: /* glsl */ `
    varying vec3 n; varying vec3 toEye; varying float up; varying vec3 tint; varying vec3 at;
    void main() {
      vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
      n = normalize(vec3(normal.x, 0.0, normal.z));
      toEye = cameraPosition - world.xyz;
      at = world.xyz;
      up = position.y; tint = instanceColor;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 n; varying vec3 toEye; varying float up; varying vec3 tint; varying vec3 at;
    ${CLEAR}
    void main() {
      float middle = max(0.0, dot(normalize(n), normalize(vec3(toEye.x, 0.0, toEye.z))));
      gl_FragColor = vec4(tint * pow(middle, 1.7) * pow(max(0.0, 1.0 - up), 1.4) * clearOf(at), 0.0);
    }`,
});

const shellVertex = /* glsl */ `
  attribute vec3 corner; attribute vec4 state;
  varying vec3 b; varying vec3 n; varying vec3 toEye; varying vec3 tint; varying vec4 st;
  void main() {
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    n = normalize(mat3(instanceMatrix) * normal);
    toEye = normalize(cameraPosition - world.xyz);
    b = corner; tint = instanceColor; st = state;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
const shellFragment = /* glsl */ `
  varying vec3 b; varying vec3 n; varying vec3 toEye; varying vec3 tint; varying vec4 st;
  void main() {
    float edge = 1.0 - smoothstep(0.0, 0.045, min(b.x, min(b.y, b.z)));
    float rim = pow(1.0 - abs(dot(n, toEye)), 2.0);
    gl_FragColor = vec4(tint * (edge * (0.14 + st.y * 0.36) + rim * (0.14 + 0.3 * st.y) + 0.02 + st.z * 0.14) * st.x, 0.0);
  }`;
/** The faceted dome of a shield: state = [opacity, how much of it is left, pulse]. */
function shells(parent, max) {
  const g = ico(1, 1);
  g.setAttribute('corner', new THREE.BufferAttribute(Float32Array.from({ length: g.attributes.position.count * 3 }, (_, i) => (i % 9 % 4 === 0 ? 1 : 0)), 3));
  g.computeVertexNormals();
  return new Swarm(parent, g, new THREE.ShaderMaterial({ ...plusLight, vertexShader: shellVertex, fragmentShader: shellFragment }), max, { decal: true });
}

export class Vfx {
  constructor() {
    this.object = new THREE.Group();
    this.gain = 1;
    this.thrift = 1;
    // Scales decorative particles once at emission, even for delayed effects.
    // Rings, alarms, beams, projectiles and ground patterns stay intact.
    this.particleScale = 1;
    this.timers = [];

    this.shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), MAX);
    this.shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shards.frustumCulled = false;
    this.shards.renderOrder = AFTER_HERO;
    this.shards.setColorAt(0, col.set('#fff'));
    this.shards.count = 0;
    /** One row per shard: position, velocity, life left, whole life, size, gravity, drag, spin, colour. */
    this.dust = Array.from({ length: MAX }, () => new Float32Array(15));
    this.alive = 0;
    this.object.add(this.shards);

    const bright = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, vertexColors: true, ...o });
    this.ground = new Decals(this.object, 110, { ground: true });
    this.air = new Decals(this.object, 220);
    this.pillars = new Swarm(this.object, column(), beaconMaterial(), 40);
    const soft = () => new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
    const spot = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.flares = new Swarm(this.object, spot(), clearly(soft()), 48);
    /** Those of a blow that is about to land: they are part of its warning, so nothing takes light from them. */
    this.alarms = new Swarm(this.object, spot(), soft(), 12);
    this.spears = new Swarm(this.object, facets(cone(0.5, 1, 5).translate(0, 0.5, 0)), bright(), 120);
    this.gems = new Swarm(this.object, facets(octa(1)), bright(), 150);
    this.rocks = new Swarm(this.object, ico(1), new THREE.MeshStandardMaterial({ color: '#8d8198', flatShading: true }), 90);
    this.notes = new Swarm(this.object, noteShape(), bright({ side: THREE.DoubleSide }), 110);
    this.kites = new Swarm(this.object, kite(), bright(), 24);
    this.swords = new Swarm(this.object, sword(), bright(), 8);
    this.domes = shells(this.object, 16);
    this.fires = new Signs(this.object, 72);
    /** Light that wide flares have thrown lately; `calm` asks for less of it. */
    this.glare = 0;
    this.calm = false;
    this.trails = new SkillTrails(this.object);
    this.arrows = new Swarm(this.object, arrowShape(), bright(), 60);
    this.brushes = brushPool(this.object);
    this.swarms = [this.arrows, this.brushes, this.pillars, this.flares, this.alarms, this.spears, this.gems, this.rocks, this.notes, this.kites, this.swords, this.domes, this.fires];

    this.light = new THREE.PointLight('#fff', 0, 9, 1.6);
    this.object.add(this.light);
  }

  // ---------------------------------------------------------------- how much of it

  /** Effects started inside `fn` stay dim and sparse. */
  dimly(gain, thrift, fn) {
    const before = [this.gain, this.thrift];
    this.gain *= gain;
    this.thrift *= thrift;
    fn();
    [this.gain, this.thrift] = before;
  }
  /** Run `fn` later, as bright as things are now. */
  after(delay, fn) {
    if (delay <= 0) return fn();
    this.timers.push({ left: delay, fn, gain: this.gain, thrift: this.thrift });
  }

  // ---------------------------------------------------------------- words

  /** Throw shards. `dir` biases them; `gravity` pulls them down (negative lets them rise). */
  emit({ at, n = 12, color, power = 2, speed = 3, dir = null, up = 1.5, gravity = 6, life = 0.6, size = 0.05, spread = 0.12, drag = 1.5, inward = false }) {
    let count = n * this.thrift * this.particleScale;
    count = Math.floor(count) + (Math.random() < count % 1 ? 1 : 0);
    col.set(color).multiplyScalar(power * (0.45 + 0.55 * this.gain));
    for (let i = 0; i < count; i++) {
      // Full: the oldest are at the front and are the first to be written over.
      const d = this.dust[this.alive < MAX ? this.alive++ : (Math.random() * MAX) | 0];
      v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
      const pace = speed * rnd(0.35, 1) * (inward ? -1 : 1);
      const push = dir ? speed * rnd(0.4, 1) : 0;
      d[0] = at.x + v.x * spread;
      d[1] = at.y + v.y * Math.min(spread, 0.8);
      d[2] = at.z + v.z * spread;
      d[3] = v.x * pace + (dir ? dir.x * push : 0);
      d[4] = v.y * pace + (dir ? dir.y * push : 0) + up * rnd(0.3, 1);
      d[5] = v.z * pace + (dir ? dir.z * push : 0);
      d[6] = d[7] = life * rnd(0.6, 1.15);
      d[8] = size * rnd(0.5, 1.4);
      d[9] = gravity;
      d[10] = drag;
      d[11] = rnd(-9, 9);
      d[12] = col.r;
      d[13] = col.g;
      d[14] = col.b;
    }
  }

  glow(at, color, intensity = 30) {
    if (this.gain < 0.3) return;
    this.light.position.copy(at);
    this.light.color.set(color);
    this.light.intensity = intensity * this.gain;
  }

  /** A crescent facing the player, as a blade leaves it. */
  arc(at, color, { size = 1, roll = rnd(-0.8, 0.8), life = 0.26, delay = 0, span = 1.3, power = 2.2, turn = Math.random() < 0.5 ? 1 : -1 } = {}) {
    this.air.add('sweep', { at, reach: size * 1.15, a: span, b: turn, color, power: power * this.gain, life, delay, face: true, roll, step: (o, k) => {
      o.state[1] = ease(Math.min(1, k * 1.9)) * 1.05;
      o.fade = 1 - k ** 2.4;
    } });
  }
  /** The path of a blade around someone: `arc` radians wide, `yaw` its middle. */
  sweep(at, color, { yaw = 0, r = 3, arc = 2, turn = 1, life = 0.26, delay = 0, power = 1.5, tilt = 0 } = {}) {
    q.setFromAxisAngle(UP, yaw).multiply(new THREE.Quaternion().setFromAxisAngle(v.set(1, 0, 0), tilt));
    this.air.add('sweep', { at, reach: r, a: arc > 6 ? Math.PI : arc / 2, b: turn, color, power: power * this.gain, life, delay, q, step: (o, k) => {
      o.state[1] = arc > 6 ? k * 1.15 : ease(Math.min(1, k * 1.7)) * 1.08;
      o.fade = (1 - k) ** 0.8;
    } });
  }
  /** A ring that grows (or closes, when `to` is smaller). On the ground unless `vertical`. */
  ring(at, color, { from = 0.2, to = 2.4, life = 0.5, width = 0.12, power = 1.6, delay = 0, vertical = false } = {}) {
    const reach = Math.max(from, to);
    this.air.add('ring', { at, reach, a: from, b: Math.min(1.1, Math.max(0.1, width * reach * 1.6)), color, power: power * this.gain, life, delay, face: vertical, step: (o, k) => {
      o.look[2] = lerp(from, to, 1 - (1 - k) ** 2.4);
      o.fade = (1 - k) ** 1.3;
    } });
  }
  disc(at, color, { r = 1, life = 0.4, power = 1, delay = 0, face = false } = {}) {
    this.air.add('disc', { at, reach: r, color, power: power * this.gain, life, delay, face, step: (o, k) => (o.fade = 1 - k) });
  }
  pillar(at, color, { radius = 0.5, height = 5, life = 0.7, delay = 0, power = 0.95 } = {}) {
    this.pillars.add({ at: { x: at.x, y: 0.02, z: at.z }, color, power: power * this.gain, size: new THREE.Vector3(radius, height, radius), life, delay, step: (o, k) => {
      o.s.set(radius * (1 - k * 0.6), height * (0.75 + 0.25 * Math.min(1, k * 5)), radius * (1 - k * 0.6));
      o.fade = (1 - k) ** 1.2;
    } });
  }
  flare(at, color, size = 1.6, life = 0.22, delay = 0, pool = this.flares) {
    // The larger, the fainter: a wide one at full strength would blind. So would several shortly after one another.
    const power = (1.5 * Math.min(1, (1.8 / size) ** 0.8) * this.gain * (this.calm ? 0.45 : 1)) / (1 + this.glare * 0.7);
    this.glare += this.gain * Math.min(1, (size / 3) ** 2);
    pool.add({ at, color, power, life, delay, face: true, size, step: (o, k) => {
      o.s.setScalar(size * (0.6 + k * 0.8));
      o.fade = 1 - k;
    } });
  }
  /** The flash that says: answer now. */
  alarm(at, color, size, life) {
    this.flare(at, color, size, life, 0, this.alarms);
  }
  /** Smoke: soft, dark or coloured, laid over what is behind it. */
  puff(at, color, { n = 5, r = 0.7, spread = 0.5, life = 0.8, rise = 0.7, opacity = 0.7 } = {}) {
    for (let i = 0; i < Math.ceil(n * Math.max(0.5, this.thrift) * this.particleScale); i++) {
      const size = r * rnd(0.6, 1.2);
      this.air.add('puff', { at: v.set(at.x + rnd(-spread, spread), at.y + rnd(-0.3, 0.4), at.z + rnd(-spread, spread)), reach: size, color, life: life * rnd(0.7, 1.2), face: true, roll: rnd(0, TAU), step: (o, k, dt) => {
        o.p.y += rise * dt * (1 - k);
        o.s.setScalar(size * 1.14 * (0.6 + 0.8 * Math.sqrt(k)));
        o.fade = opacity * Math.min(1, k * 8) * (1 - k);
      } });
    }
  }
  /** A straight glow from one point to another. style 0 light, 1 links, 2 lightning. */
  beam(from, to, color, { width = 0.3, life = 0.25, power = 1.8, style = 0, delay = 0, grow = 0 } = {}) {
    const len = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    if (len < 0.2) return;
    q.setFromUnitVectors(v.set(0, 0, 1), s.copy(to).sub(from).normalize());
    this.air.add('beam', { at: s.copy(from).add(to).multiplyScalar(0.5), reach: width, a: len / 2, b: style, c: grow ? 0 : 1, color, power: power * this.gain, life, delay, q, step: (o, k) => {
      if (grow) o.state[1] = Math.min(1, k / grow);
      o.fade = 1 - k ** 2;
    } });
  }
  /** The streak a rushing hero leaves, from where they started to where they are. */
  streak(from, actor, color, { width = 0.5, life = 0.4, power = 1.2, y = 0.7 } = {}) {
    const start = new THREE.Vector3(from.x, y, from.z);
    const o = this.air.add('beam', { at: start, reach: width, a: 0.1, c: 1, color, power: power * this.gain, life, step: (item, k) => {
      const { x, z } = actor.object.position;
      const len = Math.max(0.1, Math.hypot(x - start.x, z - start.z));
      item.p.set((start.x + x) / 2, y, (start.z + z) / 2);
      item.q.setFromAxisAngle(UP, Math.atan2(x - start.x, z - start.z));
      item.s.set(width * (1 - k * 0.6), 1, len / 2);
      item.look[2] = len / 2;
      item.fade = (1 - k) ** 0.7;
    } });
    return o;
  }
  /** Tongues of fire that stand up out of a place, the middle first. */
  blaze(at, { n = 8, reach = 1, tall = 1.8, life = 0.7, colors = ['#ff7a2a', '#ffae3c'] } = {}) {
    const top = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const seen = Math.min(1, 0.35 + 0.65 * this.gain);
    for (let i = 0; i < Math.ceil(n * Math.max(0.6, Math.min(1.4, this.thrift))); i++) {
      const a = i * 2.4 + rnd(0, 0.5);
      const far = Math.sqrt((i + 0.3) / n);
      const h = tall * (1.15 - 0.5 * far) * rnd(0.8, 1.15) * 0.62;
      const wide = 0.3 + h * 0.42;
      const foot = v.set(at.x + Math.sin(a) * reach * far, 0.05, at.z + Math.cos(a) * reach * far).clone();
      this.fires.add({ kind: 'blaze', at: foot, w: wide, h, color: colors[i % 3 ? 0 : 1], life: life * rnd(0.75, 1.1), delay: far * 0.09, step: (o, k) => {
        const grown = Math.max(0.02, Math.min(1, k * 6) * (1 - Math.max(0, (k - 0.5) / 0.5) ** 1.5));
        o.s.set(wide * (0.5 + 0.5 * grown), 1, h * grown);
        o.p.copy(foot).addScaledVector(top, h * grown * 0.86);
        o.fade = seen * Math.min(1, (1 - k) * 4);
      } });
    }
  }
  /** Spikes of ice or thorns out of the ground. */
  spikes(at, color, { n = 7, radius = 0.55, height = 0.8, life = 0.8, power = 1.05 } = {}) {
    for (let i = 0; i < Math.ceil(n * Math.max(0.5, this.thrift)); i++) {
      const a = (i / n) * TAU + rnd(-0.3, 0.3);
      const h = height * rnd(0.6, 1.2);
      const d = radius * rnd(0.6, 1.1);
      q.setFromEuler(new THREE.Euler(Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45));
      this.spears.add({ at: { x: at.x + Math.sin(a) * d, y: 0, z: at.z + Math.cos(a) * d }, color, power, q, life: life * rnd(0.85, 1.1), step: (o, k) => {
        const grown = k < 0.14 ? ease(k / 0.14) : 1 - ease(Math.max(0, (k - 0.6) / 0.4));
        o.s.set(h * 0.32 * Math.max(0.01, grown), h * Math.max(0.01, grown), h * 0.32 * Math.max(0.01, grown));
      } });
    }
  }
  rubble(at, n = 9, radius = 1) {
    for (let i = 0; i < Math.ceil(n * this.thrift * this.particleScale); i++) {
      const a = rnd(0, TAU);
      const [x, z] = [at.x + Math.cos(a) * radius * 0.4, at.z + Math.sin(a) * radius * 0.4];
      const [vx, vz, vy, size] = [Math.cos(a) * rnd(0.6, 2.4), Math.sin(a) * rnd(0.6, 2.4), rnd(2.4, 4.8), rnd(0.06, 0.19)];
      this.rocks.add({ at: { x, y: 0, z }, life: 0.85, size, step: (o, k) => {
        const t = k * 0.85;
        o.p.set(x + vx * t, Math.max(0.02, vy * t - 6.2 * t * t), z + vz * t);
        o.q.setFromEuler(new THREE.Euler(t * 9, t * 7, 0));
        o.s.setScalar(size * (1 - Math.max(0, (k - 0.7) / 0.3)));
      } });
    }
  }
  /** Glowing pieces thrown out of something that breaks. They tumble, bounce once and shrink away. */
  chunks(at, color, { n = 10, size = 0.14, speed = 3, up = 3, spread = 0.3, life = 0.95, power = 1.05, long = 1.6 } = {}) {
    const start = { x: at.x, y: at.y, z: at.z };
    for (let i = 0; i < Math.ceil(n * Math.max(0.4, this.thrift) * this.particleScale); i++) {
      const a = rnd(0, TAU);
      const d = spread * Math.sqrt(Math.random());
      const p0 = { x: start.x + Math.sin(a) * d, y: Math.max(0.1, start.y + rnd(-0.6, 0.6) * Math.max(0.3, spread)), z: start.z + Math.cos(a) * d };
      const [vx, vy, vz] = [Math.sin(a) * speed * rnd(0.4, 1.1), up * rnd(0.4, 1.2), Math.cos(a) * speed * rnd(0.4, 1.1)];
      const big = size * rnd(0.5, 1.35);
      const [rx, ry] = [rnd(-9, 9), rnd(-9, 9)];
      const lasts = life * rnd(0.75, 1.15);
      const down = (vy + Math.sqrt(vy * vy + 22 * p0.y)) / 11;
      this.gems.add({ at: p0, color, power: power * (0.45 + 0.55 * Math.min(1.2, this.gain)), life: lasts, step: (o, k) => {
        const t = k * lasts;
        const s2 = t - down;
        o.p.set(p0.x + vx * t, s2 < 0 ? p0.y + vy * t - 5.5 * t * t : Math.max(0.04, Math.abs(vy) * 0.5 * s2 - 5.5 * s2 * s2), p0.z + vz * t);
        o.q.setFromEuler(E.set(rx * t, ry * t, 0));
        const left = big * (1 - ease(Math.max(0, (k - 0.62) / 0.38)));
        o.s.set(left * 0.7, left * long, left * 0.55);
      } });
    }
  }
  /** Broken ground that stays for a moment. */
  crack(at, r, { life = 1.6, color = '#0d0818' } = {}) {
    this.ground.add('crack', { at, reach: r, color, life, step: (o, k) => (o.fade = (1 - k ** 3) * 0.85) });
  }
  /** Notes that fly out and rise. */
  chime(at, color, { n = 3, speed = 1.6, up = 1.3, life = 0.9, size = 0.3, spread = 0.3, power = 1.15 } = {}) {
    for (let i = 0; i < Math.ceil(n * Math.max(0.5, this.thrift)); i++) {
      const a = (i / n) * TAU + rnd(-0.5, 0.5);
      const [vx, vz, vy] = [Math.sin(a) * speed * rnd(0.6, 1), Math.cos(a) * speed * rnd(0.6, 1), up * rnd(0.7, 1.2)];
      const tilt = rnd(-0.35, 0.35);
      const big = size * rnd(0.8, 1.15);
      this.notes.add({ at: v.set(at.x + Math.sin(a) * spread, at.y, at.z + Math.cos(a) * spread), color, power, life: life * rnd(0.8, 1.15), face: true, roll: tilt, step: (o, k, dt) => {
        const slow = Math.exp(-k * 2.2);
        o.p.x += vx * dt * slow;
        o.p.z += vz * dt * slow;
        o.p.y += vy * dt;
        o.roll = tilt + Math.sin(k * 9) * 0.22;
        o.s.setScalar(big * Math.min(1, k * 7) * (1 - Math.max(0, (k - 0.7) / 0.3)));
      } });
    }
  }
  /** Something light flies from one person to another. */
  wisp(from, to, color, { life = 0.32, size = 0.12, arc = 1.1, trail = 0.045, power = 1.9, pace = ease } = {}) {
    const a = from.clone();
    const b = to.clone();
    const { gain, thrift } = this;
    this.gems.add({ at: a, color, power: power * (0.5 + 0.5 * gain), size, life, step: (o, k, dt) => {
      o.p.lerpVectors(a, b, pace(k));
      o.p.y += Math.sin(k * Math.PI) * arc;
      o.q.setFromEuler(new THREE.Euler(k * 9, k * 12, 0));
      this.dimly(gain, thrift, () => this.emit({ at: o.p, n: dt * 90, color, speed: 0.4, up: 0.2, gravity: 0, life: 0.35, size: trail, spread: 0.05 }));
    } });
  }
  // Descend along the shaft, embed the arrowhead, then dissolve.
  rainArrow(at, tint, yaw, delay, flight) {
    const dir = new THREE.Vector3(.23*Math.sin(yaw),-1,.23*Math.cos(yaw)).normalize();
    const end = new THREE.Vector3(at.x,.43,at.z);
    const start = end.clone().addScaledVector(dir,-6);
    this.arrows.add({ at:start, q:q.setFromUnitVectors(UP,dir), color:tint, power:1.36*this.gain,
      size:.23, delay, life:flight+.32, step(o,k) {
        const t = flight > 0 ? Math.min(1, o.age/flight) : 1;
        o.p.lerpVectors(start,end,t**1.4);
        o.s.setScalar(.23 * Math.min(1,(1-k)*3.5));
      } });
  }

  /** Something falls from the sky to `at` in `life` seconds. shape: gem | rock | sword */
  fall(at, color, spark, { shape = 'gem', life = 0.42, size = 0.3, from = [-2.4, 8, -1.6] } = {}) {
    const end = new THREE.Vector3(at.x, 0.2, at.z);
    const start = new THREE.Vector3(at.x + from[0], from[1], at.z + from[2]);
    const pool = { gem: this.gems, rock: this.rocks, sword: this.swords }[shape];
    const { gain, thrift } = this;
    pool.add({ at: start, color, power: { gem: 1.7, rock: 1, sword: 1.02 }[shape], size, life: shape === 'sword' ? life + 0.35 : life, step: (o, k, dt) => {
      const t = shape === 'sword' ? Math.min(1, (k * (life + 0.35)) / life) : k;
      o.p.lerpVectors(start, end, t ** 1.6);
      if (shape !== 'sword') o.q.setFromEuler(new THREE.Euler(k * 7, k * 9, 0));
      else o.s.setScalar(size * (1 - Math.max(0, (k - 0.75) / 0.25)));
      if (t < 1) this.dimly(gain, thrift, () => this.emit({ at: o.p, n: dt * (shape === 'sword' ? 60 : 150), color: spark, speed: 0.6, up: 0.3, gravity: 0, life: 0.38, size: 0.05 * (1 + size), spread: size * 0.5 }));
    } });
  }

  // ---------------------------------------------------------------- what happens to people

  mend(target, color = '#b6f5c8', spark = '#6fe0a0') {
    this.ring(target.at(0).setY(0.06), color, { from: 1.05, to: 0.35, life: 0.6, width: 0.1, power: 1 });
    this.emit({ at: target.at(0.25), n: 20, color: spark, speed: 0.7, up: 2.2, gravity: -1.4, life: 0.95, size: 0.045, spread: target.radius * 1.3 });
    this.glow(target.at(0.6), color, 10);
  }
  mana(target) {
    this.emit({ at: target.at(0.5), n: 16, color: '#6fb8ff', speed: 1.6, up: 0.8, gravity: -1, life: 0.6, size: 0.04, spread: target.radius * 1.9, inward: true });
  }
  /** Damage over time does its work. */
  tick(target, status) {
    const o = { burn: ['#ff8a3a', 2.4, -1.5, 0.055], poison: ['#7fd860', 1.4, 3.5, 0.05], bleed: ['#c22f4a', 0.9, 9, 0.05] }[status] ?? ['#cdbfae', 1, 2, 0.05];
    this.emit({ at: target.at(0.45), n: 11, color: o[0], power: status === 'bleed' ? 1.2 : 1.8, speed: 1.1, up: o[1], gravity: o[2], life: 0.65, size: o[3], spread: target.radius * 0.9 });
  }
  shatter(target) {
    this.emit({ at: target.at(0.35), n: 46, color: target.elite ? '#ff9447' : '#a99bc7', power: 1.6, speed: 2.2, up: 2.6, gravity: -0.6, drag: 1.8, life: 1.3, size: 0.06, spread: target.radius * 1.1 });
  }

  // ---------------------------------------------------------------- every frame

  update(dt, time) {
    this.trails.update(dt, this.calm, this.particleScale);
    if (this.timers.length) {
      const due = [];
      this.timers = this.timers.filter((t) => (t.left -= dt) > 0 || !due.push(t));
      for (const t of due) this.dimly(t.gain, t.thrift, t.fn);
    }
    const { dust, shards } = this;
    let n = 0;
    for (let i = 0; i < this.alive; i++) {
      const d = dust[i];
      d[6] -= dt;
      if (d[6] <= 0) continue;
      const slow = Math.exp(-d[10] * dt);
      d[4] -= d[9] * dt;
      d[3] *= slow;
      d[4] *= slow;
      d[5] *= slow;
      d[0] += d[3] * dt;
      d[1] += d[4] * dt;
      d[2] += d[5] * dt;
      if (d[1] < 0.03 && d[9] > 0) {
        d[1] = 0.03;
        d[4] *= -0.35;
      }
      q.setFromAxisAngle(v.set(0.6, 0.7, 0.38), time * d[11]);
      shards.setMatrixAt(n, m.compose(v.set(d[0], d[1], d[2]), q, s.setScalar(d[8] * Math.min(1, (d[6] / d[7]) * 2.2))));
      shards.instanceColor.array.set(d.subarray(12, 15), n * 3);
      // Swap instead of copy: the living stay at the front.
      dust[i] = dust[n];
      dust[n++] = d;
    }
    this.alive = n;
    shards.count = n;
    if (n) for (const a of [shards.instanceMatrix, shards.instanceColor]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
    for (const w of this.swarms) w.update(dt, this.camera);
    this.ground.update(dt, time, this.camera);
    this.air.update(dt, time, this.camera);
    this.light.intensity *= Math.exp(-7 * dt);
    this.glare *= Math.exp(-2.5 * dt);
  }

  /** Before a fight one of everything is drawn, so the graphics card has prepared it all. settle() clears it away. */
  rehearse(at) {
    for (const w of this.swarms) w.add({ at, size: 0.5, look: [0, 0, 0, 0], state: [1, 1, 1, 0] });
    for (const d of [this.ground, this.air]) d.add('light', { at, reach: 1 });
    this.emit({ at, n: 20, color: '#fff' });
    this.light.intensity = 1;
  }
  settle() {
    this.trails.clear();
    for (const w of [...this.swarms, this.ground.swarm, this.air.swarm]) w.clear();
    this.timers.length = 0;
    this.alive = 0;
    this.shards.count = 0;
    this.light.intensity = 0;
  }

  dispose() {
    this.trails.dispose();
    for (const w of [...this.swarms, this.ground.swarm, this.air.swarm]) w.dispose();
    this.shards.geometry.dispose();
    this.shards.material.dispose();
    this.shards.dispose();
    this.object.removeFromParent();
  }
}
