import { useMemo, useState } from 'react';
import { MARKET, MATERIAL_IDS, POTION_IDS, SLOT_IDS, canTrade, rarityRank, sellBlock } from '@ascension/shared';
import { cx, number } from '../../lib/format.js';
import { useMedia } from '../../lib/hooks.js';
import { THINGS } from '../../lib/market.js';
import { useMe } from '../../lib/me.js';
import { ItemTile } from '../ItemCard.jsx';
import { ThingIcon } from '../Things.jsx';
import { Button, Select, Slab } from '../ui.jsx';
import { GoodsHead, SellDialog, SellForm } from './SellForm.jsx';
import { Empty } from './parts.jsx';

const SORT = {
  newest: ['Newest first', (a, b) => b.createdAt.localeCompare(a.createdAt)],
  rarity: ['Rarest first', (a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || b.level - a.level],
  level: ['Highest level', (a, b) => b.level - a.level || rarityRank(b.rarity) - rarityRank(a.rarity)],
  slot: ['By slot', (a, b) => SLOT_IDS.indexOf(a.slot) - SLOT_IDS.indexOf(b.slot) || b.level - a.level],
};

const Stack = ({ thing, selected, onClick }) => (
  <button type="button" aria-pressed={selected} aria-label={`${THINGS[thing.id].name}, you have ${number(thing.count)}`} title={THINGS[thing.id].name} onClick={onClick} className={cx('slab item-tile thing-tile aspect-square w-full', selected && 'is-selected')}>
    <ThingIcon id={thing.id} art className="size-[86%]" />
    <span className="item-sign is-plus">{number(thing.count)}</span>
  </button>
);

/** Choose from the bag, name a price, and the next piece lies ready. */
export default function Sell({ first, onBuy }) {
  const c = useMe().data.character;
  const roomy = useMedia('(min-width: 1024px)');
  const [sort, setSort] = useState('newest');
  const [picked, setPicked] = useState(first ?? null);
  /** Counts what was put up, so that the form starts afresh for the rest of a stack. */
  const [done, setDone] = useState(0);
  const items = useMemo(() => c.items.filter((i) => !sellBlock(i)).sort(SORT[sort][1]), [c.items, sort]);
  const bound = c.items.some((i) => i.tradeStatus === 'bound');
  const stacks = [...MATERIAL_IDS.map((id) => ({ id, count: c.materials[id] ?? 0 })), ...POTION_IDS.map((id) => ({ id, count: c.potions[id] ?? 0 }))].filter((t) => t.count > 0);
  const goodsOf = (id) => {
    const item = items.find((i) => i.id === id);
    const thing = stacks.find((t) => t.id === id);
    return item ? { item } : thing ? { thing } : null;
  };
  // Beside the bag there is always something on the table, but only for heroes who may sell it.
  const goods = goodsOf(picked) ?? (roomy && canTrade(c) ? goodsOf(items[0]?.id ?? stacks[0]?.id) : null);
  const id = goods && (goods.item ?? goods.thing).id;
  const next = () => {
    const at = items.findIndex((i) => i.id === id);
    if (at >= 0) setPicked(roomy ? (items[at + 1] ?? items[at - 1])?.id ?? null : null);
    setDone((n) => n + 1);
  };

  if (!items.length && !stacks.length) {
    return (
      <Empty title="You have nothing to sell yet" action={<><Button variant="primary" to="/town">Back to town</Button><Button onClick={onBuy}>See what others sell</Button></>}>
        Bosses drop gear and materials. Bring some down from the Tower and name your price here. What you wear has to come off first{bound && ', and the gear you started with stays with you'}.
      </Empty>
    );
  }
  return (
    <div className="grid gap-x-10 gap-y-6 max-lg:grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="@container min-w-0">
        {!canTrade(c) && <Slab className="mb-6 p-5 [--edge:var(--color-gold)]"><p>Clear floor {MARKET.floor} first. Then you can trade with other heroes. The Gate is straight ahead in town.</p></Slab>}
        <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <h2 className="text-3xl">Gear in your bag</h2>
          {items.length > 1 && <Select label="Order" hideLabel value={sort} onChange={(e) => setSort(e.target.value)} className="w-40">{Object.entries(SORT).map(([k, [name]]) => <option key={k} value={k}>{name}</option>)}</Select>}
        </div>
        {items.length ? (
          <ul className="grid grid-cols-4 gap-2.5 @sm:grid-cols-5 @lg:grid-cols-6 @2xl:grid-cols-8 @4xl:grid-cols-10">
            {items.map((i) => <li key={i.id}><ItemTile item={i} selected={i.id === id} onClick={() => setPicked(i.id)} className="aspect-square w-full" /></li>)}
          </ul>
        ) : <p className="py-4 text-bone-dim">No gear in your bag can be sold right now.</p>}
        <p className="mt-3 text-sm text-dusk-300">What you wear is not shown: take it off first.{bound && ' The gear you started with stays with your hero.'}</p>
        {stacks.length > 0 && (
          <>
            <h2 className="mt-8 mb-4 text-3xl">Materials and draughts</h2>
            <ul className="grid grid-cols-4 gap-2.5 @sm:grid-cols-5 @lg:grid-cols-6 @2xl:grid-cols-8 @4xl:grid-cols-10">
              {stacks.map((t) => <li key={t.id}><Stack thing={t} selected={t.id === id} onClick={() => setPicked(t.id)} /></li>)}
            </ul>
          </>
        )}
      </div>
      {roomy ? (
        <aside aria-label="Your price" className="min-w-0">
          <Slab className="market-side">
            <div className="scroll-thin min-h-0 overflow-y-auto p-6">
              {goods ? <><GoodsHead goods={goods} /><SellForm key={`${id}-${done}`} goods={goods} onDone={next} focus={picked !== null} /></> : <p className="py-10 text-center text-bone-dim">Choose something to see what others paid for it.</p>}
            </div>
          </Slab>
        </aside>
      ) : <SellDialog goods={goods} onClose={() => setPicked(null)} onDone={next} />}
    </div>
  );
}
