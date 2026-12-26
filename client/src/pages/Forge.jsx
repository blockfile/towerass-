import { useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { FAIL_BONUS, MATERIALS, MATERIAL_IDS, MAX_ENHANCE, SLOTS, STATS, enhanceChance, enhanceCost, itemStats, rarityOf, rarityRank } from '@ascension/shared';
import { ItemTile, fullName, rarityColor } from '../components/ItemCard.jsx';
import { GoldIcon, ItemIcon, MaterialIcon } from '../components/icons.jsx';
import { Button, Select, Slab } from '../components/ui.jsx';
import { cx, number, statValue } from '../lib/format.js';
import { useTitle } from '../lib/hooks.js';
import { useChange, useMe } from '../lib/me.js';

const TIER = ['var(--color-ember)', 'var(--color-verdigris)', 'var(--color-gold)'];
const tierOf = (n) => TIER[Math.min(2, Math.floor((n - 1) / 5))];
const pct = (x) => `${Math.round(x * 100)}%`;

/** The piece on the anvil, ringed by one mark per enhancement. `beat` { n, success } replays the strike. */
function Anvil({ item, beat }) {
  const shards = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ a: i * 22.5 + ((i * 37) % 13), d: -90 - ((i * 53) % 70) })), []);
  const color = rarityColor(item.rarity);
  return (
    <div className="relative mx-auto grid aspect-square w-full max-w-[27rem] place-items-center">
      <div className="absolute inset-[8%] bg-[radial-gradient(circle,var(--glow)_0%,transparent_66%)] opacity-35" style={{ '--glow': color }} />
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full" aria-hidden="true">
        {Array.from({ length: MAX_ENHANCE }, (_, i) => (
          <path key={i} d="M100 5l7 8-7 12-7-12z" transform={`rotate(${(i * 360) / MAX_ENHANCE} 100 100)`} fill={i < item.enhance ? tierOf(i + 1) : 'var(--color-dusk-800)'} stroke={i < item.enhance ? 'none' : 'var(--color-dusk-700)'} />
        ))}
        <path d="M70 34h60l36 36v60l-36 36H70l-36-36V70z" fill="var(--color-dusk-900)" stroke={color} strokeWidth="1.5" />
      </svg>
      {beat?.success && (
        <div key={`ring-${beat.n}`} className="pointer-events-none absolute inset-0 grid place-items-center motion-reduce:hidden">
          <span className="absolute size-1/2 animate-[forge-ring_0.6s_var(--ease-stone)_forwards] border-4 border-ember [clip-path:polygon(30%_0,70%_0,100%_30%,100%_70%,70%_100%,30%_100%,0_70%,0_30%)]" />
          {shards.map((s, i) => <span key={i} className="absolute h-5 w-1.5 animate-[forge-shard_0.75s_ease-out_forwards] bg-gold" style={{ '--a': `${s.a}deg`, '--d': `${s.d}px` }} />)}
        </div>
      )}
      <div key={`item-${item.id}-${beat?.n ?? 0}`} className="relative size-[36%]" style={beat ? { animation: `${beat.success ? 'forge-strike' : 'forge-fail'} 0.5s var(--ease-stone)` } : undefined}>
        <ItemIcon item={item} className="size-full" />
      </div>
      <p className="absolute bottom-[21%] font-display text-4xl leading-none">+{item.enhance}</p>
    </div>
  );
}

