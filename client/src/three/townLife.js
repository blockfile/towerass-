import * as THREE from 'three';
import { FOUNTAIN, POND } from '@ascension/shared';
import { daylightAt } from '../town/daylight.js';

// Fade from the original gold dusk to pale daylight or blue moonlight. The
// direction stays aligned with the shadows baked into the street geometry.
export function townLighting(light, tower, fog, town) {
  const foliage = new Set();
  town.traverse(mesh => {
    if (mesh.name === 'Wind garden') foliage.add(mesh.material.color);
  });
  const sky = tower.sky.material.uniforms;
  const palette = [
    [sky.zenith.value, '#267dc6', '#0c1333'],
    [sky.mid.value, '#66c4e7', '#23244f'],
    [sky.horizon.value, '#ffebb9', '#a45572'],
    [sky.glow.value, '#ffecb5', '#977fff'],
    [light.sun.color, '#ffdfb8', '#919ee2'],
    [light.sky.color, '#c2dfff', '#a5a3f2'],
    [fog.color, '#b6d6e1', '#3f376c'],
  ].map(([target, day, night]) => [target, target.clone(), new THREE.Color(day), new THREE.Color(night)]);
  return now => {
    const phase = daylightAt(now);
    const { day, night } = phase;
    // Grove shaders bake their leaf lighting to avoid per-pixel lights.
    // Tint both street trees and the Tower gardens with the changing sky.
    for (const c of foliage) c.setRGB(.74+.19*day-.62*night, .58+.32*day-.4*night, .72+.16*day-.38*night);
    for (const [target, dusk, noon, moon] of palette) target.copy(dusk).lerp(noon, day).lerp(moon, night);
    light.sun.intensity = 2.7 + day * .38 - night * 1.28;
    light.sky.intensity = 1.15 + day * .14 - night * .18;
    fog.far = 378 - day * 61;
    sky.glowPower.value = 1.05 - night * .78;
    tower.stars.material.opacity = .6 - .58 * day + .4 * night;
    return phase;
  };
}

// One draw call for the paired wings. Each wing hinges about the body as
// the insect banks around the fountain or the lily beds.
export function butterflies() {
  const count = 22;
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([
    0,0,0, .145,0,-.1, .12,0,.015, 0,0,0, .12,0,.015, .08,0,.087,
  ], 3));
  const mesh = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count * 2);
  mesh.frustumCulled = false;
  const pose = new THREE.Object3D();
  const colors = ['#ffd16a','#53f5eb','#ff98be','#88bfff'].map(hex => new THREE.Color(hex).multiplyScalar(1.65));
  for (let i=0; i<count*2; i++) mesh.setColorAt(i, colors[Math.floor(i / 2) % colors.length]);
  function update(time) {
    for (let i = 0; i < count; i++) {
      const pond = i >= 13;
      const center = pond ? POND : FOUNTAIN;
      const t = time * (.28 + (i % 5) * .04) + i * 2.4;
      const radius = (pond ? 5 : 7) + 2 * Math.sin(i + .7 * t);
      pose.position.set(center.x + Math.sin(t) * radius, 1.5 + .65 * Math.cos(3*t) + .24 * Math.sin(8*t), center.z + Math.cos(t) * radius);
      const lift = .48 + .86 * Math.sin(time * 27 + i);
      for (let j = 0; j < 2; j++) {
        pose.rotation.set(.3 * Math.sin(4*t), t - Math.PI/2 + j * Math.PI, lift, 'YXZ');
        pose.updateMatrix();
        mesh.setMatrixAt(2*i + j, pose.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}
