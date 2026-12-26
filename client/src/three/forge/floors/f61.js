/** The Queue of Ghosts — They are waiting to be told. */
import { bit } from '../bits.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { cyl } from '../shapes.js';
import { S } from '../stuff.js';

export default {
  // Line cutter
  'f61.sword': () => [sword({ blade: BLADE.scimitar({ of: S.violet }), guard: GUARD.ring({ of: S.silver }), grip: GRIP.rag({ of: S.black }), pommel: POMMEL.chain({ of: S.silver, end: S.aqua }) }), look({ lean: -46, roll: 28 })],

  // Now and Never
  'f61.daggers': () => pair(KNIFE.shard({ of: S.violet, grip: S.violet, seed: 4 }), KNIFE.kris({ of: S.silver, fit: S.silver, grip: S.black }), { pose: 'fan' }),

  // The usher’s lantern
  'f61.staff': () => [staff({ head: HEAD.lantern({ of: S.silver, light: '#8affee', roof: S.violet }), shaft: SHAFT.spine({ of: S.violet }), more: bit(cyl(0.14, 0.11, 0.12, 8), S.gold, { p: [0, -0.02, 0], tag: 'trim' }) }), look({ lean: -31, roll: 17 })],

  // Knock of the impatient
  'f61.mace': () => [mace({ head: MACE.skull({ of: S.violet, light: '#8affee' }), handle: HANDLE.bone({ of: S.bone }) }), look({ lean: -38, roll: 21, tilt: 6 })],

  // Song to pass the time
  'f61.lute': () => [lute({ body: BODY.lyre({ arms: S.violet, bowl: S.plum, face: S.pearl, bar: S.silver }), strings: 4, string: '#8affee' }), look({ lean: -35, roll: -33 })],
};
