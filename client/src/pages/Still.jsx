import { useState } from 'react';
import { POTIONS, POTION_IDS, POTIONS_PER_RUN, POTION_GAP, draughtPrice } from '@ascension/shared';
import { ThingIcon } from '../components/Things.jsx';
import { Button, Money, Slab, toast } from '../components/ui.jsx';
import { number } from '../lib/format.js';
import { useTitle } from '../lib/hooks.js';
import { useChange, useMe } from '../lib/me.js';

const MOST = 20;
const GLOW = { health: '#7d2946', mana: '#254f8f', fullMana: '#6738b3' };

function Draught({ id, c, change }) {
  const [n, setN] = useState(1);
  const { name, hpPct, manaPct } = POTIONS[id];
  const total = draughtPrice(id, c.progress) * n;
  const share = hpPct ?? manaPct;
  const resource = hpPct ? 'HP' : 'MP';
  const amount = number((hpPct ? c.stats.hp : c.stats.mana) * share);
  return (
    <Slab as="li" data-potion={id} className="potion-card @container flex min-w-0 flex-col p-4 sm:p-6">
      <div className="potion-info flex items-center gap-3 sm:flex-col sm:text-center">
        <div className="potion-orbit grid shrink-0 place-items-center bg-[radial-gradient(circle,var(--glow),transparent_68%)] sm:size-[clamp(7rem,21dvh,12rem)]" style={{ '--glow': GLOW[id] }}><ThingIcon id={id} art eager className="size-20 @min-[18rem]:size-28 sm:size-[92%]" /></div>
        <div>
          <h2 className="text-2xl lg:text-3xl"><span className="potion-name">{name}</span><span className="potion-short">{name.replace(' draught', '')}</span></h2>
          <p className="mt-1.5"><strong className="text-[var(--liquid)]">{share * 100}% {resource}</strong><span className="potion-amount"> · Restores {amount} {resource}</span></p>
          <p className="potion-held">In bag <strong>{number(c.potions[id] ?? 0)}</strong></p>
        </div>
      </div>
      <div className="potion-buy mt-auto flex flex-wrap items-center justify-center gap-3 pt-4 sm:pt-6">
        <div className="flex items-center" role="group" aria-label={`Quantity of ${name}`}>
          <Button className="w-12 px-0" aria-label="One fewer" disabled={n <= 1} onClick={() => setN(n - 1)}>−</Button>
          <output className="w-11 text-center text-lg font-bold">{n}</output>
          <Button className="w-12 px-0" aria-label="One more" disabled={n >= MOST} onClick={() => setN(n + 1)}>+</Button>
        </div>
        <Button variant="primary" className="min-w-32 flex-1 px-3" disabled={c.gold < total} busy={change.isPending && change.variables.id === id} onClick={() => change.mutate({ id, quantity: n }, { onSuccess: () => setN(1) })}>
          Buy for <Money amount={total} short={c.gold < total} />
        </Button>
      </div>
    </Slab>
  );
}

/** Where draughts are made: the one thing the town itself still sells, because a fight needs them. */
export default function Still() {
  useTitle('The Still');
  const c = useMe().data.character;
  const change = useChange('/still/buy', { onDone: (_o, { id, quantity }) => toast(`Bought ${quantity === 1 ? 'a' : quantity} ${POTIONS[id].name}${quantity === 1 ? '' : 's'}`, 'good') });
  return (
    <div className="potion-shop mx-auto w-full px-4 py-5 lg:py-6">
      <h1 className="room-heading text-4xl sm:text-5xl">The Still</h1>
      <p className="mt-3 mb-6 text-bone-dim">Bring up to {POTIONS_PER_RUN} of each per run. HP and MP have separate {POTION_GAP}s cooldowns. Both mana bottles share the MP timer. <span className="potion-policy">You keep unused bottles. Prices rise as you climb.</span></p>
      <ul className="grid gap-4 sm:grid-cols-3">{POTION_IDS.map((id) => <Draught key={id} id={id} c={c} change={change} />)}</ul>
    </div>
  );
}
