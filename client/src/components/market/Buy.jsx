import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocation, useOutletContext, useSearchParams } from 'react-router';
import PanelLink from '../PanelLink.jsx';
import { CARD_DEFS, CLASSES, INVENTORY_LIMIT, MARKET, RARITIES, SLOT_IDS, SLOTS, canEquip, canTrade, tooWeak } from '@ascension/shared';
import { aClass, capital, cx, number } from '../../lib/format.js';
import { useMedia } from '../../lib/hooks.js';
import { FILTERS, each, fitOf, marketChanged, timeLeft, useBuy, useCancel, useListings } from '../../lib/market.js';
import { useChange, useMe } from '../../lib/me.js';
import CardArt from '../CardArt.jsx';
import { ItemDetail, EquipmentSockets } from '../ItemCard.jsx';
import { ThingIcon } from '../Things.jsx';
import { ItemArt } from '../ItemArt.jsx';
import { Glyph, ItemIcon } from '../icons.jsx';
import { Button, Dialog, Select, Slab, toast } from '../ui.jsx';
import { Empty, GoodsTile, Price, StackArt, Verdict, goodsColor, goodsLine, goodsTitle, kindOf, priceWords, reachOf, returnedTo } from './parts.jsx';

const SORTS = [['', 'Newest first'], ['best', 'Best for me'], ['cheap', 'Cheapest first'], ['dear', 'Dearest first'], ['level', 'Highest level'], ['rarity', 'Rarest first']];
const WEAPONS = Object.values(CLASSES).map((c) => [c.weapon, { sword: 'Swords', daggers: 'Daggers', staff: 'Staves', mace: 'Maces', lute: 'Lutes', bow: 'Bows', grimoire: 'Grimoires', knuckles: 'Knuckles' }[c.weapon]]);
const PLURAL = { weapon: 'Weapons', helmet: 'Helmets', armor: 'Armor', gloves: 'Gloves', boots: 'Boots', ring: 'Rings', necklace: 'Necklaces', artifact: 'Artifacts' };

/** Orders that only make sense for gear. */
const GEAR_ONLY = ['best', 'level', 'rarity'];
/** What became of a listing somebody was looking at: on its card, and in full. */
const ENDED = {
  sold: ['Sold just now', 'Somebody was quicker', 'It was sold while you were looking. You have paid nothing.'],
  cancelled: ['Taken back', 'The seller took it back', 'It is no longer for sale. You have paid nothing.'],
  expired: ['No longer for sale', 'Its time was over', 'It has gone back to the seller. You have paid nothing.'],
  unknown: ['No longer for sale', 'No longer for sale', 'It was sold or taken back while you were looking. You have paid nothing.'],
};

/** What can be picked at the shelf: [filters it sets, name, picture]. */
const kindsFor = (classId) => [
  [{}, 'Everything', <Glyph key="i" id="market" className="size-10 p-1 text-ember" />],
  [{ kind: 'card' }, 'Cards', <CardArt key="i" id="gatekeeper" size={36} />],
  ...SLOT_IDS.map((s) => [{ kind: 'gear', slot: s }, PLURAL[s], <ItemIcon key="i" item={{ templateId: `en.${s === 'weapon' ? CLASSES[classId].weapon : s}` }} art className="size-10" />]),
  [{ kind: 'material' }, 'Materials', <ThingIcon key="i" id="ember" art className="size-10" />],
  [{ kind: 'potion' }, 'Draughts', <ThingIcon key="i" id="health" art className="size-10" />],
];

/** The filters live in the address, so that they are still there after a look at the hero or the forge. */
function useFilters() {
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  const text = params.toString();
  const filters = useMemo(() => Object.fromEntries([...new URLSearchParams(text)].filter(([k, v]) => FILTERS.includes(k) && v)), [text]);
  // A delayed text search must not replace Hero if it opened while the player was typing.
  const { active } = useOutletContext();
  const [pending, set] = useState(null);
  useEffect(() => {
    if (!active || !pending) return;
    setParams((old) => {
      const next = new URLSearchParams(old);
      for (const [k, v] of Object.entries(pending)) v ? next.set(k, v) : next.delete(k);
      return next;
    }, { replace: true, state });
    set(null);
  }, [active, pending, setParams, state]);
  return [filters, set];
}

