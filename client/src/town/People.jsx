import { useEffect, useRef, useState } from 'react';
import { CLASSES, ITEM_TEMPLATES, SLOTS, SUPERIOR, difficultyOf, floorOf, levelFor, levelsShort } from '@ascension/shared';
import { ClassIcon } from '../components/Shell.jsx';
import { Glyph, ItemIcon } from '../components/icons.jsx';
import useFace from '../lib/useFace.js';
import { Button, Slab } from '../components/ui.jsx';
import { cx, number } from '../lib/format.js';
import { useMe } from '../lib/me.js';
import { send, useParty } from '../lib/party.js';
import { net } from '../net/socket.js';
import { Panel } from './parts.jsx';
import { useMuted, useTown } from './store.js';

const rank = ({ level, classId, role }) => `Level ${level} ${CLASSES[classId].name.toLowerCase()}, ${role.toLowerCase()}`;

/** Everyone who can be seen here. `back` is the hero whose card was open, so that the keyboard returns to their row. */
export function People({ people, back, byKeys, onPick, onClose }) {
  const { party } = useParty();
  const muted = useMuted();
  const list = useRef(null);
  const mine = new Set(party?.members.map((m) => m.characterId));
  const near = (p) => (mine.has(p.characterId) ? 1 : 0);
  const sorted = [...people].sort((a, b) => near(b) - near(a) || a.name.localeCompare(b.name));
  useEffect(() => {
    if (back && byKeys.current) list.current?.querySelector(`[data-hero="${back}"]`)?.focus();
  }, [back, byKeys]);
  return (
    <Panel title="Here with you" byKeys={byKeys} onClose={onClose} closeLabel="Close the list">
      {sorted.length ? (
        <>
          <p className="-mt-3 pr-4 text-right text-sm text-bone-dim" aria-hidden="true">Best floor</p>
          <ul ref={list} className="scroll-thin min-h-0 overflow-y-auto px-1.5 pb-2">
            {sorted.map((p) => (
              <li key={p.characterId}>
                <button type="button" data-hero={p.characterId} className="town-row" onClick={() => onPick(p.characterId)}>
                  <ClassIcon id={p.classId} className="size-7 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 leading-tight font-bold">
                      <span className="truncate">{p.name}</span>
                      {p.party && <Glyph id="party" className={near(p) ? 'size-4 shrink-0 text-verdigris' : 'size-4 shrink-0 text-dusk-300'} />}
                      {p.party && <span className="sr-only">{near(p) ? ', in your party' : ', in a party'}</span>}
                    </span>
                    <span className="block text-sm leading-tight text-bone-dim">{p.role}, level {p.level}, {number(p.power)} power</span>
                  </span>
                  {muted[p.characterId] && <span className="text-sm text-[#ff9aa9]">Muted</span>}
                  <span className="sr-only">, best floor </span>
                  {p.top ? <span className="font-display text-2xl leading-none">{p.top}</span> : <span className="text-sm text-bone-dim">None yet</span>}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="scroll-thin grid min-h-0 gap-3 overflow-y-auto px-4 pt-2 pb-3">
          <p className="leading-snug text-bone-dim">You’re alone in the square. Visit Climbers’ Hall to find an open party.</p>
          <Button size="sm" variant="party" to="/party">See open parties</Button>
        </div>
      )}
    </Panel>
  );
}

/** What an invitation from here came to: { [name]: 'asking' | 'asked' | 'declined' | a sentence saying why not } */
function useAsked() {
  const [asked, setAsked] = useState({});
  useEffect(() => {
    const note = (name, what) => setAsked((a) => ({ ...a, [name]: what }));
    const off = [
      net.on('party.invited', ({ name }) => note(name, 'asked')),
      net.on('party.declined', ({ name }) => note(name, 'declined')),
      net.on('error', (m) => {
        if (m.re === 'town.invite') setAsked((a) => Object.fromEntries(Object.entries(a).map(([n, w]) => [n, w === 'asking' ? m.message : w])));
      }),
    ];
    return () => off.forEach((f) => f());
  }, []);
  return [asked, (name) => setAsked((a) => ({ ...a, [name]: 'asking' }))];
}
const NEWS = { asking: '', asked: 'Invitation sent.', declined: 'Your invitation was turned down.' };

function WornGear({ look }) {
  const gear = Object.values(SLOTS).filter(slot => ITEM_TEMPLATES[look?.[slot.id]?.id]);
  if (!gear.length) return null;
  return (
    <section className="town-inspect">
      <h3>Equipped gear</h3>
      <ul>{gear.map(slot => {
        const { id, rarity, enhance } = look[slot.id];
        const label = (enhance ? '+' + enhance + ' ' : '') + ITEM_TEMPLATES[id].name;
        return <li key={slot.id} style={{ color: `var(--color-rarity-${rarity})` }}>
          <ItemIcon art item={{ templateId: id, rarity }} className="size-9 shrink-0" />
          <span><small>{slot.name}</small>{label}</span>
        </li>;
      })}</ul>
    </section>
  );
}

export function PlayerCard({ hero, town, byKeys, onClose }) {
  const face = useFace(hero.classId, hero.look);
  const { party } = useParty();
  const muted = useMuted((s) => !!s[hero.characterId]);
  const [asked, ask] = useAsked();
  const ours = party?.members.some((m) => m.characterId === hero.characterId);
  const state = asked[hero.name];
  return (
    <Panel title={hero.name} byKeys={byKeys} onClose={onClose} closeLabel={`Close ${hero.name}’s card`}>
      <div className="scroll-thin min-h-0 overflow-y-auto px-4 pb-4">
        <div className="flex items-center gap-3">
          {face ? <img src={face} alt="" className="size-14 rounded-full border border-gold bg-dusk-800" /> : <ClassIcon id={hero.classId} className="size-10" />}
          <div>
            <p className="font-bold text-gold">{SUPERIOR[hero.job]?.name ?? CLASSES[hero.classId].name} {hero.jobLevel && ' · Job ' + hero.jobLevel}</p>
            <p className="text-sm text-bone-dim">{rank(hero)}</p>
          </div>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4">
          <div>
            <dt className="text-sm text-bone-dim">Power</dt>
            <dd className="text-lg leading-tight font-bold">{number(hero.power)}</dd>
          </div>
          <div>
            <dt className="text-sm text-bone-dim">Best floor</dt>
            <dd className="text-lg leading-tight font-bold">{hero.top || 'None yet'}</dd>
          </div>
        </dl>
        {hero.top > 0 && <p className="text-sm text-bone-dim">Cleared {floorOf(hero.top).name}</p>}
        <WornGear look={hero.look} />
        <div className="mt-4 grid grid-cols-2 gap-2">
          {ours || hero.party ? (
            <p className="col-span-2 flex items-center gap-2 font-bold">
              <Glyph id="party" className={ours ? 'size-5 text-verdigris' : 'size-5 text-dusk-300'} />
              {ours ? 'In your party' : 'Already in a party'}
            </p>
          ) : (
            <Button size="sm" variant="party" className="col-span-2" disabled={state === 'asking' || state === 'asked'} onClick={() => { ask(hero.name); town.invite(hero.characterId); }}>
              {state === 'asked' ? 'Invited' : 'Invite to party'}
            </Button>
          )}
          <Button size="sm" onClick={() => town.approach(hero.characterId)}>Walk over</Button>
          <Button size="sm" onClick={() => town.mute(hero.characterId, !muted)}>{muted ? 'Unmute' : 'Mute'}</Button>
          <Button size="sm" className="col-span-2" to={'/market?seller=' + encodeURIComponent(hero.name)}>Browse market stall</Button>
        </div>
        {party && !ours && !hero.party && levelsShort(hero.level, party.floorId, party.difficultyId) > 0 && (
          <p className="mt-2 text-sm text-[#ff9aa9]">Your party goes to floor {party.floorId}, which needs level {levelFor(party.floorId, party.difficultyId)}.</p>
        )}
        <p className={cx('mt-2 text-sm empty:hidden', NEWS[state] === undefined ? 'text-[#ff9aa9]' : 'text-bone-dim')} role="status">{!hero.party && !ours && (NEWS[state] ?? state)}</p>
      </div>
    </Panel>
  );
}

const forget = () => useTown.setState({ invite: null });

/** Someone asks this hero along. It waits at the edge and never takes the keyboard away. */
export function Invitation({ invite }) {
  const { party } = useParty();
  const { data: me } = useMe();
  const { from, code, floorId, difficultyId } = invite;
  const level = me?.character?.level;
  const short = levelsShort(level, floorId, difficultyId) > 0;
  const accept = () => {
    if (party) send('party.leave');
    send('party.join', { code });
    forget();
  };
  const decline = () => {
    send('party.decline', { code });
    forget();
  };
  return (
    <Slab as="section" glass aria-label="Party invitation" className="town-panel town-invite p-4">
      <div role="alert">
        <p className="flex items-center gap-2.5 text-lg leading-tight font-bold"><ClassIcon id={from.classId} className="size-6 shrink-0" />{from.name} asks you to join a party</p>
        <p className="mt-1.5 text-sm text-bone-dim">
          {rank(from)}. Going to floor {floorId}, {floorOf(floorId).name}, on {difficultyOf(difficultyId).name.toLowerCase()}.
          {' '}<span className={cx(short && 'text-[#ff9aa9]')}>It needs level {levelFor(floorId, difficultyId)}{short && `, and you are level ${level}, so the leader would have to choose an easier one`}.</span>
          {party && ' Joining means leaving the party you are in.'}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button size="sm" variant={short ? 'quiet' : 'party'} onClick={accept}>Join the party</Button>
        <Button size="sm" onClick={decline}>Decline</Button>
      </div>
    </Slab>
  );
}
