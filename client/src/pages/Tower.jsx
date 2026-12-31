import { useLayoutEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router';
import { DIFFICULTIES, FINE_FLOOR, FLOORS, POTIONS, POTIONS_PER_RUN, RAID_NAMES, TOP_FLOOR, difficultyOf, difficultyHealth, dungeonScale, entryBlock, floorOf, foeStats, hardestFor, isUnlocked, levelFor, levelsShort, nextUncleared, recommendedParty, recommendedPower, regionOf, winPays } from '@ascension/shared';
import RouteChoice from '../components/RouteChoice.jsx';
import BossCard, { Company, PartySize } from '../components/BossCard.jsx';
import BagRoom, { isFull } from '../components/BagRoom.jsx';
import { PartyStrip } from '../components/Shell.jsx';
import { Nameplate } from '../components/Nameplate.jsx';
import { TierGem, FloorDial, TowerRim } from './TowerControls.jsx';
import { DropChances } from '../components/DropChances.jsx';
import FloorLoot from '../components/FloorLoot.jsx';
import FloorPicker from '../components/FloorPicker.jsx';
import { coloursOf } from '../components/floors/TowerDrawing.jsx';
import { useGuide } from '../components/HowToFight.jsx';
import UnspentPoints from '../components/UnspentPoints.jsx';
import { Glyph, PotionIcon } from '../components/icons.jsx';
import { Button, Dialog, Money, Slab, toast } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { cx, number, percent } from '../lib/format.js';
import { useMedia, useReducedMotion, useTitle } from '../lib/hooks.js';
import { refreshMe, setMe, useMe } from '../lib/me.js';
import { send, useParty } from '../lib/party.js';
import { wayInto, wayTo } from '../lib/tower.js';
import TowerView from '../three/TowerView.jsx';
import { useKeysAhead } from '../fight/keys.js';
import Guardian, { Horizon } from './Guardian.jsx';
import './tower.css';
import './summit.css';

function verdict(power, wanted) {
  const r = power / wanted;
  if (r >= 1.2) return ['You have the edge', 'text-verdigris'];
  if (r >= 0.92) return ['Fair match', 'text-verdigris'];
  if (r >= 0.72) return ['Tough fight', 'text-gold'];
  return ['High risk', 'text-[#ff9aa9]'];
}

/** Enter a floor alone: ask the server for a fight, then go to it. */
function useEnter(depart) {
  const go = useNavigate();
  return useMutation({
    mutationFn: (choice) => api.post('/fights', choice),
    onSuccess: async ({ fight }, choice) => {
      const current = window.location.pathname;
      await Promise.all([refreshMe().catch(() => {}), depart(choice.floorId)]);
      if (window.location.pathname === current) go(`/fight/${fight.id}`);
    },
    onError: (err) => {
      if (err.status === 401) setMe(null);
      else if (err.status === 409) refreshMe().catch(() => {});
      toast(err.message, 'bad');
    },
  });
}

/** What a difficulty changes, in words. */
const terms = (floorId, d) => d.strength === 1 ? 'Standard' : `+${percent(100 * (difficultyHealth(floorId, d.id) - 1))} HP · ${d.reward}× rewards`;

/** Every one can be looked at. Whether it can be entered, and why not, is said below. */
function Difficulties({ c: { level, progress }, floorId, value, onPick, ref }) {
  return (
    <div ref={ref} role="radiogroup" aria-labelledby="difficulty">
      <div className="fd-label-row">
        <h2 id="difficulty" className="fd-kicker">Difficulty</h2>
        <p className="fd-terms text-sm text-bone-dim" aria-hidden="true">{terms(floorId, difficultyOf(value))}</p>
      </div>
      <div className="fd-ways">
        {DIFFICULTIES.map((d, i) => {
          const open = isUnlocked(progress, floorId, d.id);
          const until = open ? null : `${i ? DIFFICULTIES[i - 1].name : `floor ${floorId - 1}`} is cleared`;
          const done = (progress[floorId] ?? 0) > i;
          const needed = levelFor(floorId, d.id);
          const short = levelsShort(level, floorId, d.id) > 0;
          return (
            <label key={d.id} data-tier={d.id} className={cx('slab slab-btn fd-way', done && 'is-cleared', !open && 'is-locked')} title={`${d.name}: ${terms(floorId, d)}${until ? `. Opens when ${until}` : ''}`}>
              <input type="radio" name="difficulty" value={d.id} checked={d.id === value} onChange={() => onPick(d.id)} aria-label={[d.name, done ? 'cleared' : until && `locked until ${until}`, `Level ${needed}${short ? `, you are level ${level}` : ''}`, terms(floorId, d)].filter(Boolean).join(', ')} className="sr-only" />
              <TierGem tier={i} cleared={done} locked={!done && (!open || short)} />
              <span className="fd-way-name">{d.name}</span>
              <span className={cx('fd-way-level', short && 'is-short')}>Lv. {needed}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

/** Milliseconds in which the second half of a double press may still arrive. */
const ECHO = 500;

/**
 * The buttons of a floor change with the choice. The second half of a double press must not hit the one that took the
 * place of the first, and the keyboard goes on from what was chosen.
 *   echo(e)      an onClickCapture for the box around them, which swallows it
 *   follow(ref)  after the next choice the focus goes there, or to what is checked in it. `arrival`: where it goes at first.
 */
function useTurning(choice, arrival) {
  const since = useRef(0);
  const next = useRef(arrival);
  // Before the new buttons can be hit.
  useLayoutEffect(() => {
    since.current = performance.now();
    const at = next.current?.current;
    (at?.querySelector(':checked') ?? at)?.focus({ preventScroll: true });
    next.current = null;
  }, [choice]);
  return {
    echo(e) {
      // Its own time: a page that is busy drawing hears of a press late.
      if (e.timeStamp - since.current > ECHO) return;
      e.preventDefault();
      e.stopPropagation();
    },
    follow: (ref) => (next.current = ref),
  };
}

function bossFor(floorId, difficultyId, members) {
  return foeStats(floorOf(floorId).boss, floorId, difficultyId, members.length, dungeonScale(floorId, members));
}

function EncounterPreview({ floorId, difficultyId, hero, party, quick }) {
  const groups = [['Solo', [hero]]];
  if (party?.members.length > 1) groups.push([`Party of ${party.members.length}`, party.members]);
  return (
    <>
      <table className="fd-comparison">
        <caption>Floor {floorId} · {difficultyOf(difficultyId).name}</caption>
        <thead><tr><th scope="col">Group</th><th scope="col">Enemy level</th><th scope="col">Boss HP</th></tr></thead>
        <tbody>{groups.map(([name, members]) => {
          const boss = bossFor(floorId, difficultyId, members);
          return <tr key={name}><th scope="row">{name}</th><td>{boss.level}</td><td>{number(boss.hp)}</td></tr>;
        })}</tbody>
      </table>
      <p className="mb-4 text-sm text-bone-dim">Enemies scale up to your level or the party average. Upper bosses gain HP against teams with exceptional attack power. Each hero keeps their own stats. Loot comes from floor {floorId}.</p>
      <Company quick={quick} floorId={floorId} className="mb-5" />
      <PartySize floorId={floorId} />
    </>
  );
}

function FloorDetail({ me, floorId, wide, depart, onPreview, previewing }) {
  const [farmFloor, setFarmFloor] = useState(null);
  const quick = farmFloor === floorId;
  const c = me.character;
  const go = useNavigate();
  const { state } = useLocation();
  const { party } = useParty();
  const enter = useEnter(depart);
  const guide = useGuide(c, floorId);
  const leading = party?.leaderId === c.id;
  const taken = party?.floorId === floorId && !leading; // their party goes to this floor
  const [picked, setPicked] = useState(null);
  const [company, setCompany] = useState(false);
  // Full access should not automatically select Legendary on unplayed floors.
  const suggested = c.progress.allFloorsUnlocked ? null : hardestFor(c, floorId);
  const difficultyId = picked ?? suggested ?? (taken ? party.difficultyId : 'normal');
  const partySize = recommendedParty(floorId);
  const floor = floorOf(floorId);
  const block = entryBlock(c, floorId, difficultyId);
  const needed = levelFor(floorId, difficultyId);
  const short = levelsShort(c.level, floorId, difficultyId);
  // Whoever is taken along needs nothing but the level.
  const along = block && taken && party.difficultyId === difficultyId;
  const way = !along ? wayInto(c, floorId, difficultyId) : short ? wayTo(c, needed) : null;
  const boss = bossFor(floorId, difficultyId, along ? party.members : [c]);
  const wanted = recommendedPower(floorId, difficultyId);
  // Without the level, the power does not matter yet. And a floor that is not open yet has another reason first.
  const closed = short > 0 && (along || block === 'level');
  const [words, tone] = closed ? [`${short} ${short === 1 ? 'level' : 'levels'} short.`, 'text-[#ff9aa9]'] : short ? ['', '']
    : boss.pressure ? [along ? 'Short party' : 'Solo · High risk', 'text-[#ff9aa9]']
    : boss.level > floor.level ? [`Enemies Lv. ${boss.level}`, 'text-gold'] : verdict(c.power, wanted);
  const measures = short ? [['Your level', c.level], ['Required', needed]] : [['Your power', c.power], boss.pressure || boss.level > floor.level ? ['Boss HP', boss.hp] : ['Suggested', wanted]];
  const pay = winPays(c, floorId, difficultyId);
  const harder = DIFFICULTIES[DIFFICULTIES.findIndex((d) => d.id === difficultyId) + 1];

  const title = useRef(null);
  const ways = useRef(null);
  const { echo, follow } = useTurning(difficultyId, state?.arrived ? title : null);
  const turnTo = (id) => {
    follow(ways);
    setPicked(id);
  };
  const toParty = () => {
    if (leading) send('party.set', { floorId, difficultyId });
    else if (!party) send('party.create', { floorId, difficultyId, open: true });
    go('/party', { state: { floorId, difficultyId } });
  };

  // On phones, keep the entry buttons within reach before the full loot breakdown.
  const rewards = (
    <div className="fd-rewards">
      <div className="fd-label-row">
        <h2 className="fd-kicker">Rewards</h2>
        <div className="fd-payout">
          <span className="fd-xp"><Glyph id="power" className="size-5" /><span className="sr-only">About </span><span aria-hidden="true">≈</span>{number(pay.exp)} EXP</span>
          <Money amount={pay.gold} />
        </div>
      </div>
      <p className="fd-bonus">
        {pay.first && <><strong>First clear</strong> · 2× EXP &amp; gold + {floorId < FINE_FLOOR ? 'Rare gear' : 'Rare or better'}{harder && !isUnlocked(c.progress, floorId, harder.id) && `. Opens ${harder.name}`}. </>}
        {pay.less > 0 ? `Level penalty −${Math.round(pay.less * 100)}% EXP & gold.` : !pay.first && 'A cleaner fight pays more.'}
      </p>
      {wide && <DropChances floorId={floorId} difficultyId={difficultyId} />}
      <FloorLoot floorId={floorId} difficultyId={difficultyId} classId={c.classId} />
    </div>
  );

  return (
    <Slab as="section" aria-labelledby="floor-name" className="fd" style={{ '--region': coloursOf(floor.region).light }}>
      <TowerRim />
      <div className="fd-scroll scroll-thin">
        <header className="fd-header">
          <Horizon region={floor.region} />
          <div className="floor-standard"><span>Floor</span><strong>{String(floorId).padStart(2, '0')}</strong><i /></div>
          <p className="fd-kicker fd-place-line">
            <span className="fd-region">{regionOf(floorId).name}</span>
            {RAID_NAMES[floorId] && <span className="fd-raid">{RAID_NAMES[floorId]}</span>}
          </p>
          <h1 ref={title} id="floor-name" tabIndex={-1}>{floor.name}</h1>
          <p className="fd-lore">{floor.lore}</p>
          {floorId === FINE_FLOOR && !c.progress[floorId] && <p className="fd-fine">Mythical and Legendary pieces begin here.</p>}
        </header>

        <div className="fd-encounter">
          <BossCard framed onPreview={onPreview} previewing={previewing} className="fd-boss" floorId={floorId} label={<span className="fd-kicker"><Glyph id="crown" className="size-4" />{partySize > 1 ? 'Party' : 'Solo'} boss · Lv. {boss.level}</span>} />
          <div className="fd-company">
            <button type="button" onClick={() => setCompany(true)} aria-haspopup="dialog">
              <span>Enemies &amp; party</span>
              <span className="fd-recommend">
                <Glyph id="party" className="size-4" />
                {partySize === 1 ? 'Solo friendly' : `${partySize} heroes advised`}
              </span>
            </button>
            <Dialog open={company} onClose={() => setCompany(false)} title="Enemies & party" actions={<Button onClick={() => setCompany(false)}>Close</Button>}>
              <EncounterPreview quick={quick} floorId={floorId} difficultyId={difficultyId} hero={c} party={party} />
            </Dialog>
          </div>
        </div>

        <Difficulties ref={ways} c={c} floorId={floorId} value={difficultyId} onPick={setPicked} />
        {wide && rewards}
      </div>
      <div className="fd-choice">
        <div className="fd-power">
          <dl className="contents">
            {measures.map(([k, v]) => (
              <div key={k}>
                <dt><Glyph id={k === 'Your power' ? 'power' : k === 'Boss HP' ? 'vit' : 'crown'} />{k}</dt>
                <dd>{number(v)}</dd>
              </div>
            ))}
          </dl>
          {words && <p className={cx('fd-verdict', tone)}>
            <Glyph id={closed ? 'lock' : boss.pressure ? 'party' : 'power'} className="size-5 shrink-0" />{words}
          </p>}
        </div>
        <div onClickCapture={echo}>
          {me.fight ? (
            <div className="grid gap-2">
              <p className="lg:text-sm">You are already fighting on floor {me.fight.floorId}, {floorOf(me.fight.floorId).name}.</p>
              <Button to={`/fight/${me.fight.id}`} variant="primary" size="lg" className="fd-go">Return to the fight</Button>
            </div>
          ) : way ? (
            <div className="grid gap-3">
              <p className="flex items-start gap-2.5">
                {!closed && <Glyph id="lock" className="mt-0.5 size-5 shrink-0 text-dusk-300" />}
                <span>{along && 'Your party is going here, so the level is all you need. '}{way.words}</span>
              </p>
              {way.place.floorId === floorId
                ? <Button key="turn" variant="primary" size="lg" className="fd-go" onClick={() => turnTo(way.place.difficultyId)}>Go to {difficultyOf(way.place.difficultyId).name}</Button>
                : <Button key="go" variant="primary" size="lg" className="fd-go" to={`/tower?floor=${way.place.floorId}`} state={{ arrived: true }} preventScrollReset>Go to floor {way.place.floorId}</Button>}
            </div>
          ) : along ? (
            <div className="grid gap-3">
              <p>Your party is going here, and you have the level to come along.</p>
              <Button variant="party" size="lg" className="fd-go" to="/party">Open party</Button>
            </div>
          ) : (
            <div className="grid gap-2">
              <RouteChoice floor={floorId} quick={quick} allowed={c.progress[floorId] > 0} change={v => setFarmFloor(v ? floorId : null)} />
              <UnspentPoints c={c} compact className="fd-points text-sm" />
              <BagRoom c={c} className="lg:text-sm" />
              <div className="grid grid-cols-2 items-center gap-3">
                <Button variant={boss.pressure ? 'quiet' : 'primary'} size="lg" className="fd-go px-2 whitespace-nowrap max-sm:text-base" busy={enter.isPending} disabled={isFull(c)} onClick={() => guide.before(() => enter.mutate({ floorId, difficultyId, quick }), 'Enter alone')}><Glyph id="str" className="size-5" />Enter alone</Button>
                {party && !leading ? (
                  <p className="text-sm text-balance text-bone-dim">Your party leader chooses where the party goes.</p>
                ) : (
                  <Button variant="party" size="lg" className={cx('fd-go px-2 whitespace-nowrap max-sm:text-base', boss.pressure && 'party-advised')} onClick={toParty}><Glyph id="party" className="size-5" />{leading ? 'Take the party' : 'Form a party'}</Button>
                )}
              </div>
              <div className="fd-supplies">
                <span className="flex items-center gap-3">
                  {Object.keys(POTIONS).map((id) => (
                    <span key={id} className="flex items-center gap-1" title={POTIONS[id].name + ' · ' + (c.potions[id] ?? 0) + ' in bag'}>
                      <PotionIcon id={id} art className="size-7" />
                      <span className="sr-only">{POTIONS[id].name}: </span>
                      {Math.min(c.potions[id] ?? 0, POTIONS_PER_RUN)}
                    </span>
                  ))}
                  <span>Max {POTIONS_PER_RUN} each<span className="fd-per"> per run</span></span>
                </span>
                <button type="button" className="min-h-8 lg:min-h-6 font-bold text-ember underline underline-offset-4" onClick={guide.show}>How to fight</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {!wide && rewards}
      {guide.guide}
    </Slab>
  );
}

export default function Tower() {
  useTitle('The Tower');
  const { data: me } = useMe();
  useKeysAhead(me.character);
  const { progress } = me.character;
  const { party } = useParty();
  const [params, setParams] = useSearchParams();
  const [choosing, setChoosing] = useState(false);
  const wide = useMedia('(min-width: 1024px)');
  const next = nextUncleared(progress) ?? TOP_FLOOR;
  const asked = Number(params.get('floor'));
  const floorId = FLOORS.some((f) => f.id === asked) ? asked : (me.fight?.floorId ?? next);
  const { hud } = useOutletContext();
  const [preview, setPreview] = useState(null);
  const previewing = preview?.wide === wide && preview.mode === hud.mode ? preview.show : wide && hud.mode !== 'Minimal';
  const showPreview = show => setPreview({ wide, mode: hud.mode, show });
  const region = floorOf(floorId).region;
  const tint = coloursOf(region).light;
  const still = useReducedMotion();
  const [leaving, setLeaving] = useState(null);
  const depart = async id => {
    if (still) return;
    setLeaving(id);
    await new Promise(resolve => setTimeout(resolve, 680));
    setLeaving(null);
  };
  const pick = (id) => setParams({ floor: id }, { replace: true, preventScrollReset: true });

  return (
    <div data-region={region} data-departing={!!leaving || undefined} style={{ '--region': tint }} className="tower-map relative isolate flex-1 lg:absolute lg:inset-0 lg:overflow-hidden">
      <div className="tower-landscape absolute inset-x-0 top-0 -z-10 h-[clamp(12rem,30dvh,20rem)] lg:inset-0 lg:h-auto" aria-hidden="true">
        <TowerView mode="map" floor={leaving ?? floorId} tint={tint} entering={!!leaving} unlocked={progress.allFloorsUnlocked ? TOP_FLOOR : next} onSelect={leaving ? undefined : pick} />
      </div>
      {/* The empty middle lets clicks and drags through to the tower. */}
      {leaving && <div className="tower-departure" role="status"><span>Floor {leaving}</span><strong>{floorOf(leaving).name}</strong></div>}
      <div className="tower-layout" inert={!!leaving}>
        {wide && previewing && <Guardian floorId={floorId} tint={tint} />}
        {party && !me.fight && <PartyStrip party={party} heroId={me.character.id} tower />}
        {wide ? (
          <Slab className="tower-directory flex min-h-0 flex-col p-3">
            <TowerRim />
            <Nameplate className="tower-directory-title">Floor selection</Nameplate>
            <FloorPicker progress={progress} level={me.character.level} value={floorId} onPick={pick} className="flex-1" />
          </Slab>
        ) : (
          <div className="tower-mobile pointer-events-none! flex items-end pb-3 *:pointer-events-auto">
            <div className="mx-auto grid w-full max-w-md grid-cols-[3rem_1fr_3rem] gap-2">
              <Button className="px-0 font-display text-3xl" aria-label="One floor down" disabled={floorId === 1} onClick={() => pick(floorId - 1)}><span aria-hidden="true">−</span></Button>
              <Button onClick={() => setChoosing(true)} aria-label={`Floor ${floorId}, choose another`} className="px-2 font-bold"><Glyph id="tower" className="size-5 text-gold" />Floor {floorId} · Choose</Button>
              <Button className="px-0 font-display text-3xl" aria-label="One floor up" disabled={floorId === TOP_FLOOR} onClick={() => pick(floorId + 1)}><span aria-hidden="true">+</span></Button>
            </div>
          </div>
        )}
        {wide && <FloorDial floorId={floorId} onPick={pick} />}
        <div className="fd-place pointer-events-none! *:pointer-events-auto lg:col-start-3">
          <FloorDetail key={`${me.character.id} ${floorId}`} me={me} floorId={floorId} wide={wide} depart={depart} onPreview={() => showPreview(!previewing)} previewing={previewing} />
        </div>
      </div>
      {!wide && previewing && (
        <Dialog open title="Boss preview" onClose={() => showPreview(false)} actions={<Button onClick={() => showPreview(false)}>Close</Button>}>
          <Guardian floorId={floorId} tint={tint} />
        </Dialog>
      )}
      {!wide && (
        <Dialog open={choosing} onClose={() => setChoosing(false)} title="Choose a floor" Heading={Nameplate} className="fl-sheet w-[92vw]">
          <TowerRim />
          <FloorPicker progress={progress} level={me.character.level} value={floorId} onPick={pick} />
          <Button variant="primary" className="mt-5 w-full" onClick={() => setChoosing(false)}>Go to floor {floorId}</Button>
        </Dialog>
      )}
    </div>
  );
}
