import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { CARD_DEFS, CURRENCIES, MARKET, canTrade, draughtPrice, feeOf, highestCleared, kindOfThing, sellBlock, sellValue, thingName } from '@ascension/shared';
import { cx, number } from '../../lib/format.js';
import { ago, each, fitOf, marketChanged, middlePrice, useStall, useWorth } from '../../lib/market.js';
import { useChange, useMe } from '../../lib/me.js';
import { ItemPower, flawWords } from '../ItemCard.jsx';
import { Button, Dialog, toast } from '../ui.jsx';
import { GoodsTile, Price, Verdict, goodsColor, goodsLine, goodsTitle, kindOf, priceWords, reachOf } from './parts.jsx';

/**
 * The digits of what was typed. A point stays, so that 99.50 is seen as what it is and never becomes 9,950. With three digits
 * behind it, as in 1.250, it only kept the thousands apart.
 */
const digits = (text) => {
  const [whole, ...rest] = text.replace(/[^\d.]/g, '').split('.');
  const thousands = rest.every((part) => part.length === 3);
  const start = `${whole}${thousands ? rest.join('') : ''}`.replace(/^0+(?=\d)/, '').slice(0, 12);
  return thousands ? start : `${start}.${rest.join('').slice(0, 2)}`;
};
/** The commas shown are only for reading. One that is typed, or stands before the last two digits of what is pasted, was meant. */
const typed = ({ target: { value, selectionStart: at }, nativeEvent: { data, inputType } }) => {
  if (data === ',') return `${value.slice(0, at - 1)}.${value.slice(at)}`;
  return inputType === 'insertFromPaste' ? value.replace(/,(?=\d{1,2}$)/, '.') : value;
};
const grouped = (text) => {
  const [whole, part] = text.split('.');
  return `${whole && number(Number(whole))}${part === undefined ? '' : `.${part}`}`;
};

/** A whole number with thousands kept apart while it is typed. `value` is what was typed without the commas, empty while there is nothing. */
function NumberField({ label, value, onChange, most, note, inputRef, children }) {
  const id = useId();
  const own = useRef(null);
  const ref = inputRef ?? own;
  /** How many digits and points stood right of the caret: it goes back there once the commas have moved. */
  const right = useRef(null);
  useLayoutEffect(() => {
    if (right.current === null) return;
    const text = ref.current.value;
    let at = text.length;
    for (let left = right.current; left > 0 && at > 0; at--) if (/[\d.]/.test(text[at - 1])) left--;
    ref.current.setSelectionRange(at, at);
    right.current = null;
  });
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-bold">{label}</label>
        {note && <span id={`${id}-note`} className="text-sm text-bone-dim">{note}</span>}
      </div>
      <div className="slab slab-field flex items-center [--cut:8px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]">
        <input
          ref={ref} id={id} inputMode="numeric" autoComplete="off" value={grouped(value)} placeholder="0" aria-describedby={note ? `${id}-note` : undefined}
          className="h-12 w-full min-w-0 bg-transparent px-4 text-lg font-bold text-bone outline-none placeholder:text-dusk-500"
          onChange={(e) => {
            const text = typed(e);
            right.current = text.slice(e.target.selectionStart).replace(/[^\d.]/g, '').length;
            const next = digits(text);
            onChange(next && Number(next) > most ? String(most) : next);
          }}
        />
        {children}
      </div>
    </div>
  );
}

