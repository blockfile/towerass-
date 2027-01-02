import { floorStyle, blend } from './floorStyle.js';
import { landmarkShape } from './realmScenery.js';
import { compactScene } from '../lib/graphics.js';
import * as THREE from 'three';
import { seeded } from './kit.js';
import { surface } from './surfaces.js';
import { sunbeams } from './atmosphere.js';
import { skyDome } from './sky.js';
import { groveLayer, groveView, meadowShape, treeShape } from './grove.js';

const regions = {
  // horizon, sky, track, low grass, deep leaves, sunlit leaves, water, blossom, tree spacing
  entrance:  ['#f6e6bb','#62b8ed','#c8b591','#ac995f','#135c51','#badc51','#49bebe','#ff9671', 6.5],
  forest:    ['#d2f5df','#409ecd','#d5ae75','#71b743','#125354','#91d346','#229ca7','#b29aff', 5.6],
  wastes:    ['#ffbd85','#ac667e','#c6774f','#87332f','#79213d','#ff9140','#ec592b','#ffe464', 10],
  abyss:     ['#498aa3','#16295c','#799bb5','#205579','#142b59','#44dec8','#2476a3','#ff84e0', 9],
  frost:     ['#d5f4ff','#496cbe','#d5e9ff','#86bade','#294779','#befff8','#4b96b5','#6887ff', 7],
  kings:     ['#f3bd78','#9d4a72','#ae7d5d','#6e3f4a','#732031','#ffbe43','#268c94','#ff5144', 11],
  celestial: ['#ffe2ec','#9181ec','#eccba7','#9fbcd5','#8f4981','#ffaac0','#74cfe5','#ff8bb8', 10.5],
  unknown:   ['#6a5596','#190f45','#695a88','#3b285e','#292956','#c179fb','#6a58ac','#62f6ef', 11],
};

// The two stands flank the same road. Keep some native scenery on the
// skyline, then bring the guardian's landscape right up to the path.
export function biome(id, floor = 1) {
  const style = floorStyle(floor);
  const [haze,,sand,grass,shade,leaf,water,bloom,spacing] = regions[id];
  const native = regions[style.scenery];
  const meadow = style.scenery === 'forest' || id === 'forest' || id === 'entrance';
  const paved = ['stone','steps','avenue','flags','rails'].includes(style.road);
  const ground = blend(grass, native[3], .45);
  return {
    ...style, region:id, haze:blend(haze,style.horizon,.59),
    sand:blend(blend(sand,native[2],.39),style.light,.13),
    grass:blend(ground,style.cover,.39), shade:blend(shade,style.cover,.24),
    leaf:blend(leaf,style.lamp,.35), bloom:blend(bloom,style.lamp,.55),
    water:blend(water,style.pool,.85), spacing:Math.max(5.8,(spacing+native[8])*.5),
    meadow, paved,
  };
}

const ease = value => {
  const t = Math.max(0, Math.min(value, 1));
  return t*t*(3-2*t);
};

// Signed distance from the actual collision capsules drives both the colour
// boundary and the elevation. Leave the full walkable surface at foot height.
export function relief(x, z, d, seed, landform) {
  // Shared clearance for the road mesh, actors, foliage and waterline.
  if (d <= .35) return -.047;
  const ridge = Math.sin(.15*x + seed + Math.sin(.21*z)) + Math.cos(.156*z + .077*x);
  const rolling = Math.sin(x*.45 + z*.31) * Math.cos(z*.54 - seed);
  const bank = ease((d-.35)/3.9), far = ease((d-6)/20);
  const crest = 5 + 3*ridge + rolling;
  const soil = .64 + ridge*1.05 + rolling*.38;
  switch (landform) {
    case 'delta': return -.047 + bank*(.94*ridge-.64) + far*crest*.57;
    case 'flats': return -.047 + bank*(.37*ridge-.19) + far*crest*.42;
    case 'marsh': return -.047 + bank*(soil-.94) + far*crest*.68;
    case 'islands': return -.047 + bank*(1.77*ridge-1.93) + far*(crest-4);
    case 'caldera': return -.047 + bank*(soil-1.51) + ease((d-5)/9)*crest*1.33;
    case 'ridge': return -.047 + bank*(ridge-.24) + far*(crest-3)*1.85;
    case 'ravine': return -.047 + bank*(1.15+.54*ridge) + ease((d-3)/12)*(5+crest);
    case 'terrace': {
      const h = Math.max(0, d*.22+ridge*.48);
      return -.047 + bank*(.22*soil+1.49*(Math.floor(h)+ease((h%1-.55)/.45)));
    }
    default: return -.047 + soil*bank + far*crest;
  }
}

