import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { ELEMENTS, FAVORED_SIZE, IMBUEMENTS, ITEM_TEMPLATES, PROPERTIES, SIZE_BONUS, imbueCost, propertyName, CARD_DEFS, cardText, rarityOf, MATERIALS, MATERIAL_IDS, MAX_ENHANCE, SAFE_ENHANCE, SLOTS, STATS, socketCost, enhanceCost, enhanceOdds, itemName, itemStats, rarityRank } from '@ascension/shared';
import { ArrowStoreButton } from '../components/BattleItems.jsx';
import CardSockets from '../components/CardSockets.jsx';
import { socketLayout, socketPriority } from '../lib/album.js';
import { ItemArt } from '../components/ItemArt.jsx';
import CardArt, { SocketedCard } from '../components/CardArt.jsx';
import { ElementIcon, Glyph } from '../components/icons.jsx';
import { ItemTile, flawWords, fullName, rarityColor } from '../components/ItemCard.jsx';
import { ThingIcon } from '../components/Things.jsx';
import { Need, shortOf, SocketUpgrade } from '../components/ForgeActions.jsx';
import { Button, Dialog, Slab, toast } from '../components/ui.jsx';
import { sfx, unlockSound } from '../fight/sound.js';
import { cx, number, percent, statValue } from '../lib/format.js';
import { useMedia, useTitle } from '../lib/hooks.js';
import { useChange, useMe } from '../lib/me.js';
import './forge.css';

const TIER = ['var(--color-ember)', 'var(--color-verdigris)', 'var(--color-gold)'];
const tierOf = (n) => TIER[Math.min(2, Math.floor((n - 1) / 5))];
const about = (i) => `${SLOTS[i.slot].name}, level ${i.level}${i.equipped ? ', equipped' : ''}${flawWords(i)}`;

const matches = (item, filter) => filter === 'All' || (filter === 'Equipped' ? item.equipped : !item.equipped);

/** Keep the selected piece in view when a service changes the list order. */
function Pieces({ items, picked, onPick, sockets, busy }) {
  const rows = useMedia('(min-width: 1024px)');
  const chosen = useRef(null);
  useEffect(() => {
    const tile = chosen.current;
    if (!tile) return;
    const list = tile.parentElement;
    if (rows) {
      const top = tile.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (top < 0) list.scrollTop += top;
      else if (top + tile.offsetHeight > list.clientHeight) list.scrollTop += top + tile.offsetHeight - list.clientHeight;
    } else {
      list.scrollLeft += tile.getBoundingClientRect().left - list.getBoundingClientRect().left + (tile.offsetWidth - list.clientWidth) / 2;
    }
  }, [picked, rows, items]);
  return (
    <ul aria-label="Items" className="forge-list scroll-thin" inert={busy}>
      {items.map(i => (
        <li key={i.id} ref={i.id === picked ? chosen : undefined}>
          {rows ? (
            <button type="button" aria-pressed={i.id === picked} onClick={() => onPick(i.id)} className="forge-piece">
              <ItemTile item={i} className="pointer-events-none size-15" label="" />
              <span>
                <strong style={{ color: rarityColor(i.rarity) }}>{itemName(i)}</strong>
                <span>{SLOTS[i.slot].name} · Lv. {i.level}{flawWords(i)}{i.equipped && <b>Equipped</b>}</span>
                {sockets && <small>{socketLayout(i).summary || 'No sockets'}</small>}
              </span>
            </button>
          ) : <ItemTile item={i} equipped={i.equipped} selected={i.id === picked} onClick={() => onPick(i.id)} className="size-15" />}
        </li>
      ))}
    </ul>
  );
}

