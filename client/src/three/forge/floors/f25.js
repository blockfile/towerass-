/** The Pressure Halls — The walls lean in to listen. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // Hull splitter
  'f25.sword': () => [sword({ blade: BLADE.cleaver({ of: S.blued }), guard: GUARD.flared({ of: S.copper }), grip: GRIP.stacked({ of: S.blackhide, wound: S.ebony }), pommel: POMMEL.chain({ of: S.copper, end: S.ruby }) }), look({ lean: -43, roll: 31 })],

  // The last two rivets
  'f25.daggers': () => pair(KNIFE.punch({ of: S.blued, fit: S.copper, grip: S.blackhide }), undefined, { pose: 'upright' }),

  // Mark of high water
  'f25.staff': () => [staff({ head: HEAD.rings({ of: S.copper, light: '#ff5a6a', ring: S.blued }), shaft: SHAFT.jointed({ of: S.ebony, ring: S.copper }) }), look({ lean: -37, roll: 23 })],

  // Ballast on a stick
  'f25.mace': () => [mace({ head: MACE.anvil({ of: S.iron }), handle: HANDLE.iron({ of: S.copper }) }), look({ lean: -41, roll: 21, tilt: 6 })],

  // Ten fathom bass
  'f25.lute': () => [lute({ body: BODY.box({ wood: S.ebony, face: S.steel, rim: S.copper }), neck: NECK.plain({ of: S.ebony, fret: S.copper }), head: PEGBOX.paddle({ of: S.ebony, peg: S.copper }), strings: 4, string: '#ff5a6a' }), look({ lean: -39, roll: -36 })],
};
