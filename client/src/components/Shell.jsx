import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { CHARACTER_LIMIT, CLASSES, PARTY_LIMIT, SUPERIOR, floorOf, levelsShort, shortAddress } from '@ascension/shared';
import { api } from '../lib/api.js';
import { cx, number } from '../lib/format.js';
import { setMe, useMe } from '../lib/me.js';
import { useSelectHero } from '../lib/useSelectHero.js';
import { send, tooLowWords, useParty } from '../lib/party.js';
import { net } from '../net/socket.js';
import hall from '../assets/rooms/hall.webp';
import { Glyph, ItemIcon } from './icons.jsx';
import canDraw from '../town/canDraw.js';
import FieldActions from './FieldActions.jsx';
import './field.css';
import AudioSettings from './AudioSettings.jsx';
import FullScreenButton from './FullScreenButton.jsx';
import { GraphicsSettings, HudSettings, PerformanceSettings, useExplorationHud } from './ExplorationHud.jsx';
import Experience from './Experience.jsx';
import { Button, Dialog, Loading, Money, Slab, toast } from './ui.jsx';

const WEAPON = { monk: 'en.knuckles', warrior: 'en.sword', assassin: 'en.daggers', mage: 'en.staff', cleric: 'en.mace', bard: 'en.lute', archer: 'en.bow', necromancer: 'en.grimoire' };
const COMPACT_GOLD_AT = 100_000;

export const ClassIcon = ({ id, className = 'size-7' }) => <ItemIcon item={{ templateId: WEAPON[id], rarity: 'common' }} className={className} style={{ color: 'var(--color-bone)' }} />;

/** Sign out, dropping everything cached for this account. */
export function useSignOut() {
  const go = useNavigate();
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      go('/', { replace: true });
      setMe(null);
    },
    onError: (e) => toast(e.message, 'bad'),
  });
}

function DeleteHero({ hero, current, onClose }) {
  const [name, setName] = useState('');
  const remove = useMutation({
    mutationFn: () => api.post(`/characters/${hero.id}/delete`, { name }),
    onSuccess: ({ me }) => {
      setMe(me);
      if (current !== me.character?.id && me.character) net.takeOver();
      onClose();
      toast(`${hero.name} deleted.${current === hero.id && me.character ? ` Now playing ${me.character.name}.` : ''}`, 'good');
    },
    onError: (error) => toast(error.message, 'bad'),
  });

  return (
    <Dialog open title="Delete character?" onClose={onClose} actions={(
      <>
        <Button size="sm" disabled={remove.isPending} onClick={onClose}>Cancel</Button>
        <Button size="sm" variant="danger" busy={remove.isPending} disabled={name !== hero.name} onClick={() => remove.mutate()}>Delete character</Button>
      </>
    )}>
      <div className="mb-4 flex items-center gap-3 border-y border-dusk-600 bg-dusk-950/50 p-3">
        <ClassIcon id={hero.classId} className="size-11 shrink-0" />
        <div>
          <strong className="block text-xl wrap-anywhere text-gold">{hero.name}</strong>
          <span className="text-sm text-bone-dim">Level {hero.level} {CLASSES[hero.classId].name} · Job {hero.jobLevel}</span>
        </div>
      </div>
      <p><strong className="text-blood">This is permanent.</strong> You’ll lose this hero’s progress, equipment, cards, gold and everything in their bag.</p>
      <p className="mt-2 text-sm text-bone-dim">Your account, linked wallets and other heroes will stay intact.</p>
      <label className="mt-5 block">
        Type <strong className="wrap-anywhere text-gold">{hero.name}</strong> exactly to confirm
        <span className="slab slab-field mt-2 block [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]">
          <input className="h-12 w-full bg-transparent px-3 text-bone outline-none" value={name} onChange={(e) => setName(e.target.value)} disabled={remove.isPending} autoCapitalize="none" autoComplete="off" spellCheck={false} />
        </span>
      </label>
      {remove.isError && <p role="alert" className="mt-3 text-blood">{remove.error.message}</p>}
    </Dialog>
  );
}

