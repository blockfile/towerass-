import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useMe } from '../lib/me.js';
import { lookOf } from '../three/actor.js';
import Stage from '../three/Stage.jsx';
import { buildTown } from '../three/town.js';
import { resetTown } from './store.js';
import { Town } from './world.js';

function Scene({ town, scenery }) {
  // Before the scene's own passes, so that everything drawn in a frame belongs to the same moment.
  useFrame(({ camera, size, clock }, dt) => {
    town.update(dt, clock.elapsedTime, camera, size);
    scenery.update(clock.elapsedTime, camera, town.focus);
  }, -1);
  // After the picture is finished (the Stage draws at priority 1).
  useFrame(({ gl }) => town.rendered(gl), 2);
  return (
    <>
      <primitive attach="background" object={scenery.background} />
      <primitive attach="fog" object={scenery.fog} />
      <primitive object={scenery.object} />
      <primitive object={town.root} />
    </>
  );
}

/** The town's canvas and the engine behind it. A file of its own, so that the page is there before three.js is. */
export default function TownView({ calm, from, onTown }) {
  const layer = useRef();
  const scene = useRef();
  const [now, setNow] = useState(null);
  const { data: me } = useMe();
  const character = me?.character;
  useEffect(() => {
    const town = now?.town;
    if (!town || town.me.characterId !== character?.id) return;
    const look = { ...lookOf(character.items), job: character.job, gender: character.gender };
    const body = town.me.body;
    if (JSON.stringify(body.look) !== JSON.stringify(look)) town.crowd.dress(body, look);
  }, [character, now]);
  useEffect(() => {
    resetTown();
    let made = null;
    const build = () => {
      const scenery = buildTown({ calm });
      const town = new Town({ layer: layer.current, scene: scene.current, calm, from });
      made = { town, scenery };
      setNow(made);
      onTown(town);
      town.rehearse();
      if (import.meta.env.DEV) window.town = town;
    };
    // Building keeps the browser busy for a moment: let it draw the loading screen first.
    const wait = setTimeout(build, 40);
    return () => {
      clearTimeout(wait);
      if (!made) return;
      made.town.close();
      if (import.meta.env.DEV) window.town = null;
      made.scenery.dispose();
      setNow(null);
      onTown(null);
    };
  }, [calm, from, onTown]);
  return (
    <>
      <div ref={scene} className="town-scene absolute inset-0">
        {now && <Stage monitor="town" camera={{ fov: 50, near: 0.3, far: 3200 }} bloom={0.5} large><Scene {...now} /></Stage>}
      </div>
      <div ref={layer} className="town-layer" aria-hidden="true" />
    </>
  );
}
