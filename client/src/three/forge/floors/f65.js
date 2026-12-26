/** The Sleepless Ward — The king has not slept in two hundred years. Nor has anyone. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The waking edge
  'f65.sword': () => [sword({ blade: BLADE.forked({ of: S.blued }), guard: GUARD.horns({ of: S.silver }), grip: GRIP.plain({ of: S.purple, band: S.silver }), pommel: POMMEL.bell({ of: S.silver }) }), look({ lean: -50, roll: 19 })],

  // Two sharp reminders
  'f65.daggers': () => pair(KNIFE.sai({ of: S.blued, grip: S.purple }), undefined, { pose: 'side' }),

  // Night watchman’s lamp
  'f65.staff': () => [staff({ head: HEAD.lantern({ of: S.silver, light: '#7ab4ff', roof: S.blued }), shaft: SHAFT.jointed({ of: S.ebony, ring: S.silver }) }), look({ lean: -35, roll: 21 })],

  // The alarm
  'f65.mace': () => [mace({ head: MACE.bell({ of: S.silver, clapper: S.sapphire }), handle: HANDLE.iron({ of: S.silver }) }), look({ lean: -29, roll: 16, tilt: 6 })],

  // March at midnight
  'f65.lute': () => [lute({ body: BODY.box({ wood: S.ebony, face: S.bluehide, rim: S.silver }), neck: NECK.bound({ of: S.ebony, wound: S.purple }), head: PEGBOX.spear({ of: S.blued, peg: S.silver }), strings: 5, string: '#7ab4ff' }), look({ lean: -39, roll: -24 })],
};
