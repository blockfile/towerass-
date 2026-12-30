import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { EMOTES, PLACES, TOWN_NAME, placeOf, regionOf } from '@ascension/shared';
import { Glyph } from '../components/icons.jsx';
import { Slab } from '../components/ui.jsx';
import TravelActions from '../components/TravelActions.jsx';
import { Stick } from '../fight/Hud.jsx';
import { cx } from '../lib/format.js';
import { useMedia } from '../lib/hooks.js';
import { useMe } from '../lib/me.js';
import { useParty } from '../lib/party.js';
import { SHOPS } from '../shop/shops.js';
import Chat from './Chat.jsx';
import Compass from './Compass.jsx';
import { daylightAt } from './daylight.js';
import './lastlight.css';
import Waymark from '../components/Waymark.jsx';
import { TownArt, TownCrest } from './TownArt.jsx';
import { DOORS } from './doors.js';
import { Invitation, People, PlayerCard } from './People.jsx';
import { Controls, Gestures, Places, SIGN, STOP_LABEL, firstTime, seen, soldWords } from './Panels.jsx';
import { Close, Key } from './parts.jsx';
import { nextSteps } from './next.js';
import { useTown } from './store.js';

const heroes = (n) => `${n} ${n === 1 ? 'hero' : 'heroes'}`;

// ---- what goes on in the world

/** { [floorId]: heroes } as [[floorId, heroes], ...], the highest floor first. */
const fights = (climbing) => Object.entries(climbing).map(([f, n]) => [Number(f), n]).sort((a, b) => b[0] - a[0]);

function Wing() {
  return <svg className="town-wing" viewBox="0 0 90 24" aria-hidden="true">
    <path fill="url(#ll-gold)" d="M0 11.8 68 10l7 2-7 2ZM21 5l39 2-6 1Zm7 14 30-2-7-1ZM72 12l8-7 8 7-8 7Z" />
    <path fill="#236771" stroke="#0c1732" d="m76 12 4-4 4 4-4 4Z" />
  </svg>;
}

function DayMark() {
  const read = () => daylightAt(Date.now()).phase;
  const [phase, setPhase] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setPhase(read()), 5000);
    return () => clearInterval(timer);
  }, []);
  return <span className="day-mark" data-phase={phase}>
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {phase === 'Night' ? <path d="M19 17A10 10 0 0 1 8 3a10 10 0 1 0 11 14ZM17 1l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/> :
        <><circle cx="12" cy="12" r="5.5" />{Array.from({length:8}, (_,i)=><path key={i} transform={`rotate(${i*45} 12 12)`} d="M12 0l1.5 5h-3z"/>)}</>}
    </svg>{phase}
  </span>;
}

function World({ counts, here, offline, fighting, brief }) {
  const inside = fights(counts.climbing).reduce((sum, [, n]) => sum + n, 0);
  return (
    <div className="town-title">
      <Wing />
      <span className="town-crest" aria-hidden="true"><TownCrest /></span>
      <div>
        <h1>{TOWN_NAME}</h1>
        {offline ? <p className={brief ? 'sr-only' : 'town-presence is-offline'} role="alert">{fighting ? 'You are alone here until your fight is over' : 'Connecting…'}</p> : (
          <p className={brief ? 'sr-only' : 'town-presence'}>
            {Math.max(here, counts.online)} online
            {inside > 0 && ` · ${inside} in the Tower`}
            {!inside && <DayMark />}
          </p>
        )}
      </div>
      <Wing />
    </div>
  );
}

