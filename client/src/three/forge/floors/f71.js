/** The Trophy Hall — There is an empty plaque with your name on it. */
import { bit, both } from '../bits.js';
import { cyl, ico, tube } from '../shapes.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // Name engraver
  'f71.sword': () => [sword({ blade: BLADE.rapier({ of: S.silver }), guard: GUARD.tines({ of: S.brass }), grip: GRIP.cord({ of: S.hide, wound: S.bark }), pommel: POMMEL.spike({ of: S.brass }) }), look({ lean: -45, roll: 25 })],

  // The matched set
  'f71.daggers': () => pair(KNIFE.punch({ of: S.silver, fit: S.brass, grip: S.hide }), undefined, { pose: 'cross' }),

  // Hunter’s fork
  'f71.staff': () => [staff({ head: HEAD.fork({ of: S.brass, light: '#ff5a6a', tines: 3 }), shaft: SHAFT.jointed({ of: S.bark, ring: S.brass }) }), look({ lean: -27, roll: 13 })],

  // Prize antler
  'f71.mace': () => [mace({ head: [
      bit(cyl(0.17, 0.12, 0.24), S.brass, { p: [0, 0.08, 0] }),
      bit(ico(0.27), S.horn, { p: [0, 0.38, 0], s: [0.9, 1.3, 0.87] }),
      both(() => [
        bit(tube([[0.09, 0.48, 0], [0.45, 0.65, 0], [0.57, 0.9, 0], [0.53, 1.22, 0]], (t) => 0.098 - t * 0.084, { steps: 9 }), S.ivory),
        bit(tube([[0.36, 0.57, 0], [0.34, 0.81, 0], [0.26, 0.97, 0]], (t) => 0.069 - t * 0.056, { steps: 6 }), S.ivory),
        bit(ico(0.061), S.ruby, { p: [0.115, 0.42, 0.2] }),
      ]),
    ], handle: HANDLE.branch({ of: S.bark }) }), look({ lean: -35, roll: 22, tilt: 6 })],

  // The champion’s anthem
  'f71.lute': () => [lute({ body: BODY.horned({ wood: S.bark, face: S.ivory, rim: S.brass }), neck: NECK.bone({ of: S.silver }), head: PEGBOX.fork({ of: S.bark, peg: S.brass }), strings: 5, string: '#ff5a6a' }), look({ lean: -35, roll: -30 })],
};
