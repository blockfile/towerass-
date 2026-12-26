/** Where Maps End — Here the mapmaker drew a small picture of himself. */
import { bit } from '../bits.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { cyl } from '../shapes.js';
import { S } from '../stuff.js';

export default {
  // A sword-shaped hole
  'un2.sword': () => [sword({ blade: BLADE.hollow({ of: S.amethyst }), guard: GUARD.scroll({ of: S.bright }), grip: GRIP.twisted({ of: S.blue }), pommel: POMMEL.chain({ of: S.bright, end: S.aqua }) }), look({ lean: -50, roll: 28 })],

  // Before and After
  'un2.daggers': () => pair(KNIFE.double({ of: S.amethyst, fit: S.bright, grip: S.blue }), KNIFE.stiletto({ of: S.bright, fit: S.bright, grip: S.blue }), { pose: 'behind' }),

  // The long way round
  'un2.staff': () => [staff({ head: HEAD.rings({ of: S.amethyst, light: '#8affee', ring: S.amethyst }), shaft: SHAFT.climbed({ of: S.plum, vine: S.blue }) }), look({ lean: -29, roll: 15 })],

  // The heavy question
  'un2.mace': () => [mace({ head: MACE.flanged({ of: S.bright, core: S.amethyst }), handle: HANDLE.rope({ of: S.blue, fit: S.bright }) }), look({ lean: -38, roll: 20, tilt: 6 })],

  // Lute for three hands
  'un2.lute': () => [lute({ body: BODY.harp({ of: S.plum, pillar: S.amethyst, knob: S.bright }), string: '#8affee', more: bit(cyl(0.11, 0.12, 0.14, 8), S.gold, { p: [0, 0.86, 0], tag: 'trim' }) }), look({ lean: -17, roll: -33 })],
};
