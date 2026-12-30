import * as THREE from 'three';

// Use the multisample coverage mask for cutaways. A screen-space noise
// pattern crawls as the camera moves and becomes conspicuous on phones.
// Without multisampling use a clean cut so the hero is never obscured.
export function coverage(renderer, amount) {
  const target = renderer.getRenderTarget();
  const msaa = target ? target.samples > 1 : renderer.getContextAttributes().antialias;
  return msaa
    ? `if ((${amount}) <= 0.) discard; diffuseColor.a *= min(1., ${amount});`
    : `if ((${amount}) < .5) discard;`;
}

// Shared tile sets, released with the last material using each map. Scenery
// renders in its regional colours while the browser fetches the fine detail.
const assets = {
  fan: new URL('../assets/landscape/leaf-fan.png', import.meta.url).href,
  craft: new URL('../assets/landscape/craft.png', import.meta.url).href,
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

// Keep the surface choice when hundreds of props merge into a single draw.
// One byte per vertex, no extra material groups or per-building textures.
const finishes = { timber: 1, beam: 2, slate: 3, brick: 4, plaster: 5 };
export function clad(geometry, parts) {
  const channel = new Uint8Array(geometry.attributes.position.count);
  let offset = 0;
  for (const part of parts) {
    const g = part.g ?? part;
    const end = offset + g.attributes.position.count;
    const finish = finishes[g.userData.finish];
    if (finish) channel.fill(finish,offset,end);
    offset = end;
  }
  return geometry.setAttribute('finishKind',new THREE.BufferAttribute(channel,1));
}

// Project a seamless stone grain onto the baked masonry. These meshes also
// contain vertical faces and vaulted ceilings, so horizontal UVs alone stretch.
export function masonry(material, focus = null, structure = false, meadow = false) {
  if (focus) material.alphaToCoverage = true;
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  const maps = { ...surface(material,'stone'), ...surface(material,'stoneNormal') };
  if (structure) Object.assign(maps,surface(material,'craft'));
  if (meadow) Object.assign(maps,surface(material,'grass'));
  material.customProgramCacheKey = () => key + ' masonry ' + !!focus + ' ' + structure + ' ' + meadow;
  material.onBeforeCompile = (shader,renderer) => {
    previous.call(material,shader,renderer);
    Object.assign(shader.uniforms,maps);
    if (focus) shader.uniforms.viewer = focus;
    shader.vertexShader = 'varying vec3 stoneP;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nstoneP=(modelMatrix*vec4(position,1.)).xyz;');
    if (structure) shader.vertexShader = 'attribute float finishKind; varying float craftKind;\n'+shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ncraftKind=finishKind;');
    shader.fragmentShader = `varying vec3 stoneP;
      ${meadow ? 'uniform sampler2D grassTex; uniform float grassReady;' : ''}
      ${structure ? 'varying float craftKind; uniform sampler2D craftTex; uniform float craftReady;' : ''}
      uniform sampler2D stoneTex;
      uniform float stoneReady;
      uniform sampler2D stoneNormalTex; uniform float stoneNormalReady;
      ${focus ? 'uniform vec3 viewer;' : ''}
    `+shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      ${meadow ? `
        vec2 turf=texture2D(grassTex,stoneP.xz*.32).rg;
        float blade=(turf.g-.49)*grassReady;
        float field=smoothstep(-.12,.1,diffuseColor.g-diffuseColor.r+blade*.2);
        diffuseColor.rgb *= 1.+clamp(blade*1.3,-.37,.38)*field;
        diffuseColor.rgb *= mix(vec3(1.),vec3(.93,1.04,.89),field);
      ` : ''}
      vec3 faceN=normalize(cross(dFdx(stoneP),dFdy(stoneP)));
      vec3 weight=abs(faceN);
      bool cap = weight.y > max(weight.x,weight.z);
      bool front = weight.z > weight.x;
      vec2 slab = (cap ? stoneP.xz : front ? stoneP.xy : stoneP.zy)*.241;
      vec3 grit=texture2D(stoneTex,slab).rgb;
      float mask = stoneReady * (1.-smoothstep(30.,65.,length(cameraPosition-stoneP)));
      diffuseColor.rgb *= 1.+mask*clamp((grit.g-.49)*1.64,-.50,.46);
      ${structure ? `
        // Slate runs across the slope. Beam grain follows the long axis.
        vec2 wall = front ? stoneP.xy : stoneP.zy;
        bool wood = craftKind > .5 && craftKind < 2.5;
        bool roof = craftKind > 2.5 && craftKind < 3.5;
        vec2 work = wall * vec2(.31,.35);
        if (wood) work = (craftKind < 1.5 ? wall : wall.yx) * vec2(.62,.32);
        if (roof) work = wall * vec2(.29,.37);
        vec3 grain = texture2D(craftTex,work).rgb;
        float shade = wood ? (grain.g-.48)*1.85 : roof ? (grain.r-.42)*2.15 :
          (grain.b-.52)*(1.-smoothstep(.33,.71,weight.y)) *
          (craftKind > 4.5 ? .33 : craftKind > 3.5 ? 1.7 : .79);
        float waterline = (1.-smoothstep(-.15,1.25,stoneP.y+.47*(grit.r-.48)));
        float age = craftReady * (1.-smoothstep(31.,78.,length(cameraPosition-stoneP)));
        diffuseColor.rgb *= 1.+age*clamp(shade,-.65,.7);
        diffuseColor.rgb *= mix(vec3(1.),vec3(.62,.76,.73),age*waterline*(1.-weight.y));
      ` : ''}
      ${focus ? `
        if (viewer.y > 0. && stoneP.y > .39) {
          vec3 ray=cameraPosition-viewer;
          vec3 v=stoneP-viewer;
          float depth=clamp(dot(ray,v)/max(.01,dot(ray,ray)),0.,1.);
          float off=length(v-ray*depth);
          float gate=smoothstep(.11,.33,depth)*(1.-smoothstep(.97,1.84,off));
          ${coverage(renderer, '1. - gate')}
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
