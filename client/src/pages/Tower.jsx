import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router';
import { DIFFICULTIES, FINE_FLOOR, FLOORS, POTIONS, POTIONS_PER_RUN, TOP_FLOOR, difficultyOf, floorOf, highestCleared, isUnlocked, recommendedPower, regionOf } from '@ascension/shared';
import BossCard, { PartySize } from '../components/BossCard.jsx';
import { DropChances, findWords } from '../components/DropChances.jsx';
import FloorLoot from '../components/FloorLoot.jsx';
import FloorPicker from '../components/FloorPicker.jsx';
import { coloursOf } from '../components/floors/TowerDrawing.jsx';
import { useGuide } from '../components/HowToFight.jsx';
import UnspentPoints from '../components/UnspentPoints.jsx';
import { Glyph, PotionIcon } from '../components/icons.jsx';
import { Button, Dialog, Money, Slab, toast } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { cx, number } from '../lib/format.js';
import { useMedia, useTitle } from '../lib/hooks.js';
import { refreshMe, setMe, useMe } from '../lib/me.js';
import { send, useParty } from '../lib/party.js';
import { payOf } from '../lib/tower.js';
import TowerView from '../three/TowerView.jsx';
import { useKeysAhead } from '../fight/keys.js';
import './tower.css';

/** The hardest difficulty open on a floor, which is the one still worth clearing. */
const openDifficulty = (progress, floorId) => DIFFICULTIES.findLast((d) => isUnlocked(progress, floorId, d.id))?.id ?? 'normal';

function verdict(power, wanted) {
  const r = power / wanted;
  if (r >= 1.2) return ['You are stronger than this floor expects.', 'text-verdigris'];
  if (r >= 0.92) return ['A fair match for you.', 'text-verdigris'];
  if (r >= 0.72) return ['Harder than it should be. Expect a long fight.', 'text-gold'];
  return ['Far above you. Only near-perfect play will do.', 'text-blood'];
}

/** Enter a floor alone: ask the server for a fight, then go to it. */
function useEnter() {
  const go = useNavigate();
  return useMutation({
    mutationFn: (choice) => api.post('/fights', choice),
    onSuccess: async ({ fight }) => {
      await refreshMe().catch(() => {});
      go(`/fight/${fight.id}`);
    },
    onError: (err) => {
      if (err.status === 401) setMe(null);
      else if (err.status === 409) refreshMe().catch(() => {});
      toast(err.message, 'bad');
    },
  });
}

/** [ref, more]: whether a scrolling box holds more below what it shows. */
function useMore() {
  const ref = useRef(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const box = ref.current;
    const look = () => setMore(box.scrollHeight - box.clientHeight - box.scrollTop > 2);
    const watch = new ResizeObserver(look);
    for (const el of [box, ...box.children]) watch.observe(el);
    box.addEventListener('scroll', look, { passive: true });
    return () => {
      watch.disconnect();
      box.removeEventListener('scroll', look);
    };
  }, []);
  return [ref, more];
}

/** What a difficulty changes, in words. */
const terms = (d) => (d.strength === 1 ? 'Standard' : `${d.strength}x strength, ${d.reward}x reward`);

