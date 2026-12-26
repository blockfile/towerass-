/**
 * What a harmful effect looks like on a body, whatever body it is: ice around it, roots over its feet, and signs that
 * face the camera (flames, sparks, a dark cloud). Each kind is one draw call for the whole fight. Which of them someone
 * wears is decided in fight/ailments.js; puddles and circles on the floor are in decals.js.
 *
 *   signs.add({ kind, at, w, h, color })   a quad of half width w and half height h. look = [kind, w, h, 0]
 *                                          state = [opacity, 0, 0, seed]
 *   ice, roots                             Swarms of shapes with radius 1 and height 1, their feet at y = 0
 *                                          the state of ice: [opacity, light running through it 0..1, cracks 0..1, seed]
 */
import * as THREE from 'three';
import { bake, cyl, part, rough, seeded, solidMaterial } from './kit.js';
import { Swarm } from './swarm.js';

const NAMES = ['flame', 'bubbles', 'wound', 'sparks', 'stars', 'ghost', 'chain', 'cracks', 'sink', 'gloom', 'blaze'];
export const SIGN = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const TAU = Math.PI * 2;
const plus = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

const signVertex = /* glsl */ `
  attribute vec4 look; attribute vec4 state;
  varying vec2 p; flat varying vec3 tint; flat varying vec4 vLook; flat varying vec4 vState;
  void main() {
    p = vec2(-position.x, position.z);
    tint = instanceColor; vLook = look; vState = state;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }`;

