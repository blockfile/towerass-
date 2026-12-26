import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { cx } from '../lib/format.js';
import Stage from '../three/Stage.jsx';
import { clamp, damp, lerp, smoothstep } from '../three/kit.js';
import { buildTown } from '../three/town.js';
import { TOP, floorAt, radiusAt } from '../three/tower.js';

/** Camera places: { eye, look, fov, side }. `side` slides the picture to the right, away from the words. */
const OVER_TOWN = { eye: [20, 24, 132], look: [0, 32, 0], fov: 54, side: 0.2 };
const IN_TOWN = { eye: [-16, 7, 100], look: [8, 9, 50], fov: 50, side: 0.2 };
/** The same for upright screens. */
const OVER_TOWN_TALL = { eye: [4, 24, 140], look: [0, 24, 0], fov: 62, side: 0 };
const IN_TOWN_TALL = { eye: [6, 7, 119], look: [0, 13, 0], fov: 62, side: 0 };

/** From above the roofs, around every region, to the open sky above the summit. p: 0 to 1. */
function climbing(p, tall) {
  const rise = p < 0.5 ? 2 * p * p * 0.86 + p * 0.14 : 1 - 2 * (1 - p) ** 2 * 0.86 - (1 - p) * 0.14;
  const y = lerp(22, TOP + 26, rise);
  const a = 0.42 + p * Math.PI * 2.15;
  const r = radiusAt(floorAt(Math.min(y, TOP - 1)));
  const near = lerp(62, 30 + r * 1.7, smoothstep(p, 0, 0.16));
  // Once, on the way, the view opens out to show how much is left.
  const wide = 1 + 0.8 * Math.exp(-(((p - 0.4) / 0.11) ** 2));
  const d = lerp(near, 46, smoothstep(p, 0.86, 1)) * wide * (tall ? lerp(1.85, 1.35, smoothstep(p, 0, 0.2)) : 1);
  const ahead = lerp(lerp(-7, 9, smoothstep(p, 0, 0.14)), -14, smoothstep(p, 0.82, 1));
  return { eye: [Math.sin(a) * d, y, Math.cos(a) * d], look: [0, y + ahead, 0], fov: 40, side: tall ? 0 : 0.2 };
}

const mix = (a, b, k) => ({
  eye: a.eye.map((v, i) => lerp(v, b.eye[i], k)),
  look: a.look.map((v, i) => lerp(v, b.look[i], k)),
  fov: lerp(a.fov, b.fov, k),
  side: lerp(a.side, b.side, k),
});
/** p: -1 looks over the town, 0 stands in it, 1 is above the summit. */
function pose(p, tall) {
  const inTown = tall ? IN_TOWN_TALL : IN_TOWN;
  if (p <= 0) return mix(tall ? OVER_TOWN_TALL : OVER_TOWN, inTown, smoothstep(p, -1, 0));
  return mix(inTown, climbing(p, tall), smoothstep(p, 0, 0.018));
}

function Scene({ town, climb, calm, onDrawn }) {
  const at = useRef(null);
  const frames = useRef(0);
  useFrame(({ camera, size, clock }, dt) => {
    const t = clock.elapsedTime;
    const target = clamp(climb.current, -1, 1);
    at.current = at.current === null ? target : damp(at.current, target, calm ? 14 : 4.5, Math.min(dt, 0.05));
    const { eye, look, fov, side } = pose(at.current, size.width / size.height < 0.9);
    camera.position.set(eye[0], eye[1] + (calm ? 0 : Math.sin(t * 0.3) * 0.3), eye[2]);
    camera.lookAt(...look);
    camera.fov = fov;
    camera.setViewOffset(size.width, size.height, -side * size.width, 0, size.width, size.height);
    town.update(t, camera);
    // The first pictures take a moment to prepare.
    if (++frames.current === 3) onDrawn();
  }, -1);
  return (
    <>
      <primitive attach="background" object={town.background} />
      <primitive attach="fog" object={town.fog} />
      <primitive object={town.object} />
    </>
  );
}

/** Lastlight and its Tower for the front page, with nobody in it. `climb.current` runs from -1 to 1, see pose(). */
export default function Vista({ climb, calm }) {
  const [town, setTown] = useState(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    let made = null;
    // Building keeps the browser busy for a moment: the words are drawn first.
    const wait = setTimeout(() => setTown((made = buildTown({ calm }))), 40);
    return () => {
      clearTimeout(wait);
      made?.dispose();
      setTown(null);
      setDrawn(false);
    };
  }, [calm]);
  if (!town) return null;
  return (
    <Stage camera={{ near: 0.5, far: 3200 }} bloom={0.55} large className={cx('transition-opacity duration-700', !drawn && 'opacity-0')}>
      <Scene town={town} climb={climb} calm={calm} onDrawn={() => setDrawn(true)} />
    </Stage>
  );
}
