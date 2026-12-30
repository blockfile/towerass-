/** What the town's screen shows. The engine (world.js) writes it, React reads it. */
import { create } from 'zustand';
import { CHAT_PREVIEW_MS } from '../lib/chatPreview.js';

const FRESH = {
  /** Loading the scene, joining the town, live, then entering a building. */
  phase: 'loading',
  /** The camera is still coming down along the Tower. Any key, click or tap ends it. */
  arriving: false,
  offline: false,
  /** A sentence to show instead of the town, or null. */
  problem: null,
  /** Everyone else here: { n, characterId, name, classId, role, level, power, look, top, party } */
  people: [],
  /** Id of the place the hero stands at, or null. */
  place: null,
  destination: null,
  /** Nearby seat kind, or the action available on a raised seat. */
  seat: null,
  /** Townsperson in reach, or null: { id, name, role }. `line` is set while they are speaking. */
  folk: null,
  line: null,
  /** characterId of the hero whose card is open, or null. */
  target: null,
  /** Newest last, at most 60: { key, characterId, name, text, mine } or { key, note } for news. */
  chat: [],
  /** The view from above. */
  map: false,
  /** The hero has taken a few steps. */
  walked: false,
  counts: { online: 0, town: 0, climbing: {} },
  /** An open invitation, or null: { from: { characterId, name, classId, role, level }, code, floorId, difficultyId } */
  invite: null,
};
export const useTown = create(() => FRESH);
export const resetTown = () => useTown.setState(FRESH, true);

let next = 1;
export const addChat = (line) => useTown.setState((s) => ({ chat: [...s.chat, { key: next++, ...line, previewUntil: performance.now() + CHAT_PREVIEW_MS }].slice(-60) }));

// ---- muting: kept in this browser, by hero

const KEY = 'ascension.muted';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};
/** { [characterId]: name } */
export const useMuted = create(() => load());
export const isMuted = (characterId) => !!useMuted.getState()[characterId];
export function setMuted(characterId, name, on) {
  const all = { ...useMuted.getState() };
  if (on) all[characterId] = name;
  else delete all[characterId];
  useMuted.setState(all, true);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Private windows may refuse; the mute then lasts until the page is closed.
  }
}
