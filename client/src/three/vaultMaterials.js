import { Color, Vector2 } from 'three';
import { compactScene } from '../lib/graphics.js';

// Halls and routes share the tower's tiled maps. Reuse their mipmaps at
// different scales for mineral seams, pitting and water-darkened stone.
export function weatherStone(material, hall = null) {
  const compact = compactScene();
  const old = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + (hall ? ' nave' : ' causeway') + (compact ? ' compact' : '');
  material.onBeforeCompile = (shader, renderer) => {
    old.call(material,shader,renderer);
    if (hall) {
      // A fixed shaft of light follows the axis of this guardian's seal.
      // Use uniforms to share one program across different floors.
      const angle = hall.floor === 1 ? .58 : hall.floor * 2.39996;
      shader.uniforms.sealAxis = { value: new Vector2(Math.cos(angle), Math.sin(angle)) };
      shader.uniforms.sealLight = { value: new Color(hall.floor === 1 ? '#6be0ff' : hall.lamp) };
      shader.fragmentShader = 'uniform vec2 sealAxis; uniform vec3 sealLight;\n' + shader.fragmentShader;
    }
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      vec2 wornUV = mat2(.83,.56,-.56,.83) * slab;
      vec3 pores = ${compact ? 'grit' : 'texture2D(stoneTex,wornUV*2.79+.29).rgb'};
      vec3 rain = texture2D(stoneTex,wornUV*.38).rgb;
      float damp = smoothstep(.37,.61,rain.g + (grit.g-.5)*.39)*mask;
      float vein = 1.-smoothstep(.005,.023,abs(.53-grit.r*.64-rain.g*.36));
      float mineral = clamp((pores.g-.49)*1.86+(rain.g-.48)*1.78,-.69,.71);
      diffuseColor.rgb *= 1.+mask*(mineral+.22*vein);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.47,.59,.7),damp);
      roughnessFactor = mix(.86,.44,damp);
      ${hall ? `
        // Occlusion near the circular parapet and a broken shaft of
        // light through the high windows. The combat marks draw on top.
        float rim = smoothstep(8.4,12.,length(stoneP.xz));
        float through = dot(stoneP.xz,sealAxis)+rain.g*.9;
        float lightwell = 1.-smoothstep(.3,2.55,abs(through+1.5));
        diffuseColor.rgb *= (1.-.54*rim) * mix(vec3(.62,.69,.88),vec3(.99,1.01,1.05) + sealLight*.52,lightwell);
      ` : `
        float stain = smoothstep(.44,.65,.63*rain.g+.37*pores.r);
        diffuseColor.rgb *= mix(vec3(.89,.97,1.18),vec3(.63,.78,.54),stain*mask);
      `}
    `);
    if (!compact) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', `
      vec2 pits = texture2D(stoneNormalTex,wornUV*2.79+.29).rg * 2.-1.;
      normal = normalize(normal + mat3(viewMatrix)*vec3(pits.x,0.,pits.y)*.42*mask*stoneNormalReady);
      #include <lights_fragment_begin>
    `);
  };
}

// Etching is anchored to the undeformed surface, including during a lunge.
// Fade tiny features as they fall below a screen pixel.
export function temper(model, armor = false) {
  for (const material of new Set(model.materials)) {
    if (!material.isMeshStandardMaterial || material.userData.tempered) continue;
    material.userData.tempered = true;
    const old = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    const metal = armor || material.metalness > .25;
    material.customProgramCacheKey = () => key + (metal ? ' tempered' : ' linen');
    material.onBeforeCompile = (shader,renderer) => {
      old.call(material,shader,renderer);
      shader.vertexShader = 'varying vec3 smithP;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nsmithP=position;');
      shader.fragmentShader = `
        varying vec3 smithP;
        float hammer(vec3 v) {
          vec3 p = fract(floor(v) * vec3(.137,.211,.391));
          p += dot(p,p.yzx + 11.82);
          return fract((p.x + p.y)*p.z)-.5;
        }
      ` + shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        float resolved = 1.-smoothstep(.012,.054,length(fwidth(smithP)));
        float tooth = hammer(smithP*vec3(31.,78.,33.));
        float scuff = hammer((smithP+smithP.yzx*.4)*vec3(17.,116.,42.));
        float gilded = smoothstep(.12,.53,diffuseColor.r-diffuseColor.b);
        float wear = (tooth*.21 + scuff*.29)*resolved;
        diffuseColor.rgb *= 1.+wear;
        ${metal ? `
          diffuseColor.rgb *= mix(vec3(.62,.68,.86),vec3(.97,.72,.39),gilded);
          roughnessFactor = clamp(.33 + wear*.33, .18, .72);
        ` : `
          diffuseColor.rgb *= vec3(.91,.86,.85);
        `}
      `).replace('#include <opaque_fragment>', `
        vec3 facingDir = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
        float grazing = pow(1.-clamp(dot(facingDir,normal),0.,1.),3.);
        float gilding = smoothstep(.22,.81,normal.y + .52*normal.x);
        ${metal ? `
          vec3 env = reflect(-facingDir,normal);
          float sky = smoothstep(-.04,.035,env.y+.065*wear);
          float narrow = smoothstep(.88,.98,dot(env,normalize(vec3(-.53,.46,.56))));
          vec3 reflected = mix(vec3(.055,.021,.028),vec3(.095,.198,.38),sky);
          reflected += vec3(1.,.79,.43)*narrow;
          outgoingLight = outgoingLight*.73 + reflected*mix(vec3(.71,.87,1.),vec3(1.,.67,.32),gilded)*(.72 + wear*.54);
        ` : ''}
        outgoingLight += mix(vec3(.37,.17,.047),vec3(.13,.54,.8),gilding)*grazing*.65;
        #include <opaque_fragment>
      `);
    };
  }
}
