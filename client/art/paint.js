/**
 * From a lit scene to a painted picture. All passes work at SIZE and the last one brings it down to OUT.
 *
 *   raw      the scene in linear light, transparent where nothing is
 *   info     facing direction and distance of every solid pixel: tells a stroke where its facet ends
 *   glare    only what shines by itself, so that polished metal does not glow; alpha: how much of it lies in front
 *   tone     raw with worn bright edges, dark creases, contact shadows, a line of cool light on the far side, plum in the darks
 *   flow     which way the picture runs at every point: strokes follow it
 *   canvas   four coats of brush strokes, coarse to fine; no stroke leaves its facet, or its light
 *   finish   canvas, a little of tone where detail matters, and the glow
 */
import * as THREE from 'three';

export const SIZE = 1024;
export const OUT = 256;

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
`;
const HEAD = /* glsl */ `
  precision highp float;
  in vec2 at; out vec4 o;
  const float PX = 1. / ${SIZE}.;
  float luma(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
`;
const SCREEN = 'in vec3 position; out vec2 at; void main() { at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';

const TONE = /* glsl */ `${HEAD} ${NOISE}
  uniform sampler2D raw, info, glare; uniform float unit, edge; uniform vec3 key, rim;
  vec3 place(vec2 p, float d) { return vec3((p - .5) * unit, -d); }
  /** Neighbouring facing direction, or this one when the neighbour belongs to something in front or behind. */
  vec3 side(vec2 p, vec3 n, vec3 here) {
    vec4 q = texture(info, p);
    if (q.w == 0. || abs(dot(place(p, q.w) - here, n)) > unit * .02) return n;
    return q.xyz;
  }
  void main() {
    vec4 r = texture(raw, at);
    vec4 g = texture(info, at);
    vec3 c = r.rgb / max(r.a, 1e-4);
    float solid = 1. - clamp(texture(glare, at).a * 1.6, 0., 1.);
    if (g.w > 0. && solid > 0.) {
      vec3 n = g.xyz, here = place(at, g.w);
      float bend = 0.;
      for (int i = 0; i < 3; i++) {
        float d = PX * (i == 0 ? 2. : i == 1 ? 4.5 : 8.);
        vec3 l = side(at - vec2(d, 0), n, here), t = side(at + vec2(d, 0), n, here), b = side(at - vec2(0, d), n, here), u = side(at + vec2(0, d), n, here);
        bend += (t.x - l.x + u.y - b.y) * (i == 0 ? .5 : i == 1 ? .33 : .22);
      }
      float shade = 0.;
      float turn = hash(at * 917.) * 6.28;
      for (int i = 0; i < 28; i++) {
        float k = (float(i) + .5) / 28.;
        float a = turn + float(i) * 2.4;
        vec2 p = at + vec2(cos(a), sin(a)) * k * k * .11;
        vec4 q = texture(info, p);
        if (q.w == 0.) continue;
        vec3 v = place(p, q.w) - here;
        shade += max(0., dot(v, n) - .006 * unit) / (dot(v, v) + .0008 * unit * unit) * unit * .085;
      }
      c *= mix(1., mix(.14, 1., exp(-shade * .15)), solid);
      float worn = 1.25 * smoothstep(.42, 1.25, bend) * (.35 + .65 * smoothstep(-.35, .8, dot(n, key))) * edge * solid;
      c = c * (1. + 1.15 * worn) + vec3(1., .9, .76) * worn * .1;
      c *= 1. - .65 * smoothstep(.12, 1., -bend) * solid;
      float line = 0.;
      float reach = 4. + 8. * noise(at * 9.);
      for (int i = 1; i <= 5; i++) {
        vec4 q = texture(info, at + vec2(.8, -.6) * reach * float(i) / 5. * PX);
        if (q.w == 0. || q.w - g.w > unit * .05) { line = 1. - float(i - 1) / 6.; break; }
      }
      c += rim * line * solid * .9 * smoothstep(-.1, .6, dot(n, vec3(.8, -.6, 0.))) * smoothstep(.15, .5, noise(at * 6. + 3.));
    }
    c = 1. - exp(-c * 1.25);
    c = pow(max(c, 0.), vec3(1. / 2.2));
    c = mix(c, c * c * (3. - 2. * c), .6);
    float l = luma(c);
    c = mix(vec3(l), c, 1.14);
    c += vec3(.105, .045, .15) * pow(1. - clamp(l, 0., 1.), 3.);
    o = vec4(clamp(c, 0., 1.), r.a);
  }
`;

const FLOW = /* glsl */ `${HEAD}
  uniform sampler2D tone;
  float v(vec2 d) { vec4 c = texture(tone, at + d * PX * 2.); return luma(c.rgb) * c.a; }
  void main() {
    float a = v(vec2(-1, -1)), b = v(vec2(0, -1)), c = v(vec2(1, -1)), d = v(vec2(-1, 0)), f = v(vec2(1, 0)), g = v(vec2(-1, 1)), h = v(vec2(0, 1)), i = v(vec2(1, 1));
    float x = c + 2. * f + i - a - 2. * d - g, y = g + 2. * h + i - a - 2. * b - c;
    o = vec4(x * x, y * y, x * y, 1.);
  }
`;
const BLUR = /* glsl */ `${HEAD}
  uniform sampler2D map; uniform vec2 step_;
  void main() {
    vec4 s = vec4(0.); float w = 0.;
    for (int i = -12; i <= 12; i++) { float k = exp(-float(i * i) / 60.); s += texture(map, at + step_ * float(i)) * k; w += k; }
    o = s / w;
  }
`;

const STROKE_V = /* glsl */ `
  precision highp float;
  in vec3 position;
  uniform sampler2D tone, info, flow, glare;
  uniform float cells, wide, long_, need, seed, loose; uniform vec4 drift;
  flat out vec4 tint; flat out vec4 face; flat out float id, shining;
  out vec2 q; out vec2 at;
  ${NOISE}
  void main() {
    int n = int(cells * cells), i = int((uint(gl_InstanceID) * 7919u) % uint(n));
    vec2 cell = vec2(float(i % int(cells)), float(i / int(cells)));
    vec2 r = vec2(hash(cell + seed), hash(cell.yx + seed * 1.7 + 9.1));
    vec2 p = (cell + r) / cells;
    id = hash(cell * 1.3 + seed);
    tint = textureLod(tone, p, 0.);
    face = textureLod(info, p, 0.);
    shining = step(.5, textureLod(glare, p, 0.).a);
    vec4 f = textureLod(flow, p, 0.);
    float strength = f.x + f.y;
    gl_Position = vec4(2., 2., 2., 1.);
    if (tint.a < .5 || sqrt(strength) < need * (.6 + .8 * id)) return;

    float pull = sqrt((f.x - f.y) * (f.x - f.y) + 4. * f.z * f.z) / (strength + 1e-5) * smoothstep(.02, .16, sqrt(strength));
    float edge = .5 * atan(2. * f.z, f.x - f.y) + 1.5708;
    vec2 out_ = p * 2. - 1. - drift.xy;
    float own = face.w > 0. ? (length(face.xy) > .16 ? atan(face.y, face.x) + 1.5708 : .9) : drift.z + (drift.w > 0. ? atan(out_.y, out_.x) + (drift.w - 1.) * 1.5708 : 0.);
    vec2 way = normalize(mix(vec2(cos(2. * own), sin(2. * own)), vec2(cos(2. * edge), sin(2. * edge)), pull) + 1e-4);
    float turn = .5 * atan(way.y, way.x) + (id - .5) * loose;

    float broad = face.w > 0. ? 1. : mix(1.75, 1., smoothstep(.05, .3, sqrt(strength)));
    vec2 half_ = vec2(long_ * (.7 + .6 * r.x), wide * (.75 + .5 * r.y)) * broad / ${SIZE}.;
    q = position.xy;
    vec2 d = q * half_;
    d = vec2(d.x * cos(turn) - d.y * sin(turn), d.x * sin(turn) + d.y * cos(turn));
    at = p + d;
    gl_Position = vec4((p + d) * 2. - 1., 0., 1.);
  }
`;
const STROKE_F = /* glsl */ `
  precision highp float;
  uniform sampler2D info, glare; uniform float clip_, unit, vary;
  flat in vec4 tint; flat in vec4 face; flat in float id, shining;
  in vec2 q; in vec2 at; out vec4 o;
  ${NOISE}
  void main() {
    vec4 here = texture(info, at);
    if ((here.w > 0.) != (face.w > 0.) || step(.5, texture(glare, at).a) != shining) discard;
    if (here.w > 0. && (dot(here.xyz, face.xyz) < clip_ || abs(here.w - face.w) > unit * .12)) discard;
    float hair = noise(vec2(q.y * 7. + id * 40., q.x * 1.2 + id * 9.));
    float body = 1. - smoothstep(.62, 1., abs(q.y) + .3 * (noise(vec2(q.x * 3., id * 70.)) - .5));
    float a = body * smoothstep(-1., -.75, q.x - .2 * hair) * (1. - smoothstep(.2, 1., q.x + .55 * hair));
    a = smoothstep(.2, .55, a * (.65 + .7 * hair));
    vec3 c = tint.rgb * (1. + vary * ((id - .5) + .8 * (hair - .5)));
    c += vary * .16 * (fract(id * 7.3) - .5) * vec3(1., .1, -1.);
    o = vec4(clamp(c, 0., 1.), a * .93);
  }
`;

const BRIGHT = /* glsl */ `${HEAD}
  uniform sampler2D map;
  void main() { vec3 c = min(texture(map, at).rgb, 6.); o = vec4(c * smoothstep(.8, 2.4, max(c.r, max(c.g, c.b))), 1.); }
`;
const FINISH = /* glsl */ `${HEAD}
  uniform sampler2D canvas, tone, info, near, far; uniform float keep, crisp, bloom;
  void main() {
    vec4 t = texture(tone, at);
    vec3 p = texture(canvas, at).rgb;
    float e = 0.;
    for (int i = 0; i < 4; i++) { vec2 d = vec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0) * PX * 2.5; e += abs(luma(texture(tone, at + d).rgb) - luma(t.rgb)); }
    p = mix(p, t.rgb, clamp(keep + e * crisp, 0., .4 + .28 * crisp));
    vec3 g = 1. - exp(-(texture(near, at).rgb * .5 + texture(far, at).rgb * .6) * bloom);
    g = pow(g, vec3(1. / 1.8));
    float ga = max(g.r, max(g.g, g.b));
    p = 1. - (1. - p) * (1. - g * .75);
    float a = t.a + (1. - t.a) * ga * .8;
    o = vec4(mix(g / max(ga, 1e-3), p, t.a / max(a, 1e-3)), a);
  }
