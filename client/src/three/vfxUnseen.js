/**
 * What being unseen looks like: a body half gone into smoke with a pale outline, the shape that stays behind for a moment
 * where someone vanished, and the signs over enemies that lost sight of everyone. When which of it is shown is decided in
 * fight/unseen.js.
 *
 *   new Shade(actor, own)     the other look of a hero; wear(on) puts it on or takes it off
 *   shade.show(k, time)       k from 0, still solid, to 1, half gone
 *   shade.echo(parent)        leaves its shape behind: { group, show(k, time), dispose() }
 *   shade.warm(parent)        draws all of it without a trace until the function it returns is called
 *   minds(parent)             a Swarm of signs: add({ at, size, look: MIND.lost | MIND.found, state: [1, 0, 0, 0], face: true })
 */
import * as THREE from 'three';
import { Swarm } from './swarm.js';

/** The violet of everything that has to do with it. */
export const DUSK = '#c9b8ff';

const place = /* glsl */ `
  invariant gl_Position;
  varying vec3 at; varying vec3 paint;
  attribute vec3 color;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    at = world.xyz; paint = color;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
/** Pushed out by the same few pixels everywhere, so that the line is as wide on a far body as on a near one. */
const around = /* glsl */ `
  varying vec3 at; varying vec3 paint;
  uniform float wide; uniform vec2 screen;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    at = world.xyz; paint = vec3(1.0);
    gl_Position = projectionMatrix * viewMatrix * world;
    vec2 side = (projectionMatrix * viewMatrix * vec4(mat3(modelMatrix) * normal, 0.0)).xy * screen;
    gl_Position.xy += normalize(side + 1e-5) * wide / screen * 2.0 * gl_Position.w;
  }`;
const mist = /* glsl */ `
  uniform float k; uniform float time; uniform float foot; uniform float tall; uniform float bright;
  varying vec3 at; varying vec3 paint;
  float hash(vec3 v) { return fract(sin(dot(v, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 v) {
    vec3 i = floor(v); vec3 f = fract(v);
    f = f * f * (3.0 - 2.0 * f);
    vec4 a = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
    vec4 b = vec4(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)));
    vec4 c = mix(a, b, f.z);
    vec2 d = mix(c.xy, c.zw, f.y);
    return mix(d.x, d.y, f.x);
  }
  float smoke() { return noise(at * vec3(4.2, 3.4, 4.2) - vec3(0.0, time * 1.5, 0.0)) * 0.65 + noise(at * 9.0 - vec3(0.0, time * 2.4, 0.0)) * 0.35; }
  /** From the feet up the smoke lets go of the body. */
  float body(float s) { return smoothstep(-0.02, 0.4, (at.y - foot) / tall + (s - 0.5) * 0.34); }`;
const inside = /* glsl */ `${mist}
  void main() {
    float s = smoke();
    float rim = 1.0 - abs(dot(normalize(cross(dFdx(at), dFdy(at))), normalize(cameraPosition - at)));
    vec3 deep = mix(vec3(0.045, 0.028, 0.115), paint * 0.3, 0.3);
    vec3 gone = mix(deep, vec3(0.5, 0.4, 1.0), rim * rim * 0.75 + smoothstep(0.6, 0.85, s) * 0.16);
    float seen = body(s);
    gl_FragColor = vec4(mix(paint * 0.55, gone, k), mix(1.0, (0.5 + 0.3 * rim) * seen, k) * bright);
  }`;
const outline = /* glsl */ `${mist}
  void main() {
    float s = smoke();
    gl_FragColor = vec4(vec3(0.94, 0.84, 1.5) * (0.75 + 0.45 * smoothstep(0.45, 0.75, s)), k * bright * body(s + 0.12));
  }`;
/** An echo thins out from the head down, as if the wind took it. */
const leaving = /* glsl */ `${mist}
  void main() {
    float s = smoke();
    float left = smoothstep(0.0, 0.25, k * 1.5 - (at.y - foot) / tall * 0.55 + (s - 0.55) * 0.9);
    float rim = 1.0 - abs(dot(normalize(cross(dFdx(at), dFdy(at))), normalize(cameraPosition - at)));
    gl_FragColor = vec4(mix(vec3(0.06, 0.04, 0.13), vec3(0.34, 0.27, 0.62), rim), left * 0.62 * bright);
  }`;

const soft = { transparent: true, depthWrite: false, toneMapped: false };
/** Of a body that is half gone only the front is to be seen, not the arm behind the chest: this keeps the distance, not the colour. */
const depth = new THREE.ShaderMaterial({ vertexShader: place, fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', transparent: true, colorWrite: false });
/** After the ground and its warnings, which stay in sight behind the body. */
const ORDER = 5;

export class Shade {
  constructor(actor, own = false) {
    this.actor = actor;
    this.on = false;
    this.uniforms = {
      k: { value: 0 }, time: { value: 0 }, foot: { value: 0 }, tall: { value: actor.height }, bright: { value: own ? 1 : 0.8 },
      wide: { value: own ? 1.7 : 1.3 }, screen: { value: new THREE.Vector2(1440, 900) },
    };
    this.fill = new THREE.ShaderMaterial({ ...soft, uniforms: this.uniforms, vertexShader: place, fragmentShader: inside });
    this.line = new THREE.ShaderMaterial({ ...soft, uniforms: this.uniforms, vertexShader: around, fragmentShader: outline, side: THREE.BackSide });
    this.parts = [];
    actor.object.traverse((o) => o.isMesh && o.material.isMeshStandardMaterial && !o.material.transparent && this.parts.push(o));
    this.over = this.parts.flatMap((mesh) => [this.fill, this.line].map((material) => {
      const o = new THREE.Mesh(mesh.geometry, material);
      o.renderOrder = ORDER;
      o.visible = false;
      o.frustumCulled = mesh.frustumCulled;
      mesh.add(o);
      return o;
    }));
  }

  /** Lights on armour and weapon stay as they are; the shadow goes. */
  wear(on) {
    if (on === this.on) return;
    this.on = on;
    for (const mesh of this.parts) {
      if (on) mesh.userData.solid = { material: mesh.material, renderOrder: mesh.renderOrder, castShadow: mesh.castShadow };
      Object.assign(mesh, on ? { material: depth, renderOrder: ORDER - 1, castShadow: false } : mesh.userData.solid);
    }
    for (const o of this.over) o.visible = on;
    this.actor.shadow.visible = !on;
  }
  show(k, time, size) {
    const { uniforms: u } = this;
    u.k.value = k;
    u.time.value = time;
    u.foot.value = this.actor.object.position.y;
    if (size) u.screen.value.set(size.width, size.height);
  }

  echo(parent) {
    const group = new THREE.Group();
    const uniforms = { k: { value: 1 }, time: { value: 0 }, foot: { value: this.uniforms.foot.value }, tall: { value: this.actor.height }, bright: { value: this.uniforms.bright.value } };
    const material = new THREE.ShaderMaterial({ ...soft, uniforms, vertexShader: place, fragmentShader: leaving });
    this.actor.object.updateMatrixWorld(true);
    for (const mesh of this.parts) for (const m of [depth, material]) {
      const o = new THREE.Mesh(mesh.geometry, m);
      o.matrixAutoUpdate = false;
      o.matrix.copy(mesh.matrixWorld);
      o.renderOrder = m === depth ? ORDER + 1 : ORDER + 2;
      group.add(o);
    }
    parent.add(group);
    return {
      group,
      show(k, time) {
        uniforms.k.value = k;
        uniforms.time.value = time;
      },
      dispose() {
        group.removeFromParent();
        material.dispose();
      },
    };
  }

  /** What is drawn for the first time costs a moment. This way that moment is long over when the hero vanishes. */
  warm(parent) {
    const { bright } = this.uniforms;
    const full = bright.value;
    bright.value = 0;
    const echo = this.echo(parent);
    for (const o of this.over) o.visible = true;
    return () => {
      bright.value = full;
      echo.dispose();
      for (const o of this.over) o.visible = this.on;
    };
  }

  /** The actor frees the rest together with its own body. */
  dispose() {
    this.wear(false);
    this.fill.dispose();
    this.line.dispose();
  }
}

export const MIND = { lost: [0, 0, 0, 0], found: [1, 0, 0, 0] };
const signVertex = /* glsl */ `
  attribute vec4 look; attribute vec4 state;
  varying vec2 p; flat varying vec3 tint; flat varying float kind; flat varying float seen;
  void main() {
    p = vec2(-position.x, position.z);
    tint = instanceColor; kind = look.x; seen = state.x;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }`;
const signFragment = /* glsl */ `
  varying vec2 p; flat varying vec3 tint; flat varying float kind; flat varying float seen;
  float stroke(vec2 v, vec2 a, vec2 b, float r0, float r1) {
    vec2 d = b - a;
    float h = clamp(dot(v - a, d) / dot(d, d), 0.0, 1.0);
    return length(v - a - d * h) - mix(r0, r1, h);
  }
  void main() {
    float d;
    if (kind < 0.5) {
      // Three quarters of a circle, open at the lower left, and what hangs down from it.
      vec2 v = p - vec2(0.0, 0.36);
      float ring = v.x < 0.0 && v.y < 0.0 ? min(length(v + vec2(0.34, 0.0)), length(v + vec2(0.0, 0.34))) : abs(length(v) - 0.34);
      d = min(ring - 0.115, stroke(p, vec2(0.0, 0.02), vec2(0.0, -0.2), 0.115, 0.115));
    } else d = stroke(p, vec2(0.0, 0.66), vec2(0.0, -0.18), 0.17, 0.09);
    d = min(d, length(p - vec2(0.0, -0.58)) - 0.145);
    float soft = fwidth(d);
    float face = smoothstep(soft, -soft, d);
    float edge = smoothstep(soft, -soft, d - 0.1);
    if (edge < 0.004) discard;
    gl_FragColor = vec4(mix(vec3(0.016, 0.01, 0.035), tint, face) * edge * seen, edge * 0.92 * seen);
  }`;
export const minds = (parent) => new Swarm(parent, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: signVertex, fragmentShader: signFragment,
}), 24, { order: ORDER + 3, decal: true });
