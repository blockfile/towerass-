import { useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/** Renders through bloom. Only colours brighter than 1 glow, which means only glowMaterial() surfaces do. */
function Post({ strength, radius }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const { composer, bloom } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    const b = new UnrealBloomPass(new THREE.Vector2(1, 1), strength, radius, 1);
    c.addPass(b);
    c.addPass(new OutputPass());
    return { composer: c, bloom: b };
  }, [gl, scene, camera]);
  useEffect(() => {
    bloom.strength = strength;
    bloom.radius = radius;
  }, [bloom, strength, radius]);
  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, viewport.dpr]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame((_, dt) => composer.render(dt), 1);
  return null;
}

/**
 * The one canvas wrapper every 3D view uses. Fills its parent.
 *   camera   { position, fov, near, far }
 *   children R3F scene content
 */
export default function Stage({ children, camera, bloom = 0.55, bloomRadius = 0.55, shadows = true, exposure = 1.1, className = '', transparent = false, ...rest }) {
  return (
    <div className={`absolute inset-0 ${className}`}>
      <Canvas
        shadows={shadows ? { type: THREE.PCFShadowMap } : false}
        dpr={[1, 1.75]}
        camera={{ fov: 40, near: 0.1, far: 400, ...camera }}
        gl={{ antialias: false, powerPreference: 'high-performance', alpha: transparent, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure }}
        {...rest}
      >
        {children}
        {!transparent && <Post strength={bloom} radius={bloomRadius} />}
      </Canvas>
    </div>
  );
}
