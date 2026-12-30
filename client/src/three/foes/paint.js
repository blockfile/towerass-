import { Color } from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const EDGES = {
  neutral: '#ffdf96', fire: '#ff8433', water: '#69c7ff', earth: '#ffba62',
  wind: '#80ffd3', poison: '#caef6c', holy: '#fffcc2', undead: '#78efda',
  ice: '#b6eeff', ghost: '#bbabff', shadow: '#d199ff',
};

// Keep blade edges and armour seams crisp. Blend the facets on cheeks,
// rounded shells and limbs in the bind pose, before any bones move.
export function paintCreature(body, enemy) {
  const charge = { value: 0 };
  const animate = body.animate;
  body.animate = pose => {
    charge.value = Math.max(0, -(pose.attack ?? 0), pose.cast ?? 0) * (1 - (pose.death ?? 0));
    animate.call(body,pose);
  };
  const lit = new Set(body.materials);
  const edge = new Color(EDGES[enemy.property] ?? EDGES.neutral);
  body.object.traverse(node => {
    if (!node.isMesh || !lit.has(node.material) || !node.material.isMeshStandardMaterial) return;
    node.geometry = toCreasedNormals(node.geometry, 1.19);
    const m = node.material;
    m.flatShading = false;
    m.roughness = .68;
    m.customProgramCacheKey = () => 'creature-paint-v1';
    m.onBeforeCompile = shader => {
      shader.uniforms.charge = charge;
      shader.uniforms.edgeTint = { value: edge };
      shader.fragmentShader = 'uniform vec3 edgeTint; uniform float charge;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>', `
        vec3 viewDir = normalize(vViewPosition);
        float facing = clamp(dot(normal, viewDir), 0., 1.);
        float litSide = dot(normal, normalize(vec3(-.45,.83,.35)));
        float wash = smoothstep(-.27, -.04, litSide);
        float sun = smoothstep(.56, .67, litSide);
        vec3 paint = outgoingLight * mix(vec3(.73,.78,.96), vec3(1.05,1.03,.98), wash);
        paint += diffuseColor.rgb * (.085 + .16 * sun) * vec3(1.,.92,.73);
        float glint = (1. - smoothstep(.05, .39, facing)) * (.14 + .33 * wash);
        outgoingLight = mix(outgoingLight, paint, .78) + edgeTint * (glint + charge * (.07 + .49 * pow(1. - facing, 2.)));
        #include <opaque_fragment>`);
    };
  });
  return body;
}
