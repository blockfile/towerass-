import { create } from 'zustand';

const blank = {
  phase: 'loading', // loading | waiting | live | over
  offline: false,
  problem: null,
  floorId: 1,
  difficultyId: 'normal',
  boss: null, // { name, title, hp, maxHp, brk, broken, wounded }
  me: null, // { classId, level, skills, hp, maxHp, mana, maxMana, shield, charges, maxCharges, potions, focus, down }
  allies: [],
  banner: null, // { key, title, sub, tone }
  reviving: null, // name of the ally in reach
  result: null,
};
/** What the fight's HUD shows. Written by Game, read by React. */
export const useFight = create(() => blank);
export const resetFight = () => useFight.setState(blank, true);
