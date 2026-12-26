import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MATERIALS, SKILLS, TOP_FLOOR, difficultyOf, expToNext, floorOf, isUnlocked, skillWords } from '@ascension/shared';
import { MaterialIcon, SkillIcon } from '../components/icons.jsx';
import { ItemDetail, ItemTile } from '../components/ItemCard.jsx';
import { Bar, Button, Dialog, Money, Slab } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { number } from '../lib/format.js';
import { useMe } from '../lib/me.js';
import { toast } from '../lib/toast.js';
import { floorForReaction } from '../lib/tower.js';
import { useParty } from '../net/socket.js';

const GRADE = { S: 'text-gold', A: 'text-verdigris', B: 'text-bone', C: 'text-bone-dim' };

const Fact = ({ name, children }) => (
  <div className="flex items-center justify-between gap-4 border-b border-dusk-700 py-1.5 last:border-0">
    <dt className="text-bone-dim">{name}</dt>
    <dd className="text-lg font-bold">{children}</dd>
  </div>
);

function Team({ team, allies, me }) {
  if (team.length < 2) return null;
  const names = new Map(allies.map((a) => [a.characterId, a]));
  const most = Math.max(1, ...team.map((h) => h.tally.damage + h.tally.healing));
  return (
    <Slab className="p-5">
      <h2 className="text-2xl">The party</h2>
      <ul className="mt-3 grid gap-3">
        {team.map((h) => {
          const who = names.get(h.characterId);
          return (
            <li key={h.characterId}>
              <div className="flex justify-between gap-3">
                <span className="truncate font-bold">{who?.name ?? 'Ally'}{h.characterId === me ? ' (you)' : ''}</span>
                <span className="text-bone-dim">{h.skill.reactionMs ? `${h.skill.reactionMs} ms, ` : ''}{h.skill.hits} {h.skill.hits === 1 ? 'hit' : 'hits'} taken</span>
              </div>
              <Bar value={h.tally.damage + h.tally.healing} max={most} tone="exp" label="Damage dealt and HP healed" className="mt-1 h-2" />
              <p className="mt-1 text-bone-dim">{number(h.tally.damage)} damage dealt{h.tally.healing > 0 && `, ${number(h.tally.healing)} HP healed`}</p>
            </li>
          );
        })}
      </ul>
    </Slab>
  );
}

