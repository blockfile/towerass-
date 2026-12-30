import { sceneryDistance } from '../lib/frameRate.js';
import * as THREE from 'three';
import { coverage, surface } from './surfaces.js';
import { seeded } from './kit.js';

const tau = Math.PI * 2;
const tint = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);

// One indexed mesh per species, including bark, spreading roots, boughs and
// individual leaves. The last vertex attribute controls flexibility in wind.
class Shape {
  xyz = [];
  rgb = [];
  sway = [];
  faces = [];
  sprays = [];
  point(x, y, z, c, wind = 0) {
    this.xyz.push(x, y, z);
    this.rgb.push(c.r, c.g, c.b);
    this.sway.push(wind);
    return this.sway.length - 1;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, data, n] of [['position', this.xyz, 3], ['color', this.rgb, 3], ['flex', this.sway, 1]]) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
    }
    if (this.sprays.length) {
      const uv = new Float32Array(this.sway.length * 2).fill(-1);
      for (const start of this.sprays) uv.set([0,0, 1,0, 0,1, 1,1],start*2);
      g.setAttribute('uv', new THREE.BufferAttribute(uv,2));
    }
    g.setIndex(this.faces);
    return g;
  }
  // A bent blade or leaf, light catching along the middle crease.
  leaf(x, y, z, a, w, h, reach, color, wind) {
    const u = Math.sin(a), v = Math.cos(a);
    const i = this.point(x, y, z, tint(color, .51), wind * .1);
    for (const side of [-1, 1]) this.point(x + reach * .39 * u + side * w * v,
      y + h * .6, z + reach * .39 * v - side * w * u, tint(color, .9 + side * .23), wind * .47);
    this.point(x + reach * u, y + h, z + reach * v, tint(color, 1.4), wind);
    this.faces.push(i, i+1, i+2, i+1, i+2, i+3);
  }
  // Radial sprays stay attached to the crown as the camera orbits it.
  spray(x,y,z,angle,tilt,width,height,c) {
    const start = this.sway.length;
    this.sprays.push(start);
    const u = Math.sin(angle), w = Math.cos(angle);
    for (const i of [-1,1]) for (const j of [-1,1]) {
      const span = width*j, rise = i*height;
      const lift = rise*Math.sin(tilt) + j*.09;
      this.point(x+w*span+u*lift, y+rise*Math.cos(tilt), z-u*span+w*lift,
        tint(c,i===1 ? 1.29 : .76), i===1 ? .135 : .05);
    }
    this.faces.push(start,start+1,start+2,start+1,start+3,start+2);
  }
  branch(points, sides, color) {
    const axis = new THREE.Vector3(...points.at(-1)).sub(new THREE.Vector3(...points[0])).normalize();
    const u = new THREE.Vector3(0, 0, 1).cross(axis).normalize();
    const v = axis.clone().cross(u);
    points.forEach(([x, y, z, r], k) => {
      const first = this.sway.length;
      for (let i = 0; i < sides; i++) {
        const a = i * tau / sides;
        const b = Math.sin(a) * r, d = Math.cos(a) * r;
        const j = this.point(x + u.x*b + v.x*d, y + u.y*b + v.y*d, z + u.z*b + v.z*d,
          tint(color, (.81 + .29 * Math.sin(a) + .12 * Math.sin(i*5)) * Math.min(1.25, .69 + y * .29)));
        if (k) {
          const next = first + (i+1) % sides;
          this.faces.push(j, next, j-sides, next, j-sides, next-sides);
        }
      }
    });
  }
}

