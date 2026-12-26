import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { buildArena } from './arena.js';

/**
 * Everything on a floor except the fighters: ground, scenery, light, sky, fog and moving air.
 * Place it inside a <Stage>. The fight takes place on a flat disc of radius 12 at the origin.
 *   <Arena floorId={1..100} />
 */
export default function Arena({ floorId }) {
  const arena = useMemo(() => buildArena(floorId), [floorId]);
  useEffect(() => () => arena.dispose(), [arena]);
  // Drifting air and water slow right down for people who ask for less motion.
  const pace = useMemo(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1), []);
  useFrame(({ clock, camera }) => arena.update(clock.elapsedTime * pace, camera));
  return (
    <>
      <primitive attach="background" object={arena.background} />
      <primitive attach="fog" object={arena.fog} />
      <primitive object={arena.object} />
    </>
  );
}
