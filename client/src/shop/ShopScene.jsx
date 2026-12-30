import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { lookOf } from '../three/actor.js';
import { clamp } from '../three/kit.js';
import Stage from '../three/Stage.jsx';
import { Crowd } from '../town/crowd.js';
import { DRESS } from '../town/folkDress.js';
import Interior from './Interior.jsx';
import { destination } from './shops.js';

const NPC_Z = -2.05;
const EXIT_Z = destination('exit').z;
const SPEED = 3.9;
const KEYS = new Set(['KeyW', 'ArrowUp', 'KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight']);
const blocked = () => document.querySelector('dialog[open], #hero-menu');
const npcFeet = new Vector3(0, 0.35, NPC_Z);
const npcHead = new Vector3(0, 1.9, NPC_Z);
const label = new Vector3();
const rug = new Vector3();

function useMovement(paused) {
  const keys = useRef(new Set());
  useEffect(() => {
    const held = keys.current;
    if (paused) return;
    const off = new AbortController();
    const options = { signal: off.signal };
    const clear = () => held.clear();
    window.addEventListener('blur', clear, options);
    document.addEventListener('visibilitychange', clear, options);
    window.addEventListener('keyup', (e) => held.delete(e.code), options);
    window.addEventListener('keydown', (e) => {
      if (!KEYS.has(e.code) || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || blocked() || e.target.closest?.('input, select, textarea, [contenteditable]')) return;
      e.preventDefault();
      if (!e.repeat) held.add(e.code);
    }, options);
    return () => {
      off.abort();
      clear();
    };
  }, [paused]);
  return keys;
}

/** The counter and shelves bound a clear rectangular aisle. Keys interrupt a walk, including any intended interaction. */
function walk(hero, keys, target, dt, onArrive) {
  const held = (key, arrow) => Number(keys.has(key) || keys.has(arrow));
  if (keys.size) target.current = null;
  const dest = target.current;
  const dx = dest ? dest.x - hero.x : held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
  const dz = dest ? dest.z - hero.z : held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp');
  const distance = Math.hypot(dx, dz);
  const stride = Math.min(distance, SPEED * dt);
  const fraction = distance ? stride / distance : 0;
  const x = clamp(hero.x + dx * fraction, -4.4, 4.4);
  const z = clamp(hero.z + dz * fraction, -0.3, 3.75);
  const moved = Math.hypot(x - hero.x, z - hero.z);
  if (distance) hero.yaw = Math.atan2(dx, dz);
  hero.x = x;
  hero.z = z;
  if (dest && distance <= stride) {
    target.current = null;
    if (dest.action === 'talk') hero.yaw = Math.PI;
    if (dest.action) onArrive(dest.action);
  }
  return moved / Math.max(0.001, dt);
}

function pick({ ray, point }) {
  if (ray.distanceSqToSegment(npcFeet, npcHead) < 0.48) return destination('talk');
  if (Math.abs(point.x) < 1.05 && point.z > 3.1 && point.z < 5.5) return destination('exit');
  if (Math.abs(point.x) < 5.2 && point.z > -0.75 && point.z < 5.5) return { x: clamp(point.x, -4.4, 4.4), z: clamp(point.z, -0.3, 3.75) };
  return null;
}

/** Follow only at the screen edges. In a wide view the whole room stays still. */
function frame(camera, size, hero, keeper, onFrame) {
  const aspect = size.width / size.height;
  // Short phones reserve part of the top for navigation. Pull back just enough to clear the nameplate.
  const fov = size.width <= 500
    ? clamp(36 + (560 - size.height) / 17, 37, 46)
    : size.height < 360 ? 40 : clamp(41 - aspect * 3.5, 33, 36);
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  const halfWidth = 10.4 * Math.tan(fov * Math.PI / 360) * aspect;
  const margin = Math.max(0, halfWidth - 0.95);
  const offset = hero.x - clamp(hero.x, -margin, margin);
  camera.position.set(offset, 8.4, 11.8);
  camera.lookAt(offset, 0, 0);
  camera.updateMatrixWorld();
  label.set(0, keeper.fig.height + 0.24, NPC_Z).project(camera);
  rug.set(0, 0.05, EXIT_Z).project(camera);
  onFrame({
    width: size.width,
    npcX: (label.x + 1) * size.width / 2, npcY: (1 - label.y) * size.height / 2,
    exitX: (rug.x + 1) * size.width / 2, exitY: (1 - rug.y) * size.height / 2,
  });
}

