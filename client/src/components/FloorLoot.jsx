import { useState } from 'react';
import { BOUND, CLASSES, FINE_FLOOR, SLOTS, STATS, difficultyOf, floorOf, gearAttacks, lootOf, powerWords, relicOf, weaponClass } from '@ascension/shared';
import { DropTable, findWords } from './DropChances.jsx';
import { ItemIcon } from './icons.jsx';
import { Button, Dialog } from './ui.jsx';

function lootLabel(piece, classId) {
  if (piece.boss) return 'Relic · ' + SLOTS[piece.slot].name + ' · ' + powerWords(piece.power);
  const job = weaponClass(piece.weapon);
  const profile = job ? job.name + ' weapon' : SLOTS[piece.slot].name;
  const stats = Object.keys(SLOTS[piece.slot].leans[piece.lean])
    .flatMap(id => id === 'atk' ? gearAttacks(piece, classId) : [id]);
  return [profile, ...stats.map(id => STATS[id].name)].join(' · ');
}
const Picture = ({ piece, className }) => <ItemIcon item={{ templateId: piece.id }} art className={className} style={{ color: 'var(--color-dusk-300)' }} />;

/** What a hero of this class can find on a floor, the relic of its boss first. Opens to names, powers and all chances. */
export default function FloorLoot({ floorId, difficultyId, classId }) {
  const [open, setOpen] = useState(false);
  const relic = relicOf(floorOf(floorId).boss);
  const pieces = [relic, ...lootOf(floorId)];
  const ownWeapon = pieces.find(p => p.weapon === CLASSES[classId].weapon);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="fd-loot group">
        <span className="fd-loot-icons flex shrink-0" aria-hidden="true">{pieces.slice(0, 4).map((p) => <Picture key={p.id} piece={p} className="size-8" />)}</span>
        <span className="fd-loot-text min-w-0 flex-1">
          <span className="block font-bold text-gold underline-offset-4 group-hover:underline">{relic.name}</span>
          <span className="text-bone-dim"> +{pieces.length - 1} more · View drop rates</span>
        </span>
        <span className="fd-loot-short">Loot &amp; odds</span>
        <svg viewBox="0 0 12 18" className="w-2 text-gold" aria-hidden="true"><path d="m2 1 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Found on floor ${floorId}`} className="w-[92vw] max-w-2xl" actions={<Button onClick={() => setOpen(false)}>Close</Button>}>
        {ownWeapon && <p className="mb-3 text-sm text-bone-dim">Any job can find and sell these weapons. Each job equips its own. Your first clear also gives <strong className="text-gold">{ownWeapon.name}</strong> at Rare or better.</p>}
        <ul className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {pieces.map((p) => (
            <li key={p.id} className={'flex items-center gap-2.5' + (p === relic ? ' col-span-full border-b border-dusk-700 pb-2' : '')}>
              <Picture piece={p} className="size-9 shrink-0 sm:size-10" />
              <div className="min-w-0 leading-snug">
                <p className={'font-bold leading-tight ' + (p === ownWeapon ? 'text-gold' : 'text-bone')}>{p.name}</p>
                <p className="text-sm text-bone-dim">{lootLabel(p, classId)}</p>
                {p.bound && <p className="text-sm text-gold">Mythical or Legendary · {BOUND[p.bound].name}</p>}
              </div>
            </li>
          ))}
        </ul>
        <h3 className="mt-5 mb-1 text-2xl">Chances on {difficultyOf(difficultyId).name}</h3>
        <p className="text-sm text-bone-dim">{findWords(difficultyId)}</p>
        <DropTable floorId={floorId} difficultyId={difficultyId} />
        {floorId < FINE_FLOOR && <p className="mt-2 text-sm text-bone-dim">Mythical and Legendary pieces begin at floor {FINE_FLOOR}.</p>}
      </Dialog>
    </>
  );
}
