import { useEffect, useLayoutEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ENEMIES } from '@ascension/shared';
import { useReducedMotion } from '../lib/hooks.js';
import { Actor } from './actor.js';
import { frameActor } from './portrait.js';
import { loadFoe } from './foes/index.js';
import Stage from './Stage.jsx';

function Figure({ kind, look, still }) {
  const { scene, camera, invalidate } = useThree();
  const [model, setModel] = useState(null);
  useLayoutEffect(() => {
    let actor, released = false;
    const build = async () => {
      if (ENEMIES[kind]) await loadFoe(kind);
      if (released) return;
      actor = new Actor(kind, { look }).place(0, 0, .3);
      actor.shadow.visible = false;
      actor.update(0, .6);
      scene.add(actor.object);
      frameActor(actor, camera, { onDais: !!ENEMIES[kind] });
      setModel(actor);
      invalidate();
    };
    build().catch(error => console.warn('Preview unavailable', error));
    return () => { released = true; actor?.dispose(); };
  }, [kind, look, camera, scene, invalidate]);
  useEffect(() => {
    if (still || !model) return;
    const interval = setInterval(() => { if (!document.hidden) invalidate(); }, ENEMIES[kind] ? 42 : 80);
    return () => clearInterval(interval);
  }, [model, invalidate, kind, still]);
  useFrame(({ clock }, dt) => {
    if (!model || still || !model.object.parent) return;
    const t = clock.elapsedTime;
    model.object.rotation.y = .3 + Math.sin(t * .85) * (ENEMIES[kind] ? .24 : .13);
    model.update(Math.min(dt, .1), t);
  });
  return null;
}

export default function LiveFigure({ kind, look, rim = '#89ebff' }) {
  const still = useReducedMotion();
  return <Stage transparent shadows={false} exposure={1.25} frameloop="demand" camera={{ fov:26, near:.1, far:80 }} className="live-figure">
    <hemisphereLight args={['#d4d5ff','#604155',1.9]} />
    <directionalLight position={[2,3,4]} color="#ffe2bb" intensity={3.3} />
    <directionalLight position={[-4,2,-3]} color={rim} intensity={4} />
    <Figure kind={kind} look={look} still={still} />
  </Stage>;
}
