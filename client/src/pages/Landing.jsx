import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Button } from '../components/ui.jsx';
import { TOP_FLOOR, TOWN_NAME } from '@ascension/shared';
import crest from '../art/gate-crest.svg';
import dial from '../art/star-dial.svg';
import ClassShowcase from './ClassShowcase.jsx';
import { Figures, Reading, Region, Sigil, Together, Town } from './JourneySections.jsx';
import { api } from '../lib/api.js';
import { cx } from '../lib/format.js';
import { useReducedMotion, useTitle } from '../lib/hooks.js';
import { REGION_LIST } from '../lib/tower.js';
import canDraw from '../town/canDraw.js';
import './landing.css';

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

function Online() {
  const { data } = useQuery({ queryKey: ['world'], queryFn: () => api.get('/world'), refetchInterval: 30_000, retry: false });
  const n = data?.counts.online;
  if (n == null) return null;
  return <span className="journey-online"><i />{n ? n + (n === 1 ? ' hero' : ' heroes') + ' online' : 'Server online'}</span>;
}

function Begin() {
  return (
    <Button className="journey-begin" variant="primary" size="lg" to="/enter" state={{ join: true }}>
      Begin the climb <Sigil name="next" />
    </Button>
  );
}

const nav = ['Town', 'Tower', 'Combat', 'Classes', 'Party'];

function Intro() {
  return (
    <section id="home" data-climb="-1" className="journey-stop journey-intro">
      <div className="title-stage">
        <div className="title-mark">
          <img src={dial} alt="" />
          <h1 aria-label="The Ascension"><span>The</span>Ascension</h1>
        </div>
        <div className="title-ornament" aria-hidden="true"><i /></div>
        <p className="journey-tagline">A new guardian waits on every floor.<br />How high will you climb?</p>
        <Begin />
        <Figures />
      </div>
      <div className="journey-foot">
        <Online />
        <a href="#town" className="journey-descend">Scroll to ascend<i /></a>
        <a href="#town" className="journey-place"><Sigil name="pin" />{TOWN_NAME}</a>
      </div>
    </section>
  );
}

const BETWEEN = { entrance: Reading, wastes: ClassShowcase, celestial: Together };

export default function Landing() {
  useTitle();
  const root = useRef(null);
  const calm = useReducedMotion();
  const { climb, floor, chapter } = useClimb(root);
  const [scenic, setScenic] = useState(false);
  const active = chapter.startsWith('region-') ? 'tower' : chapter;
  useEffect(() => {
    if (!scenic) return;
    const restore = e => { if (e.key === 'Escape') setScenic(false); };
    window.addEventListener('keydown', restore);
    return () => window.removeEventListener('keydown', restore);
  }, [scenic]);
  return (
    <div ref={root} className={cx('journey', scenic && 'is-scenic')}>
      <div className="fixed inset-0 -z-10 bg-[linear-gradient(#1b1430_30%,#3a2850_70%,#7a4a62)]" aria-hidden="true">
        {canDraw() && <Suspense fallback={null}><Vista climb={climb} calm={calm} /></Suspense>}
        <div className="journey-shade" />
      </div>
      <header className="journey-header">
        <a className="journey-brand" href="#home" aria-label="The Ascension, home" inert={scenic}>
          <img src={crest} alt="" /><span>The Ascension</span>
        </a>
        <nav aria-label="Explore" inert={scenic}>
          {nav.map(label => (
            <a key={label} href={'#' + label.toLowerCase()} aria-current={active === label.toLowerCase() ? 'location' : undefined}>{label}</a>
          ))}
        </nav>
        <div className="journey-tools">
          {canDraw() && (
            <button type="button" className="journey-view" onClick={() => setScenic(!scenic)} aria-pressed={scenic}
              aria-label={scenic ? 'Show interface' : 'View scenery'} title={scenic ? 'Show interface (Esc)' : 'View scenery'}>
              <Sigil name="eye" />
            </button>
          )}
          <Link className="journey-sign" to="/enter" aria-label="Sign in" inert={scenic}><Sigil name="user" /><span>Sign in</span></Link>
        </div>
      </header>
      <Altitude floor={floor} />
      <main inert={scenic}>
        <Intro />
        <Town />
        {REGION_LIST.map((r, i) => {
          const Extra = BETWEEN[r.id];
          const next = REGION_LIST[i + 1];
          return (
            <div key={r.id}>
              <Region region={r} at={middle(r)} index={i} />
              {Extra && <Extra at={next ? (middle(r) + middle(next)) / 2 : middle(r)} />}
            </div>
          );
        })}
        <section data-climb="1" className="journey-stop journey-summit">
          <div className="chapter">
            <img src={crest} alt="" />
            <p className="journey-kicker">The summit</p>
            <h2>{TOP_FLOOR} floors.<br />{TOP_FLOOR} bosses.</h2>
            <p className="chapter-intro">You’ve seen the view from the top. Choose your hero and face the first guardian.</p>
            <Begin />
            <a href="#home">Back to the start <Sigil name="next" /></a>
          </div>
        </section>
      </main>
    </div>
  );
}
