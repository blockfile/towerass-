/**
 * What every skill looks like, by the `fx` name it carries in shared/src/skills.js. Written with the words of vfx.js.
 *
 *   color, spark   of its light and its shards
 *   ground         what it paints on the floor. Never red or gold: those belong to enemy warnings.
 *   shot           { look: gem | blade | lance | note, size, trail, halo? } for what it throws
 *   cast(v, c)     at the caster, at the moment it works (for a skill with several hits, once per hit: c.i)
 *   fall(v, c)     FALL seconds before a zone lands;  land(v, c) when it does
 *   hit(v, t, c)   on an enemy it strikes
 *   field          the ground it leaves: venom | cinder | snow | light
 * c = { a: the caster, at: where they stood, spot: the aim point, yaw, s: the skill, i } and for hit { dir, big, at }
 */
import * as THREE from 'three';
import { ELEMENTS, forward } from '@ascension/shared';
import { contact } from './skillEffects.js';

export const FALL = 0.42;
export const descent = s => s.castTime ? Math.min(FALL, s.delay ?? 0) : FALL;
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const high = (p, y) => new THREE.Vector3(p.x, y, p.z);
const ahead = (c, d, y = 0) => new THREE.Vector3(c.at.x + forward(c.yaw)[0] * d, y, c.at.z + forward(c.yaw)[1] * d);
const flat = (a) => high(a.object.position, 0.06);

// Only a confirmed hit supplies an exit point. A wall can stop the
// Champion, but the pressure wave still breaks out behind the target.
export function asuraRush(v, actor, { x, z, tx, tz, yaw }, endX, endZ, calm = false) {
  const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const start = new THREE.Vector3(x, .93, z);
  const hit = new THREE.Vector3(tx, .97, tz);
  const exit = new THREE.Vector3(endX, 1, endZ);
  const through = Math.hypot(endX - x, endZ - z) > .01;
  if (through) {
    actor.moveTo(endX, endZ, .22, .08);
    actor.move.yaw = yaw;
    actor.object.rotation.y = yaw;
  }
  const gold = '#ffac45', white = '#fff6cd';
  const tip = (through ? exit : hit).clone().addScaledVector(dir, .86);
  v.beam(start, tip, gold, { width: .38, life: .24, grow: .46 });
  v.beam(start, tip, white, { width: .11, life: .26, grow: .45 });
  v.flare(hit, white, calm ? 1.5 : 2.55, .24, .06);
  if (calm) return;
  // Five converging trails for the spent spheres. Splay them out on exit.
  for (let i = 0; i < 5; i++) {
    const a = TAU * i / 5;
    const side = new THREE.Vector3(dir.z * Math.cos(a), Math.sin(a), -dir.x * Math.cos(a));
    const tail = start.clone().addScaledVector(side, .46);
    const burst = tip.clone().addScaledVector(side, .78).addScaledVector(dir, i % 2 ? .65 : .12);
    v.beam(tail, hit, gold, { width: .045, life: .18, grow: .33 });
    v.beam(hit, burst, white, { width: .06, delay: .065, life: .21, grow: .4 });
  }
  v.after(.07, () => {
    const foot = high(hit, .04);
    v.ring(hit, white, { to: 1.48, life: .28, vertical: true, width: .095 });
    v.ring(foot, gold, { to: 2.1, life: .36, width: .1 });
    v.emit({ at: hit, dir, n: 26, color: gold, speed: 7, up: .6, life: .42, size: .052, drag: 3 });
    v.crack(foot, 1.75, { life: .95 });
    v.rubble(foot, 8, 1.6);
  });
}

/** A circle of signs under someone's feet. */
const seal = (v, at, color, r, life = 0.7, power = 0.8) => v.ground.add('seal', { at, reach: r, color, power: power * v.gain, life, step: (o, k) => (o.fade = Math.min(1, k * 6) * (1 - k) ** 0.8) });
/** Light climbing around someone who is given something. */
const lift = (v, a, color, n = 16) => v.emit({ at: a.at(0.15), n, color, speed: 0.5, up: 2.8, gravity: -1.2, life: 0.8, size: 0.05, spread: a.radius * 1.5 });
const swing = (v, c, color, o = {}) => v.sweep(high(c.a.object.position, 0.85 + (c.i % 2) * 0.12), color, { yaw: c.yaw, r: c.s.r, arc: c.s.arc, turn: c.i % 2 ? -1 : 1, ...o });
const spin = (v, c, color, o = {}) => v.sweep(high(c.a.object.position, 0.6 + (c.i % 3) * 0.22), color, { yaw: c.yaw + c.i * 2.1, r: c.s.r, arc: TAU, turn: 1, life: 0.34, ...o });
const strum = (v, c, color) => {
  v.chime(c.a.at(0.65), color, { n: 5, speed: 2.4, up: 1.1, size: 0.3 });
  v.ring(flat(c.a), color, { to: c.s.kind === 'song' ? c.s.r : 1.6, life: 0.9, width: 0.07, power: 0.9 });
};
/** Rings of sound rolling forward through a sector or along a line. */
const roll = (v, c, color, len, n, width) => {
  for (let i = 0; i < n; i++) {
    const p = ahead(c, 0.8 + ((len - 0.8) * i) / (n - 1), 0.95);
    v.ring(p, color, { from: width * 0.25, to: width * (0.6 + (0.4 * i) / n), life: 0.32, width: 0.1, delay: i * 0.028, vertical: true, power: 1.3 });
  }
};
const splash = (v, c, n, o = {}) => v.emit({ at: c.at, n, color: c.spark, dir: c.dir, speed: 4, up: 1.6, life: 0.5, size: 0.05, ...o });
const cut = (v, c, size, o = {}) => v.arc(c.at, c.color, { size: size * c.big, ...o });

function springSurge(v, c) {
  const at = high(c.spot, .08);
  v.ring(at, '#64e7e1', { to: c.s.r, width: .14, life: .55 });
  v.ring(at, '#faffcb', { to: c.s.r * .72, width: .06, life: .47, delay: .07 });
  v.pillar(at, '#7ceacf', { radius: c.s.r * .23, height: 2.6, life: .48, power: .45 });
  v.emit({ at, n: 30, color: '#adffeb', speed: 2.7, up: 5, gravity: 11, life: .83, size: .063, spread: .4 });
}

