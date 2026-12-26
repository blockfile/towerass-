/** Shiverglass Peak — The summit of a mountain inside a tower. */
import { bit } from '../bits.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { cyl } from '../shapes.js';
import { S } from '../stuff.js';

export default {
  // The sky cutter
  'f39.sword': () => [sword({ blade: BLADE.crystal({ of: S.ice }), guard: GUARD.flared({ of: S.bright }), grip: GRIP.rag({ of: S.purple }), pommel: POMMEL.spike({ of: S.bright }) }), look({ lean: -46, roll: 19 })],

  // Two chips off the top
  'f39.daggers': () => pair(KNIFE.shard({ of: S.ice, grip: S.purple, seed: 2 }), undefined, { pose: 'fan' }),

  // The last icicle
  'f39.staff': () => [staff({ head: HEAD.crystals({ of: S.ice, light: '#c49aff', n: 5, seed: 2 }), shaft: SHAFT.faceted({ of: S.ice }), more: bit(cyl(0.14, 0.11, 0.12, 8), S.silver, { p: [0, -0.02, 0], tag: 'trim' }) }), look({ lean: -37, roll: 23 })],

  // Summit crystal
  'f39.mace': () => [mace({ head: MACE.crystal({ of: S.amethyst, base: S.bright, n: 7 }), handle: HANDLE.cord({ of: S.purple, fit: S.bright, wound: S.purple }) }), look({ lean: -29, roll: 17, tilt: 6 })],

  // Strings under glass
  'f39.lute': () => [lute({ body: BODY.shard({ wood: S.plum, face: S.ice, rim: S.bright }), neck: NECK.branch({ of: S.plum, twig: S.purple }), head: PEGBOX.spear({ of: S.ice, peg: S.bright }), strings: 3, string: '#c49aff' }), look({ lean: -43, roll: -24 })],
};
