/** Choir of Wings — Nine voices, one throat. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // First feather
  'f49.sword': () => [sword({ blade: BLADE.leaf({ of: S.bright }), guard: GUARD.wings({ of: S.gold, feathers: 5 }), grip: GRIP.turned({ of: S.linen }), pommel: POMMEL.bud({ of: S.gold, cup: S.pale }) }), look({ lean: -45, roll: 29 })],

  // Left wing and Right
  'f49.daggers': () => pair(KNIFE.fang({ of: S.bright, fit: S.gold, grip: S.linen }), KNIFE.claw({ of: S.gold, fit: S.gold, grip: S.linen }), { pose: 'fan' }),

  // The ninth voice
  'f49.staff': () => [staff({ head: HEAD.wings({ of: S.bright, light: '#fff6ee' }), shaft: SHAFT.twisted({ of: S.pale, fit: S.gold, second: S.bright }) }), look({ lean: -33, roll: 19 })],

  // Choir mallet
  'f49.mace': () => [mace({ head: MACE.bell({ of: S.gold, clapper: S.pearl }), handle: HANDLE.cord({ of: S.linen, fit: S.gold, wound: S.linen }) }), look({ lean: -39, roll: 18, tilt: 6 })],

  // Nine strings in unison
  'f49.lute': () => [lute({ body: BODY.lyre({ arms: S.bright, bowl: S.pale, face: S.ivory, bar: S.gold }), strings: 9, string: '#fff6ee' }), look({ lean: -43, roll: -34 })],
};
