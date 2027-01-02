import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FrameBudget, resolutionRange, useGraphics } from '../lib/graphics.js';
import { FramePacer, usePerformance } from '../lib/frameRate.js';
import { net } from '../net/socket.js';
import './performance.css';

// Positive-priority frame callbacks (including the fight load check) take
// over automatic rendering. Keep the same draw slot with bloom disabled.
function Direct({ renderView }) {
  useFrame(({ gl, scene, camera }) => gl.render(scene, renderView?.activeLens ?? camera), 1);
  return null;
}

/** Renders through bloom. Only colours brighter than 1 glow, which means only glowMaterial() surfaces do. */
function Post({ renderView, strength, radius, samples }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const { composer, bloom, render } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    const c = new EffectComposer(gl, target);
    const render = new RenderPass(scene, camera);
    c.addPass(render);
    const b = new UnrealBloomPass(new THREE.Vector2(1, 1), strength, radius, 1);
    c.addPass(b);
    c.addPass(new OutputPass());
    return { composer: c, bloom: b, render };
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
  useFrame((_, dt) => {
    render.camera = renderView?.activeLens ?? camera;
    composer.render(dt);
  }, 1);
  return null;
}

// Drive the whole Fiber root once per accepted frame. Skipping only gl.render
// would still run animation, camera and particle updates at display speed.
function GameLoop({ large, hdr, samples, limit, adaptive, min, max, density, onChange, meter }) {
  const advance = useThree(s => s.advance);
  const gl = useThree(s => s.gl);
  const scene = useThree(s => s.scene);
  const camera = useThree(s => s.camera);
  const clock = useThree(s => s.clock);
  const budget = useMemo(() => new FrameBudget(min, max), [min, max, limit, adaptive]);
  const settings = useRef();
  useLayoutEffect(() => {
    settings.current = { limit, adaptive, budget, density };
  }, [limit, adaptive, budget, density]);
  useLayoutEffect(() => {
    const pace = new FramePacer();
    let frame, gone = false, last, start, count = 0;
    const draw = now => {
      if (gone) return;
      frame = requestAnimationFrame(draw);
      const { limit, adaptive, budget, density } = settings.current;
      if (document.hidden || !pace.due(now, limit)) return;
      const dt = last === undefined ? 0 : (now - last) / 1000;
      last = now;
      if (adaptive) {
        const next = budget.sample(dt, density, pace.target);
        if (next !== density) onChange(next);
      }
      camera.userData.adaptive = adaptive;
      camera.userData.detail = adaptive ? budget.pressure : 0;
      // With frameloop="never" Fiber's clock expects elapsed seconds.
      advance(clock.elapsedTime + Math.min(dt, .25), false);
      if (!meter.current || start === undefined || dt > .25) {
        count = 0;
        start = now;
      } else {
        count++;
        if (now - start >= 1000) {
          const fps = Math.round(count * 1000 / (now - start));
          const ping = net.latency();
          meter.current.textContent = fps + ' FPS  ·  ' + (ping ?? '—') + ' ms';
          count = 0;
          start = now;
        }
      }
    };
    const begin = () => { if (!gone) frame = requestAnimationFrame(draw); };
    if (large) {
      // Town compiles its shaders against the actual output format before
      // showing the first frame. Changing the FPS limit never repeats this.
      const target = hdr ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples }) : null;
      if (target) gl.setRenderTarget(target);
      const compiled = gl.compileAsync(scene, camera);
      if (target) gl.setRenderTarget(null);
      target?.dispose();
      compiled.then(begin, begin);
    } else begin();
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
    };
  }, [advance, camera, clock, gl, hdr, large, meter, onChange, samples, scene]);
  return null;
}

function subscribeSize(update) {
  window.addEventListener('resize', update);
  return () => window.removeEventListener('resize', update);
}
const screenArea = () => window.innerWidth * window.innerHeight;

/**
 * The one canvas wrapper every 3D view uses. Fills its parent.
 *   camera   { position, fov, near, far }
 *   children R3F scene content
 *   large    a whole town: its shaders are prepared before the first picture
 */
export default function Stage({ children, camera, renderView, bloom = 0.55, bloomRadius = 0.55, shadows = true, exposure = 1.1, className = '', transparent = false, large = false, frameloop = 'always', monitor = false, ...rest }) {
  const { name, choice, preset } = useGraphics();
  const prefs = usePerformance();
  const meter = useRef(null);
  const showMeter = monitor && prefs.meter;
  useEffect(() => showMeter ? net.watchLatency() : undefined, [showMeter]);
  const touch = matchMedia('(pointer: coarse)').matches;
  const direct = touch && name !== 'High';
  const hdr = !transparent && preset.bloom && !direct;
  const area = useSyncExternalStore(subscribeSize, screenArea);
  const { min, start, max } = resolutionRange(name, touch, window.devicePixelRatio || 1, area);
  const adaptive = prefs.adaptive && !transparent;
  const [scale, setScale] = useState(null);
  useLayoutEffect(() => setScale(null), [name, choice, min, max, prefs.limit, adaptive]);
  const density = adaptive ? Math.min(max, Math.max(min, scale ?? start)) : max;
  // Phone High keeps bloom. Budget fewer multisamples for its larger HDR buffers.
  const samples = touch ? Math.min(2, preset.samples) : preset.samples;
  return (
    <div className={`absolute inset-0 ${className}`} data-graphics={name}>
      <Canvas
        shadows={shadows && preset.shadows ? { type: THREE.PCFShadowMap } : false}
        frameloop={frameloop === 'always' ? 'never' : frameloop}
        dpr={density}
        camera={{ fov: 40, near: 0.1, far: 400, ...camera }}
        gl={{ antialias: touch || (transparent && preset.shadows), powerPreference: 'high-performance', alpha: transparent, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure }}
        {...rest}
      >
        {children}
        {frameloop === 'always' && <GameLoop large={large} hdr={hdr} samples={samples} limit={prefs.limit}
          adaptive={adaptive} min={min} max={max} density={density} onChange={setScale} meter={meter} />}
        {hdr ? <Post renderView={renderView} strength={bloom} radius={bloomRadius} samples={samples} /> : <Direct renderView={renderView} />}
      </Canvas>
      {showMeter && <span className="frame-meter" data-view={monitor} ref={meter}>— FPS · — ms</span>}
    </div>
  );
}
