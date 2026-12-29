import { useState } from 'react';
import {
  ARROW_BUNDLE, ARROW_PRICE, ELEMENTS, EQUIPMENT_SWAP, IMBUEMENTS, ITEM_KEYS, ITEM_TEMPLATES,
  MAX_ARROWS, PROPERTIES, QUIVER_SWAP, propertyName,
} from '@ascension/shared';
import { useChange, useMe } from '../lib/me.js';
import { number } from '../lib/format.js';
import { Button, Dialog, Money, toast } from './ui.jsx';
import { ElementIcon, ItemIcon } from './icons.jsx';
import { ItemTile } from './ItemCard.jsx';
import './battle-items.css';

export const arrowName = id => (ELEMENTS[id]?.name ?? 'Normal') + ' arrows';

export function ArrowIcon({ id }) {
  return (
    <span className="arrow-emblem" style={{ '--tint': ELEMENTS[id]?.color ?? '#e0ccb1' }}>
      <svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
        <path d="M4 30l9-10 1 6 6 1-10 9-6-1Z" />
        <path d="M4 36 30 10" stroke="#ffe5b8" strokeWidth="2.4"/>
        <path d="m20 10 17-7-7 17-2-8Z" stroke="#fff3d8" strokeWidth="1.3"/>
        <path d="M37 3 28 12l2 8Z" fill="#040d24" opacity=".32"/>
      </svg>
      {id && <ElementIcon id={id} className="arrow-sigil" />}
    </span>
  );
}

export function KeyIcon({ entry, gear }) {
  if (!entry) return <span className="text-bone-dim">+</span>;
  if (typeof entry === 'string') return <ArrowIcon id={entry} />;
  const pieces = entry.gear ?? gear;
  const item = pieces?.find(i => ITEM_TEMPLATES[i.templateId]?.slot === 'weapon') ?? pieces?.[0];
  return !item || entry.missing ? '!' : <ItemIcon item={item} art className="size-full" />;
}

const stock = c => IMBUEMENTS.filter(id => c.arrows?.[id] > 0);
export function ArrowShop({ onClose }) {
  const { data } = useMe();
  const c = data.character;
  const [id, select] = useState('fire');
  const [bundles, quantity] = useState(1);
  const owned = c.arrows[id] ?? 0;
  const cost = ARROW_PRICE * bundles;
  const full = owned + bundles * ARROW_BUNDLE > MAX_ARROWS;
  const buy = useChange('/forge/arrows', { onDone: (_, input) =>
    toast('Bought ' + number(input.bundles * ARROW_BUNDLE) + ' ' + arrowName(input.element), 'good') });
  const equip = useChange('/inventory/quiver');
  const strong = Object.keys(PROPERTIES).filter(p => PROPERTIES[p][id] > 0);
  return <Dialog open title="Elemental arrows" onClose={onClose} actions={<>
    <Button onClick={onClose} size="sm">Back</Button>
    <Button onClick={() => buy.mutate({ element: id, bundles })} disabled={full || cost > c.gold || equip.isPending}
      busy={buy.isPending} variant="primary">Buy {number(bundles * ARROW_BUNDLE)} · {cost} gold</Button>
  </>}>
    <div className="armory">
      <div className="armory-row"><span>One bundle · {ARROW_BUNDLE} arrows</span><Money amount={c.gold} /></div>
      <div className="ammo-grid">
        {IMBUEMENTS.map(el => <button key={el} type="button" aria-pressed={el === id} onClick={() => select(el)}>
          <ArrowIcon id={el} /><span>{ELEMENTS[el].name}<small>{number(c.arrows[el] ?? 0)} held</small></span>
        </button>)}
      </div>
      <div className="armory-row">
        <div><b className="text-gold">{arrowName(id)}</b><small>Strong against {strong.map(propertyName).join(', ')}</small></div>
        <Button size="sm" disabled={!owned || buy.isPending} busy={equip.isPending}
          onClick={() => equip.mutate({ element: c.quiver === id ? null : id })}>{c.quiver === id ? 'Use normal' : 'Equip'}</Button>
      </div>
      <div className="armory-row"><span>Bundles · {ARROW_PRICE} gold each</span>
        <div className="flex items-center gap-3">
          <Button size="sm" aria-label="Fewer bundles" disabled={bundles === 1} onClick={() => quantity(bundles - 1)}>−</Button>
          <b>{bundles}</b>
          <Button size="sm" aria-label="More bundles" disabled={bundles === 20} onClick={() => quantity(bundles + 1)}>+</Button>
        </div>
      </div>
      <p>Each shot or rain wave uses one arrow. Elemental arrows override your bow enchantment. Normal arrows are unlimited and use the bow’s element.</p>
      <p>{full ? 'Your quiver is full.' : cost > c.gold ? 'Not enough gold.' : 'New types fill empty shortcuts. Change keys in Hero › Equipment › Battle items.'}</p>
    </div>
  </Dialog>;
}

