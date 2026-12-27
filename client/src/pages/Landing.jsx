import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PARTY_LIMIT, FLOORS, PLACES, TOP_FLOOR, TOWN_NAME, bossOf, leadOf, recommendedParty } from '@ascension/shared';
import crest from '../art/gate-crest.svg';
import ClassShowcase from './ClassShowcase.jsx';
import './landing.css';
import { Warning } from '../components/HowToFight.jsx';
import { Glyph } from '../components/icons.jsx';
import { Button } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { cx, listOf } from '../lib/format.js';
import { useReducedMotion, useTitle } from '../lib/hooks.js';
import { REGION_LIST, floorRange, floorsIn, seconds } from '../lib/tower.js';
import canDraw from '../town/canDraw.js';
import { DOORS } from '../town/doors.js';

const Vista = lazy(() => import('../town/Vista.jsx'));

const share = (floor) => (floor - 1) / (TOP_FLOOR - 1);
const middle = ({ floors: [a, b] }) => share((a + b) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Ties scrolling to height on the tower. Every element with data-climb states the height (0 to 1) at which it belongs, or -1
 * for the view over the town. Between two of them the climb is even, so the stretch of tower beside a section is always the
 * one it talks about.
 */
function useClimb(root) {
  const climb = useRef(-1);
  const [floor, setFloor] = useState(null);
  const [chapter, setChapter] = useState('home');
  useEffect(() => {
    const page = root.current; // held here because the ref is emptied before this effect is cleaned up
    let stops = [];
    let frame = 0;
    const read = () => {
      const y = window.scrollY + window.innerHeight / 2;
      let i = stops.findIndex((s) => s.y > y);
      if (i < 0) i = stops.length - 1;
      const [a, b] = [stops[Math.max(0, i - 1)], stops[i]];
      const t = b.y > a.y ? clamp((y - a.y) / (b.y - a.y), 0, 1) : 1;
      setChapter((t < .5 ? a : b).chapter);
      climb.current = a.at + (b.at - a.at) * t;
      page.style.setProperty('--climb', Math.max(0, climb.current));
      setFloor(climb.current > 0 ? Math.round(1 + climb.current * (TOP_FLOOR - 1)) : null);
    };
    const measure = () => {
      stops = [...page.querySelectorAll('[data-climb]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { y: r.top + window.scrollY + r.height / 2, at: Number(el.dataset.climb), chapter: el.id || 'tower' };
      });
      read();
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        read();
      });
    };
    const size = new ResizeObserver(measure);
    size.observe(page);
    const target = document.getElementById(window.location.hash.slice(1));
    if (target && page.contains(target) && !window.scrollY) target.scrollIntoView();
    // A deep link can scroll before the first ResizeObserver callback.
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      size.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
    };
  }, [root]);
  return { climb, floor, chapter };
}

/** A ruler of the whole tower at the edge of the page, with the floor you have scrolled to. In town there is none yet. */
function Altitude({ floor }) {
  return (
    <div className={cx('journey-ruler', !floor && 'is-hidden')} aria-hidden="true">
      {REGION_LIST.map(r => <i key={r.id} style={{ bottom: `${share(r.floors[0]) * 100}%` }} />)}
      <div className="journey-marker"><span>Floor</span>{floor ?? 1}</div>
    </div>
  );
}

