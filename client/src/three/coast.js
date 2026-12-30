import * as THREE from 'three';
import { TREES } from '@ascension/shared';
import { Prop, TAU, shade } from './arenaKit.js';
import { bake, box, cyl, ico, plate, rough, solidMaterial } from './kit.js';
import { curve, limb, taperRadii } from './sky.js';
import { bank } from './townGround.js';
import { cottage } from './hamlet.js';
import { surface } from './surfaces.js';

const oak = '#633b28', clay = '#b04d2a', canvas = '#fff5cc';
const moorings = [[-62,79,.53],[-80,101,-.55]];
const islets = [[-86,58,7],[-93,64,4],[-104,99,8],[-72,112,5],[-62,40,4]];
const mills = [[-33,12,.48,1.2],[62,93,-1.9,1],[-34,136,2.8,.93]];

function mill() {
  const p = new Prop();
  p.add(cyl(2.25,3.15,14.5,24), '#ffe7bc', {p:[0,5,0],finish:'plaster'});
  p.add(cyl(.28,3.15,3.8,24),clay,{p:[0,14,0],finish:'slate'});
  for (const [r,y] of [[2.96,1.3],[2.81,5.8],[2.45,11.7],[3.2,12.1]]) {
    p.add(cyl(r,r+.05,.22,24),oak,{p:[0,y,0],finish:'timber'});
  }
  p.add(cyl(.06,.24,1.5,10),oak,{p:[0,16.3,0]});
  for (let j=0;j<8;j++) for (const y of [3.5,8.4]) {
    const a=TAU*(j+(y>5?.45:0))/8, r=2.94-y*.059;
    const x=Math.sin(a),z=Math.cos(a);
    p.add(box(.65,1.34,.16),'#302931',{p:[x*r,y,z*r],r:[0,a,0]});
    p.add(box(.95,.14,.37),oak,{p:[x*r,y-.67,z*r],r:[0,a,0]});
    p.add(box(.086,1.34,.26),'#dfa063',{p:[x*r,y,z*r],r:[0,a,0]});
  }
  return p;
}

function sails() {
  const p = new Prop().add(cyl(.46,.46,1.8,12),oak,{p:[0,0,-.53],r:[Math.PI/2,0,0]});
  for (let i=0;i<4;i++) {
    const blade=new Prop();
    blade.add(box(.17,8.3,.18),oak,{p:[0,4,0]});
    blade.add(plate([[0,1.85],[.94,2.6],[1.64,7.94],[.03,7.76]],.075),canvas);
    blade.add(plate([[0,7.28],[1.57,7.48],[1.61,7.75],[0,7.55]],.096),clay);
    for (let j=0;j<6;j++) {
      const span=1.25+.115*j;
      blade.add(box(span,.074,.12),'#bf8c55',{p:[span*.45,2.52+1.06*j,.02],r:[0,0,.115]});
    }
    p.merge(blade,{rz:TAU*i/4});
  }
  return bake(p.solid);
}

