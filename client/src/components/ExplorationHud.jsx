import { useEffect, useState } from 'react';
import { usePhoneScreen } from '../lib/hooks.js';
import { PRESETS, setGraphics, useGraphics } from '../lib/graphics.js';
import { FRAME_LIMITS, setPerformance, usePerformance } from '../lib/frameRate.js';
import './exploration.css';

const MODES = {
  Minimal: 'Icon shortcuts, essential vitals and a clear view of the Tower.',
  Compact: 'Smaller panels with the full set of shortcuts.',
  Standard: 'Full details, portraits and destination labels.',
  Immersive: 'Fade the panels after 6 seconds of inactivity. Move or tap to bring them back.',
};
const KEY = 'ascension.explorationHud';

export function useExplorationHud(scene) {
  const phone = usePhoneScreen();
  const [savedMode, setMode] = useState(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (Object.hasOwn(MODES, saved)) return saved;
    } catch { /* Session preferences still work. */ }
    return null;
  });
  const mode = savedMode ?? (phone ? 'Minimal' : 'Standard');
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!scene || mode !== 'Immersive') return;
    let timer;
    const wake = () => {
      clearTimeout(timer);
      setIdle(false);
      timer = setTimeout(() => setIdle(true), 6000);
    };
    const events = ['pointermove', 'pointerdown', 'keydown', 'focusin', 'wheel', 'scroll'];
    events.forEach(name => window.addEventListener(name, wake, { passive: true, capture: true }));
    wake();
    return () => {
      events.forEach(name => window.removeEventListener(name, wake, true));
      clearTimeout(timer);
    };
  }, [scene, mode]);
  const change = value => {
    setIdle(false);
    setMode(value);
    try { localStorage.setItem(KEY, value); } catch { /* Session only. */ }
  };
  return { mode, change, idle: !!scene && mode === 'Immersive' && idle };
}

const RATE_NAMES = { 0: 'Unlimited', 30: 'Battery Saver', 60: 'Balanced', 90: 'Smooth', 120: 'Ultra Smooth' };

export function PerformanceSettings() {
  const { limit, adaptive, meter } = usePerformance();
  return <fieldset className="fps-options">
    <legend>Frame rate <span>{RATE_NAMES[limit]}</span></legend>
    <div className="fps-options-row">
      {FRAME_LIMITS.map(rate => <label key={rate}>
        <input type="radio" className="sr-only" name="fps" checked={limit === rate}
          value={rate} onChange={() => setPerformance({ limit: rate })} />
        {rate || '∞'}<small>{rate ? 'FPS' : 'No cap'}</small>
      </label>)}
    </div>
    <p>{limit ? 'Up to ' + limit + ' FPS' : 'Runs as fast as your browser allows'}. Actual FPS depends on your device and screen.</p>
    <label className="fps-toggle">
      <input type="checkbox" checked={adaptive} onChange={e => setPerformance({ adaptive: e.target.checked })} />
      Adaptive graphics
    </label>
    <p>Adjusts 3D resolution, distant scenery and particles to keep fights smooth.</p>
    <label className="fps-toggle">
      <input type="checkbox" checked={meter} onChange={e => setPerformance({ meter: e.target.checked })} />
      Show FPS and ping
    </label>
  </fieldset>;
}

export function GraphicsSettings() {
  const { choice, name, preset } = useGraphics();
  return <fieldset className="exploration-options">
    <legend>Graphics</legend>
    <div>{['Auto', ...Object.keys(PRESETS)].map(option =>
      <label key={option}>
        <input type="radio" name="graphics" checked={option === choice} value={option} onChange={() => setGraphics(option)} />
        {option}
      </label>
    )}</div>
    <p aria-live="polite">{choice === 'Auto' && name + ' · '}{preset.description}</p>
  </fieldset>;
}

export function HudSettings({ hud }) {
  return <fieldset className="exploration-options">
    <legend>Town &amp; Tower HUD</legend>
    <div>{Object.keys(MODES).map(name =>
      <label key={name}>
        <input type="radio" name="hud-style" value={name} checked={name === hud.mode} onChange={() => hud.change(name)} />
        {name}
      </label>
    )}</div>
    <p aria-live="polite">{MODES[hud.mode]}</p>
  </fieldset>;
}
