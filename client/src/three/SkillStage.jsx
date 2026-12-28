import { useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import Stage from './Stage.jsx';
import { SkillRehearsal } from './skillRehearsal.js';

function HealthBar({ demo, target, color }) {
  const bar = useRef(null);
  const fill = useRef(null);
  useFrame(({ camera }) => {
    const scene = demo.current;
    const actor = scene?.[target];
    bar.current.visible = Boolean(actor?.object.visible);
    if (!bar.current.visible) return;
    actor.at(1, bar.current.position).setY(2.56);
    bar.current.quaternion.copy(camera.quaternion);
    fill.current.scale.x = scene.hp[target];
    fill.current.position.x = (scene.hp[target] - 1) / 2;
  });
  return (
    <group ref={bar}>
      <mesh>
        <planeGeometry args={[1.06, .145]} />
        <meshBasicMaterial color="#081424" toneMapped={false} />
      </mesh>
      <mesh ref={fill} position={[0, 0, .01]}>
        <planeGeometry args={[1, .078]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Practice({ classId, look, steps, play, take, report, progress }) {
  const demo = useRef(null);
  const { scene, camera, size, invalidate } = useThree();

  useLayoutEffect(() => {
    const solo = steps.every(step => step.target === 'self');
    const distance = Math.max(6.25, (solo ? 6.5 : 10.9) * size.height / size.width);
    camera.position.set(0, 1.14 + distance * .31, distance);
    camera.lookAt(0, 1.14, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, steps, invalidate]);

  useLayoutEffect(() => {
    const current = new SkillRehearsal(scene, camera, classId, look);
    demo.current = current;
    return () => {
      current.dispose();
      demo.current = null;
    };
  }, [scene, camera, classId, look]);

  useLayoutEffect(() => {
    demo.current.start(steps, play, report);
    invalidate();
  }, [scene, camera, classId, look, steps, play, take, report, invalidate]);

  useFrame((_, delta) => {
    const current = demo.current;
    if (!current) return;
    const running = current.update(Math.min(delta, .05) * .82);
    const fraction = current.end ? Math.min(1, current.time / current.end) : 0;
    if (progress.current) progress.current.style.transform = 'scaleX(' + fraction + ')';
    if (running) invalidate();
  });

  return (
    <>
      <HealthBar demo={demo} target="enemy" color="#ff987d" />
      <HealthBar demo={demo} target="ally" color="#66edbe" />
    </>
  );
}

export default function SkillStage(props) {
  return (
    <Stage transparent shadows={false} camera={{ fov: 32 }} frameloop="demand">
      <hemisphereLight args={['#c5d7ff', '#614762', 1.7]} />
      <directionalLight position={[3, 5, 4]} color="#ffd9b0" intensity={3} />
      <directionalLight position={[-4, 3, -4]} color="#5cc8b0" intensity={4} />
      <mesh position={[0, -.11, 0]} scale={[1, 1, .57]}>
        <cylinderGeometry args={[3.32, 3.48, .21, 32]} />
        <meshStandardMaterial color="#394667" flatShading />
      </mesh>
      {[2.94, 3.04, 3.29].map((r, i) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} scale={[1, .57, 1]}>
          <ringGeometry args={[r - (i === 1 ? .036 : .016), r, 32]} />
          <meshBasicMaterial color={i === 1 ? '#ba925e' : '#869eca'} />
        </mesh>
      ))}
      <Practice {...props} />
    </Stage>
  );
}
