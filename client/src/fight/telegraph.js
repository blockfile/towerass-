import { attackPath } from '../three/attackPath.js';
import { roomMask, roomShader } from '../three/roomMask.js';
/** Attack warnings painted on the arena floor. One quad per warning; the shader draws the shape from its distance field. */
import * as THREE from 'three';
import { ARENA_RADIUS } from '@ascension/shared';

export const RED = new THREE.Color('#ff2f49');
export const GOLD = new THREE.Color('#ffc21f');
const KIND = { circle: 0, donut: 1, cone: 2, line: 3, safe: 4, ring: 5, snake: 6, bow: 7, fork: 8 };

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
  ${attackPath}
  uniform vec3 tint;
  uniform float elemental;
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
    if (kind == 3 || kind >= 6) return pathField(kind, p, q.xyz);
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
    if (elemental > 0.0) {
      // Travel along the fissure, across the blade or away from the impact.
      float along = (kind == 3 || kind >= 6) ? p.y : length(p);
      if (kind == 2) along = atan(p.x, p.y) * 3.0;
      float grain = sin(w.x * 4.2 + w.y * 2.6 + time) * sin(w.y * 3.3 - time * 2.5);
      float pulse = sin(along * 5.0 - time * 6.0 + grain * 1.3 - d * 3.0);
      float seam = smoothstep(.72, 1.0, pulse);
      float core = pow(max(.0, 1.0 - abs(d + .23 + grain * .08) * 11.0), 2.0);
      vec3 energy = tint * (.72 + .48 * seam + .45 * shut + lit) + .45 * core;
      float etch = stripe * smoothstep(.46, .5, abs(fract((abs(p.x) - p.y) * .82 + time * .53) - .5));
      float rim = max(line, max(glow * .72, max(gold * .38, etch)));
      c = mix(energy, c, min(1.0, rim));
      a = inside * (.24 + .18 * seam + .22 * core + .27 * etch + .17 * lit)
        + .97 * line + glow * .33 + .28 * filled;
    }
    gl_FragColor = vec4(c, clamp(a, 0.0, 0.92) * alpha * edgeOfArena);
  }`;

export class Mark {
  /** shape: see inShape in shared; also { k: 'ring', x, z, r, w }. */
  constructor(shape, color, { gold = false, order = 2, tint = null } = {}) {
    this.uniforms = { ...roomMask,
      tint: { value: new THREE.Color(tint ?? '#ffffff') }, elemental: { value: tint ? 1 : 0 },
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
    this.object.rotation.y = s.k === 'cone' || s.len ? s.yaw : 0;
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
    } else if (s.len) {
      u.q.value.set(s.len, s.w / 2, s.bend ?? 0, 0);
      u.depth.value = s.w / 2;
      cover(s.w * 1.2 + Math.abs(s.bend ?? 0) * 2, s.len * 1.05, 0, s.len / 2);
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
