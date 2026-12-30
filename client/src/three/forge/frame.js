/**
 * How a recipe is held. A recipe is a function `({ rand }) => bits`; besides bits its list may hold what this file makes:
 *   look({ lean: -60, roll: 10, fill: 0.92 })          how the picture is posed, framed and lit
 *   pair(KNIFE.fang(), KNIFE.claw(), { pose: 'fan' })  two daggers; without a second one it is the mirror image
 *   room([x, y, z], ...)                               keeps a place in the picture free for light
 */
import { flat, mirror } from './bits.js';

export const look = (o) => ({ look: o });
export const room = (...corners) => ({ room: corners });
export const pair = (right, left = mirror(right), o = {}) => [...flat(right).map((b) => ({ ...b, hand: 'R' })), ...flat(left).map((b) => ({ ...b, hand: 'L' })), look({ pose: 'cross', ...o })];

/** Units of the recipe => metres in the hand: along the weapon, across it, and what lies in the palm. */
export const HELD = {
  knuckles: { long: .17, wide: .17, palm: 0 },
  grimoire: { long: .235, wide: .235, palm: 0 },
  bow: { long: .43, wide: .43, palm: 0 },
  sword: { long: 0.68, wide: 0.56, palm: -0.21 },
  daggers: { long: 0.44, wide: 0.4, palm: -0.21 },
  staff: { long: 0.46, wide: 0.46, palm: -1.33 },
  mace: { long: 0.42, wide: 0.42, palm: -0.54 },
  lute: { long: 0.45, wide: 0.45, palm: 0 },
};
/** Which of the weapons a piece is: `f7.staff` or `en2.staff` => staff. */
export const kindOf = (id) => id.slice(id.indexOf('.') + 1);
