import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router';
import { DIFFICULTIES, FLOORS, POTIONS, POTIONS_PER_RUN, TOP_FLOOR, floorOf, highestCleared, isUnlocked, recommendedPower, regionOf } from '@ascension/shared';
import BossCard, { PartySize } from '../components/BossCard.jsx';
import FloorPicker from '../components/FloorPicker.jsx';
import { useGuide } from '../components/HowToFight.jsx';
import { Glyph, PotionIcon } from '../components/icons.jsx';
import { Button, Dialog, Money, Slab, toast } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { cx, number } from '../lib/format.js';
import { useMedia, useTitle } from '../lib/hooks.js';
import { refreshMe, setMe, useMe } from '../lib/me.js';
import { send, useParty } from '../lib/party.js';
import { payOf } from '../lib/tower.js';
import TowerView from '../three/TowerView.jsx';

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

function Difficulties({ progress, floorId, value, onPick }) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-2 font-bold">Difficulty</legend>
      <div className="grid gap-1.5">
        {DIFFICULTIES.map((d, i) => {
          const open = isUnlocked(progress, floorId, d.id);
          const done = (progress[floorId] ?? 0) > i;
          const on = d.id === value;
          return (
            <label
              key={d.id}
              className={cx('slab slab-btn slab-field grid min-h-11 grid-cols-[1.5rem_1fr_auto] items-center gap-2 px-3.5', !open && 'cursor-not-allowed text-dusk-300')}
              style={on ? { '--edge': 'var(--color-ember)', '--face': 'var(--color-dusk-700)', '--line': '2.5px' } : undefined}
            >
              <input type="radio" name="difficulty" value={d.id} checked={on} disabled={!open} onChange={() => onPick(d.id)} className="sr-only" />
              {done ? <Glyph id="check" className="size-4 text-verdigris" /> : open ? <span className="size-2.5 rotate-45 justify-self-center bg-ember" /> : <Glyph id="lock" className="size-4 text-dusk-500" />}
              <span className="font-bold">
                {d.name}
                {done && <span className="sr-only">, cleared</span>}
                {!open && <span className="sr-only">, locked</span>}
              </span>
              <span className="text-sm text-bone-dim">{d.strength === 1 ? 'Standard' : `${d.strength}x strength, ${d.reward}x reward`}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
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
    <Slab as="section" aria-labelledby="floor-name" className="p-6 lg:flex lg:max-h-full lg:flex-col lg:overflow-hidden lg:p-0">
      <div className="scroll-thin grid gap-6 lg:min-h-0 lg:overflow-y-auto lg:p-7 lg:pb-5">
        <header>
          <p className="text-bone-dim">Floor {floorId} of {TOP_FLOOR}, {regionOf(floorId).name}</p>
          <h1 id="floor-name" className="mt-1 text-[2.75rem]">{floor.name}</h1>
          <p className="mt-2 text-bone-dim italic">{floor.lore}</p>
        </header>
        <BossCard floorId={floorId} />
        <PartySize floorId={floorId} />
        <Difficulties progress={progress} floorId={floorId} value={difficultyId} onPick={setPicked} />
        <div>
          <h2 className="font-body text-base leading-normal font-bold">Rewards</h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-4">
            <span>About {number(pay.exp * (first ? 2 : 1))} EXP</span>
            <Money amount={pay.gold * (first ? 2 : 1)} />
            <span>and gear</span>
          </p>
          <p className="text-sm text-bone-dim">{first ? 'Doubled for your first clear at this difficulty. ' : ''}A cleaner fight pays more.</p>
        </div>
      </div>

      <footer className="mt-6 grid gap-3 lg:mt-0 lg:bg-dusk-800 lg:px-7 lg:py-5">
        {me.fight ? (
          <>
            <p>You are already fighting on floor {me.fight.floorId}, {floorOf(me.fight.floorId).name}.</p>
            <Button to={`/fight/${me.fight.id}`} variant="primary" size="lg">Return to the fight</Button>
          </>
        ) : !open ? (
          <p className="flex items-center gap-3">
            <Glyph id="lock" className="size-5 shrink-0 text-dusk-300" />
            Clear floor {floorId - 1} to open this one.
          </p>
        ) : (
          <>
            <div>
              <dl className="grid grid-cols-2 gap-3">
                {[['Your power', c.power], ['Recommended', wanted]].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm text-bone-dim">{k}</dt>
                    <dd className="font-display text-3xl leading-none">{number(v)}</dd>
                  </div>
                ))}
              </dl>
              <p className={cx('mt-1 font-bold', tone)}>{words}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="primary" size="lg" className="px-2 whitespace-nowrap max-sm:text-base" busy={enter.isPending} onClick={() => guide.before(() => enter.mutate({ floorId, difficultyId }), 'Enter alone')}>Enter alone</Button>
              <Button size="lg" className="px-2 whitespace-nowrap max-sm:text-base" disabled={party && !leading} onClick={toParty}>{leading ? 'Take the party' : 'Form a party'}</Button>
            </div>
            {party && !leading && <p className="text-sm text-bone-dim">Your party leader chooses where the party goes.</p>}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-bone-dim">
              <span className="flex items-center gap-3">
                {Object.keys(POTIONS).map((id) => (
                  <span key={id} className="flex items-center gap-1" title={POTIONS[id].name}>
                    <PotionIcon id={id} className="size-5" />
                    <span className="sr-only">{POTIONS[id].name}: </span>
                    {c.potions[id]}
                  </span>
                ))}
                <span>Up to {POTIONS_PER_RUN} per fight</span>
              </span>
              <button type="button" className="min-h-8 font-bold text-ember underline underline-offset-4" onClick={guide.show}>How to fight</button>
            </div>
          </>
        )}
      </footer>
      {guide.guide}
    </Slab>
  );
}

