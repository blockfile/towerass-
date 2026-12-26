/**
 * Grounds and light for pictures: everything here shines by itself, casts no shadow and lies in the plane of the picture.
 * Colours above 1 burn towards white and spill a glow.
 */
import * as THREE from 'three';
import { seeded } from '../src/three/kit.js';

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.03 + 5.) * .27 + noise(p * 4.1 + 11.) * .15 + noise(p * 8.3 + 3.) * .08; }
`;
const LAID = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const lin = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);

function shine(geometry, fragment, values, vertex = 'gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);') {
  const uniforms = Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }]));
  const types = Object.entries(values).map(([k, x]) => `uniform ${x.isColor || x.isVector3 ? 'vec3' : x.isVector2 ? 'vec2' : 'float'} ${k};`).join(' ');
  const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ ...LAID, uniforms, vertexShader: `varying vec2 at; void main() { at = uv; ${vertex} }`, fragmentShader: `varying vec2 at; ${types} ${NOISE} void main() { ${fragment} }` }));
  m.layers.set(1);
  m.frustumCulled = false;
  return m;
}

/**
 * The painted ground of a skill: deep in the corners, lit around `at`. Pictures call stage.ground, which knows the colours.
 *   planes  broken planes of colour, like the facets of the game        rays    beams from `at` (their number)
 *   streak  0..1 pulls the brushwork along `angle` (degrees)            haze    clouds of paint
 *   glow    brightness around `at`                                      spread  how far it reaches
 */
export function ground({ color, deep = '#1a0d2c', lit = '#fff2d8', at = [0, 0], glow = 1, spread = 0.9, planes = 0.5, haze = 0.6, rays = 0, streak = 0, angle = 45, seed = 1 }) {
  const c = new THREE.Color(color);
  const m = shine(new THREE.PlaneGeometry(2, 2), /* glsl */ `
    vec2 p = at * 2. - 1.;
    vec2 q = p - from;
    float ca = cos(angle), sa = sin(angle);
    vec2 r = vec2(q.x * ca + q.y * sa, -q.x * sa + q.y * ca);
    vec2 st = mix(vec2(1.), vec2(.35, 3.2), streak);
    float d = length(q) / spread;
    float light = exp(-d * d * 1.5) * glow;
    vec2 w = r * st * 1.6 + seed;
    float cloud = fbm(w + 1.3 * vec2(fbm(w * .8 + 3.), fbm(w * .8 + 9.)));
    // broken planes: nearest and second nearest of scattered points
    vec2 g = r * mix(vec2(1.7), vec2(.8, 2.6), streak) + seed * 3.; vec2 cell = floor(g);
    float best = 9., tone = 0.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 id = cell + vec2(x, y); vec2 o = id + vec2(hash(id + .3), hash(id + 7.7)) - g;
      float k = abs(o.x) + abs(o.y) * 1.2 + dot(o, vec2(.25, -.15));
      if (k < best) { best = k; tone = hash(id + 2.1) + dot(o, vec2(-.3, .5)) * .5; }
    }
    float a = atan(q.y, q.x) / 6.28318;
    float beam = rays > 0. ? smoothstep(.45, .75, noise(vec2(fract(a) * rays, seed)) * (.6 + .55 * noise(vec2(fract(a) * rays * 2.7, seed + 4.)))) * smoothstep(0., .25, d) * exp(-d * .9) : 0.;
    float v = light * (.72 + .5 * cloud * haze) + (cloud - .45) * haze * .34 + (tone - .5) * planes * (.06 + .16 * light) + beam * .42 + .1;
    v *= 1. - .38 * smoothstep(.75, 1.45, length(p));
    vec3 c = mix(deep, color, smoothstep(.02, .62, v));
    c = mix(c, lit, smoothstep(.6, 1.25, v));
    gl_FragColor = vec4(c, 1.);
  `, { color: c, deep: new THREE.Color(deep), lit: new THREE.Color(lit), from: new THREE.Vector2(...at), glow, spread, planes, haze, rays, streak, angle: THREE.MathUtils.degToRad(angle), seed }, 'gl_Position = vec4(position.xy, .9999, 1.);');
  Object.assign(m.material, { transparent: false, depthTest: false });
  m.renderOrder = -10;
  // A layer of its own: the brush has to know where a light ends and the ground begins.
  m.layers.set(3);
  return m;
}

/** A strip along a curve in the plane of the picture; `wide` is a number or (0..1) => half width. at.x runs along it, at.y across. */
export function strip(points, wide, steps = 48) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)));
  const pos = [];
  const uv = [];
  const index = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = curve.getPointAt(t);
    const d = curve.getTangentAt(t);
    const w = typeof wide === 'function' ? wide(t) : wide;
    const l = Math.hypot(d.x, d.y) || 1;
    pos.push(p.x + (d.y / l) * w, p.y - (d.x / l) * w, p.z, p.x - (d.y / l) * w, p.y + (d.x / l) * w, p.z);
    uv.push(t, 0, t, 1);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/**
 * The path of a blade: a crescent through three or more points. Its left side (seen along the way) is the edge that cuts,
 * white hot; behind it the light tears into streaks. `flip` puts the edge on the other side.
 */
export function slash(points, { wide = 0.22, color = '#ffffff', dark = null, power = 2.6, tear = 0.7, flip = false, seed = 1 } = {}) {
  const shape = (t) => wide * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04)), 0.8);
  return shine(strip(points, shape), /* glsl */ `
    float v = flip > .5 ? 1. - at.y : at.y;
    float hair = noise(vec2(at.x * 5. + seed, v * 16. + seed * 3.)) * .65 + noise(vec2(at.x * 11., v * 34. + seed)) * .35;
    float body = smoothstep(tear * .75 * (hair + .25), tear * .75 * (hair + .25) + .16, v);
    float edge = smoothstep(.8, .9, v) * (1. - smoothstep(.985, 1., v));
    float mid = smoothstep(.45, .85, v + .25 * (hair - .5));
    float tip = smoothstep(0., .06, at.x) * smoothstep(1., .94, at.x);
    vec3 c = mix(dark, color, mid) + color * edge * power + vec3(1.) * edge * edge * power * .5;
    float a = clamp(body * (.5 + .5 * mid), 0., 1.) * tip * (1. - smoothstep(.985, 1., v));
    gl_FragColor = vec4(c * a, a * .94);
  `, { color: lin(color), dark: dark ? lin(dark) : lin(color, 0.32), power, tear, flip: flip ? 1 : 0, seed });
}

/** A band of light with a bright heart: threads, trails, beams, sound. `wide`: half width, or (0..1) => half width; `fade`: share of its length that it takes to appear and to vanish. */
export function band(points, { wide = 0.05, color = '#ffffff', power = 2, soft = 0.5, taper = true, fade = [0.12, 0.12], seed = 1, steps = 64 } = {}) {
  return shine(strip(points, typeof wide === 'function' ? wide : (t) => wide * (taper ? Math.sin(Math.PI * Math.min(1, Math.max(0.02, t))) ** 0.6 : 1), steps), /* glsl */ `
    float v = abs(at.y * 2. - 1.);
    float hair = noise(vec2(at.x * 7. + seed, at.y * 9.));
    float ends = smoothstep(0., head, at.x) * smoothstep(0., tail, 1. - at.x);
    float body = 1. - smoothstep(1. - soft, 1., v + .2 * (hair - .5));
    float core = 1. - smoothstep(0., .42, v);
    gl_FragColor = vec4((color * (.55 + .5 * hair + core * power) + vec3(core * core * power * .35)) * body * ends, body * ends * .85);
  `, { color: lin(color), power, soft, head: fade[0], tail: fade[1], seed });
}

/**
 * Fire in a sheet of the given size, burning towards +Y from its lower middle; turn the mesh to aim it. Four hard tones, no haze.
 * licks: how many tongues, sway: how much they bend, body: how far up the closed part of the fire reaches.
 */
export function flame(w, h, { colors = ['#6d0f22', '#e8401a', '#ff9a26', '#ffe9a0'], power = 1, seed = 1, licks = 3, sway = 0.5, body = 0.35 } = {}) {
  return shine(new THREE.PlaneGeometry(w, h).translate(0, h * 0.5, 0), /* glsl */ `
    float y = at.y;
    float x = at.x * 2. - 1.;
    x += (noise(vec2(seed * 3.1, y * 2.2 + seed)) - .5) * 1.3 * sway * y + (noise(vec2(x * 2. + seed, y * 5.)) - .5) * .5 * sway * y;
    float n1 = 1. - abs(noise(vec2(x * licks + seed * 1.7, y * .8 + seed)) * 2. - 1.);
    float n2 = 1. - abs(noise(vec2(x * licks * 2.3 - seed, y * 1.4)) * 2. - 1.);
    float height = body + (1. - body) * (n1 * .75 + n2 * .35) * (1. - .55 * abs(x));
    float b = 1. - clamp(y / cap, 0., 1.);
    float girth = sqrt(1. - b * b) * mix(1., .55, smoothstep(cap, 1., y));
    float side = 1. - pow(abs(x) / max(girth * .94, .01), 2.2);
    float up = 1. - y / max(height, .01);
    float f = min(side, up * 1.5) * .62 + .38 * side * up;
    f *= smoothstep(1., .94, abs(at.x * 2. - 1.));
    vec3 c = mix(c0, c1, smoothstep(.12, .17, f));
    c = mix(c, c2 * 1.4 * power, smoothstep(.3, .36, f));
    c = mix(c, c3 * (1.3 + 1.4 * smoothstep(.68, .95, f)) * power, smoothstep(.6, .67, f));
    float a = smoothstep(.0, .035, f);
    gl_FragColor = vec4(c * a, a * .96);
  `, { c0: lin(colors[0]), c1: lin(colors[1]), c2: lin(colors[2]), c3: lin(colors[3]), power, seed, licks, sway, body, cap: Math.min(0.5, w / h / 2) });
}

/** An impact: uneven spikes around a white heart. `turn` in degrees, `open` < 1 leaves it one-sided around that direction. */
export function burst({ n = 9, inner = 0.16, outer = 0.6, color = '#ffd890', power = 2.4, turn = 0, open = 1, seed = 1 } = {}) {
  const pos = [];
  const uv = [];
  const r = (i) => { const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5; return s - Math.floor(s); };
  const base = THREE.MathUtils.degToRad(turn);
  const step = (Math.PI * 2 * open) / n;
  const dir = (a, l) => [Math.cos(a) * l, Math.sin(a) * l, 0];
  for (let i = 0; i < n; i++) {
    const a = base + (i - (n - 1) / 2) * step + (r(i) - 0.5) * step * 0.5;
    const l = outer * (i % 2 ? 0.55 : 1) * (0.72 + 0.4 * r(i + 50));
    pos.push(0, 0, 0, ...dir(a - step * 0.5, inner), ...dir(a, l), 0, 0, 0, ...dir(a, l), ...dir(a + step * 0.5, inner));
    uv.push(0, 0, inner / l, 0, 1, 0, 0, 1, 1, 1, inner / l, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return shine(g, /* glsl */ `
    float k = 1. - at.x;
    vec3 c = color * mix(color, vec3(1.), smoothstep(.1, .6, k)) * (.75 + at.y * .5 + power * smoothstep(.35, .95, k)) + vec3(1.) * power * smoothstep(.6, 1., k);
    float a = smoothstep(0., .5, k);
    gl_FragColor = vec4(c * a, a);
  `, { color: lin(color), power });
}

/** A ring of light: halo, shock wave, seal. `gaps` 0..1 breaks it up, `ticks` marks it like a dial. */
export function ring(r, w, { color = '#ffffff', power = 1.8, gaps = 0, ticks = 0, seed = 1 } = {}) {
  const g = new THREE.RingGeometry(r - w, r + w, 96, 1);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 97) / 96, i < 97 ? 0 : 1);
  return shine(g, /* glsl */ `
    float v = abs(at.y * 2. - 1.);
    float a = 1. - smoothstep(.6, 1., v);
    a *= gaps > 0. ? smoothstep(gaps - .12, gaps + .12, noise(vec2(at.x * 14. + seed, seed)) * .7 + noise(vec2(at.x * 31., seed + 2.)) * .3 + .12) : 1.;
    if (ticks > 0.) a *= step(.16, fract(at.x * ticks));
    float core = 1. - smoothstep(.0, .5, v);
    gl_FragColor = vec4(color * (.6 + core * power) * a, a * .8);
  `, { color: lin(color), power, gaps, ticks, seed });
}

/** Soft light in the air. Sparingly: shape first, haze second. */
export function halo(r, { color = '#ffffff', power = 0.8 } = {}) {
  return shine(new THREE.PlaneGeometry(r * 2, r * 2), /* glsl */ `
    float d = length(at * 2. - 1.);
    float a = pow(max(0., 1. - d), 2.);
    gl_FragColor = vec4(color * a * power, a * .25);
  `, { color: lin(color), power });
}

/** Bright solid shape: `geometry` from the kit in one burning colour, hottest where it faces the viewer. `white`: how far its heart burns out; 0 keeps the colour, for lamps and panes. */
export function lit(geometry, color, power = 2, white = 0.22) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    toneMapped: false,
    side: THREE.DoubleSide,
    uniforms: { color: { value: lin(color, power) }, white: { value: white } },
    vertexShader: 'varying vec3 n; void main() { n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 color; uniform float white; varying vec3 n; void main() { vec3 m = normalize(gl_FrontFacing ? n : -n); float k = .8 + .25 * m.y - .2 * m.x; float face = smoothstep(.1, .9, m.z * .8 + .2 * m.y - .15 * m.x); float top = max(color.r, max(color.g, color.b)); gl_FragColor = vec4((mix(color * color / top * .55, color, face) + top * white * face * face) * k, 1.); }',
  }));
  m.layers.set(1);
  return m;
}

/** A star of light with four long points: healing, blessing, a perfect moment. */
export function star(r, { color = '#ffffff', power = 2.2, thin = 0.2, points = 4 } = {}) {
  const v = [];
  for (let i = 0; i < points * 2; i++) {
    const corner = (k) => { const a = (k / (points * 2)) * Math.PI * 2 + Math.PI / 2; const l = k % 2 ? r * thin : r * (k % points === 0 || points !== 4 ? 1 : 0.62); return [Math.cos(a) * l, Math.sin(a) * l, 0]; };
    v.push(0, 0, r * thin, ...corner(i), ...corner(i + 1), 0, 0, -r * thin, ...corner(i + 1), ...corner(i));
  }
  return lit(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), color, power);
}

/** A few sparks: thin streaks with a head and a long tail, no two of one size. `path(t, rand)` gives [x, y, direction of flight in degrees, size]. */
export function sparks(n, path, { color = '#ffe0a0', power = 3, long = 7, rand = seeded(1) } = {}) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const [x, y, a = 0, s = 0.02, z = 0.3] = path(i / n, rand);
    const k = s * [1, 0.55, 1.35][i % 3];
    const shape = new THREE.OctahedronGeometry(1, 0).toNonIndexed();
    const pos = shape.attributes.position;
    for (let j = 0; j < pos.count; j++) pos.setXYZ(j, pos.getX(j) * k * (pos.getX(j) > 0 ? 1.6 : long), pos.getY(j) * k, pos.getZ(j) * k);
    const m = lit(shape, color, power);
    m.position.set(x, y, z);
    m.rotation.z = THREE.MathUtils.degToRad(a);
    g.add(m);
  }
  return g;
}

/** Lightning from one point to another, with a few side branches. */
export function bolt(from, to, { wide = 0.05, color = '#ffe25e', power = 3, jag = 0.16, n = 7, rand = seeded(1), forks = 2 } = {}) {
  const [a, b] = [new THREE.Vector3(...from, 0), new THREE.Vector3(...to, 0)];
  const side = new THREE.Vector3(a.y - b.y, b.x - a.x, 0).normalize();
  const pts = Array.from({ length: n + 1 }, (_, i) => a.clone().lerp(b, i / n).addScaledVector(side, i % n ? (rand() - 0.5) * 2 * jag : 0));
  const v = [];
  const uv = [];
  for (let i = 0; i < n; i++) {
    const [w0, w1] = [i, i + 1].map((k) => wide * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, k / n + 0.12))));
    const d = pts[i + 1].clone().sub(pts[i]).normalize();
    const s = new THREE.Vector3(-d.y, d.x, 0);
    const [p, q] = [pts[i].clone().addScaledVector(d, -w0 * 0.4), pts[i + 1].clone().addScaledVector(d, w1 * 0.4)];
    const c = [p.clone().addScaledVector(s, w0), p.clone().addScaledVector(s, -w0), q.clone().addScaledVector(s, w1), q.clone().addScaledVector(s, -w1)];
    for (const k of [0, 1, 2, 2, 1, 3]) { v.push(...c[k].toArray()); uv.push(k > 1 ? 1 : 0, k % 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const main = shine(g, /* glsl */ `
    float v = abs(at.y * 2. - 1.);
    float core = 1. - smoothstep(.3, .5, v);
    gl_FragColor = vec4(mix(color * .8, color * power + power * .3, core), 1.);
  `, { color: lin(color), power });
  const out = new THREE.Group().add(main);
  for (let i = 0; i < forks; i++) {
    const p = pts[1 + Math.floor(rand() * (n - 2))];
    const l = a.distanceTo(b) * (0.18 + rand() * 0.18);
    const turn = Math.atan2(b.y - a.y, b.x - a.x) + (i % 2 ? 0.7 : -0.7) + (rand() - 0.5) * 0.4;
    out.add(bolt([p.x, p.y], [p.x + Math.cos(turn) * l, p.y + Math.sin(turn) * l], { wide: wide * 0.5, color, power, jag: jag * 0.4, n: 3, rand, forks: 0 }));
  }
  return out;
}
