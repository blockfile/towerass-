import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Actor } from './actor.js';
import Stage from './Stage.jsx';
import { Embers, StarDais } from './StarDais.jsx';
import { useReducedMotion } from '../lib/hooks.js';
import { useGraphics } from '../lib/graphics.js';
import { classColors } from '../lib/classColors.js';

/** R3F node for one actor. Rebuilds when kind changes, re-dresses when look changes. */
export function ActorNode({ kind, look, scale, elite, position = [0, 0, 0], yaw = 0, clip, clipKey, tired = 0, running = false }) {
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
    actor.running = running ? 1 : 0;
    actor.sprinting = running;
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
    const down = (e) => {
      if (!e.isPrimary) return;
      s.drag = e.clientX;
      s.speed = 0;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (!e.isPrimary || s.drag === null) return;
      s.speed = (e.clientX - s.drag) * 0.6;
      s.yaw += (e.clientX - s.drag) * 0.011;
      s.drag = e.clientX;
    };
    const up = () => (s.drag = null);
    el.style.touchAction = 'pan-y';
    el.style.cursor = 'grab';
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
function Frame({ distance, aim, portrait, calm }) {
  const { camera, size } = useThree();
  const current = useRef(portrait ? 1 : 0);
  const fit = size.height / Math.max(1, size.width) / Math.tan((FOV * Math.PI) / 360);
  const frame = zoom => {
    const far = Math.max(distance, REACH * fit);
    const near = Math.max(2.52, .58 * fit);
    camera.position.z = far + (near - far) * zoom;
    camera.lookAt(0, aim + (1.63 - aim) * zoom, 0);
  };
  useLayoutEffect(() => frame(current.current), [camera, size, distance, aim]);
  useFrame((_, dt) => {
    const target = portrait ? 1 : 0;
    if (target === current.current) return;
    const delta = target - current.current;
    current.current = calm || Math.abs(delta) < .001 ? target : target - delta * Math.exp(-dt * 9);
    frame(current.current);
  });
  return null;
}

/**
 * A hero (or monster) on a lit plinth. Transparent background, so the page shows through. Drag to turn.
 *   <HeroView classId="mage" look={lookOf(items)} clip="cast" clipKey={n} />
 * `aim` is the height in the middle of the picture; raise it to leave room for a raised weapon.
 */
export default function HeroView({ classId, look, clip, clipKey, plinth = true, auto = true, className, distance = 5.4, aim = 1.04, running = false, portrait = false }) {
  const calm = useReducedMotion();
  const { preset } = useGraphics();
  const tint = look?.job === 'harbinger' ? '#ff99ee' : classColors[classId] ?? '#ffdc93';
  const tall = classId === 'mage' || classId === 'bard';
  return (
    <Stage transparent className={className} camera={{ position: [0, 1.82, distance], fov: FOV }}>
      <Frame portrait={portrait} calm={calm} distance={Math.max(distance,tall ? 5.86 : 5.52)} aim={Math.max(aim,tall ? 1.12 : 1.02)} />
      <hemisphereLight args={['#e0d6ff', '#ba778d', 1.9]} />
      <directionalLight position={[3, 5, 4]} intensity={3} color="#ffd9b0" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={3} shadow-camera-bottom={-1} shadow-bias={-0.0006} shadow-normalBias={0.03} />
      <directionalLight position={[-4, 3, -4]} intensity={4.3} color={tint} />
      <directionalLight position={[-2, 1, 4]} intensity={1.15} color="#c8deff" />
      <Turntable auto={auto && !calm}>
        <ActorNode kind={classId} look={look} clip={clip} clipKey={clipKey} running={running} />
        {plinth && <StarDais tint={tint} />}
      </Turntable>
      {plinth && !calm && preset.bloom && <Embers tint={tint} />}
    </Stage>
  );
}
