import { useEffect, useState } from 'react';
import { useFight } from '../fight/store.js';
import { scoreFor } from '../fight/music.js';
import { listenForSound, setScene, setSound, setVolume, sfx, soundLevels, soundOn, unlockSound } from '../fight/sound.js';

/** Follow the underlying place even while the player has opened a panel over it. */
export function Soundscape({ path }) {
  const stage = useFight((s) => {
    if (s.phase === 'over') return 'won';
    if (s.boss?.miniboss) return s.boss.miniRageAt ? 'rage' : 'boss';
    return s.stage === 'boss' && s.boss?.rageAt ? 'rage' : s.stage;
  });
  const theme = ['/', '/enter', '/create'].includes(path) ? null : scoreFor(path, stage);
  useEffect(listenForSound, []);
  useEffect(() => setScene(theme), [theme]);
  return null;
}

export default function AudioSettings() {
  const [enabled, setEnabled] = useState(soundOn);
  const [levels, change] = useState(soundLevels);
  const toggle = () => {
    unlockSound();
    setSound(!enabled);
    setEnabled(!enabled);
  };
  const adjust = (id, value) => {
    unlockSound();
    setVolume(id, value);
    change(soundLevels());
  };
  return (
    <fieldset className="mt-4 grid gap-2 border-t border-dusk-700 pt-3">
      <legend className="sr-only">Audio settings</legend>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl">Audio</h3>
        <button type="button" className="sound-toggle min-h-9 font-semibold text-gold" aria-label="Game sound" aria-pressed={enabled} onClick={toggle}>{enabled ? 'Sound on' : 'Sound off'}</button>
      </div>
      {Object.entries({ music: 'Music', effects: 'Effects' }).map(([id, label]) => (
        <label key={id} className="grid min-h-8 grid-cols-[4rem_minmax(0,1fr)_3rem] items-center gap-2">
          {label}
          <input type="range" min="0" max="100" className="sound-range min-w-0 w-full" style={{ '--level': levels[id] + '%' }} aria-label={label + ' volume'} disabled={!enabled} value={levels[id]}
            onChange={(e) => adjust(id, e.currentTarget.valueAsNumber)}
            onPointerUp={() => { if (id === 'effects') sfx.boon(); }} />
          <span className="text-right text-sm text-bone-dim tabular-nums">{levels[id]}%</span>
        </label>
      ))}
    </fieldset>
  );
}
