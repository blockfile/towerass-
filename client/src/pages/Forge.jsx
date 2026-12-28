import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { MATERIALS, MATERIAL_IDS, MAX_ENHANCE, SAFE_ENHANCE, SLOTS, STATS, MAX_WEAPON_SOCKETS, socketCost, cardCapacity, enhanceCost, enhanceOdds, highestCleared, itemName, itemStats, rarityRank } from '@ascension/shared';
import { ItemArt } from '../components/ItemArt.jsx';
import { ItemTile, flawWords, fullName, rarityColor } from '../components/ItemCard.jsx';
import { ThingIcon } from '../components/Things.jsx';
import { Button, Dialog, Slab, toast } from '../components/ui.jsx';
import { sfx, unlockSound } from '../fight/sound.js';
import { cx, number, percent, statValue } from '../lib/format.js';
import { useMedia, useTitle } from '../lib/hooks.js';
import { useChange, useMe } from '../lib/me.js';
import './forge.css';

const TIER = ['var(--color-ember)', 'var(--color-verdigris)', 'var(--color-gold)'];
const tierOf = (n) => TIER[Math.min(2, Math.floor((n - 1) / 5))];
const about = (i) => `${SLOTS[i.slot].name}, level ${i.level}${i.equipped ? ', equipped' : ''}${flawWords(i)}`;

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
              <span className="block text-sm text-bone-dim">{about(i)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Turned by `a` degrees, out to `d` hundredths of the anvil's width. */
const SPARKS = Array.from({ length: 16 }, (_, i) => ({ '--a': `${i * 22.5 + ((i * 37) % 13)}deg`, '--d': `${-40 - ((i * 53) % 18)}cqi` }));
/** What breaks off falls: from `x` to `to` across, `y` down, all in hundredths of the anvil's width, turning by `a`. */
const CHIPS = Array.from({ length: 9 }, (_, i) => ({ '--x': `${-22 + i * 5.5}cqi`, '--to': `${-34 + i * 8.5 + ((i * 31) % 7)}cqi`, '--y': `${30 + ((i * 47) % 17)}cqi`, '--a': `${((i * 83) % 240) - 120}deg`, animationDelay: `${(i * 29) % 90}ms` }));

/** The piece on the anvil, ringed by one mark per enhancement. `beat` { n, result, first } replays what the last blow did. */
function Anvil({ item, beat }) {
  const broken = item.flaw === 'broken';
  const color = broken ? 'var(--color-dusk-500)' : rarityColor(item.rarity);
  const mark = (n) => (n > item.enhance ? 'var(--color-dusk-800)' : broken ? 'var(--color-dusk-500)' : tierOf(n));
  const place = (n) => `rotate(${((n - 1) * 360) / MAX_ENHANCE} 100 100)`;
  const MARK = 'M100 5l7 8-7 12-7-12z';
  return (
    <div className={cx('anvil @container relative mx-auto grid aspect-square w-full max-w-46 place-items-center lg:max-w-[clamp(16rem,100dvh-22rem,30rem)]', broken && 'is-cold', beat && `is-${beat.result}`, beat?.first && 'is-first')}>
      <div key={`glow-${beat?.n ?? 0}`} className="anvil-glow" style={{ '--glow': rarityColor(item.rarity) }} />
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        {Array.from({ length: MAX_ENHANCE }, (_, i) => <path key={i} d={MARK} transform={place(i + 1)} fill={mark(i + 1)} stroke={i < item.enhance ? 'none' : 'var(--color-dusk-700)'} />)}
        {beat?.result === 'back' && <g key={beat.n} className="anvil-lost"><path d={MARK} transform={place(item.enhance + 1)} fill={tierOf(item.enhance + 1)} /></g>}
      </svg>
      <div className={cx('slab item-tile size-[68%] [--cut:27.3%] [--lean:0.04] [--line:2px]', `is-${item.rarity}`)} style={{ '--rarity': rarityColor(item.rarity) }}>
        <div key={`item-${item.id}-${beat?.n ?? 0}`} className="anvil-piece size-[82%]"><ItemArt item={item} eager className="size-full" /></div>
      </div>
      {beat?.result === 'up' && (
        <div key={`ring-${beat.n}`} className="pointer-events-none absolute inset-0 grid place-items-center motion-reduce:hidden">
          <svg viewBox="0 0 100 100" className="absolute size-1/2 animate-[forge-ring_0.6s_var(--ease-stone)_forwards] overflow-visible">
            <path d="M27 0h46l27 27v46l-27 27H27L0 73V27z" fill="none" stroke="var(--color-ember)" strokeWidth="2.5" />
          </svg>
          {SPARKS.map((s, i) => <span key={i} className="absolute h-7 w-2 animate-[forge-shard_0.75s_ease-out_forwards] bg-gold" style={s} />)}
        </div>
      )}
      {beat?.result === 'break' && <div key={`chips-${beat.n}`} className="anvil-chips motion-reduce:hidden" style={{ '--rarity': rarityColor(item.rarity) }}>{CHIPS.map((s, i) => <i key={i} style={s} />)}</div>}
      <p className="slab absolute bottom-[8%] px-3 pt-0.5 pb-1 font-display text-2xl leading-none [--cut:8px] lg:bottom-[12.5%] lg:px-4 lg:pt-1 lg:pb-1.5 lg:text-3xl [--face:var(--color-dusk-950)]" style={{ '--edge': color }}>
        {beat?.result === 'back' && <span key={`old-${beat.n}`} aria-hidden="true" className="anvil-old">+{item.enhance + 1}</span>}
        <span key={`level-${beat?.n ?? 0}`} className="anvil-level inline-block">+{item.enhance}</span>
      </p>
    </div>
  );
}

function Need({ id, name, need, have }) {
  const short = have < need;
  return (
    <li className="flex items-center gap-3">
      <ThingIcon id={id} art className="-my-0.5 size-12 low:size-9" />
      <span>{name}</span>
      <span className="ml-auto">
        <strong className={short ? 'text-blood' : undefined}>{number(need)}</strong>
        <span className="text-bone-dim"> of {number(have)}</span>
      </span>
    </li>
  );
}

const COLOR = { up: 'var(--color-gold)', back: 'var(--color-dusk-300)', break: 'var(--color-blood)' };

/** Whole and cracked gear have the same success chance. Keep every figure tied to the server rules. */
function UpgradeOdds({ item }) {
  const [open, setOpen] = useState(false);
  const next = enhanceOdds(item) && item.enhance + 1;
  return (
    <>
      <button type="button" className="text-sm font-bold text-gold underline underline-offset-4" aria-haspopup="dialog" onClick={() => setOpen(true)}>All odds</button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Upgrade odds" actions={<Button onClick={() => setOpen(false)}>Close</Button>}>
        <p className="mb-3 text-sm text-bone-dim">Upgrades through <strong className="text-verdigris">+{SAFE_ENHANCE} always succeed</strong>. You spend Gold and materials on every attempt, even if it fails.</p>
        <table className="w-full text-center text-sm tabular-nums">
          <thead className="text-bone-dim">
            <tr>
              <th rowSpan={2} scope="col" className="text-left">Target</th>
              <th rowSpan={2} scope="col" className="text-gold">Success</th>
              <th scope="col" className="border-l border-dusk-500">Whole</th>
              <th scope="colgroup" colSpan={2} className="border-l border-dusk-500">Cracked</th>
            </tr>
            <tr>
              <th scope="col" className="border-l border-dusk-500">−1 &amp; crack</th>
              <th scope="col" className="border-l border-dusk-500">−1</th>
              <th scope="col" className="text-[#ff9aa9]">Break</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: MAX_ENHANCE - SAFE_ENHANCE }, (_, i) => {
              const enhance = SAFE_ENHANCE + i;
              const whole = enhanceOdds({ enhance });
              const cracked = enhanceOdds({ enhance, flaw: 'cracked' });
              const current = next === enhance + 1;
              return (
                <tr key={enhance} aria-current={current || undefined} className={cx('border-t border-dusk-500/50', current && 'bg-gold/15 font-bold')}>
                  <th scope="row" className="py-1 text-left">{current && <><span aria-hidden="true" className="text-gold">◆ </span><span className="sr-only">Next upgrade </span></>}+{enhance + 1}</th>
                  <td className="font-bold text-gold">{percent(whole.up)}</td>
                  <td className="border-l border-dusk-500">{percent(whole.back)}</td>
                  <td className="border-l border-dusk-500">{percent(cracked.back)}</td>
                  <td className="text-[#ff9aa9]">{percent(cracked.break)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-sm text-bone-dim">Cracks are permanent. Broken gear keeps its rank and stats. You can still wear or sell it, but the forge can’t upgrade it again.</p>
      </Dialog>
    </>
  );
}

/** Everything the next try can do, with the chances the server rolls. The bar has one part for each. */
function Outcomes({ item, odds }) {
  const rows = [['up', `Becomes +${item.enhance + 1}`], ['back', `Falls back to +${item.enhance - 1}`], ['break', `Breaks at +${item.enhance}`]].filter(([id]) => odds[id] > 0);
  const note = item.enhance < SAFE_ENHANCE ? `Up to +${SAFE_ENHANCE} this always works.`
    : item.flaw ? `If it breaks it stays at +${item.enhance}. You can still wear or sell it, but never enhance it again.`
      : 'The first failure sets it back one level and leaves a crack. A cracked item can break.';
  return (
    <section aria-labelledby="outcomes" className="max-lg:-order-1">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h3 id="outcomes" className="font-body text-base font-bold">What can happen</h3>
        <UpgradeOdds item={item} />
      </div>
      {/* As high as with every row, so that the button stays where it is from one try to the next. */}
      <ul className={cx('grid content-start', item.enhance >= SAFE_ENHANCE && 'min-h-25')}>
        {rows.map(([id, words]) => (
          <li key={id} className="flex items-baseline gap-2.5">
            <span aria-hidden="true" className="size-2.5 shrink-0 -translate-y-px rotate-45" style={{ background: COLOR[id] }} />
            <span className={cx(id === 'up' && 'font-bold')}>{words}<span className="sr-only">: </span></span>
            <span className={cx('ml-auto font-display leading-none', id === 'up' ? 'text-4xl' : 'text-2xl leading-8')}>{percent(odds[id])}</span>
          </li>
        ))}
      </ul>
      <div className="odds mt-2" aria-hidden="true">{rows.map(([id]) => <i key={id} style={{ flexGrow: odds[id], background: COLOR[id] }} />)}</div>
      <p className={cx('mt-2 text-sm text-bone-dim', item.enhance >= SAFE_ENHANCE && 'min-h-[4.2em] xl:min-h-[2.8em]')}>{note}</p>
    </section>
  );
}

/** What the hero has too little of for the next try, in words, and where to get it. */
function shortOf(c, { gold, materials }) {
  const short = [c.gold < gold && 'Gold', ...Object.entries(materials).map(([k, n]) => (c.materials[k] ?? 0) < n && MATERIALS[k].name.toLowerCase())].filter(Boolean);
  if (!short.length) return null;
  const soon = short.includes('echo resin') && highestCleared(c.progress) < 6;
  return `Not enough ${short.join(' or ')}. ${soon ? 'Echo resin is found from floor 6 up.' : 'Clear floors, sell or salvage gear, or look in at the market.'}`;
}

function Sockets({ item, c, busy }) {
  const [open, setOpen] = useState(false);
  const capacity = cardCapacity(item);
  const cost = socketCost(item);
  const short = cost && shortOf(c, cost);
  const add = useChange('/inventory/socket', {
    onDone: () => {
      setOpen(false);
      sfx.forge('up');
      toast('Socket opened on ' + fullName(item), 'good');
    },
  });
  if (!capacity) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5 lg:justify-center">
      <Button size="sm" to={'/hero?tab=cards&item=' + item.id}>Cards · {item.cards?.length ?? 0}/{capacity}</Button>
      {cost ? (
        <Button size="sm" variant="primary" disabled={busy} onClick={() => setOpen(true)} aria-haspopup="dialog">+ Add socket</Button>
      ) : item.slot === 'weapon' && <span className="self-center text-sm text-verdigris">All {capacity} sockets open</span>}
      {cost && <Dialog open={open} onClose={() => setOpen(false)} title="Add a weapon socket" className="w-[92vw] sm:max-w-md!"
        actions={<>
          <Button size="sm" disabled={add.isPending} onClick={() => setOpen(false)}>Cancel</Button>
          <Button size="sm" variant="primary" busy={add.isPending} disabled={!!short || busy}
            onClick={() => { unlockSound(); add.mutate({ itemId: item.id, capacity }); }}>Open socket {capacity + 1}</Button>
        </>}>
        <div className="flex items-center gap-3">
          <ItemTile item={item} className="size-16 shrink-0" label="" />
          <div><strong className="text-lg text-bone">{fullName(item)}</strong>
            <p className="font-bold text-verdigris">{capacity} → {capacity + 1} of {MAX_WEAPON_SOCKETS} sockets</p>
          </div>
        </div>
        <p className="my-3 text-sm text-bone-dim">Permanently opens one socket. Guaranteed success. Your enhancement level and inserted cards stay intact.</p>
        <ul className="grid gap-2 border-y border-dusk-600 py-3">
          <Need id="gold" name="Gold" need={cost.gold} have={c.gold} />
          {Object.entries(cost.materials).map(([id, n]) =>
            <Need key={id} id={id} name={MATERIALS[id].name} need={n} have={c.materials[id] ?? 0} />)}
        </ul>
        {short && <p className="mt-3 text-sm text-blood">{short}</p>}
        <p className="mt-3 text-sm text-bone-dim">Use Hero → Cards to insert a card for free. A weapon holds at most two copies of the same card.</p>
      </Dialog>}
    </div>
  );
}

function Bench({ item, c, change }) {
  /** The chance to break that was agreed to. The yes holds for this piece until another is picked, unless the danger grows. */
  const [agreed, setAgreed] = useState(0);
  const [asked, setAsked] = useState(false);
  const leave = useRef(null);
  const odds = enhanceOdds(item);
  const asks = asked && odds?.break > agreed;
  useEffect(() => {
    if (asks) leave.current.focus({ preventScroll: true });
  }, [asks]);
  if (!odds) {
    const broken = item.flaw === 'broken';
    return (
      <Slab className="p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-3xl">{broken ? 'Broken' : 'Fully upgraded'}</h2>
          <UpgradeOdds item={item} />
        </div>
        <p className="mt-2 text-bone-dim">{broken ? `${itemName(item)} stays at +${item.enhance}. You can wear, sell or salvage it, but never enhance it again.` : `${fullName(item)} has every enhancement the forge can give.`}</p>
      </Slab>
    );
  }
  const cost = enhanceCost(item);
  const now = itemStats(item);
  const then = itemStats({ ...item, enhance: item.enhance + 1 });
  const short = shortOf(c, cost);
  const strike = () => {
    unlockSound();
    setAsked(false);
    change.mutate({ itemId: item.id, from: item.enhance, flaw: item.flaw ?? null });
  };
  return (
    <Slab className="grid gap-3 p-4 lg:gap-5 lg:p-6 xl:p-7 lg:low:gap-3 lg:low:p-5">
      <h2 className="text-3xl max-lg:sr-only">Enhance to +{item.enhance + 1}</h2>
      <dl className="grid grid-cols-[1fr_auto_auto] gap-x-5 gap-y-1 lg:low:gap-y-0 lg:low:leading-5.5">
        {Object.keys(then).map((s) => (
          <div key={s} className="contents">
            <dt className="text-bone-dim">{STATS[s].name}</dt>
            <dd className="text-right text-bone-dim">{statValue(s, now[s])}</dd>
            <dd className={cx('min-w-14 text-right font-bold', then[s] > now[s] && 'text-verdigris')}><span className="sr-only">becomes </span>{statValue(s, then[s])}</dd>
          </div>
        ))}
      </dl>
      <Outcomes item={item} odds={odds} />
      <div>
        <h3 className="mb-2 font-body text-base font-bold lg:low:mb-0.5">{odds.up < 100 ? 'Cost, whatever happens' : 'Cost'}</h3>
        <ul className="grid gap-1.5">
          <Need id="gold" name="Gold" need={cost.gold} have={c.gold} />
          {Object.entries(cost.materials).map(([k, n]) => <Need key={k} id={k} name={MATERIALS[k].name} need={n} have={c.materials[k] ?? 0} />)}
        </ul>
      </div>
      <div className="relative grid gap-3">
        {asks ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button ref={leave} type="button" className="slab slab-btn min-h-14 px-2 leading-tight" onClick={(e) => e.detail < 2 && setAsked(false)}>Leave it at +{item.enhance}</button>
            {/* The second half of a double click is no answer. */}
            <Button variant="danger" className="min-h-14 px-2" disabled={!!short} onClick={(e) => { if (e.detail > 1) return; setAgreed(odds.break); strike(); }}>Risk it, {percent(odds.break)} to break</Button>
          </div>
        ) : (
          <Button variant="primary" size="lg" busy={change.isPending} disabled={!!short} onClick={() => (odds.break > agreed ? setAsked(true) : strike())}>Enhance</Button>
        )}
        {short && <p className="text-sm text-bone-dim">{short}</p>}
      </div>
    </Slab>
  );
}

/** What the last blow did, in words and their colour. */
function saidOf({ result, first, enhance }) {
  if (result === 'up') return [enhance >= MAX_ENHANCE ? 'Success. It can be made no finer.' : `Success. Now +${enhance}.`, 'text-verdigris'];
  if (result === 'break') return [`It broke. It stays at +${enhance} and can never be enhanced again.`, 'text-[#ff9aa9]'];
  return first ? [`It fell back to +${enhance} and cracked. Attempts past +${SAFE_ENHANCE} can now break it.`, 'text-gold'] : [`It fell back to +${enhance}.`, 'text-bone-dim'];
}

export default function Forge() {
  useTitle('Forge');
  const { data: me } = useMe();
  const c = me.character;
  const { state } = useLocation();
  const [picked, setPicked] = useState(state?.itemId ?? null);
  /** What the last blow did: the answer of the server, and which blow it was. */
  const [beat, setBeat] = useState(null);
  const items = useMemo(() => c.items.filter((i) => i.tradeStatus !== 'listed').sort((a, b) => b.equipped - a.equipped || rarityRank(b.rarity) - rarityRank(a.rarity) || b.level - a.level), [c.items]);
  const item = items.find((i) => i.id === picked) ?? items[0];
  const change = useChange('/inventory/enhance', {
    onDone: (out) => {
      sfx.forge(out.first ? 'crack' : out.result);
      setBeat((b) => ({ n: (b?.n ?? 0) + 1, ...out }));
    },
  });
  const pick = (id) => {
    setPicked(id);
    setBeat(null);
  };

  if (!item) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-20 text-center">
        <h1 className="text-5xl">Nothing to work on</h1>
        <p className="text-bone-dim">Bring a piece of gear and the forge can make it stronger, up to +{MAX_ENHANCE}.</p>
      </div>
    );
  }
  const [said, tone] = beat ? saidOf(beat) : [];
  return (
    <div className="mx-auto grid w-full max-w-[1500px] gap-5 px-4 py-5 max-lg:gap-3 max-lg:py-3 max-lg:grid-cols-[minmax(0,1fr)] lg:py-6 lg:h-full lg:grid-cols-[16rem_1fr_19rem] lg:gap-5 lg:px-6 xl:grid-cols-[20rem_1fr_23rem] xl:gap-8">
      <section aria-labelledby="forge-title" className="flex min-h-0 flex-col lg:col-start-1 lg:row-start-1">
        <h1 id="forge-title" className="room-heading mb-4 text-4xl max-lg:sr-only lg:text-5xl">Equipment</h1>
        <Pieces items={items} picked={item.id} onPick={pick} />
      </section>
      {/* On a phone the words stand beside the anvil. */}
      <section aria-label="Anvil" className="max-lg:grid max-lg:grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)] max-lg:content-center max-lg:gap-x-4 max-lg:*:col-start-2 lg:col-start-2 lg:row-start-1 lg:flex lg:flex-col lg:items-center lg:justify-center">
        <h2 className="text-3xl max-lg:self-end lg:text-center lg:text-4xl" style={{ color: rarityColor(item.rarity) }}>{fullName(item)}</h2>
        <div className="mt-1 text-bone-dim lg:text-center">
          <p>{about(item)}</p>
          <Sockets key={item.id} item={item} c={c} busy={change.isPending} />
        </div>
        <div className="w-full max-lg:col-start-1! max-lg:row-span-3 max-lg:row-start-1"><Anvil item={item} beat={beat} /></div>
        <p role="status" className={cx('max-w-sm leading-snug max-lg:mt-2 max-lg:min-h-18 lg:min-h-14 lg:text-center lg:text-lg', tone)}>{said}</p>
      </section>
      <section aria-label="Enhancement" className="lg:col-start-3 lg:row-start-1 lg:[align-self:safe_center]">
        <Bench key={item.id} item={item} c={c} change={change} />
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
