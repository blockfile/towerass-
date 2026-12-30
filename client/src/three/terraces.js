import { compactScene } from '../lib/graphics.js';
import * as THREE from 'three';
import { LAMP_POSTS, TREES } from '@ascension/shared';
import { groveLayer, groveView, meadowShape, treeShape } from './grove.js';
import { castStill } from './townYard.js';
import { sunbeams } from './atmosphere.js';
import { seeded } from './kit.js';

// Wind carries blossom from the gate down the full length of the avenue.
// Each petal is folded along its spine. All use one mesh and one clock.
function petals(parent, time, town) {
  const random = seeded(742), pos = [], tint = [], wind = [];
  const shades = ['#ffe0c8','#fff0b6','#ffb7ae','#ff8475','#fff4de'].map(c => new THREE.Color(c));
  const shape = [[-1,0,0],[0,.25,.55],[.82,0,0],
    [.82,0,0],[0,.25,-.55],[-1,0,0]];
  for (let i=0; i<(town ? 440 : 980); i++) {
    const span = town ? 46 : 66;
    const x = random() * span, z = town ? 31 + random()*89 : (random()-.5)*65;
    const h = town ? 0 : Math.floor(random()**2 * 25)*16;
    const size = (.045 + .066 * random()) * (town ? 1 : 1.85);
    const phase = random()*16;
    const color = shades[i % shades.length];
    for (const [a,b,c] of shape) {
      pos.push(a*size,b*size,c*size);
      wind.push(x,h,z,phase);
      tint.push(...color.toArray());
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tint,3));
  g.setAttribute('drift', new THREE.Float32BufferAttribute(wind,4));
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors:true });
  m.onBeforeCompile = shader => {
    shader.uniforms.clock = time;
    shader.uniforms.span = { value: town ? 46 : 66 };
    shader.vertexShader = 'uniform float clock,span; attribute vec4 drift;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      float t = clock + drift.w;
      float y = mod(16. - .86 * t - drift.w,16.);
      float x = mod(drift.x + t * 1.68,span)-span*.5;
      transformed *= smoothstep(0.,1.4,min(y,16.-y)) * (1.-smoothstep(.42,.5,abs(x)/span));
      transformed.yz = mat2(cos(3.*t),sin(3.*t),-sin(3.*t),cos(3.*t)) * transformed.yz;
      transformed.xy = mat2(cos(1.7*t),sin(1.7*t),-sin(1.7*t),cos(1.7*t)) * transformed.xy;
      transformed += vec3(x+.74*sin(t), drift.y+y+.22*sin(3.*t), drift.z+2.2*cos(t*.72));`);
  };
  const mesh = new THREE.Mesh(g,m);
  mesh.frustumCulled = false;
  parent.add(mesh);
}

const blossom = { shade:'#602f50', leaf:'#ffb8a4', grass:'#75a744', bloom:'#ffcd74', bark:'#61404a' };
const fern = { shade:'#0c4445', leaf:'#9fc944', grass:'#78b458', bloom:'#fff6d2' };

export function avenue(parent, time) {
  const focus = { value: new THREE.Vector2() }, random = seeded(628);
  const flowers = [], bushes = [];
  const stands = (kind) => TREES.filter(t => t.kind === kind)
    .map(t => [t.x,-.11,t.z,t.k*.93,random()*6.28]);
  for (const side of [-1, 1]) {
    for (let i=0; i<98; i++) {
      const z = 33 + random()*36;
      flowers.push([side*(5.55+random()*3.2),.035,z,.68+random()*.82,random()*6.28]);
    }
    for (const z of [35,48,56,62,68]) bushes.push([7.8*side,0,z,1.3,random()*6.28]);
  }
  for (const [x,z] of LAMP_POSTS) for (let j=0; j<5; j++) {
    const a = j*1.257;
    flowers.push([x+.42*Math.sin(a),.035,z+.42*Math.cos(a),.84+random()*.44,a]);
  }
  const lightModel = compactScene();
  const layers = [[treeShape(blossom,11,!lightModel),stands('blossom'),110],
    [treeShape({bark:'#72513a',shade:'#266445',leaf:'#abcd4e'},37,!lightModel),stands('round'),110],
    [meadowShape(fern,'flowers',19,lightModel),flowers,lightModel ? 23 : 45],
    [meadowShape(fern,'bush',24,lightModel),bushes,lightModel ? 42 : 62]]
    .map(([g,pts,distance]) => groveLayer(parent,g,pts,distance,time,focus));
  for (const obj of parent.children) if (obj.isInstancedMesh && obj.geometry.userData.wood) castStill(obj);
  const light = sunbeams(parent,time,[[-6,65,5.1],[4,72,7],[3,62,3.9],[-3,51,6.8],[4,38,4.4]],'#ffdda3');
  petals(parent,time,true);
  const visibility = lightModel ? groveView() : null;
  return (x,z,phase,camera,shadowsBaked) => {
    light.visible = phase.night < .08;
    focus.value.set(x,z);
    const view = visibility?.(camera);
    for (const show of layers) show(x,z,view,shadowsBaked,camera?.userData?.detail);
  };
}

export function terraces(parent, time, inTown, height) {
  const random = seeded(1291), focus = { value:new THREE.Vector2() };
  const lightModel = compactScene();
  const canopy = [], bushes = [], flowers = [];
  for (const side of [-1,1]) {
    for (const x of [12.8,15.4,18]) {
      const z = 32.4 - (x-12.8)*1.75;
      canopy.push([side*x,-.46,z,.8+random()*.64,random()*6]);
    }
    if (!inTown) for (let i=0; i<145; i++) {
      const z = 30 + random()*31, x = side*(4.2+random()*8.1);
      flowers.push([x,height(x,z)+.14,z,1.38+random(),random()*6]);
      if (i%9 === 0) bushes.push([x,height(x,z),z,1+random(),random()*6]);
    }
  }
  for (const [y,r] of [[20.4,20.6],[28.4,19.6],[36.6,18.9]]) {
    for (let i=0;i<(lightModel ? 30 : 56);i++) {
      const a = i * Math.PI / (lightModel ? 15 : 28);
      bushes.push([Math.sin(a)*r,y,Math.cos(a)*r,1.08+random()*.82,a,.88+random()]);
    }
  }
  groveLayer(parent,treeShape(blossom,7,!lightModel),canopy,70,time,focus)(0,0);
  groveLayer(parent,meadowShape(fern,'bush',15,lightModel),bushes,70,time,focus)(0,0);
  if (flowers.length) groveLayer(parent,meadowShape(fern,'flowers',29,lightModel),flowers,70,time,focus)(0,0);
  if (!inTown) petals(parent,time,false);
}