export default function Tower() {
  useTitle('The Tower');
  const { data: me } = useMe();
  const { progress } = me.character;
  const [params, setParams] = useSearchParams();
  const [choosing, setChoosing] = useState(false);
  const wide = useMedia('(min-width: 1024px)');
  const next = Math.min(highestCleared(progress) + 1, TOP_FLOOR);
  const asked = Number(params.get('floor'));
  const floorId = FLOORS.some((f) => f.id === asked) ? asked : (me.fight?.floorId ?? next);
  const pick = (id) => setParams({ floor: id }, { replace: true, preventScrollReset: true });

  return (
    <div className="relative isolate flex-1 lg:h-[calc(100dvh-4rem-3px)] lg:flex-none lg:overflow-hidden">
      <div className="absolute inset-x-0 top-0 -z-10 h-[24rem] lg:inset-0 lg:h-auto" aria-hidden="true">
        <TowerView mode="map" floor={floorId} unlocked={next} onSelect={pick} />
      </div>
      {/* The empty middle lets clicks and drags through to the tower. */}
      <div className="pointer-events-none grid px-4 pb-8 *:pointer-events-auto lg:h-full lg:grid-cols-[22.5rem_1fr_27rem] lg:px-6 lg:py-6">
        {wide ? (
          <Slab className="flex min-h-0 flex-col p-4 pb-3">
            <FloorPicker progress={progress} value={floorId} onPick={pick} className="flex-1" />
          </Slab>
        ) : (
          <div className="pointer-events-none! flex h-[22rem] items-end pb-4 *:pointer-events-auto">
            <div className="grid w-full grid-cols-[3.25rem_1fr_3.25rem] gap-2">
              <Button className="px-0 font-display text-3xl" aria-label="One floor down" disabled={floorId === 1} onClick={() => pick(floorId - 1)}><span aria-hidden="true">−</span></Button>
              <Button onClick={() => setChoosing(true)} className="font-bold">Floor {floorId}: choose another</Button>
              <Button className="px-0 font-display text-3xl" aria-label="One floor up" disabled={floorId === TOP_FLOOR} onClick={() => pick(floorId + 1)}><span aria-hidden="true">+</span></Button>
            </div>
          </div>
        )}
        <div className="lg:col-start-3 lg:min-h-0">
          <FloorDetail key={floorId} me={me} floorId={floorId} />
        </div>
      </div>
      {!wide && (
        <Dialog open={choosing} onClose={() => setChoosing(false)} title="Choose a floor" className="w-[92vw]">
          <FloorPicker progress={progress} value={floorId} onPick={pick} className="h-[56dvh]" />
          <Button variant="primary" className="mt-5 w-full" onClick={() => setChoosing(false)}>Go to floor {floorId}</Button>
        </Dialog>
      )}
    </div>
  );
}