// Serrated fronds share one wind mesh per batch with the other foliage.
function palm(k) {
  const p = new Prop();
  const spine = curve([[0,-.55,0],[.5,2,.3],[1.1,4,.4],[1,6.4,0]],10);
  p.add(limb(spine,taperRadii(10,.39,.165,.6),{seg:9,knots:.1,seed:k,twist:.35}), '#946039',{ao:.36});
  for (let i=0; i<4; i++) p.add(ico(.24,1),'#9f6c28',{p:[1+Math.sin(i*1.57)*.25,6.13,Math.cos(i*1.57)*.24]});
  const pos=[], hue=[], sway=[];
  for (let i=0; i<13; i++) {
    const a=i*2.4, c=Math.cos(a), s=Math.sin(a);
    const high=i%3, length=4.7-.61*high;
    const leaf=shade(['#418637','#72a437','#9fb837'][high],.88+.14*Math.sin(i));
    const point=(t,side) => {
      const u=length*t, w=side*.73*Math.sin(Math.PI*t)**.63;
      const h=6.4+(.3+.82*high)*t+1.61*Math.sin(t*3.54)-1.37*t*t;
      pos.push(1+u*c-w*s,h-Math.abs(w)*.57,u*s+w*c);
      const b=.53+t*.53+side*.11;
      hue.push(leaf.r*b,leaf.g*b,leaf.b*b);
      sway.push(t*t*1.2);
    };
    for (let j=0; j<13; j++) for (const d of [-1,1]) {
      const u=j/13, v=(j+1)/13;
      point(u,0); point(Math.min(1,u+.058),d); point(v,0);
      point(Math.min(1,u+.058),d); point(Math.min(1,v+.05),d*.88); point(v,0);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(hue,3));
  g.setAttribute('sway',new THREE.Float32BufferAttribute(sway,1));
  p.cloth.push(g);
  return p;
}

export function settle(yard) {
  const roofs = [clay,'#be7042','#ca5839'];
  for (const [x,z,ry,k] of mills) yard.put(mill(),{at:[x,bank(x,z),z],ry,k});
  for (const [x,z] of [[-22,13],[-45,15],[21,14],[30,12],[56,34],[61,57],[62,76],
    [59,103],[46,128],[27,137],[16,133],[-18,133],[-23,137]]) {
    const k=yard.range(.93,1.3);
    yard.put(cottage(yard,roofs,x,z,5.4*k,4.8*k,6.3*k,k),
      {at:[x,bank(x,z),z],ry:Math.atan2(-x,74-z)+yard.range(-.32,.32),part:'far'});
  }
  for (const t of TREES) if (t.kind==='palm') {
    yard.put(palm(t.z),{at:[t.x,0,t.z],ry:t.z*4,k:t.k});
  }
  // A drift of pale rocks marks the two bends of the sandy shoreline.
  for (let i=0; i<34; i++) {
    const z=yard.range(53,114);
    const r=yard.range(.19,.85);
    if (z>76 && z<95) continue;
    yard.put(new Prop().add(rough(ico(r,1),r*.16,i),'#c1b290',{ao:.38,s:[1,.7,1.1]}),
      {at:[-54-yard.range(.2,2.6),-.31,z]});
  }
  // A few islands break the horizon across the bay.
  for (const [x,z,r] of islets) {
    for (let i=0;i<6;i++) {
      const k=r*yard.range(.52,1);
      const at=[x+r*Math.sin(i*4),-1,z+r*Math.cos(i*4)];
      if (i===0 || i===3) yard.put(palm(i),{at:[at[0],k*.94,at[2]],ry:r+i,k:.55+.1*r});
      yard.put(new Prop().add(rough(ico(k,3),.29,i), '#a19e89',{s:[1.14,1.22,1.2],ao:.49,finish:'brick'})
        .add(rough(ico(k*.88,3),.11,i),'#89af4b',{s:[1.06,.52,1.15],p:[0,.89*k,0],ao:.18}),
        {at,part:'far'});
    }
  }
}

function sea(time) {
  const mat=new THREE.MeshBasicMaterial({color:0xffffff});
  const maps=surface(mat,'stone');
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,maps,{tide:time,
      skiffs:{value:moorings.map(([x,z,yaw])=>new THREE.Vector4(x,z,Math.sin(yaw),Math.cos(yaw)))},
      isles:{value:islets.map(p=>new THREE.Vector3(...p))},
    });
    sh.vertexShader='uniform float tide; varying vec2 shore;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      shore=position.xz+vec2(-112.,74.);
      transformed.y+=.062*sin(shore.x*1.61+sin(shore.y*.64)+tide*1.68);
    `);
    sh.fragmentShader=`varying vec2 shore;
      uniform sampler2D stoneTex;
      uniform float stoneReady,tide;
      uniform vec4 skiffs[${moorings.length}];
      uniform vec3 isles[${islets.length}];
    `+sh.fragmentShader.replace('#include <color_fragment>',`
      vec2 uv=shore*vec2(.088,.155);
      float ripples=texture2D(stoneTex,uv+vec2(.031,.015)*tide).r;
      float swirl=texture2D(stoneTex,uv.yx*.81-vec2(.05,.012)*tide).g;
      float crest=(ripples+swirl-.8)*stoneReady;
      float edge=-shore.x-55.35+.36*sin(tide+shore.y*.77)+crest;
      vec3 deep=vec3(.018,.22,.29), shallow=vec3(.096,.7,.56);
      vec3 lagoon=mix(shallow,deep,smoothstep(0.,26.,edge));
      float shoal=20.;
      for(int i=0;i<${islets.length};i++)
        shoal=min(shoal, length(shore-isles[i].xy)-isles[i].z*1.58);
      lagoon=mix(lagoon,vec3(.02,.12,.14),.67*(1.-smoothstep(-2.,2.8,shoal+crest)));
      float wave=sin(shore.x*3.1+sin(shore.y*1.56+tide)+8.*crest+tide*1.6);
      float glint=pow(max(0.,wave),12.)*smoothstep(.06,.42,crest);
      float foam=(1.-smoothstep(.08,.51,abs(edge+.16*sin(shore.y*4.))))*.84;
      foam+=.5*(1.-smoothstep(.05,.23,abs(edge-.97-crest)))*smoothstep(-.2,.28,crest);
      for(int i=0;i<${moorings.length};i++) {
        vec2 p=shore-skiffs[i].xy;
        vec2 axis=skiffs[i].zw;
        float hull=length(vec2(dot(p,axis)*.34,dot(p,vec2(axis.y,-axis.x))))+.22*crest;
        lagoon*=.43+.57*smoothstep(.82,2.,hull);
        foam+=.82*(1.-smoothstep(.025,.14,abs(hull-1.07)));
      }
      diffuseColor.rgb*=mix(lagoon*(.87+.79*crest),vec3(.91,1.,1.),clamp(foam+glint*.77,0.,1.));
    `);
  };
  const obj=new THREE.Mesh(new THREE.PlaneGeometry(118,176,70,48).rotateX(-Math.PI/2),mat);
  obj.position.set(-112,-.36,74);
  return obj;
}

function skiff() {
  const p=new Prop();
  p.add(cyl(1.1,.79,.71,12),oak,{s:[1,1,2.94],ao:.44});
  p.add(cyl(1.16,1.16,.18,12),'#db8d45',{s:[1,1,2.93],p:[0,.32,0]});
  p.add(cyl(.96,.96,.06,12),'#654336',{s:[1,1,2.86],p:[0,.42,0]});
  for (const s of [-1,1]) {
    p.add(cyl(.016,.016,6.8,4),oak,{p:[0,3.52,s*1.5],r:[-s*.447,0,0]});
    p.add(box(1.85,.1,.34),'#b47137',{p:[0,.52,s*.91]});
  }
  p.add(cyl(.05,.1,6.73,8),oak,{p:[0,3.6,0]});
  p.add(plate([[0,1.28],[2.65,1.01],[2.33,2.76],[.06,6.51]],.057),canvas,{r:[0,1.57,0]});
  p.add(plate([[.04,1.61],[2.59,1.37],[2.57,1.62],[.04,1.85]],.076),'#d58734',{r:[0,1.57,0]});
  p.add(plate([[-2.34,.99],[-.18,1.34],[-.18,5.21]],.057),'#c74b35',{r:[0,1.57,0]});
  p.add(plate([[0,6.3],[1.8,6.53],[0,6.93]],.069),'#ce3f26',{r:[0,1.57,0]});
  return bake(p.solid);
}

export function coast(parent,time) {
  const water=sea(time);
  const material=solidMaterial({metalness:0,roughness:.96});
  const blades=sails(), hull=skiff();
  const rotors=mills.map(([x,z,ry,k])=>{
    const rotor=new THREE.Mesh(blades,material);
    rotor.position.set(x+3*k*Math.sin(ry),bank(x,z)+k*10.8,z+3*k*Math.cos(ry));
    rotor.rotation.order='YXZ';
    rotor.rotation.y=ry;
    rotor.scale.setScalar(k);
    return rotor;
  });
  const boats=moorings.map(([x,z,yaw])=>{
    const boat=new THREE.Mesh(hull,material);
    boat.position.set(x,-.31,z);
    boat.rotation.y=yaw;
    return boat;
  });
  parent.add(water,...rotors,...boats);
  return ({day,night})=>{
    water.material.color.setRGB(.78+.22*day-.61*night,.71+.29*day-.46*night,.89+.11*day-.48*night);
    const t=time.value;
    rotors.forEach((rotor,i)=>{rotor.rotation.z=i*.8+t*(.28+.04*i);});
    boats.forEach((boat,i)=>{
      boat.rotation.z=.062*Math.sin(t*1.54+i);
      boat.position.y=-.3+.061*Math.sin(t*1.67+i*2);
    });
  };
}