function Difficulties({ progress, floorId, value, onPick }) {
  return (
    <div role="radiogroup" aria-labelledby="difficulty">
      <div className="mb-1.5 flex items-baseline justify-between gap-4">
        <h2 id="difficulty" className="font-body text-base leading-normal font-bold">Difficulty</h2>
        <p className="fd-terms text-sm text-bone-dim" aria-hidden="true">{terms(difficultyOf(value))}</p>
      </div>
      <div className="fd-ways" style={{ '--light': coloursOf(regionOf(floorId).id).light }}>
        {DIFFICULTIES.map((d, i) => {
          const open = isUnlocked(progress, floorId, d.id);
          const done = (progress[floorId] ?? 0) > i;
          return (
            <label key={d.id} className={cx('slab slab-btn fd-way', done && 'is-cleared', !open && 'is-locked')} title={`${d.name}: ${terms(d)}`}>
              <input type="radio" name="difficulty" value={d.id} checked={d.id === value} disabled={!open} onChange={() => onPick(d.id)} aria-label={[d.name, done ? 'cleared' : !open && 'locked', terms(d)].filter(Boolean).join(', ')} className="sr-only" />
              <span className="fd-glass" aria-hidden="true">{done ? <Glyph id="check" /> : open ? <i /> : <Glyph id="lock" />}</span>
              <span className="fd-way-name font-bold">{d.name}</span>
              <span className="fd-way-terms text-sm text-bone-dim">{terms(d)}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function FloorDetail({ me, floorId }) {
  const c = me.character;
  const { progress } = c;
  const go = useNavigate();
  const { party } = useParty();
  const enter = useEnter();
  const guide = useGuide(c, floorId);
  const [picked, setPicked] = useState(null);
  const difficultyId = picked && isUnlocked(progress, floorId, picked) ? picked : openDifficulty(progress, floorId);
  const [scroller, more] = useMore();
  const floor = floorOf(floorId);
  const open = isUnlocked(progress, floorId, 'normal');
  const wanted = recommendedPower(floorId, difficultyId);
  const [words, tone] = verdict(c.power, wanted);
  const pay = payOf(floorId, difficultyId);
  const first = (progress[floorId] ?? 0) <= DIFFICULTIES.findIndex((d) => d.id === difficultyId);
  const leading = party?.leaderId === c.id;
  const toParty = () => {
    if (leading) send('party.set', { floorId, difficultyId });
    else if (!party) send('party.create', { floorId, difficultyId, open: true });
    go('/party', { state: { floorId, difficultyId } });
  };

  return (
    <Slab as="section" aria-labelledby="floor-name" className="fd">
      <div ref={scroller} data-more={more || undefined} className="fd-scroll scroll-thin">
        <header>
          <p className="fd-place-line text-bone-dim">Floor {floorId} of {TOP_FLOOR}, {regionOf(floorId).name}</p>
          <h1 id="floor-name" className="mt-0.5 text-[length:var(--title)]">{floor.name}</h1>
          <p className="fd-lore mt-1.5 leading-snug text-bone-dim italic">{floor.lore}</p>
          {floorId === FINE_FLOOR && !progress[floorId] && <p className="fd-fine">Mythical and Legendary pieces begin here.</p>}
        </header>
        <BossCard floorId={floorId} />
        <PartySize floorId={floorId} />

        <div className="fd-choice">
          <Difficulties progress={progress} floorId={floorId} value={difficultyId} onPick={setPicked} />
          <div>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 className="font-body text-base leading-normal font-bold">Rewards</h2>
              <p className="flex flex-wrap items-center gap-x-3">
                <span>About {number(pay.exp * (first ? 2 : 1))} EXP</span>
                <Money amount={pay.gold * (first ? 2 : 1)} />
              </p>
              {!first && <p className="text-sm text-bone-dim">A cleaner fight pays more.</p>}
            </div>
            {first && <p className="text-sm text-bone-dim">Doubled for your first clear at this difficulty, which also brings a {floorId < FINE_FLOOR ? 'Rare piece' : 'piece that is Rare or better'}. A cleaner fight pays more.</p>}
            <DropChances floorId={floorId} difficultyId={difficultyId} />
            <p className="text-sm text-bone-dim">{findWords(difficultyId)}</p>
            <FloorLoot floorId={floorId} difficultyId={difficultyId} classId={c.classId} />
          </div>
          <div className="fd-power">
            <dl className="contents">
              {[['Your power', c.power], ['Recommended', wanted]].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-sm text-bone-dim">{k}</dt>
                  <dd className="font-display text-3xl leading-none">{number(v)}</dd>
                </div>
              ))}
            </dl>
            <p className={cx('fd-verdict leading-tight font-bold', tone)}>{words.split(/(?<=\.) /).flatMap((w, i) => [i > 0 && ' ', <span key={w} className="inline-block">{w}</span>])}</p>
          </div>

          {me.fight ? (
            <div className="grid gap-2">
              <p className="lg:text-sm">You are already fighting on floor {me.fight.floorId}, {floorOf(me.fight.floorId).name}.</p>
              <Button to={`/fight/${me.fight.id}`} variant="primary" size="lg" className="fd-go">Return to the fight</Button>
            </div>
          ) : !open ? (
            <p className="fd-go flex items-center gap-3">
              <Glyph id="lock" className="size-5 shrink-0 text-dusk-300" />
              Clear floor {floorId - 1} to open this one.
            </p>
          ) : (
            <div className="grid gap-2">
              <UnspentPoints c={c} className="lg:text-sm" />
              <div className="grid grid-cols-2 items-center gap-3">
                <Button variant="primary" size="lg" className="fd-go px-2 whitespace-nowrap max-sm:text-base" busy={enter.isPending} onClick={() => guide.before(() => enter.mutate({ floorId, difficultyId }), 'Enter alone')}>Enter alone</Button>
                {party && !leading ? (
                  <p className="text-sm text-balance text-bone-dim">Your party leader chooses where the party goes.</p>
                ) : (
                  <Button size="lg" className="fd-go px-2 whitespace-nowrap max-sm:text-base" onClick={toParty}>{leading ? 'Take the party' : 'Form a party'}</Button>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-bone-dim">
                <span className="flex items-center gap-3">
                  {Object.keys(POTIONS).map((id) => (
                    <span key={id} className="flex items-center gap-1" title={POTIONS[id].name}>
                      <PotionIcon id={id} art className="size-8" />
                      <span className="sr-only">{POTIONS[id].name}: </span>
                      {c.potions[id]}
                    </span>
                  ))}
                  <span>Up to {POTIONS_PER_RUN} per fight</span>
                </span>
                <button type="button" className="min-h-8 lg:min-h-6 font-bold text-ember underline underline-offset-4" onClick={guide.show}>How to fight</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {guide.guide}
    </Slab>
  );
}

export default function Tower() {
  useTitle('The Tower');
  const { data: me } = useMe();
  useKeysAhead(me.character);
  const { progress } = me.character;
  const [params, setParams] = useSearchParams();
  const [choosing, setChoosing] = useState(false);
  const wide = useMedia('(min-width: 1024px)');
  const next = Math.min(highestCleared(progress) + 1, TOP_FLOOR);
  const asked = Number(params.get('floor'));
  const floorId = FLOORS.some((f) => f.id === asked) ? asked : (me.fight?.floorId ?? next);
  const pick = (id) => setParams({ floor: id }, { replace: true, preventScrollReset: true });

  return (
    // On wide screens it takes exactly the room the header and the party strip leave.
    <div className="relative isolate flex-1 lg:absolute lg:inset-0 lg:overflow-hidden">
      <div className="absolute inset-x-0 top-0 -z-10 h-[24rem] lg:inset-0 lg:h-auto" aria-hidden="true">
        <TowerView mode="map" floor={floorId} unlocked={next} onSelect={pick} />
      </div>
      {/* The empty middle lets clicks and drags through to the tower. */}
      <div className="pointer-events-none grid px-4 pb-8 *:pointer-events-auto lg:h-full lg:grid-cols-[22.5rem_1fr_28.5rem] lg:grid-rows-[minmax(0,1fr)] lg:px-6 lg:py-6 lg:[@media(max-height:48rem)]:py-4">
        {wide ? (
          <Slab className="flex min-h-0 flex-col p-3">
            <FloorPicker progress={progress} value={floorId} onPick={pick} className="flex-1" />
          </Slab>
        ) : (
          <div className="pointer-events-none! flex h-[min(22rem,60dvh)] items-end pb-4 *:pointer-events-auto">
            <div className="grid w-full grid-cols-[3.25rem_1fr_3.25rem] gap-2">
              <Button className="px-0 font-display text-3xl" aria-label="One floor down" disabled={floorId === 1} onClick={() => pick(floorId - 1)}><span aria-hidden="true">−</span></Button>
              <Button onClick={() => setChoosing(true)} className="font-bold">Floor {floorId}: choose another</Button>
              <Button className="px-0 font-display text-3xl" aria-label="One floor up" disabled={floorId === TOP_FLOOR} onClick={() => pick(floorId + 1)}><span aria-hidden="true">+</span></Button>
            </div>
          </div>
        )}
        <div className="fd-place pointer-events-none! *:pointer-events-auto lg:col-start-3">
          <FloorDetail key={floorId} me={me} floorId={floorId} />
        </div>
      </div>
      {!wide && (
        <Dialog open={choosing} onClose={() => setChoosing(false)} title="Choose a floor" className="fl-sheet w-[92vw]">
          <FloorPicker progress={progress} value={floorId} onPick={pick} />
          <Button variant="primary" className="mt-5 w-full" onClick={() => setChoosing(false)}>Go to floor {floorId}</Button>
        </Dialog>
      )}
    </div>
  );
}