function crown(g, x, y, z, r, h, p, count) {
  // A softly scalloped crown under a spray of leaves. Shadow and sun colours
  // follow the volume of each spray, independent of individual leaf normals.
  const n = count > 12 ? 10 : count ? 8 : 6, rings = count > 12 ? 6 : count ? 4 : 3;
  const local = seeded(Math.floor((x+10)*81+(z+10)*231));
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, first = g.sway.length;
    for (let j = 0; j < n; j++) {
      const a = (j + .23 * (i % 2)) * tau / n;
      const w = Math.sin(t * Math.PI) * r * (.75 + local() * .39);
      const px = x + w * Math.sin(a), py = y - h * Math.cos(t * Math.PI), pz = z + w * Math.cos(a);
      const c = tint(p.shade).lerp(tint(p.leaf), t*t).multiplyScalar(.69 + local() * .42);
      const k = g.point(px, py, pz, c, .052);
      if (i) {
        const next = first + (j+1) % n;
        // Skip degenerate triangles at the two poles.
        if (i < rings) g.faces.push(k, next, k-n);
        if (i > 1) g.faces.push(next, k-n, next-n);
      }
    }
  }
  // Bands follow the curved canopy, keeping a broken contour even on
  // the distant model. No sorting or translucent planes between trees.
  const sprays = count ? count > 12 ? 38 : 19 : 6;
  for (let j = 0; j < sprays; j++) {
    const a = j*2.4+local()*.34, t = (j+.5)/sprays * 1.74 - .88;
    const w = Math.sqrt(1-t*t)*r*(.91+local()*.19);
    const c = tint(p.shade).lerp(tint(p.leaf), .44+.34*t).multiplyScalar(.93+local()*.48);
    const scale = count > 12 ? .48 : count ? .62 : .76;
    g.spray(x+Math.sin(a)*w,y+t*h,z+Math.cos(a)*w,a,(local()-.5)*.58-t,
      r*scale,h*scale*1.11,c);
  }
}

export function treeShape(p, seed, fine = true) {
  const g = new Shape(), rng = seeded(seed);
  const bend = rng()*.84;
  const bark = p.bark || '#684542';
  const distant = fine === null;
  g.branch([[0,-.45,0,1.08],[0,.38,0,.68],[-.15,1.9,.12,.49],[bend,3.8,0,.41],
    [bend-.2,5.6,-.31,.3],[.4,7.3,-.72,.16],[.24,9,0,.03]], distant ? 5 : fine ? 13 : 8, bark);
  for (let i = 0; !distant && i < 7; i++) {
    const a = i*tau/7, x = Math.sin(a), z = Math.cos(a);
    g.branch([[0,1.15,0,.37],[x*.62,.28,z*.62,.32],[x*1.6,-.16,z*1.6,.08]], fine ? 6 : 4, bark);
  }
  for (let i = 0; i < 8; i++) {
    const a = i*2.4 + seed, x = Math.sin(a), z = Math.cos(a);
    const r = (p.pine ? 2.3-i*.25 : 2.05+rng()*1.1) * (i === 7 ? .35 : 1);
    const stem = 3.48+i*.51, y = stem + 1.75 + rng() * .93;
    g.branch([[bend*(1-i*.11),stem,0,.25],[x*r*.53,stem+.74,z*r*.53,.19],
      [x*r*.9,y-.66,z*r*.9,.115],[x*r,y,z*r,.035]], distant ? 3 : fine ? 7 : 4, bark);
    crown(g, x*r, y, z*r, p.pine ? r*.6+.95 : 1.66+rng()*.82, p.pine ? 1.85 : .92+rng()*.62, p, fine ? 53 : distant ? 0 : 9);
  }
  const geometry = g.geometry();
  geometry.userData.largeTree = fine === true;
  geometry.userData.wood = fine !== null;
  return geometry;
}

export function meadowShape(p, kind, seed, light = false) {
  const g = new Shape(), rng = seeded(seed);
  if (kind === 'bush') {
    for (let i = 0; i < 3; i++) crown(g, Math.sin(i*2)*.5, .37+rng()*.19, Math.cos(i*2)*.46, .63, .58, p, light ? 6 : 31);
  } else {
    for (let i = 0; i < (light ? 11 : 27); i++) {
      const x = rng()-.5, z = rng()-.5, h = .13+rng()*.26;
      const c = tint(p.grass).lerp(tint(p.leaf), rng()*.65).multiplyScalar(.61+1.05*rng());
      g.leaf(x,-.045,z,rng()*tau,.018+rng()*.031,h,h*rng()*.84,c,.083);
      if (kind === 'flowers' && i % 4 === 0) {
        const y = h+.12;
        g.leaf(x,0,z,.3,.013,y,.02,p.grass,.064);
        const petal = rng() < .52 ? '#fff3ba' : p.bloom;
        for (let j = 0; j < 6; j++) g.leaf(x,y,z,j*tau/6,.038,.024+rng()*.052,.098,petal,.07);
      }
    }
  }
  return g.geometry();
}