/** One lit line for the way up and at most one quiet one under it. Pressing one walks there and goes in. */
function Next({ lit, quiet, progress, onGo }) {
  const region = lit?.floorId && regionOf(lit.floorId);
  const floors = region && Array.from({ length: region.floors[1] - region.floors[0] + 1 }, (_, i) => region.floors[0] + i);
  const line = (step, picture, more) => (
    <button type="button" className={cx('town-step', step === lit && 'is-lit', step.destination && 'has-floor')} aria-label={step.destination ? step.words : undefined} title={`Walk to ${inSentence(placeOf(step.place).name)} and go in`} onClick={() => onGo(step)}>
      {step.destination ? <span className="town-standard"><span>Floor</span><b>{String(step.floorId).padStart(2,'0')}</b></span> : picture}
      <span className="min-w-0 grow">
        {step.destination ? <><span className="town-floor">Next ascent{step.tier && ' · ' + step.tier}</span><span className="town-floor-name">{step.destination}</span></> : step.words}
        {more && <small>{more}</small>}
        {step === lit && region && (
          <span className="town-region" aria-hidden="true">
            <span>{region.name}</span>
            <span>{floors.filter((n) => progress[n]).length} / {floors.length}</span>
            <span className="town-ascent">
              {floors.map((n) => <i key={n} className={progress[n] ? 'is-cleared' : n === step.floorId ? 'is-next' : undefined} />)}
            </span>
          </span>
        )}
      </span>
    </button>
  );
  return (
    <section aria-label="What to do next" className="town-next">
      {lit && line(lit, <i className="town-flame" />, !quiet && lit.more)}
      {quiet && line(quiet, <Glyph id={SIGN[quiet.place]} className="size-5 shrink-0" />)}
    </section>
  );
}

/** The whole Tower as a ruler at the edge of the screen, with a light on every floor that is being fought on right now. */
function Climbing({ climbing }) {
  const now = fights(climbing);
  if (!now.length) return null;
  // Labels need room: one is left out when the floor above it is too close. Its light stays.
  let free = 101;
  const marks = now.map(([floor, n]) => {
    const named = floor <= free - 9 || free === 101;
    if (named) free = floor;
    return { floor, n, named };
  });
  return (
    <div className="town-climb" role="img" aria-label={`Being fought on right now: ${now.map(([f, n]) => `floor ${f} by ${heroes(n)}`).join(', ')}`}>
      {marks.map(({ floor, n, named }) => (
        <span key={floor} className="town-climb-mark" style={{ bottom: `${floor - 1}%` }}>
          {named && <span>Floor {floor}<small>{heroes(n)}</small></span>}
        </span>
      ))}
    </div>
  );
}

// The map and these quick routes use the same walk to a door.
const STOPS = ['forge', 'market', 'still', 'gate', 'arena', 'hall', 'inn', 'vault'].filter((id) => DOORS[id]);

function Destinations({ town, sales }) {
  const destination = useTown(s => s.destination);
  return (
    <nav className="town-routes" aria-label="Walk to a destination">
      {STOPS.map((id) => {
        const place = placeOf(id);
        const sold = id === 'market' && sales > 0;
        return (
          <button key={id} type="button" data-stop={id} aria-current={id === destination ? 'true' : undefined} className={cx(id === 'gate' && 'is-gate', id === destination && 'is-walking')} onClick={() => town.goTo(id)}
            aria-label={'Walk to ' + inSentence(place.name) + (sold ? ', ' + soldWords(sales) : '')}>
            <span className="town-medal"><Waymark id={id} className="town-enamel" /></span>
            <span>{STOP_LABEL[id]}</span>
            <span className="door-hint" aria-hidden="true"><b>{place.name}</b>{place.does}</span>
            {sold && <span className="town-sale">{sales}</span>}
          </button>
        );
      })}
    </nav>
  );
}

// ---- what the hero stands at

/** The one thing E does here. Also a button, for a pointer or a thumb. */
function Prompt({ sign, title, sub, touch, onUse }) {
  return (
    <button type="button" className="town-prompt slab slab-btn" onClick={onUse}>
      {!touch && <Key>E</Key>}
      {sign && <Glyph id={sign} className="size-8 shrink-0 text-ember" />}
      <span className="min-w-0 text-left">
        <span className="block text-lg leading-tight font-bold">{title}</span>
        <span className="block text-sm leading-tight text-bone-dim">{sub}</span>
      </span>
    </button>
  );
}

const inSentence = (name) => name.replace(/^The /, 'the ');
const DOOR = {
  gate: { title: 'Climb the Tower', sub: 'Walk through the gate' },
  ...Object.fromEntries(PLACES.filter((p) => p.id !== 'gate').map((p) => [p.id, { title: `Enter ${inSentence(p.name)}`, sub: p.does }])),
};

