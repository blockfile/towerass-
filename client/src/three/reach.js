import * as THREE from 'three';

const BONE = 0.27;

const [along, bend, side] = Array.from({ length: 3 }, () => new THREE.Vector3());
const basis = new THREE.Matrix4();

/** Bend an arm so that its wrist is at `to`, in the space its shoulder hangs in, with the elbow towards `pole`. */
export function reach(upper, fore, pole, to) {
  along.subVectors(to, upper.position);
  const d = Math.min(BONE * 2 - 0.004, Math.max(0.12, along.length()));
  along.normalize();
  bend.copy(pole).addScaledVector(along, -pole.dot(along)).normalize();
  const a = Math.acos(d / 2 / BONE);
  // The upper arm points along -Y and the forearm swings towards +Z, away from the elbow.
  const y = along.clone().multiplyScalar(-Math.cos(a)).addScaledVector(bend, -Math.sin(a));
  const z = along.multiplyScalar(Math.sin(a)).addScaledVector(bend, -Math.cos(a));
  upper.quaternion.setFromRotationMatrix(basis.makeBasis(side.crossVectors(y, z), y, z));
  fore.rotation.set(-2 * a, 0, 0);
}
