import * as THREE from 'three';
import { seeded } from './kit.js';

// One instanced sheet for every wick and brazier. Work in camera space
// so a flame reads from both the door and the overhead combat view.
export function votives(site, lights, compact, tint, lanterns = false) {
  if (!lights.length) return;
  const hue = { value: new THREE.Color(tint ?? '#ff8430') };
  const shapes = { value: lanterns ? 1 : 0 };
  const clock = { value:0 };
  const flame = new THREE.ShaderMaterial({
    uniforms:{ clock, hue, shapes },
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
      uniform float clock, shapes;
      uniform vec3 hue;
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
        vec3 c = hue*halo*halo*pulse*.67
          + hue*1.2*fire + mix(hue,vec3(1.6,1.4,1.),.6)*core;
        if (shapes>.5) {
          float ray = abs(wick.x)*2. + abs(wick.y)*.54;
          c = hue*(.44*halo*halo + .78*(1.-smoothstep(.04,.27,ray)))*pulse;
        }
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2,3.2),flame,lights.length);
  const m = new THREE.Matrix4();
  const sparks = [], roots = [], random = seeded(308);
  lights.forEach(([x,y,z,r],i)=>{
    m.makeScale(r,1+i*.738,1).setPosition(x,lanterns ? y : y+r*.42,z);
    mesh.setMatrixAt(i,m);
    if (r>.5) for (let j=0;j<(compact ? 5 : 14);j++) {
      roots.push(y);
      sparks.push(x+random()*.66-.33,y+random()*2.6,z+random()*.66-.33);
    }
  });
  mesh.frustumCulled=false;
  site.add(mesh);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(sparks,3));
  if (!sparks.length) return;
  g.setAttribute('root',new THREE.Float32BufferAttribute(roots,1));
  const embers = new THREE.Points(g,new THREE.ShaderMaterial({
    uniforms:{ clock,hue },transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float clock;
      attribute float root;
      varying float fade;
      void main(){
        vec3 p=position;
        float f=fract(p.y*.47+clock*(.32+.09*sin(p.x*9.)));
        p.y=root+.28+2.86*f;
        p.xz+=vec2(.25*sin(f*5.+p.z),.12*cos(p.x+f*7.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        fade=(1.-f)*smoothstep(.0,.12,f);
        gl_PointSize=1.+fade*2.7;
      }`,
    fragmentShader:`
      uniform vec3 hue;
      varying float fade;
      void main(){
        gl_FragColor=vec4(mix(hue,vec3(1.),.21),fade*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));
      }`,
  }));
  site.add(embers);
  site.tick(t=>{clock.value=t;});
}
