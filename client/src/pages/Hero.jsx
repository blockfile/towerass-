import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import {
  CLASSES, SUPERIOR, ITEM_TEMPLATES, weaponClass, canPromote, MATERIALS, MATERIAL_IDS, POTION_IDS, RARITIES, SLOTS, SLOT_IDS, STAT_IDS, STATS,
  cardCapacity, socketCost, canEquip, cooldownReduction, totalCastReduction, gearChange, itemStats, leadOf, levelToWear, rarityOf, rarityRank, salvageYield, sellBlock, sellValue,
} from '@ascension/shared';
import BattleLoadouts from '../components/BattleLoadouts.jsx';
import { BagCount } from '../components/BagRoom.jsx';
import { ItemDetail, ItemTile, flawWords, fullName } from '../components/ItemCard.jsx';
import { SocketUpgrade } from '../components/ForgeActions.jsx';
import CardAlbum from '../components/CardAlbum.jsx';
import JobTab from '../components/JobTab.jsx';
import SkillsTab from '../components/SkillsTab.jsx';
import { SellDialog } from '../components/market/SellForm.jsx';
import { Price } from '../components/market/parts.jsx';
import { ThingIcon, Things, materialWords } from '../components/Things.jsx';
import { Glyph, ItemIcon } from '../components/icons.jsx';
import { Button, Dialog, Money, Select, Slab, toast } from '../components/ui.jsx';
import { cx, listOf, number, statValue } from '../lib/format.js';
import { useMedia, useTitle } from '../lib/hooks.js';
import { timeLeft, useCancel, useStall } from '../lib/market.js';
import { useChange, useMe } from '../lib/me.js';
import { floorForReaction } from '../lib/tower.js';
import HeroView from '../three/HeroView.jsx';
import { goodsForGold } from '../shop/shops.js';
import chest from '../art/field-chest.svg';
import { classColors } from '../lib/classColors.js';
import { lookOf } from '../three/actor.js';

