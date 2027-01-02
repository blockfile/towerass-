import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { buildArena } from './arena.js';
import { buildSpan } from './shatteredSpan.js';

/**
 * Everything on a floor except the fighters: ground, scenery, light, sky, fog and moving air.
 * Place it inside a <Stage>. The fight takes place on a flat disc of radius 12 at the origin.
 *   <Arena floorId={1..100} />
 */
export default function Arena({ floorId, game }) {
  const arena = useMemo(() => game?.onSpan ? buildSpan() : buildArena(floorId, !game?.arenaMode), [floorId, game?.onSpan, game?.arenaMode]);
  useEffect(() => () => arena.dispose(), [arena]);
  // Drifting air and water slow right down for people who ask for less motion.
  const pace = useMemo(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1), []);
  const sun = useMemo(() => {
    const light = arena.object.children.find((o) => o.isDirectionalLight && o.castShadow);
    return light && { light, offset: light.position.clone() };
  }, [arena]);
  useFrame(({ scene, clock, camera }) => {
    camera = game?.view?.activeLens ?? camera;
    const field = game?.path?.follow && game.me ? game.path : null;
    const viewer = (field?.site || arena).viewer?.value;
    if (viewer) {
      if (game?.view?.close && game.me && !game.path?.climb) viewer.set(game.me.x, 1.18, game.me.z);
      else viewer.set(0, 0, 0);
    }
    scene.background = field ? field.site.background : arena.background;
    scene.fog = field ? field.site.fog : arena.fog;
    arena.object.visible = !field;
    if (field) {
      field.follow(game.me, camera);
      return;
    }
    if (sun) {
      const p = (game?.path || game?.onSpan) && game.me;
      sun.light.target.position.set(p?.x ?? 0, 0, p?.z ?? 0);
      sun.light.target.updateMatrixWorld();
      sun.light.position.copy(sun.offset).add(sun.light.target.position);
    }
    arena.update(clock.elapsedTime * pace, camera);
  });
  return (
    <>
      <primitive attach="background" object={arena.background} />
      <primitive attach="fog" object={arena.fog} />
      <primitive object={arena.object} />
    </>
  );
}
