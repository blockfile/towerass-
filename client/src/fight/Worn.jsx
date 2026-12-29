import { memo, useEffect, useRef } from 'react';
import { BUFFS, buffLabel, STATUSES } from '@ascension/shared';
import { StatusIcon, statusColor } from '../components/icons.jsx';
import HoverTip from '../components/HoverTip.jsx';
import StatusTip from '../components/StatusTip.jsx';
import { cx } from '../lib/format.js';

/**
 * What helps or harms someone right now, each with the time it has left: your own hero's large above your health, and
 * small at the hero's feet, where your eyes are in a fight; a boss's on its plate. The clock writes straight to the page,
 * without re-rendering React.
 */
const SHIELD = { name: 'Shield', bad: false, desc: 'Takes the damage before your HP does.' };
const about = (id) => STATUSES[id] ?? SHIELD;
/** From here on it is about to run out; what only lasts a few seconds, in its last third. On an enemy most things do. */
const SOON = 3;
const SOON_ON_FOE = 1;
/** More would hide the ground around the hero. */
const AT_FEET = 6;

const Sign = memo(StatusIcon);

function Worn({ game, id, until, span, v, song, raised, by, foe = false, atFeet = false }) {
  const soon = foe ? SOON_ON_FOE : Math.min(SOON, span / 3);
  const box = useRef(), text = useRef(), rest = useRef();
  useEffect(() => {
    if (until === null) {
      box.current?.classList.remove('is-ending');
      text.current.textContent = '';
      rest.current.style.transform = '';
      return undefined;
    }
    const tick = (now) => {
      if (!box.current) return;
      const left = Math.max(0, until - now);
      const words = String(Math.ceil(left));
      if (text.current.textContent !== words) text.current.textContent = words;
      rest.current.style.transform = `scaleX(${Math.min(1, left / Math.max(span, 0.1)).toFixed(3)})`;
      box.current.classList.toggle('is-ending', left < soon);
    };
    game.watchers.add(tick);
    return () => game.watchers.delete(tick);
  }, [game, until, span, soon]);
  const { name, bad } = about(id);
  return (
    <HoverTip as="li" ref={box} data-inspect="" tabIndex={atFeet ? undefined : 0} aria-label={BUFFS[id] ? name + ' ' + buffLabel(id, v) : name}
      tip={<StatusTip game={game} id={id} v={v} until={until} song={song} raised={raised} by={by} foe={foe} />}
      className={cx('worn', foe ? 'is-foe' : bad && 'is-bad')} style={foe ? { '--sign': statusColor(id) } : undefined}>
      <span className="worn-top">
        <Sign id={id} />
        {raised && <b className="worn-count">{raised.length}</b>}
        {id === 'aegis' && v > 1 && <b className="worn-count">{v}</b>}
        <span ref={text} className="worn-left" />
      </span>
      <span className="worn-name" aria-hidden="true">{BUFFS[id] ? buffLabel(id, v) : name}</span>
      <i className="worn-rest"><b ref={rest} /></i>
    </HoverTip>
  );
}

const pressing = (list) => [...list].sort((a, b) => about(b.id).bad - about(a.id).bad);

export function Statuses({ game, me, className }) {
  if (!me.statuses.length) return null;
  return <ul aria-label="Your statuses" className={cx('worn-row', className)}>{pressing(me.statuses).map((s) => <Worn key={s.id} game={game} {...s} />)}</ul>;
}

/** What a boss carries. One that a key of yours could use right now stands out in its own colour, like that key. */
export function OnBoss({ game, statuses, className }) {
  if (!statuses.length) return null;
  return <ul aria-label="On the boss" className={cx('worn-row justify-center', className)}>{statuses.map((s) => <Worn key={s.id} game={game} foe {...s} />)}</ul>;
}

/** The same at the feet of the hero, following every step. */
export function AtFeet({ game, me }) {
  const row = useRef();
  const any = me.statuses.length > 0 && !me.down;
  useEffect(() => {
    if (!any) return undefined;
    const follow = () => {
      const p = game.myPlace();
      if (p && row.current) row.current.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, 0)`;
    };
    game.watchers.add(follow);
    return () => game.watchers.delete(follow);
  }, [game, any]);
  if (!any) return null;
  return <ul ref={row} aria-hidden="true" className="worn-row is-at-feet">{pressing(me.statuses).slice(0, AT_FEET).map((s) => <Worn key={s.id} game={game} atFeet {...s} />)}</ul>;
}
