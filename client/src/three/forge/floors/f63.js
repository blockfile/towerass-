/** The Painted Battle — Look long enough and it is moving. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // The palette knife
  'f63.sword': () => [sword({ blade: BLADE.broad({ of: S.bright, groove: S.brass }), guard: GUARD.knuckle({ of: S.brass }), grip: GRIP.turned({ of: S.red }), pommel: POMMEL.ball({ of: S.brass }) }), look({ lean: -48, roll: 30 })],

  // Brush and Scraper
  'f63.daggers': () => pair(KNIFE.trowel({ of: S.bright, fit: S.brass, grip: S.red }), KNIFE.chopper({ of: S.bright, fit: S.brass, grip: S.red }), { pose: 'fan' }),

  // Standard of wet paint
  'f63.staff': () => [staff({ head: HEAD.banner({ of: S.red, light: '#ff5a6a', torn: 0.17, pole: S.redwood, edge: S.brass }), shaft: SHAFT.wound({ of: S.redwood, fit: S.brass, wrap: S.red }) }), look({ lean: -33, roll: 19 })],

  // A pot of crimson
  'f63.mace': () => [mace({ head: MACE.drum({ of: S.red, skin: S.linen, cordage: S.brass }), handle: HANDLE.cord({ of: S.red, fit: S.brass, wound: S.red }) }), look({ lean: -40, roll: 14, tilt: 6 })],

  // Defeat in oils
  'f63.lute': () => [lute({ body: BODY.pear({ wood: S.redwood, face: S.linen, rim: S.brass }), neck: NECK.branch({ of: S.redwood, twig: S.red }), head: PEGBOX.paddle({ of: S.redwood, peg: S.brass }), strings: 3, string: '#ff5a6a' }), look({ lean: -37, roll: -35 })],
};
