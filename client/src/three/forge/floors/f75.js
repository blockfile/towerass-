/** Throne of Thrones — Every king below this one was his footstool. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // Blade of the highest seat
  'f75.sword': () => [sword({ blade: BLADE.great({ of: S.gold }), guard: GUARD.crown({ of: S.bright, points: 5 }), grip: GRIP.twisted({ of: S.purple }), pommel: POMMEL.lobes({ of: S.bright }) }), look({ lean: -49, roll: 29 })],

  // Two little kings
  'f75.daggers': () => pair(KNIFE.stiletto({ of: S.gold, fit: S.bright, grip: S.purple }), undefined, { pose: 'turned' }),

  // Sceptre of sceptres
  'f75.staff': () => [staff({ head: HEAD.sun({ of: S.bright, light: '#ff5a6a', rays: 9 }), shaft: SHAFT.twisted({ of: S.redwood, fit: S.bright, second: S.gold }) }), look({ lean: -31, roll: 17 })],

  // The royal footrest
  'f75.mace': () => [mace({ head: MACE.totem({ of: S.redwood, paint: S.bright, eye: S.ruby }), handle: HANDLE.gold({ of: S.bright, wound: S.purple }) }), look({ lean: -39, roll: 17, tilt: 6 })],

  // Anthem of anthems
  'f75.lute': () => [lute({ body: BODY.lyre({ arms: S.gold, bowl: S.redwood, face: S.pearl, bar: S.bright }), strings: 3, string: '#ff5a6a' }), look({ lean: -39, roll: -34 })],
};
