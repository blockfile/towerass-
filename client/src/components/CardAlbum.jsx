import { useMemo, useState } from 'react';
import { CARD_COPY_LIMIT, DIFFICULTIES, SLOTS, TOP_FLOOR, VARIANT_CHANCE, cardChance, cardText, canTrade, rarityOf } from '@ascension/shared';
import { collection, compatibleItems, filterCards, socketLayout, socketSlots } from '../lib/album.js';
import { cx } from '../lib/format.js';
import { useMedia } from '../lib/hooks.js';
import CardSockets from './CardSockets.jsx';
import CardArt from './CardArt.jsx';
import { ItemTile, fullName } from './ItemCard.jsx';
import PanelLink from './PanelLink.jsx';
import { Glyph } from './icons.jsx';
import { Button, Dialog, Select } from './ui.jsx';

const odds = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 4 });

function AlbumTile({ card, active, onClick }) {
  return (
    <button type="button" className={cx('album-tile', card.rank === 'Boss' && 'is-boss', !card.found && 'is-missing')}
      aria-pressed={active} onClick={onClick}>
      <CardArt id={card.id} size="var(--portrait)" />
      <span className="album-copy">
        <small>{card.rank === 'Boss' && <Glyph id="crown" className="size-3.5" />} F{card.floor} · {SLOTS[card.slot].name}</small>
        <strong>{card.name}</strong>
        <span>{card.loose || card.socketed
          ? [card.loose > 0 && (card.loose + ' loose'), card.socketed > 0 && (card.socketed + ' in gear')].filter(Boolean).join(' · ')
          : card.found ? 'Discovered' : 'Undiscovered'}</span>
      </span>
    </button>
  );
}

function Source({ card, trade }) {
  return (
    <details className="album-source">
      <summary>Floor {card.floor} · {card.room} <span>Drop rates</span></summary>
      <div className="mt-2 grid gap-1">
        <p>{card.region}</p>
        {card.rank === 'Variant' && <p>Look for rare tracks near the jar ({odds.format(VARIANT_CHANCE)} per run). Defeat the visitor and clear the floor to roll for this card.</p>}
        {card.rank === 'Boss' ? DIFFICULTIES.map(d => (
          <p key={d.id} className="flex justify-between gap-2">{d.name}<strong>{odds.format(cardChance(card.id, d.id))}</strong></p>
        )) : card.rank === 'Monster' && card.floor < TOP_FLOOR ? <>
          <p>Regular monster · {odds.format(cardChance(card.id, 'normal'))}</p>
          <p className="text-gold">★ Rare pack leader · {odds.format(cardChance(card.id, 'normal', true))}</p>
        </> : <p>All difficulties · {odds.format(cardChance(card.id, 'normal'))}</p>}
        <div className="mt-1 flex justify-between gap-2 font-bold text-gold underline">
          <PanelLink to={'/market?kind=card&q=' + encodeURIComponent(card.name)}>Find on market</PanelLink>
          {trade && card.loose > 0 && <PanelLink to="/market?tab=sell" state={{ cardId: card.id }}>List loose cards</PanelLink>}
        </div>
      </div>
    </details>
  );
}

function CardDetail({ c, card, target, onTarget, onInspect }) {
  const items = compatibleItems(c.items, card);
  const item = items.find(i => i.id === target) ?? items.find(i => i.cards?.includes(card.id)) ?? items[0];
  return (
    <div className="album-detail">
      <div className="album-feature">
        <CardArt id={card.id} size="var(--portrait)" />
        <div>
          <small>{card.rank} · {SLOTS[card.slot].name}</small>
          <h2>{card.name}</h2>
          <p>{card.found ? card.loose + ' loose · ' + card.socketed + ' in gear' : 'Undiscovered'}</p>
        </div>
      </div>
      <div className="album-effect">
        <strong>{card.family}</strong>
        <p>{card.slot === 'weapon' && <b>1×</b>}{cardText(card.id)}</p>
        {card.slot === 'weapon' && <>
          <p><b>{CARD_COPY_LIMIT}×</b>{cardText(card.id, CARD_COPY_LIMIT)}</p>
          <small>Up to two copies of this card per weapon.</small>
        </>}
      </div>
      <Source card={card} trade={canTrade(c)} />
      <section className="album-gear" aria-label="Compatible equipment">
        <h3>Compatible gear {item && <span>{socketLayout(item).summary}</span>}</h3>
        {item ? <>
          <div className="album-choose">
            <ItemTile item={item} className="size-12" label="" />
            <Select className="min-w-0 grow" label="Compatible gear" hideLabel value={item.id} onChange={e => onTarget(e.target.value)}>
              {items.map((i, index) => <option key={i.id} value={i.id}>
                {i.equipped ? 'Worn' : 'Bag ' + (index + 1)} · {fullName(i)} · Lv {i.level} · {rarityOf(i.rarity).name} · {socketLayout(i).summary}
              </option>)}
            </Select>
          </div>
          <CardSockets key={item.id} item={item} c={c} card={card} onInspect={id => { onTarget(item.id); onInspect(id); }} />
        </> : <p className="text-bone-dim">Fits the {SLOTS[card.slot].name.toLowerCase()} slot. Find matching gear or withdraw it from the market to use this card.</p>}
      </section>
    </div>
  );
}