function Speech({ folk, line, touch, onNext, onClose, onVisit }) {
  const shop = Object.keys(SHOPS).find((id) => SHOPS[id].merchant.id === folk.id);
  return (
    <Slab as="section" glass aria-label={`Talking to ${folk.name}`} className="town-speech">
      <header className="flex items-start justify-between gap-3 pl-5">
        <p className="pt-3">
          <span className="font-display text-2xl leading-none">{folk.name}</span>
          <span className="ml-2.5 text-sm text-bone-dim">{folk.role}, one of the townsfolk</span>
        </p>
        <Close onClick={onClose} label={`Stop talking to ${folk.name}`} />
      </header>
      <div className="flex items-end justify-between gap-4 pr-4 pb-4 pl-5">
        <p className="min-h-12 text-lg leading-snug" role="status">{line}</p>
        <div className="grid shrink-0 gap-2">
          {shop && <button type="button" className="slab slab-btn min-h-10 px-3 text-gold" onClick={() => onVisit(shop)}>
            Visit {STOP_LABEL[shop]}
          </button>}
          <button type="button" className="slab slab-btn flex min-h-10 items-center justify-center gap-2 px-3 text-sm" onClick={onNext}>
            {!touch && <Key>E</Key>}Go on
          </button>
        </div>
      </div>
    </Slab>
  );
}

