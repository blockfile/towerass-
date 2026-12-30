import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CARD_DEFS, CLASSES, FINE_FLOOR, SKILLS, TOP_FLOOR, canEquip, canTrade, difficultyOf, entryBlock, expToNext, floorOf, levelFor, rarityOf, rarityRank, sellBlock, skillWords } from '@ascension/shared';
import crest from '../art/gate-crest.svg';
import './results.css';
import BagRoom, { isFull } from '../components/BagRoom.jsx';
import { ItemDetail, ItemPower, ItemStats, ItemTile, fullName, gearKind, rarityColor } from '../components/ItemCard.jsx';
import CardArt, { CardInfo } from '../components/CardArt.jsx';
import PanelLink from '../components/PanelLink.jsx';
import { counts } from '../lib/album.js';
import Experience from '../components/Experience.jsx';
import { SkillTile } from '../components/SkillTree.jsx';
import FloorLoot from '../components/FloorLoot.jsx';
import { Things } from '../components/Things.jsx';
import { SellDialog } from '../components/market/SellForm.jsx';
import { Bar, Button, Dialog, Slab } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { cx, number, runTime } from '../lib/format.js';
import { refreshMe, useMe } from '../lib/me.js';
import { toast } from '../lib/toast.js';
import { floorForReaction, placeName, wayTo } from '../lib/tower.js';
import { useParty } from '../net/socket.js';

const GRADE = { S: 'text-gold', A: 'text-verdigris', B: 'text-bone', C: 'text-bone-dim' };

function findsLabel(finds) {
  const rare = finds.filter(id => /^rarePack\d+$/.test(id)).length;
  const labels = finds.filter(id => !/^rarePack\d+$/.test(id)).map(id => id === 'cacheGear' ? 'Puzzle cache' : id);
  if (rare) labels.push(rare === 1 ? 'Rare pack' : 'Rare packs ×' + rare);
  return labels.join(' · ');
}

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

/** Show rare card drops first. Equipment comparisons stay a click away. */
function Loot({ items, cards, card, selected, onSelect, worn, offer, onPick }) {
  return (
    <section className="report-card report-loot" aria-label="Loot">
      <h2>Loot <span>{items.length + cards.length}</span></h2>
      <div className="report-drops" role="group" aria-label="Compare drops">
        {Object.entries(counts(cards)).map(([id, n]) => (
          <button key={id} type="button" aria-label={CARD_DEFS[id].name + ' card ×' + n} aria-pressed={id === card}
            className="relative rounded border border-dusk-500 bg-dusk-950 p-1 aria-pressed:border-gold" onClick={() => onSelect(id)}>
            <CardArt id={id} size={50} />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-dusk-800 px-1 text-xs font-bold whitespace-nowrap text-verdigris">Card{n > 1 && ' ×' + n}</span>
          </button>
        ))}
        {items.map(i => (
          <ItemTile key={i.id} item={i} eager selected={!card && i.id === selected?.id} onClick={() => onSelect(i.id)} />
        ))}
      </div>
      {card ? (
        <div className="report-comparison report-monsters" aria-live="polite">
          <strong>Monster card</strong>
          <PanelLink to={'/hero?tab=cards&card=' + card}>
            <CardInfo id={card} />
            <span>Open in album ›</span>
          </PanelLink>
        </div>
      ) : <>
      <div className="report-comparison" key={selected.id}>
        <div aria-live="polite"><Called item={selected} /></div>
        <ItemPower item={selected} className="report-power" />
        <ItemStats item={selected} against={worn(selected)} />
      </div>
      <div className="report-offer">
        <Button size="sm" onClick={() => onPick(selected)} aria-haspopup="dialog">Details</Button>
        {offer(selected)}
      </div>
      </>}
    </section>
  );
}

function Grade({ grade }) {
  return (
    <div className="report-rank">
      <span>Performance</span>
      <strong className={GRADE[grade]}>
        <svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor">
          <path d="M50 2 91 21 87 68 50 97 13 68 9 21Z" fill="currentColor" fillOpacity=".07" strokeWidth="1.8" />
          <path d="M50 8 85 24 81 65 50 90 19 65 15 24Z" opacity=".55"/>
          <path d="M9 29 1 24 6 51 15 58ZM91 29 99 24 94 51 85 58ZM50 1 54 8 50 16 46 8Z" fill="currentColor"/>
        </svg>
        {grade}
      </strong>
    </div>
  );
}


