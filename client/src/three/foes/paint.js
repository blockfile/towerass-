import { Color } from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const EDGES = {
  neutral: '#ffdf96', fire: '#ff8433', water: '#69c7ff', earth: '#ffba62',
  wind: '#80ffd3', poison: '#caef6c', holy: '#fffcc2', undead: '#78efda',
  ice: '#b6eeff', ghost: '#bbabff', shadow: '#d199ff',
};

// Use bind-space markings so the skin follows a moving joint. Each race
// shares the shader, including during a charge or a hit flash.
const FINISH = {
  beast: 1, plant: 1, dragon: 2, aquatic: 2, construct: 3, humanoid: 3,
  demon: 4, celestial: 4, spirit: 4, undead: 4,
};

// Packs often contain several copies of the same enemy. Save the crease
// calculation for the last few skins, without sharing GPU resources or
// holding on to entire rigs. Different detail presets can change the mesh.
const recentSkins = new Map();
function smoothSkin(mesh, id) {
  const g = mesh.geometry;
  const { position, normal } = g.attributes;
  if (!mesh.isSkinnedMesh || g.index || !normal) return toCreasedNormals(g, 1.19);
  const known = recentSkins.get(id);
  if (known && known.xyz.length === position.array.length &&
      position.array.every((v,i) => v === known.xyz[i])) {
    normal.copyArray(known.normals);
    return g;
  }
  const result = toCreasedNormals(g, 1.19);
  if (recentSkins.size >= 10) recentSkins.delete(recentSkins.keys().next().value);
  recentSkins.set(id, { xyz: position.array.slice(), normals: result.attributes.normal.array.slice() });
  return result;
}

// Keep blade edges and armour seams crisp. Blend the facets on cheeks,
// rounded shells and limbs in the bind pose, before any bones move.
export function paintCreature(body, enemy) {
  const charge = { value: 0 };
  // Humanoid enemies use the same pose driver and tick hook as heroes.
  const hook = body.humanoid ? 'tick' : 'animate';
  const animate = body[hook];
  body[hook] = pose => {
    charge.value = Math.max(0, -(pose.attack ?? 0), pose.cast ?? 0) * (1 - (pose.death ?? 0));
    animate?.call(body,pose);
  };
  const lit = new Set(body.materials);
  const edge = new Color(EDGES[enemy.property] ?? EDGES.neutral);
  body.object.traverse(node => {
    if (!node.isMesh || !lit.has(node.material) || !node.material.isMeshStandardMaterial) return;
    node.geometry = smoothSkin(node, enemy.id);
    const m = node.material;
    m.flatShading = false;
    const finish = FINISH[enemy.race] ?? 1;
    m.roughness = finish === 3 ? .39 : finish === 2 ? .51 : .72;
    if (finish === 3) m.metalness = .27;
    const boss = enemy.rank === 'boss';
    m.customProgramCacheKey = () => boss ? 'guardian-paint-v3' : 'creature-paint-v2';
    m.onBeforeCompile = shader => {
      shader.uniforms.charge = charge;
      shader.uniforms.edgeTint = { value: edge };
      shader.uniforms.finish = { value: finish };
      shader.vertexShader = 'varying vec3 hideP;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nhideP=position;');
      shader.fragmentShader = 'varying vec3 hideP; uniform vec3 edgeTint; uniform float charge,finish;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>', `
        #include <color_fragment>
        vec2 uv = vec2(hideP.x + hideP.z*.61,hideP.y - hideP.z*.28);
        float close = 1.-smoothstep(.019,.11,length(fwidth(uv)));
        vec2 cell = uv*vec2(9.,13.);
        float mark = 0.;
        if (finish < 1.5) {
          float tuft=uv.x*74.+sin(uv.y*17.-uv.x*5.)*1.7+sin(uv.y*34.)*.55;
          mark=.092*sin(tuft)+.037*cos(tuft*2.1+uv.y*21.);
        } else if (finish < 2.5) {
          cell.x+=mod(floor(cell.y),2.)*.5;
          vec2 scale=fract(cell)-.5;
          float line=scale.y+.23-1.9*scale.x*scale.x;
          mark=.15*smoothstep(-.1,.32,line)-.18*(1.-smoothstep(.01,.14,abs(line)));
        } else if (finish < 3.5) {
          float brush=sin(uv.y*139.+uv.x*15.);
          mark=.042*brush+.052*sin(uv.y*20.-uv.x*9.);
        } else {
          float band=sin(uv.x*27.+sin(uv.y*14.)*2.1);
          mark=.095*band+.042*sin(uv.x*36.-uv.y*19.);
        }
        diffuseColor.rgb *= 1.+close*mark;
        `).replace(
        '#include <opaque_fragment>', `
        vec3 viewDir = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
        float facing = clamp(dot(normal, viewDir), 0., 1.);
        float litSide = dot(normal, normalize(vec3(-.45,.83,.35)));
        float wash = smoothstep(-.27, -.04, litSide);
        float sun = smoothstep(.56, .67, litSide);
        vec3 paint = outgoingLight * mix(vec3(.73,.78,.96), vec3(1.05,1.03,.98), wash);
        paint += diffuseColor.rgb * (.085 + .16 * sun) * vec3(1.,.92,.73);
        float glint = (1. - smoothstep(.03, .33, facing)) * (.11 + .29 * wash);
        float highlight = pow(max(dot(normal,normalize(vec3(-.37,.67,.79))),0.),22.);
        paint += vec3(1.,.94,.83)*highlight*(finish == 3. ? .41 : .12);
        paint *= mix(vec3(.74,.77,.89),vec3(1.04,1.,.97),smoothstep(-.36,.49,litSide));
        outgoingLight = mix(outgoingLight, paint, .78) + edgeTint * (glint + charge * (.07 + .49 * pow(1. - facing, 2.)));
        ${boss ? `
          // Pick out each species' ridges in the key light. The highlight
          // travels across the scales and engraving as the guardian turns.
          float fresnel = (1.-facing)*(1.-facing);
          float ridge = smoothstep(.02,.15,abs(mark))*close;
          vec3 halfKey = normalize(viewDir+normalize(vec3(-.53,.65,.57)));
          float sheen = pow(max(0.,dot(normal,halfKey)),finish<1.5 ? 8. : 36.);
          float edge = smoothstep(.39,.95,-normal.x*.69+normal.y*.73)*fresnel;
          outgoingLight += edgeTint*(.37*edge+.23*charge*ridge);
          outgoingLight += vec3(1.,.85,.67)*sheen*mix(.056,.24,ridge);
          if (finish==2.) outgoingLight += edgeTint*(.16*ridge+.13*fresnel);
          if (finish==4.) outgoingLight += edgeTint*ridge*(.07+.27*charge);
        ` : ''}
        #include <opaque_fragment>`);
    };
  });
  return body;
}
