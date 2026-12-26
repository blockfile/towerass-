/** Scriptorium of Light — The book is one page long and the size of a field. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // A stroke of light
  'f47.sword': () => [sword({ blade: BLADE.slant({ of: S.gold }), guard: GUARD.leaves({ of: S.violet }), grip: GRIP.stacked({ of: S.blue, wound: S.plum }), pommel: POMMEL.stone({ of: S.violet, gem: S.diamond }) }), look({ lean: -43, roll: 27 })],

  // Comma and Full Stop
  'f47.daggers': () => pair(KNIFE.hooked({ of: S.gold, fit: S.violet, grip: S.blue }), KNIFE.punch({ of: S.violet, fit: S.violet, grip: S.blue }), { pose: 'behind' }),

  // The first quill
  'f47.staff': () => [staff({ head: HEAD.plume({ of: S.paper, light: '#ffffff', tie: S.blue, n: 4 }), shaft: SHAFT.square({ of: S.plum, fit: S.violet, inlay: S.blue }) }), look({ lean: -31, roll: 17 })],

  // Illuminator’s seal
  'f47.mace': () => [mace({ head: MACE.gavel({ of: S.plum, ring: S.violet }), handle: HANDLE.gold({ of: S.violet, wound: S.blue }) }), look({ lean: -37, roll: 16, tilt: 6 })],

  // Margins set to music
  'f47.lute': () => [lute({ body: BODY.box({ wood: S.plum, face: S.paper, rim: S.violet }), neck: NECK.plain({ of: S.plum, fret: S.violet }), head: PEGBOX.leafy({ of: S.blue, stem: S.plum }), strings: 5, string: '#ffffff' }), look({ lean: -41, roll: -32 })],
};
