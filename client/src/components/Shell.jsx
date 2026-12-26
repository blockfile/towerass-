import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router';
import { CHARACTER_LIMIT, CLASSES, floorOf, levelsShort, shortAddress } from '@ascension/shared';
import { api } from '../lib/api.js';
import { cx } from '../lib/format.js';
import { setMe, useMe } from '../lib/me.js';
import { send, tooLowWords, useParty } from '../lib/party.js';
import { net } from '../net/socket.js';
import forge from '../assets/rooms/forge.webp';
import hall from '../assets/rooms/hall.webp';
import inn from '../assets/rooms/inn.webp';
import market from '../assets/rooms/market.webp';
import { Glyph, ItemIcon } from './icons.jsx';
import { Bar, Button, Loading, Money, Slab, toast } from './ui.jsx';

/** What a hero has with them everywhere. The Tower, the forge and the market are places: their doors are in town. */
const LINKS = [['/party', 'Party', 'party'], ['/hero', 'Hero', 'hero']];
/** The house in town a page belongs to, seen behind it. The Tower, the town and the Vault draw their own picture. */
const ROOMS = { '/party': hall, '/hero': inn, '/still': market, '/market': market, '/forge': forge };
const WEAPON = { warrior: 'en.sword', assassin: 'en.daggers', mage: 'en.staff', cleric: 'en.mace', bard: 'en.lute' };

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