function Need({ icon, name, need, have }) {
  const short = have < need;
  return (
    <li className="flex items-center gap-2.5">
      {icon}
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
    <Slab className="grid gap-6 p-7">
      <h2 className="text-3xl">Enhance to +{item.enhance + 1}</h2>
      <dl className="grid grid-cols-[1fr_auto_auto] gap-x-5 gap-y-1">
        {Object.keys(then).map((s) => (
          <div key={s} className="contents">
            <dt className="text-bone-dim">{STATS[s].name}</dt>
            <dd className="text-right text-bone-dim">{statValue(s, now[s])}</dd>
            <dd className={cx('min-w-14 text-right font-bold', then[s] > now[s] && 'text-verdigris')}><span className="sr-only">becomes </span>{statValue(s, then[s])}</dd>
          </div>
        ))}
      </dl>
      <div>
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
          <Need icon={<GoldIcon className="size-6" />} name="Gold" need={cost.gold} have={c.gold} />
          {Object.entries(cost.materials).map(([k, n]) => <Need key={k} icon={<MaterialIcon id={k} className="size-6" />} name={MATERIALS[k].name} need={n} have={c.materials[k] ?? 0} />)}
        </ul>
      </div>
      <div className="grid gap-3">
        <Button variant="primary" size="lg" busy={change.isPending} disabled={short.length > 0} onClick={() => change.mutate({ itemId: item.id, from: item.enhance })}>Enhance</Button>
        {short.length > 0 && <p className="text-sm text-bone-dim">Not enough {short.join(' or ')}. Clear floors, sell or salvage gear, or look in the shop.</p>}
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
        <div className="mt-2 flex gap-3"><Button variant="primary" to="/tower">Go to the Tower</Button><Button to="/shop">Visit the shop</Button></div>
      </div>
    );
  }
  const said = beat && (beat.success ? (item.enhance >= MAX_ENHANCE ? 'Success. It can be made no finer.' : `Success. Now +${item.enhance}.`) : `It did not take. The item is unharmed, and the next attempt is ${pct(FAIL_BONUS)} more likely.`);
  return (
    <div className="mx-auto grid w-full max-w-[1500px] gap-8 px-4 py-6 lg:h-[calc(100dvh-4rem-3px)] lg:grid-cols-[19rem_1fr_23rem] lg:px-6">
      <section aria-labelledby="forge-title" className="flex min-h-0 flex-col">
        <h1 id="forge-title" className="mb-4 text-5xl">Forge</h1>
        <Select label="Item" hideLabel value={item.id} onChange={(e) => pick(e.target.value)} className="lg:hidden">
          {[['Equipped', true], ['In your bag', false]].map(([name, on]) => (
            <optgroup key={name} label={name}>
              {items.filter((i) => i.equipped === on).map((i) => <option key={i.id} value={i.id}>{fullName(i)}, {rarityOf(i.rarity).name.toLowerCase()} level {i.level}</option>)}
            </optgroup>
          ))}
        </Select>
        <ul className="scroll-thin hidden min-h-0 content-start gap-1.5 overflow-y-auto pr-2 lg:grid">
          {items.map((i) => (
            <li key={i.id}>
              <button type="button" aria-pressed={i.id === item.id} onClick={() => pick(i.id)} className="slab slab-btn flex w-full items-center gap-3 px-3 py-2 text-left">
                <ItemTile item={{ ...i, enhance: 0 }} className="pointer-events-none size-11" label="" />
                <span className="min-w-0">
                  <span className="block truncate leading-tight font-bold" style={{ color: rarityColor(i.rarity) }}>{fullName(i)}</span>
                  <span className="block text-sm text-bone-dim">{SLOTS[i.slot].name}, level {i.level}{i.equipped ? ', equipped' : ''}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Anvil" className="flex flex-col items-center justify-center">
        <h2 className="text-center text-4xl" style={{ color: rarityColor(item.rarity) }}>{fullName(item)}</h2>
        <Anvil item={item} beat={beat} />
        <p role="status" className={cx('max-w-sm lg:min-h-14 text-center text-lg', beat?.success ? 'text-verdigris' : 'text-bone-dim')}>{said}</p>
      </section>
      <section aria-label="Enhancement" className="lg:self-center">
        <Bench item={item} c={c} change={change} />
        <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1">
          {MATERIAL_IDS.map((k) => (
            <li key={k} className="flex items-center gap-1.5" title={MATERIALS[k].desc}>
              <MaterialIcon id={k} className="size-5" />
              <span className="sr-only">{MATERIALS[k].name}</span>
              <span className="font-bold">{number(c.materials[k] ?? 0)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
