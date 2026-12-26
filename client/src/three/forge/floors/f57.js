/** Hedge of Heirs — The maze is older than the crown. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The royal hedge knife
  'f57.sword': () => [sword({ blade: BLADE.sickle({ of: S.verdigris }), guard: GUARD.leaves({ of: S.gold }), grip: GRIP.rag({ of: S.greenhide }), pommel: POMMEL.bud({ of: S.gold, cup: S.bark }) }), look({ lean: -42, roll: 24 })],

  // Prune and Graft
  'f57.daggers': () => pair(KNIFE.shear({ of: S.verdigris }), KNIFE.trowel({ of: S.gold, fit: S.gold, grip: S.greenhide }), { pose: 'meet' }),

  // The family tree
  'f57.staff': () => [staff({ head: HEAD.flower({ of: S.emerald, light: '#7affb0', leaf: S.verdigris }), shaft: SHAFT.climbed({ of: S.bark, vine: S.greenhide }) }), look({ lean: -27, roll: 13 })],

  // The weight of succession
  'f57.mace': () => [mace({ head: MACE.bud({ of: S.verdigris, tip: S.emerald }), handle: HANDLE.branch({ of: S.bark }) }), look({ lean: -34, roll: 17, tilt: 6 })],

  // Lute of tangled branches
  'f57.lute': () => [lute({ body: BODY.leaf({ wood: S.bark, face: S.pale, rim: S.gold }), neck: NECK.branch({ of: S.bark, twig: S.greenhide }), head: PEGBOX.leafy({ of: S.greenhide, stem: S.bark }), strings: 3, string: '#7affb0' }), look({ lean: -41, roll: -29 })],
};
