/** The Drowned Court — The dance never stopped. It slowed. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The last quadrille
  'f27.sword': () => [sword({ blade: BLADE.saber({ of: S.rosy, curve: 27 }), guard: GUARD.basket({ of: S.gold }), grip: GRIP.turned({ of: S.purple }), pommel: POMMEL.stone({ of: S.gold, gem: S.pearl }) }), look({ lean: -45, roll: 20 })],

  // Curtsy and Bow
  'f27.daggers': () => pair(KNIFE.kris({ of: S.rosy, fit: S.gold, grip: S.purple }), KNIFE.stiletto({ of: S.gold, fit: S.gold, grip: S.purple }), { pose: 'meet' }),

  // The chaperone
  'f27.staff': () => [staff({ head: HEAD.key({ of: S.gold, light: '#fff6ee' }), shaft: SHAFT.twisted({ of: S.plum, fit: S.gold, second: S.rosy }) }), look({ lean: -39, roll: 25 })],

  // Waltz in three blows
  'f27.mace': () => [mace({ head: MACE.flanged({ of: S.gold, core: S.rosy }), handle: HANDLE.gold({ of: S.gold, wound: S.purple }) }), look({ lean: -30, roll: 14, tilt: 6 })],

  // Viola of the undertow
  'f27.lute': () => [lute({ body: BODY.waist({ wood: S.plum, face: S.shell, rim: S.gold }), neck: NECK.bound({ of: S.plum, wound: S.purple }), head: PEGBOX.scroll({ of: S.plum, peg: S.gold }), strings: 3, string: '#fff6ee' }), look({ lean: -41, roll: -25 })],
};
