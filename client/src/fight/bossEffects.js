import * as THREE from 'three';
import { ENEMIES, forward, pathOffset, shotYaw } from '@ascension/shared';
import { strikeEffect } from './threshold.js';
import { facets } from '../three/vfx.js';
import { ATTACK_STYLE } from './attackStyle.js';

const TAU = Math.PI * 2;
const clamp = t => Math.min(1, Math.max(0, t));
const temp = new THREE.Object3D();
const tint = new THREE.Color();
const point = new THREE.Vector3();

// Sample the attack's actual path in world space. The same points drive
// the gathering energy and the release. Never draw a bridge across a fork.
export function traceStrike(s, spacing, visit) {
  if (s.len) {
    const [fx, fz] = forward(s.yaw);
    const n = Math.ceil(s.len / spacing);
    for (let i = 1; i <= n; i++) {
      const t = i / n, d = t * s.len;
      const side = pathOffset(s.k, s.bend, t);
      const x = s.x + fx * d, z = s.z + fz * d;
      visit(x + fz * side, z - fx * side, t, s.yaw);
      if (s.k === 'fork' && side > .1) visit(x - fz * side, z + fx * side, t, s.yaw);
    }
    return;
  }
  const arc = (x, z, r, yaw = 0, span = TAU) => {
    const n = Math.max(6, Math.ceil(span * r / spacing));
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n;
      const a = yaw + span * (t - .5);
      visit(x + Math.sin(a) * r, z + Math.cos(a) * r, t, a);
    }
  };
  if (s.k === 'safe') for (const [x, z, r] of s.spots) arc(x, z, r + .36);
  else if (s.k === 'cone') arc(s.x, s.z, s.r * .83, s.yaw, s.arc);
  else if (s.k === 'donut') arc(s.x, s.z, s.r0 + .5);
  else arc(s.x, s.z, s.k === 'ring' ? s.r : s.r * .76);
}

// One batch per solid silhouette, reused across warnings, wave fronts and
// projectile windups. All positions come from the fight clock, even on rejoin.
export class BossEffects {
  constructor(root) {
    const make = geometry => {
      const mesh = new THREE.InstancedMesh(facets(geometry), new THREE.MeshBasicMaterial({
        vertexColors: true, toneMapped: false, side: THREE.DoubleSide,
      }), 640);
      mesh.frustumCulled = false;
      mesh.setColorAt(0, tint);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      root.add(mesh);
      return mesh;
    };
    this.needle = make(new THREE.OctahedronGeometry(1));
    this.stone = make(new THREE.IcosahedronGeometry(1));
    this.blade = make(new THREE.ConeGeometry(1, 2, 5));
    this.meshes = [this.needle, this.stone, this.blade];
  }