export function ArrowStoreButton() {
  const [open, show] = useState(false);
  return <><Button onClick={() => show(true)} size="sm"><ArrowIcon id="fire" />Buy arrows</Button>
    {open && <ArrowShop onClose={() => show(false)} />}</>;
}

function Pieces({ items }) {
  return <div className="armory-pieces">
    {items.map(i => <ItemTile key={i.id} item={i} className="size-11" />)}
  </div>;
}

function Editor({ c, onClose }) {
  const [index, setIndex] = useState(0);
  const [name, rename] = useState('');
  const change = useChange('/inventory/item-key', { onDone: () => { rename(''); toast('Battle items saved', 'good'); } });
  const equip = useChange('/inventory/quiver');
  const worn = c.items.filter(i => i.equipped);
  const keys = c.itemKeys;
  const current = keys[index];
  const pieces = k => c.items.filter(i => k?.ids?.includes(i.id));
  const archer = c.classId === 'archer';
  const pin = key => change.mutate({ index, key, ...(key === 'outfit' && { name: name.trim() || current?.name || 'Set ' + (index + 1) }) });
  return <Dialog open title="Battle items" onClose={onClose} actions={<Button onClick={onClose}>Done</Button>}>
    <div className="armory">
      <div className="armory-row"><b>Choose a shortcut</b><span>Keys 5 – 0</span></div>
      <div className="armory-keys">
        {ITEM_KEYS.map((key, i) => <button type="button" key={key} aria-pressed={i === index} disabled={change.isPending}
          aria-label={'Key ' + key + ', ' + (keys[i]?.name || (keys[i] ? arrowName(keys[i]) : 'Empty'))}
          onClick={() => { setIndex(i); rename(''); }}>
          <KeyIcon entry={keys[i]} gear={pieces(keys[i])} /><kbd>{key}</kbd>
        </button>)}
      </div>
      <div className="armory-row">
        <b className="text-gold">{ITEM_KEYS[index]} · {current?.name ?? (current ? arrowName(current) : 'Empty')}</b>
        {current && <Button size="sm" disabled={change.isPending} onClick={() => pin(null)}>Clear slot</Button>}
      </div>
      {current?.missing ? <p className="text-blood">Unavailable. A saved item is missing, listed or cannot be worn.</p>
        : current?.ids && <Pieces items={pieces(current)} />}
      {archer && <>
        <div className="armory-row"><b>Quiver</b><span>{arrowName(c.quiver)} · {c.quiver ? number(c.arrows[c.quiver]) : '∞'}</span></div>
        <div className="flex flex-wrap gap-1">
          {[null, ...stock(c)].map(id => <button type="button" key={id ?? 'normal'} aria-pressed={c.quiver === id}
            className="armory-arrow" disabled={equip.isPending} onClick={() => equip.mutate({ element: id })}>
            <ArrowIcon id={id} />{ELEMENTS[id]?.name ?? 'Normal'}
          </button>)}
        </div>
        {c.quiver ? <Button size="sm" onClick={() => pin(c.quiver)} disabled={current === c.quiver || change.isPending}>
          Assign {arrowName(c.quiver)} to {ITEM_KEYS[index]}</Button>
          : <p>Choose an element to assign it here. Buy bundles at the Forge. Press an active arrow key again for normal arrows.</p>}
      </>}
      <div className="armory-row"><b>Currently equipped</b><span>{worn.length} pieces</span></div>
      <Pieces items={worn} />
      <div className="armory-row">
        <input aria-label="Equipment set name" placeholder={current?.name ?? 'Set ' + (index + 1)} value={name} maxLength={18} onChange={e => rename(e.target.value)} />
        <Button variant="primary" size="sm" busy={change.isPending} disabled={!worn.length} onClick={() => pin('outfit')}>{current ? 'Replace' : 'Save set to'} {ITEM_KEYS[index]}</Button>
      </div>
      <p>Save everything you’re wearing, including cards. In combat, press again to restore your starting gear. Sets share a {EQUIPMENT_SWAP}s cooldown{archer && ' and arrows share a ' + QUIVER_SWAP + 's cooldown'}. Swaps keep your HP and mana percentages.</p>
    </div>
  </Dialog>;
}

export default function BattleItems({ c }) {
  const [open, show] = useState(false);
  return <>
    <button type="button" className="armory-open" aria-haspopup="dialog" onClick={() => show(true)}>
      {c.classId === 'archer' && <ArrowIcon id={c.quiver} />}
      <span>Battle items<small>{c.classId === 'archer' ? arrowName(c.quiver) + ' · ' + (c.quiver ? number(c.arrows[c.quiver]) : '∞') : 'Equipment sets'}</small></span>
      <span className="ml-auto">{c.itemKeys.filter(Boolean).length} / {ITEM_KEYS.length} <span className="ml-2">›</span></span>
    </button>
    {open && <Editor c={c} onClose={() => show(false)} />}
  </>;
}