function HeroMenu({ me }) {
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
    <div ref={box} className="relative" onBlur={(e) => e.relatedTarget && !box.current.contains(e.relatedTarget) && setOpen(false)}>
      <button ref={trigger} type="button" className="slab slab-btn flex h-11 items-center gap-2.5 px-3 [--cut:8px]" aria-label={`Your heroes: ${c.name}, level ${c.level}`} aria-expanded={open} aria-controls="hero-menu" onClick={() => setOpen(!open)}>
        <ClassIcon id={c.classId} className="size-6" />
        <span className="hidden max-w-36 truncate font-bold sm:block">{c.name}</span>
        <span className="text-sm whitespace-nowrap text-bone-dim">
          <span className="sr-only">, level </span>
          <span className="hidden sm:inline md:hidden xl:inline" aria-hidden="true">Level </span>
          {c.level}
        </span>
      </button>
      {open && (
        <Slab id="hero-menu" className="absolute right-0 z-30 mt-2 flex max-h-[calc(100dvh-9rem-env(safe-area-inset-bottom))] w-76 flex-col md:max-h-[calc(100dvh-5rem)] [--edge:var(--color-dusk-500)]">
          <div className="scroll-thin min-h-0 overflow-y-auto p-4">
            <h2 className="mb-3 text-2xl">Your heroes</h2>
            <ul className="grid gap-2">
              {me.characters.map((h) => (
                <li key={h.id}>
                  <button type="button" aria-pressed={h.id === c.id} disabled={select.isPending} onClick={() => (h.id === c.id ? setOpen(false) : select.mutate(h.id))} className="slab slab-btn flex min-h-12 w-full items-center gap-3 px-3 text-left">
                    <ClassIcon id={h.classId} className="size-7" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate leading-tight font-bold">{h.name}</span>
                      <span className="block text-sm text-bone-dim">
                        Level {h.level} {CLASSES[h.classId].name.toLowerCase()}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-4 grid gap-2">
              {me.characters.length < CHARACTER_LIMIT && <Button to="/create" size="sm">Create another hero</Button>}
              <Button to="/vault" size="sm" onClick={() => setOpen(false)}>Open the Vault</Button>
              <Button size="sm" busy={signOut.isPending} onClick={() => signOut.mutate()}>Sign out</Button>
            </div>
            <p className="mt-3 truncate text-sm text-dusk-300">{me.email ?? me.wallets.map((w) => shortAddress(w.address)).join(', ')}</p>
          </div>
        </Slab>
      )}
    </div>
  );
}

/** Where the party stands, on every screen but its own. */
function PartyStrip({ party, heroId }) {
  const mine = party.members.find((m) => m.characterId === heroId);
  const leading = party.leaderId === heroId;
  const waiting = party.members.filter((m) => m.characterId !== party.leaderId && !m.ready).length;
  const low = tooLowWords(party, heroId);
  return (
    <section aria-label="Your party" className="relative z-10 flex items-center justify-between gap-x-5 bg-dusk-900 px-4 py-2 sm:justify-center">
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
        {mine && !leading && !mine.ready && !levelsShort(mine.level, party.floorId, party.difficultyId) && <Button size="sm" variant="primary" onClick={() => send('party.ready', { ready: true })}>Ready</Button>}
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

const navClass = ({ isActive }) => cx('relative flex items-center justify-center gap-2 px-3 no-underline lg:px-4 transition-colors', isActive ? 'text-bone' : 'text-dusk-300 hover:text-bone');

/** `wallet` is shown in the header, left of the hero: a button at most 44 px wide on a phone. */
export default function Shell({ wallet = null }) {
  const { data: me } = useMe();
  const { pathname } = useLocation();
  const way = useNavigationType();
  const { party } = useParty();
  // A page opens at its top. Only the browser's own "back" returns to where it was left.
  useLayoutEffect(() => {
    if (way !== 'POP') window.scrollTo(0, 0);
  }, [pathname]);
  // When the session is over, the socket hears of it a moment before the route that leads to the sign-in page.
  if (!me) return null;
  const c = me.character;
  const room = ROOMS[pathname];
  const waiting = { '/hero': { n: c.points, what: c.points === 1 ? 'skill point to spend' : 'skill points to spend' } };
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 bg-bone px-4 py-2 text-dusk-950 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <header className="sticky top-0 z-20 bg-dusk-950">
        <div className="flex h-16 items-center gap-3 px-4 max-[22rem]:gap-2 max-[22rem]:px-3 lg:px-6">
          <Link to="/town" className="flex items-center gap-2.5 text-bone no-underline" aria-label="The Ascension, back to town">
            <Glyph id="tower" className="size-8 text-ember" />
            <span className="hidden font-display text-[1.75rem] leading-none whitespace-nowrap xl:block">The Ascension</span>
          </Link>
          {pathname !== '/town' && <Button to="/town" size="sm" className="max-md:hidden xl:ml-4"><Glyph id="town" className="size-5 text-ember" />Back to town</Button>}
          <nav aria-label="Main" className="ml-auto hidden h-full md:flex">
            {LINKS.map(([to, label]) => (
              <NavLink key={to} to={to} className={navClass}>
                {({ isActive }) => (
                  <>
                    <span className="text-lg">{label}</span>
                    <Waiting {...waiting[to]} />
                    {isActive && <span className="absolute bottom-0 left-1/2 h-2 w-4 -translate-x-1/2 bg-ember [clip-path:polygon(50%_0,100%_100%,0_100%)]" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3 max-md:ml-auto max-[22rem]:gap-2 lg:gap-4">
            <Money amount={c.gold} className="text-lg" />
            {wallet}
            <HeroMenu me={me} />
          </div>
        </div>
        <Bar tone="exp" value={c.expToNext ? c.exp : 1} max={c.expToNext ?? 1} label={c.expToNext ? `EXP towards level ${c.level + 1}` : 'Highest level reached'} className="h-[3px] [clip-path:none]" />
      </header>
      {me.fight && pathname !== '/tower' && (
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-dusk-800 px-4 py-2 text-center">
          <p>Your fight on floor {me.fight.floorId}, {floorOf(me.fight.floorId).name}, is still going.</p>
          <Button to={`/fight/${me.fight.id}`} variant="primary" size="sm">Return to the fight</Button>
        </div>
      )}
      {party && !me.fight && pathname !== '/party' && <PartyStrip party={party} heroId={c.id} />}
      <main id="main" tabIndex={-1} className="relative isolate flex flex-1 flex-col pb-20 outline-none md:pb-0">
        {room && <div key={room} className="room" aria-hidden="true"><img src={room} alt="" onLoad={(e) => e.currentTarget.classList.add('is-here')} /></div>}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 bg-dusk-900 pb-[env(safe-area-inset-bottom)] md:hidden">
        {[['/town', 'Town', 'town'], ...LINKS].map(([to, label, icon]) => (
          <NavLink key={to} to={to} className={({ isActive }) => cx('flex h-16 flex-col items-center justify-center gap-0.5 no-underline outline-offset-[-4px]', isActive ? 'text-ember' : 'text-dusk-300')}>
            <span className="relative">
              <Glyph id={icon} className="size-6" />
              <Waiting {...waiting[to]} className="absolute -top-1 left-full -ml-1" />
            </span>
            <span className="text-sm">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
