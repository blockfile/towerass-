/**
 * What it looks like when a skill meets the right effect on an enemy, by the ids of COMBOS in shared/src/effects.js.
 * Written with the words of vfx.js, like the skills in spells.js. Each is a moment of about half a second that tells what
 * happened: the ice bursts, the poison burns.
 *
 *   play(v, c)   c = { a: the enemy, by: the hero, others: the enemies it went on to, nearest first, r, h: how wide and
 *                high the enemy is, at: its middle, foot: where it stands, dir: the way of the blow }
 *   tint         of the body for a moment
 */
import * as THREE from 'three';
import { COMBOS } from '@ascension/shared';

const TAU = Math.PI * 2;
const HOP = 0.075;
const rnd = (a, b) => a + Math.random() * (b - a);
const high = (p, y) => new THREE.Vector3(p.x, y, p.z);
const beside = (p, a, d, y = p.y) => new THREE.Vector3(p.x + Math.sin(a) * d, y, p.z + Math.cos(a) * d);
const flat = (c) => high(c.foot, 0.07);
/** A point moved toward the camera, so that something upright and `d` wide there does not sink into the floor. */
const ahead = (c, p, d) => p.clone().addScaledVector(c.toEye.clone().normalize(), d * 0.75);

/** Lightning from one point to another: a wide pale one, and a thin bright one that outlives it. */
const bolt = (v, from, to, { color = '#5f7cff', core = '#ffe9a4', width = 0.5, life = 0.34, delay = 0 } = {}) => {
  v.beam(from, to, color, { width: width * 1.5, life, power: 1.1, style: 2, delay });
  v.beam(from, to, core, { width: width * 0.8, life: life * 1.25, power: 1.5, style: 2, delay });
};
/** Something runs from the enemy to the others, one after the other. `each(from, to, i)` draws one way. */
const chain = (v, c, each) => {
  let from = c.at.clone();
  c.others.forEach((o, i) => {
    const to = o.at(0.55);
    const start = from;
    v.after(i * HOP, () => each(start, to, o, i));
    from = to;
  });
};
/** The same to all of them at once. */
const star = (c, each) => c.others.forEach((o, i) => each(c.at, o.at(0.55), o, i));
const ringUp = (v, c, color, to, o = {}) => v.ring(ahead(c, c.at, to), color, { to, life: 0.34, vertical: true, width: 0.16, power: 1.7, ...o });
const steam = (v, c, n = 9) => {
  for (let i = 0; i < 3; i++) v.after(i * 0.07, () => v.puff(high(c.at, c.at.y * (0.6 + i * 0.35)), i % 2 ? '#c4d4e6' : '#e8f0f8', { n: n / 3, r: 0.55 + c.r * 0.42, spread: c.r * 0.7, life: 1.15, rise: 1.9 + i * 0.4, opacity: 0.75 }));
};
/** Cuts through the middle, as if by one stroke that goes on past the body. */
const stroke = (v, c, color, { roll = 0.5, size = 1, life = 0.34, delay = 0, width = 0.2 } = {}) => {
  const reach = (1.5 + c.r * 1.4 + c.h * 0.2) * size;
  v.air.add('disc', { at: c.front, reach: 1, color, power: 2.2 * v.gain, life, delay, face: true, roll, step: (o, k) => {
    const open = Math.min(1, k * 7);
    o.s.set(reach * (0.15 + 0.85 * open) * (1 + k * 0.2), 1, width * (1 - k) ** 1.6 + 0.012);
    o.fade = (1 - k) ** 0.6;
  } });
  v.arc(ahead(c, c.front, reach * 0.8), color, { size: reach * 0.72, roll: roll + 1.57, life: life * 0.9, delay, span: 1.05, power: 1.5, turn: 1 });
};
/** Sound made visible: rings that open one after the other. */
const peal = (v, c, color, n = 3, to = 2.2) => {
  for (let i = 0; i < n; i++) v.ring(ahead(c, c.at, to + c.r), color, { from: c.r * 0.5, to: (to + c.r) * (0.6 + 0.2 * i), life: 0.42, width: 0.09, delay: i * 0.07, vertical: true, power: 1.5 });
};
const scatter = (v, c, n, color, o = {}) => v.emit({ at: c.at, n, color, speed: 6, up: 2.4, life: 0.65, size: 0.06, spread: c.r * 0.6, ...o });

