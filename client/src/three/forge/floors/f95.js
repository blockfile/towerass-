/** The Mirror That Won — It walked out. Guess who stayed. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The silver victor
  'f95.sword': () => [sword({ blade: BLADE.twin({ of: S.bright }), guard: GUARD.basket({ of: S.blued }), grip: GRIP.cord({ of: S.linen, wound: S.violet }), pommel: POMMEL.lobes({ of: S.blued }) }), look({ lean: -47, roll: 23 })],

  // You and You
  'f95.daggers': () => pair(KNIFE.breaker({ of: S.bright, fit: S.blued, grip: S.linen }), undefined, { pose: 'meet' }),

  // Frame of the looking glass
  'f95.staff': () => [staff({ head: HEAD.crescent({ of: S.bright, light: '#ffffff' }), shaft: SHAFT.jointed({ of: S.violet, ring: S.blued }) }), look({ lean: -37, roll: 23 })],

  // The last reflection
  'f95.mace': () => [mace({ head: MACE.gear({ of: S.bright, hub: S.blued, teeth: 6 }), handle: HANDLE.cord({ of: S.linen, fit: S.blued, wound: S.linen }) }), look({ lean: -33, roll: 19, tilt: 6 })],

  // A duet for one
  'f95.lute': () => [lute({ body: BODY.shell({ wood: S.violet, face: S.glass, rim: S.blued, plates: S.bright }), neck: NECK.plain({ of: S.violet, fret: S.blued }), head: PEGBOX.paddle({ of: S.violet, peg: S.blued }), strings: 5, string: '#ffffff' }), look({ lean: -39, roll: -28 })],
};
