import { roomMask, roomShader } from '../three/roomMask.js';
/** Attack warnings painted on the arena floor. One quad per warning; the shader draws the shape from its distance field. */
import * as THREE from 'three';
import { ARENA_RADIUS } from '@ascension/shared';

export const RED = new THREE.Color('#ff2f49');
export const GOLD = new THREE.Color('#ffc21f');
const KIND = { circle: 0, donut: 1, cone: 2, line: 3, safe: 4, ring: 5 };

const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const vertexShader = /* glsl */ `
  uniform vec2 size; uniform vec2 shift;
  varying vec2 p; varying vec2 w;
  void main() {
    p = position.xz * size + shift;
    vec4 world = modelMatrix * vec4(p.x, 0.0, p.y, 1.0);
    w = world.xz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
const fragmentShader = /* glsl */ `
  ${roomShader}
  uniform int kind; uniform vec4 q; uniform vec3 spots[3];
  uniform vec3 color; uniform float lit, shut, alpha, gold, aiming, time, depth;
  varying vec2 p; varying vec2 w;
  float field() {
    float r = length(p);
    if (kind == 0) return r - q.x;
    if (kind == 1) return max(q.x - r, r - q.y);
    if (kind == 2) {
      vec2 a = vec2(abs(p.x), p.y);
      vec2 c = vec2(sin(q.y), cos(q.y));
      float m = length(a - c * clamp(dot(a, c), 0.0, q.x));
      return max(r - q.x, m * sign(c.y * a.x - c.x * a.y));
    }
    if (kind == 3) {
      vec2 d = abs(p - vec2(0.0, q.x * 0.5)) - vec2(q.y, q.x * 0.5);
      return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    }
    if (kind == 4) {
      float d = 100.0;
      for (int i = 0; i < 3; i++) if (spots[i].z > 0.0) d = min(d, length(p - spots[i].xy) - spots[i].z);
      return -d;
    }
    return abs(r - q.x) - q.y;
  }
  void main() {
    float d = field();
    float px = fwidth(d);
    float edgeOfArena = 1.0 - smoothstep(0.15, 0.35, edgeDistance(w));
    float inside = 1.0 - smoothstep(-px, px, d);
    float line = 1.0 - smoothstep(0.045 + 0.04 * lit, 0.045 + 0.04 * lit + px * 1.5, abs(d + 0.05 + 0.04 * lit));
    float glow = exp(d * 2.6) * inside;
    // Gold blows carry stripes, so they differ from red ones by more than colour.
    float stripe = smoothstep(0.35, 0.5, abs(fract((p.x + p.y) * 0.9 - time * 0.35) - 0.5) * 2.0) * gold;
    // After the flash the fill closes in from the edge and is full at the moment of impact.
    float filled = inside * step(-d, shut * depth);
    float a = inside * (0.24 + stripe * 0.13) + glow * 0.3 + line * mix(0.95, 0.55 + 0.25 * sin(time * 9.0), aiming);
    a += filled * 0.34 + inside * lit * 0.3;
    vec3 c = mix(color, vec3(1.0), line * 0.3) * (1.0 + lit * (0.25 + line * 1.2));
    gl_FragColor = vec4(c, clamp(a, 0.0, 0.92) * alpha * edgeOfArena);
  }`;

export class Mark {
  /** shape: see inShape in shared; also { k: 'ring', x, z, r, w }. */
  constructor(shape, color, { gold = false, order = 2 } = {}) {
    this.uniforms = { ...roomMask,
      kind: { value: 0 }, q: { value: new THREE.Vector4() }, spots: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
      size: { value: new THREE.Vector2(1, 1) }, shift: { value: new THREE.Vector2() }, color: { value: color.clone() },
      lit: { value: 0 }, shut: { value: 0 }, alpha: { value: 0 }, gold: { value: gold ? 1 : 0 }, aiming: { value: 0 }, time: { value: 0 }, depth: { value: 1 },
    };
    this.material = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.object = new THREE.Mesh(quad, this.material);
    this.object.position.y = 0.03;
    this.object.frustumCulled = false;
    this.object.renderOrder = order;
    this.set(shape);
  }
  set(s) {
    const u = this.uniforms;
    u.kind.value = KIND[s.k];
    this.object.position.x = s.x;
    this.object.position.z = s.z;
    this.object.rotation.y = s.k === 'cone' || s.k === 'line' ? s.yaw : 0;
    const cover = (w, h, sx = 0, sz = 0) => {
      u.size.value.set(w, h);
      u.shift.value.set(sx, sz);
    };
    const whole = 2 * (ARENA_RADIUS + 0.4 + Math.hypot(s.x - u.endpoints.value.x, s.z - u.endpoints.value.y) + Math.hypot(u.endpoints.value.z - u.endpoints.value.x, u.endpoints.value.w - u.endpoints.value.y));
    if (s.k === 'circle') {
      u.q.value.set(s.r, 0, 0, 0);
      u.depth.value = s.r;
      cover(s.r * 2.1, s.r * 2.1);
    } else if (s.k === 'donut') {
      u.q.value.set(s.r0, s.r1, 0, 0);
      u.depth.value = s.r1 > ARENA_RADIUS ? 14 : (s.r1 - s.r0) / 2;
      cover(whole, whole);
    } else if (s.k === 'cone') {
      u.q.value.set(s.r, s.arc / 2, 0, 0);
      u.depth.value = s.r * 0.5;
      cover(s.r * 2.1, s.r * 2.1);
    } else if (s.k === 'line') {
      u.q.value.set(s.len, s.w / 2, 0, 0);
      u.depth.value = s.w / 2;
      cover(s.w * 1.2, s.len * 1.05, 0, s.len / 2);
    } else if (s.k === 'safe') {
      for (const spot of u.spots.value) spot.set(0, 0, 0);
      s.spots.forEach(([x, z, r], i) => u.spots.value[i]?.set(x - s.x, z - s.z, r));
      u.depth.value = 14;
      cover(whole, whole);
    } else {
      u.q.value.set(s.r, s.w / 2, 0, 0);
      cover((s.r + s.w) * 2.1, (s.r + s.w) * 2.1);
    }
  }
  dispose() {
    this.object.removeFromParent();
    this.material.dispose();
  }
}
