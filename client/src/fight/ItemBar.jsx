import { useEffect, useRef, useState } from 'react';
import { ELEMENTS, IMBUEMENTS, ITEM_KEYS, ITEM_TEMPLATES, propertyRate } from '@ascension/shared';
import { ArrowIcon, arrowName, KeyIcon } from '../components/BattleItems.jsx';
import { net } from '../net/socket.js';
import './item-bar.css';

const count = n => n >= 10000 ? Math.floor(n / 1000) + 'k' : n;
const gearList = k => k.gear?.map(i => ITEM_TEMPLATES[i.templateId].name).join(', ');

export default function ItemBar({ game, bar, idle, compact, touch, boss }) {
  const [open, toggle] = useState(false);
  const [now, tick] = useState(net.now);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!ref.current?.contains(e.target)) toggle(false); };
    const escape = e => {
      if (e.code === 'Escape') { toggle(false); e.stopPropagation(); }
    };
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('keydown', escape, true);
    return () => {
      window.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('keydown', escape, true);
    };
  }, [open]);
  useEffect(() => { toggle(false); }, [bar.active, bar.quiver]);
  const until = Math.max(bar.gearReady, bar.quiverReady);
  useEffect(() => {
    if (!until) return;
    tick(net.now());
    const timer = setInterval(() => {
      const time = net.now();
      tick(time);
      if (time >= until) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, [until]);
  const archer = game.me.classId === 'archer';
  const active = bar.keys[bar.active];
  const hasGear = bar.keys.some(k => k?.gear || k?.missing);
  const element = bar.quiver;
  const ammo = element ? bar.arrows[element] : '∞';
  const rate = id => boss ? ' · ' + propertyRate(boss, id || bar.imprint || 'blade') + '%' : '';
  const slots = !touch && ITEM_KEYS.map((key, i) => {
    const k = bar.keys[i];
    const arrow = typeof k === 'string';
    const on = arrow ? k === element : bar.active === i;
    const left = (arrow ? bar.quiverReady : bar.gearReady) - now;
    const label = !k ? 'Empty · Assign in Hero › Equipment › Battle loadouts'
      : arrow ? arrowName(k) + ' ×' + (bar.arrows[k] ?? 0) + rate(k) + (on ? ' · Press again for normal arrows' : '')
      : k.name + (k.missing ? ' · Unavailable' : ' · ' + gearList(k) + (on ? ' · Press again for starting gear' : ''));
    return <button key={key} type="button" className="battle-key" aria-label={key + ' · ' + label} aria-pressed={on} title={label}
      disabled={idle || !k || k.missing || (arrow && !bar.arrows[k]) || left > 0}
      onClick={e => { e.currentTarget.blur(); game.press('item' + i, e.timeStamp); toggle(false); }}>
      <KeyIcon entry={k} />
      {arrow && left <= 0 && <small>{count(bar.arrows[k] ?? 0)}</small>}
      {k && left > 0 && <strong>{left.toFixed(1)}</strong>}
      {!compact && <kbd>{key}</kbd>}
    </button>;
  });
  return <div className={'battle-strip' + (compact ? ' is-pocket' : '')} ref={ref} data-support="" role="group" aria-label="Battle items">
    <button type="button" className="battle-toggle" title="Battle loadouts"
      aria-label={['Battle loadouts', active?.name, archer && arrowName(element), archer && count(ammo)].filter(Boolean).join(', ')} disabled={idle} aria-expanded={open} onClick={e => { e.currentTarget.blur(); toggle(!open); }}>
      {archer && <ArrowIcon id={element} />}
      {touch ? (archer ? <em>{count(ammo)}</em> : <>
        <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
          <path d="m8 3-6 3 2 6 3-1-1 10h12l-1-10 3 1 2-6-6-3-4 5Z" />
          <path d="m7 15 5 2 5-2m-5-7v9" />
        </svg>
        {active && <em>{Number(bar.active)+1}</em>}
      </>) : <>
        <span>{archer ? (ELEMENTS[element]?.name ?? 'Normal') + ' · ' + ammo : 'Loadouts'}{active && <small>{active.name}</small>}</span>
        <b aria-hidden="true">{open ? '⌄' : '⌃'}</b>
      </>}
    </button>
    {!compact && slots}
    {open && <div className="battle-menu">
      {touch ? <div className="battle-current"><strong>{active?.name ?? (hasGear ? 'Starting gear' : 'Quiver')}</strong>
        <button type="button" aria-label="Close battle loadouts" onClick={() => toggle(false)}>×</button>
      </div> : compact && <div className="battle-touch">{slots}</div>}
      {hasGear && <>
        <div className="battle-heading">Equipment <small>{now < bar.gearReady ? (bar.gearReady - now).toFixed(1) + 's' : 'Switch between attacks'}</small></div>
        {bar.keys.map((k, i) => k?.gear || k?.missing ? <button key={i} type="button" className="battle-set"
          title={gearList(k)} aria-pressed={bar.active === i}
          disabled={idle || k.missing || now < bar.gearReady} onClick={e => { game.press('item' + i, e.timeStamp); toggle(false); }}>
          {!touch && <kbd>{ITEM_KEYS[i]}</kbd>}<KeyIcon entry={k} />
          <span>{k.name}<small>{k.missing ? 'Missing equipment' : bar.active === i ? 'Active · Tap to restore starting gear' : k.gear.length + ' pieces · Tap to equip'}</small></span>
        </button> : null)}
      </>}
      {archer && <><div className="battle-heading">Arrows <small>{boss ? 'Damage against boss' : 'Select a quiver'}</small></div>
        <div className="battle-ammo">
        {[null, ...IMBUEMENTS.filter(id => bar.arrows[id])].map(id => <button key={id || 'normal'} type="button"
          aria-pressed={id === element} disabled={idle || now < bar.quiverReady}
          onClick={e => { e.currentTarget.blur(); net.send({ t: 'quiver', element: id }); toggle(false); }}>
          <ArrowIcon id={id} /><span>{ELEMENTS[id]?.name ?? 'Normal'}{rate(id)}<small>{id ? bar.arrows[id] : '∞'} arrows</small></span>
        </button>)}
      </div></>}
      {!touch && <p>Edit keys 5–0 in Hero › Equipment › Battle loadouts.</p>}
    </div>}
  </div>;
}
