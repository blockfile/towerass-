/** The Unpaid Army — They marched here for wages. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // Back pay
  'f67.sword': () => [sword({ blade: BLADE.broken({ of: S.pewter, at: 1.02, seed: 67 }), guard: GUARD.bar({ of: S.rust, knob: S.amber }), grip: GRIP.rag({ of: S.red }), pommel: POMMEL.ring({ of: S.rust }) }), look({ lean: -41, roll: 21 })],

  // Interest and Principal
  'f67.daggers': () => pair(KNIFE.breaker({ of: S.pewter, fit: S.rust, grip: S.red }), KNIFE.stiletto({ of: S.rust, fit: S.rust, grip: S.red }), { pose: 'behind' }),

  // The union standard
  'f67.staff': () => [staff({ head: HEAD.banner({ of: S.red, light: '#ffd05a', torn: 0.33, pole: S.oak, edge: S.rust }), shaft: SHAFT.gnarled({ of: S.oak, fit: S.rust }) }), look({ lean: -37, roll: 23 })],

  // Purse of lead
  'f67.mace': () => [mace({ head: MACE.flail({ of: S.pewter, chain: S.rust, thorn: S.pewter }), handle: HANDLE.rope({ of: S.red, fit: S.rust }) }), look({ lean: -31, roll: 18, tilt: 6 })],

  // A soldier’s complaint
  'f67.lute': () => [lute({ body: BODY.round({ wood: S.oak, face: S.paper, rim: S.rust }), neck: NECK.bound({ of: S.oak, wound: S.red }), head: PEGBOX.bent({ of: S.oak, peg: S.rust }), strings: 4, string: '#ffd05a' }), look({ lean: -41, roll: -26 })],
};
