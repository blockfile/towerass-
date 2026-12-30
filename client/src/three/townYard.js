/**
 * Where the town is put together. A Yard takes props, ground and lamps, and bakes them into a few large meshes.
 *
 * Lamp light is baked too: every corner of every stone gets the light of the lamps near it, so dozens of lanterns cost
 * nothing while the game runs. The real lights of the scene are there for the heroes; the baked meshes ignore them.
 */
import { compactScene } from '../lib/graphics.js';
import * as THREE from 'three';
import { octa, seeded } from './kit.js';
import { clad, masonry } from './surfaces.js';
import { softDot } from './textures.js';

/** Only things in this layer throw a shadow into the still shadow map, and only things in HERO_SHADOW into the moving one. */
export const STILL_SHADOW = 6;
export const HERO_SHADOW = 7;

const CELL = 6;
const linear = (c) => new THREE.Color(c);

/** Throws away more and more of a surface as `whole` goes from 1 to 0, in a pattern fine enough to read as glass. */
export const DISSOLVE = 'if (whole < 1. && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= whole) discard;';

/**
 * Standard material that adds baked lamp light, lets heroes' shadows fall into sunlight, and skips the real lamps.
 *   sway   moves with the wind
 *   fade   [gone, whole]: distances from the camera between which things dissolve, so that no leaf or post fills the view
 *   hero   uniform with the player's place in the view (depth 0 for none): what stands in front of the player dissolves too
 */
function bakedMaterial(time, daylight, { sway = false, fade = null, hero = null, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.02, ...o });
  const chunk = THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0');
  const sun = chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 )');
  const lights = chunk.slice(0, sun) + chunk.slice(sun).replace('RE_Direct( directLight', `
    #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX == 0 ) && ( NUM_DIR_LIGHT_SHADOWS > 1 )
    directLight.color *= receiveShadow ? getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.0;
    #endif
    RE_Direct( directLight`);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.uniforms.daylight = daylight;
    if (hero) sh.uniforms.uHero = hero;
    sh.vertexShader = `attribute vec3 lamp; varying vec3 vLamp;${sway ? ' attribute float sway; uniform float uTime;' : ''}\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLamp = lamp;
      ${sway ? 'transformed.xz += sway * vec2(sin(uTime * 1.1 + position.y * .9 + position.x * .7), cos(uTime * .9 + position.y * .7 + position.z * .8)) * .16;' : ''}`);
    sh.fragmentShader = `uniform float daylight; varying vec3 vLamp;${hero ? ' uniform vec3 uHero;' : ''}\n${sh.fragmentShader}`
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vLamp * (1. - .91*daylight);')
      .replace('#include <lights_fragment_begin>', lights)
      // Leaves and blades are single sheets, lit the same from both sides.
      .replace('#include <normal_fragment_begin>', sway ? 'vec3 normal = normalize(normalize(vNormal) + .4 * viewMatrix[1].xyz);\nvec3 nonPerturbedNormal = normal;' : '#include <normal_fragment_begin>')
      .replace('#include <clipping_planes_fragment>', fade ? `float whole = smoothstep(${fade.map((n) => n.toFixed(2)).join()}, length(vViewPosition));
        if (vViewPosition.z < uHero.z - .9) {
          vec2 off = (vViewPosition.xy / vViewPosition.z - uHero.xy / uHero.z) * uHero.z;
          whole = min(whole, .1 + .9 * smoothstep(.9, 2.1, length(off * vec2(1., .8))));
        }
        ${DISSOLVE}` : '');
  };
  m.customProgramCacheKey = () => `town ${sway} ${fade}`;
  return m;
}

