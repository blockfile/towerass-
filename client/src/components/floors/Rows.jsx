import { memo } from 'react';
import { DIFFICULTIES, FINE_FLOOR, TOP_FLOOR, bossOf, floorOf, levelFor, recommendedParty } from '@ascension/shared';
import { cx } from '../../lib/format.js';
import { Glyph } from '../icons.jsx';
import Champion from './Champion.jsx';

const ALL = DIFFICULTIES.length;
export const heroes = (n) => `${n} ${n === 1 ? 'hero' : 'heroes'}`;
const midSentence = (name) => name.replace(/^The /, 'the ');

/** One diamond per difficulty, lit when cleared and hollow until its level requirement is met. */
const Windows = ({ id, lit, able }) => (
  <span className="fl-panes" title={`${lit} of ${ALL} difficulties cleared. ${DIFFICULTIES.map((d) => `${d.name} needs level ${levelFor(id, d.id)}`).join(', ')}.`} aria-hidden="true">
    {DIFFICULTIES.map((d, i) => <i key={d.id} className={i < lit ? 'is-lit' : i < able ? undefined : 'is-shut'} />)}
  </span>
);
/** What the floor asks for on Normal. `able`: the number of difficulties the hero has the level for. */
const Level = ({ id, able, brief }) => <span className={cx('fl-level', !able && 'is-short')} title={`Needs level ${levelFor(id, 'normal')}`}>{brief ? 'Lv' : 'Level'} {levelFor(id, 'normal')}</span>;

const Fighting = ({ here }) => (
  <span className="fl-here" title={`${heroes(here)} fighting here now`}><Glyph id="hero" className="size-3.5" />{here}</span>
);

/** Stands at the floor from which on there are Mythical and Legendary pieces. */
const Fine = ({ id }) => id === FINE_FLOOR && <span className="fl-fine" title="Mythical and Legendary pieces begin here" aria-hidden="true"><i /><i /></span>;

/** What every floor is to the list and to a screen reader. */
function option(id, on, state, able, here) {
  const next = DIFFICULTIES[Math.min(able, ALL - 1)];
  const level = able === ALL ? 'you have the level for every difficulty' : `${next.name} needs level ${levelFor(id, next.id)}, which you do not have yet`;
  return {
    id: `floor-${id}`,
    'data-floor': id,
    role: 'option',
    'aria-selected': on,
    'aria-label': `Floor ${id}, ${floorOf(id).name}, ${bossOf(id).name}, ${state}, ${level}${id === FINE_FLOOR ? ', Mythical and Legendary pieces begin here' : ''}${here ? `, ${heroes(here)} fighting here now` : ''}`,
  };
}

/** `rests`: the list may come to rest with this floor on top. */
export const Row = memo(function Row({ id, done, able, on, here, rests, open }) {
  const { name } = floorOf(id);
  const boss = bossOf(id).name;
  return (
    <div {...option(id, on, done ? `${done} of ${ALL} difficulties cleared` : open ? 'open' : 'locked', able, here)} className={cx('fl-row', done > 0 && 'is-won', !open && 'is-locked', on && 'is-on', rests && 'can-rest')}>
      <span className="fl-number">
        <span className="font-display leading-none">{id}</span>
        {done > 0 ? <Windows id={id} lit={done} able={able} /> : <Level id={id} able={able} brief />}
      </span>
      <span className="fl-label">
        <span className="fl-name" title={name}>{name}<Fine id={id} /></span>
        <span className="fl-boss" title={boss}>{!open && <Glyph id="lock" className="size-3" />}{boss}</span>
      </span>
      {here > 0 && <Fighting here={here} />}
    </div>
  );
});

/** Why this floor comes first, or what it still takes. */
function reason(id, done, able) {
  const boss = midSentence(bossOf(id).name);
  if (!done && !able) return `Reach level\u00a0${levelFor(id, 'normal')} to enter`;
  if (id < TOP_FLOOR) return `Beat ${boss} to open floor ${id + 1}`;
  if (!done) return `Beat ${boss} and the climb is done`;
  return done < ALL ? `All ${TOP_FLOOR} floors cleared. Next up, ${DIFFICULTIES[done].name}.` : `All ${TOP_FLOOR} floors cleared. Summit mastered!`;
}

/** The floor to beat next. Once all are beaten, the last one. `small`: no room for its boss. */
export const Card = memo(function Card({ id, done, able, on, here, rests, small, allOpen }) {
  return (
    <div
      {...option(id, on, done ? `${done} of ${ALL} difficulties cleared` : 'next to clear', able, here)}
      className={cx('fl-row fl-card', small && 'is-small', id > 99 && 'is-long', done > 0 ? 'is-won' : !able && 'is-short', on && 'is-on', rests && 'can-rest')}
    >
      <span className="fl-top">
        <span className="font-display">{id}</span>
        <span className="fl-facts">
          {here > 0 && <Fighting here={here} />}
          {!small && <span className="fl-next">{done ? 'Cleared' : 'Next floor'}</span>}
          {done > 0 ? <Windows id={id} lit={done} able={able} /> : able > 0 && <Level id={id} able={able} brief={small} />}
        </span>
      </span>
      <span className="fl-name" title={floorOf(id).name}>{floorOf(id).name}<Fine id={id} /></span>
      {!small && <Champion kind={bossOf(id).id} beaten={done > 0} />}
      <span className="fl-why">{allOpen && !done ? 'All floors and difficulties unlocked' : reason(id, done, able)}</span>
    </div>
  );
});

/** For how many heroes a region is built: "3 heroes", "3 to 4 heroes". */
function party({ floors: [first, last] }) {
  const [from, to] = [recommendedParty(first), recommendedParty(last)];
  return from === to ? heroes(to) : `${from} to ${heroes(to)}`;
}

/** `cleared`: how many of its floors are. */
export function RegionHeading({ region, size, cleared }) {
  const [first, last] = region.floors;
  return (
    <div className="fl-heading" aria-hidden="true">
      <p className="fl-region">{region.name}</p>
      <p className="fl-note">
        <span>Floors {first}–{last}</span>
        {cleared ? <span className="fl-cleared"><Glyph id="check" className="size-3.5" />{cleared} / {size}</span> : <span>{party(region)}</span>}
      </p>
    </div>
  );
}