const signFragment = /* glsl */ `
  uniform float time; uniform float jumps;
  varying vec2 p; flat varying vec3 tint; flat varying vec4 vLook; flat varying vec4 vState;
  const float PI = 3.14159265;

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float hash(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 v) {
    vec2 i = floor(v); vec2 f = fract(v);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  /** Straight from corner to corner, as lightning goes. */
  float jag(float x, float s) { return mix(hash(floor(x) + s * 17.0), hash(floor(x) + 1.0 + s * 17.0), fract(x)); }
  float fog(vec2 v) { return noise(v) * 0.6 + noise(v * 2.3 + 7.0) * 0.4; }
  float bump(float d, float width) { return exp(-d * d / (width * width)); }
  float segment(vec2 v, vec2 a, vec2 b) {
    vec2 d = b - a;
    return length(v - a - d * clamp(dot(v - a, d) / dot(d, d), 0.0, 1.0));
  }
  /** Distance to a five-pointed star of radius 1. */
  float star(vec2 v) {
    const vec2 k1 = vec2(0.80902, -0.58779);
    const vec2 k2 = vec2(-0.80902, -0.58779);
    v.x = abs(v.x);
    v -= 2.0 * max(dot(k1, v), 0.0) * k1;
    v -= 2.0 * max(dot(k2, v), 0.0) * k2;
    v.x = abs(v.x);
    v.y -= 1.0;
    vec2 ba = 0.45 * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
    float h = clamp(dot(v, ba) / dot(ba, ba), 0.0, 1.0);
    return length(v - ba * h) * sign(v.y * ba.x - v.x * ba.y);
  }

  void main() {
    int kind = int(vLook.x + 0.5);
    float seed = vState.w;
    // In units of the smaller half, so that shapes keep their proportions on wide and on tall bodies.
    vec2 q = p * vLook.yz / min(vLook.y, vLook.z);
    vec3 c = tint;
    float light = 0.0;
    float paint = 0.0;

    if (kind == 0) {
      // Tongues of fire in three plain tones that climb past the body and leave it to be seen between them.
      float up = (p.y + 0.86 - 0.42 * p.x * p.x) / 1.8;
      float lean = p.x + (noise(vec2(up * 1.8 - time * 1.3, seed)) - 0.5) * 0.3 * up;
      // Tall thin cells that run upward: each becomes one tongue.
      float n = noise(vec2(lean * 3.6 + seed, up * 1.5 - time * 1.7)) * 0.7 + noise(vec2(lean * 7.5 - seed, up * 3.4 - time * 2.9)) * 0.3;
      float side = abs(lean) / (0.84 - 0.42 * up);
      // In front of the body they stay low, so that it can be seen burning.
      float body = smoothstep(0.66, 0.2, length(vec2(p.x * 1.05, p.y * 0.85 + 0.04)));
      float heat = n * 1.5 - 0.06 - up * 0.66 - side * side * 0.36 - body * 0.42 + 0.26 * smoothstep(0.3, 0.0, up);
      heat *= smoothstep(0.0, 0.08, up) * smoothstep(1.0, 0.86, abs(p.y)) * smoothstep(1.0, 0.88, abs(p.x));
      float outer = smoothstep(0.2, 0.25, heat);
      float mid = smoothstep(0.36, 0.41, heat);
      float core = smoothstep(0.6, 0.65, heat);
      c = mix(vec3(0.8, 0.13, 0.02), mix(vec3(0.98, 0.36, 0.04), vec3(1.0, 0.7, 0.2), core), mid);
      paint = outer * (0.66 + 0.24 * mid);
      light = outer * 0.06 + core * 0.12;
    } else if (kind == 1) {
      // Bubbles that rise, swell and burst, out of a thin haze.
      for (int i = 0; i < 7; i++) {
        float f = float(i);
        float life = time * (0.42 + 0.2 * hash(f + seed)) + hash(f * 3.1 + seed);
        float k = fract(life);
        float turn = hash(floor(life) + f * 7.0 + seed);
        vec2 at = vec2((turn - 0.5) * 1.5 + sin(k * 7.0 + f) * 0.07, -0.72 + k * 1.55);
        float size = (0.1 + 0.11 * hash(f * 5.3 + seed)) * (0.55 + 0.6 * k);
        float d = length((p - at) * vLook.yz / min(vLook.y, vLook.z)) - size;
        float burst = smoothstep(0.86, 0.98, k);
        float shell = bump(d - burst * 0.12, 0.028 + burst * 0.02) * (1.0 - burst);
        float body = smoothstep(0.02, -0.02, d) * (1.0 - burst);
        light = max(light, shell * 0.95 + bump(length((p - at) * vLook.yz / min(vLook.y, vLook.z) - vec2(-size, size) * 0.4), size * 0.22) * body * 0.9);
        paint = max(paint, body * 0.42);
      }
      float haze = fog(p * 1.6 + vec2(seed, -time * 0.35)) * smoothstep(0.95, 0.2, length(p - vec2(0.0, -0.35)));
      paint = max(paint, smoothstep(0.34, 0.7, haze) * 0.26);
    } else if (kind == 2) {
      // Three cuts, and what runs down from them.
      vec2 v = mat2(0.84, 0.54, -0.54, 0.84) * q;
      float wide = 0.0;
      for (int i = -1; i < 2; i++) {
        float x = v.x - float(i) * 0.3;
        float len = 0.62 - 0.12 * abs(float(i));
        wide = max(wide, smoothstep(0.0, 0.03, 0.085 * (1.0 - pow(min(1.0, abs(v.y) / len), 2.0)) - abs(x + 0.06 * v.y * v.y)));
      }
      float drips = 0.0;
      for (int i = 0; i < 5; i++) {
        float f = float(i);
        float life = time * (0.55 + 0.25 * hash(f + seed)) + hash(f * 2.7 + seed);
        float k = fract(life);
        float x = (f - 2.0) * 0.21 + (hash(floor(life) + f) - 0.5) * 0.12;
        float top = -0.12 + 0.3 * hash(f * 9.0 + seed);
        float y = top - k * k * 0.95;
        drips = max(drips, smoothstep(0.05, 0.02, segment(q, vec2(x, y), vec2(x, min(top, y + 0.2 * (1.0 - k) + 0.05)))) * (1.0 - smoothstep(0.75, 1.0, k)));
      }
      float all = max(wide, drips);
      c = mix(c * 0.55, c, wide);
      paint = all * 0.92;
      light = wide * 0.55 + drips * 0.2;
    } else if (kind == 3) {
      // Lightning that crawls around the body. It jumps from place to place, its brightness stays the same.
      float r = length(p);
      float angle = atan(p.x, p.y);
      for (int i = 0; i < 4; i++) {
        float f = float(i);
        float jump = floor(time * jumps + f * 0.37);
        float at = hash(jump + f * 5.0 + seed) * 2.0 * PI - PI;
        float off = abs(atan(sin(angle - at), cos(angle - at)));
        float path = 0.42 + 0.34 * hash(jump * 1.7 + f + seed) + (jag(angle * 4.0 + 40.0, jump + f) - 0.5) * 0.42 + (jag(angle * 10.0 + 90.0, jump - f) - 0.5) * 0.15;
        float d = abs(r - path) * min(vLook.y, vLook.z);
        float ends = smoothstep(0.85, 0.55, off);
        light += (bump(d, 0.018) * 1.25 + exp(-d * 17.0) * 0.22) * ends;
        paint = max(paint, exp(-d * 11.0) * ends * 0.3);
      }
      c = mix(c * vec3(0.5, 0.6, 1.0), vec3(1.0, 0.97, 0.82), clamp(light, 0.0, 1.0));
    } else if (kind == 4) {
      // Stars going round above a head: the far ones are small and dim.
      float line = abs(length(q * vec2(1.0, 2.5)) - 0.8);
      light = bump(line, 0.05) * 0.22;
      for (int i = 0; i < 4; i++) {
        float a = float(i) * PI * 0.5 + time * 2.6 + seed;
        float near = 0.5 - 0.5 * sin(a);
        vec2 at = vec2(cos(a) * 0.8, sin(a) * 0.32);
        float size = 0.17 + 0.11 * near;
        float turn = time * 1.7 + float(i);
        float d = star(mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * (q - at) / size) * size;
        float in_ = smoothstep(0.012, -0.012, d);
        light = max(light, (in_ * 0.4 + exp(-max(0.0, d) * 18.0) * 0.16) * (0.45 + 0.55 * near));
        paint = max(paint, in_ * 0.7);
      }
    } else if (kind == 5) {
      // The thing it runs from: a pale face with a long mouth, hanging over it.
      vec2 v = q + vec2(sin(time * 2.1 + seed) * 0.05, sin(time * 3.0 + seed) * 0.05);
      float wave = sin(v.x * 11.0 + time * 5.0) * 0.07;
      float skull = length(v * vec2(1.0, 0.92) - vec2(0.0, 0.2)) - 0.56;
      float cloak = max(abs(v.x) - 0.56 + 0.12 * smoothstep(0.1, -0.7, v.y), max(v.y - 0.2, -v.y - 0.72 - wave));
      float body = smoothstep(0.03, -0.03, min(skull, cloak));
      float eyes = length((vec2(abs(v.x), v.y) - vec2(0.23, 0.27)) * vec2(1.0, 0.68)) - 0.125;
      float open = 0.17 + 0.05 * sin(time * 4.0 + seed);
      float mouth = length((v - vec2(0.0, -0.18)) * vec2(1.25, 0.16 / open * 0.75)) - 0.15;
      float holes = smoothstep(0.02, -0.02, min(eyes, mouth));
      float below = smoothstep(-0.8, 0.1, v.y);
      paint = body * mix(0.35 + 0.5 * below, 0.95, holes);
      light = body * (1.0 - holes) * (0.2 + 0.25 * below) + bump(min(skull, cloak), 0.05) * 0.35;
      c = mix(c * (0.72 + 0.28 * below), vec3(0.05, 0.03, 0.12), holes * body);
    } else if (kind == 6) {
      // A chain drawn round the throat and locked in front. The far half is only hinted at, since the body hides it.
      vec2 v = q * vec2(1.0, 1.9);
      float r = length(v);
      float a = atan(v.x, -v.y);
      float s = a * 4.4 + time * 0.35;
      float link = fract(s) - 0.5;
      float odd = mod(floor(s), 2.0);
      float ring = abs(length(vec2(link * 0.19 * 1.15, (r - 0.8) * mix(0.62, 1.5, odd))) - 0.075) - 0.026;
      float front = smoothstep(0.25, -0.2, v.y);
      float metal = smoothstep(0.012, -0.012, ring) * mix(0.25, 1.0, front);
      vec2 lock = q - vec2(0.0, -0.42);
      float plate = max(abs(lock.x), abs(lock.y)) - 0.17;
      float bow = max(abs(length(lock - vec2(0.0, 0.17)) - 0.12) - 0.035, -lock.y + 0.1);
      float hole = min(length(lock - vec2(0.0, 0.03)) - 0.045, max(abs(lock.x) - 0.02, abs(lock.y + 0.05) - 0.06));
      float seal = smoothstep(0.012, -0.012, min(plate, bow));
      float all = max(metal, seal);
      paint = all * 0.92;
      light = all * 0.28 + bump(min(ring + (1.0 - front), min(plate, bow)), 0.05) * 0.2;
      c = mix(c * (0.62 + 0.38 * step(link, 0.0)), c, seal);
      c = mix(c, vec3(0.03, 0.06, 0.07), smoothstep(0.012, -0.012, hole) * seal);
    } else if (kind == 7) {
      // Cracks through its armour, with light from inside.
      vec2 g = q * 2.3 + seed;
      vec2 cell = floor(g); vec2 f = fract(g);
      float one = 9.0; float two = 9.0;
      for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
        vec2 o = vec2(float(x), float(y));
        float d = length(o + vec2(hash(cell + o), hash(cell + o + 31.7)) - f);
        if (d < one) { two = one; one = d; } else two = min(two, d);
      }
      float inside = smoothstep(0.95, 0.35, length(p * vec2(1.15, 1.05)));
      float line = smoothstep(0.1, 0.03, two - one) * smoothstep(0.42, 0.55, noise(g * 0.8 + 5.0) + inside * 0.3);
      light = line * inside * (0.75 + 0.25 * sin(time * 2.4 + seed));
      paint = smoothstep(0.2, 0.05, two - one) * inside * 0.45 * step(0.01, line + 0.3);
      c = mix(vec3(0.1, 0.03, 0.05), c, clamp(line * 1.4, 0.0, 1.0));
    } else if (kind == 8) {
      // Strength running out of it: arrows that sink.
      for (int i = 0; i < 3; i++) {
        float k = fract(time * 0.55 + float(i) / 3.0 + seed);
        vec2 v = q - vec2(0.0, 0.78 - k * 1.5);
        float d = abs(v.y - abs(v.x) * 0.62 + 0.1) - 0.05;
        float mask = smoothstep(0.02, -0.02, max(d, abs(v.x) - 0.4)) * smoothstep(0.0, 0.2, k) * smoothstep(1.0, 0.7, k);
        light = max(light, mask * 0.62);
        paint = max(paint, mask * 0.6);
      }
    } else if (kind == 10) {
      // One tongue of a fire: round at its foot, torn at its tip.
      float up = p.y * 0.5 + 0.5;
      float lean = p.x + (noise(vec2(up * 2.2 - time * 2.6, seed)) - 0.5) * 0.9 * up;
      float wide = 0.8 * smoothstep(-0.12, 0.2, up) * pow(max(0.0, 1.0 - up), 0.75);
      float torn = noise(vec2(p.x * 3.0 + seed, up * 3.6 - time * 3.8));
      float heat = 1.0 - abs(lean) / max(0.02, wide) - torn * 0.75 * up;
      float outer = smoothstep(0.0, 0.07, heat);
      float mid = smoothstep(0.26, 0.33, heat);
      float core = smoothstep(0.56, 0.64, heat) * smoothstep(0.75, 0.45, up);
      c = mix(tint * vec3(0.8, 0.42, 0.5), mix(tint, vec3(1.0, 0.9, 0.55), core * 0.55), mid);
      paint = outer * (0.72 + 0.2 * mid);
      light = outer * 0.05 + core * 0.16;
    } else {
      // A dark cloud, paler at its edge so that it also shows on a dark floor.
      float turn = time * 0.5;
      vec2 swirl = vec2(cos(turn), sin(turn)) * 0.6;
      float n = fog(p * 1.9 + swirl + seed) * 0.6 + fog(p * 3.4 - swirl * 1.4 + seed) * 0.4;
      float edge = length(p) + (n - 0.5) * 0.75;
      float cloud = smoothstep(0.86, 0.68, edge);
      float rim = smoothstep(0.4, 0.74, edge) * cloud;
      float wisp = smoothstep(0.52, 0.66, fog(p * 2.6 + swirl * 2.0 + seed * 2.0));
      paint = cloud * 0.94;
      c = mix(vec3(0.022, 0.016, 0.045), c, rim * 0.85 + wisp * 0.22);
    }
    float a = vState.x;
    if (paint + light < 0.004) discard;
    gl_FragColor = vec4(c * (paint + light) * a, min(1.0, paint) * a);
  }`;

