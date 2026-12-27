import { useState } from 'react';
import { BOUND, CLASSES, FINE_FLOOR, SLOTS, STATS, difficultyOf, floorOf, lootOf, powerWords, relicOf } from '@ascension/shared';
import { DropTable, findWords } from './DropChances.jsx';
import { ItemIcon } from './icons.jsx';
import { Button, Dialog } from './ui.jsx';

const statWord = (id) => (id === 'atk' ? 'ATK and M.ATK' : id === 'hp' ? STATS.hp.name : STATS[id].name.toLowerCase());
const Picture = ({ piece, className }) => <ItemIcon item={{ templateId: piece.id }} art className={className} style={{ color: 'var(--color-dusk-300)' }} />;

/** What a hero of this class can find on a floor, the relic of its boss first. Opens to names, powers and all chances. */
export default function FloorLoot({ floorId, difficultyId, classId }) {
  const [open, setOpen] = useState(false);
  const relic = relicOf(floorOf(floorId).boss);
  const pieces = [relic, ...lootOf(floorId, CLASSES[classId].weapon)];
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="fd-loot group">
        <span className="fd-loot-icons flex shrink-0" aria-hidden="true">{pieces.map((p) => <Picture key={p.id} piece={p} className="size-8" />)}</span>
        <span className="fd-loot-text min-w-0 flex-1">
          <span className="block font-bold text-gold underline-offset-4 group-hover:underline">{relic.name}</span>
          <span className="text-bone-dim"> +{pieces.length - 1} more · View drop rates</span>
        </span>
        <span className="fd-loot-short">Loot &amp; odds</span>
        <svg viewBox="0 0 12 18" className="w-2 text-gold" aria-hidden="true"><path d="m2 1 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Found on floor ${floorId}`} className="w-[92vw] max-w-md" actions={<Button onClick={() => setOpen(false)}>Close</Button>}>
        <ul className="grid gap-2">
          {pieces.map((p) => (
            <li key={p.id} className="flex items-center gap-4">
              <Picture piece={p} className="size-11 shrink-0" />
              <div className="min-w-0 leading-snug">
                <p className="text-lg leading-tight font-bold">{p.name}</p>
                <p className="text-sm text-bone-dim">{p === relic ? `Relic, ${SLOTS[p.slot].name.toLowerCase()}. ${powerWords(p.power)}` : `${SLOTS[p.slot].name}, strong in ${statWord(p.lean)}`}</p>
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
