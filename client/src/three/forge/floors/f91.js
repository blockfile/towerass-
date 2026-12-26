/** The Swallowed Sun — Still warm. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The burning tongue
  'f91.sword': () => [sword({ blade: BLADE.flame({ of: S.gold, turns: 2.2 }), guard: GUARD.spiked({ of: S.copper }), grip: GRIP.rag({ of: S.red }), pommel: POMMEL.bell({ of: S.copper }) }), look({ lean: -43, roll: 19 })],

  // Incisors of the west
  'f91.daggers': () => pair(KNIFE.fang({ of: S.gold, fit: S.copper, grip: S.red, curve: 0.28 }), undefined, { pose: 'upright' }),

  // Sun on its way down
  'f91.staff': () => [staff({ head: HEAD.sun({ of: S.gold, light: '#ff5a6a', rays: 13 }), shaft: SHAFT.square({ of: S.redwood, fit: S.copper, inlay: S.red }) }), look({ lean: -33, roll: 19 })],

  // A mouthful of fire
  'f91.mace': () => [mace({ head: MACE.censer({ of: S.gold, light: '#ff5a6a' }), handle: HANDLE.iron({ of: S.copper }) }), look({ lean: -29, roll: 15, tilt: 6 })],

  // The dusk refrain
  'f91.lute': () => [lute({ body: BODY.pear({ wood: S.redwood, face: S.autumn, rim: S.copper }), neck: NECK.bound({ of: S.redwood, wound: S.red }), head: PEGBOX.beak({ of: S.redwood, eye: '#ff5a6a', bill: S.copper }), strings: 4, string: '#ff5a6a' }), look({ lean: -35, roll: -24 })],
};
