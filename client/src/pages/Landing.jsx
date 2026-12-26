import { useEffect, useRef, useState } from 'react';
import { CLASSES, CLASS_IDS, FLOORS, SKILLS, TOP_FLOOR, bossOf, leadOf, recommendedParty } from '@ascension/shared';
import LineUp from '../components/LineUp.jsx';
import { Warning } from '../components/HowToFight.jsx';
import { Glyph } from '../components/icons.jsx';
import { Button } from '../components/ui.jsx';
import { cx, listOf } from '../lib/format.js';
import { useMedia, useNear, useTitle } from '../lib/hooks.js';
import { useMe } from '../lib/me.js';
import { REGION_LIST, floorRange, floorsIn, seconds } from '../lib/tower.js';
import TowerView from '../three/TowerView.jsx';

const share = (floor) => (floor - 1) / (TOP_FLOOR - 1);
const middle = ({ floors: [a, b] }) => share((a + b) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Ties scrolling to height on the tower. Every element with data-climb states the height (0 to 1) at which it belongs;
 * between two of them the climb is even, so the stretch of tower beside a section is always the one it talks about.
 */
function useClimb(root) {
  const climb = useRef(0);
  const [floor, setFloor] = useState(1);
  useEffect(() => {
    const page = root.current; // held here because the ref is emptied before this effect is cleaned up
    let stops = [];
    let frame = 0;
    const read = () => {
      frame = 0;
      const y = window.scrollY + window.innerHeight / 2;
      let i = stops.findIndex((s) => s.y > y);
      if (i < 0) i = stops.length - 1;
      const [a, b] = [stops[Math.max(0, i - 1)], stops[i]];
      const t = b.y > a.y ? clamp((y - a.y) / (b.y - a.y), 0, 1) : 1;
      climb.current = a.at + (b.at - a.at) * t;
      page.style.setProperty('--climb', climb.current);
      setFloor(Math.round(1 + climb.current * (TOP_FLOOR - 1)));
    };
    const measure = () => {
      stops = [...page.querySelectorAll('[data-climb]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { y: r.top + window.scrollY + r.height / 2, at: Number(el.dataset.climb) };
      });
      read();
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    const size = new ResizeObserver(measure);
    size.observe(page);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      size.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
    };
  }, [root]);
  return { climb, floor };
}

/** A ruler of the whole tower at the edge of the page, with the floor you have scrolled to. */
function Altitude({ floor }) {
  return (
    <div className="pointer-events-none fixed top-[14vh] right-4 bottom-[14vh] z-10 w-28 sm:right-8 lg:right-12" aria-hidden="true">
      <div className="absolute inset-y-0 right-0 w-px bg-bone/35" />
      {REGION_LIST.map((r) => <span key={r.id} className="absolute right-0 h-px w-3.5 bg-bone/60" style={{ bottom: `${share(r.floors[0]) * 100}%` }} />)}
      <span className="absolute top-0 right-0 h-px w-3.5 bg-bone/60" />
      <div className="absolute right-0 flex translate-y-1/2 items-center gap-2 sm:gap-3" style={{ bottom: 'calc(var(--climb, 0) * 100%)' }}>
        <span className="text-right [text-shadow:0_2px_14px_#1b1430]">
          <span className="block text-sm leading-none">Floor</span>
          <span className="block font-display text-4xl leading-[0.85] sm:text-6xl">{floor}</span>
        </span>
        <span className="h-1 w-4 bg-ember sm:w-7" />
      </div>
    </div>
  );
}

function Region({ region }) {
  const [, b] = region.floors;
  const names = floorsIn(region).map((f) => bossOf(f.id).name);
  const size = recommendedParty(b);
  return (
    <section data-climb={middle(region)} className="flex min-h-[86vh] items-center">
      <div className="max-w-[30rem]">
        <h2 className="text-[clamp(2.75rem,6vw,4.75rem)] leading-[0.92]">{region.name}</h2>
        <p className="mt-3 text-lg font-bold text-ember">{floorRange(region)}</p>
        <p className="mt-3 text-xl leading-snug">{region.summary}</p>
        <p className="mt-4 text-bone-dim">Among those waiting: {listOf([names[0], names[Math.floor(names.length / 2)], names.at(-1)])}.</p>
        {size > 1 && <p className="mt-2 text-bone-dim">Its last floors are built for a party of {size}.</p>}
      </div>
    </section>
  );
}

function Reading({ at }) {
  return (
    <section data-climb={at} className="flex min-h-[92vh] items-center">
      <div className="max-w-[34rem]">
        <h2 className="text-[clamp(2.75rem,6vw,4.75rem)] leading-[0.92]">Every blow can be answered</h2>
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

const fine = (region) => ({ rarity: 'rare', region, enhance: 7 });
const DRESSED = { weapon: fine('forest'), armor: fine('entrance'), helmet: fine('entrance'), gloves: fine('entrance'), boots: fine('entrance') };

function Classes({ at }) {
  const box = useRef(null);
  const near = useNear(box, '600px');
  const wide = useMedia('(min-width: 900px)');
  const [shown, setShown] = useState({ id: 'warrior', n: 0 });
  const cls = CLASSES[shown.id];
  const row = wide ? CLASS_IDS : [shown.id];
  return (
    <section data-climb={at} className="flex min-h-dvh flex-col justify-center py-16" ref={box}>
      <h2 className="text-[clamp(2.75rem,6vw,4.75rem)] leading-[0.92]">Four ways to climb</h2>
      <div className="max-w-5xl">
        <div className="relative mt-6 h-[42vh] min-h-72" aria-hidden="true">
          {near && <LineUp heroes={row.map((id) => ({ classId: id, look: DRESSED, lit: id === shown.id, clip: id === shown.id && shown.n ? SKILLS[cls.skills[shown.n % cls.skills.length]].clip : undefined, clipKey: shown.n }))} />}
        </div>
        <div className="grid grid-cols-2 gap-2 min-[900px]:grid-cols-4 min-[900px]:gap-4" role="group" aria-label="Classes">
          {CLASS_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={id === shown.id} onClick={() => setShown((s) => ({ id, n: s.n + 1 }))} className="slab slab-btn min-h-13 px-3 font-display text-[1.75rem] leading-none">{CLASSES[id].name}</button>
          ))}
        </div>
        <div className="mt-5 max-w-2xl" aria-live="polite">
          <p className="text-xl leading-snug">{cls.summary}</p>
          <p className="mt-2 text-bone-dim">Skills: {listOf(cls.skills.map((s) => SKILLS[s].name))}.</p>
        </div>
      </div>
    </section>
  );
}

function Together({ at }) {
  return (
    <section data-climb={at} className="flex min-h-[86vh] items-center">
      <div className="max-w-[34rem]">
        <span className="mb-5 flex" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <Glyph key={n} id="hero" className="-mr-1 size-12 text-ember" />)}</span>
        <h2 className="text-[clamp(2.75rem,6vw,4.75rem)] leading-[0.92]">Climb with four others</h2>
        <p className="mt-4 text-xl leading-snug">The high floors are built for a full party of five. Share a code with friends, or join climbers already gathering.</p>
        <p className="mt-4 text-xl leading-snug">You may still go in alone. The boss will not be any weaker for it, but no attack ever needs a second pair of hands. A rare few will reach the top by themselves.</p>
      </div>
    </section>
  );
}

