import { useState } from 'react';
import { MATERIALS, POTIONS, SLOTS, STATS, itemName, itemStats, rollItem, shopStock } from '@ascension/shared';
import { ItemTile, fullName, rarityColor } from '../components/ItemCard.jsx';
import { ThingIcon } from '../components/Things.jsx';
import { Button, Dialog, Money, Slab, toast } from '../components/ui.jsx';
import { cx, number, signed, statValue } from '../lib/format.js';
import { useTitle } from '../lib/hooks.js';
import { useChange, useMe } from '../lib/me.js';

const MOST = 20;
/** Middle-of-the-range rolls, to show what a piece will be like before it is bought. */
const middling = { range: (a, b) => (a + b) / 2, int: (a) => a, next: () => 0.5, chance: () => false };

function Goods({ entry, c, change }) {
  const [n, setN] = useState(1);
  const potion = entry.kind === 'potion';
  const it = (potion ? POTIONS : MATERIALS)[entry.id];
  const have = (potion ? c.potions : c.materials)[entry.id] ?? 0;
  const total = entry.price * n;
  return (
    <Slab as="li" className="flex flex-col p-5">
      <div className="flex items-center gap-4">
        <ThingIcon id={entry.id} art className="-my-1 -ml-1 size-28 shrink-0" />
        <div>
          <h3 className="text-2xl">{it.name}</h3>
          <p className="mt-1 text-sm text-bone-dim">{it.desc}</p>
          <p className="mt-1 text-sm text-dusk-300">You have {number(have)}</p>
        </div>
      </div>
      <div className="mt-auto flex items-center gap-3 pt-5">
        <div className="flex items-center" role="group" aria-label={`Quantity of ${it.name}`}>
          <Button size="sm" className="w-10 px-0" aria-label="One fewer" disabled={n <= 1} onClick={() => setN(n - 1)}>−</Button>
          <output className="w-9 text-center font-bold">{n}</output>
          <Button size="sm" className="w-10 px-0" aria-label="One more" disabled={n >= MOST} onClick={() => setN(n + 1)}>+</Button>
        </div>
        <Button size="sm" className="flex-1" disabled={c.gold < total} busy={change.isPending && change.variables?.sku === entry.sku} onClick={() => change.mutate({ sku: entry.sku, quantity: n }, { onSuccess: () => setN(1) })}>
          Buy for <Money amount={total} short={c.gold < total} />
        </Button>
      </div>
    </Slab>
  );
}

function Gear({ entry, c, onBuy }) {
  const piece = { ...rollItem(middling, entry), subs: [] };
  const worn = c.items.find((i) => i.equipped && i.slot === piece.slot);
  const mine = worn ? itemStats(worn) : {};
  return (
    <Slab as="li" className="flex flex-col p-5">
      <div className="flex items-center gap-4">
        <ItemTile item={piece} className="size-28" label="" />
        <div className="min-w-0">
          <h3 className="text-2xl leading-7" style={{ color: rarityColor(piece.rarity) }}>{itemName(piece)}</h3>
          <p className="text-sm text-bone-dim">{SLOTS[piece.slot].name}, level {piece.level}</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-[1fr_auto_auto] gap-x-4">
        {Object.entries(piece.stats).map(([s, v]) => {
          const diff = Math.round((v - (mine[s] ?? 0)) * 10) / 10;
          return (
            <div key={s} className="contents">
              <dt className="text-bone-dim">{STATS[s].name}</dt>
              <dd className="text-right">about {statValue(s, v)}</dd>
              <dd className={cx('min-w-12 text-right font-bold', diff > 0 ? 'text-verdigris' : diff < 0 ? 'text-blood' : 'text-dusk-300')}>{diff ? signed(s, diff) : 'same'}</dd>
            </div>
          );
        })}
      </dl>
      <p className="mt-2 mb-4 text-sm text-dusk-300">{worn ? `Compared with your ${fullName(worn)}` : 'You wear nothing in this slot'}</p>
      <Button size="sm" className="mt-auto" disabled={c.gold < entry.price} onClick={() => onBuy(entry, piece)}>Buy for <Money amount={entry.price} short={c.gold < entry.price} /></Button>
    </Slab>
  );
}

export default function Shop() {
  useTitle('Market');
  const { data: me } = useMe();
  const c = me.character;
  const stock = shopStock(c);
  const [ask, setAsk] = useState(null);
  const change = useChange('/shop/buy', {
    onDone: (_o, { sku }) => {
      const [kind, id] = sku.split(':');
      toast(kind === 'gear' ? 'Bought. It is in your bag.' : `Bought ${(kind === 'potion' ? POTIONS : MATERIALS)[id].name.toLowerCase()}`, 'good');
      setAsk(null);
    },
  });
  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 lg:px-6 lg:py-8">
      <h1 className="text-5xl">Market</h1>
      <h2 className="mt-8 mb-4 text-3xl">Supplies</h2>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stock.filter((s) => s.kind !== 'gear').map((s) => <Goods key={s.sku} entry={s} c={c} change={change} />)}
      </ul>
      <h2 className="mt-12 text-3xl">Gear</h2>
      <p className="mt-1 mb-4 text-bone-dim">Always uncommon. Exact stats, and one extra, are rolled when you buy. Better gear arrives as you clear higher floors.</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {stock.filter((s) => s.kind === 'gear').map((s) => <Gear key={s.sku} entry={s} c={c} onBuy={(entry, piece) => setAsk({ entry, piece })} />)}
      </ul>
      <Dialog
        open={!!ask}
        onClose={() => setAsk(null)}
        title={ask ? `Buy ${itemName(ask.piece)}?` : ''}
        actions={<><Button onClick={() => setAsk(null)}>Not now</Button><Button variant="primary" busy={change.isPending} onClick={() => change.mutate({ sku: ask.entry.sku, quantity: 1 })}>Buy</Button></>}
      >
        {ask && (
          <div className="flex items-center gap-5">
            <ItemTile item={ask.piece} eager className="size-28" label="" />
            <p>It costs <Money amount={ask.entry.price} /> and leaves you with <Money amount={c.gold - ask.entry.price} /></p>
          </div>
        )}
      </Dialog>
    </div>
  );
}
