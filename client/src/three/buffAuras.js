import * as THREE from 'three';
import { AFTER_HERO } from './swarm.js';

// A shape identifies the effect even when its colours are hard to distinguish.
// A named blessing takes precedence over the secondary stats it also grants.
const styles = Object.create(null);
function style(shape, color, accent, ids, priority = 2) {
  const art = { shape, color: new THREE.Color(color), accent: new THREE.Color(accent), priority };
  for (const id of ids) styles[id] = art;
}
style('flames', '#ff521c', '#ffdf63', ['fury'], 3);
style('stars', '#ffb324', '#fff3bb', ['stillFlame', 'openGate']);
style('ward', '#42e1af', '#fff7a8', ['mountainWind']);
style('ward', '#ff9b3f', '#fff3a6', ['ironRoots']);
style('flames', '#ff763b', '#ffd78a', ['warCry']);
style('wings', '#f6bd38', '#fffba0', ['hawkFocus', 'quiverRhythm', 'falconPact']);
style('wind', '#15eebd', '#c7ff96', ['trailWind', 'windWalker']);
style('blades', '#ba68ff', '#ffe6fe', ['knifeDance', 'echo']);
style('blades', '#44ed99', '#d6adff', ['blackClover']);
style('stars', '#3ecbff', '#e2fbff', ['clearMind', 'stormCharge']);
style('stars', '#9270ff', '#ffd4ff', ['astralLink']);
style('wisps', '#31ffc8', '#8abfff', ['marrowWard']);
style('wisps', '#bd76ff', '#7affec', ['ghostChoir']);
style('halo', '#ffd152', '#fffac4', ['innerLight', 'consecrated']);
style('halo', '#48ffbd', '#fff795', ['sanctuaryBell']);
style('notes', '#ff80ba', '#ffdc7c', ['heartBeat']);
style('notes', '#bb89ff', '#ffe798', ['tuningCall']);
style('ward', '#659eff', '#c0eeff', ['guard', 'oath', 'aegis'], 1);
style('flames', '#ff8847', '#ffd599', ['might', 'heat', 'overheat', 'taunt'], 1);
style('wind', '#5bdfff', '#c0fff5', ['swift'], 1);
style('notes', '#e389ff', '#fff8ca', ['tempo', 'sway', 'verve'], 1);
style('halo', '#4afd9b', '#c8ffbd', ['regen'], 1);
style('stars', '#7d9bff', '#d6fbff', ['flow', 'focus', 'keen'], 1);

export const auraColor = id => styles[id]?.color;

const TAU = 2 * Math.PI;
const { cos, sin, max, min } = Math;
// One strip batch for the whole arena. Each point has two edges, with a
// bright core and a soft falloff computed across the ribbon in the shader.
const CAPACITY = 16 * 256;
const vertexShader = `
  attribute vec4 tint;
  attribute float edge;
  varying vec4 ink;
  varying float across;
  void main() {
    ink = tint;
    across = edge;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
  }
`;
const fragmentShader = `
  varying vec4 ink;
  varying float across;
  void main() {
    float d = abs(across);
    float core = 1. - smoothstep(.06, .42, d);
    float glow = 1. - smoothstep(.05, 1., d);
    gl_FragColor = vec4(mix(ink.rgb, vec3(1.), .23 * core * core),
                         ink.a * (.68 * core + .32 * glow));
    #include <colorspace_fragment>
  }
`;