export const COMBO_FX = {
  // ================================================================ frozen
  overload: { tint: '#fff6cc', play: (v, c) => {
    bolt(v, beside(c.at, rnd(0, TAU), 1.2, c.h + 5), c.at, { width: 0.6 });
    v.flare(c.at, '#6f88ff', 1.1 + c.r * 0.7, 0.24);
    v.ring(flat(c), '#a8c0ff', { to: c.r + 1.7, life: 0.4, width: 0.14, power: 1.6 });
    for (let i = 0; i < 5; i++) bolt(v, c.at, beside(c.foot, i * 1.26 + rnd(0, 0.5), c.r + rnd(0.7, 1.3), 0.12), { width: 0.26, life: 0.28, delay: i * 0.03 });
    scatter(v, c, 26, '#fff2b0', { size: 0.045, gravity: 2 });
    v.glow(high(c.at, c.at.y + 1), '#c4d4ff', 14);
    chain(v, c, (from, to, o) => { bolt(v, from, to, { width: 0.7, life: 0.46 }); v.flare(to, '#8fa4ff', 1.2 + o.radius * 0.5, 0.2); v.emit({ at: to, n: 14, color: '#fff2b0', speed: 5, up: 1.5, life: 0.4, size: 0.045 }); });
  } },
  shatter: { tint: '#ffffff', play: (v, c) => {
    v.chunks(c.at, '#d8f2ff', { n: 20 + c.r * 9, size: 0.21 + c.r * 0.09, speed: 5.2, up: 4.4, spread: c.r * 0.9, life: 1.15 });
    v.chunks(c.at, '#8fc8ff', { n: 9, size: 0.12, speed: 7, up: 3, spread: c.r * 0.6, life: 0.9, long: 2.6 });
    v.flare(c.at, '#7fc4f4', 1.7 + c.r, 0.2);
    ringUp(v, c, '#f0faff', 1.5 + c.r);
    v.ring(flat(c), '#bfeaff', { to: COMBOS.shatter.burst.r, life: 0.42, width: 0.12 });
    v.puff(c.at, '#cfe6f6', { n: 6, r: 0.6 + c.r * 0.3, spread: c.r, life: 0.8, rise: 0.3, opacity: 0.5 });
    scatter(v, c, 34, '#e4f8ff', { speed: 8, size: 0.05, life: 0.8 });
    star(c, (from, to) => { v.beam(from, to, '#dff6ff', { width: 0.2, life: 0.24, power: 1.8, grow: 0.35 }); v.after(0.07, () => v.chunks(to, '#d8f2ff', { n: 4, size: 0.11, speed: 2.4, up: 2.4, life: 0.7 })); });
  } },
  thaw: { tint: '#ffb07a', play: (v, c) => {
    v.blaze(c.foot, { n: 6, reach: c.r * 1.1, tall: 0.9 + c.h * 0.3, life: 0.42 });
    v.emit({ at: c.a.at(0.8), n: 40, color: '#8fd0ff', power: 1.4, speed: 2.4, up: 1.4, gravity: 10, life: 0.8, size: 0.07, spread: c.r });
    v.ring(flat(c), '#8fd0ff', { from: c.r * 0.6, to: c.r * 1.7 + 0.6, life: 0.6, width: 0.12 });
    v.chunks(c.a.at(0.4), '#bfe4ff', { n: 7, size: 0.12, speed: 1.6, up: 1, spread: c.r, life: 0.7 });
    steam(v, c, 6);
  } },

  // ================================================================ wet
  discharge: { tint: '#fff6cc', play: (v, c) => {
    bolt(v, beside(c.at, rnd(0, TAU), 0.8, c.h + 5.5), c.at, { width: 0.65, life: 0.38 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + rnd(-0.2, 0.2);
      const mid = beside(c.foot, a, c.r * 0.7 + 0.4, 0.1);
      bolt(v, high(c.foot, 0.14), mid, { width: 0.3, life: 0.4, delay: 0.03 });
      bolt(v, mid, beside(c.foot, a + rnd(-0.5, 0.5), c.r * 1.3 + rnd(1, 1.7), 0.1), { width: 0.22, life: 0.42, delay: 0.07 });
    }
    v.ring(flat(c), '#8fc4ff', { to: c.r + 2, life: 0.5, width: 0.1 });
    v.emit({ at: high(c.foot, 0.2), n: 40, color: '#a8dcff', power: 1.6, speed: 3.4, up: 5, gravity: 10, life: 0.8, size: 0.065, spread: c.r });
    v.flare(c.at, '#6f98ff', 1.1 + c.r * 0.7, 0.26);
    v.glow(high(c.at, c.at.y + 1), '#c4d4ff', 16);
  } },
  flashFreeze: { tint: '#cdf0ff', play: (v, c) => {
    v.ring(flat(c), '#cdf0ff', { from: c.r + 2.2, to: c.r * 0.8, life: 0.24, width: 0.12, power: 1.8 });
    v.emit({ at: c.at, n: 26, color: '#a8dcff', speed: 5, up: 0, gravity: 0, life: 0.28, size: 0.05, spread: c.r * 2, inward: true });
    v.after(0.07, () => {
      v.spikes(c.foot, '#d8f4ff', { n: 11, radius: c.r * 1.25 + 0.3, height: 0.7 + c.h * 0.42, life: 0.95 });
      v.spikes(c.foot, '#8fc8ff', { n: 8, radius: c.r * 1.7 + 0.4, height: 0.5 + c.h * 0.2, life: 0.8 });
      v.flare(c.at, '#8fd4f4', 1.6 + c.r, 0.2);
      ringUp(v, c, '#f0fbff', 1.2 + c.r, { life: 0.3 });
      scatter(v, c, 22, '#e4f8ff', { speed: 3.5, gravity: 3, size: 0.05 });
      v.puff(high(c.foot, 0.2), '#cfe8f8', { n: 5, r: 0.7, spread: c.r + 0.3, life: 0.9, rise: 0.15, opacity: 0.45 });
    });
  } },
  prism: { tint: '#ffffff', play: (v, c) => {
    const colors = ['#ff3d5c', '#ff962e', '#f2e63a', '#3fe070', '#3aa8ff', '#9a5cff'];
    const top = beside(c.at, 3.9, 2.2, c.h + 6);
    v.beam(top, c.at, '#fffdf4', { width: 0.3, life: 0.5, power: 1.4 });
    v.flare(c.at, '#fff0dc', 1.3 + c.r * 0.8, 0.2);
    const base = c.others.length ? null : Math.atan2(c.dir.x, c.dir.z);
    colors.forEach((color, i) => {
      const to = c.others.length ? c.others[i % c.others.length].at(0.55) : beside(c.at, base + (i - 2.5) * 0.24, 4.2, 0.4);
      const off = beside(to, i * 1.05, c.others.length ? 0.35 : 0);
      v.beam(c.at, off, color, { width: 0.3, life: 0.85, power: 1.3, delay: 0.05 + i * 0.018, grow: 0.22 });
      v.after(0.13, () => v.emit({ at: off, n: 6, color, speed: 3, up: 1.6, life: 0.6, size: 0.055 }));
    });
    for (let i = 0; i < 6; i++) v.chunks(c.at, colors[i], { n: 2, size: 0.1, speed: 3.4, up: 3, life: 0.8 });
    v.emit({ at: c.at, n: 20, color: '#a8dcff', speed: 3, up: 2, gravity: 9, life: 0.7, size: 0.06, spread: c.r });
  } },

  // ================================================================ burn
  explosion: { tint: '#d8ff8a', play: (v, c) => {
    const { r } = COMBOS.explosion.burst;
    v.flare(c.at, '#b8e05a', 2.4 + c.r, 0.3);
    v.ring(flat(c), '#c4f07a', { to: r, life: 0.44, width: 0.2, power: 1.8 });
    v.ring(flat(c), '#ffb45c', { to: r * 0.72, life: 0.4, width: 0.14, delay: 0.06 });
    v.blaze(c.foot, { n: 15, reach: r * 0.62 + c.r * 0.3, tall: 2 + c.h * 0.4, life: 0.7, colors: ['#ff7a22', '#9ad83a'] });
    v.puff(high(c.at, c.at.y + 0.4), '#3f5a2a', { n: 9, r: 0.9 + c.r * 0.35, spread: r * 0.35, life: 1.2, rise: 1.8, opacity: 0.6 });
    v.emit({ at: c.at, n: 50, color: '#ffa03c', speed: 8, up: 4, gravity: 5, life: 0.8, size: 0.085 });
    v.emit({ at: c.at, n: 26, color: '#a8f05a', speed: 6.5, up: 5, gravity: 7, life: 0.9, size: 0.075 });
    v.crack(c.foot, r * 0.7, { life: 1.8 });
    v.glow(high(c.at, 1.8), '#d8ff7a', 18);
  } },
  wildfire: { tint: '#ffc48a', play: (v, c) => {
    const { spread } = COMBOS.wildfire;
    for (let i = 0; i < 3; i++) v.ring(flat(c), i % 2 ? '#8ff0dc' : '#ffb06a', { to: spread * (0.7 + i * 0.15), life: 0.6, width: 0.09, delay: i * 0.09, power: 1.5 });
    // More than one burning at a time must not hide the floor.
    const ways = Math.round(8 * Math.min(1, v.thrift));
    for (let i = 0; i < ways; i++) {
      const a = (i / ways) * TAU;
      for (let j = 1; j < 4; j++) v.after((j - 1) * 0.1, () => v.blaze(beside(c.foot, a + j * 0.4, c.r * 0.6 + (spread * j) / 3.6, 0), { n: 1, reach: 0, tall: 1.9 - j * 0.25, life: 0.34 }));
    }
    v.chime(c.at, '#8ff0dc', { n: 5, speed: 3.4, up: 1.6, size: 0.3 });
    v.flare(c.at, '#ff9a4a', 1.7 + c.r, 0.28);
    star(c, (from, to, o) => { v.wisp(from, to, '#ff9a3c', { life: 0.3, size: 0.2, arc: 1.4, trail: 0.07 }); v.after(0.29, () => v.blaze(o.object.position, { n: 5, reach: o.radius, tall: 1.4, life: 0.5 })); });
  } },
  steam: { tint: '#e8f0f8', play: (v, c) => {
    steam(v, c, 21);
    v.puff(high(c.foot, 0.3), '#dfe8f2', { n: 8, r: 0.8, spread: c.r + 0.7, life: 1.3, rise: 0.6, opacity: 0.6 });
    v.ring(flat(c), '#dff0ff', { to: c.r + 1.7, life: 0.6, width: 0.16, power: 1 });
    v.emit({ at: c.at, n: 26, color: '#ffb06a', power: 1.4, speed: 4, up: 3.4, gravity: 3, life: 0.5, size: 0.04 });
    v.emit({ at: c.at, n: 22, color: '#f0f8ff', power: 1.1, speed: 2.5, up: 4, gravity: -1, drag: 2, life: 1, size: 0.05, spread: c.r });
  } },

  // ================================================================ poison, shocked
  combustion: { tint: '#c8ff8a', play: (v, c) => {
    // The poison goes up like spirit: a high green flame, white at its heart.
    v.blaze(c.foot, { n: 12, reach: c.r * 1.05 + 0.15, tall: 2.5 + c.h * 0.8, life: 0.95, colors: ['#54c82e', '#9af04a'] });
    v.after(0.12, () => v.blaze(c.foot, { n: 5, reach: c.r * 0.7, tall: 1.6 + c.h * 0.5, life: 0.7, colors: ['#ff8a2a', '#c8e84a'] }));
    v.pillar(c.foot, '#8ff05a', { radius: c.r + 0.7, height: 4.5 + c.h, life: 0.8, power: 0.5 });
    v.ring(flat(c), '#a8f06a', { to: c.r + 1.5, life: 0.4, width: 0.16 });
    v.emit({ at: c.a.at(0.3), n: 48, color: '#a8f05a', speed: 1.8, up: 6.5, gravity: -1, drag: 1.4, life: 1.1, size: 0.07, spread: c.r });
    v.puff(high(c.at, c.h + 1.2), '#2f4a26', { n: 5, r: 0.7, spread: 0.5, life: 1.2, rise: 1.6, opacity: 0.55 });
    v.glow(high(c.at, 2), '#a8ff6a', 18);
  } },
  thunderclap: { tint: '#fff6cc', play: (v, c) => {
    v.flare(c.at, '#ffdc8a', 1.7 + c.r, 0.2);
    for (const [i, to] of [2, 2.8].entries()) ringUp(v, c, i ? '#6f8cff' : '#ffe9a4', to + c.r, { delay: i * 0.05, life: 0.34, width: 0.12, power: 1.3 });
    v.ring(flat(c), '#b4c0ff', { to: c.r + 2.4, life: 0.4, width: 0.12, power: 1.4 });
    v.crack(c.foot, c.r + 1.2);
    v.rubble(c.foot, 12, c.r + 0.8);
    for (let i = 0; i < 6; i++) bolt(v, c.at, beside(c.at, i * 1.05 + rnd(0, 0.5), c.r + rnd(1.1, 1.9), rnd(0.3, c.h + 0.5)), { width: 0.24, life: 0.24 });
    chain(v, c, (from, to, o) => { bolt(v, from, to, { width: 0.8, life: 0.4 }); v.flare(to, '#ffdc8a', 1.2 + o.radius * 0.5, 0.2); v.ring(high(to, 0.07), '#b4c0ff', { to: 1.5, life: 0.3, width: 0.1 }); });
  } },
  cascade: { tint: '#ecc4ff', play: (v, c) => {
    v.flare(c.at, '#b06af0', 1.6 + c.r, 0.28);
    for (let i = 0; i < 3; i++) v.sweep(high(c.at, c.at.y + (i - 1) * 0.35), i % 2 ? '#f0d06a' : '#b85cf0', { yaw: i * 2.1, r: c.r + 1.1 + i * 0.25, arc: TAU, life: 0.42, delay: i * 0.05, power: 1.5 });
    scatter(v, c, 24, '#e0a0ff', { gravity: 0, drag: 3 });
    chain(v, c, (from, to, o) => {
      bolt(v, from, to, { color: '#8a3cf0', core: '#e8a8ff', width: 0.7, life: 0.5 });
      v.wisp(from, to, '#e8b0ff', { life: 0.16, size: 0.2, arc: 0.3, trail: 0.06 });
      v.sweep(to, '#d88cff', { r: o.radius + 0.9, arc: TAU, life: 0.36, power: 1.3 });
      v.emit({ at: to, n: 14, color: '#e0a0ff', speed: 4, gravity: 0, drag: 3, life: 0.5, size: 0.055 });
    });
  } },

  // ================================================================ bleeding
  bloodScent: { tint: '#a884ff', play: (v, c) => {
    v.puff(c.at, '#1c1038', { n: 8, r: 0.6 + c.r * 0.4, spread: c.r * 0.7, life: 0.8, rise: 0.2, opacity: 0.8 });
    v.ring(c.at, '#8a5cf0', { from: 2.2 + c.r, to: c.r * 0.5, life: 0.28, vertical: true, width: 0.12 });
    stroke(v, c, '#c8a4ff', { roll: -0.7 });
    v.emit({ at: c.at, n: 34, color: '#e0284a', power: 1.4, speed: 4.5, up: 2.6, gravity: 5, life: 0.7, size: 0.075, spread: c.r * 0.5 });
    // What was still to flow comes to the one who asked for it.
    if (c.by) for (let i = 0; i < 6; i++) v.after(0.08 + i * 0.045, () => v.wisp(beside(c.at, i * 1.1, c.r * 0.6), c.by.at(0.6), '#ff4a68', { life: 0.4, size: 0.1, arc: 0.6 + (i % 3) * 0.5, trail: 0.04, power: 1.4 }));
  } },
  taint: { tint: '#b8e060', play: (v, c) => {
    v.emit({ at: c.at, n: 28, color: '#8fe04a', speed: 5, up: 0.3, gravity: 0, life: 0.26, size: 0.06, spread: c.r * 2.2, inward: true });
    v.after(0.12, () => {
      ringUp(v, c, '#b4f06a', 1.5 + c.r);
      v.emit({ at: c.at, n: 34, color: '#9be84a', power: 1.4, speed: 5, up: 4, gravity: 9, life: 0.8, size: 0.09, spread: c.r * 0.5 });
      v.emit({ at: c.at, n: 22, color: '#d8284a', power: 1.2, speed: 4.4, up: 3.4, gravity: 9, life: 0.8, size: 0.075, spread: c.r * 0.5 });
      v.puff(c.at, '#57803a', { n: 6, r: 0.6 + c.r * 0.3, spread: c.r * 0.6, life: 0.9, rise: 0.5, opacity: 0.6 });
      v.ground.add('venom', { at: c.foot, reach: c.r + 0.9, color: '#8fd85a', power: 0.9, life: 1.3, step: (o, k) => (o.fade = Math.min(1, k * 6) * (1 - k)) });
    });
  } },

  // ================================================================ stunned
  cleanCut: { tint: '#ffffff', play: (v, c) => {
    stroke(v, c, '#fffaf0', { roll: 0.55, size: 1.35, life: 0.44, width: 0.26 });
    v.flare(c.front, '#ffe6c0', 1.1 + c.r * 0.6, 0.16);
    v.after(0.06, () => { v.emit({ at: c.front, n: 30, color: '#fff0c8', dir: new THREE.Vector3(0.75, 0.5, 0.1), speed: 7, up: 1, life: 0.55, size: 0.05 }); v.emit({ at: c.front, n: 20, color: '#fff0c8', dir: new THREE.Vector3(-0.75, -0.2, 0.1), speed: 6, up: 1, life: 0.5, size: 0.05 }); });
    v.chunks(c.a.at(1.1), '#ffe9a0', { n: 6, size: 0.1, speed: 3.2, up: 3, life: 0.8, long: 1 });
  } },
  rudeAwakening: { tint: '#c4ffee', play: (v, c) => {
    peal(v, c, '#8ff5dc', 4, 2.6);
    v.flare(c.a.at(0.9), '#7fe8d0', 1.4 + c.r * 0.6, 0.2);
    v.chime(c.a.at(0.9), '#a4f8e4', { n: 7, speed: 4.6, up: 2, size: 0.34, life: 0.9 });
    v.chunks(c.a.at(1.1), '#ffe9a0', { n: 9, size: 0.12, speed: 4.6, up: 3.6, life: 0.95, long: 1 });
    for (let i = 0; i < 8; i++) { const a = i * 0.785; v.beam(beside(c.at, a, c.r + 0.5), beside(c.at, a, c.r + 1.7), '#d8fff4', { width: 0.12, life: 0.26, power: 1.5, grow: 0.5 }); }
  } },

  // ================================================================ rooted
  pyre: { tint: '#ffb47a', play: (v, c) => {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; v.after((i % 6) * 0.02, () => v.blaze(beside(c.foot, a, c.r + 0.3, 0), { n: 1, reach: 0, tall: 2.1 + c.h * 0.5, life: 0.8 })); }
    v.after(0.12, () => v.blaze(c.foot, { n: 6, reach: c.r * 0.8, tall: 2.6 + c.h * 0.6, life: 0.8 }));
    v.chunks(high(c.foot, 0.5), '#5a3a1e', { n: 10, size: 0.13, speed: 2.4, up: 4, spread: c.r, life: 1, long: 2.4 });
    v.ring(flat(c), '#ffd0a4', { to: c.r + 1.6, life: 0.4, width: 0.15 });
    v.emit({ at: high(c.foot, 0.4), n: 44, color: '#ffa040', speed: 1.8, up: 5, gravity: -0.8, drag: 1.2, life: 1.2, size: 0.06, spread: c.r + 0.3 });
    v.puff(high(c.at, c.h + 1), '#2a2028', { n: 5, r: 0.8, spread: 0.6, life: 1.3, rise: 1.5, opacity: 0.5 });
    v.glow(high(c.at, 1.8), '#ff9a4a', 18);
  } },
  crush: { tint: '#ffe0b8', play: (v, c) => {
    v.beam(high(c.foot, c.h + 4.5), high(c.foot, c.h * 0.8), '#ffe4c0', { width: 0.45 + c.r * 0.4, life: 0.2, power: 1, grow: 0.5 });
    v.after(0.05, () => {
      v.flare(c.at, '#f0b46a', 1.5 + c.r * 0.7, 0.18);
      v.ring(flat(c), '#f0dcc0', { to: c.r + 2.1, life: 0.4, width: 0.14, power: 1.4 });
      v.crack(c.foot, c.r + 1.6, { life: 2.4 });
      v.rubble(c.foot, 20, c.r + 1.2);
      v.chunks(high(c.foot, 0.4), '#8a6238', { n: 12, size: 0.14, speed: 4.4, up: 4.2, spread: c.r, life: 1, long: 2.8 });
      v.puff(high(c.foot, 0.2), '#a3937f', { n: 8, r: 0.8, spread: c.r + 0.8, life: 0.9, rise: 0.4, opacity: 0.5 });
    });
  } },

  // ================================================================ blinded
  blindside: { tint: '#ffffff', play: (v, c) => {
    stroke(v, { ...c, front: c.a.at(0.85).add(c.toEye) }, '#f4f6ff', { roll: -0.35, size: 1.15, life: 0.4, width: 0.22 });
    // The dark falls apart to both sides of the cut.
    for (const s of [-1, 1]) v.after(0.05, () => { for (let i = 0; i < 4; i++) v.air.add('puff', { at: c.a.at(0.85), reach: 0.7 + c.r * 0.3, color: '#241c44', life: rnd(0.5, 0.75), face: true, roll: rnd(0, TAU), step: (o, k, dt) => { o.p.x += s * (2.6 + i * 0.6) * dt * (1 - k); o.p.y += s * -0.6 * dt; o.fade = 0.85 * (1 - k); } }); });
    v.emit({ at: c.front, n: 26, color: '#dfe6ff', speed: 6.5, up: 1.6, life: 0.5, size: 0.05 });
  } },
  fromTheDark: { tint: '#c4a4ff', play: (v, c) => {
    v.puff(c.at, '#170e30', { n: 10, r: 0.8 + c.r * 0.4, spread: c.r * 0.8, life: 0.7, rise: 0.1, opacity: 0.9 });
    // Three claws close on it out of the dark.
    for (const i of [-1, 0, 1]) stroke(v, { ...c, front: c.front.clone().add(new THREE.Vector3(i * 0.32 * (0.8 + c.r * 0.4), 0, 0)) }, i ? '#a070ff' : '#e0ccff', { roll: 1.1 + i * 0.1, size: 0.85, delay: 0.09 + (i + 1) * 0.035, life: 0.5, width: 0.22 });
    v.after(0.1, () => { v.emit({ at: c.at, n: 34, color: '#a07aff', speed: 6, up: 1, gravity: -0.4, drag: 2.6, life: 0.8, size: 0.07 }); v.flare(c.at, '#b08aff', 1.8 + c.r * 0.7, 0.2); });
  } },

  // ================================================================ silenced
  unravel: { tint: '#f0b4ff', play: (v, c) => {
    v.chunks(c.a.at(0.7), '#7fe8d0', { n: 11, size: 0.12, speed: 4.2, up: 3.6, spread: c.r * 0.7, life: 0.95, long: 1.2 });
    // Its own magic runs out of it in ribbons.
    for (let i = 0; i < 5; i++) {
      const a0 = (i / 5) * TAU;
      const mid = c.at.clone();
      v.gems.add({ at: c.at, color: i % 2 ? '#e07af0' : '#f4c8ff', power: 1.5, size: 0.13, life: 0.75, step: (o, k, dt) => {
        const a = a0 + k * 5;
        const d = c.r * 0.5 + k * 2.3;
        o.p.set(mid.x + Math.sin(a) * d, mid.y + k * 1.7, mid.z + Math.cos(a) * d);
        o.s.setScalar(0.13 * (1 - k * 0.7));
        v.emit({ at: o.p, n: dt * 110, color: i % 2 ? '#e07af0' : '#c88cff', speed: 0.2, up: 0, gravity: 0, life: 0.5, size: 0.06, spread: 0.03 });
      } });
    }
    v.flare(c.at, '#c86af0', 1.5 + c.r, 0.28);
    ringUp(v, c, '#e09af8', 1.7 + c.r, { width: 0.1 });
  } },
  silentKill: { tint: '#6a4ab0', play: (v, c) => {
    // No sound and hardly any light: everything draws in, then one thin line.
    v.air.add('puff', { at: c.at, reach: 1.6 + c.r, color: '#0c0718', life: 0.55, face: true, step: (o, k) => { o.s.setScalar((1.9 + c.r) * (1.25 - 0.6 * k)); o.fade = Math.min(1, k * 7) * (1 - k ** 3); } });
    v.ring(c.at, '#7f66e0', { from: 2.3 + c.r, to: 0.2, life: 0.22, vertical: true, width: 0.05, power: 1.2 });
    stroke(v, c, '#efe8ff', { roll: 0.12, size: 1.2, delay: 0.17, life: 0.5, width: 0.09 });
    v.after(0.22, () => { v.emit({ at: c.front, n: 16, color: '#e0284a', power: 1.2, speed: 3.4, up: 1.6, gravity: 7, life: 0.6, size: 0.06 }); v.chunks(c.a.at(0.7), '#4f9a8c', { n: 7, size: 0.1, speed: 1.4, up: 1.2, spread: c.r * 0.6, life: 0.8, long: 1.2 }); });
  } },

  // ================================================================ cursed
  exorcism: { tint: '#fff4d0', play: (v, c) => {
    v.pillar(c.foot, '#fff0c4', { radius: c.r * 0.8 + 0.6, height: 9, life: 0.85, power: 0.45 });
    v.ground.add('seal', { at: c.foot, reach: c.r + 1.5, color: '#ffe0a0', power: 0.9 * v.gain, life: 0.9, step: (o, k) => (o.fade = Math.min(1, k * 8) * (1 - k)) });
    v.ring(flat(c), '#ffe0a0', { to: c.r + 2, life: 0.5, width: 0.08, power: 1.2 });
    v.flare(c.at, '#ffc86a', 1 + c.r * 0.5, 0.26);
    // The curse is driven out upwards.
    for (let i = 0; i < 7; i++) v.after(i * 0.03, () => v.puff(beside(c.at, i * 0.9, c.r * 0.6, c.at.y), '#3a1c70', { n: 1, r: 0.5, spread: 0.1, life: 0.9, rise: 4.6, opacity: 0.85 }));
    v.emit({ at: c.at, n: 24, color: '#a45cff', speed: 3, up: 5, gravity: -1, life: 0.8, size: 0.07 });
    v.emit({ at: high(c.foot, 0.3), n: 34, color: '#fff0c0', speed: 1.4, up: 5, gravity: -1.5, life: 1, size: 0.05, spread: c.r });
  } },
  graveChill: { tint: '#a8b4ff', play: (v, c) => {
    v.puff(high(c.foot, 0.3), '#241c50', { n: 8, r: 0.9, spread: c.r + 0.5, life: 1, rise: 0.4, opacity: 0.7 });
    v.ring(flat(c), '#a4a0ff', { from: c.r + 2.6, to: c.r * 0.7, life: 0.3, width: 0.1, power: 1.6 });
    // Fingers of ice come out of the ground and close.
    v.after(0.1, () => {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const tall = (0.9 + c.h * 0.7) * rnd(0.8, 1.15);
        v.spears.add({ at: beside(c.foot, a, c.r * 1.25 + 0.4, 0), color: i % 2 ? '#c4d0ff' : '#9a8cf0', power: 1.05, life: 0.95, step: (o, k) => {
          const grown = k < 0.16 ? k / 0.16 : 1 - Math.max(0, (k - 0.62) / 0.38);
          const lean = -0.55 * Math.min(1, k * 4);
          o.q.setFromEuler(new THREE.Euler(Math.cos(a) * lean, 0, -Math.sin(a) * lean));
          o.s.set(tall * 0.24 * Math.max(0.05, grown), tall * Math.max(0.01, grown), tall * 0.24 * Math.max(0.05, grown));
        } });
      }
      v.flare(c.at, '#8a94f0', 1.5 + c.r, 0.24);
      scatter(v, c, 26, '#d0d8ff', { speed: 3.4, up: 3, gravity: 2 });
    });
  } },

  // ================================================================ frightened
  cutDown: { tint: '#ffffff', play: (v, c) => {
    const from = c.at.clone().addScaledVector(c.dir, -2.2 - c.r);
    const to = c.at.clone().addScaledVector(c.dir, 2.4 + c.r);
    v.beam(from, to, '#fff4e4', { width: 0.42, life: 0.36, power: 1.9, grow: 0.25 });
    stroke(v, c, '#fff0e0', { roll: 1.2, size: 1.2, life: 0.4, width: 0.24, delay: 0.03 });
    v.emit({ at: c.at, n: 36, color: '#ffd8b0', dir: c.dir, speed: 7.5, up: 2.4, life: 0.65, size: 0.06 });
    v.puff(c.a.at(1.1), '#cfc8f0', { n: 4, r: 0.5, spread: 0.3, life: 0.6, rise: 1.6, opacity: 0.5 });
  } },
  reckoning: { tint: '#fff4d0', play: (v, c) => {
    // Light from every side at once: the shadow it hid in is gone.
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; v.beam(beside(c.at, a, 4.4 + c.r, 4.2), c.at, '#ffdf94', { width: 0.24, life: 0.5, power: 1, delay: i * 0.022, grow: 0.3 }); }
    v.after(0.12, () => {
      v.flare(c.at, '#ffe09a', 1.6 + c.r, 0.3);
      v.pillar(c.foot, '#ffeec0', { radius: c.r + 0.8, height: 8, life: 0.6, power: 0.7 });
      v.ring(flat(c), '#fff2cc', { to: c.r + 2.3, life: 0.5, width: 0.12, power: 1.3 });
      v.emit({ at: c.at, n: 40, color: '#ffeec0', speed: 6.5, up: 2.4, gravity: 0.6, life: 0.8, size: 0.055 });
      v.puff(c.a.at(1.2), '#cfc8f0', { n: 4, r: 0.5, spread: 0.4, life: 0.6, rise: 2.4, opacity: 0.45 });
    });
  } },
  panic: { tint: '#dcd4ff', play: (v, c) => {
    const { spread } = COMBOS.panic;
    peal(v, c, '#d8ccff', 3, 2.4);
    for (let i = 0; i < 2; i++) v.ring(flat(c), '#b8a8ff', { to: spread, life: 0.7, width: 0.07, delay: i * 0.12, power: 1.4 });
    v.chime(c.at, '#8ff5dc', { n: 5, speed: 4, up: 1.4, size: 0.3 });
    star(c, (from, to) => { v.wisp(high(from, c.h + 0.6), to, '#dcd4ff', { life: 0.34, size: 0.24, arc: 1.3, trail: 0.075, power: 1.4 }); });
    v.emit({ at: c.a.at(0.9), n: 26, color: '#e4dcff', speed: 5, up: 2, gravity: 1, life: 0.7, size: 0.055 });
  } },
};
