import { useRef, useState } from 'react';
import { SKILLS } from '@ascension/shared';
import { ARC } from '../fight/keys.js';
import { SLOT_KEYS, cx } from '../lib/format.js';
import { freeKey, label, saying } from './keys.js';
import HoverTip from './HoverTip.jsx';
import SkillTip from './SkillTip.jsx';
import { SkillTile } from './SkillTree.jsx';
import { Slab } from './ui.jsx';

const keyAt = (e) => {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-key]');
  return el ? Number(el.dataset.key) : null;
};

/**
 * Dragging a skill to a key with the mouse, or between keys also by finger.
 *   onDrop(id, i)   let go over key `i`, or anywhere else (null)
 * Returns { held: { id, over } | null, grab(id, byFinger), ghost } where `ghost` has to be rendered.
 */
export function useSkillDrag(onDrop) {
  const [held, setHeld] = useState(null);
  const ghost = useRef(null);
  const drop = useRef(onDrop);
  drop.current = onDrop;
  const grab = (id, byFinger = false) => (e) => {
    if (e.button !== 0 || (e.pointerType === 'touch' && !byFinger)) return;
    const from = [e.clientX, e.clientY];
    const listen = new AbortController();
    let over; // undefined until the pointer has really moved
    const move = (m) => {
      if (over === undefined && Math.hypot(m.clientX - from[0], m.clientY - from[1]) < 6) return;
      const now = keyAt(m);
      if (now !== over) setHeld({ id, over: now });
      over = now;
      // A finger would hide the picture, so it goes above the finger.
      if (ghost.current) ghost.current.style.transform = `translate(${m.clientX}px, ${m.clientY}px) translate(-50%, ${m.pointerType === 'touch' ? '-95%' : '-50%'})`;
    };
    const stop = () => {
      listen.abort();
      setHeld(null);
    };
    const signal = { signal: listen.signal };
    window.addEventListener('pointermove', move, signal);
    window.addEventListener('pointercancel', stop, signal);
    window.addEventListener('keydown', (k) => {
      if (k.key !== 'Escape') return;
      k.preventDefault();
      stop();
    }, signal);
    window.addEventListener('pointerup', (u) => {
      stop();
      if (over === undefined) return;
      // The release would otherwise count as a click on whatever is underneath.
      const swallow = (c) => c.stopPropagation();
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }));
      drop.current(id, keyAt(u));
    }, signal);
  };
  return {
    held,
    grab,
    ghost: held && <span ref={ghost} className={cx('skill-ghost', held.over !== null && 'is-over')}><SkillTile id={held.id} eager className="w-full" /></span>,
  };
}

/** What stands on a key: its letter, or on a phone the place of the button among the eight around the attack. */
export function Cap({ i, s }) {
  if (!s.touch) return <kbd className="key-cap">{SLOT_KEYS[i]}</kbd>;
  return (
    <svg viewBox="-265 -269 265 269" className="key-place" aria-hidden="true">
      <path d="M0 0H-84A84 84 0 0 1 0-84z" />
      {ARC.map(([right, bottom], k) => <circle key={k} cx={-right} cy={-bottom} r={k === i ? 38 : 22} className={k === i ? 'is-here' : undefined} />)}
    </svg>
  );
}

const Swap = () => (
  <svg viewBox="0 0 16 16" className="key-swap" aria-hidden="true">
    <path d="M0 0h16v16H0z" fill="var(--color-dusk-950)" />
    <path d="M2 5.2h8.2V2.6L14 6H2zM14 10.8H5.8v2.6L2 10h12z" fill="var(--color-bone)" />
  </svg>
);

/**
 * The eight keys a hero takes into a fight, the skills that are on none, and the points left. What goes where is the
 * player's choice, so the row says so, and the row itself asks.
 *   ask       what it waits for, see saying() in keys.js
 *   note      { title, text, at, struck, list } what has just changed, see moved(): the keys in `list` are spelled out
 *   rest      learned skills without a key
 *   onKey(i), onLoose(id)   chosen     onOff(id)  off its key     onLeave()  nothing is to change
 * A double click on a key counts once, or its second half would undo the first.
 */
