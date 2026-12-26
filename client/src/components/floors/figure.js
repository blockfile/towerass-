/** A picture of a boss from head to foot, cut to its outline so that it stands on whatever line it is put on. */
import * as THREE from 'three';
import { Actor } from '../../three/actor.js';
import { loadFoe } from '../../three/foes/index.js';
import { getStudio } from '../../three/portrait.js';

const SIZE = 320;
const FOV = 20;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
const box = new THREE.Box3();
const ground = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
const page = document.createElement('canvas');
const ink = page.getContext('2d', { willReadFrequently: true });

/** Smallest rectangle around everything that is not see-through. */
function outline() {
  const { data } = ink.getImageData(0, 0, SIZE, SIZE);
  let [left, top, right, bottom] = [SIZE, SIZE, 0, 0];
  for (let i = 3, p = 0; i < data.length; i += 4, p++) {
    if (data[i] < 40) continue;
    const x = p % SIZE;
    const y = (p - x) / SIZE;
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  return right > left ? [left, top, right - left + 1, bottom - top + 1] : [0, 0, SIZE, SIZE];
}

/** Draws a boss and resolves to the address of its picture. Uses the renderer that already makes the head shots. */
export async function drawFigure(kind) {
  await loadFoe(kind);
  const actor = new Actor(kind).place(0, 0, -0.42);
  actor.shadow.removeFromParent();
  actor.update(0, 0.6);
  actor.object.updateMatrixWorld(true);
  await new Promise((go) => setTimeout(go)); // building and drawing in two steps, so that neither holds up a frame for long

  box.setFromObject(actor.object);
  box.min.y = Math.max(0, box.min.y);
  const reach = Math.max(box.max.y - box.min.y, box.max.x - box.min.x) / 2;
  const mid = box.getCenter(new THREE.Vector3());
  const far = (reach * 1.08) / Math.tan(THREE.MathUtils.degToRad(FOV / 2)) + (box.max.z - box.min.z) / 2;
  camera.position.set(mid.x, mid.y + far * 0.05, mid.z + far);
  camera.lookAt(mid);

  const { renderer, scene } = getStudio();
  const { x: before } = renderer.getSize(new THREE.Vector2());
  scene.add(actor.object);
  renderer.setSize(SIZE, SIZE, false);
  renderer.clippingPlanes = ground; // chains that hang below the feet would leave the boss floating
  renderer.render(scene, camera);
  renderer.clippingPlanes = [];
  page.width = page.height = SIZE;
  // Laid over itself, a body one can see through becomes solid enough to stand in front of a bright gate.
  for (let i = 0; i < 3; i++) ink.drawImage(renderer.domElement, 0, 0);
  actor.object.removeFromParent();
  actor.dispose();
  renderer.setSize(before, before, false);

  const [x, y, w, h] = outline();
  const cut = document.createElement('canvas');
  Object.assign(cut, { width: w, height: h });
  cut.getContext('2d', { willReadFrequently: true }).drawImage(page, x, y, w, h, 0, 0, w, h);
  const blob = await new Promise((done) => cut.toBlob(done)); // PNG: four times quicker to write than WebP
  return URL.createObjectURL(blob);
}
