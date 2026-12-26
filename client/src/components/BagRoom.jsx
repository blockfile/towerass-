import { INVENTORY_LIMIT } from '@ascension/shared';
import { cx } from '../lib/format.js';
import { Button } from './ui.jsx';

/** From here on the count is worth a word. */
const NEARLY = 72;
const inBag = (c) => c.items.filter((i) => !i.equipped).length;
/** A hero with a full bag cannot go into a fight. */
export const isFull = (c) => inBag(c) >= INVENTORY_LIMIT;

/** "78 of 80", in gold when it is nearly full and in red when it is. */
export function BagCount({ c, className }) {
  const n = inBag(c);
  const tone = n < NEARLY ? 'text-bone-dim' : n < INVENTORY_LIMIT ? 'font-bold text-gold' : 'font-bold text-blood';
  return <span className={cx(tone, className)}>{n} of {INVENTORY_LIMIT}</span>;
}

/** Shown where a fight begins, while there is still time to do something about it. */
export default function BagRoom({ c, className }) {
  const n = inBag(c);
  if (n < NEARLY) return null;
  const over = n - INVENTORY_LIMIT + 1;
  return (
    <div className={cx('flex items-center justify-between gap-3', className)}>
      <p className={cx('leading-tight font-bold', over > 0 ? 'text-blood' : 'text-gold')}>
        {over > 0 ? `Your bag is full. Sell or salvage ${over === 1 ? 'an item' : `${over} items`} before the next fight.` : `Your bag is nearly full: room for ${INVENTORY_LIMIT - n}.`}
      </p>
      <Button size="sm" variant={over > 0 ? 'primary' : 'quiet'} to="/hero" state={{ makeRoom: true }} className="shrink-0">Make room</Button>
    </div>
  );
}
