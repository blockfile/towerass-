import { useState } from 'react';
import {
  ARROW_BUNDLE, ARROW_PRICE, CHARACTER_LIMIT, ELEMENTS, IMBUEMENTS, ITEM_TEMPLATES,
  MAX_ARROWS, PROPERTIES, SUPERIOR, propertyName,
} from '@ascension/shared';
import { useChange, useMe } from '../lib/me.js';
import { useSelectHero } from '../lib/useSelectHero.js';
import { number } from '../lib/format.js';
import { Button, Dialog, Money, toast } from './ui.jsx';
import { ElementIcon, ItemIcon } from './icons.jsx';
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

export function ArrowShop({ onClose }) {
  const { data } = useMe();
  const c = data.character;
  const canBuy = c.classId === 'archer';
  const archer = data.characters.find(h => h.classId === 'archer');
  const switchHero = useSelectHero();
  const [id, select] = useState('fire');
  const [bundles, quantity] = useState(1);
  const owned = c.arrows?.[id] ?? 0;
  const cost = ARROW_PRICE * bundles;
  const full = owned + bundles * ARROW_BUNDLE > MAX_ARROWS;
  const buy = useChange('/forge/arrows', { onDone: (_, input) =>
    toast('Bought ' + number(input.bundles * ARROW_BUNDLE) + ' ' + arrowName(input.element), 'good') });
  const equip = useChange('/inventory/quiver');
  const strong = Object.keys(PROPERTIES).filter(p => PROPERTIES[p][id] > 0);
  return <Dialog open title="Elemental arrows" onClose={onClose} actions={<>
    <Button onClick={onClose} size="sm" disabled={switchHero.isPending}>Back</Button>
    {canBuy ? (
      <Button onClick={() => buy.mutate({ element: id, bundles })} disabled={full || cost > c.gold || equip.isPending}
        busy={buy.isPending} variant="primary">Buy {number(bundles * ARROW_BUNDLE)} · {cost} gold</Button>
    ) : archer ? (
      <Button variant="primary" busy={switchHero.isPending} onClick={() => switchHero.mutate(archer.id)}>Switch to {archer.name}</Button>
    ) : data.characters.length < CHARACTER_LIMIT && (
      <Button variant="primary" to="/create" state={{ classId: 'archer' }}>Create an Archer</Button>
    )}
  </>}>
    <div className="armory">
      {!canBuy && <div className="quiver-advice">
        <ArrowIcon id={id} />
        <div><b>Archers only</b>
          <p>{archer ? <>Switch to <strong>{archer.name}</strong> ({SUPERIOR[archer.job]?.name ?? 'Archer'}) to buy and equip arrows using their gold.</>
            : 'Only an Archer, Sharpshooter or Ranger can buy and equip these arrows.'}</p>
        </div>
      </div>}
      <div className="armory-row">
        {canBuy ? <span><b className="text-gold">{c.name}</b> · {arrowName(c.quiver)} equipped</span>
          : <span>{ARROW_BUNDLE} arrows · {ARROW_PRICE} gold</span>}
        {canBuy && <Money amount={c.gold} />}
      </div>
      <div className="ammo-grid">
        {IMBUEMENTS.map(el => <button key={el} type="button" aria-pressed={el === id} onClick={() => select(el)}>
          <ArrowIcon id={el} /><span>{ELEMENTS[el].name}{canBuy && <small>{number(c.arrows[el] ?? 0)} held</small>}</span>
        </button>)}
      </div>
      <div className="armory-row">
        <div><b className="text-gold">{arrowName(id)}</b><small>Strong against {strong.map(propertyName).join(', ')}</small></div>
        {canBuy && <Button size="sm" disabled={!owned || buy.isPending} busy={equip.isPending}
          onClick={() => equip.mutate({ element: c.quiver === id ? null : id })}>{c.quiver === id ? 'Use normal' : 'Equip'}</Button>}
      </div>
      {canBuy && <div className="armory-row"><span>Bundles<small>{ARROW_BUNDLE} arrows · {ARROW_PRICE} gold each</small></span>
        <div className="flex items-center gap-3">
          <Button size="sm" aria-label="Fewer bundles" disabled={bundles === 1} onClick={() => quantity(bundles - 1)}>−</Button>
          <b>{bundles}</b>
          <Button size="sm" aria-label="More bundles" disabled={bundles === 20} onClick={() => quantity(bundles + 1)}>+</Button>
        </div>
      </div>}
      <p>Each shot or rain wave uses one arrow. Elemental arrows override your bow enchantment. Normal arrows are unlimited and use the bow’s element.</p>
      {canBuy && <p>{full ? 'Your quiver is full.' : cost > c.gold ? 'Not enough gold.' : 'New types fill empty shortcuts. Change keys in Hero › Equipment › Battle loadouts.'}</p>}
    </div>
  </Dialog>;
}

export function ArrowStoreButton({ disabled }) {
  const [open, show] = useState(false);
  return <><Button disabled={disabled} onClick={() => show(true)} size="sm"><ArrowIcon id="fire" />Buy arrows</Button>
    {open && <ArrowShop onClose={() => show(false)} />}</>;
}
