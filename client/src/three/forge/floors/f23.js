/** The Choir Below — They sang so the city would know which way was up. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The high note
  'f23.sword': () => [sword({ blade: BLADE.rapier({ of: S.bright }), guard: GUARD.shells({ of: S.verdigris }), grip: GRIP.twisted({ of: S.bluehide }), pommel: POMMEL.bell({ of: S.verdigris }) }), look({ lean: -41, roll: 29 })],

  // Treble and Bass
  'f23.daggers': () => pair(KNIFE.stiletto({ of: S.bright, fit: S.verdigris, grip: S.bluehide }), KNIFE.double({ of: S.pearl, fit: S.verdigris, grip: S.bluehide }), { pose: 'cross' }),

  // Choirmaster’s crook
  'f23.staff': () => [staff({ head: HEAD.crook({ of: S.bright, light: '#8affee' }), shaft: SHAFT.wound({ of: S.drift, fit: S.verdigris, wrap: S.bluehide }) }), look({ lean: -35, roll: 21 })],

  // Bronze diving bell
  'f23.mace': () => [mace({ head: MACE.bell({ of: S.brass, clapper: S.aqua }), handle: HANDLE.rope({ of: S.bluehide, fit: S.verdigris }) }), look({ lean: -39, roll: 19, tilt: 6 })],

  // Hymnal in shell
  'f23.lute': () => [lute({ body: BODY.shell({ wood: S.drift, face: S.pearl, rim: S.verdigris, plates: S.bright }), neck: NECK.bone({ of: S.bright }), head: PEGBOX.beak({ of: S.drift, eye: '#8affee', bill: S.verdigris }), strings: 5, string: '#8affee' }), look({ lean: -37, roll: -34 })],
};
