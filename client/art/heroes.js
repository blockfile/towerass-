/** Weapons in the hands that carry them: each hero at ease, turned so that the weapon shows. Epic, so that the light on its edge shows too. */
import * as THREE from 'three';
import { Actor } from '../src/three/actor.js';
import { loadForged } from '../src/three/forge/load.js';

const HOLDS = { sword: 'warrior', daggers: 'assassin', staff: 'mage', mace: 'cleric', lute: 'bard', grimoire: 'necromancer' };
const [WIDTH, HEIGHT] = [600, 800];

export async function heroes(templates, draw, fail) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const key = new THREE.DirectionalLight('#ffd9b0', 3.2);
  key.position.set(3, 5, 4);
  const rim = new THREE.DirectionalLight('#5cc8b0', 3.4);
  rim.position.set(-4, 3, -4);
  const camera = new THREE.PerspectiveCamera(26, WIDTH / HEIGHT, 0.1, 40);
  camera.position.set(0, 1.5, 6.9);
  camera.lookAt(0, 1.22, 0);
  for (const [i, t] of templates.entries()) {
    try {
      await loadForged(t.id, 'epic');
      const kind = HOLDS[t.weapon];
      const worn = { rarity: 'rare', enhance: 0, region: t.region };
      const actor = new Actor(kind, { look: { weapon: { ...worn, rarity: 'epic', id: t.id }, armor: worn, helmet: worn, gloves: worn, boots: worn } }).place(0, 0, { sword: -0.7, daggers: -0.25, staff: -0.2, mace: -0.7, lute: 0.15, grimoire: -0.2 }[t.weapon]);
      const scene = new THREE.Scene().add(new THREE.HemisphereLight('#cbbcff', '#5a3346', 1.7), key, rim, actor.object);
      for (let f = 0; f < 30; f++) actor.update(1 / 30, f / 30);
      renderer.render(scene, camera);
      draw(renderer.domElement, i, `${t.id}  ${t.name}`);
      actor.dispose();
    } catch (e) {
      fail(`${t.id} in the hand: ${e.stack ?? e.message}`);
    }
  }
  renderer.dispose();
}
