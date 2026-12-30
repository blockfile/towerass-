import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { bake, cyl, octa, part, plate, seeded, torus } from './kit.js';

// Three layers share a draw each, regardless of how many inlays are on the rim.
function makeBase(tint) {
  const stone = [], brass = [], light = [];
  const step = (parts, y, radius, lower, height, color) =>
    parts.push(part(cyl(radius,lower,height,56),color,{p:[0,y,0],vary:.03}));
  step(stone, -.17,.88,.9,.08,'#352938');
  step(brass,-.125,.935,.952,.035,'#e6a75b');
  step(stone, -.076,.892,.915,.076,'#242437');
  step(brass,-.035,.876,.903,.026,'#ffda86');
  step(stone, -.014,.855,.877,.027,'#444262');
  const circle = (list, radius, width, color, y) =>
    list.push(part(torus(radius,width,56),color,{p:[0,y,0], r:[Math.PI/2,0,0]}));
  circle(brass,.71,.009,'#e7ba75',.003);
  circle(light,.67,.005,tint,.004);
  circle(light,.899,.008,tint,-.061);
  for (let i=0; i<32; i++) {
    const a = i*Math.PI/16;
    const major = !(i%4);
    const size = major ? .053 : .017;
    const rune = plate([[-size,0],[0,size*1.44],[size,0],[0,-size*1.44]],.007)
      .rotateX(-Math.PI/2).translate(0,.004,.78).rotateY(a);
    brass.push(part(rune,'#e6b266'));
    if(!major) continue;
    const at = (shape, r) => shape.translate(0,-.097,r).rotateY(a);
    brass.push(part(at(octa(.102).scale(1,.94,.47),.91),'#f6c77f'));
    light.push(part(at(octa(.061).scale(.8,.94,.36),.94),tint));
  }
  return [stone,brass,light].map(bake);
}

export function StarDais({ tint }) {
  const geometry = useMemo(()=>makeBase(tint),[tint]);
  useEffect(()=>()=>geometry.forEach(g=>g.dispose()),[geometry]);
  return <>
    <mesh geometry={geometry[0]} receiveShadow><meshStandardMaterial vertexColors roughness={.74} /></mesh>
    <mesh geometry={geometry[1]}><meshStandardMaterial vertexColors roughness={.34} metalness={.42} /></mesh>
    <mesh geometry={geometry[2]}><meshBasicMaterial vertexColors toneMapped={false} /></mesh>
  </>;
}

export function Embers({ tint }) {
  const drift = useRef();
  const positions = useMemo(()=>{
    const rand = seeded(29);
    return Float32Array.from({length:144},(_,i)=> i%3===1 ? rand()*2.6 : (rand()-.5)*2.7);
  },[]);
  useFrame(({clock})=>{drift.current.material.uniforms.time.value = clock.elapsedTime;});
  const uniforms = useMemo(()=>({time:{value:0},tint:{value:new THREE.Color(tint)}}),[tint]);
  return <points ref={drift} frustumCulled={false}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[positions,3]} />
    </bufferGeometry>
    <shaderMaterial uniforms={uniforms} transparent depthWrite={false}
      vertexShader={`
        uniform float time;
        varying float strength;
        void main(){
          vec3 p = position;
          p.y = mod(p.y + time * (.18 + .06*p.z), 2.6);
          p.x += .13*sin(time*.81 + p.y + 3.*p.z);
          strength = sin(p.y * 1.208) * (.63+.37*cos(4.*time+p.x*10.));
          gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize = 2. + 5.*strength;
        }
      `}
      fragmentShader={`
        uniform vec3 tint;
        varying float strength;
        void main(){
          vec2 d=abs(gl_PointCoord-.5);
          float a=1.-smoothstep(.0,.5, d.x*1.45+d.y);
          gl_FragColor=vec4(mix(tint,vec3(1.,.94,.57),strength),a*strength);
        }
      `} />
  </points>;
}
