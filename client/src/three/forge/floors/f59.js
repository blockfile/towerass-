/** The Executioner’s Garden — Roses. Very well fed. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // A clean cut
  'f59.sword': () => [sword({ blade: BLADE.falchion({ of: S.silver }), guard: GUARD.drooped({ of: S.blackgold }), grip: GRIP.stacked({ of: S.redhide, wound: S.ebony }), pommel: POMMEL.fishtail({ of: S.blackgold }) }), look({ lean: -44, roll: 26 })],

  // Thorn and Thorn
  'f59.daggers': () => pair(KNIFE.claw({ of: S.silver, fit: S.blackgold, grip: S.redhide }), undefined, { pose: 'turned' }),

  // The gardener’s hook
  'f59.staff': () => [staff({ head: HEAD.serpent({ of: S.blackgold, light: '#ffa4cc' }), shaft: SHAFT.climbed({ of: S.ebony, vine: S.redhide }) }), look({ lean: -29, roll: 15 })],

  // Rose of the block
  'f59.mace': () => [mace({ head: MACE.bud({ of: S.rose, tip: S.red }), handle: HANDLE.rope({ of: S.redhide, fit: S.blackgold }) }), look({ lean: -36, roll: 19, tilt: 6 })],

  // Elegy in red
  'f59.lute': () => [lute({ body: BODY.heart({ wood: S.ebony, face: S.rosy, rim: S.blackgold }), neck: NECK.bound({ of: S.ebony, wound: S.redhide }), head: PEGBOX.fork({ of: S.ebony, peg: S.blackgold }), strings: 5, string: '#ffa4cc' }), look({ lean: -43, roll: -31 })],
};
