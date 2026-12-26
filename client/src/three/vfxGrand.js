/**
 * What levels 5 and 10 add to the look of a skill, on top of spells.js: more of it, brighter, and it lasts. Written per
 * kind of skill, in the skill's own colours, so every skill grows. Nothing here reaches further than the skill does.
 *
 *   richness(level)      0, 1 from level 5, 2 at level 10
 *   GRAND[kind](v, c)    beside cast() (or land() for what falls or leaps); c as in spells.js, with c.rich
 */
import * as THREE from 'three';
import { forward } from '@ascension/shared';

const TAU = Math.PI * 2;
export const richness = (level = 1) => (level >= 10 ? 2 : level >= 5 ? 1 : 0);

const point = (p, a, d, y = 0) => ({ x: p.x + Math.sin(a) * d, y, z: p.z + Math.cos(a) * d });
/** Signs that burn on in the ground for a while. */
const seal = (v, at, color, reach, life, power = 0.7) => v.ground.add('seal', { at, reach, color, power: power * v.gain, life, step: (o, k) => (o.fade = Math.min(1, k * 8) * (1 - k) ** 1.2) });
/** Low pillars of light along the rim. */
const crown = (v, at, color, reach, n, { height = 1.9, life = 0.6, delay = 0 } = {}) => {
  for (let i = 0; i < n; i++) v.pillar(point(at, (i / n) * TAU, Math.max(0.2, reach - 0.18)), color, { radius: 0.2, height, life, delay: delay + (i % 4) * 0.03, power: 0.8 });
};
const embers = (v, at, color, reach, n) => v.emit({ at: { x: at.x, y: 0.25, z: at.z }, n, color, speed: 0.7, up: 2.4, gravity: -0.5, drag: 1.2, life: 1.3, size: 0.05, spread: reach * 0.8 });

/** Where the skill works in a circle. */
function circle(v, c, at, r) {
  // A field has a bright floor of its own.
  seal(v, at, c.ground, r, 0.7 + c.rich * 0.45, c.s.kind === 'field' ? 0.4 : 0.7);
  embers(v, at, c.spark, r, 10 + c.rich * 12);
  if (c.rich < 2) return;
  crown(v, at, c.color, r, Math.min(16, Math.round(r * 2.6)));
  v.ring({ x: at.x, y: 0.09, z: at.z }, c.color, { from: r, to: r * 0.35, life: 0.7, width: 0.05, delay: 0.16, power: 1.2 });
}
/** Where it works along a line: its edges show exactly how wide. */
function lane(v, c, len, w) {
  const [fx, fz] = forward(c.yaw);
  const along = (d, off, y) => new THREE.Vector3(c.at.x + fx * d + fz * off, y, c.at.z + fz * d - fx * off);
  for (const s of [-1, 1]) v.beam(along(0.4, (s * w) / 2, 0.09), along(len, (s * w) / 2, 0.09), c.color, { width: 0.1, life: 0.5 + c.rich * 0.3, power: 1.1, grow: 0.25 });
  for (let d = 1; d < len; d += c.rich > 1 ? 1.3 : 2.2) v.emit({ at: along(d, 0, 0.4), n: 4, color: c.spark, speed: 1.6, up: 2.6, gravity: 1, life: 0.9, size: 0.05, spread: w * 0.4 });
  if (c.rich > 1) v.after(0.12, () => v.beam(along(0.4, 0, 0.1), along(len, 0, 0.1), c.spark, { width: w * 0.42, life: 0.9, power: 0.5 }));
}

export const GRAND = {
  cone(v, c) {
    const { r, arc } = c.s;
    const p = c.a.object.position;
    const turn = c.i % 2 ? -1 : 1;
    v.sweep({ x: p.x, y: 0.72, z: p.z }, c.spark, { yaw: c.yaw, r: r * 0.74, arc: arc * 0.92, turn, life: 0.34, delay: 0.04, power: 1.1 });
    for (let i = 0; i < 3 + c.rich * 2; i++) {
      const a = c.yaw + (i / (2 + c.rich * 2) - 0.5) * arc * 0.9;
      v.emit({ at: point(p, a, r * 0.9, 0.85), n: 2.5, color: c.spark, dir: { x: Math.sin(a), y: 0.2, z: Math.cos(a) }, speed: 1.6, up: 1, life: 0.55, size: 0.045 });
    }
    if (c.rich < 2) return;
    v.sweep({ x: p.x, y: 0.98, z: p.z }, c.color, { yaw: c.yaw, r, arc, turn: -turn, life: 0.42, delay: 0.09, power: 0.9 });
    v.sweep({ x: p.x, y: 0.09, z: p.z }, c.ground, { yaw: c.yaw, r, arc, turn, life: 0.6, power: 0.7 });
  },
  nova: (v, c) => !c.i && circle(v, c, c.a.object.position, c.s.r),
  zone: (v, c) => !c.i && circle(v, c, c.spot, c.s.r),
  leap: (v, c) => circle(v, c, c.spot, c.s.r),
  field: (v, c) => circle(v, c, c.spot, c.s.r),
  line: (v, c) => lane(v, c, c.s.range, c.s.w),
  // A dash also strikes what stands right at its end.
  dash: (v, c) => lane(v, c, c.s.range + 0.8, c.s.w),
  blink(v, c) {
    v.puff({ x: c.at.x, y: 0.8, z: c.at.z }, '#3a2a66', { n: 4 + c.rich * 2, r: 0.7, spread: 0.4, life: 1 });
    v.ring(c.a.at(0.5), c.color, { from: 1.9, to: 0.4, life: 0.3, vertical: true, width: 0.1 });
    if (c.rich > 1) v.streak(c.at, c.a, c.spark, { width: 0.5, life: 0.6, power: 1 });
  },
  shot(v, c) {
    const [fx, fz] = forward(c.yaw);
    const muzzle = { x: c.at.x + fx * 0.7, y: 1, z: c.at.z + fz * 0.7 };
    v.ring(muzzle, c.color, { to: 0.8 + c.rich * 0.35, life: 0.28, vertical: true, width: 0.12 });
    v.emit({ at: muzzle, n: 7 * c.rich, color: c.spark, dir: { x: fx, y: 0.1, z: fz }, speed: 4, up: 0.8, life: 0.4, size: 0.045 });
    if (c.rich > 1) seal(v, c.a.object.position, c.ground, 1.3, 0.6);
  },
  aid(v, c) {
    const p = c.a.object.position;
    const r = c.s.r ?? 1.5;
    seal(v, p, c.color, Math.min(r, 2.6), 0.8 + c.rich * 0.4, 0.8);
    embers(v, p, c.spark, 1, 12 * c.rich);
    if (c.rich < 2) return;
    for (let i = 0; i < 3; i++) v.ring({ x: p.x, y: 0.25 + i * 0.65, z: p.z }, c.color, { from: 1.25, to: 0.7, life: 0.55, width: 0.09, delay: i * 0.09, power: 1.2 });
    crown(v, p, c.color, 1.5, 6, { height: 2.6 });
  },
  song(v, c) {
    v.chime(c.a.at(0.8), c.color, { n: 4 * c.rich, speed: 3.4, up: 1.8, size: 0.32, life: 1.2 });
    seal(v, c.a.object.position, c.ground, 2.2, 0.9);
  },
};
