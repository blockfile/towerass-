import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Stage from './Stage.jsx';
import { clamp, damp, smoothstep } from './kit.js';
import { motes } from './sky.js';
import { FLOORS, STOREY, TOP, buildTower, floorAt, floorY, pickGeometry, radiusAt, ringAt, ringGeometry } from './tower.js';

const FOV = 40;
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Camera poses. Each returns { eye, look, side, lift }: side and lift slide the picture across the screen. */
const pose = {
  gate(tall) {
    return { eye: [tall ? 2 : -11, 10, tall ? 118 : 104], look: [0, tall ? 30 : 25, 0], side: tall ? 0 : 0.17, lift: tall ? 0.06 : 0 };
  },
  map(floor, tall, aspect) {
    const y = floor === FLOORS ? TOP + 4 : floorY(floor);
    const r = radiusAt(floor);
    // The first floors are seen from in front of the gate, where the hero has just come in.
    // Look past the oak on the eastern ledge so its crown never hides the selected floor.
    const garden = smoothstep(floor, 3, 7) * (1 - smoothstep(floor, 11, 16));
    const a = (0.5 + Math.sin(floor * 0.085) * 0.62) * smoothstep(floor, 1, 8) - garden * 0.72;
    // Eight or nine storeys on a wide screen; on a narrow one, whatever it takes to fit the tower's width.
    const fit = (r * 1.12) / (Math.tan((FOV * Math.PI) / 360) * aspect);
    // Frame both sides of the gate between the two map panels.
    const d = tall ? Math.max(58, fit) : 50 + r * 1.44 + garden * 8;
    return { eye: [Math.sin(a) * d, y + d * 0.12, Math.cos(a) * d], look: [0, y, 0], side: tall ? 0 : -0.032, lift: tall ? 0.23 : 0 };
  },
};

