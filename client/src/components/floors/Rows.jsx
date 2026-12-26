import { memo } from 'react';
import { DIFFICULTIES, FINE_FLOOR, TOP_FLOOR, bossOf, floorOf, recommendedParty } from '@ascension/shared';
import { cx } from '../../lib/format.js';
import { floorRange } from '../../lib/tower.js';
import { Glyph } from '../icons.jsx';
import Champion from './Champion.jsx';

const ALL = DIFFICULTIES.length;
export const heroes = (n) => `${n} ${n === 1 ? 'hero' : 'heroes'}`;
const midSentence = (name) => name.replace(/^The /, 'the ');

/** The storey again, close up: one window per difficulty, lit when cleared. */
const Windows = ({ lit }) => (
  <span className="fl-panes" title={`${lit} of ${ALL} difficulties cleared`} aria-hidden="true">
    {DIFFICULTIES.map((d, i) => <i key={d.id} className={i < lit ? 'is-lit' : undefined} />)}
  </span>
);

const Fighting = ({ here, className }) => (
  <span className={cx('fl-here', className)} title={`${heroes(here)} fighting here now`}><Glyph id="hero" className="size-3.5" />{here}</span>
);

/** Stands at the floor from which on there are Mythical and Legendary pieces. */
const Fine = ({ id }) => id === FINE_FLOOR && <span className="fl-fine" title="Mythical and Legendary pieces begin here" aria-hidden="true"><i /><i /></span>;

/** What every floor is to the list and to a screen reader. */
function option(id, on, state, here) {
  return {
    id: `floor-${id}`,
    'data-floor': id,
    role: 'option',
    'aria-selected': on,
    'aria-label': `Floor ${id}, ${floorOf(id).name}, ${bossOf(id).name}, ${state}${id === FINE_FLOOR ? ', Mythical and Legendary pieces begin here' : ''}${here ? `, ${heroes(here)} fighting here now` : ''}`,
  };
}

/** `rests`: the list may come to rest with this floor on top. */
export const Row = memo(function Row({ id, done, on, here, rests }) {
  const { name } = floorOf(id);
  const boss = bossOf(id).name;
  return (
    <div {...option(id, on, done ? `${done} of ${ALL} difficulties cleared` : 'locked', here)} className={cx('fl-row', !done && 'is-locked', on && 'is-on', rests && 'can-rest')}>
      <span className={cx('fl-number', id > 99 && 'is-long')}>
        <span className="font-display leading-none">{id}</span>
        {done > 0 && <Windows lit={done} />}
      </span>
      <span>
        <span className="fl-name">{name}<Fine id={id} /></span>
        <span className="fl-boss">{boss}</span>
      </span>
      {/* Beside the shorter of the two names, where there is always room. */}
      {here > 0 && <Fighting here={here} className={name.length > boss.length && 'is-low'} />}
    </div>
  );
});

/** Why this floor comes first. */
function reason(id, done) {
  const boss = midSentence(bossOf(id).name);
  if (id < TOP_FLOOR) return `Beat ${boss} to open floor ${id + 1}`;
  if (!done) return `Beat ${boss} and the climb is done`;
  return `All ${TOP_FLOOR} floors are beaten${done < ALL ? `. ${DIFFICULTIES[done].name} is still open here.` : ', this one at every difficulty.'}`;
}

/** The floor to beat next. Once all are beaten, the last one. `small`: no room for its boss. */
export const Card = memo(function Card({ id, done, on, here, rests, small }) {
  return (
    <div
      {...option(id, on, done ? `${done} of ${ALL} difficulties cleared` : 'next to clear', here)}
      className={cx('fl-row fl-card', small && 'is-small', id > 99 && 'is-long', done > 0 && 'is-won', on && 'is-on', rests && 'can-rest')}
    >
      <span className="fl-top">
        <span className="font-display">{id}</span>
        <span className="fl-facts">
          {here > 0 && <Fighting here={here} />}
          {done > 0 && <Windows lit={done} />}
        </span>
      </span>
      <span className="fl-name">{floorOf(id).name}<Fine id={id} /></span>
      {!small && <Champion kind={bossOf(id).id} beaten={done > 0} />}
      <span className="fl-why">{reason(id, done)}</span>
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
  const note = cleared === size ? ', all cleared' : cleared ? `, ${cleared} cleared` : `, for ${party(region)}`;
  return (
    <div className="fl-heading" aria-hidden="true">
      <p className="fl-region">{region.name}</p>
      <p className="fl-note">{floorRange(region)}{note}</p>
    </div>
  );
}