export default function SkillSlots({ ref, c, points, ask, note, rest, drag, s, onKey, onLoose, onOff, onLeave }) {
  const { held, grab } = drag;
  const { slots } = c;
  // Hover must not change dock geometry. Only a deliberate selection or drag changes its instructions.
  const calm = note ?? saying({ slots, ask, at: null, rest, s });
  const said = held ? saying({ slots, ask, held: held.id, at: held.over, rest, s }) : calm;
  const from = ask?.id ? slots.indexOf(ask.id) : -1;
  const guess = ask?.id && from < 0 ? freeKey(slots) : -1;
  const press = (i) => (e) => {
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1 }[e.key];
    if ((e.key === 'Delete' || e.key === 'Backspace') && slots[i]) onOff(slots[i]);
    else if (to !== undefined) e.currentTarget.parentElement.querySelector(`[data-key="${to}"]`)?.focus();
    // The Enter that learned the skill may still be down.
    else if (e.key !== 'Enter' || !e.repeat) return;
    e.preventDefault();
  };
  return (
    <div ref={ref} className="skill-dock">
      <Slab as="section" aria-label={`What goes on which ${s.one}`} className={cx('key-bar pointer-events-auto', (ask || held) && 'is-asking', !ask && !held && !note && 'is-idle')}>
        <div className="key-row">
          <p className="flex w-11 shrink-0 flex-col items-center self-center">
            <strong className={cx('font-display text-4xl leading-none font-medium lg:text-5xl', points ? 'text-ember' : 'text-dusk-300')}>{points}</strong>
            <span className="text-sm leading-tight text-bone-dim">{points === 1 ? 'point' : 'points'}</span>
          </p>
          <div className="key-grid">
            {SLOT_KEYS.map((key, i) => {
              const id = slots[i];
              const struck = note?.struck.includes(i);
              const own = !!ask && (ask.id ? from === i : ask.key === i);
              const prompt = saying({ slots, ask, at: i, rest, s });
              const tip = id ? <SkillTip c={c} id={id} hint={key} note={ask && prompt.text} /> : (
                <section><header><strong>Empty slot</strong><kbd>{key}</kbd></header><p>{ask?.id ? `Click or press ${key} to assign ${SKILLS[ask.id].name}.` : prompt.text}</p></section>
              );
              return (
                <HoverTip as="button" tip={!held && tip}
                  key={key}
                  type="button"
                  data-key={i}
                  aria-label={label(slots, ask, i, s)}
                  onClick={(e) => e.detail < 2 && onKey(i)}
                  onPointerDown={id ? grab(id, true) : undefined}
                  onKeyDown={press(i)}
                  className={cx('key-slot', (held || ask) && 'is-asked', held?.over === i && 'is-over', own && !ask.fresh && 'is-chosen', (guess === i || (own && ask.fresh)) && 'is-suggested', id && held?.id === id && 'is-lifted')}
                >
                  <SkillTile key={struck ? note.n : 0} id={id ?? (guess === i ? ask.id : undefined)} className={cx(!id && 'is-empty', guess === i && 'is-guess', struck && 'is-raised')} />
                  {id && <Swap />}
                  {c.castRanks?.[id] && <span className="key-cast-rank">R{c.castRanks[id]}</span>}
                  <Cap i={i} s={s} />
                </HoverTip>
              );
            })}
          </div>
        </div>
        <div className="key-text">
          <div className="text-sm leading-snug text-bone-dim" aria-hidden="true">
            <strong className={ask || held ? 'text-ember' : 'text-bone'}>{said.title}</strong>{' '}
            {said.list?.length > 0 && <ul className="my-1 flex flex-wrap gap-x-3 gap-y-1">{said.list.map((i) => <li key={i} className="flex items-center gap-1.5"><Cap i={i} s={s} />{SKILLS[slots[i]].name}</li>)}</ul>}
            {said.text}
          </div>
          {ask?.id && from >= 0 && !ask.fresh && <button type="button" className="key-link" onClick={() => onOff(ask.id)}>Take it off</button>}
          {ask?.id && from < 0 && <button type="button" data-leave className="key-link" onClick={onLeave}>Keep my {s.one}s</button>}
        </div>
        {rest.length > 0 && (
          <div role="group" aria-label={`Learned, on no ${s.one}`} className="key-rest">
            <p className="text-sm leading-tight text-bone-dim">Unassigned</p>
            <div className="scroll-thin key-unassigned">
              {rest.map((id) => (
                <HoverTip as="button" tip={<SkillTip id={id} c={c} />} key={id} type="button" aria-label={SKILLS[id].name} onClick={(e) => e.detail < 2 && onLoose(id)} onPointerDown={grab(id)} className={cx('skill-pick', ask?.id === id && 'is-chosen')}>
                  <SkillTile id={id} className="w-full" />
                </HoverTip>
              ))}
            </div>
          </div>
        )}
        <p role="status" className="sr-only">{calm.title} {calm.list?.map((i) => `${SKILLS[slots[i]].name} on ${s.at(i)}. `)}{calm.text}</p>
      </Slab>
    </div>
  );
}
