import * as THREE from 'three';
import { seeded } from './kit.js';

// Light runs from gaps in the canopy to a wider pool on the ground. The
// view-space falloff keeps rays behind the hero and out of the overhead view.
export function sunbeams(parent, clock, anchors, color) {
  const geometry = new THREE.PlaneGeometry(1,1);
  const material = new THREE.ShaderMaterial({
    uniforms: { t: clock, tint: { value: new THREE.Color(color) } },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 strip;
      varying float amount;
      uniform float t;
      void main(){
        vec3 origin=instanceMatrix[3].xyz;
        float phase=origin.x*.72 + t*.48;
        float w=instanceMatrix[0].x;
        vec3 pos=origin+vec3(-.69,1.,-.84)*uv.y*11.;
        pos.xz+=vec2(.18,.12)*sin(phase)*uv.y;
        vec4 v=modelViewMatrix*vec4(pos,1.);
        v.x+=position.x*w*(1.-.58*uv.y);
        strip=uv;
        amount=smoothstep(5.,10.,-v.z)*(1.-smoothstep(18.,41.,-v.z))
          *(.78+.22*sin(phase))*(1.-smoothstep(5.,14.,cameraPosition.y));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec2 strip;
      varying float amount;
      uniform vec3 tint;
      void main(){
        float x=strip.x;
        float soft=sin(x*3.14159);
        float beam=soft*soft*(.51+.49*pow(abs(sin(x*8.5)),12.));
        float ramp=smoothstep(.0,.17,strip.y)*(1.-smoothstep(.44,1.,strip.y));
        gl_FragColor=vec4(tint,.124*beam*ramp*amount);
      }`,
  });
  const mesh = new THREE.InstancedMesh(geometry,material,anchors.length);
  const matrix = new THREE.Matrix4();
  anchors.forEach(([x,z,w],i) => mesh.setMatrixAt(i,matrix.makeScale(w,1,1).setPosition(x,-.16,z)));
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}

// Outside the collision boundary, rings of rolling terrain slope down into a
// moving cloud bank. Keep the original landmarks and floor-specific silhouettes.
export function highlands(s, id, region, edge, extent = 55) {
  const rng = seeded(290*id+70);
  const n = Math.ceil(extent*1.25);
  const g = new THREE.PlaneGeometry(extent*2,extent*2,n,n).rotateX(-Math.PI/2);
  const pos = g.attributes.position;
  const shade = s.background.clone().multiplyScalar(.38);
  const peak = s.background.clone().lerp(new THREE.Color('#aea5c5'),.37);
  const colors = new Float32Array(pos.count*3);
  const summit = id === 100 || region === 'celestial';
  for (let k=0; k<pos.count; k++) {
    const x=pos.getX(k), z=pos.getZ(k), d=edge(x,z);
    const wave=Math.sin(.25*x+id+Math.cos(z*.36)) + Math.cos(.24*z-.16*x);
    const h=THREE.MathUtils.smoothstep(d,1,23);
    const y=-2.1 + h*(wave*5.1+rng()*2.45+1.7) - (summit ? 11 : 0);
    pos.setY(k,y);
    shade.clone().lerp(peak,.21+.32*h+.12*wave).toArray(colors,k*3);
  }
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  g.computeVertexNormals();
  const hills=s.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({ vertexColors:true })));
  hills.name='Beyond the arena';
  const clock={ value:0 };
  const mist = new THREE.MeshBasicMaterial({ color:s.background, transparent:true, depthWrite:false });
  mist.onBeforeCompile = shader => {
    shader.uniforms.timeBank=clock;
    shader.vertexShader='varying vec2 mistXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n mistXZ=position.xz;');
    shader.fragmentShader='varying vec2 mistXZ; uniform float timeBank;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>', `
      vec2 q=mistXZ*.34+timeBank*vec2(.076,.11);
      float w=.5+.26*sin(q.x+sin(q.y))+.19*cos(q.y*1.49+q.x*.7+sin(q.x*2.3));
      diffuseColor.a=.22+.58*w;
      diffuseColor.rgb*=.83+w*1.6;`);
  };
  const fog = s.add(new THREE.Mesh(new THREE.PlaneGeometry(extent*2,extent*2).rotateX(-Math.PI/2),mist));
  fog.position.y=summit ? -5.5 : -1.53;
  let rays;
  s.tick((t, camera) => {
    clock.value = t;
    const detail = camera?.userData?.detail ?? 0;
    if (rays) rays.count = [10, 5, 0][detail];
    fog.visible = detail < 2;
  });
  if (region !== 'span') {
    const beams = Array.from({length:10}, (_,i) => {
      const a=i*2.4+id;
      return [Math.sin(a)*13,Math.cos(a)*13,3+rng()*5];
    });
    rays = sunbeams(s.object,clock,beams,peak);
  }
}