const TownPortrait = lazy(() => import('../town/TownPortrait.jsx'));
function HeroMenu({ me, inTown }) {
  const [deleting, setDeleting] = useState(null);
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const trigger = useRef(null);
  const c = me.character;
  const signOut = useSignOut();
  const select = useSelectHero(() => {
    setOpen(false);
    trigger.current?.focus();
  });
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => !box.current.contains(e.target) && setOpen(false);
    const key = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); // this press is spent: nothing else closes with it
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  return (
    <div ref={box} className="field-profile" onBlur={(e) => e.relatedTarget && !box.current.contains(e.relatedTarget) && setOpen(false)}>
      <button ref={trigger} type="button" className="hero-switch" title={`${c.name} · Switch hero`} aria-label={`Your heroes: ${c.name}, level ${c.level}`} aria-expanded={open} aria-controls="hero-menu" onClick={() => setOpen(!open)}>
        <span className="field-medallion">
          <span className="town-portrait">
            <ClassIcon id={c.classId} className="size-6" />
            {canDraw() && <Suspense fallback={null}><TownPortrait character={c} live={inTown} /></Suspense>}
          </span>
          <b>{c.level}</b>
        </span>
        <span className="field-name">
          <strong>{c.name}</strong>
          <span>{SUPERIOR[c.job]?.name ?? CLASSES[c.classId].name}</span>
          <svg aria-hidden="true" viewBox="0 0 12 12"><path d="m1 4 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        </span>
      </button>
      {inTown && <div className="field-vitals">
        <span className="field-hp" title="Max health"><b>HP</b>{number(c.stats.hp)}</span>
        <span className="field-mp" title="Max mana"><b>MP</b>{number(c.stats.mana)}</span>
      </div>}
      <Experience character={c} />
      {open && (
        <Slab id="hero-menu" className="absolute top-full right-0 z-30 mt-3.5 flex max-h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] w-[min(21rem,100vw-2rem)] flex-col md:max-h-[calc(100dvh-5rem)] [--edge:var(--color-brass)]">
          <div className="scroll-thin min-h-0 overflow-y-auto p-4">
            <h2 className="mb-3 text-3xl">Your heroes</h2>
            {c.gold >= COMPACT_GOLD_AT && <Money amount={c.gold} className="mb-3 lg:hidden" />}
            <ul className="grid gap-2">
              {me.characters.map((h) => (
                <li key={h.id} className="flex items-stretch gap-1.5">
                  <button type="button" aria-pressed={h.id === c.id} disabled={select.isPending} onClick={() => (h.id === c.id ? setOpen(false) : select.mutate(h.id))} className="slab slab-btn flex min-h-12 min-w-0 flex-1 items-center gap-3 px-3 text-left">
                    <ClassIcon id={h.classId} className="size-7" />
                    <span className="min-w-0 flex-1 py-2">
                      <span className="block leading-tight font-bold wrap-anywhere">{h.name}</span>
                      <span className="block text-sm text-bone-dim">
                        Level {h.level} {CLASSES[h.classId].name.toLowerCase()}
                      </span>
                      {h.id === c.id && <span className="block text-sm text-gold">{c.expToNext ? `${number(c.exp)} / ${number(c.expToNext)} EXP` : 'Highest level reached'}</span>}
                    </span>
                    {h.id === c.id && <Glyph id="check" className="size-5 text-verdigris" />}
                  </button>
                  <button type="button" className="flex min-h-11 min-w-12 flex-col items-center justify-center gap-1 rounded-sm text-xs text-bone-dim hover:bg-blood/10 hover:text-blood focus-visible:text-blood" aria-label={`Delete ${h.name}`} aria-haspopup="dialog" disabled={select.isPending} onClick={() => {
                    setOpen(false);
                    setDeleting(h);
                  }}>
                    <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                    </svg>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-4 grid gap-2 border-t border-dusk-700 pt-4">
              {me.characters.length < CHARACTER_LIMIT && <Button to="/create" size="sm">Create another hero</Button>}
              <Button to="/vault" size="sm" onClick={() => setOpen(false)}>Open the Vault</Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="min-w-0 wrap-anywhere text-dusk-300">{me.email ?? me.wallets.map((w) => shortAddress(w.address)).join(', ')}</p>
              <Button size="sm" className="shrink-0" busy={signOut.isPending} onClick={() => signOut.mutate()}>Sign out</Button>
            </div>
          </div>
        </Slab>
      )}
      {deleting && <DeleteHero hero={deleting} current={c.id} onClose={() => {
        setDeleting(null);
        trigger.current?.focus();
      }} />}
    </div>
  );
}

/** Where the party stands, on every screen but its own. */
export function PartyStrip({ party, heroId, tower = false, inTown = false }) {
  const mine = party.members.find((m) => m.characterId === heroId);
  const leading = party.leaderId === heroId;
  const waiting = party.members.filter((m) => m.characterId !== party.leaderId && !m.ready).length;
  const low = tooLowWords(party, heroId);
  const ready = mine && !leading && !mine.ready && !levelsShort(mine.level, party.floorId, party.difficultyId);
  if (tower || inTown) {
    return (
      <section aria-label="Your party" className={inTown ? 'field-party' : 'tower-party'}>
        <Glyph id="party" className="tower-party-icon" />
        <div>
          <p><strong>Party {party.members.length}/{PARTY_LIMIT}</strong><span>Floor {party.floorId}</span></p>
          <p className={low ? 'text-[#ff9aa9]' : 'text-bone-dim'}>{low ?? (party.members.length === 1 ? 'Waiting for heroes' : waiting ? `${waiting} not ready` : 'Everyone ready')}</p>
        </div>
        {ready && <Button size="sm" variant="party" onClick={() => send('party.ready', { ready: true })}>Ready</Button>}
        <Button size="sm" variant="party" to="/party">Open party</Button>
      </section>
    );
  }
  return (
    <section aria-label="Your party" className="relative z-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-b border-verdigris/30 bg-dusk-900 px-4 py-2 max-sm:text-center">
      <ul className="hidden gap-1.5 sm:flex">
        {party.members.map((m) => (
          <li key={m.characterId} title={m.name} className={cx(!m.online && 'opacity-40')}>
            <ClassIcon id={m.classId} className="size-6" />
            <span className="sr-only">{m.name}{m.online ? '' : ', disconnected'}</span>
          </li>
        ))}
      </ul>
      <p className="min-w-0 leading-snug">
        Party for floor {party.floorId}, {floorOf(party.floorId).name}.{' '}
        <span className={low ? 'text-[#ff9aa9]' : 'text-bone-dim'}>{low ?? (party.members.length === 1 ? 'Nobody has joined yet.' : waiting ? `Waiting for ${waiting} to be ready.` : 'Everyone is ready.')}</span>
      </p>
      <div className="flex shrink-0 gap-2">
        {ready && <Button size="sm" variant="party" onClick={() => send('party.ready', { ready: true })}>Ready</Button>}
        <Button size="sm" variant="party" to="/party">Open party</Button>
      </div>
    </section>
  );
}

function FieldTools({ character, wallet, hud }) {
  const [settings, setSettings] = useState(false);
  return (
    <div className="field-tools">
      <Money amount={character.gold} compact={character.gold >= COMPACT_GOLD_AT} className="field-gold" />
      {wallet}
      <button type="button" className="field-settings" aria-label="Settings" aria-haspopup="dialog" title="Settings" onClick={() => setSettings('display')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" fillRule="evenodd" d="m10 1 4 0 .7 2.8 1.9.8L19 3.2 21.8 6l-1.5 2.5.7 1.8 2 .5v3.4l-2.3.6-.8 1.9 1.3 2.2-2.8 2.7-2.3-1.4-1.6.7L14 23h-4l-.6-2.3-1.9-.9-2.4 1.4-2.6-2.7 1.4-2.3-.8-1.8-2.1-.5v-3.8l2.4-.6.7-1.7-1.3-2.3 2.7-2.7 2.3 1.4 1.7-.7ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" />
          <circle cx="12" cy="12" r="2.5" fill="#66d8cb" />
        </svg>
      </button>
      {settings && <Dialog open title="Settings" onClose={() => setSettings(false)} className="display-sheet">
        <div className="settings-pages">
          <button type="button" aria-pressed={settings === 'display'} onClick={() => setSettings('display')}>Display</button>
          <button type="button" aria-pressed={settings === 'sound'} onClick={() => setSettings('sound')}>Sound &amp; HUD</button>
        </div>
        <Button className="settings-done" size="sm" onClick={() => setSettings(false)}>Done</Button>
        <div className="settings-content">
          {settings === 'display' ? <>
            <PerformanceSettings />
            <div>
              <GraphicsSettings />
              <FullScreenButton label className="slab slab-btn mt-3 flex min-h-10 w-full items-center justify-center gap-2" onSelect={() => setSettings(false)} />
            </div>
          </> : <>
            <AudioSettings />
            <HudSettings hud={hud} />
          </>}
        </div>
      </Dialog>}
    </div>
  );
}

export default function Shell({ wallet = null }) {
  const { data: me } = useMe();
  const { pathname } = useLocation();
  const hud = useExplorationHud(pathname === '/tower' || pathname === '/town' ? pathname : null);
  const { party } = useParty();
  if (!me) return null;
  const c = me.character;
  const inTown = pathname === '/town' && canDraw();
  const room = pathname === '/party' && hall;
  const profile = <HeroMenu me={me} inTown={inTown} />;
  const actions = <FieldActions character={c} inTown={inTown} />;
  const tools = <FieldTools character={c} wallet={wallet} hud={hud} />;
  const status = me.fight && pathname !== '/tower' ? (
    <div className="field-return">
      <span>{floorOf(me.fight.floorId).name} · Floor {me.fight.floorId}</span>
      <Button to={`/fight/${me.fight.id}`} size="sm" variant="primary">Return to the fight</Button>
    </div>
  ) : party && pathname !== '/party' && pathname !== '/tower' && (
    <PartyStrip party={party} heroId={c.id} inTown={inTown} />
  );
  return (
    <div className="flex min-h-dvh flex-col" data-hud={hud.mode} data-resting={hud.idle || undefined}>
      <a href="#main" className="sr-only z-50 bg-bone px-4 py-2 text-dusk-950 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      {!inTown && <>
        <header className="field-tray">{profile}{actions}{tools}</header>
        {status}
      </>}
      <main id="main" tabIndex={-1} className="relative isolate flex flex-1 flex-col outline-none">
        {room && <div key={room} className="room" aria-hidden="true"><img src={room} alt="" onLoad={(e) => e.currentTarget.classList.add('is-here')} /></div>}
        <Suspense fallback={<Loading />}>
          <Outlet context={{ profile, actions, tools, status, hud }} />
        </Suspense>
      </main>
    </div>
  );
}