function Aisle({ character, merchant, player, target, paused, onArrive, onFrame }) {
  const canvas = useThree((s) => s.gl.domElement);
  const group = useRef();
  const actors = useRef();
  const goal = useRef();
  const marker = useRef();
  const pressed = useRef(false);
  const keys = useMovement(paused);
  useLayoutEffect(() => {
    const crowd = new Crowd(group.current);
    const now = { now: true, grown: true };
    const look = { ...lookOf(character.items), job: character.job, gender: character.gender };
    const hero = crowd.add({ ...player.current, classId: character.classId, look }, now);
    const keeper = crowd.add({ classId: merchant.model, look: DRESS[merchant.id], armed: false, x: 0, z: NPC_Z }, now);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) keeper.fig.play('wave');
    actors.current = { crowd, hero, keeper };
    return () => crowd.dispose();
  }, [character.classId, character.items, character.job, character.gender, merchant, player]);

  useFrame(({ camera, size, clock }, delta) => {
    const { crowd, hero, keeper } = actors.current;
    const dt = Math.min(delta, 0.08);
    hero.speed = 0;
    if (paused || ((keys.current.size || target.current) && blocked())) {
      keys.current.clear();
      target.current = null;
    } else if (keys.current.size || target.current) {
      hero.speed = walk(player.current, keys.current, target, dt, onArrive);
    }
    Object.assign(hero, player.current);
    keeper.yaw = Math.atan2(hero.x, hero.z - NPC_Z);
    frame(camera, size, hero, keeper, onFrame);
    crowd.update(dt, clock.elapsedTime, camera, hero);
    marker.current.position.set(hero.x, 0.045, hero.z);
    marker.current.rotation.y = hero.facing;
    goal.current.visible = !!target.current;
    if (target.current) goal.current.position.set(target.current.x, 0.06, target.current.z);
  });

  return (
    <>
      <group ref={group} />
      {/* Match the compass arrow on the map. The bright rim catches the room's bloom. */}
      <group ref={marker}>
        <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
          <ringGeometry args={[0.51, 0.544, 12]} />
          <meshBasicMaterial color={[0.35, 2.8, 2.2]} transparent opacity={0.7} depthWrite={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-z={0.63} renderOrder={2}>
          <circleGeometry args={[0.1, 3, -Math.PI / 2]} />
          <meshBasicMaterial color={[0.5, 2.8, 2.2]} />
        </mesh>
      </group>
      <mesh ref={goal} visible={false} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.28, 0.37, 8]} />
        <meshBasicMaterial color="#ffda80" transparent opacity={0.9} depthWrite={false} />
      </mesh>
      {/* One invisible hit surface avoids raycasting through every prop in the room. */}
      <mesh
        visible={false}
        rotation-x={-Math.PI / 2}
        onPointerDown={(e) => { pressed.current = !paused && !blocked() && e.button === 0; }}
        onPointerMove={(e) => { canvas.style.cursor = !paused && pick(e)?.action ? 'pointer' : ''; }}
        onClick={(e) => {
          if (pressed.current && !paused && !blocked() && e.delta < 9) target.current = pick(e);
          pressed.current = false;
        }}
      >
        <planeGeometry args={[30, 30]} />
      </mesh>
    </>
  );
}

export default function ShopScene({ place, ...props }) {
  return (
    <Stage monitor="shop" camera={{ position: [0, 8.4, 11.8], fov: 36 }}>
      <Interior place={place} />
      <Aisle {...props} />
    </Stage>
  );
}