function Scene({ mode, floor, unlocked, onSelect, tint, entering }) {
  const { gl, camera, size } = useThree();
  const still = useMemo(calm, []);
  const tower = useMemo(buildTower, []);
  const marks = useMemo(() => {
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const ring = new THREE.Mesh(ringGeometry('#ffffff', 1.6), material.clone());
    const hover = new THREE.Mesh(ringGeometry('#e8d8c8', 0.9), material);
    const sparks = motes({ count: 46, area: [1, 4.5, 1], center: [0, 4, 0], color: ['#ff9a48', '#ffc888'], power: 2, size: 0.3, rise: 1.5, sway: 0.05, seed: 9, keepOut: 0.93 });
    const lamp = new THREE.PointLight('#ff9a50', 0, 40, 1.5);
    ring.visible = hover.visible = false;
    return { ring, hover, sparks, lamp, pick: pickGeometry() };
  }, []);
  const state = useRef({ y: 0, a: 0, d: 0, frames: 0, view: '' });

  useEffect(() => () => {
    tower.dispose();
    for (const m of [marks.ring, marks.hover, marks.sparks.object]) { m.geometry.dispose(); m.material.dispose(); }
    marks.pick.dispose();
    document.body.style.cursor = '';
  }, [tower, marks]);
  // Nothing that casts a shadow moves, so the shadow map is drawn once.
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
  }, [gl, tower]);

  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.05);
    const s = state.current;
    const t = still ? 0 : clock.elapsedTime;
    const aspect = size.width / size.height;
    const tall = aspect < 0.9;
    const first = s.frames === 0;
    if (s.frames < 3) { s.frames++; gl.shadowMap.needsUpdate = true; }

    const at = clamp(Math.round(floor ?? 1), 1, FLOORS);
    let want;
    if (mode === 'map') {
      // Ease along the shaft in height, angle and distance, so the camera never cuts through the stone.
      const k = pose.map(at, tall, aspect);
      const goal = { y: k.look[1], a: Math.atan2(k.eye[0], k.eye[2]), d: Math.hypot(k.eye[0], k.eye[2]) };
      const jump = first || s.view !== 'map';
      if (entering && !still) goal.d = Math.max(radiusAt(at) + 8, goal.d * .56);
      const speed = still ? 9 : entering ? 4.6 : 3.2;
      for (const n of ['y', 'a', 'd']) s[n] = jump ? goal[n] : damp(s[n], goal[n], speed, dt);
      const a = s.a + Math.sin(t * 0.16) * 0.05;
      want = { ...k, eye: [Math.sin(a) * s.d, s.y + s.d * 0.12 + Math.sin(t * 0.23) * 0.5, Math.cos(a) * s.d], look: [0, s.y, 0] };
    } else {
      want = pose.gate(tall);
      want.eye[0] += Math.sin(t * 0.1) * 2.4;
      want.eye[1] += Math.sin(t * 0.17) * 0.5;
    }
    s.view = mode;
    camera.position.set(...want.eye);
    camera.lookAt(...want.look);
    const key = `${size.width}x${size.height}:${want.side}:${want.lift}`;
    if (s.offset !== key) {
      s.offset = key;
      camera.setViewOffset(size.width, size.height, -want.side * size.width, want.lift * size.height, size.width, size.height);
    }

    // Locked floors go dark, and the light climbs when a new one opens.
    const limit = mode === 'map' ? clamp(unlocked ?? FLOORS, 0, FLOORS) * STOREY + (unlocked >= FLOORS ? 60 : 0.05) : 1e4;
    tower.limit.value = first || Math.abs(tower.limit.value - limit) > 2000 ? limit : damp(tower.limit.value, limit, 2.5, dt);

    const { ring, sparks, lamp } = marks;
    ring.visible = sparks.object.visible = mode === 'map';
    if (mode === 'map') {
      const { y: height, r } = ringAt(at);
      ring.material.color.set(tint);
      lamp.color.set(tint);
      const beat = 1 + (still ? 0 : Math.sin(t * 2.2) * 0.006);
      ring.position.y = first ? height : damp(ring.position.y, height, still ? 30 : 7, dt);
      ring.scale.set(r * beat, 1, r * beat);
      sparks.object.position.y = ring.position.y;
      sparks.object.scale.set(r + 0.6, 1, r + 0.6);
      sparks.update(t + 9);
      lamp.position.set(Math.sin(s.a) * (r + 5), ring.position.y + 0.6, Math.cos(s.a) * (r + 5));
    }
    lamp.intensity = mode === 'map' ? 90 : 0;
    tower.update(t + 40, camera.position.y, Math.atan2(camera.position.x, camera.position.z));
  });

  const hoverAt = (e) => {
    const f = floorAt(e.point.y);
    marks.hover.visible = f !== floor;
    const { y, r } = ringAt(f);
    marks.hover.position.y = y;
    marks.hover.scale.set(r, 1, r);
    document.body.style.cursor = 'pointer';
  };
  const leave = () => {
    marks.hover.visible = false;
    document.body.style.cursor = '';
  };
  const select = (e) => {
    e.stopPropagation();
    if (e.delta < 8) onSelect?.(floorAt(e.point.y));
  };
  return (
    <>
      <color attach="background" args={['#2a1c44']} />
      <fog attach="fog" args={['#6a4260', 140, 1050]} />
      <primitive object={tower.object} />
      <primitive object={marks.ring} />
      <primitive object={marks.hover} />
      <primitive object={marks.sparks.object} />
      <primitive object={marks.lamp} />
      {mode === 'map' && onSelect && (
        <mesh geometry={marks.pick} onClick={select} onPointerMove={hoverAt} onPointerOut={leave}>
          <meshBasicMaterial colorWrite={false} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </>
  );
}

/**
 * The Tower, seen two ways. Fills its parent. The front page has its own view, town/Vista.jsx.
 *   mode "gate"     calm view of the entrance, for signing in
 *   mode "map"      frames `floor`, dims floors above `unlocked`, and calls onSelect(floorId) on click
 */
export default function TowerView({ mode, floor = 1, unlocked = FLOORS, onSelect, tint = '#ff6418', entering = false, className = '' }) {
  return (
    <Stage monitor={mode === 'map' && 'tower'} camera={{ position: [0, 6, 70], fov: FOV, near: 1, far: 3200 }} bloom={0.6} className={className}>
      <Scene mode={mode} floor={floor} unlocked={unlocked} onSelect={onSelect} tint={tint} entering={entering} />
    </Stage>
  );
}