/** Lit glass and windows. It dissolves close to the camera as the stone around it does. */
function glassMaterial(fade) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = `varying float vAway;\n${sh.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\nvAway = length(mvPosition.xyz);');
    sh.fragmentShader = `varying float vAway;\n${sh.fragmentShader}`.replace('#include <clipping_planes_fragment>', `float whole = smoothstep(${fade.map((n) => n.toFixed(2)).join()}, vAway);
      ${DISSOLVE}`);
  };
  return m;
}

/** Copy points through a matrix into `to`, starting at index `at`. */
function moved(from, e, to, at) {
  for (let i = 0; i < from.length; i += 3) {
    const x = from[i], y = from[i + 1], z = from[i + 2];
    to[at + i] = e[0] * x + e[4] * y + e[8] * z + e[12];
    to[at + i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    to[at + i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
}

export class Yard {
  constructor(seed) {
    this.rand = seeded(seed);
    this.compact = compactScene();
    this.object = new THREE.Group();
    this.time = { value: 0 };
    this.daylight = { value: 0 };
    this.hero = { value: new THREE.Vector3() };
    this.solid = new Map();
    this.glow = new Map();
    this.soft = new Map();
    this.floor = [];
    this.lamps = [];
    this.halos = [];
    this.flames = [];
    this.ticks = [];
  }
  range(a, b) {
    return a + (b - a) * this.rand();
  }
  pick(list) {
    return list[Math.floor(this.rand() * list.length)];
  }

  /** Place a prop. It is baked with its neighbours; `part` overrides which mesh that is. */
  put(prop, { at = [0, 0, 0], ry = 0, rx = 0, rz = 0, k = 1, part } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(k, k, k));
    const [x, z] = [at[0], at[2]];
    // Narrow street batches let the phone skip buildings behind the hero.
    const key = part ?? (this.compact ? Math.round(x/23)+','+Math.round(z/24)
      : `${x < -14 ? 'west' : x > 14 ? 'east' : 'middle'} ${z < 70 ? 'north' : 'south'}`);
    const into = (map, name, list) => {
      if (!list.length) return;
      if (!map.has(name)) map.set(name, []);
      for (const g of list) map.get(name).push({ g, m });
    };
    into(this.solid, key, prop.solid);
    into(this.glow, part ?? (z < 70 ? 'north' : 'south'), prop.glow);
    into(this.soft, part ?? (z < 70 ? 'north' : 'south'), prop.cloth);
    for (const f of prop.flames) this.flames.push({ p: new THREE.Vector3(...f.p).applyMatrix4(m).toArray(), size: f.size * k });
    return m;
  }

  /** Light that is baked into everything around it. `halo` is the size of the glow seen in the air, 0 for none. */
  lamp(at, { tint = '#ffa850', power = 3, reach = 10, halo = 1.6, shine = 0.4 } = {}) {
    const c = linear(tint);
    this.lamps.push({ at, c: c.clone().multiplyScalar(power), reach });
    if (halo) this.halos.push({ at, size: halo, c: c.multiplyScalar(shine) });
  }

  /** Which lamps reach into which cell of the map, and all of them as plain numbers: place, colour, reach squared. */
  #index() {
    this.lights = new Float32Array(this.lamps.flatMap(({ at, c, reach }) => [...at, c.r, c.g, c.b, reach * reach]));
    const cells = new Map();
    this.lamps.forEach((l, i) => {
      const [a, b] = [l.at[0], l.at[2]].map((v) => [Math.floor((v - l.reach) / CELL), Math.floor((v + l.reach) / CELL)]);
      for (let x = a[0]; x <= a[1]; x++) for (let z = b[0]; z <= b[1]; z++) {
        const key = x * 4096 + z;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(i);
      }
    });
    return cells;
  }

  /** Flat normals, and at each corner the sum of the lamps near it. `wrap` lets light creep around the edge, as it does with leaves. */
  #shine(pos, nor, lamp, from, to, cells, upright, wrap) {
    const L = this.lights;
    for (let i = from; i < to; i += 9) {
      const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
      let nx = 0, ny = 1, nz = 0;
      if (!upright) {
        const ux = pos[i + 3] - ax, uy = pos[i + 4] - ay, uz = pos[i + 5] - az;
        const vx = pos[i + 6] - ax, vy = pos[i + 7] - ay, vz = pos[i + 8] - az;
        nx = uy * vz - uz * vy;
        ny = uz * vx - ux * vz;
        nz = ux * vy - uy * vx;
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;
      }
      const near = cells.get(Math.floor(ax / CELL) * 4096 + Math.floor(az / CELL));
      for (let v = i; v < i + 9; v += 3) {
        nor[v] = nx;
        nor[v + 1] = ny;
        nor[v + 2] = nz;
        if (!near) continue;
        for (let q = 0; q < near.length; q++) {
          const k = near[q] * 7;
          const dx = L[k] - pos[v], dy = L[k + 1] - pos[v + 1], dz = L[k + 2] - pos[v + 2];
          const d2 = dx * dx + dy * dy + dz * dz;
          const r2 = L[k + 6];
          if (d2 > r2) continue;
          const face = (nx * dx + ny * dy + nz * dz) / Math.sqrt(d2 + 0.01) + wrap;
          if (face <= 0) continue;
          const edge = 1 - d2 / r2;
          const w = (edge * edge * face) / ((1 + wrap) * (1 + d2 * 0.12));
          lamp[v] += L[k + 3] * w;
          lamp[v + 1] += L[k + 4] * w;
          lamp[v + 2] += L[k + 5] * w;
        }
      }
    }
  }

  /** Write placed geometries into one, with flat normals and the lamp light that reaches each corner. */
  #fuse(entries, { lit = true, sway = false } = {}) {
    const cells = (this.cells ??= this.#index());
    let n = 0;
    for (const { g } of entries) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const nor = lit ? new Float32Array(n * 3) : null;
    const lamp = lit ? new Float32Array(n * 3) : null;
    const wave = sway ? new Float32Array(n) : null;
    let o = 0;
    for (const { g, m } of entries) {
      const p = g.attributes.position.array;
      col.set(g.attributes.color.array, o * 3);
      if (wave && g.attributes.sway) wave.set(g.attributes.sway.array, o);
      const count = g.attributes.position.count;
      if (m) moved(p, m.elements, pos, o * 3);
      else pos.set(p, o * 3);
      if (lit) this.#shine(pos, nor, lamp, o * 3, (o + count) * 3, cells, g.userData.upright, sway ? 0.7 : 0.12);
      o += count;
    }
    const out = new THREE.BufferGeometry();
    const set = (name, array, size) => array && out.setAttribute(name, new THREE.BufferAttribute(array, size));
    set('position', pos, 3);
    set('color', col, 3);
    set('normal', nor, 3);
    set('lamp', lamp, 3);
    set('sway', wave, 1);
    out.computeBoundingSphere();
    return out;
  }

  #mesh(geometry, material, { cast = false, receive = false } = {}) {
    const mesh = new THREE.Mesh(geometry, material);
    if (cast) castStill(mesh);
    mesh.receiveShadow = receive;
    mesh.matrixAutoUpdate = false;
    this.object.add(mesh);
    return mesh;
  }

  /** Flames that lick by themselves in the shader: an outer and an inner one for each. */
  #flames() {
    if (!this.flames.length) return;
    const geo = octa(1);
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.time;
      sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        float at = uTime * 9. + instanceMatrix[3].x * 5. + instanceMatrix[3].z * 3.;
        float lick = sin(at) * .12 + sin(at * 1.75) * .08;
        transformed.y = (transformed.y + .85) * (1. + lick);
        transformed.xz += vec2(lick, -lick * .7) * (transformed.y * .35);`);
    };
    const mesh = new THREE.InstancedMesh(geo, mat, this.flames.length * 2);
    const m = new THREE.Matrix4();
    this.flames.forEach((f, i) => {
      for (const k of [0, 1]) {
        const w = f.size * (k ? 0.2 : 0.34);
        mesh.setMatrixAt(i * 2 + k, m.makeScale(w, f.size * (k ? 0.26 : 0.46), w).setPosition(...f.p));
        mesh.setColorAt(i * 2 + k, k ? linear('#ffd9a0').multiplyScalar(2.2) : linear('#ff8f3c').multiplyScalar(1.7));
      }
    });
    mesh.computeBoundingSphere();
    this.object.add(mesh);
  }

  /** Soft glow in the air around lamps and fires: one card each, turned to the camera. */
  #halos() {
    const n = this.halos.length;
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2));
    geo.instanceCount = n;
    const at = new Float32Array(n * 4);
    const tint = new Float32Array(n * 3);
    this.halos.forEach((h, i) => {
      at.set([...h.at, h.size], i * 4);
      tint.set([h.c.r, h.c.g, h.c.b], i * 3);
    });
    geo.setAttribute('spot', new THREE.InstancedBufferAttribute(at, 4));
    geo.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uDot: { value: softDot() }, uTime: this.time, glowGain: { value: 1 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 spot; attribute vec3 tint; uniform float uTime; varying vec2 vUv2; varying vec3 vTint;
        void main(){
          vec4 mv = modelViewMatrix * vec4(spot.xyz, 1.);
          float far = -mv.z;
          mv.xyz *= 1. - min(.5, spot.w * .5 / max(far, .1));
          mv.xy += position.xy * spot.w * (1. + sin(uTime * 2.1 + spot.x * 3. + spot.z) * .03);
          vUv2 = uv;
          vTint = tint * smoothstep(.4 + spot.w * .5, 1.5 + spot.w * 1.7, far) * (1. - smoothstep(60., 260., far) * .6);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: 'uniform sampler2D uDot; uniform float glowGain; varying vec2 vUv2; varying vec3 vTint; void main(){ float a = texture2D(uDot, vUv2).a; gl_FragColor = vec4(vTint * glowGain * a * a, 1.); }',
    });
    // The direct phone renderer has no screen-space bloom. Give each
    // lantern a local soft falloff in the existing instanced pass.
    const mesh = new THREE.Mesh(geo, mat);
    mesh.onBeforeRender = renderer => { mat.uniforms.glowGain.value = renderer.getRenderTarget() ? 1 : 1.9; };
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    this.object.add(mesh);
  }

  finish() {
    const ground = masonry(bakedMaterial(this.time, this.daylight), null, false, true);
    const stone = masonry(bakedMaterial(this.time, this.daylight, { fade: [0.8, 2.2], hero: this.hero }), null, true);
    const cloth = bakedMaterial(this.time, this.daylight, { sway: true, fade: [2, 5], hero: this.hero, roughness: 0.95, side: THREE.DoubleSide });
    const light = glassMaterial([0.8, 2.2]);
    if (this.floor.length) this.#mesh(this.#fuse(this.floor), ground, { receive: true });
    for (const [key, list] of this.solid) {
      const mesh = this.#mesh(clad(this.#fuse(list),list), stone, { cast: key !== 'far', receive: key !== 'far' });
      mesh.name = 'Lastlight '+key;
    }
    for (const [, list] of this.soft) this.#mesh(this.#fuse(list, { sway: true }), cloth, { cast: true, receive: true });
    for (const [, list] of this.glow) this.#mesh(this.#fuse(list, { lit: false }), light);
    this.#flames();
    this.#halos();
    this.solid = this.glow = this.soft = this.floor = this.cells = null;
    return this.object;
  }
}

/** Let a mesh throw its shadow into the still map, which is drawn once. */
export function castStill(mesh) {
  mesh.castShadow = true;
  mesh.layers.enable(STILL_SHADOW);
}