/** The town comes before the first floor, for the hero as well as on this page. */
function Town() {
  return (
    <section id="town" data-climb="0" className="journey-stop town-stop">
      <div className="max-w-[34rem]">
        <p className="journey-kicker">At the foot of the tower</p>
        <h2>{TOWN_NAME}</h2>
        <p className="mt-4 text-xl leading-snug">Meet other climbers in the square, find a party and walk through the gate together.</p>
        <dl className="mt-7 grid gap-x-10 gap-y-4 sm:grid-cols-2">
          {PLACES.filter((p) => DOORS[p.id]).map((p) => (
            <div key={p.id}>
              <dt className="font-display text-2xl leading-none">{p.name}</dt>
              <dd className="mt-1 text-bone-dim">{p.does}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Region({ region }) {
  const [, b] = region.floors;
  const names = floorsIn(region).map((f) => bossOf(f.id).name);
  const size = recommendedParty(b);
  return (
    <section id={region === REGION_LIST[0] ? 'tower' : undefined} data-climb={middle(region)} className="journey-stop region-stop">
      <div className="max-w-[30rem]">
        <p className="journey-kicker">{floorRange(region)}</p>
        <h2>{region.name}</h2>
        <p className="mt-3 text-xl leading-snug">{region.summary}</p>
        <p className="mt-4 text-bone-dim">Face {listOf([names[0], names[Math.floor(names.length / 2)], names.at(-1)])}.</p>
        {size > 1 && <p className="mt-2 text-bone-dim">Its last floors are built for a party of {size}.</p>}
      </div>
    </section>
  );
}

function Reading({ at }) {
  return (
    <section data-climb={at} className="journey-stop">
      <div className="max-w-[34rem]">
        <p className="journey-kicker">Combat</p>
        <h2>Every blow can be answered</h2>
        <p className="mt-4 text-xl leading-snug">The ground shows where an attack will land. A flash tells you when to answer, and the faster you do, the better. The rest is up to your hands.</p>
        <ul className="mt-7 grid gap-5">
          <li className="flex items-center gap-5"><Warning className="size-18" /><p className="text-lg"><strong>Red</strong> means step out of the shape, or dodge through the blow.</p></li>
          <li className="flex items-center gap-5"><Warning gold className="size-18" /><p className="text-lg"><strong>Gold</strong> means you may also parry, and wear the boss down until it breaks.</p></li>
        </ul>
        <p className="mt-7 text-lg text-bone-dim">On the first floor you have {seconds(leadOf(1))} from flash to impact. On floor {TOP_FLOOR} you have {leadOf(TOP_FLOOR).toFixed(2)}.</p>
      </div>
    </section>
  );
}

function Together({ at }) {
  return (
    <section id="party" data-climb={at} className="journey-stop party-stop">
      <div className="max-w-[34rem]">
        <p className="journey-kicker">Party play</p>
        <div className="party-symbols" aria-hidden="true">{Array.from({ length: PARTY_LIMIT }, (_, n) => <Glyph key={n} id="hero" />)}</div>
        <h2>Climb together</h2>
        <p className="mt-4 text-xl leading-snug">Up to {PARTY_LIMIT} heroes can climb together. Enemies grow stronger with larger parties. Share a code with friends, or join climbers already gathering.</p>
        <p className="mt-4 text-xl leading-snug">You can still enter solo. Every attack can be dodged or parried by one hero.</p>
      </div>
    </section>
  );
}

const Begin = () => <Button variant="primary" size="lg" to="/enter" state={{ join: true }}>Begin the climb</Button>;

/** How many are playing at this moment. Says nothing when nobody is, or when the server does not tell. */
function Online() {
  const { data } = useQuery({ queryKey: ['world'], queryFn: () => api.get('/world'), refetchInterval: 30_000, retry: false });
  const n = data?.counts.online;
  return n > 0 && <p className="text-lg text-bone-dim">{n === 1 ? 'One hero is' : `${n} heroes are`} online right now.</p>;
}

/** Sections that sit between regions, by the region they follow. */
const BETWEEN = { entrance: Reading, wastes: ClassShowcase, celestial: Together };

export default function Landing() {
  useTitle();
  const root = useRef(null);
  const calm = useReducedMotion();
  const { climb, floor, chapter } = useClimb(root);
  return (
    <div ref={root} className="journey">
      <div className="fixed inset-0 -z-10 bg-[linear-gradient(#1b1430_30%,#3a2850_70%,#7a4a62)]" aria-hidden="true">
        {canDraw() && <Suspense fallback={null}><Vista climb={climb} calm={calm} /></Suspense>}
        <div className="journey-shade" />
      </div>
      <header className="journey-header">
        <a className="journey-brand" href="#home" aria-label="The Ascension, home">
          <img src={crest} alt="" /><span>The Ascension</span>
        </a>
        <nav aria-label="Explore">
          {['Town', 'Tower', 'Classes', 'Party'].map(label => (
            <a key={label} href={'#' + label.toLowerCase()} aria-current={chapter === label.toLowerCase() ? 'location' : undefined}>{label}</a>
          ))}
        </nav>
        <Button size="sm" to="/enter">Sign in</Button>
      </header>
      <Altitude floor={floor} />
      <main>
        <section id="home" data-climb="-1" className="journey-stop journey-intro">
          <div>
            <img src={crest} alt="" />
            <h1 aria-label="The Ascension"><span>The</span>Ascension</h1>
            <p className="journey-tagline">One tower. A hundred floors.<br />Your ascension begins at the bottom.</p>
            <Begin />
            <Online />
          </div>
          <a href="#town" className="journey-descend">Explore {TOWN_NAME}<i /></a>
        </section>
        <Town />
        {REGION_LIST.map((r, i) => {
          const Extra = BETWEEN[r.id];
          const next = REGION_LIST[i + 1];
          return (
            <div key={r.id}>
              <Region region={r} />
              {Extra && <Extra at={next ? (middle(r) + middle(next)) / 2 : middle(r)} />}
            </div>
          );
        })}
        <section data-climb="1" className="journey-stop journey-summit">
          <p className="journey-kicker">The summit</p>
          <h2>{FLOORS.length} floors.<br />{FLOORS.length} bosses.</h2>
          <p className="mt-6 max-w-[28rem] text-xl leading-snug">You have seen how high it goes. Everyone starts on the first floor.</p>
          <div className="mt-8"><Begin /></div>
        </section>
      </main>
    </div>
  );
}
