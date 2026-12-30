/** Pictures of any hero or enemy, rendered once from the real model and cached as images. */
import * as THREE from 'three';
import { ENEMIES } from '@ascension/shared';
import { Actor } from './actor.js';
import { loadForged } from './forge/load.js';
import { loadFoe } from './foes/index.js';

const SIZE = 128;
const cache = new Map();
let studio = null;

export function getStudio() {
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight('#ffd9b0', 3.4);
  key.position.set(2, 3, 4);
  const rim = new THREE.DirectionalLight('#5cc8b0', 4);
  rim.position.set(-4, 2, -3);
  scene.add(new THREE.HemisphereLight('#cbbcff', '#5a3346', 1.9), key, rim);
  studio = { renderer, scene, camera: new THREE.PerspectiveCamera(26, 1, 0.1, 60) };
  return studio;
}

/** Where the face is, as a share of height, and how much of the body to show. */
const FRAME = { monk: [.87, .61], warrior: [0.86, 0.62], assassin: [0.86, 0.6], mage: [0.8, 0.78], necromancer: [0.82, 0.87], cleric: [0.87, 0.62], bard: [0.86, 0.72], archer: [0.86, 0.7], hollow: [0.87, 0.62] };

/** Match the live preview to the still portrait, including wide and flying foes. */
export function frameActor(actor, camera, { onDais = false } = {}) {
  const kind = actor.kind;
  const [face, zoom] = FRAME[kind] ?? [];
  let span = actor.height * zoom * 0.75;
  const mid = new THREE.Vector3(0, actor.height * face, 0);
  if (!face) {
    // The whole body as it is: its height and radius say where the health bar hangs and what it bumps into.
    const box = new THREE.Box3();
    actor.object.updateMatrixWorld(true);
    actor.object.traverseVisible((o) => o.isMesh && box.expandByObject(o, true));
    const size = box.getSize(new THREE.Vector3());
    box.getCenter(mid);
    span = Math.max(size.x, size.y) * 1.08 + size.z * 0.23;
    // A very wide weapon can leave the actor suspended well above the summoning ring.
    if (onDais) mid.y += Math.max(0, span * .42 - size.y / 2);
  }
  const d = span / 2 / Math.tan(THREE.MathUtils.degToRad(13));
  camera.position.set(mid.x, mid.y + d * 0.06, mid.z + d);
  camera.lookAt(mid);
}

/** Resolves to the address of the picture, or to '' where there is no WebGL. */
export async function portrait(kind, look) {
  const key = `${kind}:${JSON.stringify(look ?? {})}`;
  if (cache.has(key)) return cache.get(key);
  let url = '';
  if (ENEMIES[kind]) await loadFoe(kind);
  try {
    // Portraits render once. Wait for the levitating grimoire before capturing the pose.
    if (kind === 'necromancer') await loadForged(look?.weapon?.id || 'en.grimoire', look?.weapon?.rarity ?? 'common');
    const { renderer, scene, camera } = getStudio();
    const actor = new Actor(kind, { look }).place(0, 0, 0.45);
    actor.shadow.visible = false;
    actor.update(0, 0.6);
    scene.add(actor.object);
    frameActor(actor, camera);
    renderer.render(scene, camera);
    url = renderer.domElement.toDataURL('image/png');
    actor.dispose();
  } catch (err) {
    console.warn('portrait failed', err);
  }
  cache.set(key, url);
  return url;
}
