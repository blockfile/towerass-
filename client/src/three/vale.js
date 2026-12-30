import * as THREE from 'three';
import { surface } from './surfaces.js';
import { smoothstep } from './kit.js';

const TAU = 2*Math.PI;
const sat = x => Math.min(1,Math.max(0,x));

// A continuous escarpment outside the walkable valley. The north face
// recedes around the Tower. Every tier keeps the same angular seams.
export function escarpment(a, t) {
  const dx = Math.sin(a), dz = -Math.cos(a);
  const hollow = smoothstep(-dz,.85,.999);
  const ribs = Math.sin(38*a+Math.sin(11*a)*1.7)+.48*Math.cos(79*a)+.24*Math.sin(113*a);
  const peaks = Math.sin(5*a+Math.sin(2*a))*.44+Math.cos(a*9)*.34+Math.sin(a*17)*.22;
  const high = 38+19*peaks+3*ribs+6*Math.sin(a*3.5)**2;
  const bay = 46*smoothstep(-dx,.58,.96);
  const radius = bay + 66/(dx**6+dz**6)**(1/6)+34*hollow + 6*Math.sin(7*a)
    + 17*t + 2.8*ribs + Math.sin(t*14+a*9)*1.55 + 1.1*Math.sin(73*a+5*t)
    + (3+3*Math.sin(a*11))*smoothstep(t,.51,.57)+6*smoothstep(t,.89,.96)
    + 3.3*Math.sin(a*26+Math.sin(a*17)+t*1.8)+.8*Math.cos(a*72-t*12.);
  return [dx*radius,-6+high*t,74+dz*radius];
}

function rock() {
  const mat = new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const maps = {...surface(mat,'stone'),...surface(mat,'grass')};
  mat.customProgramCacheKey = ()=>'vale limestone';
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms,maps);
    sh.vertexShader = 'varying vec3 ridgeP, ridgeN;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nridgeP=position; ridgeN=normal;');
    sh.fragmentShader = `varying vec3 ridgeP, ridgeN;
      uniform sampler2D stoneTex, grassTex;
      uniform float stoneReady, grassReady;
    `+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 n=normalize(ridgeN);
      vec2 uv=vec2(atan(ridgeP.x,74.-ridgeP.z)*8.91268,ridgeP.y*.045);
      float cuts=(texture2D(stoneTex,uv).g-.46)*stoneReady;
      cuts+=.68*(texture2D(stoneTex,uv*vec2(.39,.54)+.31).g-.48)*stoneReady;
      float soil=(texture2D(grassTex,ridgeP.xz*.072+ridgeP.y*.04).r-.39)*grassReady;
      float strata=.048*sin(uv.y*34.+soil*1.7+uv.x);
      float moss=smoothstep(.52,.95,n.y+soil*.85+cuts*.54+strata+.13*sin(uv.x*4.));
      vec3 pigment=mix(vec3(.78,.72,.59),vec3(.19,.39,.083),moss);
      float sunlight=dot(n,vec3(-.66,.67,.34));
      float k=smoothstep(-.05,1.,sunlight);
      vec3 irradiance=mix(vec3(.29,.39,.43),vec3(1.13,1.06,.91),k);
      diffuseColor.rgb *= pigment*irradiance*clamp(1.+cuts*1.77+soil*.38+strata,.39,1.53);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.41,.56,.59),.18*(1.-smoothstep(2.,38.,ridgeP.y)));
    `);
  };
  return mat;
}

// Water follows the contour of the ledges and separates into fine, moving
// ribbons at the lip. Both streams share the same material and clock.
function cascade(a, time) {
  const g = new THREE.PlaneGeometry(1,1,8,38);
  const {position:p,uv} = g.attributes;
  for (let i=0;i<p.count;i++) {
    const v = uv.getY(i);
    const angle = a+(uv.getX(i)-.5)*(.062+.017*(1-v));
    const [x,y,z] = escarpment(angle,v*.99);
    const spray = .55+1.2*Math.sin(Math.PI*v)**2;
    p.setXYZ(i,x-spray*Math.sin(angle),y+.17,z+spray*Math.cos(angle));
  }
  g.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({color:'#b6f8fb',transparent:true,depthWrite:false,side:THREE.DoubleSide});
  mat.forceSinglePass=true;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime=time;
    sh.vertexShader='varying vec2 river;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriver=uv;');
    sh.fragmentShader='uniform float uTime; varying vec2 river;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      float slip=river.y*66.+uTime*5.;
      float foam=sin(slip+sin(river.x*34.)*3.)*.13 +.12*sin(river.x*80.+slip*.27);
      diffuseColor.rgb*=.86+foam;
      diffuseColor.a=(.67+foam)*smoothstep(.0,.22,min(river.x,1.-river.x));
    `);
  };
  return new THREE.Mesh(g,mat);
}

export function valley(parent,time) {
  const rings = [0,.16,.3,.44,.504,.535,.57,.61,.74,.85,.89,.92,.96,1,1.03];
  const positions=[], colors=[], index=[];
  const steps=384;
  // Carry the back of the cliffs down into the distant mountain range.
  // From the Tower the old open rim showed the sky beneath the valley.
  const rim = rings.length - 1;
  const slopes = 6;
  for (let j=0; j<=rim+slopes; j++) for (let i=0; i<steps; i++) {
    const a = i/steps*TAU, t = rings[Math.min(j,rim)];
    const p = escarpment(a,t);
    if (j>=rim) {
      const f = (j-rim)/slopes;
      const run = 280*f**1.55;
      p[0] = p[0]*1.18 + run*Math.sin(a);
      p[2] = 74+(p[2]-74)*1.18 - run*Math.cos(a);
      const fold = 18*Math.sin(12*a+12*f) + 9*Math.cos(23*a-19*f) + 4*Math.sin(53*a+17*f);
      const hills = 19 + fold + 9*Math.sin(7*a-6*f);
      p[1] = (p[1]-3)*(1-sat(4*f)) + hills*sat(4*f) - 30*f**2;
    }
    positions.push(...p);
    const light = .54+.39*sat(t*1.53)+.09*Math.sin(53*a)-.17*Math.cos(21*a+t*.3)**8;
    colors.push(light,light,light);
    if (!j) continue;
    const a0=(j-1)*steps+i, b0=(j-1)*steps+(i+1)%steps;
    index.push(a0,b0,a0+steps,b0,b0+steps,a0+steps);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(index);
  g.computeVertexNormals();
  const ridge = new THREE.Mesh(g,rock());
  ridge.name='Lastlight cliffs';
  const water = [cascade(-.76,time),cascade(-1.56,time),cascade(1.39,time),cascade(2.87,time)];
  parent.add(ridge,...water);
  return ({day,night})=>{
    ridge.material.color.setRGB(.75+.25*day-.59*night,.68+.32*day-.45*night,.75+.25*day-.36*night);
    for (const m of water) m.material.color.setScalar(.83+.26*day-.53*night);
  };
}
