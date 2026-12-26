/** The Step Before — One more. That is what the last one said. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // One more cut
  'f99.sword': () => [sword({ blade: BLADE.great({ of: S.bright }), guard: GUARD.drooped({ of: S.gold }), grip: GRIP.cord({ of: S.redhide, wound: S.ebony }), pommel: POMMEL.ball({ of: S.gold }) }), look({ lean: -40, roll: 27 })],

  // Almost and Again
  'f99.daggers': () => pair(KNIFE.chopper({ of: S.bright, fit: S.gold, grip: S.redhide }), KNIFE.stiletto({ of: S.gold, fit: S.gold, grip: S.redhide }), { pose: 'turned' }),

  // Pole of the last ascent
  'f99.staff': () => [staff({ head: HEAD.claw({ of: S.bright, light: '#ff5a6a', n: 3 }), shaft: SHAFT.twisted({ of: S.ebony, fit: S.gold, second: S.bright }) }), look({ lean: -27, roll: 13 })],

  // The final push
  'f99.mace': () => [mace({ head: MACE.fist({ of: S.bright, cuff: S.gold }), handle: HANDLE.gold({ of: S.gold, wound: S.redhide }) }), look({ lean: -37, roll: 14, tilt: 6 })],

  // Song of the landing
  'f99.lute': () => [lute({ body: BODY.horned({ wood: S.ebony, face: S.ivory, rim: S.gold }), neck: NECK.plain({ of: S.ebony, fret: S.gold }), head: PEGBOX.spear({ of: S.bright, peg: S.gold }), strings: 3, string: '#ff5a6a' }), look({ lean: -43, roll: -32 })],
};
