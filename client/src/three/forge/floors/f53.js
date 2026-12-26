/** The Dog Gallery — Portraits of good dogs. Very good dogs. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The master’s stick
  'f53.sword': () => [sword({ blade: BLADE.tusk({ of: S.bone, curve: 0.18, long: 1.45 }), guard: GUARD.collar({ of: S.copper }), grip: GRIP.cord({ of: S.greenhide, wound: S.oak }), pommel: POMMEL.ball({ of: S.copper }) }), look({ lean: -49, roll: 20 })],

  // Good teeth
  'f53.daggers': () => pair(KNIFE.fang({ of: S.bone, fit: S.copper, grip: S.greenhide, curve: 0.17 }), undefined, { pose: 'cross' }),

  // Crook of the kennel
  'f53.staff': () => [staff({ head: HEAD.crook({ of: S.copper, light: '#ffd05a' }), shaft: SHAFT.gnarled({ of: S.oak, fit: S.copper }) }), look({ lean: -37, roll: 23 })],

  // A ball worth fetching
  'f53.mace': () => [mace({ head: MACE.facet({ of: S.leather, vein: S.copper }), handle: HANDLE.wood({ of: S.oak, fit: S.copper }) }), look({ lean: -30, roll: 22, tilt: 6 })],

  // Howl in a major key
  'f53.lute': () => [lute({ body: BODY.horned({ wood: S.oak, face: S.honey, rim: S.copper }), neck: NECK.branch({ of: S.oak, twig: S.greenhide }), head: PEGBOX.beak({ of: S.oak, eye: '#ffd05a', bill: S.copper }), strings: 5, string: '#ffd05a' }), look({ lean: -37, roll: -25 })],
};