`;
const SHRINK = /* glsl */ `${HEAD}
  uniform sampler2D map;
  float w(float x) { x = abs(x); return x < 1. ? (7. * x * x * x - 12. * x * x + 16. / 3.) / 6. : x < 2. ? (-7. / 3. * x * x * x + 12. * x * x - 20. * x + 32. / 3.) / 6. : 0.; }
  void main() {
    const float K = ${SIZE / OUT}.;
    vec4 s = vec4(0.); float t = 0.;
    for (float y = -2. * K + .5; y < 2. * K; y++) for (float x = -2. * K + .5; x < 2. * K; x++) {
      float k = w(x / K) * w(y / K);
      vec4 c = texture(map, at + vec2(x, y) * PX);
      s += vec4(pow(c.rgb, vec3(2.2)) * c.a, c.a) * k; t += k;
    }
    s = max(s / t, 0.);
    o = vec4(pow(s.rgb / max(s.a, 1e-4), vec3(1. / 2.2)), min(s.a, 1.));
  }
`;
const SHARPEN = /* glsl */ `${HEAD}
  uniform sampler2D map; uniform float sharp;
  void main() {
    vec4 c = texture(map, at); vec4 s = vec4(0.);
    const float D = 1. / ${OUT}.;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec4 k = texture(map, at + vec2(x, y) * D); s += vec4(k.rgb * k.a, k.a); }
    vec3 soft = s.rgb / max(s.a, 1e-3);
    o = vec4(clamp(c.rgb + (luma(c.rgb) - luma(soft)) * sharp, 0., 1.), c.a);
  }