const LEFT = ['weapon', 'helmet', 'armor', 'gloves'];
const RIGHT = ['boots', 'ring', 'necklace', 'artifact'];
const STAT_ORDER = ['hp', 'mana', 'atk', 'matk', 'def', 'speed', 'crit', 'critDmg'];
const SORT = {
  newest: ['Newest first', (a, b) => b.createdAt.localeCompare(a.createdAt)],
  rarity: ['Rarest first', (a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || b.level - a.level],
  level: ['Highest level', (a, b) => b.level - a.level || rarityRank(b.rarity) - rarityRank(a.rarity)],
  slot: ['By slot', (a, b) => SLOT_IDS.indexOf(a.slot) - SLOT_IDS.indexOf(b.slot) || b.level - a.level],
};
/** The most tiles shown of what is about to go: full rows at 6 and at 8 to a row. */
const PILE = 24;
const precious = (i) => i.enhance > 0 || rarityRank(i.rarity) >= 2;
/** Up to four by name, and how many more there are. */
const named = (items, name) => listOf([...items.slice(0, 4).map(name), items.length > 4 && `${items.length - 4} more`].filter(Boolean));

/** Total materials from breaking down several items. */
function yieldOf(items) {
  const out = {};
  for (const i of items) for (const [k, n] of Object.entries(salvageYield(i))) out[k] = (out[k] ?? 0) + n;
  return out;
}
const Yield = ({ items }) => (
  <span className="inline-flex flex-wrap items-center gap-x-3">
    {Object.entries(yieldOf(items)).map(([k, n]) => (
      <span key={k} className="inline-flex items-center gap-1.5 font-bold"><ThingIcon id={k} art className="size-10" />{materialWords(k, n)}</span>
    ))}
  </span>
);

/** On a button: what an item brings. */
const Gain = ({ verb, things }) => (
  <span className="grid justify-items-center py-1">
    {verb} for
    <span className="flex gap-2.5">
      {Object.entries(things).map(([k, n]) => (
        <span key={k} className={cx('flex items-center gap-1 font-bold', k === 'gold' && 'text-gold')}><ThingIcon id={k} art className="size-7" /><span className="sr-only">{k === 'gold' ? 'Gold' : MATERIALS[k].name} </span>{number(n)}</span>
      ))}
    </span>
  </span>
);

function Slot({ slot, item, selected, onPick }) {
  if (item) return <ItemTile item={item} selected={selected} onClick={() => onPick(item.id)} className="size-(--slot-size)" label={`${SLOTS[slot].name}: ${fullName(item)}, ${rarityOf(item.rarity).name.toLowerCase()}, level ${item.level}${flawWords(item)}`} />;
  return (
    <div role="img" aria-label={`${SLOTS[slot].name}: empty`} title={SLOTS[slot].name} className="slab grid size-(--slot-size) place-items-center [--cut:14%] [--lean:0.306] [--face:var(--color-dusk-950)]">
      <ItemIcon slot={slot} className="size-1/2 text-dusk-500" />
    </div>
  );
}

/** What the hero's own hands have done: the part of a build no item can raise. */
function Record({ skill }) {
  const [open, setOpen] = useState(false);
  const { fights, reactionMs, bestReactionMs, perfectDodges, parries } = skill;
  const reach = reactionMs === null ? 0 : floorForReaction(reactionMs);
  return (
    <>
      <button type="button" className="hero-help" onClick={() => setOpen(true)}>Combat record</button>
      <Dialog open={open} title="Your reactions" onClose={() => setOpen(false)} actions={<Button onClick={() => setOpen(false)}>Close</Button>}>
        {reactionMs === null ? (
          <p className="mt-2 text-bone-dim">Dodge or parry a few blows and your reaction time appears here. {fights ? '' : 'It is measured from the flash of an attack to your answer.'}</p>
        ) : (
          <>
            <p className="mt-2 flex items-baseline gap-3">
              <span className="font-display text-5xl leading-none text-verdigris">{number(reactionMs)}</span>
              <span>milliseconds on average{bestReactionMs !== null && `, ${number(bestReactionMs)} at best`}</span>
            </p>
            <p className="mt-2 text-bone-dim">
              {reach ? `Quick enough for floor ${reach}, where a blow lands ${number(leadOf(reach) * 1000)} milliseconds after its flash.` : 'The first floor gives you a little less time than that. Answer as soon as you see the flash.'}
            </p>
          </>
        )}
        <dl className="mt-3 flex gap-8">
          {[['Fights', fights], ['Perfect dodges', perfectDodges], ['Parries', parries]].map(([k, v]) => (
            <div key={k}>
              <dt className="text-sm text-bone-dim">{k}</dt>
              <dd className="text-lg font-bold">{number(v)}</dd>
            </div>
          ))}
        </dl>
      </Dialog>
    </>
  );
}

function Sheet({ c, look, worn, picked, onPick }) {
  const fromGear = useMemo(() => {
    const sum = {};
    for (const i of Object.values(worn)) for (const [k, v] of Object.entries(itemStats(i))) sum[k] = (sum[k] ?? 0) + v;
    return sum;
  }, [worn]);
  const slots = (list) => <div className="z-10 grid content-between gap-2">{list.map((s) => <Slot key={s} slot={s} item={worn[s]} selected={worn[s]?.id === picked} onPick={onPick} />)}</div>;
  return (
    <div style={{ '--aura': classColors[c.classId] }} className="gear-sheet hero-panel scroll-thin grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3.5">
      <div className="relative mx-auto flex w-full max-w-md justify-between bg-[radial-gradient(55%_60%_at_50%_52%,#38506e_0%,transparent_100%)] [--slot-size:clamp(3.25rem,16vw,4.25rem)] lg:[--slot-size:clamp(4rem,8.75dvh,5rem)]">
        {slots(LEFT)}
        <div className="absolute inset-x-[calc(var(--slot-size)-0.5rem)] inset-y-0" role="img" aria-label={`${c.name} in current equipment`}>
          <HeroView classId={c.classId} look={look} />
        </div>
        {slots(RIGHT)}
      </div>
      <BattleLoadouts c={c} />
      <div className="flex items-center justify-between gap-3 border-b border-brass/50 pb-3">
        <div className="min-w-0">
          <h1 className={cx('pb-1 leading-none wrap-anywhere', c.name.length > 11 ? 'text-[1.625rem] lg:text-3xl' : 'text-4xl lg:text-[2.65rem]')}>{c.name}</h1>
          <p className="text-sm text-bone-dim">{SUPERIOR[c.job]?.name ?? CLASSES[c.classId].name} · Base {c.level} · Job {c.jobLevel}</p>
        </div>
        <p className="shrink-0 text-right">
          <span className="block font-display text-4xl leading-none text-gold lg:text-[2.65rem]">{number(c.power)}</span>
          <span className="flex items-center justify-end gap-1 text-sm text-bone-dim"><Glyph id="power" className="size-4 text-gold" />Power</span>
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 lg:gap-x-7">
        {STAT_ORDER.filter((s) => STAT_IDS.includes(s)).map((s) => (
          <div key={s} className="flex flex-wrap justify-between gap-x-1.5 border-b border-dusk-500/35 py-0.5" title={fromGear[s] ? `${statValue(s, fromGear[s])} from equipment` : undefined}>
            <dt className={s === 'matk' ? 'text-verdigris' : 'text-bone-dim'}>{STATS[s].name}</dt>
            <dd className="font-bold">{statValue(s, c.stats[s])}</dd>
          </div>
        ))}
        {[
          ['Cooldowns', cooldownReduction(c.stats), c.stats.cooldown],
          ['Cast time', totalCastReduction(c.stats), c.stats.castSpeed],
        ].map(([label, total, gear]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-1 border-b border-dusk-500/35 py-0.5"
            title={`DEX and equipment combined. Gear reduces the remaining time by ${statValue('cdr', 100 * (gear ?? 0))}.`}>
            <dt className="text-bone-dim">{label}</dt>
            <dd className={cx('font-bold', gear > 0 && 'text-verdigris')}>{total > 0 && '−'}{statValue('cdr', 100 * total)}</dd>
          </div>
        ))}
        <div className="gear-record col-span-2"><dt className="sr-only">Reaction times</dt><dd><Record skill={c.skill} /></dd></div>
      </dl>
    </div>
  );
}

function Supplies({ c }) {
  const things = Object.fromEntries([...POTION_IDS.map((id) => [id, c.potions[id] ?? 0]), ...MATERIAL_IDS.map((id) => [id, c.materials[id] ?? 0])]);
  return (
    <section aria-labelledby="supplies-title" className="mt-7 border-t border-brass/50 pt-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="supplies-title" className="text-3xl">Supplies</h2>
        {Object.values(things).some(Boolean) && <Button size="sm" to="/market?tab=sell">Sell on the market</Button>}
      </div>
      <Things things={things} className="grid grid-cols-3 gap-3 @sm:grid-cols-5" />
    </section>
  );
}

/** What stands in for all the other buttons while an item is for sale: it can do nothing else until it is taken back. */
function OnMarket({ item, onReprice }) {
  const stall = useStall();
  const cancel = useCancel(() => toast('Back in your bag', 'good'));
  const listing = stall.data?.listings.find((l) => l.item?.id === item.id);
  return (
    <div className="mt-6 low:mt-3">
      <p className="text-lg font-bold">On the market</p>
      <p className="mt-1 mb-4 min-h-12 text-bone-dim">{listing ? <>For <Price currency={listing.currency} amount={listing.price} />, {timeLeft(listing.until)} left. You cannot wear or change it until you take it back.</> : stall.isError ? 'The market cannot be reached right now.' : ''}</p>
      <div className="grid grid-cols-2 gap-2.5">
        <Button disabled={!listing} onClick={() => onReprice(listing)}>Change price</Button>
        <Button disabled={!listing} busy={cancel.isPending} onClick={() => cancel.mutate({ listingId: listing.id })}>Take back</Button>
      </div>
    </div>
  );
}

function Detail({ item, c, worn, act, onDispose, onMarket, onCards }) {
  const wearing = worn[item.slot];
  const fits = canEquip(CLASSES[c.classId].weapon, item);
  const need = levelToWear(item);
  const busy = act.isPending;
  const against = fits && wearing && wearing.id !== item.id ? wearing : null;
  if (item.tradeStatus === 'listed') return <ItemDetail item={item} against={against}><OnMarket item={item} onReprice={(listing) => onMarket({ goods: { item }, listing })} /></ItemDetail>;
  return (
    <ItemDetail item={item} against={against}>
      <div className="mt-6 grid gap-2.5 low:mt-3 low:gap-2 lg:low:[&_.slab-btn]:min-h-10">
        {item.equipped ? (
          <Button busy={busy} onClick={() => act.mutate({ itemId: item.id, on: false })}>Take off</Button>
        ) : fits && c.level < need ? (
          <p className="text-bone-dim">You can wear this from level {need}.</p>
        ) : fits ? (
          <Button variant="primary" busy={busy} onClick={() => act.mutate({ itemId: item.id, on: true })}>{wearing ? 'Equip instead' : 'Equip'}</Button>
        ) : (
          <p className="text-bone-dim">Requires the {weaponClass(ITEM_TEMPLATES[item.templateId].weapon).name} class.</p>
        )}
        {cardCapacity(item) > 0 && <div className={cx('grid gap-2', socketCost(item) && 'grid-cols-[1fr_auto]')}>
          <Button size="sm" onClick={() => onCards(item.id)}>Manage cards · {item.cards?.length ?? 0}/{cardCapacity(item)}</Button>
          {socketCost(item) && <SocketUpgrade key={item.id} item={item} c={c} busy={busy} variant="quiet" />}
        </div>}
        {!!item.cards?.length && <p className="text-sm text-gold">Remove all cards before selling, salvaging or listing this item.</p>}
        {sellBlock(item) ? item.flaw !== 'broken' && <Button to="/forge" state={{ itemId: item.id }}>Enhance at the forge</Button> : item.flaw === 'broken' ? <Button size="sm" className="min-h-12" onClick={() => onMarket({ goods: { item } })}>Sell on the market</Button> : (
          <div className="grid grid-cols-2 gap-2.5">
            <Button size="sm" className="min-h-12" to="/forge" state={{ itemId: item.id }}>Enhance</Button>
            <Button size="sm" className="min-h-12 px-2" onClick={() => onMarket({ goods: { item } })}>Sell on the market</Button>
          </div>
        )}
        {!item.equipped && !item.cards?.length && (
          <div className="grid grid-cols-2 gap-2.5">
            <Button size="sm" onClick={() => onDispose('sell', [item])}><Gain verb="Sell" things={{ gold: sellValue(item) }} /></Button>
            <Button size="sm" onClick={() => onDispose('salvage', [item])}><Gain verb="Salvage" things={salvageYield(item)} /></Button>
          </div>
        )}
      </div>
    </ItemDetail>
  );
}

/** `gains`: what each item would change the hero's power by. */
function DisposeDialog({ ask, gains, busy, onClose, onKeep, onConfirm }) {
  const items = ask?.items ?? [];
  const sell = ask?.mode === 'sell';
  const better = items.filter((i) => gains.get(i.id) > 0).sort((a, b) => gains.get(b.id) - gains.get(a.id));
  const good = items.filter((i) => precious(i) && !better.includes(i));
  const fit = items.length > PILE ? PILE - 1 : items.length;
  const what = items.length === 1 ? fullName(items[0]) : `${items.length} items`;
  return (
    <Dialog
      open={!!ask}
      onClose={onClose}
      title={`${sell ? 'Sell' : 'Salvage'} ${what}?`}
      className={items.length > 1 && 'w-[92vw]'}
      actions={<><Button onClick={onClose}>Keep</Button><Button variant="danger" busy={busy} onClick={onConfirm}>{sell ? 'Sell' : 'Salvage'}</Button></>}
    >
      {items.length > 1 && (
        <ul className="mb-5 grid grid-cols-6 gap-1.5 sm:grid-cols-8">
          {[...items].sort(SORT.rarity[1]).slice(0, fit).map((i) => <li key={i.id}><ItemTile item={i} eager className="aspect-square w-full" /></li>)}
          {items.length > fit && <li className="grid place-items-center text-lg font-bold text-bone-dim"><span aria-hidden="true">+{items.length - fit}</span><span className="sr-only">and {items.length - fit} more</span></li>}
        </ul>
      )}
      {better.length > 0 && items.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <p className="min-w-56 flex-1 font-bold text-gold">{better.length === 1 ? 'One of these is' : `${better.length} of these are`} better than what you wear: {named(better, (i) => `${fullName(i)} (+${gains.get(i.id)} power)`)}.</p>
          <Button size="sm" onClick={() => onKeep(better)}>{better.length === 1 ? 'Keep that one' : 'Keep those'}</Button>
        </div>
      )}
      <div className="flex items-center gap-5">
        {items.length === 1 && <ItemTile item={items[0]} eager className="size-28" label="" />}
        <p className="flex flex-wrap items-center gap-x-2">You get {sell ? <Money amount={items.reduce((s, i) => s + sellValue(i), 0)} /> : <Yield items={items} />}</p>
      </div>
      {good.length > 0 && items.length > 1 && <p className="mt-3 text-gold">This includes {named(good, fullName)}.</p>}
      {better.length > 0 && items.length === 1 && <p className="mt-3 font-bold text-gold">It is better than what you wear: +{gains.get(items[0].id)} power.</p>}
      <p className="mt-3 text-bone-dim">This cannot be undone.</p>
    </Dialog>
  );
}

