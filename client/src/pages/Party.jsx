import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { CLASSES, DIFFICULTIES, difficultyOf, entryBlock, floorOf, highestFor, isUnlocked, levelFor, levelsShort, partyAttackBonus, recommendedParty, recommendedPower, winPays, withinReach } from '@ascension/shared';
import BossCard, { Company, PartySize } from '../components/BossCard.jsx';
import BagRoom, { isFull } from '../components/BagRoom.jsx';
import { floorOptions } from '../components/FloorPicker.jsx';
import { useGuide } from '../components/HowToFight.jsx';
import LineUp from '../components/LineUp.jsx';
import { ClassIcon } from '../components/Shell.jsx';
import UnspentPoints from '../components/UnspentPoints.jsx';
import { Glyph } from '../components/icons.jsx';
import { Button, Select, Slab, toast } from '../components/ui.jsx';
import { cx, number } from '../lib/format.js';
import { useKeysAhead } from '../fight/keys.js';
import { useTitle } from '../lib/hooks.js';
import { useMe } from '../lib/me.js';
import { PARTY_LIMIT, send, tooLow, tooLowWords, useParty } from '../lib/party.js';
import { placeName, wayTo } from '../lib/tower.js';

/** Floor and difficulty as two dropdowns, limited to what the leader `c` can enter. */
function Destination({ c, floorId, difficultyId, onChange, disabled }) {
  return (
    <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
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
    <label className="flex min-h-11 items-center gap-3">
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
      <h2 className="text-3xl">Start a party</h2>
      <Destination c={c} {...to} onChange={setTo} />
      <p className="-mt-1 text-bone-dim">Everyone who comes along needs level {levelFor(to.floorId, to.difficultyId)}.</p>
      <Check checked={open} onChange={(e) => setOpen(e.target.checked)}>Let anyone join from the open list</Check>
      <Button type="submit" variant="primary" size="lg" disabled={!online}>Start a party</Button>
    </Slab>
  );
}

function Join({ online }) {
  const [code, setCode] = useState('');
  return (
    <Slab as="form" className="grid gap-4 p-6 sm:p-7" onSubmit={(e) => { e.preventDefault(); send('party.join', { code }); }}>
      <h2 className="text-3xl">Join with a code</h2>
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor="code" className="mb-1.5 block font-bold">Party code</label>
          <div className="slab slab-field [--cut:8px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]">
            <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} minLength={5} maxLength={5} required autoComplete="off" autoCapitalize="characters" spellCheck={false} className="h-12 w-full bg-transparent px-4 text-lg font-bold tracking-[0.18em] outline-none" />
          </div>
        </div>
        <Button type="submit" disabled={!online || code.length < 5}>Join</Button>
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
                  <Button size="sm" disabled={full || !online} aria-label={`Join ${leader?.name}’s party`} onClick={() => send('party.join', { code: p.code })}>{full ? 'Full' : 'Join'}</Button>
                </Slab>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="max-w-md text-bone-dim">No party is open right now. Start one and leave it open, and others can find you here.</p>
      )}
    </section>
  );
}

