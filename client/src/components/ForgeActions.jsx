import { useState } from 'react';
import { MATERIALS, MAX_WEAPON_SOCKETS, cardCapacity, socketCost } from '@ascension/shared';
import { useChange } from '../lib/me.js';
import { listOf, number } from '../lib/format.js';
import { sfx, unlockSound } from '../fight/sound.js';
import { Button, Dialog, toast } from './ui.jsx';
import { ItemTile, fullName } from './ItemCard.jsx';
import { ThingIcon } from './Things.jsx';

export function Need({ id, name, need, have }) {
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

/** What the hero has too little of for the next try, in words, and where to get it. */
export function shortOf(c, { gold, materials }) {
  const needs = Object.entries(materials).filter(([id, n]) => (c.materials[id] ?? 0) < n);
  const missing = needs.map(([id, n]) => {
    const deficit = n - (c.materials[id] ?? 0);
    const plural = deficit > 1 && id !== 'resin' ? 's' : '';
    return `${number(deficit)} ${MATERIALS[id].name}${plural}`;
  });
  if (c.gold < gold) missing.unshift(number(gold - c.gold) + ' gold');
  if (!missing.length) return null;
  const hint = needs.length ? needs.map(([id]) => MATERIALS[id].source).join(' ') : 'Clear floors or sell spare gear.';
  return `Missing ${listOf(missing)}. ${hint}`;
}

export function SocketUpgrade({ item, c, busy, variant = 'primary', onNotice, children }) {
  const [open, setOpen] = useState(false);
  const capacity = cardCapacity(item);
  const cost = socketCost(item);
  const short = cost && shortOf(c, cost);
  const add = useChange('/inventory/socket', {
    onDone: () => {
      setOpen(false);
      sfx.forge('up');
      if (onNotice) onNotice('Socket ' + (capacity + 1) + ' unlocked');
      else toast('Socket opened on ' + fullName(item), 'good');
    },
  });
  if (!cost) return null;
  return (
    <>
      {children ? <button type="button" className="locked" aria-label="+ Add socket" aria-haspopup="dialog" disabled={busy}
        onClick={() => setOpen(true)}>{children}</button> :
        <Button size="sm" variant={variant} disabled={busy} onClick={() => setOpen(true)} aria-haspopup="dialog">+ Add socket</Button>}
      <Dialog open={open} onClose={() => setOpen(false)} title="Add a weapon socket" className="w-[92vw] sm:max-w-md!"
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
        <p className="mt-3 text-sm text-bone-dim">Insert cards for free at the Forge or in Hero → Cards. A weapon holds at most two copies of the same card.</p>
      </Dialog>
    </>
  );
}