// Periodic value noise. A single small texture supplies both the fine speckle
// and the broad patches of light without fetching any per-floor image files.
function pigment(rng) {
  const n = 128, pixels = new Uint8Array(n*n);
  for (let i=0; i<pixels.length; i++) pixels[i] = rng()*256;
  const map = new THREE.DataTexture(pixels, n, n, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipMapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function earth(p, clock, rng) {
  const map = pigment(rng);
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.addEventListener('dispose', () => map.dispose());
  const maps = { ...surface(mat,'trail'), ...surface(mat,'grass'), ...surface(mat,'trailNormal') };
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,maps);
    shader.uniforms.courses={value:p.paved ? 1 : 0};
    shader.uniforms.fissure={value:p.property==='fire' ? new THREE.Color('#fc4811') :
      p.property==='shadow' ? new THREE.Color(p.lamp).multiplyScalar(.34) : new THREE.Color(0)};
    Object.assign(shader.uniforms, { wildTime: clock, pigment: { value: map },
      sand: { value: new THREE.Color(p.sand) }, meadow: { value: new THREE.Color(p.grass) } });
    shader.vertexShader = 'attribute float bank; varying vec3 groundP;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ngroundP=vec3(position.xz,bank);');
    shader.fragmentShader = `varying vec3 groundP;
      uniform sampler2D pigment, trailTex, grassTex, trailNormalTex;
      uniform float trailReady, grassReady, trailNormalReady;
      uniform vec3 sand, meadow, fissure;
      uniform float courses;
      uniform float wildTime;
      float grain(vec2 p) { return texture2D(pigment,p).r; }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
      vec2 q = groundP.xy;
      float brush = grain(q*.018)*.56 + grain(q*.062)*.31 + grain(q*.19)*.13;
      float edge = groundP.z + (brush-.5)*2.4;
      float grass = smoothstep(-1.24,.14,edge);
      float shadeMask = grain(q*.0034)*.54 + grain(q*.009)*.46;
      float shade = smoothstep(.32,.60,shadeMask*.78+.22*grain(q*.033 + vec2(wildTime*.0017,0.)));
      vec2 soilUV=q*.34+brush*.014;
      vec3 trailLayer=texture2D(trailTex,soilUV).rgb;
      vec3 lawn=texture2D(grassTex,q*.47).rgb;
      vec3 pathTint=sand*mix(vec3(1.),clamp(.18+1.52*trailLayer,.25,1.36),trailReady);
      vec3 fieldTint=meadow*mix(vec3(1.),.51+1.31*lawn,grassReady);
      if (courses>.5) {
        vec2 block=q*vec2(.69,1.18);
        block.x+=mod(floor(block.y),2.)*.5;
        vec2 cell=abs(fract(block)-.5);
        float mortar=smoothstep(.455,.494,max(cell.x,cell.y)+.027*(brush-.5));
        pathTint *= .9+.21*grain(floor(block)*.063)-mortar*.35;
      }
      vec3 bed = mix(pathTint,fieldTint,grass);
      float cracks=1.-smoothstep(.0,.034,abs(brush+.17*grain(q*.12)-.54));
      bed+=fissure*cracks*grass*.92;
      bed *= .63 + .58*brush + .27*grain(q*.42);
      bed *= mix(vec3(.34,.45,.63),vec3(1.03,1.01,.93),shade);
      bed *= 1. - .26*smoothstep(0.,4.,groundP.z);
      diffuseColor.rgb = bed;`).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec2 rough=texture2D(trailNormalTex,soilUV).xy*2.-1.;
      normal=normalize(normal + mat3(viewMatrix)*vec3(rough.x,0.,rough.y)*.58*trailNormalReady*(1.-.74*grass));`);
  };
  return mat;
}

function terrain(s, p, clock, gap, seed, bounds) {
  const [x0,x1,z0,z1] = bounds;
  const material = earth(p, clock, seeded(seed));
  const side = 36;
  for (let x=x0; x<x1; x+=side) for (let z=z0; z<z1; z+=side) {
    const g = new THREE.PlaneGeometry(side, side, side, side).rotateX(-Math.PI/2).translate(x+side/2,0,z+side/2);
    const pos = g.attributes.position, bank = new Float32Array(pos.count);
    for (let i=0; i<pos.count; i++) {
      const u = pos.getX(i), v = pos.getZ(i);
      bank[i] = gap(u,v);
      pos.setY(i,relief(u,v,bank[i],seed,p.landform));
    }
    g.computeVertexNormals();
    g.setAttribute('bank', new THREE.BufferAttribute(bank,1));
    const patch = s.add(new THREE.Mesh(g,material));
    patch.receiveShadow = true;
    patch.name = 'Living terrain';
  }
  const water = new THREE.MeshBasicMaterial({ color: p.water });
  water.onBeforeCompile = shader => {
    shader.uniforms.wildTime = clock;
    shader.vertexShader = 'varying vec2 lake;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nlake=position.xz;');
    shader.fragmentShader = 'varying vec2 lake; uniform float wildTime;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `
      float rip = sin(lake.x*3.+lake.y*18.+wildTime*2.+sin(lake.x*5.+wildTime))
        + cos(lake.y*27.-wildTime+sin(lake.x*3.));
      diffuseColor.rgb *= .86 + .13*rip + .12*sin(lake.y*3.+wildTime);
      diffuseColor.rgb += .67*smoothstep(1.72,2.,rip);`);
  };
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2)
    .translate((x1+x0)/2,-.48,(z1+z0)/2),water));
}

function stoneShape(p, rng) {
  const g = new THREE.SphereGeometry(1,9,6);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count*3);
  for (let i=0; i<pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = 1 + Math.sin(x*7+z*5)*.13 + .09*Math.cos(z*5+y*7);
    pos.setXYZ(i,x*k+y*.16,y*k,z*k);
    const c = new THREE.Color('#47414d').lerp(new THREE.Color(p.sand),.38 + y*.35);
    if (y > .3) c.lerp(new THREE.Color(p.grass), .42*y);
    c.multiplyScalar((.75 + y*.25 - x*.23 - z*.13)*(.94+rng()*.12)).toArray(colors,i*3);
  }
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  g.userData.rock = true;
  g.setAttribute('flex',new THREE.BufferAttribute(new Float32Array(pos.count),1));
  return g;
}

export function wildlands(s, lab, id, region, gap, bounds, landmarks, saver) {
  const p = biome(region,id), rng = seeded(id * 413 + 98);
  const [x0,x1,z0,z1] = bounds.map((v,i) => Math.floor(v) + (i%2 ? 52 : -52));
  const clock = { value: 0 }, focus = { value: new THREE.Vector2() };
  const threshold = id===1;
  if (threshold) Object.assign(p, {
    haze:'#506581', sky:'#131e3b', sand:'#586378', grass:'#435967', leaf:'#45635a',
    shade:'#142f39', water:'#18425b', bloom:'#ee9e53', light:'#ffd7ae',
  });
  const azimuth = id*2.4;
  const sun = [Math.sin(azimuth),.74,Math.cos(azimuth)];
  s.haze(p.haze, 9, saver ? 48 : 65);
  if (threshold) s.light({hemi:['#abc9fa','#4a475d',.8],key:['#ffe2bf',1.68,sun],rim:['#7db9ff',1.08,[4,7,-3]]});
  else {
    const night = ['shadow','ghost','undead','fire'].includes(p.property);
    const skyFill = blend('#a1bbdf',p.horizon,.29);
    const bounce = blend('#32324f',p.cover,.24);
    s.light({
      hemi:[skyFill,bounce,night ? .85 : 1.09],
      key:[p.light,night ? 1.92 : 2.15,sun],
      rim:[blend('#cedcff',p.lamp,.57),1.02,[5,7,9]],
    });
  }
  const key = s.object.children.find(o => o.isDirectionalLight && o.castShadow);
  const offset = key.position.clone();
  const sky = s.add(skyDome({ clouds: saver ? null : clock, radius: 115, zenith: p.sky, mid: p.sky, horizon: p.haze, glow: p.light, sun, glowPower: threshold ? .27 : .88 }));
  terrain(s,p,clock,gap,id,[x0,x1,z0,z1]);
  if (!saver && p.meadow) {
    const shafts = [];
    const light = seeded(id+833);
    for (const c of lab.legs[0]) {
      if (c.k !== 'lane') continue;
      for (let i=0; i<4; i++) {
        const t = (i+light())/4;
        shafts.push([c.ax+(c.bx-c.ax)*t+light()*6-2,c.az+(c.bz-c.az)*t+light()*5-2,1.8+light()*5.8]);
      }
    }
    sunbeams(s.object,clock,shafts,p.haze);
  }
  const bushes = [], trees = [[],[]], stones = [], flowers = [], grasses = [];
  const roots = new Set();
  const rootKey = (x,z) => Math.floor(x)*1024 + Math.floor(z);
  const grid = (step, margin, place) => {
    for (let i=x0+margin; i<x1-margin; i+=step) for (let j=z0+margin; j<z1-margin; j+=step) {
      const x = i+step*rng(), z = j+step*rng(), d = gap(x,z);
      if (d > 48 || (z < lab.stair.az && Math.abs(x-lab.stair.ax)<5)) continue;
      const y = relief(x,z,d,id,p.landform);
      if (y < -.54) continue;
      place(x,y,z,d,rng()*6.283);
    }
  };
  grid(p.spacing,0,(x,y,z,d,a) => {
    const forest=region==='forest' && p.scenery==='forest';
    if (d < (forest ? 1.96 : 3.6) || landmarks.some(([u,v]) => Math.abs(u-x)<4 && Math.abs(v-z)<4)) return;
    const r = Math.min(.6+rng()*.63,forest ? 1.3 : (d-.5)/3.5);
    trees[Number(rng()>.5)].push([x,y-.22,z,r,a,r*(.83+rng()*.48)]);
    for (let dx=-1; dx<=1; dx++) for (let dz=-1; dz<=1; dz++) roots.add(rootKey(x+dx,z+dz));
  });
  grid(2.27,26,(x,y,z,d,a) => {
    if (d < .49 || d > 20 || roots.has(rootKey(x,z))) return;
    if (rng() < .38) bushes.push([x,y-.17,z,.55+rng()*.92,a]);
    else if (rng() < .7) {
      const r = Math.min(d,.46+rng()**2*2.5);
      stones.push([x,y-.19,z,r,a,r*(.34+rng()*.77)]);
    }
  });
  grid(!p.meadow ? 1.29 : saver ? 1.05 : .69,41,(x,y,z,d,a) => {
    if (d < -.52) {
      if (d > -2.6 && rng() < .29) {
        const r = .036 + rng()**2*.149;
        stones.push([x,y,z,r,a,r*.31]);
      }
    } else if (p.meadow && d < 4.35 && y > -.31) {
      const r = (.52 + rng()*.86) * (.6 + .4 * ease(d+.5));
      (rng() < .085 ? flowers : grasses).push([x,y-.016,z,r,a]);
    }
  });
  const layer = (g,list,range,inner) => groveLayer(s.object,g,list,range,clock,focus,inner);
  const lightModel = saver || compactScene();
  const visibility = lightModel ? groveView() : null;
  const woodland = region==='forest' && p.scenery==='forest';
  const far = saver ? 46 : 59;
  const treeline = woodland ? (saver ? 12 : lightModel ? 17 : 26) : far;
  const layers = [
    ...trees.map((list,i) => {
      const family = i ? region : p.scenery;
      // Mixed stands use the cheaper tree geometry at distance.
      const model = landmarkShape({...p,region:family},id+i,!!i,lightModel);
      return layer(model,list,lightModel && family==='forest' && !woodland ? 29 : treeline);
    }),
    ...(woodland ? trees.map((list,i) => layer(treeShape(p,id+i,null),list,far,treeline)) : []),
    layer(p.meadow ? meadowShape(p,'bush',id,lightModel) : landmarkShape(p,id,false,true,true),
      bushes,lightModel ? 21 : 32),
    ...(p.meadow ? [
      layer(meadowShape(p,'grass',id,lightModel),grasses,lightModel ? 16 : 24),
      layer(meadowShape(p,'flowers',id,lightModel),flowers,lightModel ? 19 : 26),
    ] : []),
    layer(stoneShape(p,rng),stones,saver ? 24 : 38),
  ];
  s.tick(t => { clock.value = t; });
  return (me, camera) => {
    key.target.position.set(me.x,0,me.z);
    key.target.updateMatrixWorld();
    key.position.copy(offset).add(key.target.position);
    sky.position.copy(camera.position);
    focus.value.set(me.x,me.z);
    const view = visibility?.(camera);
    for (const show of layers) show(me.x,me.z,view,false,camera.userData?.detail);
  };
}
