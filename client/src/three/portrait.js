/** Head shots of any hero or enemy, rendered once from the real model and cached as images. */
import * as THREE from 'three';
import { Actor } from './actor.js';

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
const FRAME = { warrior: [0.86, 0.62], assassin: [0.86, 0.6], mage: [0.8, 0.78], cleric: [0.87, 0.62], bard: [0.86, 0.72], hollow: [0.87, 0.62], gatekeeper: [0.86, 0.72], antlerPriest: [0.8, 0.95] };

export function portrait(kind, look) {
  const key = `${kind}:${JSON.stringify(look ?? {})}`;
  if (cache.has(key)) return cache.get(key);
  let url = '';
  try {
    const { renderer, scene, camera } = getStudio();
    const actor = new Actor(kind, { look }).place(0, 0, 0.45);
    actor.shadow.visible = false;
    actor.update(0, 0.6);
    scene.add(actor.object);
    const [face, zoom] = FRAME[kind] ?? [0.55, 1.15];
    const span = FRAME[kind] ? actor.height * zoom * 0.75 : Math.max(actor.height, actor.radius * 2.2) * zoom;
    const y = actor.height * face;
    const d = span / 2 / Math.tan(THREE.MathUtils.degToRad(13));
    camera.position.set(0, y + d * 0.06, d);
    camera.lookAt(0, y, 0);
    renderer.render(scene, camera);
    url = renderer.domElement.toDataURL('image/png');
    actor.dispose();
  } catch (err) {
    console.warn('portrait failed', err);
  }
  cache.set(key, url);
  return url;
}