export class BuffAuras {
  constructor(root) {
    const geometry = new THREE.BufferGeometry();
    const attribute = (name, size) => {
      const attr = new THREE.BufferAttribute(new Float32Array(CAPACITY * 2 * size), size);
      geometry.setAttribute(name, attr.setUsage(THREE.DynamicDrawUsage));
      return attr;
    };
    this.positions = attribute('position', 3);
    this.tints = attribute('tint', 4);
    const edges = new Float32Array(CAPACITY * 2);
    for (let i = 0; i < edges.length; i++) edges[i] = i % 2 ? 1 : -1;
    geometry.setAttribute('edge', new THREE.BufferAttribute(edges, 1));
    this.indices = new THREE.BufferAttribute(new Uint16Array(CAPACITY * 6), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setIndex(this.indices);
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true, depthWrite: false,
      side: THREE.DoubleSide, toneMapped: false,
    });
    material.forceSinglePass = true;
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = 'Hero blessings';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = AFTER_HERO;
    root.add(this.mesh);
    this.clear();
  }

  clear() {
    this.active = new WeakMap();
    this.mesh.visible = false;
    this.mesh.geometry.setDrawRange(0, 0);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  update(units, me, now, camera, detail = 1, calm = false) {
    this.begin(camera, detail, calm);
    for (const u of units.values()) {
      if (u.kind !== 'hero') continue;
      if (u.down || u.gone || !u.actor.object.visible || (u !== me && u.veiled)) {
        this.active.delete(u.actor);
        continue;
      }
      this.wear(u.actor, u.st, now, u === me);
    }
    this.end();
  }

  begin(camera, detail, calm) {
    this.points = this.count = 0;
    this.detail = detail;
    this.calm = calm;
    // Build in an upright local frame facing the camera. Keep the trails
    // three-dimensional as the camera pitches down over the player.
    const m = camera.matrixWorld.elements;
    this.rx = m[0];
    this.rz = m[2];
    this.uy = m[5];
    this.uz = -m[2] * m[4] + m[0] * m[6];
  }

  end() {
    this.mesh.visible = this.count > 0;
    this.mesh.geometry.setDrawRange(0, this.count);
    if (!this.count) return;
    for (const a of [this.positions, this.tints, this.indices]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, a === this.indices ? this.count : this.points * 2 * a.itemSize);
      a.needsUpdate = true;
    }
  }

  // Each stroke starts with a new pair of vertices. Consecutive strokes
  // never share indices, even when two characters stand on the same spot.
  start(color, x, y, z, width = 0, alpha = 1) {
    this.ink = color;
    this.x = x; this.y = y; this.z = z;
    this.w = width; this.a = alpha;
    this.first = true;
  }

  to(x, y, z, width = 0, alpha = 1) {
    if (this.points + 2 > CAPACITY) return;
    const dx = x - this.x;
    const dy = (y - this.y) * this.uy + (z - this.z) * this.uz;
    const inv = 1 / max(.001, Math.sqrt(dx * dx + dy * dy));
    const nx = -dy * inv, ny = dx * inv;
    if (this.first) {
      this.point(this.x, this.y, this.z, nx * this.w, ny * this.w, this.a);
      this.first = false;
    }
    const i = this.points * 2, a = this.indices.array;
    a[this.count++] = i - 2; a[this.count++] = i - 1; a[this.count++] = i;
    a[this.count++] = i; a[this.count++] = i - 1; a[this.count++] = i + 1;
    this.point(x, y, z, nx * width, ny * width, alpha);
    this.x = x; this.y = y; this.z = z;
  }

  point(x, y, z, dx, dy, alpha) {
    const p = this.origin, c = this.ink, s = this.scale;
    const i = this.points++ * 2;
    const px = p.x + (x * this.rx - z * this.rz) * s;
    const py = p.y + y * s;
    const pz = p.z + (x * this.rz + z * this.rx) * s;
    const wx = (this.rx * dx - this.rz * this.uz * dy) * s;
    const wy = this.uy * dy * s;
    const wz = (this.rz * dx + this.rx * this.uz * dy) * s;
    this.positions.setXYZ(i, px - wx, py - wy, pz - wz);
    this.positions.setXYZ(i + 1, px + wx, py + wy, pz + wz);
    this.tints.setXYZW(i, c.r, c.g, c.b, alpha * this.strength);
    this.tints.setXYZW(i + 1, c.r, c.g, c.b, alpha * this.strength);
  }

  wear(actor, statuses, now, own) {
    let main, second, until;
    for (const [id, st] of statuses) {
      const art = styles[id];
      if (!art || (st.until !== null && st.until <= now)) continue;
      if (art === main) {
        until = until == null || st.until == null ? null : max(until, st.until);
        continue;
      }
      if (!main || art.priority >= main.priority) {
        second = main;
        main = art;
        until = st.until;
      } else if (!second || art.priority >= second.priority) second = art;
    }
    if (!main) {
      this.active.delete(actor);
      return;
    }
    let state = this.active.get(actor);
    if (state?.art !== main) {
      state = { art: main, born: now };
      this.active.set(actor, state);
    }
    this.origin = actor.object.position;
    this.scale = actor.height / 1.95;
    this.full = own && this.detail > .45;
    this.steps = this.full ? 26 : own || this.detail > .45 ? 16 : 10;
    const age = max(0, now - state.born);
    const t = this.calm ? .6 : age;
    const arrival = this.calm ? 0 : max(0, 1 - age * 1.7);
    this.strength = (own ? 1 : .53) * (until == null ? 1 : min(1, (until - now) * 2.5));
    this.scale *= 1 + .13 * arrival;
    const { color, accent, shape } = main;
    this[shape](t, color, accent);
    // Stacked blessings share one silhouette. A second colour threads the
    // lower orbit instead of covering the hero with more large effects.
    if (own && (second || arrival)) {
      this.arc(second?.color ?? accent, -t * 2, 4.7, .7 + .24 * arrival, .24, .12, .075, .85);
    }
  }

  arc(color, start, span, radius, y, slope, width, alpha = 1) {
    for (let i = 0; i <= this.steps; i++) {
      const k = i / this.steps, a = start + k * span;
      const x = sin(a) * radius, z = cos(a) * radius;
      if (!i) this.start(color, x, y + x * slope, z);
      else this.to(x, y + x * slope, z, width * sin(k * Math.PI), alpha);
    }
  }

  star(c, x, y, z, r) {
    this.start(c, x, y - r, z);
    this.to(x, y, z, r * .65);
    this.to(x, y + r, z);
    this.start(c, x - r * .78, y, z);
    this.to(x, y, z, r * .45);
    this.to(x + r * .78, y, z);
  }

  flames(t, color, accent) {
    const n = this.full ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + t * .66, x = sin(a), z = cos(a);
      // Shorter flames across the front leave the face and weapon clear.
      const h = (1.39 + .26 * sin(6 * t + i * 4)) * (1 - .42 * z);
      const lean = .16 * sin(i + t * 4);
      this.start(color, x * .52, .08, z * .52);
      for (let j = 1; j <= 8; j++) {
        const k = j / 8, r = .56 + .34 * k + .08 * sin(k * 7 - t * 6 + i);
        this.to(x * r + k * (lean + .09 * sin(i + t * 5 + k * 8)), .08 + h * k, z * r,
          .46 * (1 - k) * sin(k * 3.5), .94 - .22 * k);
      }
      this.start(accent, x * .54, .05, z * .54);
      this.to(x * .68, .06 + h * .23, z * .68, .16, .9);
      this.to(x * .81 - lean * .52, .1 + h * .61, z * .81);
      if (i % 2 === 0) this.star(accent, x * .91, .24 + ((t * .85 + i * .37) % 1) * h, z * .91, .114);
    }
    this.arc(accent, -3 * t, 4.9, .64, .43, .36, .1);
  }

  wind(t, color, accent) {
    for (let i = 0; i < 3; i++) {
      const n = this.steps;
      for (let j = 0; j <= n; j++) {
        const k = j / n, a = t * 3 + i * TAU / 3 + k * 4.6;
        const r = .57 + .48 * k, y = .15 + .16 * i + k * k * .93;
        if (!j) this.start(color, sin(a) * r, y, cos(a) * r);
        else this.to(sin(a) * r, y, cos(a) * r, .115 * sin(k * Math.PI), .82);
      }
    }
    this.arc(accent, 3 * t, 4.5, .8, .32, .23, .064);
  }

  wings(t, color, accent) {
    const flap = .15 * sin(t * 2.8);
    for (const d of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const h = 1.96 + flap - i * .32;
        this.start(i % 2 ? accent : color, d * .22, 1.03, -.25);
        this.to(d * .55, 1.18 - i * .094, -.35, .093);
        this.to(d * (.93 - .07 * i), h - .21 + i * .045, -.43, .15);
        this.to(d * (1.32 - .108 * i), h, -.62);
      }
      this.star(accent, d * 1.01, 1.81 + flap, -.55, .125);
    }
    this.arc(color, t * 1.8, 4.6, .66, .46, .31, .072);
  }

  stars(t, color, accent) {
    for (const d of [-1, 1]) {
      const a = d * t * 1.6, r = .87;
      this.arc(color, a, 5.65, r, .98, .86 * d, .068);
      for (let i = 0; i < 3; i++) {
        const b = a + i * TAU / 3, x = sin(b) * r;
        this.star(accent, x, .98 + x * .86 * d, cos(b) * r, i ? .098 : .186);
      }
    }
  }

  halo(t, color, accent) {
    this.arc(accent, t, TAU, .42, 2.12, .11, .086);
    this.arc(color, t + Math.PI, TAU, .42, 2.12, .11, .086);
    for (let i = 0; i < 5; i++) {
      const k = (.4 * t + .38 * i) % 1, a = t * .6 + i * TAU / 5;
      const x = .83 * sin(a), z = .83 * cos(a), y = .17 + k * 1.58, r = .17 * sin(k * Math.PI);
      this.start(color, x, y - r, z, r * .4);
      this.to(x, y + r, z, r * .4);
      this.start(color, x - r * .8, y, z, r * .4);
      this.to(x + r * .8, y, z, r * .4);
    }
  }

  ward(t, color, accent) {
    this.arc(color, t, 5.5, .83, .76, 0, .084);
    for (let i = 0; i < 3; i++) {
      const a = t * .83 + i * TAU / 3, x = .84 * sin(a), z = .84 * cos(a);
      const y = .84 + .08 * sin(t * 2 + i);
      this.start(color, x, y + .29, z, .066);
      for (const [dx, dy] of shield) this.to(x + dx, y + dy, z, .066);
      this.star(accent, x, y, z, .175);
    }
  }

  blades(t, color, accent) {
    for (let i = 0; i < 3; i++) {
      const a = 2.32 * t + i * TAU / 3, y = .88 + .33 * sin(a), x = sin(a) * .87, z = cos(a) * .87;
      this.arc(color, a - 1.74, 1.74, .87, .88, .38, .116);
      this.start(accent, x - .09, y - .23, z);
      this.to(x, y, z, .119);
      this.to(x + .16, y + .36, z);
    }
  }

  wisps(t, color, accent) {
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j <= 9; j++) {
        const k = j / 9, a = i * TAU / 3 - t * 1.4 + 1.5 * (1 - k);
        const x = sin(a) * .9, z = cos(a) * .9, y = .37 + k * (.86 + .36 * sin(a * 2 + t));
        if (!j) this.start(color, x, y, z);
        else this.to(x, y, z, .17 * k, k);
        if (j === 9) this.star(accent, x, y, z, .21);
      }
    }
  }

  notes(t, color, accent) {
    for (let i = 0; i < 2; i++) this.arc(color, t + i * .4, 5.7, .84, .62 + i * .14, .28, .048);
    for (let i = 0; i < 4; i++) {
      const a = t * 1.25 + i * TAU / 4, x = sin(a) * .84, z = cos(a) * .84;
      const y = .96 + .24 * sin(t * 3 + i * 1.6) + .28 * x;
      this.start(accent, x - .14, y - .05, z);
      this.to(x - .04, y, z, .14);
      this.to(x + .07, y + .04, z);
      this.start(accent, x + .03, y, z, .044);
      this.to(x + .03, y + .32, z, .05);
      this.to(x + .18, y + .2, z, .082);
    }
  }
}

const shield = [[.22, .18], [.19, -.1], [0, -.32], [-.19, -.1], [-.22, .18], [0, .29]];