export default function CardAlbum({ c, itemId, cardId }) {
  const desktop = useMedia('(min-width: 64rem)');
  const wide = useMedia('(min-width: 73rem)');
  const tall = useMedia('(min-height: 49rem)');
  const short = useMedia('(max-height: 40rem) and (max-width: 63.999rem)');
  const landscape = useMedia('(min-width: 36rem) and (max-height: 31rem)');
  const columns = wide || landscape ? 3 : 2;
  const rows = short ? 2 : desktop && tall ? 4 : 3;
  const perPage = columns * rows;
  const cards = useMemo(() => collection(c), [c]);
  const gear = c.items.find(i => i.id === itemId);
  const [filters, setFilters] = useState({ slot: gear?.slot });
  const [target, setTarget] = useState(itemId);
  const filtered = useMemo(() => filterCards(cards, filters), [cards, filters]);
  const [picked, setPicked] = useState(() => cardId || gear?.cards?.[0] || filtered.find(card => card.loose || card.socketed)?.id);
  const [start, setStart] = useState(() => Math.max(0, filtered.findIndex(card => card.id === picked)));
  const [show, setShow] = useState(!!(gear || cardId));
  const total = Math.max(1, Math.ceil(filtered.length / perPage));
  const page = Math.min(total - 1, Math.floor(start / perPage));
  const visible = filtered.slice(page * perPage, (page + 1) * perPage);
  const selected = cards.find(card => card.id === picked) ?? visible[0];
  const found = cards.filter(card => card.found).length;
  const browse = (index, next = filters) => {
    setStart(index * perPage);
    setPicked(null);
    setFilters(next);
    setShow(false);
  };
  const inspect = id => {
    setPicked(id);
    setShow(true);
    setStart(Math.max(0, filtered.findIndex(card => card.id === id)));
  };
  const select = (name, label, options) => (
    <Select label={label} hideLabel value={filters[name] ?? ''} onChange={e => browse(0, { ...filters, [name]: e.target.value })}>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </Select>
  );
  const detail = selected && <CardDetail c={c} card={selected} target={target} onTarget={setTarget} onInspect={inspect} />;
  return (
    <div className="album-layout">
      <section className="hero-panel album-library" aria-label="Monster cards">
        <header>
          <h2>Card album</h2>
          <div className="album-found">
            <span><strong>{found}</strong> / {cards.length} discovered</span>
            <span className="album-meter"><i style={{ width: 100 * found / cards.length + '%' }} /></span>
          </div>
        </header>
        <div className="album-filter">
          <input aria-label="Search cards" type="search" value={filters.search ?? ''} placeholder="Name, effect, floor"
            onChange={e => browse(0, { ...filters, search: e.target.value })} />
          {select('status', 'Collection status', [['', 'All cards'], ['loose', 'Loose'], ['socketed', 'In gear'], ['found', 'Discovered'], ['missing', 'Missing']])}
          {select('slot', 'Gear slot', [['', 'All slots'], ...socketSlots.map(id => [id, SLOTS[id].name])])}
          {select('rank', 'Card rank', [['', 'All ranks'], ['Boss', 'Boss'], ['Monster', 'Monster'], ['Variant', 'Variant']])}
        </div>
        {visible.length ? <div className="album-grid" style={{ '--columns': columns, '--rows': rows }}>
          {visible.map(card => <AlbumTile key={card.id} card={card} active={card.id === selected.id} onClick={() => inspect(card.id)} />)}
        </div> : <p className="m-auto text-center text-bone-dim">No cards match. <button type="button" className="text-gold underline" onClick={() => browse(0, {})}>Clear filters</button></p>}
        <footer>
          <span role="status">{filtered.length} {filtered.length === 1 ? 'card' : 'cards'}</span>
          <button type="button" disabled={page === 0} aria-label="Previous page" onClick={() => browse(page - 1)}>‹</button>
          <select aria-label="Album page" value={page} onChange={e => browse(Number(e.target.value))}>
            {Array.from({ length: total }, (_, index) => <option key={index} value={index}>{index + 1} / {total}</option>)}
          </select>
          <button type="button" disabled={page + 1 === total} aria-label="Next page" onClick={() => browse(page + 1)}>›</button>
          <button type="button" className="album-reset" onClick={() => browse(0, {})}>Reset</button>
        </footer>
      </section>
      {desktop ? <aside className="hero-panel scroll-thin album-aside" aria-label="Selected card">
        {detail || <p className="text-bone-dim">Select a card to see its effects and compatible gear.</p>}
      </aside> : <Dialog open={show && !!selected} onClose={() => setShow(false)} className="w-[95vw]"
        actions={<Button size="sm" onClick={() => setShow(false)}>Back to album</Button>}>{detail}</Dialog>}
    </div>
  );
}