/** What others really paid. Without a sale only what the smith or the Still would say. */
function Help({ goods, count, onUse }) {
  const c = useMe().data.character;
  const { data, isPending, isError } = useWorth(goods);
  const { item, thing } = goods;
  const middle = data && middlePrice(data.recent);
  const smith = item && sellValue(item);
  // Never less than leaves as much as the smith would give.
  const suggested = middle && Math.max(1, Math.round(middle * count), smith ? Math.ceil(smith / (1 - MARKET.fee)) : 0);
  // As high as it will be once the answer is there, so the button below stays where it is.
  return (
    <div className="min-h-30 text-sm max-sm:min-h-22" aria-live="polite">
      {isPending ? <p className="text-dusk-300">Asking what others paid</p> : isError ? <p className="text-dusk-300">Earlier prices could not be loaded. You can sell all the same.</p> : data.recent.length ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p><strong className="text-base">Sold lately</strong></p>
            {suggested && <Button size="sm" onClick={() => onUse(suggested)}>Use {number(suggested)}</Button>}
          </div>
          <ul className="sm:mt-1.5">
            {data.recent.slice(0, 3).map((r, i) => (
              <li key={i} className={cx('flex justify-between gap-3 leading-6', i > 0 && 'max-sm:hidden')}>
                <span className="text-bone-dim">{item ? `Level ${r.level}${r.enhance ? `, +${r.enhance}` : ''}${flawWords(r)}` : r.count === 1 ? 'One piece' : `${number(r.count)} pieces`}<span className="text-dusk-300">, {ago(r.at)}</span></span>
                <span><Price currency="gold" amount={r.price} />{r.count > 1 && <span className="text-dusk-300">, {each(r.price, r.count)} for one</span>}</span>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="text-bone-dim">Nobody has bought {item ? 'one like it' : 'any'} here yet, so there is no price to go by.</p>}
      {data && item && <p className="mt-1.5 text-bone-dim max-sm:mt-0.5">The smith pays <Price currency="gold" amount={smith} /></p>}
      {data && thing && kindOfThing(thing.id) === 'potion' && <p className="mt-1.5 text-bone-dim">The Still asks you <Price currency="gold" amount={draughtPrice(thing.id, c.progress)} /> for a fresh one. {reachOf(thing.floor ?? highestCleared(c.progress))}.</p>}
    </div>
  );
}

/** The short way, where it brings more. Asked once more, because the smith gives nothing back. */
function ToTheSmith({ item, onDone }) {
  const [asked, setAsked] = useState(false);
  const pays = sellValue(item);
  const sell = useChange('/inventory/dispose', { onDone: () => { toast(`Sold to the smith for ${number(pays)} Gold`, 'good'); setAsked(false); onDone?.(); } });
  return (
    <>
      <Button size="sm" className="shrink-0" onClick={() => setAsked(true)}>Sell to the smith</Button>
      <Dialog open={asked} onClose={() => setAsked(false)} title={`Sell ${goodsTitle({ item })} to the smith?`} actions={<><Button onClick={() => setAsked(false)}>Keep</Button><Button variant="danger" busy={sell.isPending} onClick={() => sell.mutate({ itemIds: [item.id], mode: 'sell' })}>Sell</Button></>}>
        <p>You get <Price currency="gold" amount={pays} /> at once. This cannot be undone.</p>
      </Dialog>
    </>
  );
}

/**
 * Name a price. With `listing` it changes the price of something that is up already, otherwise it puts `goods` up:
 * { item } or { thing: { id, count } }, the count being all there is. `leave` is the button beside the one that does it.
 */
export function SellForm({ goods, listing, onDone, leave, focus = true }) {
  const c = useMe().data.character;
  const stall = useStall();
  const [price, setPrice] = useState(listing ? String(listing.price) : '');
  const [count, setCount] = useState('1');
  const field = useRef(null);
  const currency = listing?.currency ?? 'gold';
  const has = goods.thing?.count;
  const n = goods.thing ? (listing ? goods.thing.count : /^\d+$/.test(count) ? Number(count) : 0) : 1;
  const whole = /^\d*$/.test(price);
  const amount = whole ? Number(price) : 0;
  const fee = amount ? feeOf(amount, currency) : 0;
  const smith = goods.item && sellValue(goods.item);
  const change = useChange(listing ? '/market/reprice' : '/market/list', {
    onDone: ({ listing: l }) => {
      marketChanged('list', 'mine');
      toast(listing ? `Now ${priceWords(l.price, l.currency)}` : `${goodsTitle(l)} is up for ${priceWords(l.price, l.currency)}`, 'good');
      onDone?.(l);
    },
    onFail: () => marketChanged('mine'),
  });
  // A finger would only call up the keyboard over what is to be read first.
  useEffect(() => {
    if (focus && window.matchMedia('(pointer: fine)').matches) field.current.focus({ preventScroll: true });
  }, [focus]);

  const up = stall.data?.listings.length;
  const full = !listing && up >= MARKET.listings;
  const block = !canTrade(c) ? `Clear floor ${MARKET.floor} first. Then you can trade with others.`
    : goods.item && sellBlock(goods.item) === 'socketed' ? 'Remove all cards from this item before listing it.'
    : full ? `Your stall is full: ${MARKET.listings} things are up. Take one back first.` : null;
  const poor = !block && amount > 0 && smith > amount - fee;
  const ready = !block && amount >= 1 && n >= 1 && (!goods.thing || n <= has) && amount !== listing?.price;
  const send = (e) => {
    e.preventDefault();
    if (!ready || change.isPending) return;
    change.mutate(listing ? { listingId: listing.id, price: amount } : goods.item ? { itemId: goods.item.id, price: amount } : { thing: goods.thing.id, count: n, price: amount });
  };
  return (
    <form className="grid gap-4" onSubmit={send}>
      {goods.thing && !listing && (
        <NumberField label={`How many of your ${number(has)}`} value={count} most={has} onChange={setCount}>
          <span className="flex gap-1.5 pr-1.5">
            <Button size="sm" className="w-10 px-0" aria-label="One fewer" disabled={n <= 1} onClick={() => setCount(String(n - 1))}>−</Button>
            <Button size="sm" className="w-10 px-0" aria-label="One more" disabled={n >= has} onClick={() => setCount(String(n + 1))}>+</Button>
            <Button size="sm" className="px-3" disabled={n === has} onClick={() => setCount(String(has))}>All</Button>
          </span>
        </NumberField>
      )}
      <NumberField label={n > 1 ? `Price for all ${number(n)}, in ${CURRENCIES[currency].name}` : `Price in ${CURRENCIES[currency].name}`} value={price} onChange={setPrice} most={MARKET.maxPrice} inputRef={field} note={n > 1 && amount > 0 && `${each(amount, n)} for one`} />
      <Help goods={goods} count={n || 1} onUse={(p) => { setPrice(String(p)); field.current.focus({ preventScroll: true }); }} />
      <div className="deal">
      <dl className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-0.5 [&_dd]:text-right [&_dt]:text-bone-dim">
        <dt>The market keeps {CURRENCIES[currency].fee * 100}%</dt><dd><Price currency={currency} amount={fee} /></dd>
        <dt>You get</dt><dd className="text-lg"><Price currency={currency} amount={amount - fee} /></dd>
      </dl>
      <div className="my-2 flex min-h-10 items-center justify-between gap-3">
        <p role="status" className={cx('text-sm leading-snug', block || poor || !whole ? 'text-gold' : 'text-bone-dim')}>
          {block ?? (!whole ? `${CURRENCIES[currency].name} comes in whole pieces. Leave out what stands behind the point.` : poor ? 'The smith would give you more, and at once.' : listing ? '' : `If nobody buys it within ${MARKET.days} days, you get it back.${up ? ` ${up} of your ${MARKET.listings} places are taken.` : ''}`)}
        </p>
        {poor && !sellBlock(goods.item) && <ToTheSmith item={goods.item} onDone={() => onDone?.()} />}
      </div>
      <div className="flex gap-2.5">
        {leave}
        <Button type="submit" variant="primary" className="flex-1 px-3" busy={change.isPending} disabled={!ready}>{listing ? 'Change the price' : 'Put it up for sale'}</Button>
      </div>
      </div>
    </form>
  );
}

/** What is about to be given away, and whether the hero could do with it. */
export function GoodsHead({ goods }) {
  const c = useMe().data.character;
  const { item, thing } = goods;
  const fit = item && fitOf(item, c);
  return (
    <header className="mb-4">
      <div className="flex items-center gap-4">
        <GoodsTile goods={goods} eager className="size-24 max-sm:size-20" />
        <div className="min-w-0">
          <h3 className="text-2xl leading-7" style={{ color: goodsColor(goods) }}>{thing ? thingName(thing.id) : goodsTitle(goods)}</h3>
          {thing && CARD_DEFS[thing.id] && <p className="mt-1 text-sm">{kindOf(goods)} · Floor {CARD_DEFS[thing.id].floor}</p>}
          <p className="mt-1 text-sm text-bone-dim">{goodsLine({ item, thing })}</p>
          {fit && <p className="text-sm"><Verdict fit={fit} />{fit.block !== 'class' && fit.diff !== 0 && (fit.worn ? ' than what you wear' : ' for you')}{fit.block === 'level' && `, from level ${fit.need}`}</p>}
        </div>
      </div>
      {item && <ItemPower item={item} className="mt-3 text-sm leading-snug" />}
      {item?.flaw && <p className="mt-3 text-sm leading-snug text-gold">Buyers see that it is {item.flaw}.</p>}
    </header>
  );
}

/** The same over any page: from the bag, from the loot of a fight, or for something that is up already. */
export function SellDialog({ goods, listing, onClose, onDone }) {
  const open = !!goods;
  return (
    <Dialog open={open} onClose={onClose} title={listing ? 'Change the price' : 'Sell on the market'} className="w-[92vw] max-w-md">
      {open && (
        <>
          <GoodsHead goods={goods} />
          <SellForm goods={goods} listing={listing} onDone={(l) => { onDone?.(l); onClose(); }} leave={<Button className="px-4" onClick={onClose}>{listing ? 'Not now' : 'Keep it'}</Button>} />
        </>
      )}
    </Dialog>
  );
}
