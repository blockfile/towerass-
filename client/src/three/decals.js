/**
 * Flat effects: rings, blade paths, beams, and the ground that belongs to heroes. One shader draws them all from
 * formulas, so a swarm of them is one draw call.
 *
 * Warnings (telegraph.js) are red or gold with a hard edge. Friendly ground is neither: it is soft, broken into slowly
 * turning pale dashes at its rim, and always drawn below the warnings, where it gives way to them (clear.js).
 *
 * look = [kind, reach, a, b]   state = [opacity, c, d, seed]. `reach` is the radius in world units.
 *   ring   a radius now, b thickness                        sweep  a half the arc, b direction; c how far it has come 0..1
 *   disc   a 0 light, 1 paint                               puff   smoke
 *   beam   reach half its width, a half its length, b 0 light, 1 links, 2 lightning      c how far it has come
 *   mark   over an enemy's head                             aim    c time gone until it lands 0..1
 *   venom, cinder, snow, light    fields                    song   c strength of the beat
 *   seal   a circle of signs                                feet   a ring round someone's feet, b dashes
 *   crack  broken ground                                    puddle, curse, mire    under someone wet, cursed or slowed
 */
import * as THREE from 'three';
import { ARENA_RADIUS } from '@ascension/shared';
import { CLEAR, clearing } from './clear.js';
import { Swarm } from './swarm.js';

const NAMES = ['ring', 'sweep', 'disc', 'puff', 'beam', 'mark', 'aim', 'venom', 'cinder', 'snow', 'light', 'song', 'seal', 'feet', 'crack', 'puddle', 'curse', 'mire'];
export const KIND = Object.fromEntries(NAMES.map((n, i) => [n, i]));
/** Room around round shapes for their soft edges. */
const MARGIN = 1.14;

