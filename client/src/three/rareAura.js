import * as THREE from 'three';
import { RARE_TRAITS } from '@ascension/shared';
import { softDot } from './textures.js';

// Short, orbiting trails leave the ground visible for attack warnings.
export function rareAura(root, ids, radius) {
  const group = new THREE.Group();
  const r = Math.max(.72, radius + .22);
  const sector = 2 * Math.PI / ids.length;
  const arc = new THREE.RingGeometry(r - .042, r, 36, 1, 0, sector * .66).rotateX(-Math.PI / 2);
  const gem = new THREE.OctahedronGeometry(.095);
  const lights = ids.map((id, i) => {
    const color = RARE_TRAITS[id].color;
    const mat = new THREE.MeshBasicMaterial({ color, transparent:true, opacity:.92, depthWrite:false, toneMapped:false });
    const trail = new THREE.Mesh(arc, mat);
    trail.rotation.y = i * sector;
    const shard = new THREE.Mesh(gem, mat);
    shard.position.set(r * Math.cos(i * sector), .2, -r * Math.sin(i * sector));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map:softDot(), color, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false,
    }));
    group.add(trail, shard, glow);
    return { shard, glow };
  });
  root.add(group);
  return {
    update(point, time, raging) {
      group.position.set(point.x, .055, point.z);
      group.rotation.y = -time * (raging ? 1.5 : .72);
      for (let i = 0; i < lights.length; i++) {
        const { shard, glow } = lights[i];
        const pulse = Math.sin(time * 3 + i * sector);
        shard.position.y = .2 + .09 * pulse;
        shard.scale.y = raging ? 2.2 : 1.5;
        glow.position.copy(shard.position);
        glow.scale.setScalar((raging ? 1.15 : .72) + pulse * .12);
      }
    },
    dispose() {
      group.removeFromParent();
      for (const { shard, glow } of lights) {
        shard.material.dispose();
        glow.material.dispose();
      }
      arc.dispose();
      gem.dispose();
    },
  };
}