// The sigils show the exact footprint at impact. The companion's dart is
// drawn from its current position in the arena, independently of the caster.
function graveSeal(color, spark, wisps = 0, drain = false) {
  return { color, spark, ground: color,
    land(v, c) {
      const at = high(c.spot, .085), r = c.s.r;
      if (!c.i) seal(v, at, color, r, .71);
      v.ring(at, color, { to: r, life: .39, width: .1 });
      for (let i = 0; i < wisps; i++) {
        const a = TAU * i / wisps + c.i * .72;
        const p = new THREE.Vector3(at.x + Math.sin(a) * r * .66, at.y, at.z + Math.cos(a) * r * .66);
        v.pillar(p, spark, { radius: .19, height: 1.56, life: .41, power: .72 });
      }
      if (drain) v.beam(high(at, .77), c.a.at(.6), spark, { width: .22, life: .33, power: .85, style: 2 });
      v.emit({ at, color: spark, n: 17, up: 3, speed: r * .63, life: .5, size: .062, spread: .48 });
    },
    hit(v, t, c) { v.ring(c.at, spark, { vertical: true, to: c.big * .91, width: .086, life: .32 }); },
  };
}

export const FX = {
  soulBolt: { color: '#76ffdb', spark: '#ac8aff', shot: { look: 'gem', size: .78, trail: 3.5, halo: 2.8 },
    cast(v, c) { v.flare(c.a.at(.68), '#84ffe3', .88); },
    hit(v, t, c) { v.flare(c.at, c.color, 1.36); splash(v, c, 10, { dir: null, gravity: -1, drag: 3.5, life: .5 }); } },
  raiseDead: { color: '#57ffd9', spark: '#b1a1ff',
    cast(v, c) {
      const at = flat(c.a);
      seal(v, at, '#57ffd9', 1.55);
      v.ring(at, '#cbb1ff', { to: 1.66, width: .105, life: .57 });
      lift(v, c.a, '#62ffd5', 24);
      v.ring(at, '#bda1ff', { from: 1.46, to: .22, life: .6, width: .038, power: .84 });
      v.pillar(at, '#6fe0df', { radius: .49, height: 2.38, life: .48, power: .39, delay: .33 });
      if (v.thrift < .7) return;
      for (let i = 0; i < 5; i++) {
        const a = i * TAU / 5;
        const p = new THREE.Vector3(at.x + 1.32 * Math.sin(a), .11, at.z + 1.32 * Math.cos(a));
        v.wisp(p, c.a.at(.62), i % 2 ? '#a383fb' : '#57ffd9',
          { life: .43 + i * .043, size: .058, arc: .72, trail: .028, power: 1.16 });
      }
    },
    hit(v, t, c) { v.flare(c.at, c.color, 1.18); splash(v, c, 8, { dir: null, gravity: -.7, drag: 3, life: .44 }); } },
  boneSpear: { color: '#fff1ce', spark: '#79ffdd',
    cast(v, c) {
      const { range, w } = c.s;
      v.beam(ahead(c, .45, .8), ahead(c, range, .8), '#f8f3dc', { width: .19, life: .22, power: 1.2 });
      v.beam(ahead(c, .45, .08), ahead(c, range, .08), '#79ffdd', { width: w * .72, life: .39, power: .5 });
      roll(v, c, '#79ffdd', range, 6, .41);
    },
    hit(v, t, c) { splash(v, c, 12, { speed: 6, gravity: 5, life: .41 }); } },
  hexSeal: graveSeal('#c591ff', '#82ffca'),
  grip: graveSeal('#9f80ff', '#dcd1ff', 6),
  siphon: graveSeal('#9a7bff', '#72ffcf', 0, true),
  phantomHost: graveSeal('#66ebcc', '#b8a2ff', 5),
  spring: { color: '#87f4dd', spark: '#d2ffce', ground: '#4bd6cd', field: 'light',
    cast: springSurge, land: springSurge, expire: springSurge,
    hit: (v, t, c) => splash(v, c, 7, { dir: null, speed: 1.6, up: 2.5, gravity: 6 }) },
  // ================================================================ blades
  slash: { color: '#fff0d8', spark: '#ffcf8a', cast: (v, c) => swing(v, c, '#fff0d8'),
    hit: (v, t, c) => { cut(v, c, 0.85); splash(v, c, 9); } },
  holy: { color: '#fff0cc', spark: '#ffe0a0', cast: (v, c) => swing(v, c, '#fff0cc'),
    hit: (v, t, c) => { cut(v, c, 0.9); splash(v, c, 12, { gravity: -1, life: 0.7 }); } },
  rend: { color: '#ffb0bc', spark: '#d8405e',
    cast: (v, c) => { swing(v, c, '#ffb0bc', { life: 0.32, power: 1.7 }); swing(v, { ...c, i: 1 }, '#ff7f97', { r: c.s.r * 0.8, life: 0.36, delay: 0.05 }); },
    hit: (v, t, c) => { for (const i of [-1, 0, 1]) cut(v, c, 0.9, { roll: 0.5 + i * 0.22, turn: 1, delay: 0.04 * (i + 1) }); splash(v, c, 22, { gravity: 9, up: 2.4, size: 0.06, power: 1.3 }); } },
  rupture: { color: '#d9ff9a', spark: '#9be36a',
    cast: (v, c) => swing(v, c, '#d9ff9a', { life: 0.34, power: 1.8 }),
    hit: (v, t, c) => { v.flare(c.at, '#c8f08a', 2.8 * c.big, 0.26); v.ring(c.at, c.color, { to: 1.3 * c.big, life: 0.3, vertical: true, width: 0.16 }); v.puff(c.at, '#5f9a4a', { n: 5, r: 0.6 * c.big, spread: 0.5 }); splash(v, c, 44, { dir: null, speed: 6.5, up: 3, size: 0.07, life: 0.7 }); } },
  execute: { color: '#ffd9cc', spark: '#ff8a6a',
    cast: (v, c) => (c.s.kind === 'cone' ? swing(v, c, '#ffd9cc', { life: 0.36, power: 2 }) : null),
    land: (v, c) => { v.ring(high(c.spot, 0.07), '#e8dccf', { to: c.s.r, life: 0.42, width: 0.13 }); v.rubble(c.spot, 10, c.s.r); v.crack(c.spot, c.s.r * 0.95); },
    hit: (v, t, c) => { cut(v, c, 1.5, { roll: 0.5, life: 0.34 }); cut(v, c, 1.4, { roll: 2.1, life: 0.34, delay: 0.05 }); v.flare(c.at, c.color, 2.6); splash(v, c, 32, { speed: 6.5, life: 0.75, size: 0.065 }); } },
  whirl: { color: '#f6ead6', spark: '#ffc890', cast: (v, c) => { spin(v, c, '#f6ead6'); if (!c.i) v.ring(flat(c.a), '#d9d2c6', { to: c.s.r, life: 0.4, width: 0.06, power: 0.7 }); },
    hit: (v, t, c) => { cut(v, c, 0.95, { roll: 1.3 }); splash(v, c, 12); } },
  moonless: { color: '#cbb6ff', spark: '#8a66e8',
    cast: (v, c) => {
      if (!c.i) { v.puff(c.a.at(0.3), '#2a1c4e', { n: 12, r: 1.7, spread: c.s.r * 0.5, life: 1, rise: 0.2, opacity: 0.6 }); v.ring(flat(c.a), '#8a66e8', { from: c.s.r, to: 0.5, life: 0.5, width: 0.05 }); }
      const a = c.i * 2.4 + 0.3;
      const p = c.a.object.position;
      const [x, z] = [Math.sin(a) * c.s.r, Math.cos(a) * c.s.r];
      v.beam(new THREE.Vector3(p.x - x, 0.9, p.z - z), new THREE.Vector3(p.x + x, 0.9, p.z + z), '#d9caff', { width: 0.34, life: 0.26, power: 2, grow: 0.3 });
    },
    hit: (v, t, c) => { cut(v, c, 1.1); splash(v, c, 12, { gravity: -0.5, drag: 3, life: 0.7, size: 0.06 }); } },

  // ================================================================ weight
  asura: { color: '#fff0b2', spark: '#ff7847',
    cast(v, c) {
      v.flare(ahead(c, .64, 1), '#fff2bb', 1.3, .15);
      v.ring(flat(c.a), '#ffb458', { from: 1.1, to: .18, life: .15, width: .08 });
    } },
  impact: { color: '#ffe2bd', spark: '#ffab6a',
    cast: (v, c) => { v.streak(c.at, c.a, '#ffe2bd', { width: c.s.w * 0.45, life: 0.36, power: 1 }); v.puff(high(c.at, 0.2), '#8d8198', { n: 3, r: 0.5, spread: 0.3, life: 0.6, opacity: 0.5 }); },
    hit: (v, t, c) => { v.flare(c.at, c.color, 2.4 * c.big); v.ring(c.at, c.color, { to: 1.1 * c.big, life: 0.24, vertical: true, width: 0.16 }); v.rubble(t.object.position, 5, t.radius); splash(v, c, 26, { speed: 6 }); } },
  quake: { color: '#e3d8c8', spark: '#b7a48c',
    cast: (v, c) => { v.ring(flat(c.a), '#d8cdbd', { to: c.s.r, life: 0.5, width: 0.2, power: 1.2 }); v.ring(flat(c.a), '#b8aac0', { to: c.s.r * 0.7, life: 0.5, width: 0.1, delay: 0.09 }); v.crack(c.at, c.s.r * 0.95, { life: 2.2 }); v.rubble(c.at, 18, c.s.r * 1.3); v.puff(c.a.at(0.1), '#8d8198', { n: 8, r: 0.9, spread: c.s.r * 0.6, life: 0.9, opacity: 0.5 }); },
    hit: (v, t, c) => { v.rubble(t.object.position, 5, t.radius * 2); splash(v, c, 12, { size: 0.06, up: 3 }); } },
  skysplit: { color: '#e4ecff', spark: '#a8c4ff',
    cast: (v, c) => {
      const { range, w } = c.s;
      const [fx, fz] = forward(c.yaw);
      const start = ahead(c, 0.6, 0.75);
      v.air.add('sweep', { at: start, reach: w * 0.55, a: 1.15, b: 1, c: 1.05, color: '#dfe8ff', power: 2.6 * v.gain, life: 0.34, q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.yaw), step: (o, k) => {
        o.p.set(start.x + fx * (range - 1) * k, 0.75, start.z + fz * (range - 1) * k);
        o.fade = Math.min(1, (1 - k) * 3);
      } });
      v.beam(ahead(c, 0.4, 0.09), ahead(c, range, 0.09), '#9fb8ff', { width: w * 0.5, life: 0.75, power: 0.7, grow: 0.4 });
      for (let i = 1; i < 7; i++) v.after(i * 0.045, () => {
        const p = ahead(c, (range * i) / 6.5);
        v.rubble(p, 3, w);
        if (i % 2) v.crack(p, w * 0.75, { life: 1.8 });
        v.emit({ at: high(p, 0.3), n: 9, color: '#c8d8ff', speed: 3.5, up: 4, life: 0.6, size: 0.06, spread: w * 0.45 });
      });
    },
    hit: (v, t, c) => { cut(v, c, 1.5, { roll: 1.5, life: 0.32 }); v.flare(c.at, c.color, 3 * c.big); splash(v, c, 30, { speed: 7, life: 0.7, size: 0.06 }); } },

  // ================================================================ venom and shadow
  venom: { color: '#b4f07a', spark: '#6fcf5a',
    cast: (v, c) => { v.streak(c.at, c.a, '#9be36a', { width: c.s.w * 0.45, life: 0.45, power: 1.2 }); v.puff(high(c.at, 0.5), '#4f8a42', { n: 4, r: 0.5, spread: 0.4, life: 0.6 }); },
    hit: (v, t, c) => { cut(v, c, 0.95); splash(v, c, 18, { up: 2.6, gravity: 9, size: 0.06 }); } },
  arrow: { color: '#fff2b6', spark: '#83ffce', shot: { look: 'arrow', size: 1.08, trail: 1 },
    cast: (v, c) => v.flare(c.a.at(.61), '#82eacb', .53),
    hit: (v, t, c) => { cut(v, c, .56); splash(v, c, 8, { gravity: 7, size: .045 }); } },
  arrowRain: { color: '#fff2bf', spark: '#52f4cf', ground: '#73edb4',
    fall: (v, c) => {
      const count = v.calm || v.thrift < .7 ? 5 : Math.ceil(11*v.particleScale);
      for (let i = 0; i < count; i++) {
        const radius = Math.sqrt(i / count) * c.s.r;
        const at = { x: c.spot.x + radius * Math.cos(i * 2.4), z: c.spot.z + radius * Math.sin(i * 2.4) };
        v.rainArrow(at, '#ffe198', c.yaw, .006 * i, descent(c.s));
      }
    },
    land: (v, c) => v.ring(high(c.spot, .05), '#89ffd8', { to: c.s.r, life: .34, width: .08 }),
    hit: (v, t, c) => splash(v, c, 10, { gravity: 7, up: 2.4 }) },
  dart: { color: '#d4f59a', spark: '#9be36a', shot: { look: 'blade', size: 0.85, trail: 1 },
    cast: (v, c) => v.flare(c.a.at(0.62), '#b4f07a', 0.8),
    hit: (v, t, c) => { v.ring(c.at, c.color, { to: 0.9 * c.big, life: 0.26, vertical: true }); v.puff(c.at, '#5f9a4a', { n: 2, r: 0.45, spread: 0.2, life: 0.6 }); splash(v, c, 14, { gravity: 7 }); } },
  needles: { color: '#c8f58a', spark: '#8fd85a', shot: { look: 'blade', size: 0.7, trail: 0.5 },
    cast: (v, c) => { v.sweep(high(c.at, 0.8), '#c8f58a', { r: 2.2, arc: TAU, life: 0.3 }); v.ring(flat(c.a), '#9be36a', { to: c.s.range, life: 0.6, width: 0.05 }); },
    hit: (v, t, c) => splash(v, c, 10, { gravity: 7 }) },
  venomCloud: { color: '#8fdc6a', spark: '#6fbf5a', ground: '#7ccf62', field: 'venom',
    cast: (v, c) => v.wisp(c.a.at(0.7), high(c.spot, 0.2), '#a8e87a', { life: 0.2, size: 0.16 }),
    hit: (v, t, c) => splash(v, c, 5, { dir: null, speed: 1.6, gravity: 3 }) },
  knives: { color: '#d8ecff', spark: '#a8d8ff', shot: { look: 'blade', size: .86, trail: .23 },
    cast: (v, c) => v.sweep(high(c.at, 0.85), '#d8ecff', { yaw: c.yaw, r: 1.4, arc: 1.7, life: .17, power: .68 }),
    hit: (v, t, c) => { cut(v, c, 0.6, { life: 0.2 }); splash(v, c, 9); } },
  shadow: { color: '#c3a4ff', spark: '#7c5bd6',
    cast: (v, c) => { v.puff(high(c.at, 0.7), '#3a2a66', { n: 6, r: 0.7, spread: 0.3 }); v.sweep(c.a.at(0.45), '#c3a4ff', { yaw: c.yaw, r: c.s.r, arc: 2, life: 0.28 }); },
    hit: (v, t, c) => { cut(v, c, 1.15, { roll: 0.3 }); cut(v, { ...c, color: c.spark }, 1.05, { roll: -1.1, delay: 0.06 }); splash(v, c, 22, { gravity: -0.5, drag: 3, life: 0.8, size: 0.07 }); } },
  smoke: { color: '#8f84bd', spark: '#6a5ca0',
    cast: (v, c) => { v.puff(c.a.at(0.35), '#4a4070', { n: 16, r: 1, spread: 0.9, life: 1.2, rise: 0.9, opacity: 0.8 }); v.puff(c.a.at(0.2), '#5a4f88', { n: 12, r: 0.9, spread: c.s.r * 0.62, life: 1, rise: 0.4, opacity: 0.6 }); v.emit({ at: c.a.at(0.4), n: 18, color: '#8f84bd', speed: 2.4, up: 1, gravity: -0.4, drag: 2.5, life: 0.8, size: 0.05, spread: 0.5 }); } },

  // ================================================================ fire and storm
  arcane: { color: '#cbb4ff', spark: '#9a7bff', shot: { look: 'gem', size: 0.85, trail: 1.5, halo: 3 },
    cast: (v, c) => v.flare(c.a.at(0.7), '#b79bff', 0.9),
    hit: (v, t, c) => { v.flare(c.at, c.color, 1.5); splash(v, c, 14, { dir: null, gravity: 0, drag: 3.5, life: 0.5 }); } },
  fire: { color: '#ffb06a', spark: '#ff8a4a', shot: { look: 'ember', size: 0.8, trail: 3.3, halo: 3.4 },
    cast: (v, c) => { v.flare(c.a.at(0.7), '#ffb872', 1.4); v.emit({ at: c.a.at(0.7), n: 10, color: '#ff8a4a', speed: 2, up: 1, gravity: -1, life: 0.4 }); },
    burst: (v, at, r) => { v.flare(at, '#ffb86a', r * 1.8, 0.34); v.ring(high(at, 0.07), '#ffd9b8', { to: r, life: 0.36, width: 0.16 }); v.puff(at, '#4a3550', { n: 6, r: r * 0.32, spread: r * 0.35, life: 0.8 }); v.emit({ at, n: 46, color: '#ff8a4a', speed: r * 2.6, up: 2.4, gravity: 3, life: 0.65, size: 0.08 }); v.glow(high(at, 1.4), '#ff9a5a', 34); },
    hit: (v, t, c) => splash(v, c, 12, { dir: null, speed: 3, up: 2.6, gravity: -1, size: 0.07 }) },
  lightning: { color: '#dbe6ff', spark: '#9fb8ff', ground: '#91bfff',
    land: (v, c) => {
      const at = high(c.spot, .07);
      const top = high(at, 8);
      top.x += Math.sin(c.i * 2.4) * 2;
      top.z += Math.cos(c.i * 2.4) * 2;
      v.beam(top, at, '#a6baff', { width: .57, life: .2, power: 1.2, style: 2 });
      v.flare(at, '#ecfaff', 1.4, .16);
      v.ring(at, '#96baff', { to: c.s.r, width: .09, life: .27 });
    },
    cast: (v, c) => {
      const [from, to] = [ahead(c, 0.5, 1), ahead(c, c.s.range, 1)];
      v.beam(from, to, '#8fa8ff', { width: c.s.w * 0.75, life: 0.34, power: 1.1, style: 2 });
      v.beam(from, to, '#e0e8ff', { width: c.s.w * 0.55, life: 0.22, power: 1.3, style: 2 });
      v.beam(high(from, 0.08), high(to, 0.08), '#7f94ff', { width: c.s.w * 0.6, life: 0.3, power: 0.25 });
      v.flare(from, '#c8d4ff', 1.6);
      for (let d = 1.5; d < c.s.range; d += 2) v.emit({ at: ahead(c, d, 0.9), n: 4, color: '#b8c8ff', speed: 3, up: 1, life: 0.3, size: 0.04 });
      v.glow(ahead(c, 3, 1.6), '#a8bcff', 10);
    },
    hit: (v, t, c) => { v.flare(c.at, c.color, 2.2 * c.big, 0.18); splash(v, c, 18, { dir: null, speed: 6, gravity: 1, life: 0.35, size: 0.045 }); } },
  cinder: { color: '#ffb06a', spark: '#ff8a4a', ground: '#c884ff', field: 'cinder',
    cast: (v, c) => { v.wisp(c.a.at(0.7), high(c.spot, 0.2), '#ffb06a', { life: 0.2, size: 0.18 }); v.after(0.16, () => v.emit({ at: high(c.spot, 0.2), n: 34, color: '#ff8a4a', speed: 3, up: 3.4, gravity: 1, life: 0.7, size: 0.07, spread: c.s.r * 0.7 })); },
    hit: (v, t, c) => splash(v, c, 5, { dir: null, speed: 1.2, up: 2.4, gravity: -1 }) },
  starfall: { color: '#ffe9bd', spark: '#c9a0ff', ground: '#b79bff',
    fall: (v, c) => { for (let i = 0; i < 7; i++) v.after(i * (c.s.castTime ? 0.009 : 0.03), () => v.fall({ x: c.spot.x + Math.sin(i * 1.05) * (i ? c.s.r * 0.65 : 0), z: c.spot.z + Math.cos(i * 1.05) * (i ? c.s.r * 0.65 : 0) }, '#ffe9bd', '#c9a0ff', { size: i ? 0.2 : 0.34, life: c.s.castTime ? c.s.delay : 0.4 })); },
    land: (v, c) => { v.ring(high(c.spot, 0.08), '#c9b0ff', { to: c.s.r, life: 0.5, width: 0.16 }); v.pillar(c.spot, '#c9b0ff', { radius: c.s.r * 0.4, height: 7, life: 0.45, power: 0.7 }); v.flare(high(c.spot, 0.8), '#d4bcff', c.s.r * 1.3, 0.3); v.emit({ at: high(c.spot, 0.4), n: 44, color: '#d0acff', speed: 7, up: 3.5, life: 0.8, size: 0.065, spread: 1 }); v.crack(c.spot, c.s.r * 0.8); },
    hit: (v, t, c) => splash(v, c, 16, { dir: null, speed: 5, up: 3, size: 0.06 }) },
  cataclysm: { color: '#ffd0b0', spark: '#b08cff', ground: '#9a7bff',
    fall: (v, c) => { v.fall(c.spot, '#fff', '#ffab7a', { shape: 'rock', size: 1.5, life: c.s.castTime ? Math.min(c.s.delay, FALL) : FALL, from: [-4.5, 13, -3] }); for (let i = 0; i < 8; i++) v.after(rnd(0, 0.3), () => v.fall({ x: c.spot.x + Math.sin(i * 0.8) * c.s.r * rnd(0.4, 0.95), z: c.spot.z + Math.cos(i * 0.8) * c.s.r * rnd(0.4, 0.95) }, '#ffcfa8', '#c08cff', { size: 0.26, life: 0.34 })); },
    land: (v, c) => { v.flare(high(c.spot, 1), '#ffd0b0', c.s.r * 1.6, 0.42); v.ring(high(c.spot, 0.08), '#cbb4ff', { to: c.s.r, life: 0.7, width: 0.18, power: 2 }); v.ring(high(c.spot, 0.08), '#ffe4cc', { to: c.s.r * 0.7, life: 0.6, width: 0.1, delay: 0.1 }); v.pillar(c.spot, '#c9b0ff', { radius: c.s.r * 0.35, height: 10, life: 0.7, power: 0.7 }); v.crack(c.spot, c.s.r, { life: 3 }); v.rubble(c.spot, 26, c.s.r * 1.2); v.puff(high(c.spot, 0.5), '#4a3a66', { n: 14, r: 1.6, spread: c.s.r * 0.6, life: 1.5, rise: 1.2 }); v.emit({ at: high(c.spot, 0.5), n: 90, color: '#ff9f6a', speed: 9, up: 5, life: 1, size: 0.085, spread: 1.5 }); v.glow(high(c.spot, 2.5), '#ffb88a', 36); },
    hit: (v, t, c) => splash(v, c, 14, { dir: null, speed: 5, up: 3, size: 0.07 }) },

  // ================================================================ ice and weave
  frost: { color: '#cdf0ff', spark: '#8fd8ff',
    cast: (v, c) => { v.ring(flat(c.a), '#bfeaff', { to: c.s.r, life: 0.6, width: 0.16 }); v.ring(flat(c.a), '#8fd0ff', { to: c.s.r * 0.8, life: 0.6, width: 0.05, delay: 0.08 }); for (const [r, n, height] of [[0.4, 8, 0.8], [0.68, 13, 1.05], [0.95, 18, 1.35]]) v.after(r * 0.16, () => v.spikes(c.at, '#bfeaff', { n, radius: c.s.r * r, height, life: 0.9 })); v.emit({ at: c.a.at(0.4), n: 46, color: '#a8e0ff', speed: 7, up: 0.6, gravity: 1, life: 0.7, size: 0.05 }); },
    hit: (v, t, c) => { v.spikes(t.object.position, '#d4f2ff', { radius: t.radius * 1.25, height: t.height * 0.45 }); splash(v, c, 12, { gravity: 4 }); } },
  lance: { color: '#dff6ff', spark: '#9fe0ff', shot: { look: 'lance', size: 1, trail: 1.5 },
    cast: (v, c) => { v.flare(c.a.at(0.7), '#bfeaff', 1.1); v.ring(ahead(c, 0.7, 1.2), '#cdf0ff', { to: 0.8, life: 0.22, vertical: true }); },
    hit: (v, t, c) => { v.ring(c.at, c.color, { to: 1.3 * c.big, life: 0.26, vertical: true, width: 0.14 }); v.flare(c.at, c.color, 1.8); splash(v, c, 22, { speed: 6, gravity: 6, size: 0.06 }); } },
  blizzard: { color: '#e4f6ff', spark: '#bfe8ff', ground: '#a8dcff', field: 'snow',
    cast: (v, c) => { v.pillar(c.spot, '#bfe4ff', { radius: c.s.r * 0.5, height: 7, life: 0.7, power: 0.5 }); v.ring(high(c.spot, 0.07), '#cdeeff', { to: c.s.r, life: 0.7, width: 0.12 }); },
    hit: (v, t, c) => splash(v, c, 6, { dir: null, speed: 1.8, gravity: 2 }) },
  ward: { color: '#a8f5e4', spark: '#5cc8b0',
    cast: (v, c) => { seal(v, c.a.object.position, '#7fe6d2', 1.9); v.ring(c.a.at(0.5), '#a8f5e4', { from: 2, to: 1.1, life: 0.35, vertical: true, power: 1.2 }); lift(v, c.a, '#7fe6d2'); } },
  weave: { color: '#b4c0ff', spark: '#8f9bff',
    cast: (v, c) => { seal(v, c.a.object.position, '#a4b0ff', 3, 1.1, 1); for (const i of [0, 1, 2]) v.ring(flat(c.a), i % 2 ? '#8fd8ff' : '#b0a4ff', { to: 1 + i * 0.45, life: 0.8, width: 0.05, delay: i * 0.09, power: 1.1 }); lift(v, c.a, '#b4c0ff', 26); } },

  // ================================================================ warrior’s words
  oath: { color: '#bcd0ff', spark: '#8fb0ff',
    cast: (v, c) => { v.ring(c.a.at(0.6), '#bcd0ff', { to: 1.5, life: 0.34, vertical: true }); seal(v, c.a.object.position, '#a4bcff', 1.6); } },
  banner: { color: '#c4d8ff', spark: '#8fb4ff',
    cast: (v, c) => { const r = 2.4; v.ring(flat(c.a), '#a8c4ff', { to: r, life: 0.85, width: 0.09, power: 1.3 }); v.ring(flat(c.a), '#dbe6ff', { to: r * 0.6, life: 0.7, width: 0.06, delay: 0.1 }); v.pillar(c.a.object.position, '#a8c4ff', { radius: 0.9, height: 7, life: 0.9 }); seal(v, c.a.object.position, '#c4d8ff', 2.4, 1.2, 1.1); v.kites.add({ at: high(c.a.object.position, 2.6), color: '#c4d8ff', power: 1.25 * (0.5 + 0.5 * v.gain), life: 1, step: (o, k) => { o.p.y = 2.5 + 0.35 * k; o.q.setFromAxisAngle(o.p.clone().set(0, 1, 0), (1 - k) ** 3 * 5); o.s.setScalar(1.7 * Math.min(1, k * 8) * (1 - Math.max(0, (k - 0.8) * 5))); } }); } },
  fury: { color: '#ffc0a0', spark: '#ff8a5a',
    cast: (v, c) => { v.ring(flat(c.a), '#ffd0b8', { to: 2.6, life: 0.4, width: 0.14 }); v.flare(c.a.at(0.6), '#ffb08a', 2.2, 0.3); lift(v, c.a, '#ff9a6a', 34); v.rubble(c.a.object.position, 6, 1); } },

  // ================================================================ light
  heal: { color: '#c4f8d2', spark: '#6fe0a0', cast: (v, c) => { v.flare(c.a.at(0.8), '#b6f5c8', 1.2, 0.3); seal(v, c.a.object.position, '#8fe8b0', 1.3, 0.5, 0.6); } },
  renew: { color: '#d4f8ae', spark: '#9fe07a', cast: (v, c) => { v.flare(c.a.at(0.8), '#c8f7a8', 1.1, 0.3); v.emit({ at: c.a.at(0.8), n: 14, color: '#b4ec8a', speed: 1.6, up: 1.4, gravity: 0.6, drag: 2, life: 0.9, size: 0.055 }); } },
  purify: { color: '#dcfbff', spark: '#9fe8f0',
    cast: (v, c) => { v.ring(flat(c.a), '#bff4fa', { from: 2, to: 0.45, life: 0.85, width: 0.09, power: 1.3 }); v.pillar(c.a.object.position, '#c8f6fa', { radius: 0.7, height: 5, life: 0.6, power: 0.7 }); lift(v, c.a, '#bff4fa', 26); } },
  callback: { color: '#f0ffe8', spark: '#b6f5c8',
    cast: (v, c) => { v.pillar(c.a.object.position, '#dcf8dc', { radius: 1, height: 11, life: 1.2 }); v.ring(flat(c.a), '#c4f8d2', { to: 2.6, life: 1.1, width: 0.045, power: 1.1 }); seal(v, c.a.object.position, '#dcf8dc', 2.6, 1.3, 1); lift(v, c.a, '#dcf8dc', 40); } },
  radiance: { color: '#fbf6e8', spark: '#ffe9bd',
    cast: (v, c) => { v.pillar(c.a.object.position, '#fbf0d8', { radius: 0.7, height: 6, life: 0.6, power: 0.7 }); v.ring(flat(c.a), '#eef0ea', { to: c.s.r, life: 0.65, width: 0.16, power: 1.2 }); if (c.s.aid[0]?.r) v.ring(flat(c.a), '#c4f8d2', { to: c.s.aid[0].r, life: 0.8, width: 0.05, delay: 0.08 }); v.emit({ at: c.a.at(0.7), n: 40, color: '#fff0cc', speed: 5, up: 2, gravity: 1.5, life: 0.8, size: 0.05 }); },
    hit: (v, t, c) => { v.flare(c.at, c.color, 1.6 * c.big, 0.2); splash(v, c, 12, { gravity: -0.5 }); } },
  bless: { color: '#fff4dc', spark: '#ffe4b0',
    cast: (v, c) => { v.pillar(c.a.object.position, '#fff0d4', { radius: 0.6, height: 6, life: 0.7, power: 0.7 }); v.ring(flat(c.a), '#f0ecff', { from: 2, to: 0.6, life: 0.8, width: 0.05 }); seal(v, c.a.object.position, '#f4eee0', 1.9, 0.9, 0.7); lift(v, c.a, '#fff0cc', 24); } },
  aegis: { color: '#e8eeff', spark: '#b8c8ff', cast: (v, c) => { v.ring(c.a.at(0.55), '#dbe4ff', { from: 1.9, to: 0.7, life: 0.34, vertical: true }); seal(v, c.a.object.position, '#c4d2ff', 1.5, 0.6); } },
  judgement: { color: '#fffaf0', spark: '#ffe9bd', ground: '#dfe4ff',
    fall: (v, c) => v.fall(c.spot, '#ffedb8', '#fff0cc', { shape: 'sword', size: 1.3, life: 0.3, from: [0, 9, 0] }),
    land: (v, c) => { v.ring(high(c.spot, 0.08), '#eceeff', { to: c.s.r, life: 0.5, width: 0.16 }); v.pillar(c.spot, '#fff4dc', { radius: 0.9, height: 8, life: 0.6 }); v.flare(high(c.spot, 0.3), '#ffeec8', 3, 0.24); v.crack(c.spot, c.s.r * 0.7); v.emit({ at: high(c.spot, 0.3), n: 40, color: '#fff0cc', speed: 6, up: 3, life: 0.8, size: 0.06 }); },
    hit: (v, t, c) => splash(v, c, 14, { dir: null, speed: 4, up: 3 }) },
  daybreak: { color: '#fff0e4', spark: '#ffdcc4', ground: '#d8d0ff', field: 'light',
    fall: (v, c) => v.pillars.add({ at: c.spot, color: '#ffe0e4', power: 0.4 * v.gain, size: 1, life: FALL + 0.1, step: (o, k) => { o.s.set(c.s.r * (0.95 - 0.6 * k), 11, c.s.r * (0.95 - 0.6 * k)); o.fade = k; } }),
    land: (v, c) => { v.pillar(c.spot, '#ffe0e4', { radius: c.s.r * 0.7, height: 11, life: 0.9, power: 0.5 }); v.ring(high(c.spot, 0.08), '#e4dcff', { to: c.s.r, life: 0.7, width: 0.18 }); v.flare(high(c.spot, 1), '#ffe4dc', c.s.r * 1.1, 0.32); v.emit({ at: high(c.spot, 0.3), n: 60, color: '#ffe4d0', speed: 6, up: 4.5, gravity: 1.5, life: 1.1, size: 0.06, spread: c.s.r * 0.5 }); },
    hit: (v, t, c) => splash(v, c, 14, { dir: null, speed: 4, up: 3 }) },

  // ================================================================ strings
  note: { color: '#ecc4ff', spark: '#c08cff', shot: { look: 'note', size: 1.15, trail: 0.7 },
    cast: (v, c) => v.ring(ahead(c, 0.5, 1), '#e0b0ff', { to: 0.75, life: 0.24, vertical: true }),
    hit: (v, t, c) => { v.ring(c.at, c.color, { to: 1.05 * c.big, life: 0.28, vertical: true }); v.chime(c.at, '#e0b0ff', { n: 1, up: 1.8 }); splash(v, c, 8, { dir: null, gravity: 1 }); } },
  songValor: { color: '#eaa4ff', spark: '#c878f0', ground: '#dc8cff', cast: (v, c) => strum(v, c, '#eaa4ff') },
  songSwift: { color: '#a4e0ff', spark: '#6fc4f5', ground: '#7fcfff', cast: (v, c) => strum(v, c, '#a4e0ff') },
  songHearth: { color: '#a8f5c0', spark: '#6fe0a0', ground: '#7fe8a4', cast: (v, c) => strum(v, c, '#a8f5c0') },
  songDoubt: { color: '#a4a8ff', spark: '#6f70e8', ground: '#8488ff', cast: (v, c) => strum(v, c, '#a4a8ff') },
  crescendo: { color: '#ffdcf8', spark: '#e79bff',
    cast: (v, c) => { v.ring(flat(c.a), '#ecb8ff', { from: c.s.r ?? 2, to: 0.6, life: 0.3, width: 0.06 }); v.after(0.2, () => { v.ring(flat(c.a), '#f0c8ff', { to: c.s.r ?? 2, life: 0.9, width: 0.1, power: 1.6 }); v.chime(c.a.at(0.6), '#f4ccff', { n: 12, speed: 5, up: 1.6, size: 0.34, life: 1.1 }); v.flare(c.a.at(0.6), '#f0c8ff', 3, 0.3); }); } },
  anthem: { color: '#ffe8ff', spark: '#dcb0ff',
    cast: (v, c) => { for (const i of [0, 1, 2]) v.ring(flat(c.a), ['#ecb8ff', '#b4d8ff', '#c4f8d2'][i], { to: 2.5, life: 1.1, width: 0.035, delay: i * 0.16, power: 1 }); v.pillar(c.a.object.position, '#ecc4ff', { radius: 1, height: 9, life: 1.1 }); seal(v, c.a.object.position, '#ecc4ff', 3, 1.4, 1); for (const i of [0, 1, 2]) v.after(i * 0.16, () => v.chime(c.a.at(0.6), ['#f4ccff', '#c4e0ff', '#d0fadc'][i], { n: 8, speed: 5, up: 1.8, size: 0.34, life: 1.2 })); } },
  dissonance: { color: '#cda4ff', spark: '#8a5cf0',
    cast: (v, c) => { const { r, arc } = c.s; for (let i = 0; i < 4; i++) v.sweep(high(c.a.object.position, 0.85), i % 2 ? '#a878ff' : '#d8b8ff', { yaw: c.yaw, r: r * (0.4 + 0.2 * i), arc, turn: i % 2 ? -1 : 1, life: 0.3, delay: i * 0.05, power: 1.2 }); v.chime(ahead(c, 1.2, 1), '#cda4ff', { n: 3, speed: 3 }); },
    hit: (v, t, c) => { for (const i of [0, 1]) v.ring(c.at, i ? c.spark : c.color, { to: (1 + i * 0.5) * c.big, life: 0.28, vertical: true, delay: i * 0.05 }); splash(v, c, 18, { speed: 5.5 }); } },
  lullaby: { color: '#ccdaff', spark: '#a0b4ff', ground: '#8fa8ff',
    fall: (v, c) => { for (let i = 0; i < 9; i++) { const [a, d] = [i * 2.4, c.s.r * Math.sqrt((i + 0.5) / 9) * 0.9]; v.notes.add({ at: { x: c.spot.x + Math.sin(a) * d, y: 3, z: c.spot.z + Math.cos(a) * d }, color: '#c4d4ff', power: 1.1, life: FALL + 0.5, face: true, size: 0.3, step: (o, k) => { o.p.y = 0.35 + 2.6 * (1 - Math.min(1, k * 1.8)) ** 1.5; o.roll = Math.sin(k * 8 + i) * 0.4; o.s.setScalar(0.32 * Math.min(1, k * 6) * (1 - Math.max(0, (k - 0.7) / 0.3))); } }); } },
    land: (v, c) => { v.ring(high(c.spot, 0.07), '#a8bcff', { to: c.s.r, life: 0.8, width: 0.1 }); v.disc(high(c.spot, 0.08), '#7f98ff', { r: c.s.r, life: 0.9, power: 0.5 }); v.puff(high(c.spot, 0.3), '#5a68a8', { n: 7, r: 0.8, spread: c.s.r * 0.6, life: 1.1, rise: 0.5, opacity: 0.4 }); },
    hit: (v, t, c) => splash(v, c, 8, { dir: null, speed: 1.5, gravity: -0.6, life: 0.9 }) },
  shatter: { color: '#e4f4ff', spark: '#a8d4ff',
    cast: (v, c) => { const { range, w } = c.s; v.beam(ahead(c, 0.5, 1), ahead(c, range, 1), '#cfe8ff', { width: 0.3, life: 0.34, power: 1.5, grow: 0.25 }); v.beam(ahead(c, 0.4, 0.09), ahead(c, range, 0.09), '#8fb8ff', { width: w * 0.5, life: 0.5, power: 0.6, grow: 0.3 }); roll(v, c, '#dbeeff', range, 9, w * 0.55); v.flare(ahead(c, 0.6, 1), '#dbeeff', 1.8); },
    hit: (v, t, c) => { v.ring(c.at, c.color, { to: 1.2 * c.big, life: 0.28, vertical: true, width: 0.14 }); v.flare(c.at, c.color, 1.9 * c.big); splash(v, c, 28, { speed: 6.5, size: 0.06, life: 0.6 }); } },
  requiem: { color: '#bfa8ff', spark: '#7f66e0',
    cast: (v, c) => { v.ring(flat(c.a), c.i % 2 ? '#8f7cf0' : '#c4b0ff', { to: c.s.r, life: 0.7, width: 0.09, power: 1.5 }); v.ring(c.a.at(0.6), '#c4b0ff', { to: 1.8, life: 0.3, vertical: true }); v.chime(c.a.at(0.6), '#bfa8ff', { n: 4, speed: 5, size: 0.3 }); },
    hit: (v, t, c) => { v.ring(c.at, c.color, { to: 1.1 * c.big, life: 0.28, vertical: true }); splash(v, c, 9, { dir: null }); } },
};
export const fxOf = (name) => FX[name] ?? FX.slash;

