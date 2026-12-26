/** The Inverted Sea — Look up. Hold your breath. */
import { bit } from '../bits.js';
import { cyl } from '../shapes.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The rising tide
  'f79.sword': () => [sword({ blade: BLADE.scimitar({ of: S.aqua, curve: 39 }), guard: GUARD.shells({ of: S.bronze }), grip: GRIP.cord({ of: S.bluehide, wound: S.drift }), pommel: POMMEL.fishtail({ of: S.bronze }) }), look({ lean: -42, roll: 20 })],

  // Hooks for the sky
  'f79.daggers': () => pair(KNIFE.hooked({ of: S.aqua, fit: S.bronze, grip: S.bluehide }), undefined, { pose: 'hang' }),

  // The upside down mast
  'f79.staff': () => [staff({ head: HEAD.trident({ of: S.aqua, light: '#fff6ee' }), shaft: SHAFT.twisted({ of: S.drift, fit: S.bronze, second: S.aqua }) }), look({ lean: -35, roll: 21 })],

  // Anchor of the clouds
  'f79.mace': () => [mace({ more: bit(cyl(0.11, 0.09, 0.26), S.steel, { p: [0, 0.1, 0] }), head: MACE.beaked({ of: S.bronze, fit: S.aqua }), handle: HANDLE.rope({ of: S.bluehide, fit: S.bronze }) }), look({ lean: -30, roll: 21, tilt: 6 })],

  // Shanty in reverse
  'f79.lute': () => [lute({ body: BODY.boat({ wood: S.drift, face: S.shell, rim: S.bronze }), neck: NECK.bone({ of: S.aqua }), head: PEGBOX.hoop({ of: S.bronze }), strings: 4, string: '#fff6ee' }), look({ lean: -43, roll: -25 })],
};
