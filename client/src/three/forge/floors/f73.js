/** The Dragon’s Pension — They could not kill it, so they gave it a title. */
import { bit } from '../bits.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { cyl } from '../shapes.js';
import { S } from '../stuff.js';

export default {
  // His Lordship’s tooth
  'f73.sword': () => [sword({ blade: BLADE.tusk({ of: S.bone, curve: 0.36 }), guard: GUARD.spiked({ of: S.blackgold }), grip: GRIP.stacked({ of: S.redhide, wound: S.ebony }), pommel: POMMEL.stone({ of: S.blackgold, gem: S.emerald }) }), look({ lean: -47, roll: 27 })],

  // The small print
  'f73.daggers': () => pair(KNIFE.claw({ of: S.bone, fit: S.blackgold, grip: S.redhide }), KNIFE.shear({ of: S.blackgold }), { pose: 'meet' }),

  // Sceptre of retirement
  'f73.staff': () => [staff({ head: HEAD.skull({ of: S.bone, light: '#7affb0', horns: S.blackgold }), shaft: SHAFT.spine({ of: S.bone }), more: bit(cyl(0.14, 0.11, 0.12, 8), S.gold, { p: [0, -0.02, 0], tag: 'trim' }) }), look({ lean: -29, roll: 15 })],

  // Dragon’s nest egg
  'f73.mace': () => [mace({ head: MACE.crystal({ of: S.emerald, base: S.blackgold, n: 4 }), handle: HANDLE.gold({ of: S.blackgold, wound: S.redhide }) }), look({ lean: -37, roll: 15, tilt: 6 })],

  // The old worm’s song
  'f73.lute': () => [lute({ body: BODY.shell({ wood: S.ebony, face: S.coral, rim: S.blackgold, plates: S.bone }), neck: NECK.bone({ of: S.bone }), head: PEGBOX.beak({ of: S.ebony, eye: '#7affb0', bill: S.blackgold }), strings: 4, string: '#7affb0' }), look({ lean: -37, roll: -32 })],
};
