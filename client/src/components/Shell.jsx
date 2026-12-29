import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { CHARACTER_LIMIT, CLASSES, PARTY_LIMIT, floorOf, levelsShort, shortAddress } from '@ascension/shared';
import { api } from '../lib/api.js';
import { cx, number } from '../lib/format.js';
import { setMe, useMe } from '../lib/me.js';
import { send, tooLowWords, useParty } from '../lib/party.js';
import { net } from '../net/socket.js';
import hall from '../assets/rooms/hall.webp';
import { Glyph, ItemIcon, Spire } from './icons.jsx';
import AudioSettings from './AudioSettings.jsx';
import Experience from './Experience.jsx';
import { Button, Dialog, Loading, Money, Slab, toast } from './ui.jsx';

/** What a hero has with them everywhere. The Tower, the forge and the market are places: their doors are in town. */
const LINKS = [['/town', 'Town', 'town'], ['/party', 'Party', 'party'], ['/arena', 'Arena', 'arena'], ['/hero', 'Hero', 'hero']];
const WEAPON = { warrior: 'en.sword', assassin: 'en.daggers', mage: 'en.staff', cleric: 'en.mace', bard: 'en.lute', archer: 'en.bow', necromancer: 'en.grimoire' };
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
function HeroMenu({ me, town }) {
  const [deleting, setDeleting] = useState(null);
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const trigger = useRef(null);
  const c = me.character;
  const signOut = useSignOut();
  const select = useMutation({
    mutationFn: (id) => api.post(`/characters/${id}/select`),
    onSuccess: ({ me: next }) => {
      setMe(next);
      net.takeOver();
      setOpen(false);
      trigger.current?.focus();
      toast(`Now playing ${next.character.name}`, 'good');
    },
    onError: (e) => toast(e.message, 'bad'),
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
    <div ref={box} className="relative shrink-0" onBlur={(e) => e.relatedTarget && !box.current.contains(e.relatedTarget) && setOpen(false)}>
      <button ref={trigger} type="button" className="slab slab-btn hero-switch flex min-h-11 items-center gap-1.5 px-2 text-left sm:gap-2.5 sm:px-3" aria-label={`Your heroes: ${c.name}, level ${c.level}`} aria-expanded={open} aria-controls="hero-menu" onClick={() => setOpen(!open)}>
        {town ? <span className="town-portrait">
          <ClassIcon id={c.classId} className="size-5" />
          <Suspense fallback={null}><TownPortrait character={c} /></Suspense>
        </span> : <ClassIcon id={c.classId} className="size-5 shrink-0 sm:size-7" />}
        <span className="leading-none">
          <span className="hidden max-w-28 truncate font-bold min-[30rem]:block md:max-w-24 lg:max-w-32 xl:max-w-40">{c.name}</span>
          <span className="text-sm whitespace-nowrap text-gold"><span className="hidden min-[30rem]:inline">Level </span><span className="min-[30rem]:hidden">Lv </span>{c.level}</span>
        </span>
        <svg aria-hidden="true" className={cx('size-3 text-bone-dim transition-transform', open && 'rotate-180')} viewBox="0 0 12 12"><path d="m1 4 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
      </button>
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
            <AudioSettings />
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
export function PartyStrip({ party, heroId, tower = false }) {
  const mine = party.members.find((m) => m.characterId === heroId);
  const leading = party.leaderId === heroId;
  const waiting = party.members.filter((m) => m.characterId !== party.leaderId && !m.ready).length;
  const low = tooLowWords(party, heroId);
  const ready = mine && !leading && !mine.ready && !levelsShort(mine.level, party.floorId, party.difficultyId);
  if (tower) {
    return (
      <section aria-label="Your party" className="tower-party">
        <Glyph id="party" className="tower-party-icon" />
        <div>
          <p><strong>Party {party.members.length}/{PARTY_LIMIT}</strong><span>Floor {party.floorId}</span></p>
          <p className={low ? 'text-[#ff9aa9]' : 'text-bone-dim'}>{low ?? (party.members.length === 1 ? 'Waiting for heroes' : waiting ? `${waiting} not ready` : 'Everyone ready')}</p>
        </div>
        {ready && <Button size="sm" variant="primary" onClick={() => send('party.ready', { ready: true })}>Ready</Button>}
        <Button size="sm" to="/party">Open party</Button>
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
        {ready && <Button size="sm" variant="primary" onClick={() => send('party.ready', { ready: true })}>Ready</Button>}
        <Button size="sm" to="/party">Open party</Button>
      </div>
    </section>
  );
}

/** What waits behind a menu entry, as a number on it. */
function Waiting({ n, what, className }) {
  if (!n) return null;
  return (
    <span className={cx('grid h-5 min-w-5 place-items-center bg-ember px-1 text-sm leading-none font-bold text-dusk-950 [clip-path:polygon(5px_0,calc(100%-5px)_0,100%_5px,100%_calc(100%-5px),calc(100%-5px)_100%,5px_100%,0_calc(100%-5px),0_5px)]', className)}>
      {n}
      <span className="sr-only"> {what}</span>
    </span>
  );
}

function NavIcon({ id }) {
  const paths = {
    town: 'M2 11 12 3l10 8M5 9v11h5v-6h4v6h5V9M16 6V4h3v5',
    party: 'M8 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM3 20v-1a7 5 0 0 1 14 0v1ZM17 5a3 3 0 0 1 0 6m1 3q4 1 4 6',
    arena: 'M3 3l5 1 12 13-3 3L4 8ZM14 19l5-5M18 18l3 3M14 8l3-4 4-1-1 5-4 3M9 14l-5 6-1-1 5-6M5 13l6 6',
    hero: 'm12 2 8 3v7q-1 6-8 10-7-4-8-10V5Zm0 5 3 4-3 5-3-5Z',
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 lg:size-[1.375rem]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d={paths[id]} />
    </svg>
  );
}

function MainNav({ waiting, mobile = false }) {
  const here = useLocation();
  return (
    <nav aria-label="Main" className={mobile ? 'game-dock fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 pb-[env(safe-area-inset-bottom)] md:hidden' : 'hidden h-full md:flex'}>
      {LINKS.map(([to, label, icon]) => (
        <NavLink key={to} to={to} state={to === '/hero' ? { behind: here } : undefined} className="game-link">
          <NavIcon id={icon} />
          <span>{label}</span>
          <Waiting {...waiting[to]} className="absolute top-1 left-[calc(50%+0.6rem)] md:static" />
        </NavLink>
      ))}
    </nav>
  );
}

/** `wallet` is shown in the header, left of the hero: a button at most 44 px wide on a phone. */
export default function Shell({ wallet = null }) {
  const { data: me } = useMe();
  const { pathname } = useLocation();
  const { party } = useParty();
  // When the session is over, the socket hears of it a moment before the route that leads to the sign-in page.
  if (!me) return null;
  const c = me.character;
  const room = pathname === '/party' && hall;
  const waiting = { '/hero': { n: c.points, what: c.points === 1 ? 'skill point to spend' : 'skill points to spend' } };
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 bg-bone px-4 py-2 text-dusk-950 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <header className={cx('game-header sticky top-0 z-20', pathname === '/town' && 'is-in-town')}>
        <div className="mx-auto flex h-16 max-w-[120rem] items-center gap-2 px-3 sm:gap-4 sm:px-4 lg:px-6 xl:gap-8">
          <Link to="/town" className="flex shrink-0 items-center gap-2.5 text-bone no-underline" aria-label="The Ascension, back to town">
            <Spire className="size-9 text-gold sm:size-11" />
            <span className="hidden font-display text-[1.65rem] leading-none tracking-[.035em] whitespace-nowrap xl:block">The Ascension</span>
          </Link>
          <MainNav waiting={waiting} />
          <Experience character={c} />
          <div className="game-account ml-auto flex items-center gap-2 sm:gap-3 lg:gap-4">
            <Money amount={c.gold} compact={c.gold >= COMPACT_GOLD_AT} className="game-gold sm:text-lg" />
            {wallet}
            <HeroMenu me={me} town={pathname === '/town'} />
          </div>
        </div>
      </header>
      {me.fight && pathname !== '/tower' && (
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-dusk-800 px-4 py-2 text-center">
          <p>Your fight on floor {me.fight.floorId}, {floorOf(me.fight.floorId).name}, is still going.</p>
          <Button to={`/fight/${me.fight.id}`} variant="primary" size="sm">Return to the fight</Button>
        </div>
      )}
      {party && !me.fight && pathname !== '/party' && pathname !== '/tower' && <PartyStrip party={party} heroId={c.id} />}
      <main id="main" tabIndex={-1} className="relative isolate flex flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] outline-none md:pb-0">
        {room && <div key={room} className="room" aria-hidden="true"><img src={room} alt="" onLoad={(e) => e.currentTarget.classList.add('is-here')} /></div>}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
      <MainNav waiting={waiting} mobile />
    </div>
  );
}
