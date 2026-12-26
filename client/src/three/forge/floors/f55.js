/** The Mint — Every coin has the same face, looking worried. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // A coin on edge
  'f55.sword': () => [sword({ blade: BLADE.square({ of: S.gold }), guard: GUARD.disc({ of: S.iron }), grip: GRIP.stacked({ of: S.redhide, wound: S.ebony }), pommel: POMMEL.wheel({ of: S.iron, boss: S.emerald }) }), look({ lean: -40, roll: 22 })],

  // Heads and Tails
  'f55.daggers': () => pair(KNIFE.wheel({ of: S.gold, grip: S.redhide, teeth: 10 }), undefined, { pose: 'side' }),

  // The royal measure
  'f55.staff': () => [staff({ head: HEAD.scales({ of: S.iron, light: '#7affb0' }), shaft: SHAFT.square({ of: S.ebony, fit: S.iron, inlay: S.redhide }) }), look({ lean: -39, roll: 25 })],

  // The face of money
  'f55.mace': () => [mace({ head: MACE.gear({ of: S.gold, hub: S.iron, teeth: 10 }), handle: HANDLE.gold({ of: S.iron, wound: S.redhide }) }), look({ lean: -32, roll: 15, tilt: 6 })],

  // Jingle of the purse
  'f55.lute': () => [lute({ body: BODY.disc({ wood: S.ebony, face: S.brass, rim: S.iron }), neck: NECK.plain({ of: S.ebony, fret: S.iron }), head: PEGBOX.paddle({ of: S.ebony, peg: S.iron }), strings: 4, string: '#7affb0' }), look({ lean: -39, roll: -27 })],
};
