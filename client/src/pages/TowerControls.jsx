import { useState } from 'react';
import { TOP_FLOOR } from '@ascension/shared';
import { Button, Dialog } from '../components/ui.jsx';

/** Mirrored metalwork follows the rounded rim without masking the panel contents. */
export function TowerRim() {
  return (
    <div className="tower-rim" aria-hidden="true">
      {['nw','ne','sw','se'].map(corner => (
        <svg key={corner} className={corner} viewBox="0 0 64 64" fill="none">
          <path d="M1 62V19A18 18 0 0 1 19 1H62" stroke="#fee6ae" strokeWidth="1.6" />
          <path d="M5 51V19A14 14 0 0 1 19 5H51" stroke="#ad793e" />
          <path d="M5 43Q6 20 15 15Q20 6 43 5C30 9 23 12 17 17C12 23 9 30 5 43Z" fill="#cb9353" />
          <path d="M5 33Q8 16 14 14Q16 8 33 5L16 12L12 16Z" fill="#ffe4a1" />
          <path d="M12 6 18 12 12 18 6 12Z" stroke="#ffe5ad" fill="#342431" />
          <path d="M12 8 16 12 12 16 8 12Z" fill="#eab663" />
          <path d="m12 8 1 4H8Z" fill="#fff5da" />
          <circle cx="5" cy="49" r="1.6" fill="#ffd685" />
          <circle cx="49" cy="5" r="1.6" fill="#ffd685" />
        </svg>
      ))}
    </div>
  );
}

// Paired metalwork around the inset gem. The lock and clear mark stay legible at every tier.
const CRESTS = [
  'M8 11 18 10 21 17 14 15Z',
  'M3 5 17 10 21 17 10 14ZM7 16 19 18 23 23 15 21Z',
  'M0 2 20 7 17 11 8 9ZM5 11 17 13 20 18 11 16ZM11 18 19 20 24 25 16 23Z',
  'M4 0 19 6 17 10 10 7 13 12 18 13 21 21 11 16 0 6 8 8ZM3 17 13 20 18 25Z',
  'M0 2 10 6 9 0 20 6 17 10 6 8ZM4 10 18 13 20 18 10 15ZM9 17 20 20 24 25 16 22Z',
];
export function TierGem({ tier, cleared, locked }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 54 26" className="tier-gem" fill="currentColor">
      {[0, 1].map(side => (
        <g key={side} transform={side ? 'translate(54) scale(-1 1)' : undefined}>
          <path d={CRESTS[tier]} />
          {tier > 1 && <path d="M8 12 17 14 19 17Z" fill="white" opacity=".55" />}
          {tier === 4 && <path d="M3 14 5 17 3 20 1 17Z" fill="#fff3c7" />}
        </g>
      ))}
      <path d="m27 0 12 12-12 14-12-14z" fill="#11172c" stroke="currentColor" strokeWidth="1.3" />
      <path d="m27 2 10 10-10 11-10-11z" opacity={locked ? .15 : .85} />
      <path d="m27 2 0 10H17ZM27 23V12h10Z" fill="#fff" opacity={locked ? .1 : .42} />
      <path d="m27 2 10 10H27ZM27 23 17 12h10Z" fill="#241733" opacity=".32" />
      {locked ? <path d="M22 11h1V9a4 4 0 0 1 8 0v2h1v7H22zm3 0h4V9a2 2 0 0 0-4 0z" fillRule="evenodd" fill="#c3cdde" />
        : cleared ? <path d="m22 12 3 3 7-7" stroke="white" strokeWidth="2.4" fill="none" />
        : <path d="m27 5 1.6 5.8 4.9 1.2-4.9 1.4L27 20l-1.6-6.6-4.9-1.4 4.9-1.2z" fill="#fffce4" />}
    </svg>
  );
}

/** The same direct selection as clicking a row. Entry requirements still apply. */
export function FloorDial({ floorId, onPick }) {
  const [open, setOpen] = useState(false);
  return (
    <nav className="floor-dial" aria-label="Tower navigation">
      <button type="button" disabled={floorId === 1} aria-label="One floor down" onClick={() => onPick(floorId - 1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 9 8 8 8-8M7 5l5 5 5-5" /></svg>
      </button>
      <button type="button" title="Jump to a floor" aria-label={`Floor ${floorId}, jump to a floor`} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span>Floor</span><b>{String(floorId).padStart(2, '0')}</b>
      </button>
      <button type="button" disabled={floorId === TOP_FLOOR} aria-label="One floor up" onClick={() => onPick(floorId + 1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 15 8-8 8 8M7 19l5-5 5 5" /></svg>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Jump to a floor">
        <form className="grid gap-4" onSubmit={e => {
          e.preventDefault();
          onPick(e.currentTarget.elements.floor.valueAsNumber);
          setOpen(false);
        }}>
          <label>Floor number · 1–{TOP_FLOOR}
            <input required name="floor" type="number" min={1} max={TOP_FLOOR} defaultValue={floorId} onFocus={e => e.target.select()}
              className="mt-2 block w-full rounded border border-gold/70 bg-dusk-950 p-3 text-2xl text-bone" />
          </label>
          <div className="flex justify-end gap-3">
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">View floor</Button>
          </div>
        </form>
      </Dialog>
    </nav>
  );
}
