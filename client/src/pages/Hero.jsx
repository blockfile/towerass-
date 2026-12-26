import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  CLASSES, INVENTORY_LIMIT, MATERIALS, POTIONS, RARITIES, SLOTS, SLOT_IDS, STAT_IDS, STATS,
  canEquip, itemStats, leadOf, rarityRank, salvageYield, sellValue,
} from '@ascension/shared';
import { ItemDetail, ItemTile, fullName } from '../components/ItemCard.jsx';
import SkillsTab from '../components/SkillsTab.jsx';
import { ItemIcon, MaterialIcon, PotionIcon } from '../components/icons.jsx';
import { Bar, Button, Dialog, Money, Select, Slab, toast } from '../components/ui.jsx';
import { cx, listOf, number, statValue } from '../lib/format.js';
import { useMedia, useTitle } from '../lib/hooks.js';
import { useChange, useMe } from '../lib/me.js';
import { floorForReaction } from '../lib/tower.js';
import HeroView from '../three/HeroView.jsx';
import { lookOf } from '../three/actor.js';

const LEFT = ['weapon', 'helmet', 'armor', 'gloves'];
const RIGHT = ['boots', 'ring', 'necklace', 'artifact'];
const STAT_ORDER = ['hp', 'atk', 'def', 'mana', 'speed', 'crit', 'critDmg'];
const SORT = {
  newest: ['Newest first', (a, b) => b.createdAt.localeCompare(a.createdAt)],
  rarity: ['Rarest first', (a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || b.level - a.level],
  level: ['Highest level', (a, b) => b.level - a.level || rarityRank(b.rarity) - rarityRank(a.rarity)],
  slot: ['By slot', (a, b) => SLOT_IDS.indexOf(a.slot) - SLOT_IDS.indexOf(b.slot) || b.level - a.level],
};
const precious = (i) => i.enhance > 0 || rarityRank(i.rarity) >= 2;

/** Total materials from breaking down several items. */
function yieldOf(items) {
  const out = {};
  for (const i of items) for (const [k, n] of Object.entries(salvageYield(i))) out[k] = (out[k] ?? 0) + n;
  return out;
}
const Yield = ({ items }) => (
  <span className="inline-flex flex-wrap items-center gap-x-3">
    {Object.entries(yieldOf(items)).map(([k, n]) => (
      <span key={k} className="inline-flex items-center gap-1 font-bold"><MaterialIcon id={k} className="size-5" />{n} {MATERIALS[k].name.toLowerCase()}</span>
    ))}
  </span>
);

function Slot({ slot, item, selected, onPick }) {
  if (item) return <ItemTile item={item} selected={selected} onClick={() => onPick(item.id)} className="size-16" label={`${SLOTS[slot].name}: ${fullName(item)}, level ${item.level}`} />;
  return (
    <div role="img" aria-label={`${SLOTS[slot].name}: empty`} title={SLOTS[slot].name} className="slab grid size-16 place-items-center [--cut:9px] [--face:var(--color-dusk-950)]">
      <ItemIcon slot={slot} className="size-8 text-dusk-700" />
    </div>
  );
}

/** What the hero's own hands have done: the part of a build no item can raise. */
function Record({ skill }) {
  const { fights, reactionMs, bestReactionMs, perfectDodges, parries } = skill;
  const reach = reactionMs === null ? 0 : floorForReaction(reactionMs);
  return (
    <section aria-labelledby="record-title" className="border-t border-dusk-700 pt-5">
      <h2 id="record-title" className="text-2xl">Your reactions</h2>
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
    </section>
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
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-5">
      <div className="relative flex h-[19rem] justify-between bg-[radial-gradient(60%_55%_at_50%_52%,#54407a_0%,transparent_100%)] lg:h-[22rem]">
        {slots(LEFT)}
        <div className="absolute inset-x-14 inset-y-0" role="img" aria-label={`${c.name} in current equipment`}>
          <HeroView classId={c.classId} look={look} />
        </div>
        {slots(RIGHT)}
      </div>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className={cx('truncate pb-1', c.name.length > 11 ? 'text-3xl sm:text-4xl' : 'text-5xl')}>{c.name}</h1>
          <p className="text-bone-dim">Level {c.level} {CLASSES[c.classId].name.toLowerCase()}</p>
        </div>
        <p className="text-right">
          <span className="block font-display text-5xl leading-none text-ember">{number(c.power)}</span>
          <span className="text-bone-dim">Power</span>
        </p>
      </div>
      <div>
        <Bar tone="exp" value={c.expToNext ? c.exp : 1} max={c.expToNext ?? 1} label="EXP" className="h-2.5" />
        <p className="mt-1.5 text-sm text-bone-dim">{c.expToNext ? `${number(c.exp)} of ${number(c.expToNext)} EXP to level ${c.level + 1}` : 'Highest level reached'}</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-1">
        {STAT_ORDER.filter((s) => STAT_IDS.includes(s)).map((s) => (
          <div key={s} className="flex justify-between gap-3" title={fromGear[s] ? `${statValue(s, fromGear[s])} from equipment` : undefined}>
            <dt className="text-bone-dim">{STATS[s].name}</dt>
            <dd className="font-bold">{statValue(s, c.stats[s])}</dd>
          </div>
        ))}
      </dl>
      <Record skill={c.skill} />
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-dusk-700 pt-5">
        {Object.values(POTIONS).map((p) => <Held key={p.id} icon={<PotionIcon id={p.id} className="size-6" />} n={c.potions[p.id]} of={p} />)}
        {Object.values(MATERIALS).map((m) => <Held key={m.id} icon={<MaterialIcon id={m.id} className="size-6" />} n={c.materials[m.id]} of={m} />)}
      </ul>
    </div>
  );
}
const Held = ({ icon, n, of }) => (
  <li className="flex items-center gap-2" title={of.desc}>
    {icon}
    <span className="font-bold">{number(n ?? 0)}</span>
    <span className="truncate text-bone-dim">{of.name}</span>
  </li>
);

function Detail({ item, c, worn, act, onDispose }) {
  const wearing = worn[item.slot];
  const fits = canEquip(CLASSES[c.classId].weapon, item);
  const busy = act.isPending;
  return (
    <ItemDetail item={item} against={wearing && wearing.id !== item.id ? wearing : null}>
      <div className="mt-6 grid gap-2.5">
        {item.equipped ? (
          <Button busy={busy} onClick={() => act.mutate({ itemId: item.id, on: false })}>Take off</Button>
        ) : fits ? (
          <Button variant="primary" busy={busy} onClick={() => act.mutate({ itemId: item.id, on: true })}>{wearing ? 'Equip instead' : 'Equip'}</Button>
        ) : (
          <p className="text-bone-dim">A {CLASSES[c.classId].name.toLowerCase()} cannot use this weapon.</p>
        )}
        <Button to="/forge" state={{ itemId: item.id }}>Enhance at the forge</Button>
        {!item.equipped && (
          <div className="grid grid-cols-2 gap-2.5">
            <Button size="sm" onClick={() => onDispose('sell', [item])}>Sell for <Money amount={sellValue(item)} /></Button>
            <Button size="sm" onClick={() => onDispose('salvage', [item])}>
              Salvage for
              {Object.entries(salvageYield(item)).map(([k, n]) => <span key={k} className="inline-flex items-center gap-0.5"><MaterialIcon id={k} className="size-4.5" /><span className="sr-only">{MATERIALS[k].name}</span>{n}</span>)}
            </Button>
          </div>
        )}
      </div>
    </ItemDetail>
  );
}

function DisposeDialog({ ask, busy, onClose, onConfirm }) {
  const items = ask?.items ?? [];
  const sell = ask?.mode === 'sell';
  const good = items.filter(precious);
  const what = items.length === 1 ? fullName(items[0]) : `${items.length} items`;
  return (
    <Dialog
      open={!!ask}
      onClose={onClose}
      title={`${sell ? 'Sell' : 'Salvage'} ${what}?`}
      actions={<><Button onClick={onClose}>Keep</Button><Button variant="danger" busy={busy} onClick={onConfirm}>{sell ? 'Sell' : 'Salvage'}</Button></>}
    >
      <p className="flex flex-wrap items-center gap-x-2">You get {sell ? <Money amount={items.reduce((s, i) => s + sellValue(i), 0)} /> : <Yield items={items} />}</p>
      {good.length > 0 && items.length > 1 && <p className="mt-3 text-gold">This includes {listOf(good.slice(0, 4).map(fullName))}{good.length > 4 ? ` and ${good.length - 4} more` : ''}.</p>}
      <p className="mt-3 text-bone-dim">This cannot be undone.</p>
    </Dialog>
  );
}

function Bag({ items, picked, onPick, onDispose }) {
  const [slot, setSlot] = useState('');
  const [rarity, setRarity] = useState('');
  const [sort, setSort] = useState('newest');
  const [marked, setMarked] = useState(null); // null: browsing. A Set of ids: choosing what to sell or salvage.
  const shown = useMemo(() => items.filter((i) => (!slot || i.slot === slot) && (!rarity || i.rarity === rarity)).sort(SORT[sort][1]), [items, slot, rarity, sort]);
  const chosen = marked ? items.filter((i) => marked.has(i.id)) : [];
  const toggle = (id) => setMarked((m) => {
    const next = new Set(m);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const addPlain = (r) => setMarked((m) => new Set([...m, ...items.filter((i) => i.rarity === r && !i.enhance).map((i) => i.id)]));

  if (!items.length) {
    return (
      <div className="py-16 text-center">
        <p className="font-display text-3xl">Your bag is empty</p>
        <p className="mt-2 mb-6 text-bone-dim">Bosses drop gear. The shop sells a plain piece for every slot.</p>
        <div className="flex justify-center gap-3"><Button variant="primary" to="/tower">Go to the Tower</Button><Button to="/shop">Visit the shop</Button></div>
      </div>
    );
  }
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <Select label="Slot" hideLabel value={slot} onChange={(e) => setSlot(e.target.value)} className="min-w-32 flex-1 sm:flex-none">
          <option value="">Every slot</option>
          {SLOT_IDS.map((s) => <option key={s} value={s}>{SLOTS[s].name}</option>)}
        </Select>
        <Select label="Rarity" hideLabel value={rarity} onChange={(e) => setRarity(e.target.value)} className="min-w-32 flex-1 sm:flex-none">
          <option value="">Every rarity</option>
          {RARITIES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </Select>
        <Select label="Sort" hideLabel value={sort} onChange={(e) => setSort(e.target.value)} className="min-w-36 flex-1 sm:flex-none">
          {Object.entries(SORT).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}
        </Select>
        <Button size="sm" className="ml-auto" onClick={() => setMarked(marked ? null : new Set())}>{marked ? 'Done' : 'Sell or salvage'}</Button>
      </div>
      {shown.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-2.5">
          {shown.map((i) => (
            <li key={i.id}>
              <ItemTile item={i} className="aspect-square w-full" selected={!marked && i.id === picked} marked={marked?.has(i.id)} onClick={() => (marked ? toggle(i.id) : onPick(i.id))} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-12 text-center text-bone-dim">Nothing in your bag matches. <button type="button" className="font-bold text-ember underline underline-offset-4" onClick={() => { setSlot(''); setRarity(''); }}>Show everything</button></p>
      )}
      {marked && (
        <Slab className="sticky bottom-20 z-10 mt-6 flex flex-wrap items-center gap-3 p-4 [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-800)] md:bottom-4">
          <p className="mr-auto" role="status">{chosen.length ? `${chosen.length} chosen` : 'Choose items, or add'}</p>
          <Button size="sm" onClick={() => addPlain('common')}>All common</Button>
          <Button size="sm" onClick={() => addPlain('uncommon')}>All uncommon</Button>
          <Button size="sm" disabled={!chosen.length} onClick={() => onDispose('sell', chosen)}>Sell {chosen.length > 0 && <Money amount={chosen.reduce((s, i) => s + sellValue(i), 0)} />}</Button>
          <Button size="sm" disabled={!chosen.length} onClick={() => onDispose('salvage', chosen)}>Salvage</Button>
        </Slab>
      )}
    </>
  );
}

function Tabs({ value, onChange, tabs }) {
  const refs = useRef({});
  const step = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const at = tabs.findIndex(([id]) => id === value);
    const [id] = tabs[(at + d + tabs.length) % tabs.length];
    onChange(id);
    refs.current[id].focus();
  };
  return (
    <div role="tablist" aria-label="Hero" className="mb-6 flex gap-8 border-b border-dusk-700" onKeyDown={step}>
      {tabs.map(([id, name, note]) => (
        <button key={id} ref={(el) => { refs.current[id] = el; }} type="button" role="tab" id={`tab-${id}`} aria-controls="tab-panel" aria-selected={id === value} tabIndex={id === value ? 0 : -1} onClick={() => onChange(id)} className={cx('-mb-px flex items-baseline gap-3 border-b-3 pb-3', id === value ? 'border-ember' : 'border-transparent text-dusk-300 hover:text-bone')}>
          <span className="font-display text-3xl leading-none">{name}</span>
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
  const tab = params.get('tab') === 'skills' ? 'skills' : 'equipment';
  const [picked, setPicked] = useState(null);
  const [ask, setAsk] = useState(null);
  const worn = useMemo(() => Object.fromEntries(c.items.filter((i) => i.equipped).map((i) => [i.slot, i])), [c.items]);
  const bag = useMemo(() => c.items.filter((i) => !i.equipped), [c.items]);
  const look = useMemo(() => lookOf(Object.values(worn)), [worn]);
  const item = c.items.find((i) => i.id === picked);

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
  const onDispose = (mode, items) => setAsk({ mode, items });
  const detail = item && <Detail item={item} c={c} worn={worn} act={act} onDispose={onDispose} />;

  const equipment = () => (
    <div className="grid gap-x-10 gap-y-10 max-lg:grid-cols-[minmax(0,1fr)] lg:grid-cols-[24rem_1fr] xl:grid-cols-[25rem_1fr_21rem]">
      <Sheet c={c} look={look} worn={worn} picked={picked} onPick={setPicked} />
      <section aria-labelledby="bag-title" className="min-w-0">
        <h2 id="bag-title" className="mb-5 text-3xl">Bag <span className="ml-1 font-body text-sm text-bone-dim">{bag.length} of {INVENTORY_LIMIT}</span></h2>
        <Bag items={bag} picked={picked} onPick={setPicked} onDispose={onDispose} />
      </section>
      {roomy ? (
        <aside aria-label="Selected item" className="min-w-0">
          <Slab className="sticky top-24 p-6">{detail ?? <p className="py-10 text-center text-bone-dim">Select an item to compare it with what you wear.</p>}</Slab>
        </aside>
      ) : (
        <Dialog open={!!item && !ask} onClose={() => setPicked(null)} className="w-[92vw] max-w-md">
          {detail}
          <Button size="sm" className="mt-2.5 w-full" onClick={() => setPicked(null)}>Close</Button>
        </Dialog>
      )}
      <DisposeDialog ask={ask} busy={dispose.isPending} onClose={() => setAsk(null)} onConfirm={() => dispose.mutate({ mode: ask.mode, itemIds: ask.items.map((i) => i.id) })} />
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-5 lg:px-6">
      <Tabs
        value={tab}
        onChange={(id) => setParams(id === 'skills' ? { tab: id } : {}, { replace: true })}
        tabs={[['equipment', 'Equipment'], ['skills', 'Skills', c.points > 0 && <span className="text-sm font-bold text-ember">{c.points === 1 ? 'One point' : `${c.points} points`} to spend</span>]]}
      />
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>{tab === 'skills' ? <SkillsTab key={c.id} c={c} look={look} /> : equipment()}</div>
    </div>
  );
}
