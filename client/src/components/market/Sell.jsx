import { useMemo, useState } from 'react';
import { CARD_DEFS, MARKET, MATERIAL_IDS, POTION_IDS, SLOT_IDS, canTrade, rarityRank, sellBlock, thingName } from '@ascension/shared';
import { cx, number } from '../../lib/format.js';
import { useMedia } from '../../lib/hooks.js';
import { useMe } from '../../lib/me.js';
import CardArt from '../CardArt.jsx';
import { ItemTile } from '../ItemCard.jsx';
import { ThingIcon } from '../Things.jsx';
import { Button, Select, Slab } from '../ui.jsx';
import { GoodsHead, SellDialog, SellForm } from './SellForm.jsx';
import { Empty, goodsColor, kindOf } from './parts.jsx';

const SORT = {
  newest: ['Newest first', (a, b) => b.createdAt.localeCompare(a.createdAt)],
  rarity: ['Rarest first', (a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || b.level - a.level],
  level: ['Highest level', (a, b) => b.level - a.level || rarityRank(b.rarity) - rarityRank(a.rarity)],
  slot: ['By slot', (a, b) => SLOT_IDS.indexOf(a.slot) - SLOT_IDS.indexOf(b.slot) || b.level - a.level],
};

const Stack = ({ thing, selected, onClick }) => (
  <button type="button" aria-pressed={selected} aria-label={`${thingName(thing.id)}, you have ${number(thing.count)}`} title={thingName(thing.id)} onClick={onClick} className={cx('slab item-tile thing-tile aspect-square w-full', selected && 'is-selected')}>
    <ThingIcon id={thing.id} art className="size-[86%]" />
    <span className="item-sign is-plus">{number(thing.count)}</span>
  </button>
);

function CardShelf({ cards, query, setQuery, selected, onPick }) {
  return (
    <section aria-label="Loose cards">
      <label className="slab slab-field mb-4 block [--cut:8px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]">
        <span className="sr-only">Find a loose card</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, slot or effect" className="h-11 w-full bg-transparent px-3 text-bone outline-none placeholder:text-dusk-300" />
      </label>
      {cards.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(14rem,100%),1fr))] gap-2.5">
          {cards.map((thing) => (
            <li key={thing.id}>
              <button type="button" aria-pressed={selected === thing.id} className="slab slab-btn flex h-full w-full items-center gap-2.5 p-2.5 text-left" onClick={() => onPick(thing.id)}>
                <CardArt id={thing.id} size={48} />
                <span className="min-w-0 flex-1 leading-tight">
                  <strong style={{ color: goodsColor({ thing }) }}>{CARD_DEFS[thing.id].name}</strong>
                  <span className="mt-1 block text-sm text-bone-dim">{kindOf({ thing })}</span>
                </span>
                <strong>×{number(thing.count)}</strong>
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="text-bone-dim">No loose cards match that search.</p>}
    </section>
  );
}

/** Choose from the bag, name a price, and the next piece lies ready. */
export default function Sell({ first, onBuy }) {
  const c = useMe().data.character;
  const roomy = useMedia('(min-width: 1024px)');
  const [sort, setSort] = useState('newest');
  const [showCards, setShowCards] = useState(!!CARD_DEFS[first]);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(first ?? null);
  /** Counts what was put up, so that the form starts afresh for the rest of a stack. */
  const [done, setDone] = useState(0);
  const items = useMemo(() => c.items.filter((i) => !sellBlock(i)).sort(SORT[sort][1]), [c.items, sort]);
  const bound = c.items.some((i) => i.tradeStatus === 'bound');
  const stacks = [...MATERIAL_IDS.map((id) => ({ id, count: c.materials[id] ?? 0 })), ...POTION_IDS.map((id) => ({ id, count: c.potions[id] ?? 0 }))].filter((t) => t.count > 0);
  const cards = Object.entries(c.cards ?? {}).filter(([id, count]) => CARD_DEFS[id] && count > 0)
    .map(([id, count]) => ({ id, count })).sort((a, b) => CARD_DEFS[a.id].floor - CARD_DEFS[b.id].floor || a.id.localeCompare(b.id));
  const socketed = c.items.some((i) => sellBlock(i) === 'socketed');
  const sellingCards = cards.length > 0 && (showCards || (!items.length && !stacks.length));
  const search = query.trim().toLowerCase();
  const matches = search ? cards.filter((thing) => {
    const card = CARD_DEFS[thing.id];
    return `${card.name} ${kindOf({ thing })} ${card.family} ${card.effect}`.toLowerCase().includes(search);
  }) : cards;
  const goodsOf = (id) => {
    if (sellingCards) {
      const thing = matches.find((t) => t.id === id);
      return thing ? { thing } : null;
    }
    const item = items.find((i) => i.id === id);
    const thing = stacks.find((t) => t.id === id);
    return item ? { item } : thing ? { thing } : null;
  };
  // Beside the bag there is always something on the table, but only for heroes who may sell it.
  const firstId = sellingCards ? matches[0]?.id : items[0]?.id ?? stacks[0]?.id;
  const goods = goodsOf(picked) ?? (roomy && canTrade(c) ? goodsOf(firstId) : null);
  const id = goods && (goods.item ?? goods.thing).id;
  const next = () => {
    const at = items.findIndex((i) => i.id === id);
    if (at >= 0) setPicked(roomy ? (items[at + 1] ?? items[at - 1])?.id ?? null : null);
    setDone((n) => n + 1);
  };

  const switchShelf = (toCards) => {
    setPicked(null);
    setShowCards(toCards);
  };
  const extract = 'Gear with cards is hidden. Remove its cards to list it.';

  if (!items.length && !stacks.length && !cards.length) {
    return (
      <Empty title="You have nothing to sell yet" action={<Button variant="primary" onClick={onBuy}>See what others sell</Button>}>
        Enemies drop gear, materials and cards. Bring some down from the Tower and name your price here. What you wear has to come off first{bound && ', and the gear you started with stays with you'}. {socketed && extract}
      </Empty>
    );
  }
  return (
    <div className="grid gap-x-10 gap-y-6 max-lg:grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="@container min-w-0">
        {!canTrade(c) && <Slab className="mb-6 p-5 [--edge:var(--color-gold)]"><p>Clear floor {MARKET.floor} first. Then you can trade with other heroes. The Gate is straight ahead in town.</p></Slab>}
        {cards.length > 0 && (
          <div role="group" aria-label="What to sell" className="mb-4 flex flex-wrap gap-2">
            <Button aria-pressed={!sellingCards} disabled={!items.length && !stacks.length} onClick={() => switchShelf(false)}>Gear &amp; supplies</Button>
            <Button aria-pressed={sellingCards} onClick={() => switchShelf(true)}>Loose cards ({cards.length})</Button>
          </div>
        )}
        {sellingCards ? <CardShelf cards={matches} query={query} setQuery={(value) => { setPicked(null); setQuery(value); }} selected={id} onPick={setPicked} /> : (
          <>
            <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-3">
              <h2 className="text-3xl">Gear in your bag</h2>
              {items.length > 1 && <Select label="Order" hideLabel value={sort} onChange={(e) => setSort(e.target.value)} className="w-40">{Object.entries(SORT).map(([k, [name]]) => <option key={k} value={k}>{name}</option>)}</Select>}
            </div>
            {items.length ? (
              <ul className="grid grid-cols-4 gap-2.5 @sm:grid-cols-5 @lg:grid-cols-6 @2xl:grid-cols-8 @4xl:grid-cols-10">
                {items.map((i) => <li key={i.id}><ItemTile item={i} selected={i.id === id} onClick={() => setPicked(i.id)} className="aspect-square w-full" /></li>)}
              </ul>
            ) : <p className="py-4 text-bone-dim">No gear in your bag can be sold right now.</p>}
            <p className="mt-3 text-sm text-dusk-300">Take gear off before listing it.{bound && ' The gear you started with stays with your hero.'}</p>
            {socketed && <p className="mt-3 text-sm text-gold">{extract}</p>}
            {stacks.length > 0 && (
              <>
                <h2 className="mt-8 mb-4 text-3xl">Materials and draughts</h2>
                <ul className="grid grid-cols-4 gap-2.5 @sm:grid-cols-5 @lg:grid-cols-6 @2xl:grid-cols-8 @4xl:grid-cols-10">
                  {stacks.map((t) => <li key={t.id}><Stack thing={t} selected={t.id === id} onClick={() => setPicked(t.id)} /></li>)}
                </ul>
              </>
            )}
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
