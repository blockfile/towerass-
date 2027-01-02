import * as THREE from 'three';
import { seeded } from './kit.js';

// One instanced sheet for every wick and brazier. Work in camera space
// so a flame reads from both the door and the overhead combat view.
export function votives(site, lights, compact) {
  const clock = { value:0 };
  const flame = new THREE.ShaderMaterial({
    uniforms:{ clock },
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`
      varying vec2 wick;
      varying float phase;
      void main() {
        vec4 anchor = modelViewMatrix * instanceMatrix[3];
        phase = instanceMatrix[1].y;
        anchor.xy += position.xy * instanceMatrix[0].x;
        gl_Position = projectionMatrix * anchor;
        wick = position.xy;
      }`,
    fragmentShader:`
      varying vec2 wick;
      varying float phase;
      uniform float clock;
      void main() {
        float t = phase + clock*6.1;
        float y = wick.y + .42;
        float bend = sin(8.*y-t)*.06 + sin(t*1.47)*.09;
        float x = wick.x-bend*clamp(y,0.,1.);
        float pulse = .95+.09*sin(1.57*t)+.07*cos(t);
        float dist = length(vec2(x*(3.65+y*2.),(y-.24)*1.93));
        float fire = 1.-smoothstep(.65,.94,dist/pulse);
        float core = 1.-smoothstep(.1,.68,dist);
        float halo = max(0.,1.-length(wick)*.64);
        vec3 c = vec3(1.,.23,.026)*halo*halo*pulse*.67
          + vec3(1.2,.28,.035)*fire + vec3(1.31,.94,.45)*core;
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2,3.2),flame,lights.length);
  const m = new THREE.Matrix4();
  const sparks = [], random = seeded(308);
  lights.forEach(([x,y,z,r],i)=>{
    m.makeScale(r,1+i*.738,1).setPosition(x,y+r*.42,z);
    mesh.setMatrixAt(i,m);
    if (r>.5) for (let j=0;j<(compact ? 5 : 14);j++) {
      sparks.push(x+random()*.66-.33,y+random()*2.6,z+random()*.66-.33);
    }
  });
  mesh.frustumCulled=false;
  site.add(mesh);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(sparks,3));
  const embers = new THREE.Points(g,new THREE.ShaderMaterial({
    uniforms:{ clock },transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float clock;
      varying float fade;
      void main(){
        vec3 p=position;
        float f=fract(p.y*.47+clock*(.32+.09*sin(p.x*9.)));
        p.y=1.76+3.2*f;
        p.xz+=vec2(.25*sin(f*5.+p.z),.12*cos(p.x+f*7.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        fade=(1.-f)*smoothstep(.0,.12,f);
        gl_PointSize=1.+fade*2.7;
      }`,
    fragmentShader:`
      varying float fade;
      void main(){
        gl_FragColor=vec4(1.,.45,.07,fade*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));
      }`,
  }));
  site.add(embers);
  site.tick(t=>{clock.value=t;});
}
