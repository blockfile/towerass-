import { create } from 'zustand';

const blank = {
  phase: 'loading', // loading | waiting | live | over
  offline: false,
  problem: null,
  floorId: 1,
  difficultyId: 'normal',
  arena: null,
  queue: null,
  boss: null, // { name, title, hp, maxHp, brk, broken, wounded, statuses: [{ id, until, span, v }] }
  bar: null,
  me: null, // { classId, level, skills, levels, hp, maxHp, mana, maxMana, shield, charges, maxCharges, potions, focus, down, statuses: [{ id, until, v }] }
  allyId: null, // Manual support target, or automatic targeting.
  encounters: [],
  allies: [], // { id, name, classId, level, hp, maxHp, shield, down, offline, revive, statuses: [id] }
  songs: [], // { s: skill, by: name, mine, near, until }
  banner: null, // { key, title, sub, tone }
  reviving: null, // name of the ally in reach
  result: null,
};
/** What the fight's HUD shows. Written by Game, read by React. */
export const useFight = create(() => blank);
export const resetFight = () => useFight.setState(blank, true);