// Share one padded view across the local vegetation layers. Refresh only
// after moving 40 cm, turning two degrees or changing the projection.
export function groveView() {
  const position = new THREE.Vector3(), rotation = new THREE.Quaternion();
  const projection = new THREE.Matrix4(), clip = new THREE.Matrix4();
  const view = { frustum:new THREE.Frustum(), revision:0 };
  return camera => {
    if (view.revision && position.distanceToSquared(camera.position) < .16 &&
        Math.abs(rotation.dot(camera.quaternion)) > .99985 && projection.equals(camera.projectionMatrix)) return view;
    camera.updateMatrixWorld();
    projection.copy(camera.projectionMatrix);
    position.copy(camera.position);
    rotation.copy(camera.quaternion);
    view.frustum.setFromProjectionMatrix(clip.multiplyMatrices(projection,camera.matrixWorldInverse));
    view.revision++;
    return view;
  };
}

// Keep one draw per species. Nearby records change when crossing a sector.
// Camera movement only changes which of those records are sent to the GPU.
export function groveLayer(parent, geometry, records, range, clock, focus, inner = 0) {
  if (!records.length) { geometry.dispose(); return () => {}; }
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true });
  const fans = geometry.attributes.uv ? surface(material, 'fan') : null;
  const bark = geometry.userData.wood ? surface(material,'bark') : null;
  const grain = geometry.userData.rock ? surface(material,'stone') : surface(material,'grass');
  material.customProgramCacheKey = () => 'grove-' + !!bark + !!geometry.userData.rock + !!fans + '-' + !!geometry.userData.floating;
  material.onBeforeCompile = (shader, renderer) => {
    Object.assign(shader.uniforms,grain);
    if (bark) Object.assign(shader.uniforms,bark);
    if (fans) Object.assign(shader.uniforms,fans);
    Object.assign(shader.uniforms, { groveTime: clock, heroXZ: focus });
    shader.vertexShader = 'attribute float flex; uniform float groveTime; varying vec3 grovePoint; varying float wood;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      vec3 here = (instanceMatrix * vec4(position,1.)).xyz;
      float wave = groveTime * 1.56 + dot(here.xz, vec2(.74,.42));
      float gust = .68 + .45*sin(dot(here.xz,vec2(.26,.18))-groveTime*1.32);
      transformed.xz += gust*flex * vec2(sin(wave)+.42*sin(2.3*wave),.54*cos(wave*.73));
      ${geometry.userData.floating ? 'transformed.y += .36*sin(groveTime*.77+instanceMatrix[3].x*.38);' : ''}
      grovePoint = here;
      wood = step(flex,.001);`);
    if (fans) shader.vertexShader = 'varying vec2 leafCoord;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nleafCoord=uv;');
    shader.fragmentShader = 'uniform vec2 heroXZ; varying vec3 grovePoint; varying float wood; uniform sampler2D barkTex, stoneTex, grassTex; uniform float barkReady, stoneReady, grassReady;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      vec2 axis = cameraPosition.xz - heroXZ;
      vec2 rel = grovePoint.xz - heroXZ;
      float t = clamp(dot(axis,rel) / max(.01,dot(axis,axis)),0.,1.);
      float high = smoothstep(5.,12.,cameraPosition.y);
      float clear = smoothstep(.95+high*4.,1.48+high*5.,length(rel-axis*t)) + 1. - smoothstep(.06,.28,t);
      if (grovePoint.y > 1.75 && high>.1) clear = min(clear,smoothstep(8.*high,11.*high,length(rel)));
      if (grovePoint.y > .55) { ${coverage(renderer, 'clear')} }
      ${bark ? `vec2 trunkUV = vec2(dot(grovePoint.xz,vec2(.53,.41)),grovePoint.y*.26);
      float detail = texture2D(barkTex,trunkUV).r;
      diffuseColor.rgb *= 1. + wood * barkReady * clamp((detail-.42)*1.98,-.57,.6);` : ''}
      vec2 detailUV = grovePoint.xz*.36+grovePoint.y*vec2(.16,.31);
      ${geometry.userData.rock ? `
        float fleck=texture2D(stoneTex,detailUV).g;
        diffuseColor.rgb *= 1. + stoneReady * clamp((fleck-.54)*2.3,-.6,.46);` : `
        float leaf=texture2D(grassTex,detailUV).g;
        diffuseColor.rgb *= 1. + (1.-wood)*grassReady*clamp((leaf-.37)*1.6,-.39,.33);`}
      float light = sin(dot(grovePoint.xz,vec2(.54,.62))+sin(grovePoint.z*1.23));
      diffuseColor.rgb *= vec3(.81,.86,.96) + vec3(.36,.28,.14)*light;
      diffuseColor.rgb *= .74 + .31*smoothstep(.05,1.54,grovePoint.y);`);
    if (fans) shader.fragmentShader = 'varying vec2 leafCoord; uniform sampler2D fanTex; uniform float fanReady;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
        if (leafCoord.x >= 0.) {
          vec2 fan=texture2D(fanTex,leafCoord).rg;
          float leafWidth = clamp(fwidth(fan.r), .035, .27);
          float leafMask = smoothstep(.41-leafWidth, .41+leafWidth, fan.r*fanReady);
          ${coverage(renderer, 'leafMask')}
          diffuseColor.rgb *= .53 + fan.g/max(.4,fan.r);
        }`);
  };
  const mesh = new THREE.InstancedMesh(geometry, material, records.length);
  mesh.castShadow = !!geometry.userData.largeTree;
  mesh.name = 'Wind garden';
  // A garden several storeys above the player need not animate in the GPU.
  mesh.frustumCulled = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(mesh);
  const tool = new THREE.Object3D(), sphere = new THREE.Sphere();
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const bounds = geometry.boundingSphere;
  const extent = bounds.radius + Math.hypot(bounds.center.x, bounds.center.z);
  const nearby = [], visible = [];
  let prevX, prevZ, revision, previousDetail;
  return (x, z, view, shadowsBaked = false, detail = 0) => {
    // Apply the same boundary to both models so the transition never
    // leaves a gap, including when the player is standing still.
    const reach = sceneryDistance(range, detail);
    const near = sceneryDistance(inner, detail);
    const cx = Math.round(x/6)*6, cz = Math.round(z/6)*6;
    // Keep off-camera casters for dynamic shadows. Town only needs them
    // until its static sunlight map has been drawn.
    const sight = mesh.castShadow && !shadowsBaked ? null : view;
    if (sight) mesh.frustumCulled = false;
    if (cx !== prevX || cz !== prevZ || detail !== previousDetail) {
      previousDetail = detail;
      prevX = cx;
      prevZ = cz;
      nearby.length = 0;
      for (const record of records) {
        const d2 = (record[0]-cx)**2 + (record[2]-cz)**2;
        if (d2 <= reach*reach && (!near || d2 > near*near)) nearby.push(record);
      }
    } else if (revision === sight?.revision) return;
    revision = sight?.revision;
    let count = 0, first = Infinity, last = -1;
    for (const record of nearby) {
      const [px,py,pz,r,yaw,sy = r] = record;
      if (sight) {
        sphere.center.set(px,py+bounds.center.y*sy,pz);
        // Overscan covers wind, the distance between refreshes and the
        // camera's offset from the hero, including the overhead view.
        sphere.radius = extent*Math.max(r,sy) + 1.4 + .045*(range+18);
        if (!sight.frustum.intersectsSphere(sphere)) continue;
      }
      const i = count++;
      if (visible[i] === record) continue;
      visible[i] = record;
      tool.position.set(px,py,pz);
      tool.rotation.y = yaw;
      tool.scale.set(r,sy,r);
      tool.updateMatrix();
      mesh.setMatrixAt(i,tool.matrix);
      first = Math.min(first,i);
      last = i;
    }
    visible.length = count;
    mesh.count = count;
    mesh.visible = count > 0;
    if (last < 0) return;
    // An offscreen mesh may still have a pending upload from a prior tick.
    // Keep its dirty span until Three consumes it, even if the camera turns.
    const pending = mesh.instanceMatrix.updateRanges[0];
    if (pending) {
      const end = Math.max(pending.start+pending.count,16*(last+1));
      pending.start = Math.min(pending.start,16*first);
      pending.count = end-pending.start;
    } else mesh.instanceMatrix.addUpdateRange(16*first,16*(last-first+1));
    mesh.instanceMatrix.needsUpdate = true;
    if (!sight) {
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius += .65;
    }
  };
}
