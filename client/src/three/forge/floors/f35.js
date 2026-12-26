/** Mammoth Halls — Built by something with no need for doors. */
import { bit } from '../bits.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { cyl } from '../shapes.js';
import { S } from '../stuff.js';

export default {
  // Tusk of the doorkeeper
  'f35.sword': () => [sword({ blade: BLADE.tusk({ of: S.ivory, curve: 0.5 }), guard: GUARD.tines({ of: S.bronze }), grip: GRIP.stacked({ of: S.pelt, wound: S.bark }), pommel: POMMEL.hook({ of: S.bronze }) }), look({ lean: -42, roll: 28 })],

  // Milk teeth of a giant
  'f35.daggers': () => pair(KNIFE.fang({ of: S.ivory, fit: S.bronze, grip: S.pelt, curve: 0.43 }), undefined, { pose: 'hang' }),

  // The long winter’s staff
  'f35.staff': () => [staff({ head: HEAD.horns({ of: S.ivory, light: '#ffd05a', base: S.bronze }), shaft: SHAFT.spine({ of: S.ivory }), more: bit(cyl(0.14, 0.11, 0.12, 8), S.gold, { p: [0, -0.02, 0], tag: 'trim' }) }), look({ lean: -33, roll: 19 })],

  // A very small knee
  'f35.mace': () => [mace({ head: MACE.club({ of: S.bone }), handle: HANDLE.bone({ of: S.bone }) }), look({ lean: -38, roll: 22, tilt: 6 })],

  // Harp of the rib cage
  'f35.lute': () => [lute({ body: BODY.harp({ of: S.bark, pillar: S.ivory, knob: S.bronze }), string: '#ffd05a', more: bit(cyl(0.11, 0.12, 0.14, 8), S.gold, { p: [0, 0.86, 0], tag: 'trim' }) }), look({ lean: -17, roll: -33 })],
};
