/** The Choir Unnumbered — They know your name and are trying others. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // A voice above the rest
  'f93.sword': () => [sword({ blade: BLADE.forked({ of: S.pearl }), guard: GUARD.wings({ of: S.violet, feathers: 3 }), grip: GRIP.twisted({ of: S.black }), pommel: POMMEL.bud({ of: S.violet, cup: S.plum }) }), look({ lean: -45, roll: 21 })],

  // Two of your names
  'f93.daggers': () => pair(KNIFE.kris({ of: S.pearl, fit: S.violet, grip: S.black }), KNIFE.double({ of: S.aqua, fit: S.violet, grip: S.black }), { pose: 'cross' }),

  // Conductor of the countless
  'f93.staff': () => [staff({ head: HEAD.plume({ of: S.pearl, light: '#8affee', tie: S.black, n: 7 }), shaft: SHAFT.climbed({ of: S.plum, vine: S.black }) }), look({ lean: -35, roll: 21 })],

  // A thousand throats
  'f93.mace': () => [mace({ head: MACE.skull({ of: S.pearl, light: '#8affee' }), handle: HANDLE.rope({ of: S.black, fit: S.violet }) }), look({ lean: -31, roll: 17, tilt: 6 })],

  // The name they liked best
  'f93.lute': () => [lute({ body: BODY.lyre({ arms: S.pearl, bowl: S.plum, face: S.silver, bar: S.violet }), strings: 3, string: '#8affee' }), look({ lean: -37, roll: -26 })],
};
