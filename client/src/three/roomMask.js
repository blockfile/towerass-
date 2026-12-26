import { Vector4 } from 'three';
import { ARENA } from '@ascension/shared';

// These uniforms are shared by the active fight's warnings and ground effects.
export const roomMask = { endpoints: { value: new Vector4() }, roomRadius: { value: 12 } };
export function frameRoom(ground = ARENA) {
  const c = ground.cells[0];
  roomMask.endpoints.value.set(c.ax, c.az, c.bx, c.bz);
  roomMask.roomRadius.value = ground.cells.length === 1 ? c.r : 500;
}
export const roomShader = `
  uniform vec4 endpoints;
  uniform float roomRadius;
  float edgeDistance(vec2 p) {
    vec2 d = endpoints.zw - endpoints.xy;
    vec2 v = p - endpoints.xy;
    float t = clamp(dot(v, d) / max(0.00001, dot(d,d)), 0.0, 1.0);
    return length(v - t * d) - roomRadius;
  }
`;
