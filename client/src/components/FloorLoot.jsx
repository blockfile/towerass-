import { useState } from 'react';
import { BOUND, CLASSES, FINE_FLOOR, SLOTS, STATS, difficultyOf, floorOf, lootOf, powerWords, relicOf } from '@ascension/shared';
import { DropTable, findWords } from './DropChances.jsx';
import { ItemIcon } from './icons.jsx';
import { Button, Dialog } from './ui.jsx';

const statWord = (id) => (id === 'hp' ? STATS.hp.name : STATS[id].name.toLowerCase());
const Picture = ({ piece, className }) => <ItemIcon item={{ templateId: piece.id }} art className={className} style={{ color: 'var(--color-dusk-300)' }} />;

/** What a hero of this class can find on a floor, the relic of its boss first. Opens to names, powers and all chances. */
export default function FloorLoot({ floorId, difficultyId, classId }) {
  const [open, setOpen] = useState(false);
  const relic = relicOf(floorOf(floorId).boss);
  const pieces = [relic, ...lootOf(floorId, CLASSES[classId].weapon)];
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="group mt-1.5 flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-left text-sm leading-tight">
        <span className="flex shrink-0" aria-hidden="true">{pieces.map((p) => <Picture key={p.id} piece={p} className="size-9" />)}</span>
        <span className="min-w-0 flex-[1_1_9rem]">
          <span className="font-bold text-ember underline-offset-4 group-hover:underline">{relic.name}</span>
          <span className="text-bone-dim"> and {pieces.length - 1} more to find here</span>
        </span>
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