`;

const INFO = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  side: THREE.DoubleSide,
  vertexShader: 'out vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); v = p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'in vec3 v; layout(location = 0) out vec4 o; void main() { o = vec4(normalize(cross(dFdx(v), dFdy(v))), -v.z); }',
});

const DARK = new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.); }' });

/** Coarse to fine: strokes per side, half width, half length, how much must happen in the picture there, loose hand, facet limit. */
const COATS = [
  { cells: 40, wide: 19, long_: 62, need: 0, loose: 0.9, clip_: 0.82, vary: 0.11 },
  { cells: 72, wide: 10, long_: 38, need: 0, loose: 0.6, clip_: 0.94, vary: 0.13 },
  { cells: 128, wide: 5.5, long_: 24, need: 0.05, loose: 0.35, clip_: 0.97, vary: 0.1 },
  { cells: 200, wide: 3, long_: 14, need: 0.22, loose: 0.2, clip_: 0.97, vary: 0.05 },
];

export function createPainter(renderer) {
  const target = (size, o = {}) => new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const raw = target(SIZE, { depthBuffer: true, samples: 8 });
  const info = target(SIZE, { depthBuffer: true, type: THREE.FloatType, ...near });
  const glare = target(512, { depthBuffer: true, samples: 4 });
  const tone = target(SIZE);
  const canvas = target(SIZE);
  const done = target(SIZE);
  const [flow, flow2, glowNear, glowFar, spare] = [512, 512, 256, 256, 256].map((s) => target(s));
  const small = target(OUT);
  const last = new THREE.WebGLRenderTarget(OUT, OUT, { depthBuffer: false });

  const camera = new THREE.Camera();
  const scene = new THREE.Scene();
  const triangle = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const screen = new THREE.Mesh(triangle);
  screen.frustumCulled = false;
  const raw3 = (vertexShader, fragmentShader, names, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(names.split(' ').map((n) => [n, { value: null }])), ...o });
  const pass = {
    tone: raw3(SCREEN, TONE, 'raw info glare unit edge key rim'),
    flow: raw3(SCREEN, FLOW, 'tone'),
    blur: raw3(SCREEN, BLUR, 'map step_'),
    bright: raw3(SCREEN, BRIGHT, 'map'),
    finish: raw3(SCREEN, FINISH, 'canvas tone info near far keep crisp bloom'),
    shrink: raw3(SCREEN, SHRINK, 'map'),
    sharpen: raw3(SCREEN, SHARPEN, 'map sharp'),
  };
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const brush = raw3(STROKE_V, STROKE_F, 'tone info flow glare cells wide long_ need seed loose drift clip_ unit vary', { transparent: true, blending: THREE.NormalBlending });
  const strokes = new THREE.Mesh(quad, brush);
  strokes.frustumCulled = false;

  const draw = (mesh, to, clear) => {
    scene.children[0] = mesh;
    renderer.setRenderTarget(to);
    if (clear) renderer.clear();
    renderer.render(scene, camera);
  };
  const run = (name, to, values) => {
    const m = pass[name];
    for (const [k, v] of Object.entries(values)) m.uniforms[k].value = v?.isWebGLRenderTarget ? v.texture : v;
    screen.material = m;
    draw(screen, to);
  };
  const blur = (from, mid, to, spread) => {
    run('blur', mid, { map: from, step_: new THREE.Vector2(spread, 0) });
    run('blur', to, { map: mid, step_: new THREE.Vector2(0, spread) });
  };

  /**
   * unit: width of the picture in scene units. drift [x, y, angle, round]: how strokes run where nothing guides them; round 1
   * away from the point, 2 around it, 0 along the angle. brush: size of the strokes, dab: how much their colours differ.
   * keep: how much of the plain light shows everywhere, crisp: how much of it comes back where edges meet.
   */
  return function paint(world, eye, { unit = 2, key, rim, drift = [0, 0, 0.9, 0], brush: size = 1, dab = 1, keep = 0.12, crisp = 1.6, edge = 1, bloom = 1, sharp = 0.55, seed = 1 }) {
    renderer.autoClear = false;
    renderer.setClearColor(0, 0);
    const shoot = (to, layers, material = null, clear = true) => {
      eye.layers.mask = layers;
      world.overrideMaterial = material;
      renderer.setRenderTarget(to);
      if (clear) renderer.clear();
      renderer.render(world, eye);
    };
    shoot(raw, 15);
    shoot(info, 5, INFO);
    shoot(glare, 1, DARK);
    shoot(glare, 2, null, false);

    run('tone', tone, { raw, info, glare, unit, edge, key: key.clone().normalize(), rim });
    run('flow', flow, { tone });
    blur(flow, flow2, flow, 1 / SIZE);
    run('bright', glowFar, { map: glare });
    blur(glowFar, spare, glowNear, 0.35 / 256);
    blur(glowNear, spare, glowFar, 1.3 / 256);

    // Softened, the picture also reaches a little past its outline: no gap shows between strokes and edge.
    run('shrink', canvas, { map: tone });
    for (const [i, coat] of COATS.entries()) {
      const values = { ...coat, cells: Math.round(coat.cells / size), wide: coat.wide * size, long_: coat.long_ * size, vary: coat.vary * (i === 1 || i === 2 ? dab : 1), tone: tone.texture, info: info.texture, flow: flow.texture, glare: glare.texture, seed: seed + i * 3.7, unit, drift: new THREE.Vector4(...drift) };
      for (const [k, v] of Object.entries(values)) brush.uniforms[k].value = v;
      brush.uniformsNeedUpdate = true;
      quad.instanceCount = values.cells ** 2;
      draw(strokes, canvas);
    }
    run('finish', done, { canvas, tone, info, near: glowNear, far: glowFar, keep, crisp, bloom });
    run('shrink', small, { map: done });
    run('sharpen', last, { map: small, sharp });

    const px = new Uint8Array(OUT * OUT * 4);
    renderer.readRenderTargetPixels(last, 0, 0, OUT, OUT, px);
    const image = new ImageData(OUT, OUT);
    for (let y = 0; y < OUT; y++) image.data.set(px.subarray((OUT - 1 - y) * OUT * 4, (OUT - y) * OUT * 4), y * OUT * 4);
    return image;
  };
}
