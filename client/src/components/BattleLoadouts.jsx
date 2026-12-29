import { useState } from 'react';
import { ELEMENTS, EQUIPMENT_SWAP, IMBUEMENTS, ITEM_KEYS, PROPERTIES, QUIVER_SWAP, propertyName } from '@ascension/shared';
import { eligibleGear } from '../lib/loadouts.js';
import { useChange } from '../lib/me.js';
import { number } from '../lib/format.js';
import { Button, Dialog } from './ui.jsx';
import { Glyph } from './icons.jsx';
import { Nameplate } from './Nameplate.jsx';
import { ArrowIcon, KeyIcon, arrowName } from './BattleItems.jsx';
import LoadoutGear from './LoadoutGear.jsx';
import './loadouts.css';

const shortcutName = k => typeof k === 'string' ? arrowName(k) : k?.name ?? 'Empty';
const isArrow = k => typeof k === 'string';

function Shortcuts({ hero, index, onSelect, busy }) {
  return <div className="kit-keys" role="group" aria-label="Battle shortcuts">
    {ITEM_KEYS.map((key, i) => {
      const k = hero.itemKeys[i];
      const name = shortcutName(k);
      const info = !k ? 'New slot' : k.missing ? 'Unavailable' : isArrow(k) ? number(hero.arrows[k] || 0) + ' left' : k.ids.length + ' pieces';
      return <button type="button" key={key} disabled={busy} aria-pressed={i === index} onClick={() => onSelect(i)}
        aria-label={'Key ' + key + ', ' + name + ', ' + info} title={name + ' · ' + info}>
        <kbd>{key}</kbd>
        <span className="kit-key-art"><KeyIcon entry={k} gear={hero.items.filter(it => k?.ids?.includes(it.id))} /></span>
        <span><b>{isArrow(k) ? ELEMENTS[k].name : name}</b><small>{info}</small></span>
      </button>;
    })}
  </div>;
}

function Quiver({ hero, selected, onPick }) {
  const equip = useChange('/inventory/quiver');
  const loaded = hero.quiver === selected;
  return <section className="kit-quiver">
    <div className="kit-row"><h3>Elemental arrows</h3><span>Start with <b>{arrowName(hero.quiver)}</b></span></div>
    <div className="kit-elements">
      {IMBUEMENTS.map(id => <button key={id} type="button" aria-pressed={id === selected}
        onClick={() => onPick(id)} disabled={!hero.arrows[id]}>
        <ArrowIcon id={id} /><span>{ELEMENTS[id].name}<small>{number(hero.arrows[id] || 0)} held</small></span>
      </button>)}
    </div>
    <div className="kit-row">
      <p className="kit-hint">{selected ? 'Strong against ' + Object.keys(PROPERTIES).filter(p => PROPERTIES[p][selected] > 0).map(propertyName).join(', ') : 'Buy elemental arrows at the Forge to assign them here.'}</p>
      {(selected || hero.quiver) && <Button size="sm" busy={equip.isPending}
        onClick={() => equip.mutate({ element: loaded || !selected ? null : selected })}>
        {loaded || !selected ? 'Start with normal' : 'Start with ' + ELEMENTS[selected].name}
      </Button>}
    </div>
  </section>;
}