const vertexShader = /* glsl */ `
  attribute vec4 look; attribute vec4 state;
  varying vec2 p; varying vec3 at; flat varying vec3 tint; flat varying vec4 vLook; flat varying vec4 vState;
  void main() {
    p = position.xz;
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    at = world.xyz;
    tint = instanceColor;
    vLook = look;
    vState = state;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = /* glsl */ `
  uniform float time;
  varying vec2 p; varying vec3 at; flat varying vec3 tint; flat varying vec4 vLook; flat varying vec4 vState;
  ${CLEAR}
  const float PI = 3.14159265;
  const vec3 PALE = vec3(0.72, 0.84, 1.0);

  float hash(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 v) {
    vec2 i = floor(v); vec2 f = fract(v);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fog(vec2 v) { return noise(v) * 0.6 + noise(v * 2.3 + 7.0) * 0.4; }
  float bump(float d, float width) { return exp(-d * d / (width * width)); }
  /** The rim every friendly area shares. */
  float rim(float r, float reach, float angle, float turn) {
    float n = max(5.0, floor(reach * 3.2));
    return bump(r - reach + 0.1, 0.1) * smoothstep(-0.35, 0.35, sin(angle * n + time * turn));
  }

  void main() {
    vec2 w = at.xz;
    float shown = vState.x * clearOf(at);
    int kind = int(vLook.x + 0.5);
    float reach = vLook.y;
    vec2 q = p * reach * ${MARGIN.toFixed(2)};
    float r = length(q);
    float angle = atan(q.x, q.y);
    float seed = vState.w;
    vec3 c = tint;
    float light = 0.0;  // added to what is below
    float paint = 0.0;  // laid over what is below

    if (kind == 0) {
      float d = r - vLook.z;
      light = d > 0.0 ? bump(d, vLook.w * 0.2) : exp(d / vLook.w * 3.4) * 0.5 + bump(d, vLook.w * 0.16) * 0.5;
      light *= 1.0 - smoothstep(reach, reach * 1.1, r);
    } else if (kind == 1) {
      float span = vLook.z;
      float u = (angle * vLook.w + span) / (2.0 * span);
      float full = step(3.1, span);
      float behind = mix(vState.y - u, fract(vState.y - u), full);
      float trail = behind < 0.0 ? 0.0 : exp(-behind * mix(2.6, 3.4, full));
      trail *= mix(smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.94, u) * step(abs(angle), span), 1.0, full);
      float s = r / reach;
      float body = smoothstep(0.42, 0.95, s) * smoothstep(1.0, 0.965, s);
      light = trail * (body * 0.5 + bump(s - 0.945, 0.022) * 1.1);
      c = mix(c, vec3(max(c.r, max(c.g, c.b))), bump(s - 0.945, 0.015) * 0.6);
    } else if (kind == 2) {
      float a = pow(max(0.0, 1.0 - r / reach), 1.6);
      light = a * (1.0 - vLook.z);
      paint = a * vLook.z;
    } else if (kind == 3) {
      float n = fog(q * (1.7 / reach) + seed);
      paint = smoothstep(1.0, 0.25, r / reach + (n - 0.4) * 0.75) * 0.8;
      c *= 0.7 + n * 0.6;
    } else if (kind == 4) {
      float x = abs(p.x);
      float along = p.y * vLook.z;
      float reached = step(p.y * 0.5 + 0.5, vState.y);
      float ends = smoothstep(1.0, 0.86, abs(p.y));
      if (vLook.w < 0.5) light = (exp(-x * x * 18.0) + exp(-x * x * 160.0)) * ends * reached;
      else if (vLook.w < 1.5) {
        float link = abs(fract(along * 1.5 - time * 0.9) - 0.5) * 2.0;
        light = (bump(x - 0.34 * smoothstep(0.0, 0.55, link), 0.13) * step(0.12, link) + exp(-x * x * 9.0) * 0.25) * ends * reached;
      } else {
        float bend = (noise(vec2(along * 1.5 + seed * 9.0, floor(time * 26.0) + seed)) - 0.5) * 1.1 * ends;
        float d = abs(p.x - bend);
        light = (exp(-d * d * 420.0) * 1.6 + exp(-d * d * 26.0) * 0.55) * reached;
      }
    } else if (kind == 5) {
      float s = r / reach;
      float quarter = abs(mod(angle + time * 0.8 + PI * 0.25, PI * 0.5) - PI * 0.25);
      float claw = step(quarter, 0.2 * smoothstep(0.3, 0.95, s)) * smoothstep(0.3, 0.36, s) * smoothstep(1.0, 0.96, s);
      light = claw + bump(s, 0.13) + bump(s - 0.7, 0.05) * 0.8 + bump(s - 0.5, 0.4) * 0.1;
    } else if (kind == 6) {
      float gone = vState.y;
      float inside = 1.0 - smoothstep(reach - 0.45, reach, r);
      float closing = bump(r - reach * (1.0 - gone), 0.28 + 0.1 * reach * (1.0 - gone));
      light = inside * (0.035 + 0.05 * gone) + closing * 0.28 * inside;
      c = mix(c, PALE, 0.25);
      light += rim(r, reach, angle, 2.2) * 0.6;
    } else if (kind == 7) {
      vec2 swirl = vec2(cos(time * 0.16), sin(time * 0.16));
      float n = fog(q * 0.75 + swirl * 2.0 + seed) * 0.65 + fog(q * 1.6 - time * 0.22 + seed) * 0.35;
      float soft = 1.0 - smoothstep(reach * 0.62, reach, r + (n - 0.5) * 1.1);
      paint = soft * (0.3 + 0.42 * smoothstep(0.42, 0.72, n));
      c = mix(c * 0.42, c * 1.05, smoothstep(0.45, 0.75, n));
      vec2 cell = floor(q * 1.7); vec2 at = fract(q * 1.7) - 0.5 - (vec2(hash(cell + seed), hash(cell + 3.0)) - 0.5) * 0.5;
      float t = fract(time * 0.45 + hash(cell + 9.0));
      light = bump(length(at) - t * 0.3, 0.035) * (1.0 - t) * soft * 0.55;
      light += rim(r, reach, angle, 0.7) * 0.32;
    } else if (kind == 8) {
      float n = fog(q * 0.9 + seed);
      float soft = 1.0 - smoothstep(reach * 0.7, reach, r + (n - 0.5) * 1.0);
      paint = soft * 0.66;
      float vein = 1.0 - smoothstep(0.0, 0.07, abs(fog(q * 1.35 + seed * 3.0) - 0.5));
      float heat = 0.45 + 0.55 * noise(q * 0.9 - vec2(0.0, time * 0.9));
      light = vein * soft * heat * 0.85;
      vec3 glow = c;
      c = mix(vec3(0.05, 0.035, 0.085), glow, clamp(light, 0.0, 1.0));
      light *= 0.7;
      float edge = rim(r, reach, angle, 0.7) * 0.4;
      gl_FragColor = vec4((c * paint + glow * light * 0.5 + PALE * edge) * shown, paint * shown);
      if (length(w) > ${(ARENA_RADIUS + 0.3).toFixed(1)}) discard;
      return;
    } else if (kind == 9) {
      float soft = 1.0 - smoothstep(reach * 0.72, reach, r);
      float arm = sin(angle * 3.0 + r * 1.5 - time * 3.4) * 0.5 + 0.5;
      // Turned with the storm rather than unrolled around it: an unrolled angle would leave a seam.
      float turn = time * 0.55 + r * 0.32;
      float gust = fog(mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q * 0.7 + seed);
      paint = soft * (0.17 + 0.2 * smoothstep(0.45, 0.95, arm * 0.6 + gust * 0.5));
      light = soft * smoothstep(0.62, 0.9, gust) * 0.22 + rim(r, reach, angle, -1.6) * 0.5;
    } else if (kind == 10) {
      float soft = 1.0 - smoothstep(reach * 0.45, reach, r);
      float rays = smoothstep(0.3, 1.0, sin(angle * 8.0 + time * 0.35) * 0.5 + 0.5);
      light = soft * (0.2 + 0.16 * rays * smoothstep(0.1, 0.9, r / reach)) + rim(r, reach, angle, 0.6) * 0.5;
      light += bump(r - reach * fract(time * 0.4), 0.3) * 0.16 * soft;
    } else if (kind == 11) {
      float beat = vState.y;
      float wobble = sin(angle * 7.0 + time * 1.3) * 0.09;
      float staff = 0.0;
      for (int i = 0; i < 3; i++) staff += bump(r - reach + 0.16 + float(i) * 0.24 - wobble, 0.045);
      float part = smoothstep(-0.5, 0.7, sin(angle * 5.0 - time * 0.7));
      float wave = fract(time * 0.42);
      light = staff * (0.2 + 0.42 * part) + bump(r - reach + 0.35, 0.6) * 0.12;
      light += bump(r - reach * wave, 0.32) * 0.17 * (1.0 - wave) * (1.0 + beat);
    } else if (kind == 12) {
      float s = r / reach;
      float a = angle + time * 0.5;
      float signs = step(0.45, hash(vec2(floor(a * 24.0 / PI), floor(s * 26.0)))) * step(0.76, s) * step(s, 0.88);
      float star = abs(cos(a * 3.0)) * s;
      light = bump(s - 0.94, 0.02) + bump(s - 0.72, 0.014) * 0.8 + signs * 0.5 + bump(star - 0.36, 0.022) * step(s, 0.72) * 0.7;
    } else if (kind == 13) {
      light = bump(r - reach * 0.88, 0.055) * (vLook.z > 0.5 ? smoothstep(-0.2, 0.4, sin(angle * vLook.z + time * 2.2)) : 1.0) + bump(r - reach * 0.8, 0.2) * 0.16;
    } else if (kind == 14) {
      float n = noise(vec2(angle * 2.2 + seed * 5.0, seed));
      float line = abs(sin(angle * 4.5 + (noise(vec2(r * 2.4, seed)) - 0.5) * 2.2));
      paint = (1.0 - smoothstep(0.0, 0.16 + 0.22 * (1.0 - r / reach), line * r / reach)) * (1.0 - smoothstep(reach * (0.55 + n * 0.45), reach, r)) * 0.8;
    } else if (kind == 15) {
      // Water: a dark sheet with a bright shore, and rings where drops fall into it.
      float shore = reach * (0.8 + 0.16 * noise(vec2(cos(angle), sin(angle)) * 1.6 + seed));
      float inside = smoothstep(shore, shore - 0.07, r);
      paint = inside * 0.62;
      light = bump(r - shore + 0.05, 0.05) * 0.55 * smoothstep(-0.6, 0.5, sin(angle + 0.9));
      for (int i = 0; i < 3; i++) {
        float beat = time * 0.9 + float(i) * 0.33 + seed;
        float k = fract(beat);
        vec2 at = (vec2(hash(vec2(floor(beat), float(i))), hash(vec2(float(i) + 4.0, floor(beat)))) - 0.5) * reach * 1.15;
        light += bump(length(q - at) - k * 0.42, 0.03) * (1.0 - k) * inside * 0.6;
      }
      float sheen = smoothstep(0.62, 0.75, fog(q * 1.3 + vec2(time * 0.12, seed)));
      light += sheen * inside * 0.22;
      c = mix(vec3(0.05, 0.13, 0.24), c, clamp(light * 1.5, 0.0, 1.0));
    } else if (kind == 16) {
      // A seven-pointed sign, drawn by a hand that meant it, turning the wrong way.
      float s = r / reach;
      float a = angle - time * 0.35;
      float star = 0.0;
      for (int i = 0; i < 7; i++) {
        float turn = float(i) * PI * 2.0 / 7.0;
        vec2 way = vec2(cos(a + turn), sin(a + turn));
        star = max(star, bump(way.x * s - 0.33, 0.028) * step(s, 0.86));
      }
      float claws = smoothstep(0.75, 1.0, cos(a * 7.0)) * smoothstep(0.84, 0.88, s) * smoothstep(1.02, 0.94, s);
      float pulse = 0.8 + 0.2 * sin(time * 2.2 + seed);
      light = (bump(s - 0.86, 0.025) + star * 0.7 + claws * 0.6) * pulse;
      paint = smoothstep(0.98, 0.5, s) * 0.68;
      c = mix(vec3(0.045, 0.015, 0.09), c, clamp(light * 1.6, 0.0, 1.0));
    } else {
      // Drag: a broken ring that creeps inward, and arrows in it that all point back at the feet.
      float s = r / reach;
      float a = mod(angle + PI * 0.25, PI * 0.5) - PI * 0.25;
      vec2 v = vec2(sin(a), cos(a)) * s;
      float slide = fract(time * 0.5 + seed) * 0.22;
      float arrow = abs(v.y - 0.72 + slide - abs(v.x) * 0.8);
      light = smoothstep(0.05, 0.02, arrow) * step(abs(v.x), 0.2) * smoothstep(0.0, 0.05, slide) * smoothstep(0.22, 0.14, slide) * 0.85;
      light += bump(s - 0.92, 0.035) * smoothstep(-0.1, 0.4, sin(angle * 8.0)) * 0.8 + bump(s - 0.8, 0.2) * 0.12;
      paint = light * 0.35;
    }

    // Friendly ground ends where the arena ends.
    if (kind >= 6) {
      float inArena = 1.0 - smoothstep(${ARENA_RADIUS.toFixed(1)}, ${(ARENA_RADIUS + 0.35).toFixed(2)}, length(w));
      light *= inArena;
      paint *= inArena;
    }
    gl_FragColor = vec4(c * (light + paint) * shown, min(1.0, paint) * shown);
  }`;

/** A flat square lying on the ground, from -1 to 1. */
const square = () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);

export class Decals {
  /** `ground` ones lie under the warnings and hug the floor; the others hang in the air. */
  constructor(parent, max, { ground = false } = {}) {
    this.uniforms = { time: { value: 0 }, ...clearing };
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      // The two swarms must share one program, so both have the offset and only its size differs.
      polygonOffset: true, polygonOffsetFactor: ground ? -3 : 0, polygonOffsetUnits: ground ? -3 : 0,
    });
    this.swarm = new Swarm(parent, square(), material, max, { order: ground ? 1 : 0, decal: true });
    this.y = ground ? 0.025 : null;
  }
  /** o: { at, reach, a, b, c, d } plus everything a Swarm item takes. */
  add(kind, { at, reach, a = 0, b = 0, c = 0, d = 0, ...rest }) {
    const size = kind === 'beam' ? new THREE.Vector3(reach, 1, a) : reach * MARGIN;
    return this.swarm.add({ at: this.y === null ? at : { x: at.x, y: this.y, z: at.z }, size, look: [KIND[kind], reach, a, b], state: [1, c, d, Math.random() * 10], ...rest });
  }
  update(dt, time, camera) {
    this.uniforms.time.value = time;
    this.swarm.update(dt, camera);
  }
}
/** Change how far a round decal reaches. */
export function stretch(o, reach) {
  o.look[1] = reach;
  o.s.setScalar(reach * MARGIN);
}
