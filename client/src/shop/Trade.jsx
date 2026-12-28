import { useState } from 'react';
import { gearChange, rarityOf, sellValue } from '@ascension/shared';
import { ItemTile, fullName } from '../components/ItemCard.jsx';
import { Button, Dialog, Money, toast } from '../components/ui.jsx';
import { number } from '../lib/format.js';
import { useChange, useMe } from '../lib/me.js';
import { goodsForGold } from './shops.js';

/** An immediate sale has the same price and restrictions as selling from the bag. */
export default function Trade({ merchant, onBack }) {
  const { character } = useMe().data;
  const items = goodsForGold(character.items);
  const [picked, setPicked] = useState(null);
  const item = items.find((i) => i.id === picked);
  const sell = useChange('/inventory/dispose', {
    onDone: ({ gold }) => {
      toast('Sold for ' + number(gold) + ' gold', 'good');
      setPicked(null);
    },
  });
  if (item) {
    const gain = gearChange(character, item);
    const keep = () => setPicked(null);
    return (
      <Dialog key="confirm" open onClose={keep} title={'Sell ' + fullName(item) + '?'} actions={
        <>
          <Button disabled={sell.isPending} onClick={keep}>Keep</Button>
          <Button variant="danger" busy={sell.isPending} onClick={() => sell.mutate({ mode: 'sell', itemIds: [item.id] })}>
            Sell for <Money amount={sellValue(item)} />
          </Button>
        </>
      }>
        <div className="flex items-center gap-4">
          <ItemTile item={item} eager className="size-20 shrink-0" />
          <div>
            <p>{merchant.name} pays you immediately. This sale cannot be undone.</p>
            {gain > 0 && <p className="mt-2 text-gold">Better than your current gear by {gain} power.</p>}
          </div>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog key="wares" open onClose={onBack} title={'Sell to ' + merchant.name}
      actions={<Button onClick={onBack}>Back to {merchant.name}</Button>} className="w-[92vw]">
      {character.items.some(i => !i.equipped && i.cards?.length) && <p className="mb-3 text-gold">Gear with cards is protected. Remove them in Hero → Cards before selling.</p>}
      {items.length ? (
        <ul className="grid gap-2">
          {items.map((piece) => (
            <li key={piece.id}>
              <button type="button" className="slab slab-btn flex w-full items-center gap-3 p-2 text-left" onClick={() => setPicked(piece.id)}>
                <ItemTile item={piece} label="" className="size-12 shrink-0" />
                <span className="grow">{fullName(piece)}
                  <small className="block text-bone-dim">{rarityOf(piece.rarity).name} · Level {piece.level}</small>
                </span>
                <Money amount={sellValue(piece)} />
              </button>
            </li>
          ))}
        </ul>
      ) : <p>Your bag has no spare gear. Take off equipped pieces or withdraw a listing before selling here.</p>}
    </Dialog>
  );
}
