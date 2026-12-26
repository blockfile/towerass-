import { useRef, useState } from 'react';
import { SKILLS } from '@ascension/shared';
import { SLOT_KEYS, cx } from '../lib/format.js';
import { Slab } from './ui.jsx';
import { SkillTile } from './SkillTree.jsx';

/** `slots` with skill `id` on key `i`. A skill already there trades places, or gives way if the new one had no key. */
export function placed(slots, id, i) {
  const next = [...slots];
  const from = next.indexOf(id);
  if (i < next.length) {
    if (from >= 0) next[from] = next[i];
    next[i] = id;
    return next;
  }
  // Keys fill from the left, so any empty one means the next free one.
  if (from >= 0) next.splice(from, 1);
  return [...next, id];
}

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
    window.addEventListener('keydown', (k) => k.key === 'Escape' && stop(), signal);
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

/**
 * The six keys a hero takes into a fight, and the points left.
 *   selected   the skill shown in detail; when it could be on a key and is not, the keys ask for it
 *   onKey(i)   a key was pressed      onMove(id, i)   to another key, or off (null)
 */
export default function SkillSlots({ slots, points, selected, asking, drag, onKey, onMove }) {
  const { held, grab } = drag;
  const wanted = held?.id ?? (asking ? selected : null);
  const keys = (id, i) => (e) => {
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1 }[e.key];
    if (e.key === 'Delete' || e.key === 'Backspace') onMove(id, null);
    else if (to >= 0 && to < slots.length) {
      onMove(id, to);
      e.currentTarget.parentElement.querySelector(`[data-key="${to}"]`)?.focus();
    } else return;
    e.preventDefault();
  };
  return (
    <div className="pointer-events-none sticky bottom-16 z-10 bg-[linear-gradient(transparent,var(--color-dusk-950)_1.25rem)] pt-3 pb-2 md:bottom-0 md:pb-4">
      <Slab as="section" aria-label="Keys for the fight" className="pointer-events-auto flex flex-wrap items-center gap-x-2 gap-y-2 px-2.5 py-2.5 [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-800)] sm:gap-x-6 lg:px-5">
        <p role="status" className="flex shrink-0 items-center gap-3 max-lg:flex-col max-lg:gap-0">
          <strong className={cx('font-display text-4xl leading-none font-medium lg:text-5xl', points ? 'text-ember' : 'text-dusk-300')}>{points}</strong>
          <span className="text-sm leading-tight text-bone-dim lg:w-14">{points === 1 ? 'point' : 'points'}<span className="max-lg:hidden"> to spend</span></span>
        </p>
        <div className="grid flex-1 grid-cols-6 gap-1 sm:flex sm:gap-3">
          {SLOT_KEYS.map((key, i) => {
            const id = slots[i];
            const name = id ? SKILLS[id].name : 'empty';
            return (
              <button
                key={key}
                type="button"
                data-key={i}
                aria-label={wanted ? `Key ${key}, ${name}. Put ${SKILLS[wanted].name} here` : `Key ${key}, ${name}`}
                title={name === 'empty' ? undefined : name}
                onClick={() => onKey(i)}
                onPointerDown={id && grab(id, true)}
                onKeyDown={id && keys(id, i)}
                className={cx('key-slot [--tile:100%] sm:[--tile:3.5rem] min-[85rem]:[--tile:4rem]', wanted && 'is-asked', held?.over === i && 'is-over', !wanted && id && id === selected && 'is-chosen', held?.id === id && id && 'is-lifted')}
              >
                <SkillTile id={id} className={!id && 'is-empty'} />
                <kbd>{key}</kbd>
              </button>
            );
          })}
        </div>
        {/* On narrow screens this line pushes the keys down, which must not happen under a finger that drags one. */}
        <p role="status" className={cx('text-sm leading-snug xl:max-w-40 min-[90rem]:max-w-48', wanted ? 'font-bold text-ember' : 'text-bone-dim', asking ? 'max-xl:order-first max-xl:w-full' : 'max-xl:sr-only')}>
          {wanted ? `Choose a key for ${SKILLS[wanted].name}.` : 'These go into the fight with you, next to your basic attack.'}
        </p>
      </Slab>
    </div>
  );
}