function Kinds({ filters, set, classId }) {
  const list = useMemo(() => kindsFor(classId), [classId]);
  return (
    <ul aria-label="Kinds of things" className="scroll-thin flex gap-1.5 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 max-lg:pb-2 lg:flex-col">
      {list.map(([want, name, picture]) => {
        const on = (filters.kind ?? '') === (want.kind ?? '') && (want.kind === 'card' || (filters.slot ?? '') === (want.slot ?? ''));
        const gear = !want.kind || want.kind === 'gear';
        return (
          <li key={name} className="shrink-0">
            <button type="button" aria-pressed={on} className="slab slab-btn kind" onClick={() => set({ kind: want.kind, slot: want.slot, rank: '', weapon: '', ...(!gear && { rarity: '', min: '', max: '', fits: '', ...(GEAR_ONLY.includes(filters.sort) && { sort: '' }) }) })}>
              {picture}{name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Asks only once the typing has stopped, and at once on Enter. */
function Search({ value, onChange, className }) {
  const [text, setText] = useState(value);
  const id = useId();
  const late = useRef();
  // Something else may have emptied it.
  useEffect(() => setText(value), [value]);
  useEffect(() => () => clearTimeout(late.current), []);
  const say = (v, wait) => {
    clearTimeout(late.current);
    late.current = setTimeout(() => onChange(v.trim()), wait);
  };
  return (
    <form role="search" className={cx('slab slab-field [--cut:8px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]', className)} onSubmit={(e) => { e.preventDefault(); say(text, 0); }}>
      <label htmlFor={id} className="sr-only">Search by name</label>
      <input id={id} type="search" value={text} maxLength={40} autoComplete="off" enterKeyHint="search" placeholder="Search by name" className="h-11 w-full bg-transparent px-3 text-bone outline-none placeholder:text-dusk-300" onChange={(e) => { setText(e.target.value); say(e.target.value, 350); }} />
    </form>
  );
}

function LevelField({ label, value, onChange }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const late = useRef();
  useEffect(() => () => clearTimeout(late.current), []);
  return (
    <label className="slab slab-field block w-20 [--cut:8px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]">
      <span className="sr-only">{label}</span>
      <input inputMode="numeric" value={text} maxLength={3} autoComplete="off" placeholder={label} className="h-11 w-full bg-transparent px-3 text-bone outline-none placeholder:text-dusk-300" onChange={(e) => {
        const v = e.target.value.replace(/\D/g, '');
        setText(v);
        clearTimeout(late.current);
        late.current = setTimeout(() => onChange(v), 350);
      }} />
    </label>
  );
}

function Switch({ on, onChange, children }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="slab slab-btn flex min-h-11 items-center gap-2.5 px-3" onClick={() => onChange(!on)}>
      <span aria-hidden="true" className={cx('grid size-5 place-items-center border-2', on ? 'border-ember bg-ember text-dusk-950' : 'border-dusk-300')}>{on && <Glyph id="check" className="size-4" />}</span>
      {children}
    </button>
  );
}

/** Everything but the shelf and the search. Stacks have neither level nor rarity. */
function Finer({ filters, set, tall }) {
  const stacks = filters.kind && filters.kind !== 'gear';
  return (
    <>
      <Select label="Order" hideLabel={!tall} value={filters.sort ?? ''} onChange={(e) => set({ sort: e.target.value })}>
        {SORTS.filter(([id]) => !stacks || !GEAR_ONLY.includes(id)).map(([id, name]) => <option key={name} value={id}>{name}</option>)}
      </Select>
      {filters.kind === 'card' && (
        <>
          <Select label="Card slot" hideLabel={!tall} value={filters.slot ?? ''} onChange={(e) => set({ slot: e.target.value })}>
            <option value="">Every slot</option>
            {SLOT_IDS.map((id) => <option key={id} value={id}>{SLOTS[id].name}</option>)}
          </Select>
          <Select label="Card rank" hideLabel={!tall} value={filters.rank ?? ''} onChange={(e) => set({ rank: e.target.value })}>
            <option value="">Every rank</option>
            <option value="Monster">Monster</option>
            <option value="Variant">Variant</option>
            <option value="Boss">Boss</option>
          </Select>
        </>
      )}
      {!stacks && (
        <>
          <Select label="Rarity" hideLabel={!tall} value={filters.rarity ?? ''} onChange={(e) => set({ rarity: e.target.value })}>
            <option value="">Every rarity</option>
            {RARITIES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
          {filters.slot === 'weapon' && (
            <Select label="Kind of weapon" hideLabel={!tall} value={filters.weapon ?? ''} onChange={(e) => set({ weapon: e.target.value })}>
              <option value="">Every weapon</option>
              {WEAPONS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </Select>
          )}
          <fieldset className="flex items-center gap-2">
            <legend className={tall ? 'mb-1.5 font-bold' : 'sr-only'}>Item level</legend>
            <LevelField label="Level" value={filters.min ?? ''} onChange={(min) => set({ min })} />
            <span>to</span>
            <LevelField label="any" value={filters.max ?? ''} onChange={(max) => set({ max })} />
          </fieldset>
        </>
      )}
      {tall && <Mine filters={filters} set={set} />}
    </>
  );
}

/** Only what this hero has a use for. The best for a hero is always something they can wear. */
function Mine({ filters, set }) {
  const gear = !filters.kind || filters.kind === 'gear';
  return (
    <>
      {gear && filters.sort !== 'best' && <Switch on={!!filters.fits} onChange={(on) => set({ fits: on ? '1' : '' })}>What I can wear</Switch>}
      <Switch on={!!filters.pay} onChange={(on) => set({ pay: on ? '1' : '' })}>What I can pay</Switch>
    </>
  );
}

/** One thing for sale. What became of it since stays written on it until the list is asked for again. */
function Ware({ l, c, selected, onPick }) {
  const fit = useMemo(() => l.item && fitOf(l.item, c), [l.item, c]);
  const done = l.bought ? 'Yours now' : l.gone ? ENDED[l.gone][0] : null;
  return (
    <li>
      <button type="button" aria-pressed={selected} className={cx('slab slab-btn ware', done && 'is-done')} onClick={(e) => e.detail < 2 && onPick(l, e.detail === 0 && e.currentTarget)}>
        {l.item ? (
          <span style={{ '--rarity': goodsColor(l) }} className={cx('slab item-tile is-wide ware-picture', `is-${l.item.rarity}`)}>
            <ItemArt item={l.item} hold className="item-art" />
            <EquipmentSockets item={l.item} />
            {l.item.flaw && <span className={cx('item-sign is-word', l.item.flaw === 'cracked' && 'is-warning')}>{capital(l.item.flaw)}<span className="sr-only">, </span></span>}
          </span>
        ) : (
          <span className="slab item-tile is-wide thing-tile ware-picture"><StackArt id={l.thing.id} size="auto" className="item-art" /></span>
        )}
        <span className="flex min-w-0 flex-1 flex-col px-3 pt-1.5 pb-2.5 leading-snug">
          <span className="ware-name" style={{ color: goodsColor(l) }}>{goodsTitle(l)}</span>
          <span className="truncate text-sm">{kindOf(l)}<span className="sr-only">, </span></span>
          <span className="truncate text-sm text-bone-dim">{l.item ? <>Level {l.item.level}{fit.block === 'level' && <span className="text-gold">, needs {fit.need}</span>}</> : goodsLine(l)}<span className="sr-only">, </span></span>
          <span className="min-h-[1.3rem] truncate text-sm">{l.mine ? <span className="text-ember">Your own</span> : l.kind === 'card' ? CARD_DEFS[l.thing.id].family : fit ? <Verdict fit={fit} /> : tooWeak(l.thing, c) && <span className="text-gold">Too weak for you</span>}<span className="sr-only">, </span></span>
          <span className="mt-auto text-lg leading-7">{done ? <strong className="text-base">{done}</strong> : <Price currency={l.currency} amount={l.price} short={!l.mine && c.gold < l.price} />}</span>
          <span className={cx('flex justify-between gap-2 text-sm', selected ? 'text-bone-dim' : 'text-dusk-300')}>
            <span className="truncate"><span className="sr-only">, from </span>{l.seller.name}</span>
            <span className="shrink-0"><span className="sr-only">, still there for </span>{timeLeft(l.until)}</span>
          </span>
        </span>
      </button>
    </li>
  );
}

/** Why this hero cannot buy it, or null. */
function buyBlock(l, c) {
  if (!canTrade(c)) return `Clear floor ${MARKET.floor} first. Then you can trade with others.`;
  if (tooWeak(l.thing, c)) return `Too weak for you. ${reachOf(l.thing.floor)}.`;
  if (c.gold < l.price) return <>You need <Price currency={l.currency} amount={l.price - c.gold} /> more.</>;
  if (l.item && c.items.filter((i) => !i.equipped).length >= INVENTORY_LIMIT) return <>Your bag is full. <PanelLink to="/hero" className="font-bold text-ember underline underline-offset-4">Make room in it</PanelLink> first.</>;
  return null;
}

/** What the hero should know before paying: that they cannot wear it, and, where the next press buys, what the forge can still do for it. */
function Warning({ l, c, buys = true }) {
  if (!l.item) return null;
  const { flaw, enhance } = l.item;
  const fit = fitOf(l.item, c);
  return (
    <div className="grid gap-1 text-gold empty:hidden">
      {fit.block === 'class' && <p>Made for {fit.by}. {capital(aClass(c.classId))} cannot use it.</p>}
      {fit.block === 'level' && <p>You can wear it from level {fit.need}. You are level {c.level}.</p>}
      {buys && flaw && <p>{flaw === 'cracked' ? 'This item is cracked. A failed enhancement can break it.' : `This item is broken. It stays at +${enhance} and can never be enhanced again.`}</p>}
    </div>
  );
}

function Bill({ l, c }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 [&_dd]:text-right [&_dt]:text-bone-dim">
      <dt>Price</dt><dd className="text-lg"><Price currency={l.currency} amount={l.price} short={!l.mine && c.gold < l.price} /></dd>
      {!l.mine && c.gold >= l.price && <><dt>Leaves you with</dt><dd><Price currency={l.currency} amount={c.gold - l.price} /></dd></>}
      <dt>Sold by</dt><dd className="truncate">{l.seller.name}, {CLASSES[l.seller.classId].name.toLowerCase()}</dd>
      <dt>Still there for</dt><dd>{timeLeft(l.until)}</dd>
    </dl>
  );
}

const Changed = ({ l }) => l.was && !l.gone && !l.bought && (
  <p role="status" className="mb-3 text-gold">The seller has just changed the price from <Price currency={l.currency} amount={l.was} /> to <Price currency={l.currency} amount={l.price} />.</p>
);

const owned = (c, { kind, thing }) => (kind === 'card' ? c.cards : kind === 'potion' ? c.potions : c.materials)?.[thing.id] ?? 0;

/** After it was bought: put it on at once, or go on looking. */
function Bought({ l, c, onLeave }) {
  const equip = useChange('/inventory/equip', { onDone: () => { toast('Equipped', 'good'); onLeave?.(); } });
  const item = l.item && c.items.find((i) => i.id === l.item.id);
  const wears = item && !item.equipped && !fitOf(item, c).block;
  return (
    <div role="status">
      <p className="text-lg font-bold text-verdigris">{item?.equipped ? 'Yours, and you are wearing it.' : l.item ? 'Yours. It is in your bag.' : `Yours. You have ${number(owned(c, l))} now.`}</p>
      {wears && <Button variant="primary" className="mt-4 w-full" busy={equip.isPending} onClick={() => equip.mutate({ itemId: item.id })}>Wear it now</Button>}
    </div>
  );
}

/**
 * One listing in full. `onBuy` asks again before it buys, or buys at once where this already is the question. `leave` is the
 * button beside the one that does it.
 */
function Detail({ l, c, busy, onBuy, asks, onLeave, leave }) {
  const cancel = useCancel(() => {
    toast(returnedTo(l), 'good');
    onLeave?.();
  });
  const worn = l.item && canEquip(CLASSES[c.classId].weapon, l.item) ? c.items.find((i) => i.equipped && i.slot === l.item.slot && i.id !== l.item.id) : null;
  const block = buyBlock(l, c);
  const deal = (
    <div className="deal">
      {l.bought ? <Bought l={l} c={c} onLeave={onLeave} /> : l.gone ? (
        <div role="status">
          <p className="text-lg font-bold">{ENDED[l.gone][1]}</p>
          <p className="text-bone-dim">{ENDED[l.gone][2]}</p>
        </div>
      ) : (
        <>
          <Changed l={l} />
          <Bill l={l} c={c} />
          {!l.mine && (block ? <p className="mt-2 text-gold">{block}</p> : <div className="mt-2 empty:hidden"><Warning l={l} c={c} buys={!asks} /></div>)}
        </>
      )}
      <div className="mt-3 flex gap-2.5 empty:hidden">
        {leave}
        {!l.bought && !l.gone && (l.mine
          ? <Button className="flex-1 px-3" busy={cancel.isPending} onClick={() => cancel.mutate({ listingId: l.id })}>Take it back</Button>
          : <Button variant="primary" className="flex-1 px-3" disabled={!!block} busy={busy} onClick={(e) => e.detail < 2 && onBuy()}>{asks ? 'Buy' : `Buy for ${priceWords(l.price, l.currency)}`}</Button>)}
      </div>
    </div>
  );
  if (l.item) return <ItemDetail item={l.item} against={worn}>{deal}</ItemDetail>;
  const card = CARD_DEFS[l.thing.id];
  return (
    <article>
      <div className="slab item-tile is-wide thing-tile mb-4 h-40 w-full"><StackArt id={l.thing.id} size="9rem" eager className="size-36" /></div>
      <h3 className="text-3xl" style={{ color: goodsColor(l) }}>{goodsTitle(l)}</h3>
      {card && <p className="mt-1">{kindOf(l)} · Floor {card.floor}</p>}
      <p className="mt-1 text-bone-dim">{goodsLine({ thing: l.thing })}</p>
      {l.thing.count > 1 && <p className="mt-1">{each(l.price, l.thing.count)} for one. They are sold together.</p>}
      {l.thing.floor !== undefined && <p className="mt-1">{reachOf(l.thing.floor)}.</p>}
      {!l.bought && <p className="mt-1 text-sm text-dusk-300">You have {number(owned(c, l))}{card && (owned(c, l) === 1 ? ' loose copy' : ' loose copies')}</p>}
      {deal}
    </article>
  );
}

/** Asked once more where the button stands right beside the list. */
function Confirm({ l, c, busy, onClose, onBuy }) {
  const over = l && (l.gone || l.bought);
  const block = l && !over && buyBlock(l, c);
  return (
    <Dialog
      open={!!l}
      onClose={onClose}
      title={l ? (l.bought ? 'Bought' : l.gone ? ENDED[l.gone][1] : `Buy ${goodsTitle(l)}?`) : ''}
      actions={over ? <Button onClick={onClose}>Keep looking</Button> : <><Button onClick={onClose}>Not now</Button><Button variant="primary" busy={busy} disabled={!!block} onClick={onBuy}>Buy</Button></>}
    >
      {l && (
        <div className="flex items-center gap-5 max-sm:flex-col max-sm:items-start">
          <GoodsTile goods={l} eager className="size-28" />
          <div className="min-w-0 flex-1">
            {l.bought ? <Bought l={l} c={c} onLeave={onClose} /> : l.gone ? <p role="status">{ENDED[l.gone][2]}</p> : (
              <>
                <Changed l={l} />
                {l.kind === 'card' && <p className="mb-2 text-bone-dim">{kindOf(l)} · {goodsLine({ thing: l.thing })}</p>}
                <p>It costs <Price currency={l.currency} amount={l.price} short={!!block && c.gold < l.price} />{c.gold >= l.price && <> and leaves you with <Price currency={l.currency} amount={c.gold - l.price} /></>}</p>
                <div className="mt-2">{block ? <p className="text-gold">{block}</p> : <Warning l={l} c={c} />}</div>
              </>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}

const Waiting = () => Array.from({ length: 12 }, (_, i) => <li key={i} aria-hidden="true"><div className="slab ware is-empty" /></li>);

/** Comes into reach a little before the end of the list and asks for more. */
function More({ query }) {
  const ref = useRef();
  const { isFetchingNextPage: busy, isFetchNextPageError: failed, fetchNextPage } = query;
  useEffect(() => {
    if (busy || failed) return undefined;
    const seen = new IntersectionObserver(([e]) => e.isIntersecting && fetchNextPage(), { rootMargin: '500px' });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, [busy, failed, fetchNextPage]);
  return <div ref={ref} className="flex min-h-20 items-center justify-center pt-4"><Button size="sm" className="min-h-11" busy={busy} onClick={() => fetchNextPage()}>{failed ? 'That did not load. Try again' : 'Show more'}</Button></div>;
}

export default function Buy({ onSell }) {
  const c = useMe().data.character;
  const [filters, set] = useFilters();
  const query = useListings(filters);
  const roomy = useMedia('(min-width: 1280px)');
  const wide = useMedia('(min-width: 1024px)');
  /** The listing as it was when it was picked. */
  const [picked, setPicked] = useState(null);
  const [asking, setAsking] = useState(false);
  const aside = useRef(null);
  /** The card that was picked with the keyboard, which then goes on beside the list and comes back here with Escape. */
  const card = useRef(null);
  const [finer, setFiner] = useState(false);
  const buy = useBuy({ onDone: () => setPicked((p) => p && { ...p, bought: true }) });
  const { data, error, isPlaceholderData } = query;
  // One whose price changed while this was being paged through can come up a second time.
  const listings = [...new Map(data?.pages.flatMap((p) => p.listings).map((x) => [x.id, x])).values()];
  const total = data?.pages[0].total ?? 0;
  const narrowed = FILTERS.filter((f) => f !== 'sort' && filters[f]);
  const outside = filters.kind === 'card' ? ['kind', 'q'] : ['kind', 'slot', 'q'];
  const inside = narrowed.filter((f) => f !== 'seller' && !outside.includes(f)).length + (filters.sort ? 1 : 0);
  // One that has left the whole list since was sold or taken back. It must not make way for another under the hand of a buyer.
  const l = picked ? listings.find((x) => x.id === picked.id) ?? (data && !isPlaceholderData && !query.hasNextPage ? { ...picked, gone: !picked.bought && 'unknown' } : picked) : roomy ? listings[0] : undefined;
  const leave = () => {
    setPicked(null);
    setAsking(false);
  };
  const search = (change) => {
    leave();
    set(change);
  };
  const pick = (listing, from) => {
    setPicked(listing);
    card.current = from || null;
  };
  useEffect(() => {
    if (picked && card.current) aside.current?.focus({ preventScroll: true });
  }, [picked]);
  const back = (e) => {
    if (e.key !== 'Escape' || !card.current || e.target.closest('dialog.sheet')) return;
    e.preventDefault();
    card.current.focus();
    card.current = null;
  };
  const list = useRef(null);
  const pay = () => buy.mutate({ listingId: l.id, price: l.price });
  const clear = () => search(Object.fromEntries(FILTERS.map((f) => [f, ''])));

  return (
    <div className="grid gap-x-6 gap-y-4 max-lg:grid-cols-[minmax(0,1fr)] lg:grid-cols-[11.5rem_minmax(0,1fr)] xl:grid-cols-[11.5rem_minmax(0,1fr)_21rem]">
      <a href="#for-sale" className="slab slab-btn sr-only focus:not-sr-only focus:relative focus:col-span-full focus:justify-self-start focus:px-4 focus:py-2.5" onClick={(e) => { e.preventDefault(); list.current.focus(); }}>Skip to the list</a>
      <Kinds filters={filters} set={search} classId={c.classId} />
      <section aria-label="For sale" className="min-w-0">
        {filters.seller && <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-gold/40 bg-dusk-800 p-2">
          <h2 className="min-w-0 truncate pl-2 text-xl text-gold">{filters.seller}’s stall</h2>
          <Button size="sm" className="shrink-0" onClick={() => search({ seller: '' })}>All sellers</Button>
        </div>}
        <div className="flex flex-wrap items-center gap-2.5">
          <Search value={filters.q ?? ''} onChange={(q) => search({ q })} className="min-w-40 flex-1" />
          {wide ? <Finer filters={filters} set={search} /> : <Button size="sm" className="min-h-11" aria-haspopup="dialog" onClick={() => setFiner(true)}>{inside ? `Filter (${inside})` : 'Filter'}</Button>}
        </div>
        <div className="mt-3 mb-3 flex min-h-11 items-center justify-between gap-4 max-sm:my-1.5">
          <p role="status" className="text-bone-dim">{data && !isPlaceholderData ? `${number(total)} for sale` : error ? '' : 'Looking around'}</p>
          <span className="flex flex-wrap justify-end gap-2 *:whitespace-nowrap">
            {wide && <Mine filters={filters} set={search} />}
            {narrowed.length > 0 && <Button size="sm" className="min-h-11" onClick={clear}>Show everything</Button>}
            <Button size="sm" className="min-h-11" busy={query.isRefetching && !query.isFetchingNextPage && !isPlaceholderData} onClick={() => { leave(); marketChanged('list'); }}>Look again</Button>
          </span>
        </div>
        {error && !data ? (
          <Empty title="The market cannot be reached" action={<Button variant="primary" onClick={() => query.refetch()}>Try again</Button>}>{error.message}</Empty>
        ) : data && !total ? (
          narrowed.length
            ? <Empty title="Nothing like that is for sale" action={<Button variant="primary" onClick={clear}>Show everything</Button>}>Nobody has put up what you are looking for. Look for less, or come back later.</Empty>
            : <Empty title="The tables are empty" action={<Button variant="primary" onClick={onSell}>Sell something</Button>}>Everything here is brought by other heroes, and right now nobody is selling. What you carried down from the Tower could be the first.</Empty>
        ) : (
          <>
            <ul ref={list} id="for-sale" tabIndex={-1} aria-label="Things for sale" aria-busy={!data || isPlaceholderData} className={cx('grid outline-none grid-cols-[repeat(auto-fill,minmax(9.6rem,1fr))] gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(10.75rem,1fr))] sm:gap-3', isPlaceholderData && 'opacity-60')}>
              {data ? listings.map((x) => <Ware key={x.id} l={x} c={c} selected={x.id === l?.id} onPick={pick} />) : <Waiting />}
            </ul>
            {query.hasNextPage && !isPlaceholderData && <More query={query} />}
          </>
        )}
      </section>
      {roomy ? (l || (!data && !error)) && (
        <aside ref={aside} tabIndex={-1} aria-label={l ? `Selected: ${goodsTitle(l)}` : 'Selected'} className="min-w-0 outline-none" onKeyDown={back}>
          <Slab className="market-side min-h-96">
            <div key={l?.id} className="scroll-thin min-h-0 overflow-y-auto p-6">{l && <Detail l={l} c={c} asks onBuy={() => { setPicked(l); setAsking(true); }} onLeave={leave} />}</div>
          </Slab>
        </aside>
      ) : (
        <Dialog open={!!l} onClose={leave} className="w-[92vw] max-w-md">
          {l && <Detail l={l} c={c} busy={buy.isPending} onBuy={pay} onLeave={leave} leave={<Button className={cx('px-4', (l.gone || l.bought) && 'flex-1')} onClick={leave}>{l.gone || l.bought ? 'Keep looking' : 'Close'}</Button>} />}
        </Dialog>
      )}
      {roomy && <Confirm l={asking ? l : null} c={c} busy={buy.isPending} onClose={() => setAsking(false)} onBuy={pay} />}
      <Dialog open={finer && !wide} onClose={() => setFiner(false)} title="Filter" className="w-[92vw] max-w-md" actions={<Button variant="primary" onClick={() => setFiner(false)}>{data && !isPlaceholderData ? `Show ${number(total)}` : 'Show'}</Button>}>
        <div className="grid gap-4"><Finer filters={filters} set={search} tall /></div>
      </Dialog>
    </div>
  );
}
