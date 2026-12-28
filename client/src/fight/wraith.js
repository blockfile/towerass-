import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// One small hooded spirit per active bond. Its position is cosmetic. The server
// measures range from the owner, and the same status restores it on reconnect.
function body() {
  const pieces = [];
  function add(shape, color, x, y, z, sx = 1, sy = 1, sz = 1, roll = 0) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.scale(sx, sy, sz).rotateZ(roll).translate(x, y, z);
    geometry.deleteAttribute('uv');
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pieces.push(geometry);
  }
  const crystal = (color, ...args) => add(new THREE.OctahedronGeometry(1), color, ...args);
  const mint = '#75ffdf', bone = '#f7ecc8';
  add(new THREE.IcosahedronGeometry(.34, 1), '#533e87', 0, .25, 0, 1, 1.23);
  add(new THREE.IcosahedronGeometry(.29, 1), '#14182e', 0, .23, .105);
  crystal(bone, 0, .37, .368, .065, .115, .05);
  crystal(mint, 0, -.13, 0, .3, .6, .24);
  crystal('#29356e', 0, -.055, .09, .36, .46, .245);
  crystal(mint, 0, -.09, .34, .085, .13, .065);
  for (const i of [-1, 1]) {
    crystal(mint, .105 * i, .235, .374, .08, .037, .038, i * .31);
    crystal(bone, i * .31, .49, .105, .07, .265, .073, -i * .41);
    crystal('#4dcab8', i * .32, -.23, -.025, .114, .43, .105, i * .29);
    crystal('#b3a6f0', i * .345, .024, .015, .215, .165, .187, -i * .28);
  }
  const mesh = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshBasicMaterial({ vertexColors: true }));
  for (const piece of pieces) piece.dispose();
  return mesh;
}

export function wraith(root, owner) {
  const ghost = body();
  const follow = owner.actor.object.position;
  const anchor = new THREE.Vector3(), direction = new THREE.Vector3();
  let reveal = 0, pulse = 0;
  ghost.position.copy(follow);
  root.add(ghost);
  return {
    update(dt, time) {
      const t = time * 2.7 + owner.id;
      pulse = Math.max(0, pulse - dt * 3.6);
      const active = owner.has('wraith') && !owner.down && !owner.gone;
      if (active && !reveal) ghost.position.copy(follow);
      reveal = THREE.MathUtils.clamp(reveal + (active ? 4 : -5) * dt, 0, 1);
      ghost.visible = !!reveal && owner.actor.object.visible;
      if (!ghost.visible) return;
      anchor.copy(follow);
      anchor.x -= .89 + .12 * Math.sin(t * .57);
      anchor.z += .31 + .17 * Math.cos(t * .57);
      anchor.y += 1.26 + .117 * Math.sin(t);
      anchor.addScaledVector(direction, pulse * .76);
      ghost.position.lerp(anchor, 1 - Math.exp(-dt * 11));
      ghost.rotation.y = pulse > 0 ? Math.atan2(direction.x, direction.z) : .36 + .25 * Math.sin(t * .4);
      ghost.rotation.z = Math.sin(t) * .085;
      ghost.rotation.x = .34 * pulse;
      ghost.scale.setScalar(.8 * reveal * (1 + .2 * pulse));
    },
    strike(vfx, foe) {
      const target = foe.actor.at(.55);
      const start = ghost.position.clone();
      direction.subVectors(target, start).normalize();
      pulse = 1;
      vfx.beam(start, target, '#69ffdb', { width: .18, power: 1.1, life: .18 });
      vfx.beam(start, target, '#b398ff', { width: .35, power: .65, life: .26, style: 2 });
    },
    dispose() {
      ghost.removeFromParent();
      ghost.geometry.dispose();
      ghost.material.dispose();
    },
  };
}
