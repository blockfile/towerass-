/** Skies, clouds, drifting particles and organic shapes shared by the arenas and the tower. */
import * as THREE from 'three';
import { bake, ico, part, rough, seeded } from './kit.js';
import { softDot } from './textures.js';

const linear = (c) => new THREE.Color(c);

/** Gradient dome with a glow around the sun. Always drawn behind everything and ignores fog. */
export function skyDome({ zenith, mid, horizon, ground = horizon, glow, sun = [0, 0, -1], glowPower = 1, nebula, clouds, radius = 300 }) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      cloudTime: clouds ?? { value:0 },
      zenith: { value: linear(zenith) }, mid: { value: linear(mid) }, horizon: { value: linear(horizon) },
      ground: { value: linear(ground) }, glow: { value: linear(glow ?? horizon) },
      sun: { value: new THREE.Vector3(...sun).normalize() }, glowPower: { value: glowPower },
      nebulaA: { value: linear(nebula?.[0] ?? '#000') }, nebulaB: { value: linear(nebula?.[1] ?? '#000') },
    },
    defines: { ...(nebula && { NEBULA:1 }), ...(clouds && { CLOUDS:1 }) },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: `
      uniform float cloudTime; varying vec3 vDir; uniform vec3 zenith, mid, horizon, ground, glow, sun; uniform float glowPower; uniform vec3 nebulaA, nebulaB;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
      float noise(vec3 p){
        vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
      }
      void main(){
        vec3 d = normalize(vDir);
        vec3 c = mix(horizon, mid, smoothstep(0., .26, d.y));
        c = mix(c, zenith, smoothstep(.16, .8, d.y));
        c = mix(c, ground, smoothstep(0., -.16, d.y));
        float s = max(dot(d, sun), 0.);
        float low = 1. - smoothstep(-.05, .5, abs(d.y - sun.y));
        c += glow * glowPower * (pow(s, 5.) * .55 * low + pow(s, 40.) * .6);
        #ifdef CLOUDS
          if (d.y > .025) {
            vec3 air = vec3(d.xz / (.14+d.y)*1.51 + cloudTime*vec2(.024,-.011),2.4);
            float layer = noise(air)*.54 + noise(air*2.4)*.32 + noise(air*5.7)*.14;
            float veil = smoothstep(.49,.63,layer) * smoothstep(.025,.19,d.y);
            vec3 silver = mix(horizon,glow,.67) * (.94+.38*smoothstep(.58,.7,layer));
            c = mix(c,silver,veil*.63);
          }
        #endif
        #ifdef NEBULA
          vec3 q = d * 4.; q += noise(q * 1.3) * 1.4;
          float n = noise(q) * .55 + noise(q * 2.1 + 7.) * .3 + noise(q * 4.3) * .15;
          float m = noise(q * .8 + 19.);
          c += nebulaA * smoothstep(.4, .9, n) * .42 + nebulaB * smoothstep(.45, .95, m) * n * .4;
        #endif
        c += (hash(gl_FragCoord.xy) - .5) / 180.;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), material);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  return dome;
}

export function starField({ count = 700, radius = 280, seed = 5, size = 2.2, lowest = 0.12 } = {}) {
  const rand = seeded(seed);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const y = lowest + (1 - lowest) * rand();
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * r * radius, y * radius, Math.sin(a) * r * radius], i * 3);
    const b = (0.25 + rand() ** 4 * 1.5) * (lowest < 0 ? 1 : THREE.MathUtils.smoothstep(y, lowest, lowest + 0.4));
    col.set([b, b * (0.86 + rand() * 0.12), b * (0.92 + rand() * 0.2)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size, sizeAttenuation: true, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const stars = new THREE.Points(g, m);
  stars.renderOrder = -9;
  return stars;
}

/**
 * Tapered tube through points: trunks, roots, antlers, silk ropes.
 * points: [[x, y, z], ...]; radii: one per point; knots > 0 makes the surface gnarled.
 */
export function limb(points, radii, { seg = 6, knots = 0, seed = 1, twist = 0 } = {}) {
  const P = points.map((p) => new THREE.Vector3(...p));
  const rand = seeded(seed * 7919 + 3);
  const tangent = P.map((p, i) => new THREE.Vector3().subVectors(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]).normalize());
  let normal = new THREE.Vector3(1, 0, 0);
  if (Math.abs(tangent[0].dot(normal)) > 0.8) normal = new THREE.Vector3(0, 0, 1);
  const rings = P.map((p, i) => {
    normal = normal.clone().addScaledVector(tangent[i], -normal.dot(tangent[i])).normalize();
    const side = new THREE.Vector3().crossVectors(tangent[i], normal);
    return Array.from({ length: seg }, (_, k) => {
      const a = (k / seg) * Math.PI * 2 + twist * i;
      const r = radii[i] * (1 + (rand() - 0.5) * 2 * knots);
      return p.clone().addScaledVector(normal, Math.cos(a) * r).addScaledVector(side, Math.sin(a) * r);
    });
  });
  const out = [];
  const push = (...vs) => vs.forEach((v) => out.push(v.x, v.y, v.z));
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const n = (k + 1) % seg;
      push(rings[i][k], rings[i][n], rings[i + 1][k]);
      push(rings[i][n], rings[i + 1][n], rings[i + 1][k]);
    }
  }
  const last = rings.length - 1;
  for (let k = 0; k < seg; k++) {
    push(rings[0][(k + 1) % seg], rings[0][k], P[0]);
    push(rings[last][k], rings[last][(k + 1) % seg], P[last]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out), 3));
  return g;
}

/** Sample a smooth curve through control points. */
export function curve(points, n) {
  return new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))).getPoints(n).map((v) => [v.x, v.y, v.z]);
}
export const taperRadii = (n, from, to, pow = 1) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * (i / n) ** pow);

/** Low-poly cloud, wide and flat-bottomed. `lit` faces the sky, `under` the ground. */
export function cloudGeometry(seed, lit, under) {
  const rand = seeded(seed);
  const a = new THREE.Color(under);
  const b = new THREE.Color(lit);
  const c = new THREE.Color();
  const color = (x, y) => c.copy(a).lerp(b, THREE.MathUtils.smoothstep(y, -0.25, 0.75));
  const parts = [];
  const n = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1)) * 2 - 1;
    const s = (1 - Math.abs(k) * 0.62) * (0.75 + rand() * 0.4);
    parts.push(part(rough(ico(1, 1), 0.13, seed * 31 + i), color, { p: [k * 2.3, s * 0.12 + rand() * 0.12, (rand() - 0.5) * 1.1], s: [s * 1.15, s * 0.62, s * 0.95], ao: 0, vary: 0.03 }));
  }
  return bake(parts);
}

/**
 * Soft drifting points: dust, embers, fireflies, spores, petals.
 *   area [x, y, z] half-extents around `center`; rise: upward speed; sway: sideways wander; blink: firefly pulse
 */
export function motes({ count, area, center = [0, 2, 0], color, power = 1, size = 0.1, rise = 0.1, sway = 0.4, blink = 0, seed = 1, keepOut = 0 }) {
  const rand = seeded(seed * 104729);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const base = [].concat(color).map((c) => new THREE.Color(c).multiplyScalar(power));
  const items = Array.from({ length: count }, () => {
    let x;
    let z;
    do {
      x = (rand() * 2 - 1) * area[0];
      z = (rand() * 2 - 1) * area[2];
    } while (keepOut && Math.hypot(x + center[0], z + center[2]) < keepOut);
    return { x, y: rand() * area[1] * 2, z, p: rand() * 6.28, s: 0.5 + rand(), c: base[Math.floor(rand() * base.length)] };
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const object = new THREE.Points(g, m);
  object.frustumCulled = false;
  const span = area[1] * 2;
  return {
    object,
    update(time) {
      for (let i = 0; i < count; i++) {
        const k = items[i];
        const y = (((k.y + time * rise * k.s) % span) + span) % span;
        const edge = Math.min(1, Math.min(y, span - y) / (span * 0.18));
        const light = edge * (blink ? Math.max(0, Math.sin(time * blink * k.s + k.p)) ** 2 : 0.65 + 0.35 * Math.sin(time * 1.4 + k.p));
        pos[i * 3] = center[0] + k.x + Math.sin(time * 0.5 * k.s + k.p) * sway;
        pos[i * 3 + 1] = center[1] - area[1] + y + Math.sin(time * 0.8 + k.p) * sway * 0.25;
        pos[i * 3 + 2] = center[2] + k.z + Math.cos(time * 0.4 * k.s + k.p) * sway;
        col[i * 3] = k.c.r * light;
        col[i * 3 + 1] = k.c.g * light;
        col[i * 3 + 2] = k.c.b * light;
      }
      g.attributes.position.needsUpdate = true;
      g.attributes.color.needsUpdate = true;
    },
  };
}

/** Column of light: bright at the top, gone at the bottom. */
export function lightShaft({ color, power = 0.35, top = 0.8, bottom = 2.2, height = 9, seg = 7 }) {
  const g = new THREE.CylinderGeometry(top, bottom, height, seg, 1, true);
  const c = new THREE.Color(color).multiplyScalar(power);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  return new THREE.Mesh(g, m);
}

/** Flat soft patches that slide around near the ground. */
export function mist({ count = 8, color, opacity = 0.2, radius = [7, 16], size = [8, 14], y = [0.2, 1], seed = 1, arc = [Math.PI, Math.PI * 2] }) {
  const rand = seeded(seed * 6151);
  const object = new THREE.Group();
  const material = new THREE.SpriteMaterial({ map: softDot(), color, opacity, transparent: true, depthWrite: false });
  const items = Array.from({ length: count }, () => {
    const s = new THREE.Sprite(material);
    const a = arc[0] + rand() * (arc[1] - arc[0]);
    const r = radius[0] + rand() * (radius[1] - radius[0]);
    const w = size[0] + rand() * (size[1] - size[0]);
    s.scale.set(w, w * 0.26, 1);
    object.add(s);
    return { s, x: Math.cos(a) * r, z: Math.sin(a) * r, y: y[0] + rand() * (y[1] - y[0]), p: rand() * 6.28 };
  });
  return {
    object,
    update(time) {
      for (const i of items) i.s.position.set(i.x + Math.sin(time * 0.11 + i.p) * 2.2, i.y, i.z + Math.cos(time * 0.09 + i.p) * 0.8);
    },
  };
}

export function disposeScene(root) {
  root.traverse((o) => {
    o.geometry?.dispose?.();
    for (const m of [].concat(o.material ?? [])) m.dispose();
    if (o.isInstancedMesh) o.dispose();
    o.shadow?.map?.dispose();
  });
}