/** `beside`: the picked item is shown next to the bag, not over it. `makeRoom`: someone came here to sell. */
function Bag({ items, gains, picked, beside, makeRoom, onPick, onDispose }) {
  const [slot, setSlot] = useState('');
  const [rarity, setRarity] = useState('');
  const [sort, setSort] = useState('newest');
  const [marked, setMarked] = useState(() => (makeRoom ? new Set() : null)); // null: browsing. A Set of ids: choosing what to sell or salvage.
  const shown = useMemo(() => (marked ? goodsForGold(items) : items).filter((i) => (!slot || i.slot === slot) && (!rarity || i.rarity === rarity)).sort(SORT[sort][1]), [items, slot, rarity, sort, marked]);
  const [touched, setTouched] = useState(null);
  const chosen = marked ? goodsForGold(items).filter((i) => marked.has(i.id)) : [];
  const last = !beside && items.find((i) => i.id === touched);
  const toggle = (id) => setMarked((m) => {
    const next = new Set(m);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const mark = (i) => {
    toggle(i.id);
    setTouched(i.id);
    if (beside) onPick(i.id);
  };
  /** What a button adds at once: only what is in view, and nothing that was enhanced or would make the hero stronger. */
  const atOnce = [
    ['Everything weaker than what I wear', (i) => gains.get(i.id) !== null && rarityRank(i.rarity) <= 2],
    ['All common', (i) => i.rarity === 'common'],
    ['All uncommon', (i) => i.rarity === 'uncommon'],
  ].map(([name, fits]) => [name, shown.filter((i) => !i.enhance && !(gains.get(i.id) > 0) && fits(i))]);
  const dispose = (mode) => onDispose(mode, chosen, (kept) => setMarked((m) => new Set([...m].filter((id) => !kept.some((i) => i.id === id)))));

  if (!items.length) {
    return (
      <div className="bag-empty flex flex-col items-center py-6 text-center sm:py-10">
        <img className="bag-chest" src={chest} alt="" />
        <p className="font-display text-3xl">Your bag is empty</p>
        <p className="mt-2 mb-5 max-w-xs text-bone-dim">Bosses drop gear, and other heroes sell theirs on the market.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="primary" to="/market">Look at the market</Button>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <Select label="Slot" hideLabel value={slot} onChange={(e) => setSlot(e.target.value)} className="min-w-32 flex-1 @lg:flex-none">
          <option value="">Every slot</option>
          {SLOT_IDS.map((s) => <option key={s} value={s}>{SLOTS[s].name}</option>)}
        </Select>
        <Select label="Rarity" hideLabel value={rarity} onChange={(e) => setRarity(e.target.value)} className="min-w-32 flex-1 @lg:flex-none">
          <option value="">Every rarity</option>
          {RARITIES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </Select>
        <Select label="Sort" hideLabel value={sort} onChange={(e) => setSort(e.target.value)} className="min-w-36 flex-1 @lg:flex-none">
          {Object.entries(SORT).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}
        </Select>
        <Button size="sm" className="ml-auto" onClick={() => setMarked(marked ? null : new Set())}>{marked ? 'Done' : 'Sell or salvage'}</Button>
      </div>
      {marked && items.some(i => i.cards?.length) && <p className="mb-3 text-sm text-gold">Gear with cards is protected. Remove its cards in the album to sell or salvage it.</p>}
      {shown.length ? (
        <ul className="grid grid-cols-4 gap-2.5 @sm:grid-cols-5 @lg:grid-cols-6 @2xl:grid-cols-7 @3xl:grid-cols-8 @4xl:grid-cols-10">
          {shown.map((i) => (
            <li key={i.id}>
              <ItemTile item={i} className="aspect-square w-full" listed={i.tradeStatus === 'listed'} selected={i.id === (marked && !beside ? touched : picked)} marked={marked?.has(i.id)} onClick={() => (marked ? mark(i) : onPick(i.id))} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-12 text-center text-bone-dim">Nothing in your bag matches. <button type="button" className="font-bold text-ember underline underline-offset-4" onClick={() => { setSlot(''); setRarity(''); }}>Show everything</button></p>
      )}
      {marked && (
        <Slab className="sticky bottom-0 z-10 mt-6 flex flex-wrap items-center gap-2 p-3 *:grow @xl:*:grow-0 [--edge:var(--color-brass)] [--face:var(--color-dusk-800)] md:bottom-4 [@media(max-height:28rem)]:static">
          <div className="flex w-full flex-wrap gap-2 *:grow @xl:*:grow-0">
            {atOnce.map(([name, those], n) => <Button key={name} size="sm" variant={n ? 'quiet' : 'primary'} disabled={!those.length} onClick={() => setMarked((m) => new Set([...m, ...those.map((i) => i.id)]))}>{name}</Button>)}
          </div>
          {last && <button type="button" className="-my-2 min-h-10 w-full truncate text-left font-bold text-ember underline underline-offset-4" onClick={() => onPick(last.id)}>Look at {fullName(last)}</button>}
          <p className="mr-auto text-sm" role="status">{chosen.length ? `${chosen.length} chosen` : 'None chosen'}</p>
          <Button size="sm" disabled={!chosen.length} onClick={() => dispose('sell')}>Sell {chosen.length > 0 && <Money amount={chosen.reduce((s, i) => s + sellValue(i), 0)} />}</Button>
          <Button size="sm" disabled={!chosen.length} onClick={() => dispose('salvage')}>Salvage</Button>
        </Slab>
      )}
    </>
  );
}

function Tabs({ value, onChange, tabs }) {
  const refs = useRef({});
  const step = (e) => {
    const at = tabs.findIndex(([id]) => id === value);
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const [id] = tabs[(next + tabs.length) % tabs.length];
    onChange(id);
    refs.current[id].focus();
  };
  return (
    <div role="tablist" aria-label="Hero" className="page-tabs" onKeyDown={step}>
      {tabs.map(([id, name, note]) => (
        <button key={id} ref={(el) => { refs.current[id] = el; }} type="button" role="tab" id={`tab-${id}`} aria-controls="tab-panel" aria-selected={id === value} tabIndex={id === value ? 0 : -1} onClick={() => onChange(id)}>
          <span className="tab-label"><Glyph id={{ equipment: 'vit', job: 'crown', skills: 'power', cards: 'map' }[id]} className="hero-tab-icon" />{name}</span>
          {note}
        </button>
      ))}
    </div>
  );
}

export default function Hero() {
  useTitle('Hero');
  const { data: me } = useMe();
  const c = me.character;
  const roomy = useMedia('(min-width: 1280px)');
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const makeRoom = !!state?.makeRoom;
  const [showBag, setShowBag] = useState(makeRoom || !!state?.showBag);
  const tab = ['skills', 'job', 'cards'].includes(params.get('tab')) ? params.get('tab') : 'equipment';
  const [picked, setPicked] = useState(null);
  const [ask, setAsk] = useState(null);
  /** { goods, listing? }: the item a price is being named for */
  const [selling, setSelling] = useState(null);
  const worn = useMemo(() => Object.fromEntries(c.items.filter((i) => i.equipped).map((i) => [i.slot, i])), [c.items]);
  const bag = useMemo(() => c.items.filter((i) => !i.equipped), [c.items]);
  const gains = useMemo(() => new Map(c.items.map((i) => [i.id, gearChange(c, i)])), [c]);
  const look = useMemo(() => ({ ...lookOf(Object.values(worn)), job: c.job }), [worn, c.job]);
  useEffect(() => {
    if (makeRoom) setShowBag(true);
  }, [makeRoom]);
  // Where the picked item has a place of its own, the weapon fills it until something is picked.
  const item = c.items.find((i) => i.id === picked) ?? (roomy ? worn.weapon : undefined);

  const equip = useChange('/inventory/equip', { onDone: () => toast('Equipped', 'good') });
  const unequip = useChange('/inventory/unequip');
  const act = { isPending: equip.isPending || unequip.isPending, mutate: ({ itemId, on }) => (on ? equip : unequip).mutate({ itemId }) };
  const dispose = useChange('/inventory/dispose', {
    onDone: (_o, input) => {
      toast(`${input.mode === 'sell' ? 'Sold' : 'Salvaged'} ${input.itemIds.length === 1 ? 'one item' : `${input.itemIds.length} items`}`, 'good');
      setAsk(null);
      setPicked(null);
    },
  });
  /** `unmark(items)` takes items back out of the choice in the bag. */
  const onDispose = (mode, items, unmark) => setAsk({ mode, items, unmark });
  const onKeep = (kept) => {
    ask.unmark(kept);
    const items = ask.items.filter((i) => !kept.includes(i));
    setAsk(items.length ? { ...ask, items } : null);
  };
  const onCards = id => setParams({ tab: 'cards', item: id }, { replace: true, state });
  const detail = item && <Detail item={item} c={c} worn={worn} act={act} onDispose={onDispose} onMarket={setSelling} onCards={onCards} />;

  const equipment = () => (
    <div className={cx('equipment-layout', showBag && 'is-bag')}>
      <div className="gear-picker skill-pages" role="group" aria-label="Equipment and bag">
        <button type="button" aria-pressed={!showBag} onClick={() => setShowBag(false)}>Equipped</button>
        <button type="button" aria-pressed={showBag} onClick={() => setShowBag(true)}>Bag · {bag.length}</button>
      </div>
      <Sheet c={c} look={look} worn={worn} picked={item?.id} onPick={setPicked} />
      <div className="gear-bag hero-panel scroll-thin @container min-w-0">
        <section aria-labelledby="bag-title">
          <h2 id="bag-title" className="mb-4 flex scroll-mt-24 items-center justify-between border-b border-brass/50 pb-3 text-3xl lg:scroll-mt-48">Bag <BagCount c={c} className="font-body text-base" /></h2>
          <Bag items={bag} gains={gains} picked={item?.id} beside={roomy} makeRoom={makeRoom} onPick={setPicked} onDispose={onDispose} />
        </section>
        <Supplies c={c} />
      </div>
      {roomy ? c.items.length > 0 && (
        <aside aria-label="Selected item" className="col-start-3 row-span-2 row-start-1 min-w-0">
          {/* As tall as it can be where it stands before the page is scrolled. */}
          <Slab className="sticky top-24 flex max-h-[calc(100dvh-10.75rem)] flex-col">
            <div className="scroll-thin min-h-0 overflow-y-auto p-6 [@media(max-height:52rem)]:px-5 [@media(max-height:52rem)]:py-3.5">{detail ?? <p className="py-10 text-center text-bone-dim">Select an item to compare it with what you wear.</p>}</div>
          </Slab>
        </aside>
      ) : (
        <Dialog open={!!item && !ask && !selling} onClose={() => setPicked(null)} className="w-[92vw] max-w-md">
          {detail}
          <Button size="sm" className="mt-2.5 w-full" onClick={() => setPicked(null)}>Close</Button>
        </Dialog>
      )}
      <DisposeDialog ask={ask} gains={gains} busy={dispose.isPending} onClose={() => setAsk(null)} onKeep={onKeep} onConfirm={() => dispose.mutate({ mode: ask.mode, itemIds: ask.items.map((i) => i.id) })} />
      <SellDialog goods={selling?.goods} listing={selling?.listing} onClose={() => setSelling(null)} />
    </div>
  );
  return (
    <div className="hero-workspace hero-fit mx-auto w-full max-w-[1560px] px-4 py-3 lg:px-6">
      <Tabs
        value={tab}
        onChange={(id) => setParams(id !== 'equipment' ? { tab: id } : {}, { replace: true, state })}
        tabs={[['equipment', 'Equipment'],
          ['job', 'Job & stats', !c.job && canPromote(c) ? <span className="text-sm font-bold text-verdigris">Promote</span> : c.statPoints > 0 && <span className="text-sm font-bold text-ember">+{c.statPoints}</span>],
          ['skills', 'Skills', c.points > 0 && <span className="text-sm font-bold text-ember">+{c.points}</span>], ['cards', 'Cards']]}
      />
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>{tab === 'skills' ? <SkillsTab key={c.id} c={c} look={look} /> : tab === 'job' ? <JobTab key={c.id} c={c} /> : tab === 'cards' ? <CardAlbum key={c.id} c={c} itemId={params.get('item')} cardId={params.get('card')} /> : equipment()}</div>
    </div>
  );
}
