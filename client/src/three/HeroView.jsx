import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Actor } from './actor.js';
import Stage from './Stage.jsx';

/** R3F node for one actor. Rebuilds when kind changes, re-dresses when look changes. */
export function ActorNode({ kind, look, scale, elite, position = [0, 0, 0], yaw = 0, clip, clipKey, tired = 0 }) {
  const lookKey = JSON.stringify(look ?? {});
  const actor = useMemo(() => new Actor(kind, { look, scale, elite }).place(position[0], position[2], yaw), [kind, scale, elite]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else actor.setLook(look);
  }, [lookKey]);
  useEffect(() => {
    if (clip) actor.play(clip);
  }, [actor, clip, clipKey]);
  useEffect(() => () => actor.dispose(false), [actor]);
  useFrame(({ clock }, dt) => {
    actor.tired = tired;
    actor.update(Math.min(dt, 0.05), clock.elapsedTime);
  });
  return <primitive object={actor.object} />;
}

/** Slow turntable the player can drag. */
function Turntable({ children, auto }) {
  const ref = useRef();
  const state = useRef({ yaw: 0.35, speed: 0, drag: null });
  const el = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const s = state.current;
    const down = (e) => (s.drag = e.clientX);
    const move = (e) => {
      if (s.drag === null) return;
      s.speed = (e.clientX - s.drag) * 0.6;
      s.yaw += (e.clientX - s.drag) * 0.011;
      s.drag = e.clientX;
    };
    const up = () => (s.drag = null);
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [el]);
  useFrame(({ clock }, dt) => {
    const s = state.current;
    if (s.drag === null) {
      s.speed *= Math.exp(-4 * dt);
      s.yaw += s.speed * dt * 0.2;
    }
    ref.current.rotation.y = s.yaw + (auto ? Math.sin(clock.elapsedTime * 0.35) * 0.28 : 0);
  });
  return <group ref={ref}>{children}</group>;
}

const FOV = 32;
/** Half as wide as the plinth with a shield held out over its edge. */
const REACH = 1.14;
/** Puts the camera `distance` away, or further where the picture is so narrow that the plinth would be cut. */
function Frame({ distance, aim }) {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    camera.position.z = Math.max(distance, REACH / (Math.tan((FOV * Math.PI) / 360) * (size.width / size.height)));
    camera.lookAt(0, aim, 0);
  }, [camera, size, distance, aim]);
  return null;
}

/**
 * A hero (or monster) on a lit plinth. Transparent background, so the page shows through. Drag to turn.
 *   <HeroView classId="mage" look={lookOf(items)} clip="cast" clipKey={n} />
 * `aim` is the height in the middle of the picture; raise it to leave room for a raised weapon.
 */
export default function HeroView({ classId, look, clip, clipKey, plinth = true, auto = true, className, distance = 5.4, aim = 0.98 }) {
  return (
    <Stage transparent className={className} camera={{ position: [0, 1.55, distance], fov: FOV }}>
      <Frame distance={distance} aim={aim} />
      <hemisphereLight args={['#b9a6ff', '#4a2a3a', 1.5]} />
      <directionalLight position={[3, 5, 4]} intensity={3} color="#ffd9b0" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={3} shadow-camera-bottom={-1} shadow-bias={-0.0006} shadow-normalBias={0.03} />
      <directionalLight position={[-4, 3, -4]} intensity={4} color="#5cc8b0" />
      <Turntable auto={auto}>
        <ActorNode kind={classId} look={look} clip={clip} clipKey={clipKey} />
        {plinth && (
          <mesh position={[0, -0.09, 0]} receiveShadow>
            <cylinderGeometry args={[0.95, 1.08, 0.18, 10]} />
            <meshStandardMaterial color="#4d3f70" flatShading roughness={0.9} />
          </mesh>
        )}
      </Turntable>
    </Stage>
  );
}