  put(mesh, color, x, y, z, w, h, d, yaw, lean = 0, roll = 0) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    temp.rotation.set(lean, yaw, roll, 'YXZ');
    temp.updateMatrix();
    mesh.setMatrixAt(mesh.count, temp.matrix);
    mesh.setColorAt(mesh.count++, tint.set(color).multiplyScalar(1.18));
  }

  windup(m, style, progress) {
    const { foe, volley: v } = m;
    if (!foe) return;
    const r = foe.radius + .18 + progress * .34;
    for (let i = 0; i < v.n; i++) {
      const a = shotYaw(m.aim ?? (foe.rawYaw + m.turn), v, i);
      const x = foe.x + Math.sin(a) * r, z = foe.z + Math.cos(a) * r;
      const w = v.r * (.25 + progress * .55);
      this.put(this.needle, style.light, x, .85, z, w, w * 2.7, w, a, Math.PI / 2);
      this.put(this.blade, style.color, x, .08, z, w, .45, .04, a, Math.PI / 2);
    }
  }

  // A thrust extends from the weapon hand. A cleave pivots across the
  // committed arc. During anticipation the steel stays close to the boss.
  weapon(m, style, release, age) {
    const { s } = m;
    const race = ENEMIES[m.foe?.view?.enemyId]?.race;
    const swing = s.k === 'cone';
    const stroke = release * release;
    const yaw = s.yaw + (swing ? s.arc * (stroke - .5) * (m.turn < 0 ? -1 : 1) : 0);
    const [fx, fz] = forward(yaw);
    const r = swing ? s.r : s.len;
    const len = Math.min(r, 2.4 + stroke * (r - 2.4));
    const span = len - .9;
    const fade = 1 - clamp(age / .18);
    const h = 1.04 - stroke * .48;
    // Claws, teeth and vines rake the target in three parallel tracks.
    if (race && !['humanoid', 'undead', 'celestial'].includes(race)) {
      for (let i = -1; i <= 1; i++) {
        const d = len * (.85 - .08 * Math.abs(i));
        const x = s.x + fx * d + fz * i * .37, z = s.z + fz * d - fx * i * .37;
        this.put(this.needle, style.light, x, h, z, .12 * fade, len * .23, .09 * fade, yaw, 1.82);
        this.put(this.blade, style.color, x - fx * .4, h + .13, z - fz * .4, .16 * fade, len * .24, .12 * fade, yaw, 1.86);
      }
      return;
    }
    const steel = (mesh, color, pos, w, l, d, turn = 0) => {
      this.put(mesh, color, s.x + fx * pos, h, s.z + fz * pos, fade * w, l, d * fade, yaw + turn, Math.PI / 2);
    };
    steel(this.needle, '#72554a', .63, .14, .54, .15);
    steel(this.needle, '#ffbd4c', .94, .14, .67, .17, Math.PI / 2);
    steel(this.needle, style.light, .9 + span * .5, .32, span * .5, .13);
    steel(this.needle, style.color, .9 + span * .41, .19, span * .4, .18);
    steel(this.stone, '#f88936', .94, .2, .2, .23);
  }

  // Mouth coordinates come from the monster rig. The stream widens only
  // after the lock and reaches the outer edge at contact.
  exhale(m, style, release, age, low) {
    const { s, foe } = m;
    const [y, ahead] = foe?.throws?.mouth ?? [1.25, .85];
    const [fx, fz] = forward(s.yaw);
    const mouthX = s.x + fx * ahead, mouthZ = s.z + fz * ahead;
    const n = low ? 34 : 95;
    for (let i = 0; i < n; i++) {
      const progress = (i * .618 + release * .86) % 1;
      const spread = Math.sin(11.3 * i + release * 1.6);
      const a = s.yaw + spread * s.arc * .44;
      const d = progress * release;
      const x = mouthX + (s.x + Math.sin(a) * s.r - mouthX) * d;
      const z = mouthZ + (s.z + Math.cos(a) * s.r - mouthZ) * d;
      if (Math.hypot(x, z) > 12) continue;
      const height = y * (1 - d) + .23 + Math.sin(i * 32 + release * 13) * (.11 + .26 * d);
      const w = (.1 + .18 * d) * (1 - clamp(age / .18));
      this.put(this.needle, i % 3 ? style.color : style.light, x, height, z, w, w * (1.3 + 2.2 * release), w, a, 1.55 + y / s.r);
    }
  }

  // Currents travel down the whole channel. Three overlapping crests
  // break into foam at the impact. The wet path remains readable below.
  current(s, style, t, release, low) {
    const [fx, fz] = forward(s.yaw);
    const n = low ? 20 : 36;
    for (let i = 0; i < n; i++) {
      const u = ((i + t * 9) % n) / n;
      const d = u * s.len;
      const bend = pathOffset(s.k, s.bend, u);
      const h = .08 + (.19 + .45 * release) * (.6 + .4 * Math.sin(u * 20 - t * 14));
      for (const sign of s.k === 'fork' && bend > .1 ? [-1, 1] : [1]) {
        const side = bend * sign + .1 * Math.sin(u * 43 + t);
        const x = s.x + fx * d + fz * side, z = s.z + fz * d - fx * side;
        if (Math.hypot(x, z) > 12) continue;
        const w = s.w * (.27 + h * .19);
        this.put(this.stone, style.color, x, h * .32, z, w, h, .62, s.yaw);
        const froth = Math.sin(u * 63 - t * 24);
        this.put(this.needle, style.light, x, h * 1.32, z, .07, w * (.75 + .3 * froth), .11, s.yaw + froth * .6, 0, 1.57);
        if (i % 2 && !low) this.put(this.stone, '#d6fffa', x + fz * froth * .39, h * 1.68, z - fx * froth * .39, .09, .09, .09, d);
      }
    }
  }

  ridge(s, school, style, t, age, low) {
    const { color, light } = style;
    const contact = clamp((age + .16) / .17) * (1 - clamp(age / .18));
    const quiet = low ? .65 : 1;
    traceStrike(s, low ? .84 : .48, (x, z, u, a) => {
      if (Math.hypot(x, z) > 12.15) return;
      const crest = .5 + .5 * Math.sin(31 * u - t * 9);
      const noise = .5 + .5 * Math.sin(437 * u + 6);
      const lift = quiet * (contact * .83 + Math.sqrt(t) * .84) * (.48 + .52 * noise);
      const h = .04 + lift * (.5 + crest);
      const hot = crest > .78 ? light : color;
      switch (school) {
        case 'water':
        case 'poison': {
          const r = .075 + h * .19;
          this.put(this.stone, color, x, h * .24, z, r * 1.45, h * .52, r, a, .45);
          this.put(this.stone, light, x, h * .81, z, r * .78, r * .52, r * .78, a);
          break;
        }
        case 'earth':
          this.put(this.stone, noise > .62 ? '#674533' : '#91583e', x + .23 * Math.sin(u * 51), h * .26, z + .13 * crest, .21 + noise * .24, h * .75, .38, u * 16, -.4);
          this.put(this.needle, light, x, h * .75, z, .065, h * .28, .08, a, .41);
          break;
        case 'wind':
        case 'ghost':
          this.put(this.needle, hot, x, h * .67, z, .045, h * .7, .06, a, s.len ? 1.34 : 0, s.len ? 0 : -1.35);
          break;
        case 'neutral':
          this.put(this.needle, hot, x, .32 + h * .3, z, .045, .1 + h * .45, .05, a, s.len ? 1.57 : 0, s.len ? 0 : 1.55);
          break;
        case 'fire':
          this.put(this.blade, color, x, h * .44, z, .18, h * .65, .19, a, -.4 + .65 * crest);
          this.put(this.needle, light, x, h * .32, z, .12, h * .4, .11, a, .25);
          break;
        case 'holy':
          this.put(this.needle, light, x, h * 1.25, z, .055, h * 1.24, .055, a);
          this.put(this.needle, color, x, h * 1.88, z, .04, h * .23, .04, t * 4, 0, 1.57);
          break;
        default: {
          const bone = school === 'undead';
          const lean = school === 'shadow' ? .76 : noise - .45;
          this.put(this.blade, bone ? '#ede3bd' : hot, x, h * .65, z, .045 + h * .18, h * .94, .06 + h * .15, a, lean);
          if (bone) this.put(this.stone, '#98cd99', x, .1, z, .15, .18, .18, a);
        }
      }
    });
  }

  update(marks, rings, now, calm) {
    for (const mesh of this.meshes) mesh.count = 0;
    for (const m of marks.values()) {
      const style = ATTACK_STYLE[m.school];
      if (!style || now < m.t0 || now > m.hit + .18) continue;
      const t = clamp((now - m.t0) / (m.hit - m.t0));
      if (m.volley && now < m.hit) this.windup(m, style, t);
      const { s } = m;
      if (!s) continue;
      const release = clamp((now - m.flash) / (m.hit - m.flash));
      if (m.gold && (s.k === 'cone' || s.k === 'line')) {
        this.weapon(m, style, release, now - m.hit);
      } else if (m.school === 'water' && s.len) {
        this.current(s, style, t, release * (1 - clamp((now - m.hit) / .18)), calm);
      } else {
        if (s.k === 'cone') this.exhale(m, style, release, now - m.hit, calm);
        this.ridge(s, m.school, style, t, now - m.hit, calm);
      }
    }
    for (const r of rings.values()) {
      if (!r.school || now < r.born) continue;
      this.ridge({ k: 'ring', x: r.x, z: r.z, r: r.wall.scale.x }, r.school, ATTACK_STYLE[r.school], 1, -.07, calm);
    }
    for (const mesh of this.meshes) if (mesh.count) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    for (const m of this.meshes) {
      m.removeFromParent();
      m.dispose();
      m.material.dispose();
      m.geometry.dispose();
    }
  }
}

