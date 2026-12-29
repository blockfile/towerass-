import { useState } from 'react';
import { POTIONS, POTION_IDS, POTIONS_PER_RUN, draughtPrice } from '@ascension/shared';
import { ThingIcon } from '../components/Things.jsx';
import { Button, Money, Slab, toast } from '../components/ui.jsx';
import { number } from '../lib/format.js';
import { useTitle } from '../lib/hooks.js';
import { useChange, useMe } from '../lib/me.js';

const MOST = 20;
const GLOW = { health: '#7d2946', mana: '#254f8f' };

function Draught({ id, c, change }) {
  const [n, setN] = useState(1);
  const { name, hpPct, manaPct } = POTIONS[id];
  const total = draughtPrice(id, c.progress) * n;
  const gives = hpPct ? `Gives back ${number(c.stats.hp * hpPct)} of your ${number(c.stats.hp)} HP` : `Gives back ${number(c.stats.mana * manaPct)} of your ${number(c.stats.mana)} mana`;
  return (
    <Slab as="li" data-potion={id} className="potion-card @container flex min-w-0 flex-col p-4 sm:p-6">
      <div className="flex items-center gap-3 sm:flex-col sm:text-center">
        <div className="potion-orbit grid shrink-0 place-items-center bg-[radial-gradient(circle,var(--glow),transparent_68%)] sm:size-[clamp(8rem,24dvh,14rem)]" style={{ '--glow': GLOW[id] }}><ThingIcon id={id} art eager className="size-20 @min-[18rem]:size-28 sm:size-[92%]" /></div>
        <div>
          <h2 className="text-3xl sm:text-4xl">{name}</h2>
          <p className="mt-1.5">{gives}</p>
          <p className="potion-held">In bag <strong>{number(c.potions[id] ?? 0)}</strong></p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-7">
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
  const change = useChange('/still/buy', { onDone: (_o, { id, quantity }) => toast(`Bought ${quantity === 1 ? 'a' : quantity} ${POTIONS[id].name.toLowerCase()}${quantity === 1 ? '' : 's'}`, 'good') });
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-5 lg:py-6">
      <h1 className="room-heading text-4xl sm:text-5xl">The Still</h1>
      <p className="mt-3 mb-6 max-w-2xl text-bone-dim">Bring up to {POTIONS_PER_RUN} of each draught per run. Unused bottles return to your bag. Prices rise with every floor you clear.</p>
      <ul className="grid gap-4 sm:grid-cols-2">{POTION_IDS.map((id) => <Draught key={id} id={id} c={c} change={change} />)}</ul>
    </div>
  );
}
