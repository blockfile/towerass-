import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { CLASSES, DIFFICULTIES, PRESSURE_PEAK, PRESSURE_START, SUPERIOR, difficultyOf, dungeonScale, entryBlock, floorOf, foeStats, highestFor, isUnlocked, levelFor, levelsShort, partyAttackBonus, recommendedParty, winPays, withinReach } from '@ascension/shared';
import RouteChoice from '../components/RouteChoice.jsx';
import BossCard, { Company } from '../components/BossCard.jsx';
import BagRoom, { isFull } from '../components/BagRoom.jsx';
import { floorOptions } from '../components/FloorPicker.jsx';
import { useGuide } from '../components/HowToFight.jsx';
import LineUp from '../components/LineUp.jsx';
import { Nameplate } from '../components/Nameplate.jsx';
import { ClassIcon } from '../components/Shell.jsx';
import UnspentPoints from '../components/UnspentPoints.jsx';
import { Glyph, SkillIcon, Spire } from '../components/icons.jsx';
import { Button, Select, Slab, toast } from '../components/ui.jsx';
import { cx, number } from '../lib/format.js';
import { useKeysAhead } from '../fight/keys.js';
import { useMedia, useTitle } from '../lib/hooks.js';
import { useMe } from '../lib/me.js';
import { PARTY_LIMIT, send, tooLow, tooLowWords, useParty } from '../lib/party.js';
import { placeName, wayTo } from '../lib/tower.js';
import './party.css';

/** Floor and difficulty as two dropdowns, limited to what the leader `c` can enter. */
function Destination({ c, floorId, difficultyId, onChange, disabled }) {
  return (
    <div className="party-selects">
      <Select
        label="Floor"
        value={floorId}
        disabled={disabled}
        onChange={(e) => {
          const id = Number(e.target.value);
          onChange({ floorId: id, difficultyId: entryBlock(c, id, difficultyId) ? 'normal' : difficultyId });
        }}
      >
        {floorOptions(disabled ? null : c)}
      </Select>
      <Select label="Difficulty" value={difficultyId} disabled={disabled} onChange={(e) => onChange({ floorId, difficultyId: e.target.value })}>
        {DIFFICULTIES.map((d) => {
          const why = !disabled && entryBlock(c, floorId, d.id);
          return <option key={d.id} value={d.id} disabled={!!why}>{d.name}{why === 'level' && `, needs level ${levelFor(floorId, d.id)}`}</option>;
        })}
      </Select>
    </div>
  );
}

function Check({ children, ...rest }) {
  return (
    <label className="party-toggle">
      <input type="checkbox" className="size-5 shrink-0 accent-ember" {...rest} />
      <span>{children}</span>
    </label>
  );
}

function Offline({ replaced }) {
  if (replaced) {
    return (
      <Slab role="status" className="mb-6 flex flex-wrap items-center justify-between gap-4 p-5 [--edge:var(--color-gold)]">
        <p>{replaced}</p>
        <Button size="sm" onClick={() => window.location.reload()}>Play here</Button>
      </Slab>
    );
  }
  return (
    <Slab role="status" className="mb-6 p-5 [--edge:var(--color-gold)]">
      <p className="font-bold">Connecting to other climbers</p>
      <p className="text-bone-dim">Parties need a live connection. This page will catch up as soon as there is one.</p>
    </Slab>
  );
}

function Start({ me, online }) {
  const c = me.character;
  const { state } = useLocation();
  // Where they come from on the tower, unless that was another hero.
  const [to, setTo] = useState(() => (state?.floorId && !entryBlock(c, state.floorId, state.difficultyId) ? { floorId: state.floorId, difficultyId: state.difficultyId } : { floorId: highestFor(c), difficultyId: 'normal' }));
  const [open, setOpen] = useState(true);
  return (
    <Slab as="form" className="grid gap-5 p-6 sm:p-7" onSubmit={(e) => { e.preventDefault(); send('party.create', { ...to, open }); }}>
      <Nameplate>Start a party</Nameplate>
      <Destination c={c} {...to} onChange={setTo} />
      <p className="-mt-1 text-bone-dim">Everyone who comes along needs level {levelFor(to.floorId, to.difficultyId)}.</p>
      <Check checked={open} onChange={(e) => setOpen(e.target.checked)}>Let anyone join from the open list</Check>
      <Button type="submit" variant="party" size="lg" disabled={!online}>Start a party</Button>
    </Slab>
  );
}