// Impact debris is short-lived. Windup geometry above is removed immediately
// on cancel, break or parry, so a cancelled spell never lands on the client.
export function bossImpact(game, m) {
  const { vfx, calm } = game;
  const { s, school } = m;
  const { color, light } = ATTACK_STYLE[school];
  if (!s) {
    if (m.foe?.view?.boss) strikeEffect(game, m);
    if (m.foe) vfx.flare(m.foe.actor.at(.55), light, 1.65, .16);
    return;
  }
  const at = new THREE.Vector3(s.x, .1, s.z);
  if (m.foe?.view?.boss) strikeEffect(game, m, at);
  if (s.k === 'cone' && !m.gold) {
    const [y, ahead] = m.foe?.throws?.mouth ?? [1.25, .85];
    const mouth = new THREE.Vector3(s.x + Math.sin(s.yaw) * ahead, y, s.z + Math.cos(s.yaw) * ahead);
    for (let i = -3; i <= 3; i++) {
      const a = s.yaw + s.arc * i / 7;
      const d = Math.min(s.r, game.ground.edge(s.x, s.z, Math.sin(a), Math.cos(a)));
      const tip = new THREE.Vector3(s.x + Math.sin(a) * d, .16, s.z + Math.cos(a) * d);
      vfx.beam(mouth, tip, color, { width: .73, life: .3, power: .86 });
      if (school === 'fire') vfx.blaze(tip.lerp(mouth, .42), { n: 5, reach: .85, tall: 2.2, life: .53 });
    }
  }
  if (s.k === 'cone' && m.gold) {
    for (const r of [s.r, s.r * .77]) {
      vfx.sweep(at.clone().setY(.82), r === s.r ? light : color,
        { r, yaw: s.yaw, arc: s.arc, tilt: m.gold ? .16 : -.08, turn: m.turn < 0 ? -1 : 1, life: .31 });
    }
  }
  if (s.k === 'circle') {
    vfx.ring(at, light, { to: s.r, life: .34, width: .12 });
    if (m.sky) vfx.flare(at, color, 2.3, .2);
    if (school === 'earth' || school === 'neutral') {
      vfx.crack(at, s.r);
      vfx.rubble(at, 10, s.r);
    }
    if (school === 'fire') vfx.blaze(at, { reach: s.r * .7, tall: 2.5, life: .54 });
    if (school === 'holy') vfx.pillar(at, light, { height: 6, radius: s.r * .37, life: .43 });
  }
  if (s.k === 'line' && m.gold) {
    const [fx, fz] = forward(s.yaw);
    const d = Math.min(s.len, game.ground.edge(s.x, s.z, fx, fz));
    const tip = new THREE.Vector3(s.x + fx * d, .7, s.z + fz * d);
    vfx.beam(at.clone().setY(.8), tip, light, { width: .44, life: .2 });
    vfx.arc(tip, light, { size: .93, life: .2 });
  }
  const spacing = (calm ? 3.1 : 1.56) * (m.clip ? 1 : 1.52);
  traceStrike(s, spacing, (x, z, t, a) => {
    if (Math.hypot(x, z) > 12) return;
    point.set(x, .12, z);
    if (school === 'fire') vfx.blaze(point, { n: 4, reach: .5, tall: 2.15, life: .48, colors: [color, light] });
    else if (school === 'ice' || school === 'undead') {
      vfx.spikes(point, school === 'ice' ? color : '#e7e6c0', { n: 3, height: 1.55, radius: .32, life: .55 });
    } else if (school === 'earth') {
      vfx.rubble(point, 4, .58);
      vfx.crack(point, .91, { life: .82 });
    } else if (school === 'water' || school === 'poison') {
      vfx.emit({ at: point, n: 9, color: light, up: 4, speed: 2, gravity: 12, life: .54, spread: .4, size: .08 });
      if (school === 'poison') vfx.puff(point, '#a4ff35', { n: 2, life: .46, r: .55, opacity: .54 });
    } else if (school === 'holy') {
      vfx.pillar(point, light, { radius: .24, height: 3 + Math.sin(t * 24), life: .36, power: .8 });
    } else if (school === 'wind') {
      vfx.sweep(point.clone().setY(.63), light, { yaw: a, r: .91, tilt: .46, arc: 4.1, life: .42 });
    } else if (school === 'shadow' || school === 'ghost') {
      vfx.puff(point, color, { n: 3, life: .53, r: .55, rise: 1.6 });
      vfx.arc(point.clone().setY(.56), light, { size: .93, life: .33, roll: t * 4 });
    }
    vfx.emit({ at: point, n: calm ? 2 : 5, color: light, up: 2.7, speed: 2.6, life: .43, size: .046, spread: .24 });
  });
}
