import { useState } from 'react';
import { ELEMENTS, SLOT_IDS, SLOTS, STATS, itemStats, rarityOf } from '@ascension/shared';
import { changePiece, compareLoadout, previewPower } from '../lib/loadouts.js';
import { number, signed } from '../lib/format.js';
import { socketLayout } from '../lib/album.js';
import { Button, Dialog } from './ui.jsx';
import { fullName, ItemTile, rarityColor } from './ItemCard.jsx';
import { ItemIcon, Glyph } from './icons.jsx';

const deltaText = n => n > 0 ? '+' + n.toLocaleString('en-US') : n < 0 ? '−' + (-n).toLocaleString('en-US') : '—';
const tone = n => n > 0 ? 'is-up' : n < 0 ? 'is-down' : '';

function Comparison({ rows }) {
  return <div className="kit-compare">
    <table aria-label="Power and stats compared with worn gear">
      <thead><tr><th>Stats</th><th>Worn</th><th>Loadout</th><th>Change</th></tr></thead>
      <tbody>{rows.map(({ name, worn, value, delta, pct }) => (
        <tr key={name} className={tone(delta)}>
          <th scope="row">{name}</th>
          <td>{worn.toLocaleString('en-US')}{pct && '%'}</td>
          <td>{value.toLocaleString('en-US')}{pct && '%'}</td>
          <td>{deltaText(delta)}{pct && !!delta && '%'}</td>
        </tr>
      ))}</tbody>
    </table>
  </div>;
}

function PiecePicker({ hero, pool, pieces, slot, onPick, onClose }) {
  const [search, setSearch] = useState('');
  const current = pieces.find(i => i.slot === slot);
  const base = previewPower(hero, pieces);
  const options = pool.filter(i => i.slot === slot).map(item => ({
    item, diff: previewPower(hero, changePiece(pieces, slot, item)) - base,
  })).sort((a, b) => b.diff - a.diff);
  const matches = options.filter(({ item }) => fullName(item).toLowerCase().includes(search.trim().toLowerCase()));
  return <Dialog open title={'Choose ' + SLOTS[slot].name.toLowerCase()} className="kit-picker" onClose={onClose}
    actions={<>{current && <Button size="sm" className="mr-auto" onClick={() => onPick(null)}>Leave slot empty</Button>}
      <Button size="sm" onClick={onClose}>Back</Button></>}>
    <p className="kit-hint">Power changes are relative to this loadout. Your worn gear stays in place.</p>
    {options.length > 5 && <input type="search" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search equipment" placeholder="Search equipment" />}
    <div className="kit-options">
      {matches.map(({ item, diff }) => {
        const chosen = current?.id === item.id;
        return <button key={item.id} type="button" onClick={() => onPick(item)} aria-pressed={chosen}>
          <ItemTile item={item} label="" className="kit-art" />
          <span>
            <strong style={{ color: rarityColor(item.rarity) }}>{fullName(item)}</strong>
            <small>{rarityOf(item.rarity).name} · Lv. {item.level}{item.equipped && ' · Worn'}{item.imprint && ' · ' + ELEMENTS[item.imprint].name}</small>
            <small>{Object.entries(itemStats(item)).map(([k, v]) => STATS[k].name + ' ' + signed(k, v)).join(' · ')}</small>
            {!!item.cards.length && <small className="kit-cards">{socketLayout(item).installed}</small>}
          </span>
          <b className={tone(diff)}>{chosen ? 'Selected' : diff ? deltaText(diff) + ' power' : 'Same power'}</b>
        </button>;
      })}
      {!matches.length && <p className="kit-hint">{options.length ? 'No matching pieces.' : 'No wearable items for this slot. Check your level, job and market listings.'}</p>}
    </div>
  </Dialog>;
}

export default function LoadoutGear({ hero, pool, pieces, onChange }) {
  const [slot, pick] = useState(null);
  const [stats, showStats] = useState(false);
  const rows = compareLoadout(hero, pieces);
  const worn = pool.filter(i => i.equipped);
  const same = pieces.length === worn.length && pieces.every(i => i.equipped);
  return <div className={'kit-main' + (stats ? ' is-stats' : '')}>
    <button type="button" className="kit-switch" aria-pressed={stats} onClick={() => showStats(!stats)}>
      <span>{stats ? '‹ Back to equipment' : 'Compare stats ›'}</span>
      <span>Power {number(rows[0].worn)} → <b>{number(rows[0].value)}</b></span>
    </button>
    <section>
      <div className="kit-row">
        <h3>Equipment <small>{pieces.length} / {SLOT_IDS.length}</small></h3>
        <button type="button" disabled={same || !worn.length} className="kit-copy" onClick={() => onChange(worn)}>Copy worn gear</button>
      </div>
      <div className="kit-slots">
        {SLOT_IDS.map(id => {
          const item = pieces.find(i => i.slot === id);
          const label = SLOTS[id].name;
          return <button key={id} type="button" onClick={() => pick(id)} aria-haspopup="dialog"
            aria-label={label + ', ' + (item ? fullName(item) : 'empty') + ', choose item'} className={item && !item.equipped ? 'is-different' : ''}>
            {item ? <ItemTile item={item} label="" className="kit-art" /> : <span className="kit-empty"><ItemIcon slot={id} /></span>}
            <span><small>{label}</small><b style={item ? { color: rarityColor(item.rarity) } : undefined}>{item ? fullName(item) : 'Choose item'}</b></span>
            <span aria-hidden="true">{item ? '›' : '+'}</span>
          </button>;
        })}
      </div>
      <p className="kit-hint"><Glyph id="vit" />{same ? 'Matches your worn gear. Choose a slot to try a different item.' : 'Only the pieces shown here will equip. Cards stay with their items.'}</p>
    </section>
    <Comparison rows={rows} />
    {slot && <PiecePicker hero={hero} pool={pool} pieces={pieces} slot={slot} onClose={() => pick(null)}
      onPick={item => { onChange(changePiece(pieces, slot, item)); pick(null); }} />}
  </div>;
}
