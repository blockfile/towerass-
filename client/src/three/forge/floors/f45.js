/** Comet Yard — They come home to cool. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // Tail of a comet
  'f45.sword': () => [sword({ blade: BLADE.flame({ of: S.copper, turns: 1.4 }), guard: GUARD.wings({ of: S.blackgold, feathers: 3 }), grip: GRIP.twisted({ of: S.redhide }), pommel: POMMEL.spike({ of: S.blackgold }) }), look({ lean: -41, roll: 25 })],

  // Two sparks from the yard
  'f45.daggers': () => pair(KNIFE.kris({ of: S.copper, fit: S.blackgold, grip: S.redhide }), KNIFE.shard({ of: S.ruby, grip: S.redhide, seed: 8 }), { pose: 'cross' }),

  // The keeper’s flare
  'f45.staff': () => [staff({ head: HEAD.brazier({ of: S.blackgold, light: '#ff5a6a' }), shaft: SHAFT.wound({ of: S.redwood, fit: S.blackgold, wrap: S.redhide }) }), look({ lean: -29, roll: 15 })],

  // Meteor on a short leash
  'f45.mace': () => [mace({ head: MACE.flail({ of: S.copper, chain: S.blackgold, thorn: S.copper }), handle: HANDLE.iron({ of: S.blackgold }) }), look({ lean: -35, roll: 14, tilt: 6 })],

  // Ballad of reentry
  'f45.lute': () => [lute({ body: BODY.leaf({ wood: S.redwood, face: S.amber, rim: S.blackgold }), neck: NECK.branch({ of: S.redwood, twig: S.redhide }), head: PEGBOX.beak({ of: S.redwood, eye: '#ff5a6a', bill: S.blackgold }), strings: 3, string: '#ff5a6a' }), look({ lean: -39, roll: -30 })],
};