function Learned({ points, opened }) {
  return (
    <Slab className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h2 className="text-2xl text-gold">{points === 1 ? 'One new skill point' : `${points} new skill points`}</h2>
        <Button to="/hero?tab=skills">{points === 1 ? 'Spend it' : 'Spend them'}</Button>
      </div>
      {opened.length > 0 && (
        <>
          <p className="mt-3 text-bone-dim">You can learn {opened.length === 1 ? 'this' : points === 1 ? 'one of these' : 'these'} now.</p>
          <ul className="mt-3 grid gap-x-8 gap-y-4 md:grid-cols-2">
            {opened.map((id) => (
              <li key={id} className="flex items-start gap-4">
                <SkillIcon id={id} className="mt-1 size-11 shrink-0" />
                <p><strong>{SKILLS[id].name}</strong><br /><span className="text-bone-dim">{skillWords(id)}</span></p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Slab>
  );
}

export default function Results({ result: r, allies }) {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const { party } = useParty();
  const [item, setItem] = useState(null);
  const start = useMutation({
    mutationFn: (choice) => api.post('/fights', choice),
    onSuccess: ({ fight }) => navigate(`/fight/${fight.id}`, { replace: true }),
    onError: (err) => toast(err.message, 'bad'),
  });
  if (r.aborted) {
    return (
      <div className="fight-over absolute inset-0 grid place-content-center gap-6 px-6 text-center">
        <h1 className="text-5xl">This fight did not count</h1>
        <p className="max-w-md">The server had to stop it. Nothing was lost and your potions were returned.</p>
        <Button variant="primary" to="/tower">Back to the tower</Button>
      </div>
    );
  }
  const floor = floorOf(r.floorId);
  const where = `${floor.name}, floor ${floor.id}${r.difficultyId === 'normal' ? '' : ` on ${difficultyOf(r.difficultyId).name}`}`;
  const k = r.skill;
  const next = r.won && r.floorId < TOP_FLOOR && me?.character && isUnlocked(me.character.progress, r.floorId + 1, 'normal') ? r.floorId + 1 : null;
  const levels = r.after.level - r.before.level;
  const materials = Object.entries(r.materials).filter(([, n]) => n > 0);
  const inParty = party && party.members.length > 1;
  const reach = k.reactionMs ? floorForReaction(k.reactionMs) : 0;
  return (
    <div className="fight-over absolute inset-0 overflow-y-auto overscroll-contain px-4 py-8 select-text [touch-action:pan-y] sm:py-12">
      <div className="mx-auto grid max-w-4xl gap-6">
        <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <h1 className="text-5xl sm:text-7xl">{r.won ? 'Floor cleared' : 'You have fallen'}</h1>
            <p className="mt-3 text-lg text-bone-dim">
              {r.won ? `${where}.` : `${where}. You got ${Math.round(r.progress * 100)}% of the way.`}
              {r.firstClear && <strong className="text-gold"> First clear: double EXP and Gold.</strong>}
            </p>
          </div>
          {r.won && (
            <p className="flex items-end gap-3">
              <span className="pb-1 text-bone-dim">Performance</span>
              <strong className={`grade ${GRADE[r.performance.grade]}`}>{r.performance.grade}</strong>
            </p>
          )}
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          <Slab className="p-5">
            <h2 className="text-2xl">Your reactions</h2>
            {k.reactionMs ? (
              <>
                <p className="mt-3 flex items-baseline gap-3"><strong className="font-display text-6xl font-medium text-gold">{k.reactionMs}</strong> <span>ms on average, best {k.bestReactionMs}</span></p>
                <p className="mt-2 text-bone-dim">{reach >= TOP_FLOOR ? 'Fast enough for every floor in the Tower.' : reach > 0 ? `Fast enough for the warnings up to floor ${reach}.` : 'Answer sooner after the flash to climb higher.'}</p>
              </>
            ) : <p className="mt-3 text-bone-dim">You did not answer a blow this time. Dodge or parry right after the flash.</p>}
            <dl className="mt-3">
              <Fact name="Parries">{k.parries}</Fact>
              <Fact name="Dodged blows">{k.dodges}</Fact>
              <Fact name="Perfect dodges">{k.perfectDodges}</Fact>
              <Fact name="Hits taken">{k.hits}</Fact>
              <Fact name="Damage dealt">{number(r.tally.damage)}</Fact>
              {r.tally.healing > 0 && <Fact name="HP healed">{number(r.tally.healing)}</Fact>}
            </dl>
          </Slab>

          <Slab className="p-5">
            <h2 className="text-2xl">Rewards</h2>
            <dl className="mt-3">
              <Fact name="EXP">{number(r.exp)}</Fact>
              <Fact name="Gold"><Money amount={r.gold} /></Fact>
              {materials.map(([id, n]) => <Fact key={id} name={<span className="inline-flex items-center gap-2"><MaterialIcon id={id} className="size-5" />{MATERIALS[id].name}</span>}>{n}</Fact>)}
            </dl>
            <p className="mt-3 mb-1 flex justify-between"><strong>Level {r.after.level}</strong>{levels > 0 && <strong className="text-gold">{levels === 1 ? 'Level up' : `${levels} levels up`}</strong>}</p>
            <Bar value={r.after.exp} max={Number.isFinite(expToNext(r.after.level)) ? expToNext(r.after.level) : 1} tone="exp" label="EXP to the next level" className="h-3" />
            {r.reducedBy > 0 && <p className="mt-3 text-bone-dim">EXP and Gold were {r.reducedBy}% lower because your level is far above this floor.</p>}
            {!r.progressed && <p className="mt-3 text-bone-dim">You have not unlocked this floor yourself yet, so it does not count as cleared for you.</p>}
          </Slab>
        </div>

        {r.newPoints > 0 && <Learned points={r.newPoints} opened={r.opened} />}

        {r.items.length > 0 && (
          <Slab className="p-5">
            <h2 className="text-2xl">Loot</h2>
            <ul className="mt-3 flex flex-wrap gap-3">{r.items.map((i) => <li key={i.id}><ItemTile item={i} className="size-20" onClick={() => setItem(i)} /></li>)}</ul>
          </Slab>
        )}
        {Object.keys(r.salvaged).length > 0 && <p className="text-bone-dim">Your bag was full, so some loot was salvaged into {Object.entries(r.salvaged).map(([id, n]) => `${n} ${MATERIALS[id].name.toLowerCase()}`).join(', ')}.</p>}
        <Team team={r.team ?? []} allies={allies} me={me?.character?.id} />

        <div className="flex flex-wrap gap-3 pb-6">
          {inParty ? <Button variant="primary" size="lg" to="/party">Back to the party</Button> : (
            <>
              {next && <Button variant="primary" size="lg" busy={start.isPending} onClick={() => start.mutate({ floorId: next, difficultyId: 'normal' })}>Climb to floor {next}</Button>}
              <Button variant={next ? 'quiet' : 'primary'} size="lg" busy={start.isPending} onClick={() => start.mutate({ floorId: r.floorId, difficultyId: r.difficultyId })}>{r.won ? 'Fight again' : 'Try again'}</Button>
            </>
          )}
          {r.items.length > 0 && <Button size="lg" to="/hero">Equip loot</Button>}
          <Button size="lg" to="/tower">Back to the tower</Button>
        </div>
      </div>
      <Dialog open={!!item} onClose={() => setItem(null)} title="Loot" actions={<Button onClick={() => setItem(null)}>Close</Button>}>
        {item && <ItemDetail item={item} against={me?.character?.equipment?.[item.slot] ?? null} />}
      </Dialog>
    </div>
  );
}