function Materials({ c }) {
  return (
    <section aria-label="Your materials" className="forge-stock">
      <strong>Tower materials</strong>
      <ul>
        {MATERIAL_IDS.map(k => (
          <li key={k} title={MATERIALS[k].name + ' · ' + MATERIALS[k].desc + ' ' + MATERIALS[k].source}>
            <ThingIcon id={k} art className="size-8" />
            <span className="sr-only">{MATERIALS[k].name}</span>
            {number(c.materials[k] ?? 0)}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The sockets stay beside the selected piece in both services. */
function MountedCards({ item, manage, c }) {
  const [inspect, setInspect] = useState(null);
  const { slots, capacity, summary } = socketLayout(item);
  if (!slots.length) return null;
  return (
    <section className="forge-mounted" aria-label={'Card sockets · ' + summary}>
      <div className="forge-caption">Card sockets</div>
      <div className="forge-tray">
        {slots.map((state, index) => {
          const id = item.cards?.[index];
          if (id) return (
            <button key={index} type="button" onClick={() => setInspect(id)} aria-haspopup="dialog"
              title={CARD_DEFS[id].name + ' · ' + cardText(id)} aria-label={'Inspect ' + CARD_DEFS[id].name + ' in socket ' + (index + 1)}>
              <CardArt id={id} size="100%" />
              <span>{CARD_DEFS[id].name}</span>
            </button>
          );
          if (manage && index === capacity) return (
            <SocketUpgrade key={index} item={item} c={c}>
              <i><Glyph id="lock" /></i><span>+ Add socket</span>
            </SocketUpgrade>
          );
          const Tag = manage ? 'button' : 'div';
          const locked = state === 'locked';
          return (
            <Tag key={index} className={locked ? 'locked' : 'empty'} {...(manage && {
              type: 'button', onClick: manage, 'aria-label': 'Manage card sockets, socket ' + (index + 1) + ' ' + state,
            })}>
              <i>{locked ? <Glyph id="lock" /> : '+'}</i>
              <span>{locked ? 'Locked' : 'Empty'}</span>
            </Tag>
          );
        })}
      </div>
      {inspect && item.cards?.includes(inspect) && <SocketedCard id={inspect} item={item} onClose={() => setInspect(null)} />}
    </section>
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
  const MARK = 'M100 6l5.1 7-5.1 8-5.1-8z';
  return (
    <div className={cx('anvil @container', broken && 'is-cold', beat && `is-${beat.result}`, beat?.first && 'is-first')} style={{ '--rarity': color }}>
      <div key={`glow-${beat?.n ?? 0}`} className="anvil-glow" style={{ '--glow': color }} />
      <svg viewBox="0 0 200 200" className="anvil-dial" aria-hidden="true" strokeWidth=".55" fill="none">
        <circle cx="100" cy="100" r="97" stroke="#c28848" strokeOpacity=".65" />
        <circle cx="100" cy="100" r="93" stroke="#dbb67b" strokeOpacity=".6" strokeDasharray=".5 2.1" />
        <circle cx="100" cy="100" r="87" stroke="#967551" />
        <circle cx="100" cy="100" r="79" stroke="#fbcc86" strokeDasharray="1 4" />
        <circle cx="100" cy="100" r="75" stroke="#ac815e" />
        <path d="M100 25 175 100 100 175 25 100Z M47 47H153V153H47Z" stroke="#ffce8d" opacity=".26" />
        {Array.from({ length: MAX_ENHANCE }, (_, i) => (
          <g key={i} transform={place(i + 1)}>
            <path d="M92 13l8-11 8 11-8 12Z" fill="#171827" stroke="#b08857" />
            <path d={MARK} fill={mark(i + 1)} stroke={i < item.enhance ? '#ffebb2' : '#857258'} />
            {i < item.enhance && <path d="M100 6l5 7h-5l-5 0Z" fill="#fff1bc" opacity=".8" />}
          </g>
        ))}
        {beat?.result === 'back' && <g key={beat.n} className="anvil-lost"><path d={MARK} transform={place(item.enhance + 1)} fill={tierOf(item.enhance + 1)} /></g>}
      </svg>
      <div key={`item-${item.id}-${beat?.n ?? 0}`} className="anvil-piece"><ItemArt item={item} eager className="size-full" /></div>
      {beat?.result === 'up' && (
        <div key={`ring-${beat.n}`} className="pointer-events-none absolute inset-0 grid place-items-center motion-reduce:hidden">
          <svg viewBox="0 0 100 100" className="absolute size-1/2 animate-[forge-ring_0.6s_var(--ease-stone)_forwards] overflow-visible">
            <path d="M27 0h46l27 27v46l-27 27H27L0 73V27z" fill="none" stroke="var(--color-ember)" strokeWidth="2.5" />
          </svg>
          {SPARKS.map((s, i) => <span key={i} className="absolute h-7 w-2 animate-[forge-shard_0.75s_ease-out_forwards] bg-gold" style={s} />)}
        </div>
      )}
      {beat?.result === 'break' && <div key={`chips-${beat.n}`} className="anvil-chips motion-reduce:hidden" style={{ '--rarity': rarityColor(item.rarity) }}>{CHIPS.map((s, i) => <i key={i} style={s} />)}</div>}
      <p className="forge-level" aria-label={'Enhancement +' + item.enhance}>
        {beat?.result === 'back' && <span key={`old-${beat.n}`} aria-hidden="true" className="anvil-old">+{item.enhance + 1}</span>}
        <span key={`level-${beat?.n ?? 0}`} className="anvil-level inline-block">+{item.enhance}</span>
      </p>
    </div>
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
  const safe = item.enhance < SAFE_ENHANCE;
  const rows = [['up', safe ? `Guaranteed through +${SAFE_ENHANCE}` : 'Success'], ['back', item.flaw ? 'Lose one level' : 'Lose one level and crack'], ['break', 'Break']].filter(([id]) => odds[id] > 0);
  return (
    <section className="forge-odds" aria-labelledby="outcomes">
      <div className="forge-subhead">
        <h3 id="outcomes">Upgrade chance</h3>
        <UpgradeOdds item={item} />
      </div>
      <ul>
        {rows.map(([id, words]) => (
          <li key={id} style={{ '--tone': COLOR[id] }}>
            <span>{words}</span><strong>{percent(odds[id])}</strong>
          </li>
        ))}
      </ul>
      <div className="odds" aria-hidden="true">{rows.map(([id]) => <i key={id} style={{ flexGrow: odds[id], background: COLOR[id] }} />)}</div>
      {!safe && <p>{item.flaw
        ? `Broken gear stays at +${item.enhance}. You can still wear it, but cannot enhance it again.`
        : 'A crack is permanent. Further failures can break the item.'}</p>}
    </section>
  );
}


function EnchantBench({ item, c, change }) {
  const [selected, setSelected] = useState(item.imprint ?? null);
  if (item.slot !== 'weapon') return <div className="forge-bench"><h2>Weapon enchantment</h2><p>Select a weapon from your equipment to change its element.</p></div>;
  const previous = item.imprint ?? null;
  const cost = imbueCost(item, selected);
  const kind = ITEM_TEMPLATES[item.templateId].weapon;
  const against = sign => Object.keys(PROPERTIES).filter(p => PROPERTIES[p][selected] * sign > 0).map(propertyName).join(', ') || 'None';
  return (
    <div className="forge-bench forge-enchant">
      <header>
        <h2 className="text-2xl">{kind === 'bow' ? 'Bow enchantment' : kind === 'daggers' ? 'Blade coating' : 'Weapon enchantment'}</h2>
        <span>Current · <b>{ELEMENTS[previous]?.name ?? 'Unenchanted'}</b></span>
      </header>
      {kind === 'bow' && c.classId === 'archer' && <ArrowStoreButton />}
      <p>Changes basic attacks and Blade or Blunt hits. Spells keep their own elements. +{SIZE_BONUS}% weapon damage against {FAVORED_SIZE[kind]} enemies.</p>
      <div className="forge-elements" role="group" aria-label="Weapon element">
        {IMBUEMENTS.map(id => (
          <button key={id} type="button" aria-pressed={selected === id} style={{ '--hue': ELEMENTS[id].color }}
            disabled={change.isPending} onClick={() => setSelected(id)}>
            <ElementIcon id={id} />{ELEMENTS[id].name}
          </button>
        ))}
      </div>
      {selected && <div className="forge-affinity">
        <div><b className="text-verdigris">Strong against</b> {against(1)}</div>
        <div><b className="text-blood">Resisted by</b> {against(-1)}</div>
      </div>}
      <p>Replaces the current element until changed. Cards and upgrades stay in place. Removing an element is free.</p>
      {previous && <button type="button" className="text-sm text-gold underline" onClick={() => setSelected(null)} disabled={change.isPending}>Clear enchantment</button>}
      {selected !== previous && c.gold < cost && <span className="text-blood">Need {number(cost - c.gold)} more gold</span>}
      <Button variant="primary" busy={change.isPending} disabled={selected === previous || c.gold < cost}
        onClick={() => change.mutate({ itemId: item.id, previous, element: selected })}>
        {selected === previous ? 'Choose a different element' : selected ? `Enchant with ${ELEMENTS[selected].name} · ${number(cost)} gold` : 'Remove enchantment · Free'}
      </Button>
    </div>
  );
}

function SocketBench({ item, c, busy }) {
  const { capacity, weapon, slots } = socketLayout(item);
  const count = item.cards?.length ?? 0;
  const cost = socketCost(item);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(''), 3200);
    return () => clearTimeout(timeout);
  }, [notice]);
  return (
    <div className="forge-bench socket-bench">
      <header className="forge-subhead">
        <h2>Card sockets</h2>
        {capacity > 0 && <b>{count}/{capacity} filled</b>}
      </header>
      {!capacity ? <p>This item has no card sockets. Choose a weapon, helmet, armor, gloves, boots or ring.</p> : <>
        {cost ? <div className="forge-unlock">
          <span><Glyph id="lock" className="size-4" />{slots.length - capacity} locked</span>
          <SocketUpgrade item={item} c={c} busy={busy} onNotice={setNotice} />
        </div> : <p>{weapon ? 'All three weapon sockets are unlocked.' : 'This equipment holds one card.'}</p>}
        <CardSockets c={c} item={item} onNotice={setNotice} />
        {cost && count === capacity && <div className="forge-cost">
          <h3>Cost to unlock socket {capacity + 1}</h3>
          <ul>
            <Need id="gold" name="Gold" need={cost.gold} have={c.gold} />
            {Object.entries(cost.materials).map(([k, n]) => <Need key={k} id={k} name={MATERIALS[k].name} need={n} have={c.materials[k] ?? 0} />)}
          </ul>
        </div>}
        <small role="status" className={notice ? 'forge-notice' : undefined}>{notice || (weapon && 'Up to two copies of the same card per weapon.')}</small>
      </>}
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
      <Slab className="m-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-3xl">{broken ? 'Broken' : 'Fully upgraded'}</h2>
          <UpgradeOdds item={item} />
        </div>
        <p className="mt-2 text-bone-dim">{broken ? `${itemName(item)} stays at +${item.enhance}. You can wear or sell it, but never enhance it again.` : `${fullName(item)} has every enhancement the forge can give.`}</p>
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
    <div className="forge-bench enhance-bench">
      <header className="forge-subhead">
        <h2>Enhancement</h2>
        <b>+{item.enhance} → +{item.enhance + 1}</b>
      </header>
      <dl className="forge-stats">
        {Object.keys(then).map((s) => (
          <div key={s} className="contents">
            <dt className="text-bone-dim">{STATS[s].name}</dt>
            <dd className="text-right text-bone-dim">{statValue(s, now[s])}</dd>
            <dd className={cx('min-w-14 text-right font-bold', then[s] > now[s] && 'text-verdigris')}><span className="sr-only">becomes </span>{statValue(s, then[s])}</dd>
          </div>
        ))}
      </dl>
      <Outcomes item={item} odds={odds} />
      <div className="forge-cost">
        <h3>Cost per attempt</h3>
        <ul>
          <Need id="gold" name="Gold" need={cost.gold} have={c.gold} />
          {Object.entries(cost.materials).map(([k, n]) => <Need key={k} id={k} name={MATERIALS[k].name} need={n} have={c.materials[k] ?? 0} />)}
        </ul>
      </div>
      <div className="forge-strike">
        {asks ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button ref={leave} type="button" className="slab slab-btn min-h-14 px-2 leading-tight" onClick={(e) => e.detail < 2 && setAsked(false)}>Leave it at +{item.enhance}</button>
            {/* The second half of a double click is no answer. */}
            <Button variant="danger" className="min-h-14 px-2" disabled={!!short} onClick={(e) => { if (e.detail > 1) return; setAgreed(odds.break); strike(); }}>Risk it, {percent(odds.break)} to break</Button>
          </div>
        ) : (
          <Button variant="primary" size="lg" busy={change.isPending} disabled={!!short} onClick={() => (odds.break > agreed ? setAsked(true) : strike())}><Glyph id="forge" className="size-6" />Enhance to +{item.enhance + 1}</Button>
        )}
        {short && <p className="text-sm text-bone-dim">{short}</p>}
      </div>
    </div>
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
  const [params, setParams] = useSearchParams();
  const mode = params.get('tab');
  const sockets = mode === 'sockets';
  const enchanting = mode === 'enchant';
  const enchant = useChange('/inventory/imbue', {
    onDone: (_, { element }) => {
      sfx.forge('up');
      toast(element ? ELEMENTS[element].name + ' enchantment applied' : 'Enchantment removed', 'good');
    },
  });
  /** What the last blow did: the answer of the server, and which blow it was. */
  const [beat, setBeat] = useState(null);
  const items = useMemo(() => c.items.filter(i => i.tradeStatus !== 'listed').sort((a, b) =>
    (sockets ? socketPriority(a) - socketPriority(b) : 0) ||
    b.equipped - a.equipped || rarityRank(b.rarity) - rarityRank(a.rarity) || b.level - a.level), [c.items, sockets]);
  // Keep working on the same piece even if opening its last socket moves it down the list.
  const [picked, setPicked] = useState(() => state?.itemId ?? (enchanting ? items.find(i => i.slot === 'weapon')?.id : sockets ? items[0]?.id : null));
  const [preferredFilter, setFilter] = useState('All');
  const filter = items.some(i => matches(i, preferredFilter)) ? preferredFilter : 'All';
  const visible = filter === 'All' ? items : items.filter(i => matches(i, filter));
  const item = visible.find(i => i.id === picked) ?? visible[0];
  const change = useChange('/inventory/enhance', {
    onDone: (out, input) => {
      if (input.itemId !== item?.id) return;
      sfx.forge(out.first ? 'crack' : out.result);
      setBeat((b) => ({ n: (b?.n ?? 0) + 1, ...out }));
    },
  });
  const pick = (id) => {
    setPicked(id);
    setBeat(null);
  };

  const busy = change.isPending || enchant.isPending;
  const switchMode = next => {
    if (mode === next || busy) return;
    const weapon = next === 'enchant' && item.slot !== 'weapon' && items.find(i => i.slot === 'weapon');
    if (weapon && !matches(weapon, filter)) setFilter('All');
    pick(weapon ? weapon.id : item.id);
    setParams(next ? { tab: next } : {}, { replace: true, state });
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
    <div className="forge-workshop">
      <section aria-labelledby="forge-title" className="forge-rack">
        <header className="forge-subhead">
          <h1 id="forge-title">Equipment</h1>
          <span>{visible.length} {visible.length === 1 ? 'item' : 'items'}</span>
        </header>
        <div className="forge-filters" role="group" aria-label="Equipment filter">
          {['All', 'Equipped', 'Bag'].map(key => (
            <button key={key} type="button" aria-pressed={filter === key} disabled={busy || !items.some(i => matches(i, key))}
              onClick={() => {
                setFilter(key);
                if (!matches(item, key)) pick(items.find(i => matches(i, key)).id);
              }}>{key}</button>
          ))}
        </div>
        <Pieces items={visible} busy={busy} sockets={sockets} picked={item.id} onPick={pick} />
        <Materials c={c} />
      </section>
      <section aria-label="Anvil" className="forge-stage">
        <div className="forge-identity" style={{ '--rarity': rarityColor(item.rarity) }}>
          <span className="forge-caption">{rarityOf(item.rarity).name}</span>
          <h2>{itemName(item)}</h2>
          <p>{about(item)}{item.imprint && <b style={{ color: ELEMENTS[item.imprint].color }}> · {ELEMENTS[item.imprint].name}</b>}</p>
        </div>
        <div className="forge-art">
          <Anvil item={item} beat={beat} />
        </div>
        {said && <p role="status" className={cx('forge-result', tone)}>{said}</p>}
        <MountedCards key={item.id} item={item} c={c} manage={!sockets && !busy ? () => switchMode('sockets') : undefined} />
      </section>
      <section className="forge-tools" aria-label={enchanting ? 'Enchant weapon' : sockets ? 'Socket management' : 'Enhancement'}>
        <div className="forge-services" role="group" aria-label="Forge service">
          <button type="button" aria-pressed={!sockets && !enchanting} disabled={busy} onClick={() => switchMode(null)}>
            <Glyph id="forge" className="size-6" />Enhance
          </button>
          <button type="button" aria-pressed={sockets} disabled={busy} onClick={() => switchMode('sockets')}>
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M6 6 2 8l5 13 3-1M9 3h11v17H9z" /><path d="m14.5 7 3 4.5-3 4.5-3-4.5Z" fill="currentColor" />
            </svg>Sockets
          </button>
          <button type="button" aria-pressed={enchanting} disabled={busy} onClick={() => switchMode('enchant')}>
            <ElementIcon id={item.imprint ?? 'arcane'} />Enchant
          </button>
        </div>
        <div className="forge-scroll scroll-thin" key={item.id + mode}>
          {enchanting ? <EnchantBench item={item} c={c} change={enchant} /> : sockets ? <SocketBench item={item} c={c} busy={change.isPending} /> : <Bench item={item} c={c} change={change} />}
        </div>
      </section>
    </div>
  );
}
