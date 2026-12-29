/**
 * Warnings are to be seen through anything heroes throw about. Light that lies over one, or flies between it and the
 * camera, gives way there: every shader of such light multiplies by clearOf().
 *
 *   keepClear(marks)   once a frame: the warnings on the floor now, as Marks of fight/telegraph.js
 *   CLEAR              GLSL: float clearOf(vec3 world), 1 where nothing is warned of
 *   clearing           the uniforms it needs, shared by all materials
 */
import { attackPath } from './attackPath.js';
import * as THREE from 'three';

const MOST = 6;
/** How much of the light is left over a warning. */
const LEFT = 0.3;

export const clearing = { warned: { value: 0 }, warnings: { value: Array.from({ length: MOST }, () => new THREE.Matrix4()) } };

export const CLEAR = /* glsl */ `
  ${attackPath}
  uniform int warned; uniform mat4 warnings[${MOST}];
  /** Below 0 inside: the shapes of the warnings, see telegraph.js. */
  float warnedAt(mat4 m, vec2 w) {
    int kind = int(m[0].x + 0.5);
    vec2 v = w - m[0].yz;
    float s = sin(m[0].w); float c = cos(m[0].w);
    vec2 p = vec2(v.x * c - v.y * s, v.x * s + v.y * c);
    float r = length(p);
    if (kind == 0) return r - m[1].x;
    if (kind == 1) return max(m[1].x - r, r - m[1].y);
    if (kind == 2) return max(r - m[1].x, r * (abs(atan(p.x, p.y)) - m[1].y));
    if (kind == 3 || kind >= 6) return pathField(kind, p, m[1].xyz);
    if (kind == 4) {
      float d = 100.0;
      for (int i = 1; i < 4; i++) if (m[i].z > 0.0) d = min(d, length(p - m[i].xy) - m[i].z);
      return -d;
    }
    return abs(r - m[1].x) - m[1].y;
  }
  float clearOf(vec3 world) {
    float over = 0.0;
    // The spot on the floor that is seen through this one.
    vec2 w = world.xz + (world.xz - cameraPosition.xz) * world.y / max(0.1, cameraPosition.y - world.y);
    for (int i = 0; i < ${MOST}; i++) {
      if (i >= warned) break;
      over = max(over, (1.0 - smoothstep(-0.04, 0.12, warnedAt(warnings[i], w))) * warnings[i][1].w);
    }
    return 1.0 - over * ${(1 - LEFT).toFixed(2)};
  }`;

export function keepClear(marks) {
  let n = 0;
  for (const { uniforms: u, object } of marks) {
    if (n === MOST) break;
    if (u.alpha.value <= 0) continue;
    const e = clearing.warnings.value[n++].elements;
    e.fill(0);
    // Matrix4.elements is a plain array. Each column after the first can hold one safe spot.
    e[0] = u.kind.value;
    e[1] = object.position.x;
    e[2] = object.position.z;
    e[3] = object.rotation.y;
    if (u.kind.value === 4) u.spots.value.forEach((s, i) => s.toArray(e, 4 + i * 4));
    else u.q.value.toArray(e, 4);
    e[7] = u.alpha.value;
  }
  clearing.warned.value = n;
}

/** The same for one of the materials of three.js. */
export function clearly(material) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, clearing);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 over;').replace('#include <project_vertex>', '#include <project_vertex>\nover = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 over;\n${CLEAR}`).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb *= clearOf(over);');
  };
  return material;
}
