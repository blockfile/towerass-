import { useEffect, useState } from 'react';
import { usePhoneScreen } from '../lib/hooks.js';
import { PRESETS, setGraphics, useGraphics } from '../lib/graphics.js';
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

export function HudSettings({ hud }) {
  const { choice, name, preset } = useGraphics();
  return <>
  <fieldset className="exploration-options">
    <legend>Graphics</legend>
    <div>{['Auto', ...Object.keys(PRESETS)].map(option =>
      <label key={option}>
        <input type="radio" name="graphics" checked={option === choice} value={option} onChange={() => setGraphics(option)} />
        {option}
      </label>
    )}</div>
    <p aria-live="polite">{choice === 'Auto' && name + ' · '}{preset.description}</p>
  </fieldset>
  <fieldset className="exploration-options">
    <legend>Town &amp; Tower HUD</legend>
    <div>{Object.keys(MODES).map(name =>
      <label key={name}>
        <input type="radio" name="hud-style" value={name} checked={name === hud.mode} onChange={() => hud.change(name)} />
        {name}
      </label>
    )}</div>
    <p aria-live="polite">{MODES[hud.mode]}</p>
  </fieldset>
  </>;
}
