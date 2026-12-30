import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FrameBudget, mobileResolution, useGraphics } from '../lib/graphics.js';

// Positive-priority frame callbacks (including the fight load check) take
// over automatic rendering. Keep the same draw slot with bloom disabled.
function Direct() {
  useFrame(({ gl, scene, camera }) => gl.render(scene, camera), 1);
  return null;
}

/** Renders through bloom. Only colours brighter than 1 glow, which means only glowMaterial() surfaces do. */
function Post({ strength, radius, samples }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const { composer, bloom } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    const b = new UnrealBloomPass(new THREE.Vector2(1, 1), strength, radius, 1);
    c.addPass(b);
    c.addPass(new OutputPass());
    return { composer: c, bloom: b };
  }, [gl, scene, camera, samples]);
  useEffect(() => {
    bloom.strength = strength;
    bloom.radius = radius;
  }, [bloom, strength, radius]);
  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, viewport.dpr]);
  useEffect(() => () => {
    for (const pass of composer.passes) pass.dispose();
    composer.dispose();
  }, [composer]);
  useFrame((_, dt) => composer.render(dt), 1);
  return null;
}

/**
 * Asks for all shaders of a large scene at once and draws nothing until they are there. The graphics driver then prepares
 * them side by side; drawn straight away, the first picture would wait for each of them in turn.
 */
function Patience({ hdr, samples }) {
  const { gl, scene, camera, setFrameloop } = useThree();
  useLayoutEffect(() => {
    let gone = false;
    setFrameloop('never');
    // Shaders for a picture that goes through bloom are not the ones for the bare canvas.
    const target = hdr ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples }) : null;
    if (target) gl.setRenderTarget(target);
    const compiled = gl.compileAsync(scene, camera);
    if (target) gl.setRenderTarget(null);
    target?.dispose();
    compiled.then(() => !gone && setFrameloop('always'));
    return () => {
      gone = true;
    };
  }, [gl, scene, camera, setFrameloop, hdr, samples]);
  return null;
}

function subscribeSize(update) {
  window.addEventListener('resize', update);
  return () => window.removeEventListener('resize', update);
}
const screenArea = () => window.innerWidth * window.innerHeight;

// Keep the adaptive value in the Canvas prop. Otherwise Fiber can restore the
// original resolution every time the HUD updates or the phone rotates.
function AdaptiveResolution({ min, max, density, onChange }) {
  const budget = useMemo(() => new FrameBudget(min, max), [min, max]);
  useFrame((_, dt) => {
    const next = budget.sample(dt, density);
    if (next !== density) onChange(next);
  });
  return null;
}

/**
 * The one canvas wrapper every 3D view uses. Fills its parent.
 *   camera   { position, fov, near, far }
 *   children R3F scene content
 *   large    a whole town: its shaders are prepared before the first picture
 */
export default function Stage({ children, camera, bloom = 0.55, bloomRadius = 0.55, shadows = true, exposure = 1.1, className = '', transparent = false, large = false, ...rest }) {
  const { name, choice, preset } = useGraphics();
  const touch = matchMedia('(pointer: coarse)').matches;
  const direct = touch && name !== 'High';
  const hdr = !transparent && preset.bloom && !direct;
  const area = useSyncExternalStore(subscribeSize, screenArea);
  const { min, start, max } = mobileResolution(name, window.devicePixelRatio || 1, area);
  const adaptive = direct && choice === 'Auto' && !transparent && min < max;
  const [scale, setScale] = useState(null);
  useLayoutEffect(() => setScale(null), [name, choice, min, max]);
  const density = adaptive ? Math.min(max, Math.max(min, scale ?? start)) : max;
  // Phone High keeps bloom. Budget fewer multisamples for its larger HDR buffers.
  const samples = touch ? Math.min(2, preset.samples) : preset.samples;
  return (
    <div className={`absolute inset-0 ${className}`} data-graphics={name}>
      <Canvas
        shadows={shadows && preset.shadows ? { type: THREE.PCFShadowMap } : false}
        dpr={touch ? density : [1, preset.density]}
        camera={{ fov: 40, near: 0.1, far: 400, ...camera }}
        gl={{ antialias: touch || (transparent && preset.shadows), powerPreference: 'high-performance', alpha: transparent, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure }}
        {...rest}
      >
        {children}
        {adaptive && <AdaptiveResolution min={min} max={max} density={density} onChange={setScale} />}
        {hdr ? <Post strength={bloom} radius={bloomRadius} samples={samples} /> : <Direct />}
        {large && <Patience hdr={hdr} samples={samples} />}
      </Canvas>
    </div>
  );
}