function CallToAction({ me, size = 'lg' }) {
  if (me?.character) return <Button variant="primary" size={size} to="/tower">Continue as {me.character.name}</Button>;
  if (me) return <Button variant="primary" size={size} to="/create">Create your hero</Button>;
  return <Button variant="primary" size={size} to="/enter" state={{ join: true }}>Begin the climb</Button>;
}

/** Sections that sit between regions, by the region they follow. */
const BETWEEN = { entrance: Reading, wastes: Classes, celestial: Together };

export default function Landing() {
  useTitle();
  const { data: me } = useMe();
  const root = useRef(null);
  const { climb, floor } = useClimb(root);
  return (
    <div ref={root} className="relative isolate">
      <div className="fixed inset-0 -z-10" aria-hidden="true">
        <TowerView mode="landing" progress={climb} />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(27_20_48/0.86)_0%,rgb(27_20_48/0.62)_34%,transparent_64%)] max-sm:bg-[linear-gradient(90deg,rgb(27_20_48/0.8),rgb(27_20_48/0.45))]" />
      </div>
      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Glyph id="tower" className="size-9 text-ember" />
        {me ? null : <Button size="sm" to="/enter">Sign in</Button>}
      </header>
      <Altitude floor={floor} />
      <main className="px-5 pr-24 sm:px-8 sm:pr-40 lg:px-[7vw]">
        <section data-climb="0" className="flex min-h-dvh flex-col justify-center pt-20 pb-10">
          <h1 className="text-[clamp(4.25rem,13vw,11rem)] leading-[0.78]">The<br />Ascension</h1>
          <p className="mt-8 max-w-[26rem] text-2xl leading-snug">One tower. A hundred floors. Your ascension begins at the bottom.</p>
          <div className="mt-8 flex flex-wrap gap-3"><CallToAction me={me} /></div>
        </section>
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
        <section data-climb="1" className="flex min-h-dvh flex-col justify-center pb-10">
          <h2 className="text-[clamp(3.25rem,9vw,7.5rem)] leading-[0.85]">{FLOORS.length} floors.<br />{FLOORS.length} bosses.</h2>
          <p className="mt-6 max-w-[28rem] text-xl leading-snug">You have seen how high it goes. Everyone starts on the first floor.</p>
          <div className="mt-8"><CallToAction me={me} /></div>
        </section>
      </main>
    </div>
  );
}
