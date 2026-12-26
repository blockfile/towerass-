import { useThree } from '@react-three/fiber';
import { ActorNode } from '../three/HeroView.jsx';
import Stage from '../three/Stage.jsx';

const ROOM = 1.5; // width one hero needs before neighbours start to overlap

/** Places heroes at the centres of equal columns, so page columns underneath line up with them. Narrow columns shrink them. */
function Row({ heroes }) {
  const width = useThree((s) => s.viewport.width);
  const step = width / heroes.length;
  const scale = Math.min(1, step / ROOM);
  return heroes.map((h, i) => h && (
    <group key={i} position={[(i + 0.5) * step - width / 2, 0, 0]} scale={scale}>
      <ActorNode kind={h.classId} look={h.look} yaw={h.yaw ?? 0} clip={h.clip} clipKey={h.clipKey} />
      <mesh position={[0, -0.07, 0]} receiveShadow>
        <cylinderGeometry args={[0.72, 0.82, 0.14, 10]} />
        <meshStandardMaterial color={h.lit ? '#a8653f' : '#4d3f70'} flatShading roughness={0.9} />
      </mesh>
    </group>
  ));
}

/**
 * Several heroes side by side in one canvas. heroes: [{ classId, look, clip, clipKey, lit } or null for a gap]
 * A new arrival gets a fresh canvas: in development React mounts a late node twice, and the first unmount takes the
 * actor out of the scene for good. Changes to a hero already standing there are applied in place.
 */
export default function LineUp({ heroes, className }) {
  return (
    <Stage key={heroes.map((h) => (h ? 1 : 0)).join('')} transparent className={className} camera={{ position: [0, 1.45, 11], fov: 15.6 }} onCreated={({ camera }) => camera.lookAt(0, 1.24, 0)}>
      <hemisphereLight args={['#b9a6ff', '#4a2a3a', 1.5]} />
      <directionalLight position={[4, 6, 6]} intensity={3} color="#ffd9b0" castShadow shadow-mapSize={[2048, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={4} shadow-camera-bottom={-2} shadow-bias={-0.0006} shadow-normalBias={0.03} />
      <directionalLight position={[-5, 3, -5]} intensity={4} color="#5cc8b0" />
      <Row heroes={heroes} />
    </Stage>
  );
}
