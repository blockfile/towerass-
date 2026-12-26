import { create } from 'zustand';

const blank = {
  phase: 'loading', // loading | waiting | live | over
  offline: false,
  problem: null,
  floorId: 1,
  difficultyId: 'normal',
  boss: null, // { name, title, hp, maxHp, brk, broken, wounded, statuses: [{ id, until, span, v, lit }] }
  me: null, // { classId, level, skills, levels, hp, maxHp, mana, maxMana, shield, charges, maxCharges, potions, focus, down, statuses: [{ id, until, v }] }
  allies: [], // { id, name, classId, level, hp, maxHp, shield, down, offline, revive, statuses: [id] }
  lit: {}, // { [skill]: effect }: keys that would make a stronger combo right now, and the enemy's effect that does it
  songs: [], // { s: skill, by: name, mine, near, until }
  banner: null, // { key, title, sub, tone }
  reviving: null, // name of the ally in reach
  result: null,
};
/** What the fight's HUD shows. Written by Game, read by React. */
export const useFight = create(() => blank);
export const resetFight = () => useFight.setState(blank, true);
