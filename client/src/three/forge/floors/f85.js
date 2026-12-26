/** The Fallen Ascender — Someone made it this far. */
import { bit } from '../bits.js';
import { cyl } from '../shapes.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // As far as the steel went
  'f85.sword': () => [sword({ blade: BLADE.broken({ of: S.steel, at: 0.74, seed: 85 }), guard: GUARD.flared({ of: S.blackgold }), grip: GRIP.rag({ of: S.hide }), pommel: POMMEL.stone({ of: S.blackgold, gem: S.amber }) }), look({ lean: -48, roll: 26 })],

  // Hope and Regret
  'f85.daggers': () => pair(KNIFE.stiletto({ of: S.steel, fit: S.blackgold, grip: S.hide }), KNIFE.shard({ of: S.amber, grip: S.hide, seed: 1 }), { pose: 'fan' }),

  // The spent torch
  'f85.staff': () => [staff({ head: HEAD.brazier({ of: S.blackgold, light: '#ffd05a' }), shaft: SHAFT.gnarled({ of: S.dark, fit: S.blackgold }) }), look({ lean: -27, roll: 13 })],

  // The climber’s hammer
  'f85.mace': () => [mace({ more: bit(cyl(0.11, 0.09, 0.26), S.steel, { p: [0, 0.1, 0] }), head: MACE.hammer({ of: S.blackgold, band: S.steel }), handle: HANDLE.iron({ of: S.blackgold }) }), look({ lean: -36, roll: 18, tilt: 6 })],

  // An unfinished verse
  'f85.lute': () => [lute({ body: BODY.shard({ wood: S.dark, face: S.tan, rim: S.blackgold }), neck: NECK.plain({ of: S.dark, fret: S.blackgold }), head: PEGBOX.bent({ of: S.dark, peg: S.blackgold }), strings: 4, string: '#ffd05a' }), look({ lean: -39, roll: -31 })],
};
