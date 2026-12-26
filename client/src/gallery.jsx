/**
 * Development page for looking at models without playing. Not part of the production build.
 *   /gallery.html?kind=wolf,golem&clip=attack&t=0.3     freeze a clip at a time; omit t to loop
 *   &rarity=epic&region=forest  gear for heroes   &yaw=0.6  &dist=7  &y=1
 *   &pitch=50&dist=13           look down, as the fight camera does
 *   &palette=main,dark,accent,glow (hex without #)  &adorn=crown,wings   recolour and dress monsters
 *   &pose=attack:-1,heavy:1;hit:1   drive animate() directly, one pose per slot   &stats=1 prints triangles and draw calls
 */
import { useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { useFrame } from '@react-three/fiber';
import { Actor } from './three/actor.js';
import { ENEMIES } from '@ascension/shared';
import { disposeTree } from './three/kit.js';
import { MONSTERS } from './three/monsters.js';
import Stage from './three/Stage.jsx';
import './gallery.css';

const q = new URLSearchParams(location.search);
const kinds = (q.get('kind') ?? 'warrior,assassin,mage,cleric,bard').split(',');
const num = (k, d) => Number(q.get(k) ?? d);
const gear = { rarity: q.get('rarity') ?? 'uncommon', region: q.get('region') ?? 'entrance', enhance: num('enhance', 0) };
const look = q.get('bare') ? {} : { weapon: gear, armor: gear, helmet: gear, gloves: gear, boots: gear };

const paletteParam = q.get('palette')?.split(',').map((c) => `#${c}`);
const variant = { palette: paletteParam && Object.fromEntries(['main', 'dark', 'accent', 'glow'].map((k, i) => [k, paletteParam[i]])), adorn: q.get('adorn')?.split(',') };
const poses = q.get('pose')?.split(';').map((set) => Object.fromEntries(set.split(',').map((x) => x.split(':')).map(([k, v]) => [k, Number(v)])));

/** A monster straight from its builder, without an Actor. */
function rawMonster(kind, i) {
  const e = ENEMIES[kind];
  const m = MONSTERS[e?.model ?? kind]({ palette: variant.palette ?? e?.palette, adorn: variant.adorn ?? e?.adorn });
  m.object.scale.setScalar(e?.scale ?? 1);
  m.update = (dt, time) => m.animate({ time, attack: 0, heavy: false, cast: 0, guard: 0, hit: 0, death: 0, ...poses?.[i % poses.length] });
  m.place = (x, z, yaw) => {
    m.object.position.set(x, 0, z);
    m.object.rotation.y = yaw;
    return m;
  };
  m.dispose = () => disposeTree(m.object);
  if (q.get('stats')) {
    let tris = 0;
    let calls = 0;
    m.object.traverse((o) => {
      if (!o.isMesh) return;
      calls++;
      tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    });
    console.warn(`${kind}: ${tris} triangles, ${calls} meshes, height ${m.height}, radius ${m.radius}`);
  }
  return m;
}
const build = (k, i) => (MONSTERS[ENEMIES[k]?.model ?? k] && (poses || paletteParam || variant.adorn || q.get('stats')) ? rawMonster(k, i) : new Actor(k, { look, elite: !!q.get('elite') }));

function Lineup() {
  const actors = useMemo(() => kinds.map((k, i) => build(k, i).place((i - (kinds.length - 1) / 2) * num('gap', 1.7), 0, num('yaw', 0.45))), []);
  useFrame(({ clock }, dt) => {
    for (const a of actors) {
      const clip = a.play && q.get('clip');
      if (clip && q.has('t')) {
        if (!a.frozen) a.play(clip);
        a.frozen = true;
        a.clipTime = num('t', 0);
        a.update(0, 1.2);
      } else {
        if (clip && !a.clip) a.play(clip);
        a.update(Math.min(dt, 0.05), poses ? 1.2 : clock.elapsedTime);
      }
    }
  });
  return actors.map((a, i) => <primitive key={i} object={a.object} />);
}

const y = num('y', 1);
const dist = num('dist', 6 + kinds.length * 0.8);
const pitch = q.has('pitch') ? (num('pitch', 50) * Math.PI) / 180 : null;
const eye = pitch === null ? [0, y + 0.7, dist] : [0, y + Math.sin(pitch) * dist, Math.cos(pitch) * dist];
createRoot(document.getElementById('root')).render(
  <Stage camera={{ position: eye, fov: 32 }} onCreated={({ camera }) => camera.lookAt(0, y, 0)}>
    <color attach="background" args={['#3a2d58']} />
    <hemisphereLight args={['#b9a6ff', '#4a2a3a', 1.5]} />
    <directionalLight position={[3, 5, 4]} intensity={3} color="#ffd9b0" castShadow shadow-normalBias={0.03} />
    <directionalLight position={[-4, 3, -4]} intensity={4} color="#5cc8b0" />
    <mesh rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[12, 40]} /><meshStandardMaterial color="#4a3b6b" /></mesh>
    <Lineup />
  </Stage>,
);
