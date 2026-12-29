// Same local coordinates as shared/combat.js. Both the ground and the
// transparency mask for overlapping player spells use this function.
export const attackPath = /* glsl */ `
  float pathField(int k, vec2 v, vec3 dims) {
    float t = clamp(v.y / dims.x, 0.0, 1.0);
    float side = v.x;
    if (k == 6) side -= dims.z * sin(t * 6.2831853);
    if (k == 7) side -= dims.z * 4.0 * t * (1.0 - t);
    if (k == 8) side = abs(side) - dims.z * max(0.0, (t - 0.28) / 0.72);
    return max(abs(side) - dims.y, abs(v.y - dims.x * 0.5) - dims.x * 0.5);
  }
`;
