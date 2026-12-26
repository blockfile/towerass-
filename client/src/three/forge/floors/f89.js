/** The Second Moon — It turned to face you. */
import { bit } from '../bits.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { cyl } from '../shapes.js';
import { S } from '../stuff.js';

export default {
  // The other crescent
  'f89.sword': () => [sword({ blade: BLADE.sickle({ of: S.silver }), guard: GUARD.disc({ of: S.violet }), grip: GRIP.stacked({ of: S.purple, wound: S.ebony }), pommel: POMMEL.ring({ of: S.violet }) }), look({ lean: -41, roll: 30 })],

  // Near and Far
  'f89.daggers': () => pair(KNIFE.reaper({ of: S.silver, fit: S.violet, grip: S.purple }), KNIFE.claw({ of: S.diamond, fit: S.violet, grip: S.purple }), { pose: 'turned' }),

  // Watcher of the tides
  'f89.staff': () => [staff({ head: HEAD.crescent({ of: S.silver, light: '#ffffff' }), shaft: SHAFT.faceted({ of: S.silver }), more: bit(cyl(0.14, 0.11, 0.12, 8), S.silver, { p: [0, -0.02, 0], tag: 'trim' }) }), look({ lean: -31, roll: 17 })],

  // A moon on a handle
  'f89.mace': () => [mace({ head: MACE.facet({ of: S.pearl, vein: S.violet }), handle: HANDLE.gold({ of: S.violet, wound: S.purple }) }), look({ lean: -40, roll: 22, tilt: 6 })],

  // Nocturne for two
  'f89.lute': () => [lute({ body: BODY.disc({ wood: S.ebony, face: S.ice, rim: S.violet }), neck: NECK.bone({ of: S.silver }), head: PEGBOX.hoop({ of: S.violet }), strings: 5, string: '#ffffff' }), look({ lean: -43, roll: -35 })],
};
