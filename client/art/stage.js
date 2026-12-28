/**
 * The place where a picture is posed and lit. A picture is a small function: it gets the stage, builds something and hands
 * it back (or calls stage.add). Equipment is measured and fills the frame by itself; a skill composes its own square,
 * where x and y run from -1 to 1, y up, and +z comes towards the viewer.
 */
import * as THREE from 'three';
import { seeded } from '../src/three/kit.js';
import { resetGrain } from '../src/three/forge/shapes.js';
import { ground } from './light.js';
import { createPainter } from './paint.js';

const FOV = 22;
const AWAY = 1 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));

/** What metal reflects: a warm window above on the left, a cool one below on the right, violet dusk between. */
function surroundings(renderer) {
  const room = new THREE.Scene();
  const wall = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d;
      float lamp(vec3 to, float a, float b) { return smoothstep(a, b, dot(normalize(d), normalize(to))); }
      void main() {
        vec3 c = mix(vec3(.07, .025, .09), vec3(.36, .42, .56), smoothstep(-.7, .9, d.y));
        c += vec3(3.4, 2.7, 1.9) * lamp(vec3(-.75, .75, .55), .78, .92);
        c += vec3(.8, .72, .75) * lamp(vec3(-.1, .3, 1.), .8, .98);
        c += vec3(.6, .74, 1.1) * lamp(vec3(.9, -.35, -.1), .8, .93);
        c += vec3(.5, .34, .8) * lamp(vec3(.3, -1., .3), .7, .95);
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  room.add(wall);
  const maker = new THREE.PMREMGenerator(renderer);
  const { texture } = maker.fromScene(room, 0.02);
  maker.dispose();
  return texture;
}

/** The colour of every path's ground: near and in the corners. A basic attack has the colour of its class. */
const GROUND = {
  warrior: ['#59628c', '#17112e'], bulwark: ['#33589c', '#150d30'], warpath: ['#94303a', '#230a28'],
  necromancer: ['#227572', '#0a102b'], revenants: ['#166967', '#130f34'], hexes: ['#68388c', '#110d2c'],
  archer: ['#197763', '#071a2c'], marksman: ['#995124', '#21132f'], trapper: ['#197555', '#08162f'],
  assassin: ['#4c5a78', '#14102a'], venom: ['#4d7d22', '#10142a'], shadow: ['#4f3290', '#130a26'],
  mage: ['#6440b8', '#170c30'], ruin: ['#a23a20', '#240a2c'], rime: ['#1c6a98', '#100e30'],
  cleric: ['#94794e', '#1f112e'], mercy: ['#1c7458', '#120f2c'], dawn: ['#b07a20', '#280f30'],
  parry: ['#8a6416', '#20102c'], dodge: ['#1a7668', '#0f122c'],
  bard: ['#86624c', '#1f1030'], hymns: ['#a85a20', '#260d2e'], dirges: ['#83307e', '#1b0a2c'],
};

const nameSeed = (id) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

export function createStage() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  const paint = createPainter(renderer);
  const environment = surroundings(renderer);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();

  /** Corners of everything solid, as they fall on the picture. */
  function outline(root, eye) {
    const b = new THREE.Box2();
    root.traverse((o) => {
      if (!o.isMesh || o.layers.mask === 2) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) b.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).project(eye));
    });
    return b;
  }

  /** Paints one picture and returns its pixels. `whole`: equipment, alone on nothing; otherwise a skill of `path` with its ground. */
  return function picture(id, make, { whole, color, path, quiet }) {
    resetGrain(nameSeed(id));
    const scene = new THREE.Scene();
    const root = new THREE.Group();
    scene.add(root);
    scene.environment = environment;
    // fill      share of the frame that equipment takes          key, keyPower, keyColor  the warm light from the upper left
    // rim       colour of the line of light on the far side (`line`: its strength; rimPower: how much of it falls on faces)
    // bounce    light from below                                 air        light from everywhere
    // brush     size of the strokes; dab: how much they differ   drift      how they run on the ground, see paint.js
    // keep      how much of the plain light shows; crisp: at edges  edge    worn bright edges
    const look = { fill: 0.88, key: [-3, 3.6, 3.4], keyPower: 3.4, keyColor: '#ffe0b8', rim: '#5fd8c0', rimPower: 0.6, line: 1.1, bounce: '#8a5cff', bouncePower: 0.7, air: 1, brush: 1.15, dab: 1, keep: 0.12, crisp: 1.6, edge: 1, bloom: 1, sharp: 0.55, drift: [0, 0, 0.9, 0], seed: nameSeed(id) % 97 };
    // A skill's line of light has the skill's own colour. Alone on nothing, an object needs its own darks and a broader brush.
    if (!whole) look.rim = `#${new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.1).getHexString()}`;
    else Object.assign(look, { keyPower: 4, bouncePower: 0.5, air: 0.65, brush: 1.5, dab: 2, keep: 0.02, crisp: 0.9 });
    const lamps = [];
    const stage = {
      id,
      color,
      rand: seeded(nameSeed(id)),
      /** Change framing, light or brush. */
      look: (o) => Object.assign(look, o),
      /** A skill's ground in the colours of its path; what it can do is written at `ground` in light.js. Passive ones are dimmer. */
      ground: ({ glow = 1, ...o } = {}) => root.add(ground({ color: GROUND[path][0], deep: GROUND[path][1], lit: new THREE.Color(color).lerp(new THREE.Color('#fff2d8'), 0.25), seed: nameSeed(id) % 50, glow: glow * (quiet ? 0.55 : 0.75), ...o })),
      add: (...objects) => (root.add(...objects.flat()), objects[0]),
      /** A lamp inside the picture: what glows should also light its neighbours. `at` counts in the finished frame, or is an object it stays with. */
      lamp(at, lampColor, power = 4, reach = 3) {
        const l = new THREE.PointLight(lampColor, power, reach, 1.6);
        if (at.isObject3D) l.userData.at = at;
        else l.position.set(...at);
        lamps.push(l);
        return l;
      },
    };
    const made = make(stage);
    if (made?.isObject3D && !made.parent) root.add(made);

    const eye = new THREE.PerspectiveCamera(FOV, 1, 0.5, 20);
    eye.position.z = AWAY;
    eye.updateMatrixWorld();
    root.updateMatrixWorld(true);
    let unit = 2;
    if (whole) {
      box.setFromObject(root);
      const { radius } = box.getBoundingSphere(new THREE.Sphere());
      root.scale.setScalar(1 / radius);
      root.position.copy(box.getCenter(v)).multiplyScalar(-1 / radius);
      root.updateMatrixWorld(true);
      const b = outline(root, eye);
      const s = (2 * look.fill) / Math.max(b.max.x - b.min.x, b.max.y - b.min.y);
      const m = new THREE.Matrix4().set(s, 0, 0, (-s * (b.min.x + b.max.x)) / 2, 0, s, 0, (-s * (b.min.y + b.max.y)) / 2, 0, 0, 1, 0, 0, 0, 0, 1);
      eye.projectionMatrix.premultiply(m);
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      unit = 2 / s;
    }

    // A lamp that belongs to a part of the object sits where that part has come to lie.
    for (const l of lamps) l.userData.at?.getWorldPosition(l.position);

    const sun = (c, power, at) => {
      const l = new THREE.DirectionalLight(c, power);
      l.position.set(...at);
      scene.add(l);
      return l;
    };
    const key = sun(look.keyColor, look.keyPower, look.key);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 5;
    key.shadow.bias = -0.002;
    key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 12 });
    sun(look.rim, look.rimPower, [3, -1.6, -0.6]);
    sun(look.bounce, look.bouncePower, [0.6, -3, 1.4]);
    scene.add(new THREE.HemisphereLight('#9d8af0', '#4a1c44', 0.85 * look.air), ...lamps);
    scene.environmentIntensity = 0.9 * look.air;

    const pixels = paint(scene, eye, { ...look, unit, key: key.position, rim: new THREE.Color(look.rim).multiplyScalar(look.line) });
    // Materials stay: letting go of their shaders would compile them again for every picture.
    scene.traverse((o) => (o.geometry?.dispose(), o.shadow?.dispose?.()));
    return pixels;
  };
}