function Lobby({ me, online, list, replaced }) {
  return (
    <div className="party-hall mx-auto w-full max-w-6xl px-4 py-5 lg:px-8 lg:py-7">
      <h1 className="room-heading text-4xl sm:text-5xl">Climb together</h1>
      <p className="mt-2 mb-5 max-w-2xl text-base text-bone-dim">Bring up to {PARTY_LIMIT} heroes. Larger parties face tougher enemies.</p>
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
    <div className="flex items-center gap-4">
      <p>
        <span className="block text-sm text-bone-dim">Party code</span>
        <span className="font-display text-5xl leading-none tracking-wide text-ember select-all">{code}</span>
      </p>
      <Button size="sm" onClick={copy}>Copy</Button>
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
  return (
    <div className="text-sm leading-snug">
      <p className="truncate font-display text-xl leading-tight" title={m.name}>{m.name}</p>
      <p className="text-bone-dim"><span className={cx(low && 'font-bold text-[#ff9aa9]')}>Lv {m.level}</span> {CLASSES[m.classId].name}</p>
      <p className="text-bone-dim">{m.role} · {number(m.power)} power</p>
      <p className={cx('mt-1 font-bold', tone)}>{words}</p>
      {party.leaderId === heroId && m.characterId !== heroId && (
        <button type="button" className="min-h-8 text-sm text-bone-dim underline underline-offset-4 hover:text-bone" aria-label={`Remove ${m.name} from the party`} onClick={() => send('party.kick', { characterId: m.characterId })}>Remove</button>
      )}
    </div>
  );
}

function InParty({ me, party, online }) {
  const c = me.character;
  const guide = useGuide(c, party.floorId);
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
  const wanted = recommendedPower(party.floorId, party.difficultyId);
  const count = party.members.length;
  const attack = Math.round(partyAttackBonus(count) * 100);

  return (
    <div className="mx-auto grid w-full max-w-[1500px] flex-1 gap-8 px-4 py-6 lg:grid-cols-[1fr_27rem] lg:px-6">
      <section aria-labelledby="party-title" className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 id="party-title" className="text-5xl">{leading ? 'Your party' : `${party.members.find((m) => m.characterId === party.leaderId)?.name}’s party`}</h1>
          <Code code={party.code} />
        </div>
        {!online && <div className="mt-5"><Offline /></div>}
        <div className="mt-4 flex items-center gap-3 border-y border-dusk-700 py-2 text-sm font-bold">
          <span className="text-gold">{count} / {PARTY_LIMIT} heroes</span>
          <span className="text-verdigris">{count - waiting.length} ready</span>
          {attack > 0 && <span className="ml-auto text-ember">Enemy ATK +{attack}%</span>}
        </div>
        <div className="relative my-3 aspect-[3.4] max-h-64 bg-[radial-gradient(50%_60%_at_50%_58%,#4a3568_0%,transparent_100%)]" aria-hidden="true">
          <LineUp heroes={party.members.map((m) => ({ classId: m.classId, look: m.look, lit: m.ready || m.characterId === party.leaderId, clip: m.ready ? 'guard' : undefined, clipKey: m.ready }))} />
        </div>
        <button type="button" className="mb-3 min-h-10 border border-dusk-700 bg-dusk-900/80 text-sm font-bold text-gold lg:hidden" onClick={() => {
          plan.current.focus({ preventScroll: true });
          plan.current.scrollIntoView({ block: 'start' });
        }}>Floor {party.floorId} · {leading ? 'Fight settings' : 'Ready check'} ↓</button>
        <ul className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4" aria-label="Party members">
          {places.map((m, i) => (
            <li key={m?.characterId ?? `empty-${i}`} className={cx('min-w-0 border bg-dusk-900/70 px-1.5 py-2', !m ? 'hidden items-center justify-center border-dashed border-dusk-700 sm:flex' : m.characterId === c.id ? 'border-ember/70' : 'border-dusk-600')}>
              {m ? <Member m={m} party={party} heroId={c.id} /> : <p className="text-sm text-dusk-300">Open place</p>}
            </li>
          ))}
        </ul>
        <p role="status" className="mt-5 min-h-6 text-bone-dim sm:text-center lg:mb-auto">{unsupported(party.members) && 'Nobody here is a healer or a buffer, so everyone has to look after themselves.'}</p>
      </section>

      <Slab as="section" aria-labelledby="plan-title" className="flex flex-col gap-3 self-start p-5">
        <h2 ref={plan} id="plan-title" tabIndex={-1} className="scroll-mt-24 text-3xl">Where to</h2>
        <Destination c={c} floorId={party.floorId} difficultyId={party.difficultyId} disabled={!leading} onChange={(to) => send('party.set', to)} />
        <BossCard floorId={party.floorId} />
        <Company floorId={party.floorId} />
        <PartySize floorId={party.floorId} />
        <p>
          {low.length ? `A power of ${number(wanted)} is recommended.` : `Every hero needs level ${needed}, and ${number(wanted)} power is recommended.`}{' '}
          {party.members.length < size && <span className="text-gold">You are {size - party.members.length} short of the party it was built for.</span>}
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
        {leading && <Check checked={party.open} onChange={(e) => send('party.set', { open: e.target.checked })}>Let anyone join from the open list</Check>}
        <div className="grid gap-3">
          <UnspentPoints c={c} />
          <BagRoom c={c} />
          {leading ? (
            <>
              {retry && <Button size="lg" disabled={!online || party.fighting || waiting.length > 0 || low.length > 0 || isFull(c)} onClick={() => send('party.start', { stair: retry })}>Retry at the stair · no bonuses</Button>}
              <Button variant="primary" size="lg" disabled={!online || party.fighting || waiting.length > 0 || low.length > 0 || isFull(c)} onClick={() => guide.before(() => send('party.start'))}>Start the fight</Button>
              {party.fighting && <p role="status" className="text-sm text-bone-dim">Your party is still in a fight.</p>}
              {!party.fighting && slow.length > 0 && <p role="status" className="text-sm text-bone-dim">Waiting for {slow.map((m) => m.name).join(', ')} to be ready.</p>}
            </>
          ) : way ? (
            <Button variant="primary" size="lg" to={`/tower?floor=${way.place.floorId}`} state={{ arrived: true }}>Go to {placeName(way.place)} alone</Button>
          ) : (
            <Button variant={mine?.ready ? 'quiet' : 'primary'} size="lg" disabled={!online || (isFull(c) && !mine?.ready)} aria-pressed={!!mine?.ready} onClick={() => (mine?.ready ? send('party.ready', { ready: false }) : guide.before(() => send('party.ready', { ready: true }), 'Ready'))}>
              {mine?.ready ? <><Glyph id="check" className="size-5 text-verdigris" />You are ready</> : 'Ready'}
            </Button>
          )}
          <div className="flex items-center justify-between gap-4">
            <Button size="sm" onClick={() => send('party.leave')}>Leave the party</Button>
            <button type="button" className="min-h-8 font-bold text-ember underline underline-offset-4" onClick={guide.show}>How to fight</button>
          </div>
          {leading && <Link to={`/tower?floor=${party.floorId}`} className="text-sm text-bone-dim underline underline-offset-4">Look at this floor on the tower</Link>}
        </div>
      </Slab>
      {guide.guide}
    </div>
  );
}

export default function Party() {
  useTitle('Party');
  const { data: me } = useMe();
  useKeysAhead(me.character);
  const { party, list, online, error } = useParty();
  // Every other error is already shown as a toast by the connection itself.
  const replaced = error?.code === 'replaced' ? error.message : null;
  return party ? <InParty me={me} party={party} online={online} /> : <Lobby me={me} online={online} list={list} replaced={replaced} />;
}
