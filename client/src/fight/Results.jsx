import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CLASSES, FINE_FLOOR, SKILLS, TOP_FLOOR, canEquip, canTrade, difficultyOf, entryBlock, expToNext, floorOf, levelFor, rarityOf, sellBlock, skillWords } from '@ascension/shared';
import BagRoom, { isFull } from '../components/BagRoom.jsx';
import { ItemDetail, ItemPower, ItemStats, ItemTile, fullName, gearKind, rarityColor } from '../components/ItemCard.jsx';
import Experience from '../components/Experience.jsx';
import { SkillTile } from '../components/SkillTree.jsx';
import { Things } from '../components/Things.jsx';
import { SellDialog } from '../components/market/SellForm.jsx';
import { Bar, Button, Dialog, Slab } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { cx, number } from '../lib/format.js';
import { refreshMe, useMe } from '../lib/me.js';
import { toast } from '../lib/toast.js';
import { floorForReaction, placeName, wayTo } from '../lib/tower.js';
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
                <SkillTile id={id} className="mt-1 w-18" />
                <p><strong>{SKILLS[id].name}</strong><br /><span className="text-bone-dim">{skillWords(id)}</span></p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Slab>
  );
}

const Called = ({ item }) => (
  <>
    <h3 className="text-2xl leading-7" style={{ color: rarityColor(item.rarity) }}>{fullName(item)}</h3>
    <p className="text-sm text-bone-dim">{rarityOf(item.rarity).name} {gearKind(item)}, level {item.level}</p>
  </>
);

/** From here straight to the market. `now` is the drop as the hero has it by this time. */
function Offer({ now, onSell, className }) {
  return (
    <div className={cx('flex min-h-10 items-center', className)}>
      {now?.tradeStatus === 'listed' ? <p className="text-bone-dim" role="status">On the market</p> : now && !sellBlock(now) && <Button size="sm" onClick={() => onSell(now)}>Sell on the market</Button>}
    </div>
  );
}

/**
 * One or two drops are shown in full. Of more, the pictures: choosing one opens it. `worn` finds what the hero wears in a
 * slot, and `offer` gives the way to the market.
 */
function Loot({ items, worn, offer, onPick }) {
  const few = items.length < 3;
  return (
    <Slab className="p-5">
      <h2 className="text-2xl">Loot</h2>
      {few ? (
        <ul className={cx('mt-4 grid gap-x-10 gap-y-7', items.length > 1 && 'md:grid-cols-2')}>
          {items.map((i) => (
            <li key={i.id} className={cx('flex flex-wrap items-center gap-5', items.length === 1 && 'sm:flex-nowrap sm:gap-7')}>
              <ItemTile item={i} eager className={items.length === 1 ? 'size-44' : 'size-36'} label="" />
              <div className="min-w-40 flex-1"><Called item={i} /><ItemPower item={i} className="mt-2 leading-snug" /></div>
              <div className={cx('w-full', items.length === 1 && 'sm:w-80')}><ItemStats item={i} against={worn(i)} />{offer(i, 'mt-4')}</div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="mt-4 grid gap-5 sm:grid-cols-2 md:grid-cols-3">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-4">
              <ItemTile item={i} eager className="size-28" onClick={() => onPick(i)} />
              <div className="min-w-0"><Called item={i} /></div>
            </li>
          ))}
        </ul>
      )}
    </Slab>
  );
}