function Editor({ hero, onClose }) {
  const keys = hero.itemKeys;
  const [index, select] = useState(() => Math.max(0, keys.findIndex(k => !isArrow(k))));
  const [draft, edit] = useState(null);
  const [notice, tell] = useState('');
  const [prompt, ask] = useState(null);
  const change = useChange('/inventory/item-key', {
    onDone: (_, input) => {
      edit(null);
      tell(input.key ? 'Saved to key ' + ITEM_KEYS[input.index] : 'Shortcut cleared');
    },
    onFail: err => { tell(err.message); return true; },
  });
  const pool = eligibleGear(hero);
  const current = keys[index];
  const key = ITEM_KEYS[index];
  const defaults = {
    name: current?.name ?? '', mode: isArrow(current) ? 'arrow' : 'gear',
    ids: current?.ids ?? pool.filter(i => i.equipped).map(i => i.id),
    element: isArrow(current) ? current : hero.quiver ?? IMBUEMENTS.find(id => hero.arrows?.[id]),
  };
  const set = draft ?? defaults;
  const pieces = pool.filter(i => set.ids.includes(i.id));
  const arrows = set.mode === 'arrow';
  const busy = change.isPending;
  const dirty = draft && (arrows
    ? !!set.element && set.element !== current
    : set.name !== defaults.name || pieces.length !== defaults.ids.length || pieces.some(i => !defaults.ids.includes(i.id)));
  const oldKey = arrows ? keys.indexOf(set.element) : -1;
  const update = values => { tell(''); edit({ ...set, ...values }); };
  const go = i => {
    if (busy || i === index) return;
    const leave = () => { edit(null); tell(''); if (i === null) onClose(); else select(i); };
    if (!dirty) leave();
    else ask({ title: 'Discard unsaved changes?', text: 'Your edits to key ' + key + ' have not been saved.', action: 'Discard changes', run: leave });
  };
  const clear = () => ask({
    title: 'Clear key ' + key + '?', action: 'Clear shortcut',
    text: 'Remove ' + shortcutName(current) + ' from this key. You keep the items in your bag.',
    run: () => change.mutate({ index, key: null }),
  });
  const save = () => {
    const submit = () => change.mutate(arrows ? { index, key: set.element } : {
      index, key: 'outfit', itemIds: pieces.map(i => i.id), name: set.name.trim() || 'Set ' + (index + 1),
    });
    if (current && (arrows || isArrow(current))) {
      ask({ title: 'Replace ' + shortcutName(current) + '?', action: 'Replace shortcut', run: submit,
        text: arrows && oldKey >= 0 ? 'The two shortcuts will trade places.' : 'This will overwrite key ' + key + '. Your inventory stays the same.' });
    } else submit();
  };
  const canSave = arrows ? hero.arrows[set.element] && oldKey !== index : pieces.length > 0;
  const exchange = oldKey >= 0 && oldKey !== index;
  const warning = exchange ? 'Moves from key ' + ITEM_KEYS[oldKey] + (current ? ' and swaps the two shortcuts.' : '.')
    : !arrows && pieces.length < set.ids.length ? 'Unavailable gear was left out. Review the empty slots before saving.'
    : '';
  return <>
    <Dialog open={!prompt} title="Battle loadouts" Heading={Nameplate} className="kit-editor" onClose={() => go(null)}
      actions={<>
        <div className="kit-tips">
          <div role="status" className={change.isError ? 'is-down' : ''}>{notice || warning ||
            (arrows ? 'Press ' + key + ' again for normal arrows.' : 'Press ' + key + ' again to restore starting gear.')}</div>
          <small>{arrows ? QUIVER_SWAP + 's arrow cooldown' : EQUIPMENT_SWAP + 's gear cooldown · Swap between attacks'}</small>
        </div>
        {current && <button type="button" className="kit-clear" onClick={clear} disabled={busy}>Clear key</button>}
        <Button size="sm" onClick={() => go(null)} disabled={busy}>Done</Button>
        <Button variant="primary" size="sm" onClick={save} busy={busy} disabled={!canSave}>
          {arrows ? 'Assign arrows' : 'Save loadout'} · {key}
        </Button>
      </>}>
      <p className="kit-intro">Choose a key, pick your items and save. Switch in battle with keys 5–0.</p>
      <Shortcuts hero={hero} index={index} onSelect={go} busy={busy} />
      <fieldset disabled={busy} className="kit-work">
        <div className="kit-tools">
          <div className="kit-mode">
            {hero.classId === 'archer' && <>
              <button type="button" aria-pressed={!arrows} onClick={() => arrows && update({ mode: 'gear' })}><Glyph id="vit" />Gear set</button>
              <button type="button" aria-pressed={arrows} onClick={() => !arrows && update({ mode: 'arrow' })}><Glyph id="dex" />Arrows</button>
            </>}
          </div>
          {!arrows && <label>Set name<input value={set.name} maxLength={18} placeholder={'Set ' + (index + 1)} onChange={e => update({ name: e.target.value })} /></label>}
          <span className="kit-state">{dirty ? 'Unsaved' : current ? 'Key ' + key : 'New preset'}</span>
        </div>
        {arrows ? <Quiver hero={hero} selected={set.element} onPick={element => update({ element })} />
          : <LoadoutGear key={index} hero={hero} pool={pool} pieces={pieces} onChange={items => update({ ids: items.map(i => i.id) })} />}
      </fieldset>
    </Dialog>
    {prompt && <Dialog open title={prompt.title} onClose={() => ask(null)} actions={<>
      <Button size="sm" onClick={() => ask(null)}>Keep editing</Button>
      <Button size="sm" variant="danger" onClick={() => { ask(null); prompt.run(); }}>{prompt.action}</Button>
    </>}><p>{prompt.text}</p></Dialog>}
  </>;
}

export default function BattleLoadouts({ c }) {
  const [open, show] = useState(false);
  return <>
    <button type="button" className="armory-open" aria-haspopup="dialog" onClick={() => show(true)}>
      <Glyph id="vit" className="size-7" />
      <span>Battle loadouts<small>Keys 5–0 · {c.classId === 'archer' ? 'Gear & arrows' : 'Equipment sets'}</small></span>
      <span className="ml-auto">{c.itemKeys.filter(Boolean).length} / {ITEM_KEYS.length} <span aria-hidden="true">›</span></span>
    </button>
    {open && <Editor key={c.id} hero={c} onClose={() => show(false)} />}
  </>;
}
