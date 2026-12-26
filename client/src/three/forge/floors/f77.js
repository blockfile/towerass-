/** A Room, Remembered — Yours. Every detail but one. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // Bread knife from home
  'f77.sword': () => [sword({ blade: BLADE.saw({ of: S.pewter, teeth: 9 }), guard: GUARD.collar({ of: S.copper }), grip: GRIP.turned({ of: S.leather }), pommel: POMMEL.hook({ of: S.copper }) }), look({ lean: -40, roll: 31 })],

  // The good cutlery
  'f77.daggers': () => pair(KNIFE.chopper({ of: S.pewter, fit: S.copper, grip: S.leather }), KNIFE.sai({ of: S.copper, grip: S.leather }), { pose: 'side' }),

  // Old reading lamp
  'f77.staff': () => [staff({ head: HEAD.lantern({ of: S.copper, light: '#ffd05a', roof: S.pewter }), shaft: SHAFT.straight({ of: S.oak, fit: S.copper }) }), look({ lean: -33, roll: 19 })],

  // The familiar knock
  'f77.mace': () => [mace({ head: MACE.gavel({ of: S.oak, ring: S.copper }), handle: HANDLE.wood({ of: S.oak, fit: S.copper }) }), look({ lean: -41, roll: 19, tilt: 6 })],

  // A tune from downstairs
  'f77.lute': () => [lute({ body: BODY.waist({ wood: S.oak, face: S.honey, rim: S.copper }), neck: NECK.plain({ of: S.oak, fret: S.copper }), head: PEGBOX.bent({ of: S.oak, peg: S.copper }), strings: 5, string: '#ffd05a' }), look({ lean: -41, roll: -36 })],
};
