/** The Architect’s Desk — Drawings for a hundred floors. The top one is blank. */
import { bit } from '../bits.js';
import { cyl, cone } from '../shapes.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { SHAFT, orb, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The straightedge
  'f97.sword': () => [sword({ blade: BLADE.square({ of: S.steel }), guard: GUARD.bar({ of: S.brass, knob: S.sapphire }), grip: GRIP.plain({ of: S.bluehide, band: S.brass }), pommel: POMMEL.spike({ of: S.brass }) }), look({ lean: -49, roll: 25 })],

  // Compass and Divider
  'f97.daggers': () => pair(KNIFE.sai({ of: S.steel, grip: S.bluehide }), KNIFE.breaker({ of: S.brass, fit: S.brass, grip: S.bluehide }), { pose: 'fan' }),

  // A very long pencil
  'f97.staff': () => [staff({ head: [
      bit(cyl(0.18, 0.15, 0.47, 6), S.yellow, { p: [0, 0.2, 0] }),
      bit(cyl(0.19, 0.19, 0.08, 6), S.brass, { p: [0, 0.42, 0] }),
      bit(cyl(0.065, 0.18, 0.35, 6), S.pale, { p: [0, 0.63, 0] }),
      bit(cone(0.08, 0.26, 6), S.gunmetal, { p: [0, 0.9, 0] }),
      orb('#7ab4ff', [0, 1.04, 0], 0.085),
    ], shaft: SHAFT.square({ of: S.yellow, fit: S.bluehide, r: 0.109, inlay: S.brass }) }), look({ lean: -39, roll: 25 })],

  // Foundation stone
  'f97.mace': () => [mace({ head: MACE.anvil({ of: S.steel }), handle: HANDLE.wood({ of: S.oak, fit: S.brass }) }), look({ lean: -35, roll: 21, tilt: 6 })],

  // The measure of the tower
  'f97.lute': () => [lute({ body: BODY.kite({ wood: S.oak, face: S.paper, rim: S.brass }), neck: NECK.plain({ of: S.oak, fret: S.brass }), head: PEGBOX.fork({ of: S.oak, peg: S.brass }), strings: 4, string: '#7ab4ff' }), look({ lean: -41, roll: -30 })],
};
