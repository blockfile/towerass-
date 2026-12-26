import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { FAIL_BONUS, MATERIALS, MATERIAL_IDS, MAX_ENHANCE, SLOTS, STATS, enhanceChance, enhanceCost, itemStats, rarityRank } from '@ascension/shared';
import { ItemTile, fullName, rarityColor } from '../components/ItemCard.jsx';
import { ThingIcon } from '../components/Things.jsx';
import { ItemIcon } from '../components/icons.jsx';
import { Button, Slab } from '../components/ui.jsx';
import { cx, number, statValue } from '../lib/format.js';
import { useMedia, useTitle } from '../lib/hooks.js';
import { useChange, useMe } from '../lib/me.js';

const TIER = ['var(--color-ember)', 'var(--color-verdigris)', 'var(--color-gold)'];
const tierOf = (n) => TIER[Math.min(2, Math.floor((n - 1) / 5))];
const pct = (x) => `${Math.round(x * 100)}%`;

/** Everything that can be worked on, what the hero wears first: rows beside the anvil, or a strip of pictures above it. */
function Pieces({ items, picked, onPick }) {
  const rows = useMedia('(min-width: 1024px)');
  const chosen = useRef(null);
  useEffect(() => {
    chosen.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [picked, rows]);
  const ref = (i) => (i.id === picked ? chosen : undefined);
  if (!rows) {
    return (
      <ul aria-label="Items" className="scroll-thin -mx-4 flex gap-2 overflow-x-auto px-4 pb-3">
        {items.map((i) => <li key={i.id} ref={ref(i)}><ItemTile item={i} equipped={i.equipped} selected={i.id === picked} onClick={() => onPick(i.id)} className="size-16" /></li>)}
      </ul>
    );
  }
  return (
    <ul className="scroll-thin grid min-h-0 content-start gap-1.5 overflow-y-auto pr-2">
      {items.map((i) => (
        <li key={i.id} ref={ref(i)}>
          <button type="button" aria-pressed={i.id === picked} onClick={() => onPick(i.id)} className="slab slab-btn flex min-h-18 w-full items-center gap-3 px-2 py-1.5 text-left">
            <ItemTile item={{ ...i, enhance: 0 }} className="pointer-events-none size-15" label="" />
            <span className="min-w-0">
              <span className="block leading-tight font-bold" style={{ color: rarityColor(i.rarity) }}>{fullName(i)}</span>
              <span className="block text-sm text-bone-dim">{SLOTS[i.slot].name}, level {i.level}{i.equipped ? ', equipped' : ''}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The piece on the anvil, ringed by one mark per enhancement. `beat` { n, success } replays the strike. */
function Anvil({ item, beat }) {
  // Turned by `a` degrees, out to `d` hundredths of the anvil's width.
  const shards = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ a: i * 22.5 + ((i * 37) % 13), d: -40 - ((i * 53) % 18) })), []);
  const color = rarityColor(item.rarity);
  return (
    <div className="@container relative mx-auto grid aspect-square w-full max-w-46 place-items-center lg:max-w-[clamp(16rem,100dvh-19rem,30rem)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle,var(--glow)_0%,transparent_66%)] opacity-40" style={{ '--glow': color }} />
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full" aria-hidden="true">
        {Array.from({ length: MAX_ENHANCE }, (_, i) => (
          <path key={i} d="M100 5l7 8-7 12-7-12z" transform={`rotate(${(i * 360) / MAX_ENHANCE} 100 100)`} fill={i < item.enhance ? tierOf(i + 1) : 'var(--color-dusk-800)'} stroke={i < item.enhance ? 'none' : 'var(--color-dusk-700)'} />
        ))}
      </svg>
      <div className={cx('slab item-tile size-[68%] [--cut:27.3%] [--lean:0.04] [--line:2px]', `is-${item.rarity}`)} style={{ '--rarity': color }}>
        <div key={`item-${item.id}-${beat?.n ?? 0}`} className="size-[82%]" style={beat ? { animation: `${beat.success ? 'forge-strike' : 'forge-fail'} 0.5s var(--ease-stone)` } : undefined}>
          <ItemIcon item={item} art eager className="size-full" />
        </div>
      </div>
      {beat?.success && (
        <div key={`ring-${beat.n}`} className="pointer-events-none absolute inset-0 grid place-items-center motion-reduce:hidden">
          <svg viewBox="0 0 100 100" className="absolute size-1/2 animate-[forge-ring_0.6s_var(--ease-stone)_forwards] overflow-visible">
            <path d="M27 0h46l27 27v46l-27 27H27L0 73V27z" fill="none" stroke="var(--color-ember)" strokeWidth="2.5" />
          </svg>
          {shards.map((s, i) => <span key={i} className="absolute h-7 w-2 animate-[forge-shard_0.75s_ease-out_forwards] bg-gold" style={{ '--a': `${s.a}deg`, '--d': `${s.d}cqi` }} />)}
        </div>
      )}
      <p className="slab absolute bottom-[8%] px-3 pt-0.5 pb-1 font-display text-2xl leading-none [--cut:8px] lg:bottom-[12.5%] lg:px-4 lg:pt-1 lg:pb-1.5 lg:text-3xl [--face:var(--color-dusk-950)]" style={{ '--edge': color }}>+{item.enhance}</p>
    </div>
  );
}

function Need({ id, name, need, have }) {
  const short = have < need;
  return (
    <li className="flex items-center gap-3">
      <ThingIcon id={id} art className="-my-0.5 size-12" />
      <span>{name}</span>
      <span className="ml-auto">
        <strong className={short ? 'text-blood' : undefined}>{number(need)}</strong>
        <span className="text-bone-dim"> of {number(have)}</span>
      </span>
    </li>
  );
}

function Bench({ item, c, change }) {
  const cost = enhanceCost(item);
  const now = itemStats(item);
  if (!cost) {
    return (
      <Slab className="p-7">
        <h2 className="text-3xl">As fine as it gets</h2>
        <p className="mt-2 text-bone-dim">{fullName(item)} has every enhancement the forge can give.</p>
      </Slab>
    );
  }
  const then = itemStats({ ...item, enhance: item.enhance + 1 });
  const chance = enhanceChance(item);
  const bonus = Math.min(chance, FAIL_BONUS * (item.failStreak ?? 0));
  const short = [c.gold < cost.gold && 'Gold', ...Object.entries(cost.materials).map(([k, n]) => (c.materials[k] ?? 0) < n && MATERIALS[k].name.toLowerCase())].filter(Boolean);
  return (
    <Slab className="grid gap-5 p-5 lg:gap-6 lg:p-7">
      <h2 className="text-3xl max-lg:-order-2">Enhance to +{item.enhance + 1}</h2>
      <dl className="grid grid-cols-[1fr_auto_auto] gap-x-5 gap-y-1">
        {Object.keys(then).map((s) => (
          <div key={s} className="contents">
            <dt className="text-bone-dim">{STATS[s].name}</dt>
            <dd className="text-right text-bone-dim">{statValue(s, now[s])}</dd>
            <dd className={cx('min-w-14 text-right font-bold', then[s] > now[s] && 'text-verdigris')}><span className="sr-only">becomes </span>{statValue(s, then[s])}</dd>
          </div>
        ))}
      </dl>
      <div className="max-lg:-order-1">
        <p className="flex items-baseline justify-between">
          <span className="font-bold">Chance to succeed</span>
          <span className="font-display text-4xl leading-none">{pct(chance)}</span>
        </p>
        <div className="bar mt-2 h-3" aria-hidden="true">
          <i style={{ transform: `scaleX(${chance})`, background: 'var(--color-gold)' }} />
          <i style={{ transform: `scaleX(${chance - bonus})`, background: 'var(--color-ember)' }} />
        </div>
        <p className="mt-2 text-sm text-bone-dim">
          {chance >= 1 ? 'This one cannot fail.' : `A failure costs the materials, never the item, and adds ${pct(FAIL_BONUS)} to the next attempt.`}
          {bonus > 0 && ` Includes ${pct(bonus)} from earlier failures.`}
        </p>
      </div>
      <div>
        <h3 className="mb-2 font-body text-base font-bold">Cost</h3>
        <ul className="grid gap-1.5">
          <Need id="gold" name="Gold" need={cost.gold} have={c.gold} />
          {Object.entries(cost.materials).map(([k, n]) => <Need key={k} id={k} name={MATERIALS[k].name} need={n} have={c.materials[k] ?? 0} />)}
        </ul>
      </div>
      {/* On a phone the button waits above the menu, so the item and what becomes of it stay in sight. */}
      <div className="relative grid gap-3 max-lg:sticky max-lg:bottom-16 max-lg:-mb-5 max-lg:bg-(--face) max-lg:pb-5 max-lg:before:absolute max-lg:before:inset-x-0 max-lg:before:bottom-full max-lg:before:h-5 max-lg:before:bg-linear-to-t max-lg:before:from-(--face) max-lg:before:to-transparent">
        <Button variant="primary" size="lg" busy={change.isPending} disabled={short.length > 0} onClick={() => change.mutate({ itemId: item.id, from: item.enhance })}>Enhance</Button>
        {short.length > 0 && <p className="text-sm text-bone-dim">Not enough {short.join(' or ')}. Clear floors, sell or salvage gear, or look in at the market.</p>}
      </div>
    </Slab>
  );
}

export default function Forge() {
  useTitle('Forge');
  const { data: me } = useMe();
  const c = me.character;
  const { state } = useLocation();
  const [picked, setPicked] = useState(state?.itemId ?? null);
  const [beat, setBeat] = useState(null);
  const items = useMemo(() => [...c.items].sort((a, b) => b.equipped - a.equipped || rarityRank(b.rarity) - rarityRank(a.rarity) || b.level - a.level), [c.items]);
  const item = items.find((i) => i.id === picked) ?? items[0];
  const change = useChange('/inventory/enhance', { onDone: (out) => setBeat((b) => ({ n: (b?.n ?? 0) + 1, success: out.success })) });
  const pick = (id) => {
    setPicked(id);
    setBeat(null);
  };

  if (!item) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-20 text-center">
        <h1 className="text-5xl">Nothing to work on</h1>
        <p className="text-bone-dim">Bring a piece of gear and the forge can make it stronger, up to +{MAX_ENHANCE}.</p>
        <Button variant="primary" to="/town" className="mt-2">Back to town</Button>
      </div>
    );
  }
  const said = beat && (beat.success ? (item.enhance >= MAX_ENHANCE ? 'Success. It can be made no finer.' : `Success. Now +${item.enhance}.`) : `It did not take. The item is unharmed, and the next attempt is ${pct(FAIL_BONUS)} more likely.`);
  return (
    <div className="mx-auto grid w-full max-w-[1500px] gap-5 px-4 py-5 max-lg:grid-cols-[minmax(0,1fr)] lg:py-6 lg:h-[calc(100dvh-4rem-3px)] lg:grid-cols-[16rem_1fr_19rem] lg:gap-5 lg:px-6 xl:grid-cols-[20rem_1fr_23rem] xl:gap-8">
      <section aria-labelledby="forge-title" className="flex min-h-0 flex-col lg:col-start-1 lg:row-start-1">
        <h1 id="forge-title" className="mb-4 text-4xl lg:text-5xl">Forge</h1>
        <Pieces items={items} picked={item.id} onPick={pick} />
      </section>
      {/* On a phone the words stand beside the anvil. */}
      <section aria-label="Anvil" className="max-lg:grid max-lg:grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)] max-lg:content-center max-lg:gap-x-4 max-lg:*:col-start-2 lg:col-start-2 lg:row-start-1 lg:flex lg:flex-col lg:items-center lg:justify-center">
        <h2 className="text-3xl max-lg:self-end lg:text-center lg:text-4xl" style={{ color: rarityColor(item.rarity) }}>{fullName(item)}</h2>
        <p className="mt-1 text-bone-dim lg:hidden">{SLOTS[item.slot].name}, level {item.level}{item.equipped && ', equipped'}</p>
        <div className="w-full max-lg:col-start-1! max-lg:row-span-3 max-lg:row-start-1"><Anvil item={item} beat={beat} /></div>
        <p role="status" className={cx('max-w-sm leading-snug max-lg:mt-2 max-lg:min-h-18 lg:min-h-14 lg:text-center lg:text-lg', beat?.success ? 'text-verdigris' : 'text-bone-dim')}>{said}</p>
      </section>
      <section aria-label="Enhancement" className="lg:col-start-3 lg:row-start-1 lg:[align-self:safe_center]">
        <Bench item={item} c={c} change={change} />
      </section>
      <section aria-label="Your materials" className="flex items-center justify-center gap-5 lg:col-start-2 lg:row-start-1 lg:self-end">
        <p className="text-sm text-dusk-300">You have</p>
        <ul className="flex gap-5">
          {MATERIAL_IDS.map((k) => (
            <li key={k} className="flex items-center gap-1.5" title={MATERIALS[k].desc}>
              <ThingIcon id={k} art className="size-9" />
              <span className="sr-only">{MATERIALS[k].name}</span>
              <span className="font-bold">{number(c.materials[k] ?? 0)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
