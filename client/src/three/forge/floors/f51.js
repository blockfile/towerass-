/** The Long Carpet — Red for a reason. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The letter opener
  'ki2.sword': () => [sword({ blade: BLADE.arming({ of: S.silver }), guard: GUARD.scroll({ of: S.gold }), grip: GRIP.turned({ of: S.redhide }), pommel: POMMEL.tassel({ of: S.redhide, knot: S.gold }) }), look({ lean: -47, roll: 31 })],

  // Two ambassadors
  'ki2.daggers': () => pair(KNIFE.stiletto({ of: S.silver, fit: S.gold, grip: S.redhide }), KNIFE.sai({ of: S.silver, grip: S.redhide }), { pose: 'upright' }),

  // The queen mother’s cane
  'ki2.staff': () => [staff({ head: HEAD.knob({ of: S.gold, light: '#ff5a6a' }), shaft: SHAFT.straight({ of: S.redwood, fit: S.gold }) }), look({ lean: -35, roll: 21 })],

  // The orb, on a stick
  'ki2.mace': () => [mace({ head: MACE.censer({ of: S.gold, light: '#ff5a6a' }), handle: HANDLE.gold({ of: S.gold, wound: S.redhide }) }), look({ lean: -41, roll: 20, tilt: 6 })],

  // The deaf king’s favourite
  'ki2.lute': () => [lute({ body: BODY.round({ wood: S.redwood, face: S.honey, rim: S.gold }), neck: NECK.plain({ of: S.redwood, fret: S.gold }), head: PEGBOX.bent({ of: S.redwood, peg: S.gold }), strings: 3, string: '#ff5a6a' }), look({ lean: -35, roll: -36 })],
};
