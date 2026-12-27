import { SKILL_SLOTS, SKILLS, isActive, placeOfSkill } from '@ascension/shared';
import { SLOT_KEYS } from '../lib/format.js';
import { useMedia } from '../lib/hooks.js';

/** Where the buttons of ARC in fight/keys.js sit under the thumb. */
const PLACES = ['inner', 'lower left', 'left', 'upper left', 'top', 'top right', 'outer left', 'outer top'];
const KEYS = { touch: false, one: 'key', click: 'Click', at: (i) => `key ${SLOT_KEYS[i]}` };
const BUTTONS = { touch: true, one: 'button', click: 'Tap', at: (i) => `the ${PLACES[i]} button` };

/** What the eight places are called. A phone has no keys, so there they are buttons, named by where they are in the fight. */
export const useSpots = () => (useMedia('(hover: none) and (pointer: coarse)') ? BUTTONS : KEYS);

/** Whether a skill, once learned, wants a key: not the basic attack, and nothing that is always active. */
export const hasKey = (id) => isActive(id) && !!placeOfSkill(id).path;
/** Learned, but on no key. */
export const loose = (c) => Object.keys(c.skills).filter((id) => c.skills[id] > 0 && hasKey(id) && !c.slots.includes(id));
export const freeKey = (slots) => SLOT_KEYS.findIndex((_, i) => !slots[i]);

/** `slots` with skill `id` on key `i`, or on none (null). A skill already there trades places, or gives way if the new one had no key. */
export function placed(slots, id, i) {
  const next = Array.from({ length: SKILL_SLOTS }, (_, k) => slots[k] ?? null);
  const from = next.indexOf(id);
  if (from >= 0) next[from] = i === null ? null : next[i];
  if (i !== null) {
    if (SKILLS[id]?.lent) {
      const previous = next.findIndex((k) => SKILLS[k]?.lent);
      if (previous !== -1) next[previous] = null;
    }
    next[i] = id;
  }
  return next;
}

const name = (id) => SKILLS[id].name;
const stays = (s) => `It stays learned and can go back on a ${s.one} at any time.`;
/** What becomes of the skills whose key went to another. `verb` is "gives way" or "gave way". */
export function giveWay(ids, verb, s) {
  if (ids.length < 2) return ids.length ? `${name(ids[0])} ${verb}. ${stays(s)}` : '';
  return `${ids.slice(0, -1).map(name).join(', ')} and ${name(ids.at(-1))} ${verb.replace('gives', 'give')}. They stay learned and can go back on a ${s.one} at any time.`;
}

/**
 * What the row says once skill `id` has gone from `slots` to key `i`, or off (null).
 *   at      the key it happened to: pointing at it says nothing new     struck  the keys that have changed
 */
export function moved(slots, id, i, s) {
  const from = slots.indexOf(id);
  const other = slots[i];
  const again = `${s.click} a ${s.one} to change it.`;
  if (i === null) return { at: from, title: `${name(id)} is off the ${s.one}s.`, text: stays(s), struck: [] };
  if (!other || from < 0) return { at: i, title: `${name(id)} is on ${s.at(i)}.`, text: other ? giveWay([other], 'gave way', s) : again, struck: [i] };
  if (from === i) return { at: i, title: `${name(id)} is on ${s.at(i)}.`, text: again, struck: [i] };
  return { at: i, title: `${name(id)} is on ${s.at(i)}, ${name(other)} on ${s.at(from)}.`, text: again, struck: [i, from] };
}

/**
 * What the row says before.
 *   ask   what it waits for: { id } a key for this skill, { id, fresh } for one just learned, { key } a skill for this empty key
 *   held  the skill that is being dragged     at  the key that is pointed at, or null     rest  skills without a key
 */
export function saying({ slots, ask, held, at, rest, s }) {
  const on = at === null ? null : slots[at];
  const id = held ?? ask?.id;
  if (!id && ask) {
    const which = rest.length ? `${s.click} a skill: one without a ${s.one}, or one on another ${s.one}.` : `${s.click} the skill that should move here.`;
    return { title: `What goes on ${s.at(ask.key)}?`, text: on ? `${name(on)} moves here from ${s.at(at)}.` : which };
  }
  if (!id) {
    if (on) return { title: `${name(on)} is on ${s.at(at)}.`, text: `${s.click} to move it, swap it or take it off.` };
    if (at !== null) return { title: `${s.touch ? 'This button' : `Key ${SLOT_KEYS[at]}`} is empty.`, text: `${s.click} to put a skill on it.` };
    return { title: `You choose the ${s.one}s.`, text: `${s.click} one to change it.` };
  }
  const from = slots.indexOf(id);
  const fresh = ask?.fresh && !held;
  const title = from >= 0 && !fresh ? `${name(id)} is on ${s.at(from)}.` : `Which ${s.one} for ${name(id)}?`;
  const how = s.touch ? 'Tap one.' : 'Press the key or click it.';
  const free = freeKey(slots);
  if (at !== null && at !== from) {
    if (from < 0 && at === free && !held) return { title, text: s.touch ? `Tap one: ${s.at(at)} is free.` : `${how} Enter puts it on ${s.at(at)}.` };
    if (!on) return { title, text: `It goes on ${s.at(at)}.` };
    return { title, text: from < 0 ? giveWay([on], 'gives way', s) : `It goes on ${s.at(at)}, and ${name(on)} on ${s.at(from)}.` };
  }
  if (held) return { title, text: from < 0 ? 'Let go over the one you want.' : 'Let go over another, or beside them to take it off.' };
  if (from >= 0 && !fresh) return { title, text: s.touch ? 'Tap the one it should go to.' : 'Press or click the key it should go to.' };
  if (from >= 0) return { title, text: s.touch ? `${how} Until then it is on ${s.at(from)}.` : `${how} Enter keeps it on ${s.at(from)}.` };
  return { title, text: free < 0 ? `${how} The skill on it gives way, but stays learned.` : how };
}

/** What a key says to those who cannot see the row. */
export function label(slots, ask, i, s) {
  const on = slots[i];
  const here = `${s.at(i).replace(/^./, (x) => x.toUpperCase())}, ${on ? name(on) : 'empty'}. `;
  if (ask?.id) {
    const from = slots.indexOf(ask.id);
    if (from === i) return `${here}Keep it here`;
    const what = `${here}Put ${name(ask.id)} here`;
    if (!on) return what;
    return `${what}, ${from < 0 ? `${name(on)} gives way` : `${name(on)} goes on ${s.at(from)}`}`;
  }
  if (ask) return here + (on ? `Move it to ${s.at(ask.key)}` : ask.key === i ? 'Leave it empty' : 'Fill this one instead');
  return here + (on ? 'Move it, swap it or take it off' : 'Put a skill on it');
}
