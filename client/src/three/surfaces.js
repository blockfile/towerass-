import * as THREE from 'three';

// Shared tile sets, released with the last material using each map. Scenery
// renders in its regional colours while the browser fetches the fine detail.
const assets = {
  trail: new URL('../assets/landscape/stony_dirt_path-Diffuse.webp',import.meta.url).href,
  trailNormal: new URL('../assets/landscape/stony_dirt_path-nor_gl.webp',import.meta.url).href,
  grass: new URL('../assets/landscape/grass_ground-Diffuse.webp',import.meta.url).href,
  stone: new URL('../assets/landscape/rock_face_03-Diffuse.webp',import.meta.url).href,
  stoneNormal: new URL('../assets/landscape/rock_face_03-nor_gl.webp',import.meta.url).href,
  bark: new URL('../assets/landscape/bark_brown_01-Diffuse.webp',import.meta.url).href,
};
const active = new Map();

export function surface(material, name) {
  let tile = active.get(name);
  if (!tile) {
    const ready = { value: 0 };
    // Read colour tiles as pigment values. The final colour comes from the
    // regional palette, which is already in linear lighting space.
    const texture = new THREE.TextureLoader().load(assets[name], () => { ready.value=1; });
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    tile = { refs:0, map:{ value:texture }, ready };
    active.set(name,tile);
  }
  tile.refs++;
  const release = () => {
    material.removeEventListener('dispose',release);
    if (--tile.refs === 0) {
      active.delete(name);
      tile.map.value.dispose();
    }
  };
  material.addEventListener('dispose', release);
  return { [name+'Tex']:tile.map, [name+'Ready']:tile.ready };
}

// Project a seamless stone grain onto the baked masonry. These meshes also
// contain vertical faces and vaulted ceilings, so horizontal UVs alone stretch.
export function masonry(material, focus = null) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  const maps = { ...surface(material,'stone'), ...surface(material,'stoneNormal') };
  material.customProgramCacheKey = () => key + ' masonry ' + !!focus;
  material.onBeforeCompile = (shader,renderer) => {
    previous.call(material,shader,renderer);
    Object.assign(shader.uniforms,maps);
    if (focus) shader.uniforms.viewer = focus;
    shader.vertexShader = 'varying vec3 stoneP;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nstoneP=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader = `varying vec3 stoneP;
      uniform sampler2D stoneTex;
      uniform float stoneReady;
      uniform sampler2D stoneNormalTex; uniform float stoneNormalReady;
      ${focus ? 'uniform vec3 viewer;' : ''}
    `+shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 faceN=normalize(cross(dFdx(stoneP),dFdy(stoneP)));
      vec3 weight=abs(faceN);
      bool cap = weight.y > max(weight.x,weight.z);
      bool front = weight.z > weight.x;
      vec2 slab = (cap ? stoneP.xz : front ? stoneP.xy : stoneP.zy)*.241;
      vec3 grit=texture2D(stoneTex,slab).rgb;
      float mask = stoneReady * (1.-smoothstep(30.,65.,length(cameraPosition-stoneP)));
      diffuseColor.rgb *= 1.+mask*clamp((grit.g-.49)*1.4,-.44,.37);
      ${focus ? `
        if (viewer.y > 0. && stoneP.y > .39) {
          vec3 ray=cameraPosition-viewer;
          vec3 v=stoneP-viewer;
          float depth=clamp(dot(ray,v)/max(.01,dot(ray,ray)),0.,1.);
          float off=length(v-ray*depth);
          float gate=smoothstep(.11,.33,depth)*(1.-smoothstep(.97,1.84,off));
          if(gate > fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard;
        }` : ''}
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec2 cut=texture2D(stoneNormalTex,slab).xy*2.-1.;
      vec3 chip=cap?vec3(cut.x,0.,cut.y):front?vec3(cut,0.):vec3(0.,cut.y,cut.x);
      normal=normalize(normal+mat3(viewMatrix)*chip*.31*stoneNormalReady*mask);`);
  };
  return material;
}