function Join({ online }) {
  const [code, setCode] = useState('');
  return (
    <Slab as="form" className="grid gap-4 p-6 sm:p-7" onSubmit={(e) => { e.preventDefault(); send('party.join', { code }); }}>
      <Nameplate>Join with a code</Nameplate>
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor="code" className="mb-1.5 block font-bold">Party code</label>
          <div className="slab slab-field [--cut:8px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]">
            <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} minLength={5} maxLength={5} required autoComplete="off" autoCapitalize="characters" spellCheck={false} className="h-12 w-full bg-transparent px-4 text-lg font-bold tracking-[0.18em] outline-none" />
          </div>
        </div>
        <Button type="submit" variant="party" disabled={!online || code.length < 5}>Join</Button>
      </div>
    </Slab>
  );
}

function OpenParties({ level, list, online }) {
  useEffect(() => {
    if (!online) return undefined;
    const ask = () => document.visibilityState === 'visible' && send('party.list');
    ask();
    const timer = setInterval(ask, 8000);
    return () => clearInterval(timer);
  }, [online]);
  return (
    <section aria-labelledby="open-title" className="open-parties scroll-thin">
      <h2 id="open-title" className="mb-4 flex items-center gap-3 border-b border-dusk-700 pb-3 text-3xl">
        <Glyph id="party" className="size-6 text-gold" />Open parties
        {online && list && <span className="ml-auto font-body text-base text-verdigris">{list.length}</span>}
      </h2>
      {list?.length ? (
        <ul className="grid gap-3">
          {list.map((p) => {
            const leader = p.members.find((m) => m.characterId === p.leaderId);
            const full = p.members.length >= PARTY_LIMIT;
            const short = levelsShort(level, p.floorId, p.difficultyId) > 0;
            return (
              <li key={p.code}>
                <Slab className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 p-4 [--face:var(--color-dusk-800)]">
                  <span className="text-center font-display text-4xl leading-none text-ember">{p.floorId}</span>
                  <div className="min-w-0">
                    <p className="truncate leading-tight font-bold">{floorOf(p.floorId).name}</p>
                    <p className="text-sm text-bone-dim">{difficultyOf(p.difficultyId).name}, led by {leader?.name}</p>
                    <p className={cx('text-sm', short && 'text-[#ff9aa9]')}>Needs level {levelFor(p.floorId, p.difficultyId)}{short && `, you are level ${level}`}</p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-1" aria-label={`${p.members.length} of ${PARTY_LIMIT}: ${p.members.map((m) => CLASSES[m.classId].name).join(', ')}`}>
                      <strong className="mr-1 text-sm tabular-nums text-verdigris">{p.members.length}/{PARTY_LIMIT}</strong>
                      {p.members.map((m) => <ClassIcon key={m.characterId} id={m.classId} className="size-4" />)}
                    </p>
                    <p className="mt-1 text-sm">{rolesOf(p.members)}</p>
                  </div>
                  <Button size="sm" variant="party" disabled={full || !online} aria-label={`Join ${leader?.name}’s party`} onClick={() => send('party.join', { code: p.code })}>{full ? 'Full' : 'Join'}</Button>
                </Slab>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="party-vacant">
          <Spire className="size-14 text-gold" />
          <h3>No open parties</h3>
          <p>Start a public party to let other heroes join you.</p>
        </div>
      )}
    </section>
  );
}

function Lobby({ me, online, list, replaced }) {
  return (
    <div className="party-page party-hall mx-auto w-full max-w-6xl px-4 py-5 lg:px-8 lg:py-7">
      <header className="party-welcome">
        <h1>Climb together</h1>
        <p>Bring up to {PARTY_LIMIT} heroes. Larger parties face tougher enemies.</p>
      </header>
      {!online && <Offline replaced={replaced} />}
      <div className="grid items-start gap-4 lg:grid-cols-[26rem_1fr] lg:gap-6">
        <div className="grid content-start gap-4">
          <Start key={me.character.id} me={me} online={online} />
          <Join online={online} />
        </div>
        <OpenParties level={me.character.level} list={list} online={online} />
      </div>
    </div>
  );
}

function Code({ code }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast('Party code copied', 'good');
    } catch {
      toast('Copying is blocked here. Select the code instead.', 'bad');
    }
  };
  return (
    <div className="party-code">
      <p><span>Party code</span><strong className="select-all">{code}</strong></p>
      <button type="button" onClick={copy} aria-label="Copy party code">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <rect x="8" y="8" width="12" height="14" rx="2"/><path d="M5 16a2 2 0 0 1-2-2V4q0-2 2-2h8q2 0 2 2v1"/>
        </svg>
        <span>Copy</span>
      </button>
    </div>
  );
}

/** Two or more heroes of whom none looks after the others. Worth a word, never a rule. */
const unsupported = (members) => members.length > 1 && !members.some((m) => m.role === 'Healer' || m.role === 'Buffer');
/** "2 Damage, Tank" */
const rolesOf = (members) => {
  const n = {};
  for (const m of members) n[m.role] = (n[m.role] ?? 0) + 1;
  return Object.entries(n).map(([role, k]) => (k > 1 ? `${k} ${role}` : role)).join(', ');
};

const standing = (m, leaderId, low) => (!m.online ? ['Disconnected', 'text-blood'] : low ? ['Level too low', 'text-[#ff9aa9]'] : m.bagFull ? ['Bag is full', 'text-blood'] : m.characterId === leaderId ? ['Leader', 'text-ember'] : m.ready ? ['Ready', 'text-verdigris'] : ['Not ready', 'text-dusk-300']);

function Member({ m, party, heroId }) {
  const low = tooLow(party).includes(m);
  const [words, tone] = standing(m, party.leaderId, low);
  const job = SUPERIOR[m.job];
  const leader = m.characterId === party.leaderId;
  return (
    <>
      <div className="member-title">
        <SkillIcon id={job?.chain ?? CLASSES[m.classId].basic} art className="member-art" />
        <div>
          <p className="truncate" title={m.name}>{m.name}</p>
          <p className={cx(low && 'text-[#ff9aa9]')}>Lv {m.level} · {job?.name ?? CLASSES[m.classId].name}</p>
        </div>
      </div>
      <p className="member-stats">{m.role} <span><Glyph id="power" className="size-4" />{number(m.power)}<span className="sr-only"> power</span></span></p>
      <div className="member-state">
        <strong className={tone}>
          {leader ? <Glyph id="crown" className="size-4" /> : words === 'Ready' && <Glyph id="check" className="size-4" />}
          {words}
        </strong>
        {party.leaderId === heroId && m.characterId !== heroId && (
          <button type="button" aria-label={`Remove ${m.name} from the party`} onClick={() => send('party.kick', { characterId: m.characterId })}>Remove</button>
        )}
      </div>
    </>
  );
}

/** Keep the preview and roster in the same order when a hero arrives or departs. */
function Formation({ party }) {
  return (
    <div className={cx('party-scene', party.members.length > 4 && 'is-crowded')} aria-hidden="true">
      <div className="party-lights">
        {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 9) % 100}%`, top: `${(i * 23) % 54 + 40}%`, animationDelay: `-${i * 3.7}s` }} />)}
      </div>
      <LineUp heroes={party.members.map((m) => ({
        classId: m.classId, look: m.look, lit: m.ready || m.characterId === party.leaderId,
        clip: m.ready ? 'guard' : undefined, clipKey: m.ready,
      }))} />
    </div>
  );
}

function InParty({ me, party, online, chatSlot }) {
  const compact = useMedia('(width < 62rem)');
  const c = me.character;
  const guide = useGuide(c, party.floorId);
  const [showPlan, setShowPlan] = useState(false);
  const { state: last } = useLocation();
  const retry = last?.floorId === party.floorId && last?.difficultyId === party.difficultyId && last.stair;
  const leading = party.leaderId === c.id;
  const mine = party.members.find((m) => m.characterId === c.id);
  const waiting = party.members.filter((m) => m.characterId !== party.leaderId && !(m.ready && m.online));
  const low = tooLow(party);
  const slow = waiting.filter((m) => !low.includes(m));
  const needed = levelFor(party.floorId, party.difficultyId);
  const instead = low.length > 0 && withinReach(party.members.map((m) => m.level), party.floorId, party.difficultyId);
  const way = low.includes(mine) && wayTo(c, needed);
  const less = instead ? winPays(c, instead.floorId, instead.difficultyId).less : 0;
  const plan = useRef(null);
  const goInstead = () => {
    plan.current.focus(); // the button is about to go
    send('party.set', instead);
  };
  const size = recommendedParty(party.floorId);
  const places = Array.from({ length: PARTY_LIMIT }, (_, i) => party.members[i] ?? null);
  const locked = !isUnlocked(c.progress, party.floorId, party.difficultyId);
  const count = party.members.length;
  const scale = dungeonScale(party.floorId, party.members);
  const boss = foeStats(floorOf(party.floorId).boss, party.floorId, party.difficultyId, count, scale);
  const attack = Math.round(partyAttackBonus(count) * 100);
  const ready = party.members.filter((m) => m.online && (m.ready || m.characterId === party.leaderId) && !m.bagFull && !low.includes(m)).length;
  const host = party.members.find((m) => m.characterId === party.leaderId);
  const prompt = boss.pressure
    ? `Boss hits grow from minute ${PRESSURE_START / 60} to ${PRESSURE_PEAK / 60} (up to +${Math.round(boss.pressure * 100)}%). Bring ${size} to prevent it.`
    : count < size ? `This floor still scales for ${size} heroes.` : 'Enemy level follows the party average. You keep your own stats.';

  return (
    <div className="party-page party-room" data-view={showPlan ? 'plan' : 'roster'}>
      <div className="party-switch" role="group" aria-label="Party view">
        <button type="button" aria-pressed={!showPlan} aria-controls="party-team" onClick={() => setShowPlan(false)}>Roster · {count}/{PARTY_LIMIT}</button>
        <button type="button" aria-pressed={showPlan} aria-controls="party-plan" onClick={() => setShowPlan(true)}>
          Floor {party.floorId} · {leading ? 'Fight setup' : 'Ready check'}
        </button>
      </div>
      {compact && <div className="party-chat-slot" ref={chatSlot} />}
      <section id="party-team" aria-labelledby="party-title" className="party-team">
        <header className="party-head">
          <span className="party-crest"><Glyph id="party" className="size-7" /></span>
          <div className="min-w-0">
            <h1 id="party-title">{leading ? 'Your party' : `${host?.name}’s party`}</h1>
            <p className={cx('party-access', party.open && 'is-open')}>{party.open ? 'Public party' : 'Invite only'}<span className="ready-summary"> · {ready} ready</span></p>
          </div>
          {!compact && <div className="party-chat-slot" ref={chatSlot} />}
          <Code code={party.code} />
        </header>
        {!online && <Offline />}
        <Formation party={party} />
        <div className="party-roster">
          <div className="party-capacity">
            <h2>Roster</h2>
            <span>{count} / {PARTY_LIMIT}<span className="sr-only"> heroes</span></span>
            <div className="party-pips" aria-hidden="true">{places.map((m, i) => <i key={i} className={m ? 'filled' : undefined} />)}</div>
            <strong><Glyph id="check" className="size-4" />{ready} ready</strong>
          </div>
          <ul className="party-seats" aria-label="Party members">
            {places.map((m, i) => (
              <li key={m?.characterId ?? `empty-${i}`} className={cx(!m ? 'party-empty' : m.characterId === c.id ? 'is-mine' : 'is-member')}>
                {m ? <Member m={m} party={party} heroId={c.id} /> : (
                  <><span aria-hidden="true" className="party-seat-n">{String(i + 1).padStart(2, '0')}</span><Glyph id="hero" className="size-6" />Open slot</>
                )}
              </li>
            ))}
          </ul>
          {unsupported(party.members) && <p role="status" className="party-support">No healer or buffer in this party. Bring your own draughts.</p>}
        </div>
        <footer className="party-manage">
          {leading ? (
            <Check checked={party.open} onChange={(e) => send('party.set', { open: e.target.checked })}>List in open parties</Check>
          ) : <p className="text-bone-dim">{party.open ? 'Anyone can join this party.' : 'Share the code to invite heroes.'}</p>}
          <Button size="sm" variant="danger" onClick={() => send('party.leave')}>Leave the party</Button>
        </footer>
      </section>

      <section id="party-plan" aria-labelledby="plan-title" className="party-plan">
        <header className="plan-header">
          <Spire className="size-8 text-gold" />
          <h2 ref={plan} id="plan-title" tabIndex={-1} className="scroll-mt-24">Destination</h2>
          {leading && <Link to={`/tower?floor=${party.floorId}`}><Glyph id="map" className="size-4" />View tower</Link>}
        </header>
        <Destination c={c} floorId={party.floorId} difficultyId={party.difficultyId} disabled={!leading} onChange={(to) => send('party.set', to)} />
        <dl className="plan-stats">
          <div><dt>Min. level</dt><dd className={cx(low.length > 0 && 'text-[#ff9aa9]')}>{needed}</dd></div>
          <div><dt>Boss HP</dt><dd className="text-gold">{number(boss.hp)}</dd></div>
          <div><dt>Suggested party</dt><dd className={cx(count < size && 'text-gold')}>{size} {size === 1 ? 'hero' : 'heroes'}</dd></div>
        </dl>
        <RouteChoice floor={party.floorId} quick={!!party.quick} allowed={party.canFarm}
          party change={leading && online ? quick => send('party.set', { quick }) : null} />
        <div className="plan-enemies">
          <BossCard floorId={party.floorId} className="plan-boss" label={<span className="plan-caption">Floor boss · Lv. {boss.level}</span>} />
          <Company floorId={party.floorId} quick={party.quick} />
        </div>
        <p className="plan-scale">
          <Glyph id="party" className="size-5 shrink-0 text-gold" />
          <span>{attack > 0 && <strong className="text-ember">Enemy ATK +{attack}% · </strong>}
            {scale.mixed ? <>Enemies Lv. {scale.level}. Heroes keep their stats. Low-level heroes may fall in one hit. {boss.pressure ? prompt : 'Rewards depend on contribution.'}</> : prompt}
          </span>
        </p>
        {locked && !way && <p className="text-bone-dim">You have not opened this floor yourself yet. You still earn EXP, Gold and gear here, but clearing it will not count for you.</p>}
        {instead && (
          <div role="status" className="grid justify-items-start gap-2">
            <p className="font-bold text-[#ff9aa9]">{tooLowWords(party, c.id)}</p>
            <p>
              Everyone here can enter {placeName(instead)}.
              {leading ? less > 0 && ` Your level is far above it, so it pays you ${Math.round(less * 100)}% less.` : ' The leader chooses.'}
            </p>
            {leading && <Button size="sm" onClick={goInstead}>Go to {placeName(instead)} instead</Button>}
            {way && <p>{way.words}</p>}
          </div>
        )}
        <div className="plan-actions">
          {!online && <p role="status" className="text-gold">Reconnecting to the party…</p>}
          <UnspentPoints c={c} />
          <BagRoom c={c} />
          {leading ? (
            <>
              {retry && <Button size="lg" disabled={!online || party.fighting || waiting.length > 0 || low.length > 0 || isFull(c)} onClick={() => send('party.start', { stair: retry })}>Retry at the stair · no bonuses</Button>}
              <Button variant="primary" size="lg" disabled={!online || party.fighting || waiting.length > 0 || low.length > 0 || isFull(c)} onClick={() => guide.before(() => send('party.start'))}>
                <Glyph id="tower" className="size-5" />Start the fight
              </Button>
              {party.fighting && <p role="status" className="text-sm text-bone-dim">Your party is still in a fight.</p>}
              {!party.fighting && slow.length > 0 && <p role="status" className="text-sm text-bone-dim">Waiting for {slow.length === 1 ? slow[0].name : `${slow.length} heroes`} to be ready.</p>}
            </>
          ) : way ? (
            <Button variant="primary" size="lg" to={`/tower?floor=${way.place.floorId}`} state={{ arrived: true }}>Go to {placeName(way.place)} alone</Button>
          ) : (
            <Button variant="party" size="lg" disabled={!online || (isFull(c) && !mine?.ready)} aria-pressed={!!mine?.ready} onClick={() => (mine?.ready ? send('party.ready', { ready: false }) : guide.before(() => send('party.ready', { ready: true }), 'Ready'))}>
              {mine?.ready ? <><Glyph id="check" className="size-5 text-verdigris" />You are ready</> : 'Ready'}
            </Button>
          )}
          <button type="button" className="plan-help" onClick={guide.show}>How to fight</button>
        </div>
      </section>
      {guide.guide}
    </div>
  );
}

export default function Party({ chatSlot }) {
  useTitle('Party');
  const { data: me } = useMe();
  useKeysAhead(me.character);
  const { party, list, online, error } = useParty();
  // Every other error is already shown as a toast by the connection itself.
  const replaced = error?.code === 'replaced' ? error.message : null;
  return party ? <InParty me={me} party={party} online={online} chatSlot={chatSlot} /> : <Lobby me={me} online={online} list={list} replaced={replaced} />;
}
