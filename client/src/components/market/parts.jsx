import { CARD_DEFS, CURRENCIES, RARITIES, SLOTS, cardText, thingName } from '@ascension/shared';
import { cx, number } from '../../lib/format.js';
import { THINGS, each } from '../../lib/market.js';
import CardArt from '../CardArt.jsx';
import { ItemTile, flawWords, fullName, rarityColor } from '../ItemCard.jsx';
import { ThingIcon } from '../Things.jsx';
import { Money } from '../ui.jsx';

/** How an amount of each currency is written. Every price of the Market goes through here. */
const WRITTEN = { gold: Money };
export function Price({ currency, ...rest }) {
  const Amount = WRITTEN[currency];
  return <Amount {...rest} />;
}
/** The same in words alone, for messages: "1,250 Gold". */
export const priceWords = (amount, currency) => `${number(amount)} ${CURRENCIES[currency].name}`;

const rarityName = (id) => RARITIES.find((r) => r.id === id).name;

export function StackArt({ id, size, className, eager }) {
  return CARD_DEFS[id] ? <CardArt id={id} size={size} className={className} /> : <ThingIcon id={id} art eager={eager} className={className} />;
}

/** The picture of what is traded: { item } or { thing: { id, count } }. The name stands next to it. */
export function GoodsTile({ goods: { item, thing }, className = 'size-16', eager }) {
  if (item) return <ItemTile item={item} eager={eager} className={cx('pointer-events-none', className)} label="" />;
  return (
    <span aria-hidden="true" className={cx('slab item-tile thing-tile', className)}>
      <StackArt id={thing.id} size="82%" eager={eager} className="size-[82%]" />
      <span className="item-sign is-plus">{number(thing.count)}</span>
    </span>
  );
}

export function goodsColor({ item, thing }) {
  if (item) return rarityColor(item.rarity);
  const card = CARD_DEFS[thing.id];
  if (card) return card.rank === 'Boss' ? 'var(--color-gold)' : 'var(--color-verdigris)';
}
export const returnedTo = ({ kind }) => kind === 'gear' ? 'Back in your bag' : kind === 'card' ? 'Back with your loose cards' : 'Back with your supplies';
export const goodsTitle = ({ item, thing }) => (item ? fullName(item) : `${number(thing.count)}\u00a0×\u00a0${thingName(thing.id)}`);
/** "Rare helmet, level 12, cracked", "12.5 for one" */
export function goodsLine({ item, thing, price }) {
  if (item) return `${rarityName(item.rarity)} ${SLOTS[item.slot].name.toLowerCase()}, level ${item.level}${flawWords(item)}`;
  const card = CARD_DEFS[thing.id];
  if (card) return price ? `Floor ${card.floor}${thing.count > 1 ? ` · ${each(price, thing.count)} each` : ''}` : cardText(thing.id);
  return price ? (thing.count > 1 ? `${each(price, thing.count)} for one` : 'One piece') : THINGS[thing.id].desc;
}
export function kindOf({ item, thing, kind }) {
  if (item) return `${rarityName(item.rarity)} ${SLOTS[item.slot].name.toLowerCase()}`;
  const card = CARD_DEFS[thing.id];
  if (card) return `${card.rank} · ${SLOTS[card.slot].name}`;
  return kind === 'potion' ? 'Draught' : 'Material';
}
/** Who can use a draught that was put up by somebody at the foot of the Tower. */
export const reachOf = (floor) => `For heroes who have cleared no floor above ${floor}`;

/** Better or worse than what the hero wears, in one line. `fit` comes from fitOf(). */
export function Verdict({ fit, className }) {
  if (fit.block === 'class') return <span className={cx('text-dusk-300', className)}>For {fit.by}</span>;
  if (!fit.diff) return <span className={cx('text-bone-dim', className)}>As good as yours</span>;
  return <span className={cx('font-bold', fit.diff < 0 ? 'text-[#ff9aa9]' : fit.block ? 'text-gold' : 'text-verdigris', className)}>{number(Math.abs(fit.diff))} {fit.diff > 0 ? 'more' : 'less'} power</span>;
}

/** What stands where a list would be: what is so, and what one can do about it. */
export function Empty({ title, children, action }) {
  return (
    <div className="market-empty flex flex-col items-center px-4 text-center">
      <p className="font-display text-3xl">{title}</p>
      <p className="mt-2 max-w-md text-bone-dim">{children}</p>
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