export default function Results({ fightId, result: r, allies }) {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const { party } = useParty();
  const [item, setItem] = useState(null);
  const [tab, setTab] = useState(null);
  const [more, setMore] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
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
  const k = r.skill;
  const above = r.floorId + 1;
  const block = r.won && r.floorId < TOP_FLOOR && me?.character ? entryBlock(me.character, above, 'normal') : 'floor';
  const next = block ? null : above;
  // The level is all that is missing: where to get it, in place of the way up.
  const way = block === 'level' && wayTo(me.character, levelFor(above, 'normal'));
  const retry = !r.won && r.reachedBoss && fightId;
  const again = { floorId: r.floorId, difficultyId: r.difficultyId };
  const farm = r.won && r.floorId < TOP_FLOOR && r.progressed && r.part !== 0;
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
  const wearable = me?.character ? r.items.filter(i => canEquip(CLASSES[me.character.classId].weapon, i)) : [];
  const selected = r.items.find(i => i.id === selectedId) ?? (wearable.length ? wearable : r.items)
    .reduce((best, i) => !best || rarityRank(i.rarity) > rarityRank(best.rarity) ? i : best, null);
  const drops = (r.cards ?? []).filter(id => Object.hasOwn(CARD_DEFS, id));
  const card = drops.includes(selectedId) ? selectedId : !selectedId || !selected ? drops[0] : null;
  const hasLoot = !!(selected || card);
  const pages = hasLoot ? ['Loot', 'Rewards', 'Combat'] : ['Rewards', 'Combat'];
  const page = pages.includes(tab) ? tab : pages[0];
  return (
    <div className="fight-over report">
      <div className="report-layout">
        <header className="report-title">
          <img src={crest} alt="" />
          <div>
            <p className="report-location">Floor {floor.id} <span>·</span> {floor.name} <span>·</span> {difficultyOf(r.difficultyId).name}{Number.isFinite(r.duration) && <b className="report-time">Run {runTime(r.duration)}</b>}</p>
            <h1>{r.won ? 'Floor cleared' : 'You have fallen'}</h1>
            {!r.won && <p>You got {Math.round(r.progress * 100)}% of the way.</p>}
            {r.firstClear && <p className="report-first">First clear · {r.part < 1 ? 'Bonus' : 'Double'} EXP and gold</p>}
          </div>
          {r.won && <Grade grade={r.performance.grade} />}
        </header>
        <div className="report-modes" role="group" aria-label="Fight results">
          {pages.map(label => <button type="button" key={label} aria-pressed={label === page} onClick={() => setTab(label)}>{label}</button>)}
        </div>

        <div className={cx('report-body', !hasLoot && 'is-pair')} data-page={page}>
          {hasLoot && <Loot cards={drops} card={card} items={r.items} selected={selected} onSelect={setSelectedId} worn={worn} offer={offer} onPick={setItem} />}

          <section className="report-card report-rewards" aria-label="Rewards">
            <div className="report-reward-heading">
              <h2>Rewards</h2>
              {me?.character && <FloorLoot classId={me.character.classId} floorId={floor.id} difficultyId={r.difficultyId} compact />}
            </div>
            <Things things={things} className="report-things" />
            <dl>
              <Fact name="Base EXP">+{number(r.exp)}</Fact>
              {r.jobExp > 0 && <Fact name={r.master ? 'Job EXP · Master floor' : 'Job EXP'}>+{number(r.jobExp)}{r.crownJobExp > 0 && ' including ' + r.crownJobExp + ' from the crown'}</Fact>}
              {levels > 0 && <Fact name="Base level">{r.before.level} → {r.after.level}</Fact>}
              {r.jobLevel > r.oldJobLevel && (
                <Fact name="Job level">
                  {r.oldJobLevel} → {r.jobLevel}
                  {Object.entries(r.jobStatGains ?? {}).map(([stat, gain]) => (
                    <span key={stat} className="ml-2 inline-block text-sm text-verdigris">+{gain} {stat.toUpperCase()}</span>
                  ))}
                </Fact>
              )}
              {r.finds?.length > 0 && <Fact name={r.won ? 'On the way' : 'Finds lost'}>{findsLabel(r.finds)}</Fact>}
            </dl>
            {me?.character && !me.fight ? <Experience character={me.character} /> : (
              <Bar value={r.after.exp} max={Number.isFinite(expToNext(r.after.level)) ? expToNext(r.after.level) : 1} tone="exp" label="EXP to the next level" className="mt-3 h-3" />
            )}
            {r.firstClear && next === FINE_FLOOR && r.difficultyId === 'normal' && <p className="text-gold">Floor {FINE_FLOOR} is open. Mythical and Legendary pieces begin there.</p>}
            {r.reducedBy > 0 && r.part !== 0 && <p className="mt-3 text-bone-dim">EXP and Gold were {r.reducedBy}% lower because your level is far above this floor.</p>}
            {r.part === 0 && <p className="mt-3 text-gold">You did almost nothing in this fight, so there is no reward for you and the floor does not count as cleared. Attack or heal, and you get your share.</p>}
            {r.part > 0 && r.part < 1 && <p className="mt-3 text-bone-dim">You did less than your part in this fight, so you got {Math.round(r.part * 100)}% of the EXP, Gold and materials.</p>}
            {!r.progressed && r.part !== 0 && <p className="mt-3 text-bone-dim">You have not unlocked this floor yourself yet, so it does not count as cleared for you.</p>}
            {(r.newStatPoints > 0 || r.newPoints > 0) && (
              <div className="report-training">
                {r.newStatPoints > 0 && <Button size="sm" to="/hero?tab=job">+{r.newStatPoints} stat {r.newStatPoints === 1 ? 'point' : 'points'} ›</Button>}
                {r.newPoints > 0 && <Button size="sm" onClick={() => setMore('skills')} aria-haspopup="dialog">+{r.newPoints} skill {r.newPoints === 1 ? 'point' : 'points'} ›</Button>}
              </div>
            )}
          </section>

          <section className="report-card report-combat" aria-label="Combat">
            <h2>Your reactions</h2>
            {k.reactionMs ? (
              <>
                <div className="report-speed"><strong>{k.reactionMs}<small> ms</small></strong><span>Average<br />Best {k.bestReactionMs} ms</span></div>
                <p>{reach >= TOP_FLOOR ? 'Fast enough for every floor in the Tower.' : reach > 0 ? `Fast enough for the warnings up to floor ${reach}.` : 'Answer sooner after the flash to climb higher.'}</p>
              </>
            ) : <p>You did not answer a blow this time. Dodge or parry right after the flash.</p>}
            <dl>
              <Fact name="Parries">{k.parries}</Fact>
              <Fact name="Dodged blows">{k.dodges}</Fact>
              <Fact name="Perfect dodges">{k.perfectDodges}</Fact>
              <Fact name="Hits taken">{k.hits}</Fact>
              <Fact name="Damage dealt">{number(r.tally.damage)}</Fact>
              {r.tally.healing > 0 && <Fact name="HP healed">{number(r.tally.healing)}</Fact>}
            </dl>
            {r.team?.length > 1 && <Button className="report-team" size="sm" onClick={() => setMore('team')} aria-haspopup="dialog">Party results · {r.team.length} heroes</Button>}
          </section>
        </div>

        <footer className="report-footer">
          {retry && <p>For 30 minutes, you can return straight to the boss without room bonuses.</p>}
          {way && <p><strong>Floor {above} needs level {levelFor(above, 'normal')}.</strong> You are level {me.character.level}. {way.words}</p>}
          {me?.character && <BagRoom c={me.character} className="report-bag" />}
          <div className="report-actions">
            {inParty ? <Button variant="party" size="lg" to="/party" state={retry ? { stair: retry, ...again } : undefined}>Back to the party</Button> : (
              <>
                {retry && <Button variant="primary" size="lg" busy={start.isPending} disabled={full} onClick={() => start.mutate({ ...again, stair: retry })}>Retry boss</Button>}
                {next && <Button variant="primary" size="lg" busy={start.isPending} disabled={full} onClick={() => start.mutate({ floorId: next, difficultyId: 'normal' })}>Climb to floor {next}</Button>}
                {other && <Button variant="primary" size="lg" busy={start.isPending} disabled={full} onClick={() => start.mutate({ floorId: other.floorId, difficultyId: other.difficultyId })}>Fight on {placeName(other)}</Button>}
                <Button variant={next || other || retry ? 'quiet' : 'primary'} size="lg" busy={start.isPending} disabled={full} onClick={() => start.mutate(farm ? { ...again, quick: true } : again)}>{farm ? 'Farm this floor' : r.won ? 'Fight again' : retry ? 'Restart floor' : 'Try again'}</Button>
              </>
            )}
            {r.items.length > 0 && <Button size="lg" to="/hero">Equip loot</Button>}
            <Button size="lg" to="/town">Back to town</Button>
          </div>
        </footer>
      </div>
      <Dialog open={!!more} onClose={() => setMore(null)} title={more === 'team' ? 'Party results' : 'Skill points'} className="w-[94vw] max-w-2xl"
        actions={<Button onClick={() => setMore(null)}>Close</Button>}>
        {more === 'team' && <Team team={r.team} allies={allies} me={me?.character?.id} />}
        {more === 'skills' && <Learned points={r.newPoints} opened={r.opened} />}
      </Dialog>
      <Dialog open={!!item && !selling} onClose={() => setItem(null)} title="Loot" className="w-[92vw] max-w-md" actions={<Button onClick={() => setItem(null)}>Close</Button>}>
        {item && <ItemDetail item={item} against={worn(item)}>{offer(item, 'mt-6 *:grow')}</ItemDetail>}
      </Dialog>
      <SellDialog goods={selling && { item: selling }} onClose={() => setSelling(null)} />
    </div>
  );
}
