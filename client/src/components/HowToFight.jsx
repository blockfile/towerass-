import { useState } from 'react';
import { HP_REGEN, leadOf } from '@ascension/shared';
import { useMedia } from '../lib/hooks.js';
import { SLOT_KEYS } from '../lib/format.js';
import { seconds } from '../lib/tower.js';
import { Button, Dialog } from './ui.jsx';

const KEYS = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['Shift'], 'Dodge'],
  [['Space'], 'Jump on roads, dodge in rooms'],
  [['Mouse'], 'Aim'],
  [SLOT_KEYS, 'Skills'],
  [['Left click'], 'Attack'],
  [['Z', 'X', 'G'], 'HP, MP, Full MP'],
  [['Right click'], 'Parry'],
  [['Tab'], 'Sprint while travelling'],
];

const FLOOR_MARK = 'polygon(50% 0, 85% 15%, 100% 50%, 85% 85%, 50% 100%, 15% 85%, 0 50%, 15% 15%)';
/** A ground warning seen from above. gold: it can be parried. */
export function Warning({ gold = false, className = 'size-20' }) {
  const c = gold ? '#ffd166' : '#ff4d5e';
  return (
    <span aria-hidden="true" className={`relative block shrink-0 ${className}`}>
      <span className="absolute inset-0" style={{ clipPath: FLOOR_MARK, background: c }} />
      <span className="absolute inset-[4%]" style={{ clipPath: FLOOR_MARK, background: `color-mix(in oklab, ${c} 34%, #241b3d)` }} />
      <span className="absolute inset-[30%]" style={{ clipPath: FLOOR_MARK, background: c }} />
    </span>
  );
}

function Key({ children }) {
  return <kbd className="slab inline-grid min-h-8 min-w-8 place-items-center px-2.5 font-body text-sm font-bold [--cut:6px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-700)]">{children}</kbd>;
}

function Guide({ open, onClose, onStart, floorId, label }) {
  const touch = useMedia('(hover: none) and (pointer: coarse)');
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="How to fight"
      className="sm:w-[38rem] sm:max-w-[38rem]"
      actions={onStart ? <><Button onClick={onClose}>Not yet</Button><Button variant="primary" onClick={onStart}>{label}</Button></> : <Button onClick={onClose}>Close</Button>}
    >
      <p className="mb-4"><strong>Find the stair.</strong> Move through the passages or tap a route to walk there. Clear each room to open its gate. Coins and crowns pay on victory. Hearts and swords help until the boss falls. Walk up to glowing jars for extra gold.</p>
      <ul className="grid gap-4">
        <li className="flex items-center gap-4">
          <Warning className="size-16" />
          <p><strong>Red means get away.</strong> The shape on the ground is where the blow lands. Step out of it or dodge through it.</p>
        </li>
        <li className="flex items-center gap-4">
          <Warning gold className="size-16" />
          <p><strong>Gold can be parried.</strong> Parry it to stop the blow and wear the boss down until it breaks.</p>
        </li>
      </ul>
      <p className="mt-4"><strong>Long fights.</strong> After 7 minutes 30 seconds of combat, enemies take increasing damage. Walking between rooms pauses this timer.</p>
      <p className="mt-5">
        <strong>Wait for the flash, then answer.</strong> On floor {floorId} the blow lands {seconds(leadOf(floorId))} after it, and sooner the higher you climb. The faster you answer, the better: a perfect answer makes you hit harder for a while.
      </p>
      <p className="mt-2 text-bone-dim">Pressing before the flash fails, and a parry pressed too early cannot be tried again on that blow. Shots and rings have no flash, so step past them or dodge through them.</p>
      <p className="mt-2 text-bone-dim">Luck gives you more time for a Perfect Dodge. Agility speeds up attacks and movement. It also gives you a chance to evade ordinary enemy attacks automatically, without earning Perfect Dodge rewards.</p>
      <p className="mt-3"><strong>Natural recovery.</strong> Go {HP_REGEN.delay} seconds without losing HP to recover {HP_REGEN.combat * 100}% of maximum HP per second in combat and {HP_REGEN.between * 100}% between rooms. A green + beside HP shows when recovery is active.</p>
      <p className="mt-3"><strong>Running low on mana?</strong> Land basic attacks between skills. Rapid hits share a recovery limit. A blue mana draught restores 60% of your maximum mana. The purple Full MP draught restores 100%. Both are sold at the Still and share an MP cooldown. You can drink a health draught immediately before or after either one.</p>
      <p className="mt-3"><strong>Watch the cast bar.</strong> Dodge before it fills to cancel the spell and recover its mana. Once released, a spell can still land while you dodge. Dexterity shortens casts and cooldowns.</p>
      <p className="mt-3">A gold <strong className="text-gold">CRIT</strong> marks a critical hit. Plain numbers show regular hits. Effects and their remaining time appear next to enemy health bars.</p>
      {touch ? (
        <p className="mt-5">Your left thumb moves. Attack, parry, dodge, skills and potions are the buttons on the right.</p>
      ) : (
        <dl className="mt-5 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr_auto_1fr]">
          {KEYS.map(([keys, what]) => (
            <div key={what} className="contents">
              <dt className="flex gap-1">{keys.map((k) => <Key key={k}>{k}</Key>)}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      )}
      <ul className="mt-5 grid gap-2">
        <li><strong>Eight skills</strong> can come with you. Choose them on your hero’s page.</li>
        <li><strong>Direct heals and buffs</strong> go to one hero. In a party, select a health bar or Self, or aim at the hero. Songs and fields still reach everyone inside.</li>
        <li><strong>Resurrection.</strong> Select a fallen ally and cast Call back, High water or rank 10 Anthem of the climb. The Last Usher card lets any class slot rank 1 Call back.</li>
        <li><strong>Ground with soft edges is yours.</strong> Clouds, fires and healing light from your party never hurt you.</li>
        <li><strong>Unseen</strong> means no enemy finds you. They strike where you vanished, so step away. Your next blow is an ambush and shows you again, and so does being hit.</li>
        <li><strong>A song</strong> works while you stand inside the bard’s ring of notes.</li>
        <li><strong>The small icons</strong> next to your health show what you carry and for how long. Red edges are harmful: a cleric can take them off.</li>
      </ul>
    </Dialog>
  );
}

const SEEN = 'ascension.guide';
const remember = () => {
  try {
    localStorage.setItem(SEEN, '1');
  } catch {
    // Storage is blocked: the guide simply shows again next time.
  }
};
const seen = () => {
  try {
    return !!localStorage.getItem(SEEN);
  } catch {
    return false;
  }
};

/**
 * The guide and its one-time gate.
 *   show()       open it to read
 *   before(run)  run now, or after the guide when this hero has never fought and nobody here has read it
 *   guide        element to render
 */
export function useGuide(character, floorId = 1) {
  const [state, setState] = useState(null);
  const fresh = !(character.skill?.fights || character.runs);
  const close = () => {
    remember();
    setState(null);
  };
  return {
    show: () => setState({}),
    /** Run it now, or after a first-timer has read the guide. `label` names what the guide's button then does. */
    before: (run, label = 'Start the fight') => (fresh && !seen() ? setState({ run, label }) : run()),
    guide: (
      <Guide open={!!state} onClose={close} floorId={floorId} label={state?.label} onStart={state?.run && (() => { close(); state.run(); })} />
    ),
  };
}