/** Everything over the town. It keeps to the edges: the middle belongs to the Tower and the heroes. */
export default function TownHud({ town }) {
  const { profile, actions, tools, status } = useOutletContext();
  const s = useTown(useShallow(({ chat, problem, ...rest }) => rest));
  const { data: me } = useMe();
  const touch = useMedia('(hover: none) and (pointer: coarse)');
  const narrow = useMedia('(max-width: 1023px)');
  const compact = touch || narrow;
  const upright = useMedia('(max-aspect-ratio: 1/1)');
  /** A phone held sideways. */
  const flat = useMedia('(max-height: 520px)');
  const { party } = useParty();
  const steps = useMemo(() => (me ? nextSteps(me) : []), [me]);
  // A party has its own strip over the page, which says where it goes.
  const lit = party?.members.length > 1 ? null : steps.find((s) => s.place === 'gate');
  const quiet = lit && compact && flat ? null : steps.find((s) => s.place !== 'gate');
  const [chatting, setChatting] = useState(false);
  /** 'people' | 'gestures' | 'controls' | null. The card and the map belong to the town itself. */
  const [newcomer] = useState(firstTime);
  const [panel, setPanel] = useState(newcomer && !touch ? 'controls' : null);
  /** The controls are open by themselves, for a hero who is here for the first time. */
  const [intro, setIntro] = useState(panel === 'controls');
  const [back, setBack] = useState(null);
  const byKeys = useRef(false);
  const root = useRef(null);
  const sales = me?.character?.unseenSales ?? 0;
  useEffect(() => town.sold(sales), [town, sales]);
  const hero = s.people.find((p) => p.characterId === s.target);

  /** What Escape would close, the newest layer first. */
  const top = chatting ? 'chat' : s.line ? 'speech' : hero ? 'card' : s.map ? 'map' : panel;
  const open = useCallback((what) => {
    setBack(null);
    setIntro(false);
    setPanel(what === 'map' ? null : what);
    town.map(what === 'map');
    town.select(null);
    if (what) setChatting(false);
  }, [town]);
  const shut = useCallback((what) => {
    // A panel that held the keyboard hands it back to the button that opened it.
    const held = root.current.contains(document.activeElement);
    byKeys.current = held;
    if (what === 'chat') {
      setChatting(false);
      document.activeElement.blur();
    } else if (what === 'speech') useTown.setState({ line: null });
    else if (what === 'card') {
      setBack(useTown.getState().target);
      town.select(null);
    } else {
      if (what === 'map') town.map(false);
      setIntro(false);
      setPanel(null);
      if (held) root.current.querySelector(`[data-opens="${what}"]`)?.focus();
    }
  }, [town]);
  const chat = useCallback(() => {
    if (compact) open(null);
    // Nobody is taken through a door while they write.
    town.halt();
    setChatting(true);
  }, [town, compact, open]);

  useEffect(() => {
    const key = (e) => {
      // While the camera comes down, any key only ends that.
      if (s.arriving || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open], #hero-menu')) return;
      if (e.key === 'Escape' && top) {
        e.preventDefault();
        shut(top);
      }
      if (e.repeat || e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'Enter' && !e.target.closest?.('button, a')) {
        e.preventDefault();
        chat();
      }
      if (e.code === 'KeyM') s.map ? shut('map') : open('map');
      const gesture = EMOTES[Number(/^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1]) - 1];
      if (gesture) town.emote(gesture.id);
      else if (/^(.|Enter|Escape)$/.test(e.key)) town.halt();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [town, top, s.arriving, s.map, open, shut, chat]);

  // The controls introduce themselves once and leave again; whoever goes through a door has found out how to walk.
  useEffect(() => seen, []);
  useEffect(() => {
    if (!intro || s.arriving) return undefined;
    const t = setTimeout(() => {
      setIntro(false);
      setPanel(null);
    }, 20_000);
    return () => clearTimeout(t);
  }, [intro, s.arriving]);

  const tool = (what, on, label, children) => (
    <button type="button" data-opens={what} className="slab slab-btn town-tool" aria-expanded={on} aria-label={label} onClick={() => (on ? shut(what) : open(what))}>{children}</button>
  );
  const here = s.people.length + 1;
  const door = s.place && DOORS[s.place] && { sign: SIGN[s.place], ...DOOR[s.place], ...(s.place === 'market' && sales > 0 && { sub: soldWords(sales) }) };
  const seat = s.seat && (s.seat === 'sitting' || s.seat === 'standing'
    ? { title: s.seat === 'sitting' ? 'Stand up' : 'Sit down', sub: 'Move or jump to get down' }
    : { title: `Sit on the ${s.seat}`, sub: touch ? 'Tap Jump to hop up' : 'Space to jump up' });
  const ask = door || (s.folk && { title: `Talk to ${s.folk.name}`, sub: `${s.folk.role}, one of the townsfolk` }) || seat;
  const prompt = ask && s.phase === 'live' && !s.line && <Prompt {...ask} touch={touch} onUse={() => town.use()} />;
  const busy = compact && (hero || s.map || panel || s.invite);
  const lines = !!(lit || quiet) && !busy && !(compact && (chatting || (status && (flat || party))));
  const compass = !top && !s.invite && !flat;
  useEffect(() => {
    // Read the corner panels only on reflow. Projected signs move every frame.
    const hud = root.current;
    const panels = [...hud.querySelectorAll('.town-title, .town-next, .town-tools, .town-compass, .field-profile, .field-tools, .field-return, .field-party')];
    const measure = () => {
      if (!hud.isConnected) return;
      const scene = hud.parentElement.getBoundingClientRect();
      const corners = panels.map(panel => panel.getBoundingClientRect())
        .filter(box => box.width && box.top < scene.top + scene.height / 2)
        .map(box => ({ left: box.left - scene.left, right: box.right - scene.left, bottom: box.bottom - scene.top }));
      town.mark(lit?.place, corners);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(hud);
    panels.forEach(panel => observer.observe(panel));
    return () => observer.disconnect();
  }, [town, lit?.place, lines, compact, flat, compass, status, busy]);
  const low = compact && upright;
  const map = s.map && !hero && <Places low={low} sales={sales} byKeys={byKeys} onPick={(id) => { shut('map'); town.goTo(id); }} onClose={() => shut('map')} />;
  /** On a small screen these lie where the thumbs' controls are, which make way. */
  const below = compact && (s.line || (low && map) || chatting);
  /** And in a low one there is no room for them under a panel. */
  const crowded = below || (compact && flat && (hero || s.map || s.invite || panel === 'people' || panel === 'controls'));
  const gestures = (
    <button type="button" data-opens="gestures" className={cx('slab slab-btn', compact ? 'town-thumb' : 'town-tool')} aria-expanded={panel === 'gestures'} aria-label="Gestures" title="Gestures" onClick={() => (panel === 'gestures' ? shut('gestures') : open('gestures'))}>
      <Glyph id="wave" className={compact ? 'size-7' : 'size-5'} />
    </button>
  );

  return (
    <>
      {s.arriving && <p className="town-note town-skip">{touch ? 'Tap to skip' : 'Press any key to skip'}</p>}
      <div
        ref={root}
        className={cx('town-hud', compact ? 'is-compact' : 'is-wide', (s.arriving || s.phase !== 'live') && 'is-away')}
        onClickCapture={(e) => {
          byKeys.current = e.detail === 0;
          // After a click the keyboard belongs to the hero again, or Enter would press the same button once more.
          if (e.detail && !e.target.closest('dialog, #hero-menu')) e.target.closest('button')?.blur();
        }}
      >
        {touch && !below && <div className="pad town-stick">{newcomer && !s.walked && <p className="town-note town-first">Walk to the shining gate</p>}<Stick game={town} canSprint left={28} rest="var(--rest)" /></div>}

        <TownArt />
        <World counts={s.counts} here={here} offline={s.offline} fighting={!!me?.fight} brief={busy} />
        <div className="town-west">
          {profile}
          {!busy && !chatting && status}
          {lines && <Next lit={lit} quiet={quiet} progress={me.character.progress} onGo={(step) => town.goTo(step.place, step)} />}
          {!compact && <Climbing climbing={s.counts.climbing} />}
          <Chat town={town} open={chatting} onOpen={chat} onClose={() => shut('chat')} onPick={(id) => { if (compact) setChatting(false); town.select(id); }} compact={compact} hidden={busy} gestures={gestures} />
        </div>

        <div className="town-east">
          {tools}
          {compass && <Compass town={town} open={() => open('map')} />}
          <div className="town-tools" role="group" aria-label="Town tools">
            {tool('people', panel === 'people', `Who is here: ${heroes(here)}`, <><Glyph id="party" className="size-5" /><span>{compact ? here : `${here} here`}</span></>)}
            {tool('map', s.map, 'Map', <><Glyph id="map" className="size-5" />{!compact && <><span>Map</span><Key>M</Key></>}</>)}
            {tool('controls', panel === 'controls', 'Controls', <><span className="town-help" aria-hidden="true">?</span>{!compact && <span>Controls</span>}</>)}
          </div>
          {s.invite && <Invitation key={s.invite.code} invite={s.invite} />}
          {compact && s.invite ? null
            : hero ? <PlayerCard key={hero.characterId} hero={hero} town={town} byKeys={byKeys} onClose={() => shut('card')} />
            : s.map ? !low && map
            : panel === 'people' ? <People people={s.people} back={back} byKeys={byKeys} onPick={town.select.bind(town)} onClose={() => shut('people')} />
            : panel === 'controls' ? <Controls touch={touch} byKeys={byKeys} onClose={() => shut('controls')} />
            : null}
          <div className={cx('town-hands', crowded && 'is-gone')}>
            {panel === 'gestures' && !hero && !s.map && <Gestures touch={touch} byKeys={byKeys} onPick={(id) => { town.emote(id); shut('gestures'); }} onClose={() => shut('gestures')} />}
            {compact && !busy && prompt}
            {touch && town && !busy && !chatting && !s.arriving && !s.line && <TravelActions input={town.input} jump={() => town.jump()} />}
            {compact && <div className="flex gap-2">
              <button type="button" className="slab slab-btn town-thumb" aria-label="Chat" onClick={() => (chatting ? shut('chat') : chat())}><Glyph id="chat" className="size-7" /></button>
              {gestures}
            </div>}
          </div>
        </div>

        {(!top || intro) && !s.invite && actions}
        {!compact && (!top || intro) && !prompt && !s.invite && <Destinations town={town} sales={sales} />}
        <div className="town-south">
          {!compact && prompt}
          {s.line && s.folk && <Speech folk={s.folk} line={s.line} touch={touch} onNext={() => town.use()} onVisit={(id) => { shut('speech'); town.goTo(id, { state: { withMerchant: true } }); }} onClose={() => shut('speech')} />}
          {low && !s.line && map}
        </div>
      </div>
    </>
  );
}
