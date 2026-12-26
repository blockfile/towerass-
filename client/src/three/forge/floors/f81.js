/** Grandmother Dark — She was here before there was somewhere to be. */
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from '../blades.js';
import { look, pair } from '../frame.js';
import { BODY, NECK, PEGBOX, lute } from '../lutes.js';
import { HANDLE, MACE, mace } from '../maces.js';
import { HEAD, SHAFT, staff } from '../staffs.js';
import { S } from '../stuff.js';

export default {
  // Her sewing needle
  'f81.sword': () => [sword({ blade: BLADE.rapier({ of: S.violet }), guard: GUARD.ring({ of: S.silver }), grip: GRIP.plain({ of: S.red, band: S.silver }), pommel: POMMEL.tassel({ of: S.red, knot: S.silver }) }), look({ lean: -44, roll: 22 })],

  // Snip and Snap
  'f81.daggers': () => pair(KNIFE.shear({ of: S.violet }), undefined, { pose: 'level' }),

  // The oldest spindle
  'f81.staff': () => [staff({ head: HEAD.wheel({ of: S.silver, light: '#ffa4cc', rim: S.violet, spokes: 6 }), shaft: SHAFT.wound({ of: S.ebony, fit: S.silver, wrap: S.red }) }), look({ lean: -37, roll: 23 })],

  // A ball of black yarn
  'f81.mace': () => [mace({ head: MACE.urchin({ of: S.red, spine: S.violet, n: 15, long: 0.16, r: 0.35 }), handle: HANDLE.cord({ of: S.red, fit: S.silver, wound: S.red }) }), look({ lean: -32, roll: 14, tilt: 6 })],

  // A song before sound
  'f81.lute': () => [lute({ body: BODY.heart({ wood: S.ebony, face: S.wool, rim: S.silver }), neck: NECK.bound({ of: S.ebony, wound: S.red }), head: PEGBOX.scroll({ of: S.ebony, peg: S.silver }), strings: 3, string: '#ffa4cc' }), look({ lean: -35, roll: -27 })],
};
