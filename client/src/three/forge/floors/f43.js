/** Hall of Constellations — The pictures came down from the sky to stretch. */
import { at, bit } from '../bits.js';
import { cyl, torusOf } from '../shapes.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { SHAFT, orb, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // Horizon, straightened
  'ce2.sword': () => [sword({ blade: BLADE.square({ of: S.bright }), guard: GUARD.bar({ of: S.gold, knob: S.sapphire }), grip: GRIP.plain({ of: S.blue, band: S.gold }), pommel: POMMEL.wheel({ of: S.gold, boss: S.sapphire }) }), look({ lean: -50, roll: 23 })],

  // Eclipse, in two halves
  'ce2.daggers': () => pair(KNIFE.wheel({ of: S.bright, grip: S.blue, teeth: 6 }), KNIFE.hooked({ of: S.bright, fit: S.gold, grip: S.blue }), { pose: 'level' }),

  // The astronomer’s long look
  'ce2.staff': () => [staff({ head: [
      bit(cyl(0.13, 0.085, 0.42), S.gold, { p: [0, 0.18, 0] }),
      at([
        bit(cyl(0.28, 0.23, 0.72, 12), S.blued, { p: [0, 0.14, 0] }),
        bit(cyl(0.16, 0.14, 0.45), S.gold, { p: [0, -0.39, 0] }),
        bit(cyl(0.2, 0.2, 0.12), S.ebony, { p: [0, -0.59, 0] }),
        [0.46, -0.21].map((y) => bit(cyl(0.31, 0.31, 0.11, 12), S.gold, { p: [0, y, 0] })),
        bit(torusOf(0.265, 0.037, 16), S.bright, { p: [0, 0.52, 0], r: [90, 0, 0] }),
        orb('#7ab4ff', [0, 0.54, 0], 0.21, { shape: cyl(0.23, 0.23, 0.06, 16) }),
      ], { p: [0, 0.43, 0], r: [34, 0, 53] }),
    ], shaft: SHAFT.straight({ of: S.ebony, fit: S.gold }) }), look({ lean: -27, roll: 13 })],

  // The smallest planet
  'ce2.mace': () => [mace({ head: MACE.facet({ of: S.blued, vein: S.gold }), handle: HANDLE.gold({ of: S.gold, wound: S.blue }) }), look({ lean: -33, roll: 21, tilt: 6 })],

  // Sundial lute
  'ce2.lute': () => [lute({ body: BODY.disc({ wood: S.ebony, face: S.honey, rim: S.gold }), neck: NECK.bound({ of: S.ebony, wound: S.blue }), head: PEGBOX.hoop({ of: S.gold }), strings: 4, string: '#7ab4ff' }), look({ lean: -37, roll: -28 })],
};