// A promoted skill can share the impact palette of a different weapon.
// Draw the footprint of the actual cast, including its rank-scaled reach.
export function castFx(skill) {
  const base = fxOf(skill.fx);
  // Some job skills borrow an effect made for a different shape, e.g.
  // Hammerfall's cone uses the shield dash palette but has no dash width.
  const needsShape = (['zone', 'leap'].includes(skill.kind) && !base.land)
    || (skill.kind === 'line' && ['holy', 'slash'].includes(skill.fx))
    || (skill.kind === 'cone' && skill.fx === 'impact')
    || (skill.kind === 'dash' && skill.fx === 'shadow')
    || (skill.kind === 'aid' && !skill.r && ['smoke', 'frost'].includes(skill.fx));
  if ((!skill.advanced && !needsShape) || skill.fx === 'spring') return base;
  const color = ELEMENTS[skill.element]?.color ?? base.color;
  const spark = base.spark ?? '#ffedba';
  return { color, spark, ground: color,
    cast(v, c) {
      const { kind, range, w, r, aid } = c.s;
      if (kind === 'aid') {
        seal(v, c.at, color, 1.4);
        lift(v, c.a, spark);
        v.ring(flat(c.a), color, { to: aid[0].r ?? 1.6, life: .55, width: .09 });
      } else if (kind === 'line' || kind === 'dash') {
        const height = .55 + .2 * (c.i % 3);
        const end = ahead(c, range, height);
        if (kind === 'dash') v.streak(c.at, c.a, spark, { width: w * .4, life: .36 });
        v.beam(high(c.at, height), end, color, { width: w * .52, life: .24, power: 1.1 });
        v.flare(end, spark, 1.1, .23);
      } else if (kind === 'cone') {
        swing(v, c, color, { life: .25 });
        if (!c.i) swing(v, c, spark, { r: r * .8, life: .33 });
      } else if (kind === 'nova') {
        spin(v, c, spark);
        v.ring(flat(c.a), color, { to: r, life: .42, width: .14 });
      }
    },
    land(v, c) {
      const at = high(c.spot, .07);
      if (!c.i) seal(v, at, color, c.s.r, .48);
      v.beam(high(at, 5), at, spark, { width: .65, life: .21 });
      v.ring(at, color, { to: c.s.r, life: .36, width: .13 });
      v.emit({ at, color: spark, n: 14, speed: 3, up: 2.4, life: .4, size: .055 });
    },
  };
}

/** What an enemy sees of a skill that strikes it. */
export function strikeWith(v, name, source, target, bolts = false) {
  if (bolts) {
    const impact = target.at(.55);
    const start = impact.clone();
    start.x += rnd(-.85, .85);
    start.z += rnd(-.85, .85);
    start.y += 2.6;
    v.beam(start, impact, '#ff6c26', { width: .22, life: .14, power: 1.4 });
    v.beam(start, impact, '#fff4ba', { width: .07, life: .09 });
    v.flare(impact, '#ff9841', .95, .16);
  }
  const fx = fxOf(name);
  if (!fx.hit) return;
  const { dir, at } = contact(v, source, target, name, fx.color);
  fx.hit(v, target, { color: fx.color, spark: fx.spark, dir, big: Math.min(1.8, Math.max(1, target.height / 2)), at });
}
