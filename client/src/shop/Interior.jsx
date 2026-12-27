import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { buildInterior } from './interiorArt.js';

export default function Interior({ place }) {
  const room = useMemo(() => buildInterior(place), [place]);
  useEffect(() => () => room.dispose(), [room]);
  const pace = useMemo(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.15 : 1), []);
  useFrame(({ clock }) => room.update(clock.elapsedTime * pace));
  return (
    <>
      <primitive attach="background" object={room.background} />
      <primitive object={room.object} />
    </>
  );
}
