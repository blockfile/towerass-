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

export function TierGem({ tier, cleared, locked }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 54 26" className="tier-gem" fill="currentColor">
      {[0, 1].map(side => (
        <g key={side} transform={side ? 'translate(54) scale(-1 1)' : undefined}>
          <path d="M4 9 16 12 20 18 10 14Z" opacity=".8" />
          <path d="M10 16 18 18 22 22 15 20Z" opacity=".55" />
          {tier > 1 && <path d="M1 2 19 7 16 10 7 8Z" />}
          {tier > 2 && <path d="M10 0 23 3 20 6 14 4Z" />}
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
