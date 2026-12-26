/** The Eel Stair — A thousand steps. Some of them move. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The swordfish’s own
  'ab2.sword': () => [sword({ blade: BLADE.slant({ of: S.bright }), guard: GUARD.tines({ of: S.verdigris }), grip: GRIP.plain({ of: S.coral, band: S.verdigris }), pommel: POMMEL.fishtail({ of: S.verdigris }) }), look({ lean: -47, roll: 22 })],

  // Crab-claw shears
  'ab2.daggers': () => pair(KNIFE.shear({ of: S.bright }), undefined, { pose: 'behind' }),

  // Trident for a small god
  'ab2.staff': () => [staff({ head: HEAD.trident({ of: S.verdigris, light: '#8affee' }), shaft: SHAFT.gnarled({ of: S.drift, fit: S.verdigris }) }), look({ lean: -27, roll: 13 })],

  // Urchin morningstar
  'ab2.mace': () => [mace({ head: MACE.urchin({ of: S.violet, spine: S.coral, n: 23, long: 0.4, r: 0.26 }), handle: HANDLE.bone({ of: S.bone }) }), look({ lean: -32, roll: 16, tilt: 6 })],

  // Keel-wood cittern
  'ab2.lute': () => [lute({ body: BODY.boat({ wood: S.drift, face: S.honey, rim: S.verdigris }), neck: NECK.plain({ of: S.drift, fret: S.verdigris }), head: PEGBOX.paddle({ of: S.drift, peg: S.verdigris }), strings: 5, string: '#8affee' }), look({ lean: -43, roll: -27 })],
};
