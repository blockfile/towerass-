import { useEffect, useLayoutEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { useGraphics } from '../lib/graphics.js';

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
function Patience() {
  const { gl, scene, camera, setFrameloop } = useThree();
  useLayoutEffect(() => {
    let gone = false;
    setFrameloop('never');
    // Shaders for a picture that goes through bloom are not the ones for the bare canvas.
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    gl.setRenderTarget(target);
    const compiled = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    target.dispose();
    compiled.then(() => !gone && setFrameloop('always'));
    return () => {
      gone = true;
    };
  }, [gl, scene, camera, setFrameloop]);
  return null;
}

/**
 * The one canvas wrapper every 3D view uses. Fills its parent.
 *   camera   { position, fov, near, far }
 *   children R3F scene content
 *   large    a whole town: its shaders are prepared before the first picture
 */
export default function Stage({ children, camera, bloom = 0.55, bloomRadius = 0.55, shadows = true, exposure = 1.1, className = '', transparent = false, large = false, ...rest }) {
  const { name, preset } = useGraphics();
  return (
    <div className={`absolute inset-0 ${className}`} data-graphics={name}>
      <Canvas
        shadows={shadows && preset.shadows ? { type: THREE.PCFShadowMap } : false}
        dpr={[1, preset.density]}
        camera={{ fov: 40, near: 0.1, far: 400, ...camera }}
        gl={{ antialias: transparent && preset.shadows, powerPreference: 'high-performance', alpha: transparent, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure }}
        {...rest}
      >
        {children}
        {!transparent && preset.bloom ? <Post strength={bloom} radius={bloomRadius} samples={preset.samples} /> : <Direct />}
        {large && <Patience />}
      </Canvas>
    </div>
  );
}