export class Signs extends Swarm {
  constructor(parent, max) {
    const uniforms = { time: { value: 0 }, jumps: { value: 7 } };
    super(parent, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...plus, uniforms, vertexShader: signVertex, fragmentShader: signFragment, side: THREE.DoubleSide }), max, { order: 1, decal: true });
    this.uniforms = uniforms;
  }
  add({ kind = 'flame', w = 1, h = 1, look = [SIGN[kind], w, h, 0], state = [1, 0, 0, Math.random() * 10], ...rest }) {
    return super.add({ size: new THREE.Vector3(w, 1, h), face: true, ...rest, look, state });
  }
  update(dt, camera) {
    this.uniforms.time.value += dt;
    super.update(dt, camera);
  }
}

/** A crystal of `sides` faces from its foot to its point. */
function crystal(r, h, sides, { p = [0, 0, 0], lean = [0, 0, 0], waist = 1.15, seed = 1 } = {}) {
  const body = new THREE.CylinderGeometry(r * waist, r, h * 0.62, sides, 1, true).translate(0, h * 0.31, 0);
  const tip = new THREE.CylinderGeometry(0, r * waist, h * 0.38, sides, 1, true).translate(0, h * 0.81, 0);
  const place = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...lean)), new THREE.Vector3(1, 1, 1));
  return [body, tip].map((g) => rough(g, r * 0.1, seed).applyMatrix4(place));
}
/** One block that holds the body and splinters leaning against it. Each triangle knows its corners, so that its edges can shine. */
function iceShape() {
  const rand = seeded(7);
  const parts = [];
  // The block: a rough column, broken off at an angle rather than pointed, so that the head stays in sight.
  parts.push(rough(new THREE.CylinderGeometry(0.62, 1, 0.98, 7, 2, false).translate(0, 0.49, 0), 0.09, 3));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + rand() * 0.5;
    const h = 0.55 + rand() * 0.5;
    parts.push(...crystal(0.2 + rand() * 0.12, h, 5, { p: [Math.sin(a) * 0.88, -0.03, Math.cos(a) * 0.88], lean: [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35], seed: i + 2 }));
  }
  for (const [x, z, h] of [[0.2, 0.12, 0.4], [-0.26, -0.05, 0.3]]) parts.push(...crystal(0.17, h, 5, { p: [x, 0.86, z], lean: [z, 0, -x], seed: 11 + h * 10 }));
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const size = flat.reduce((n, g) => n + g.attributes.position.count, 0);
  const position = new Float32Array(size * 3);
  let at = 0;
  for (const g of flat) {
    position.set(g.attributes.position.array, at);
    at += g.attributes.position.array.length;
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('corner', new THREE.BufferAttribute(Float32Array.from({ length: size * 3 }, (_, i) => (i % 9 % 4 === 0 ? 1 : 0)), 3));
  g.computeVertexNormals();
  return g;
}
const iceVertex = /* glsl */ `
  attribute vec3 corner; attribute vec4 state;
  varying vec3 b; varying vec3 n; varying vec3 toEye; varying vec3 at; varying vec3 tint; varying vec4 st;
  void main() {
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    // The rows of the scale are undone twice over, which is what a normal needs.
    mat3 turn = mat3(instanceMatrix);
    n = normalize(turn * (normal / vec3(dot(turn[0], turn[0]), dot(turn[1], turn[1]), dot(turn[2], turn[2]))));
    toEye = normalize(cameraPosition - world.xyz);
    at = position; b = corner; tint = instanceColor; st = state;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
const iceFragment = /* glsl */ `
  uniform float time;
  varying vec3 b; varying vec3 n; varying vec3 toEye; varying vec3 at; varying vec3 tint; varying vec4 st;
  void main() {
    float edge = 1.0 - smoothstep(0.0, 0.05, min(b.x, min(b.y, b.z)));
    float facing = abs(dot(n, toEye));
    float rim = pow(1.0 - facing, 1.6);
    float sky = 0.5 + 0.5 * dot(n, normalize(vec3(-0.35, 0.8, 0.45)));
    // A slow gleam that wanders up the ice.
    float gleam = exp(-pow((fract(time * 0.22 + st.w) * 2.4 - 0.7 - at.y - at.x * 0.35) * 5.0, 2.0));
    vec3 deep = tint * vec3(0.12, 0.34, 0.72);
    vec3 c = mix(deep, tint, sky * sky);
    float a = 0.2 + 0.36 * rim + 0.14 * sky * sky;
    float charge = st.y;
    vec3 light = tint * (edge * 0.42 + rim * 0.16 + gleam * 0.22 * sky) + vec3(1.0, 0.88, 0.5) * charge * (edge * 0.85 + rim * 0.25 + 0.03);
    gl_FragColor = vec4((c * a + light) * st.x, a * st.x);
  }`;

/** Roots that break out of the floor in a circle, bend inward and close over whatever stands there. */
function rootShape() {
  const rand = seeded(23);
  const parts = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rand() * 0.35;
    const tall = 0.72 + rand() * 0.42;
    const twist = (rand() - 0.5) * 1.5;
    const path = [[1.28, -0.08, 0], [1.12, 0.34, 0.12], [0.86, 0.72, 0.4], [0.5, 0.92, 0.75], [0.26, 0.76, 1.05]].map(([r, y, t]) => new THREE.Vector3(Math.sin(a + t * twist) * r, y * tall, Math.cos(a + t * twist) * r));
    for (let s = 0; s < path.length - 1; s++) {
      const dir = path[s + 1].clone().sub(path[s]);
      const thick = 0.19 * (1 - s * 0.2);
      const g = cyl(thick * 0.76, thick, dir.length() * 1.1, 5);
      const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize()));
      parts.push(part(g, s % 2 ? '#6f5638' : '#544028', { p: path[s].clone().lerp(path[s + 1], 0.5).toArray(), r: [turn.x, turn.y, turn.z], vary: 0.2, ao: 0.1 }));
      // A leaf at each joint keeps the roots green enough to be told from rubble.
      if (s) parts.push(part(new THREE.OctahedronGeometry(1, 0), s % 2 ? '#9be04a' : '#74bf3a', { p: [path[s].x * 1.06, path[s].y + 0.08, path[s].z * 1.06], r: [rand() * 2, rand() * 3, rand()], s: [0.19, 0.05, 0.11], ao: 0 }));
    }
  }
  return bake(parts);
}

export class Ailments {
  constructor(vfx) {
    this.signs = new Signs(vfx.object, 80);
    const max = 14;
    this.iceTime = { value: 0 };
    this.ice = new Swarm(vfx.object, iceShape(), new THREE.ShaderMaterial({ ...plus, uniforms: { time: this.iceTime }, vertexShader: iceVertex, fragmentShader: iceFragment }), max, { decal: true });
    this.roots = new Swarm(vfx.object, rootShape(), solidMaterial({ emissive: '#1c2408', emissiveIntensity: 0.5 }), max);
    // Whatever is among the swarms is prepared, drawn, cleared and thrown away with all other effects.
    vfx.swarms.push(this.ice, this.roots, this.signs);
  }
  update(dt) {
    this.iceTime.value += dt;
  }
}