export default function Results({ fightId, result: r, allies }) {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const { party } = useParty();
  const [item, setItem] = useState(null);
  const [selling, setSelling] = useState(null);
  const start = useMutation({
    mutationFn: (choice) => api.post('/fights', choice),
    onSuccess: ({ fight }) => navigate(`/fight/${fight.id}`, { replace: true }),
    onError: (err) => {
      if (err.status === 409) refreshMe().catch(() => {});
      toast(err.message, 'bad');
    },
  });
  if (r.aborted) {
    return (
      <div className="fight-over absolute inset-0 grid place-content-center gap-6 px-6 text-center">
        <h1 className="text-5xl">This fight did not count</h1>
        <p className="max-w-md">The server had to stop it. Nothing was lost and your potions were returned.</p>
        <Button variant="primary" to="/town">Back to town</Button>
      </div>
    );
  }
  const floor = floorOf(r.floorId);
  const where = `${floor.name}, floor ${floor.id}${r.difficultyId === 'normal' ? '' : ` on ${difficultyOf(r.difficultyId).name}`}`;
  const k = r.skill;
  const above = r.floorId + 1;
  const block = r.won && r.floorId < TOP_FLOOR && me?.character ? entryBlock(me.character, above, 'normal') : 'floor';
  const next = block ? null : above;
  // The level is all that is missing: where to get it, in place of the way up.
  const way = block === 'level' && wayTo(me.character, levelFor(above, 'normal'));
  const retry = !r.won && r.reachedBoss && fightId;
  const again = { floorId: r.floorId, difficultyId: r.difficultyId };
  const other = way && placeName(way.place) !== placeName(again) && way.place;
  const levels = r.after.level - r.before.level;
  const things = { gold: r.gold, ...Object.fromEntries(Object.entries(r.materials).filter(([, n]) => n > 0)) };
  const inParty = party && party.members.length > 1;
  const full = !!me?.character && isFull(me.character);
  const reach = k.reactionMs ? floorForReaction(k.reactionMs) : 0;
  const worn = (drop) => {
    const c = me?.character;
    if (!c || !canEquip(CLASSES[c.classId].weapon, drop)) return null;
    return c.items.find(i => i.equipped && i.slot === drop.slot && i.id !== drop.id);
  };
  const offer = (drop, className) => me?.character && canTrade(me.character) && <Offer now={me.character.items.find((i) => i.id === drop.id)} onSell={setSelling} className={className} />;
  return (
    <div className="fight-over absolute inset-0 overflow-y-auto overscroll-contain px-4 py-8 select-text [touch-action:pan-y] sm:py-12">
      <div className="mx-auto grid max-w-4xl gap-6">
        <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <h1 className="text-5xl sm:text-7xl">{r.won ? 'Floor cleared' : 'You have fallen'}</h1>
            <p className="mt-3 text-lg text-bone-dim">
              {r.won ? `${where}.` : `${where}. You got ${Math.round(r.progress * 100)}% of the way.`}
              {r.firstClear && <strong className="text-gold"> First clear: {r.part < 1 ? 'more' : 'double'} EXP and Gold.</strong>}
            </p>
            {r.firstClear && next === FINE_FLOOR && r.difficultyId === 'normal' && <p className="mt-1 text-lg font-bold text-rarity-legendary">Floor {FINE_FLOOR} is open. Mythical and Legendary pieces begin there.</p>}
          </div>
          {r.won && (
            <p className="flex items-end gap-3">
              <span className="pb-1 text-bone-dim">Performance</span>
              <strong className={`grade ${GRADE[r.performance.grade]}`}>{r.performance.grade}</strong>
            </p>
          )}
        </header>

        {r.items.length > 0 && <Loot items={r.items} worn={worn} offer={offer} onPick={setItem} />}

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
            <Things things={things} className="mt-4 flex flex-wrap gap-x-3 gap-y-4 sm:gap-x-8" />
            <dl className="mt-4"><Fact name="Base EXP">{number(r.exp)}</Fact>
              {r.jobExp > 0 && <Fact name={r.master ? 'Job EXP · Master floor' : 'Job EXP'}>{number(r.jobExp)}{r.crownJobExp > 0 && ' including ' + r.crownJobExp + ' from the crown'}</Fact>}
              {r.jobLevel > r.oldJobLevel && <Fact name="Job level">{r.oldJobLevel} → {r.jobLevel}</Fact>}
              {r.finds?.length > 0 && <Fact name={r.won ? 'On the way' : 'Finds lost'}>{r.finds.join(' · ')}</Fact>}
            </dl>
            <p className="mt-2 mb-1 flex justify-between"><strong>Level {r.after.level}</strong>{levels > 0 && <strong className="text-gold">{levels === 1 ? 'Level up' : `${levels} levels up`}</strong>}</p>
            {me?.character && !me.fight ? <Experience character={me.character} /> : (
              <Bar value={r.after.exp} max={Number.isFinite(expToNext(r.after.level)) ? expToNext(r.after.level) : 1} tone="exp" label="EXP to the next level" className="h-3" />
            )}
            {r.reducedBy > 0 && r.part !== 0 && <p className="mt-3 text-bone-dim">EXP and Gold were {r.reducedBy}% lower because your level is far above this floor.</p>}
            {r.part === 0 && <p className="mt-3 text-gold">You did almost nothing in this fight, so there is no reward for you and the floor does not count as cleared. Attack or heal, and you get your share.</p>}
            {r.part > 0 && r.part < 1 && <p className="mt-3 text-bone-dim">You did less than your part in this fight, so you got {Math.round(r.part * 100)}% of the EXP, Gold and materials.</p>}
            {!r.progressed && r.part !== 0 && <p className="mt-3 text-bone-dim">You have not unlocked this floor yourself yet, so it does not count as cleared for you.</p>}
          </Slab>
        </div>

        {retry && <p className="text-center text-bone-dim">For 30 minutes, your group can go straight to this boss. The shortcut leaves the room bonuses behind.</p>}
        {r.newStatPoints > 0 && <Slab className="flex flex-wrap items-center justify-between gap-4 p-5"><strong>{r.newStatPoints} new stat points</strong><Button to="/hero?tab=job">Allocate stats</Button></Slab>}
        {r.newPoints > 0 && <Learned points={r.newPoints} opened={r.opened} />}

        <Team team={r.team ?? []} allies={allies} me={me?.character?.id} />

        {way && (
          <Slab className="p-5">
            <h2 className="text-2xl">Floor {above} needs level {levelFor(above, 'normal')}</h2>
            <p className="mt-2 text-bone-dim">You are level {me.character.level}. {way.words}</p>
          </Slab>
        )}

        {me?.character && <BagRoom c={me.character} />}
        <div className="flex flex-wrap gap-3 pb-6">
          {inParty ? <Button variant="primary" size="lg" to="/party" state={retry ? { stair: retry, ...again } : undefined}>Back to the party</Button> : (
            <>
              {retry && <Button variant="primary" size="lg" busy={start.isPending} disabled={full} onClick={() => start.mutate({ ...again, stair: retry })}>Retry at the stair · no bonuses</Button>}
              {next && <Button variant="primary" size="lg" busy={start.isPending} disabled={full} onClick={() => start.mutate({ floorId: next, difficultyId: 'normal' })}>Climb to floor {next}</Button>}
              {other && <Button variant="primary" size="lg" busy={start.isPending} disabled={full} onClick={() => start.mutate({ floorId: other.floorId, difficultyId: other.difficultyId })}>Fight on {placeName(other)}</Button>}
              <Button variant={next || other || retry ? 'quiet' : 'primary'} size="lg" busy={start.isPending} disabled={full} onClick={() => start.mutate(again)}>{r.won ? 'Fight again' : retry ? 'Walk the floor again' : 'Try again'}</Button>
            </>
          )}
          {r.items.length > 0 && <Button size="lg" to="/hero">Equip loot</Button>}
          <Button size="lg" to="/town">Back to town</Button>
        </div>
      </div>
      <Dialog open={!!item && !selling} onClose={() => setItem(null)} title="Loot" className="w-[92vw] max-w-md" actions={<Button onClick={() => setItem(null)}>Close</Button>}>
        {item && <ItemDetail item={item} against={worn(item)}>{offer(item, 'mt-6 *:grow')}</ItemDetail>}
      </Dialog>
      <SellDialog goods={selling && { item: selling }} onClose={() => setSelling(null)} />
    </div>
  );
}
