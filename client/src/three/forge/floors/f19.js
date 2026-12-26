/** The Hollow Mesa — It hums when the wind is wrong. */
import { at, bit } from '../bits.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { cyl } from '../shapes.js';
import { S } from '../stuff.js';

export default {
  // The singing gap
  'f19.sword': () => [sword({ blade: BLADE.hollow({ of: S.silver }), guard: GUARD.ring({ of: S.bronze }), grip: GRIP.cord({ of: S.redhide, wound: S.redwood }), pommel: POMMEL.wheel({ of: S.bronze, boss: S.amber }) }), look({ lean: -48, roll: 25 })],

  // Whistle and Echo
  'f19.daggers': () => pair(KNIFE.sai({ of: S.silver, grip: S.redhide }), KNIFE.kris({ of: S.bronze, fit: S.bronze, grip: S.redhide }), { pose: 'fan' }),

  // Fork of the four winds
  'f19.staff': () => [staff({ head: at(HEAD.fork({ of: S.bronze, light: '#ffd05a', tines: 4 }), { s: 0.95 }), shaft: SHAFT.twisted({ of: S.redwood, fit: S.bronze, second: S.silver }) }), look({ lean: -31, roll: 17 })],

  // Mesa drum
  'f19.mace': () => [mace({ head: MACE.drum({ of: S.redwood, skin: S.honey, cordage: S.bronze }), handle: HANDLE.wood({ of: S.redwood, fit: S.bronze }) }), look({ lean: -35, roll: 15, tilt: 6 })],

  // Harp of the hollow hill
  'f19.lute': () => [lute({ body: BODY.harp({ of: S.redwood, pillar: S.silver, knob: S.bronze }), string: '#ffd05a', more: bit(cyl(0.11, 0.12, 0.14, 8), S.gold, { p: [0, 0.86, 0], tag: 'trim' }) }), look({ lean: -17, roll: -30 })],
};
