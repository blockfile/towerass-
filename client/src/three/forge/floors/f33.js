/** Icebound Fleet — The ships are still at full sail. */
import { bit, both } from '../bits.js';
import { box, cyl, slab, torusOf, tube } from '../shapes.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The icebreaker
  'f33.sword': () => [sword({ blade: BLADE.saw({ of: S.steel, teeth: 5 }), guard: GUARD.horns({ of: S.brass }), grip: GRIP.cord({ of: S.bluehide, wound: S.redwood }), pommel: POMMEL.ring({ of: S.brass }) }), look({ lean: -40, roll: 26 })],

  // Hooks for a frozen sea
  'f33.daggers': () => pair(KNIFE.reaper({ of: S.steel, fit: S.brass, grip: S.bluehide }), KNIFE.hooked({ of: S.brass, fit: S.brass, grip: S.bluehide }), { pose: 'turned' }),

  // Mast of the unsinkable
  'f33.staff': () => [staff({ head: HEAD.banner({ of: S.bluehide, light: '#ffd05a', torn: 0.05, pole: S.redwood, edge: S.brass }), shaft: SHAFT.square({ of: S.redwood, fit: S.brass, inlay: S.bluehide }) }), look({ lean: -31, roll: 17 })],

  // Ship’s last anchor
  'f33.mace': () => [mace({ head: [
      bit(cyl(0.08, 0.11, 0.8), S.steel, { p: [0, 0.34, 0] }),
      bit(box(0.7, 0.1, 0.18), S.brass, { p: [0, 0.16, 0] }),
      bit(torusOf(0.13, 0.047, 14), S.brass, { p: [0, 0.86, 0] }),
      both(() => [
        bit(tube([[0, 0.65, 0], [0.32, 0.58, 0], [0.52, 0.37, 0]], 0.083, { steps: 7 }), S.blued),
        bit(slab([[0.36, 0.34], [0.53, 0.5], [0.66, 0.19]], 0.16, 0.03), S.steel),
      ]),
    ], handle: HANDLE.iron({ of: S.brass }) }), look({ lean: -36, roll: 20, tilt: 6 })],

  // Hull with strings
  'f33.lute': () => [lute({ body: BODY.boat({ wood: S.redwood, face: S.ivory, rim: S.brass }), neck: NECK.plain({ of: S.redwood, fret: S.brass }), head: PEGBOX.spear({ of: S.steel, peg: S.brass }), strings: 3, string: '#ffd05a' }), look({ lean: -37, roll: -31 })],
};
