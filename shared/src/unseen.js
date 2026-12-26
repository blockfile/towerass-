/**
 * Being unseen: the status `veil`. No enemy sees whoever has it, also when they are alone. Every source gives it like any
 * other status, a skill, a bound item or a draught: grant { id: 'veil', time }, and with `value` how much its ambush adds.
 * What it means for heroes and enemies is in server/src/game/unseen.js.
 */
import { angleBetween, yawTo } from './combat.js';

export const UNSEEN = {
  /** Share of its time while a boss is there. Enemies get used to it on top of that, like to stuns: see TIRED. */
  boss: 0.7,
  /** How much the ambush adds to a blow, unless the status has a value of its own. It is always a critical hit. */
  ambush: 0.5,
  /** The ambush adds this many times as much from behind, */
  behind: 1.5,
  /** which begins this far from where the enemy looks, in radians. */
  back: 2,
};

/** Whether (x, z) lies behind an enemy. */
export const isBehind = (foe, x, z) => angleBetween(yawTo(foe.x, foe.z, x, z), foe.yaw) >= UNSEEN.back;
