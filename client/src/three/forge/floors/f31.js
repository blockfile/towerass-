/** First Frost — Your breath arrives before you do. */
import { at, bit, clock } from '../bits.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { SHAFT, orb, staff } from '../staffs.js';
import { box, cyl, torusOf } from '../shapes.js';
import { S } from '../stuff.js';

export default {
  // Skate-blade saber
  'fr2.sword': () => [sword({ blade: BLADE.saber({ of: S.ice, curve: 46 }), guard: GUARD.knuckle({ of: S.silver }), grip: GRIP.rag({ of: S.blue }), pommel: POMMEL.hook({ of: S.silver }) }), look({ lean: -49, roll: 24 })],

  // Ice-fisher’s picks
  'fr2.daggers': () => pair(KNIFE.hooked({ of: S.ice, fit: S.silver, grip: S.blue }), undefined, { pose: 'side' }),

  // The largest snowflake
  'fr2.staff': () => [staff({ head: [
      at([
        clock(6, () => [
          bit(box(0.075, 0.55, 0.09), S.ice, { p: [0, 0.28, 0] }),
          [-1, 1].map((s) => bit(box(0.055, 0.22, 0.08), S.silver, { p: [s * 0.08, 0.36, 0], r: [0, 0, -s * 46] })),
        ]),
        bit(torusOf(0.19, 0.045, 12), S.blued), orb('#8fdfff', [0, 0, 0.06], 0.16),
      ], { p: [0, 0.54, 0] }),
    ], shaft: SHAFT.faceted({ of: S.ice }), more: bit(cyl(0.14, 0.11, 0.12, 8), S.silver, { p: [0, -0.02, 0], tag: 'trim' }) }), look({ lean: -29, roll: 15 })],

  // Snowball with a stone in it
  'fr2.mace': () => [mace({ head: MACE.facet({ of: S.snow, vein: S.silver }), handle: HANDLE.rope({ of: S.blue, fit: S.silver }) }), look({ lean: -34, roll: 18, tilt: 6 })],

  // Sled-runner lute
  'fr2.lute': () => [lute({ body: BODY.kite({ wood: S.drift, face: S.birch, rim: S.silver }), neck: NECK.bound({ of: S.drift, wound: S.blue }), head: PEGBOX.scroll({ of: S.drift, peg: S.silver }), strings: 4, string: '#ffffff' }), look({ lean: -35, roll: -29 })],
};
