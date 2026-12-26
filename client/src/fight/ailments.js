/**
 * What harmful effects do to whoever has them, on the body and around it, for heroes and enemies alike. Every place on a
 * body belongs to a few effects, so that several at once stay apart:
 *   floor   wet, slow, cursed     feet   rooted     all of it   frozen, burn, poison, bleed, shocked, sunder, weaken
 *   throat  silenced              head   blinded    above it    stun, frightened (and the mark, in auras.js)
 *
 *   wear(u, w, now, dt)   once a frame; `w` keeps what a unit wears    tempo(u)   how fast its body still moves, 0..1
 */
import * as THREE from 'three';
import { forward } from '@ascension/shared';
import { stretch } from '../three/decals.js';
import { damp } from '../three/kit.js';
import { Ailments as Shapes } from '../three/vfxAilments.js';

const V = new THREE.Vector3();
const Q = new THREE.Quaternion();
const C = new THREE.Color();
const WHITE = new THREE.Color(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const rnd = (a, b) => a + Math.random() * (b - a);
const settle = (t) => 1 + 0.35 * Math.exp(-t * 9) * Math.cos(t * 22) - Math.exp(-t * 14) * 1.35;

/** Signs over the whole body, the most telling first. With more than two at once the later ones step back. */
const ON_BODY = [
  ['burn', 'flame', '#ff9a3c', 1.5, 1.5, 0.2], ['shocked', 'sparks', '#fff0a8', 1.45, 1.35, 0], ['poison', 'bubbles', '#8fe05a', 1.35, 1.5, 0.12],
  ['bleed', 'wound', '#e0203c', 0.95, 0.95, 0], ['sunder', 'cracks', '#ffb08a', 1.05, 1.05, 0], ['weaken', 'sink', '#e08ad8', 1.05, 1.25, 0.1],
];
/** How they colour the body itself: each takes this share of it. */
const TINT = { frozen: ['#8fc4ff', 0.6], wet: ['#6f86a8', 0.62], cursed: ['#7a4ab8', 0.6], poison: ['#94d060', 0.45], burn: ['#ff9a6a', 0.35], frightened: ['#c4c8f0', 0.35], shocked: ['#fff2b0', 0.2] };
const TINTS = Object.entries(TINT).map(([id, [color, share]]) => [id, new THREE.Color(color), share]);
const STAIN = new THREE.Color();

export class Ailments {
  constructor(vfx, calm) {
    this.vfx = vfx;
    this.calm = calm;
    this.shapes = new Shapes(vfx);
    // Lightning jumps less often for people who ask for less motion.
    this.shapes.signs.uniforms.jumps.value = calm ? 1.5 : 7;
  }

  /** A held body does not move; a boss, whom nothing holds, only slows down. */
  tempo(u) {
    if (u.gone || u.down) return 1;
    const boss = u.view.boss;
    if (u.has('frozen')) return boss ? 0.4 : 0;
    if (u.has('stun')) return boss ? 0.6 : 0.3;
    return 1 - Math.min(0.5, u.value('slow') * 1.2);
  }
  /** Fear and lightning shake a body where it stands. */
  shiver(u, time) {
    if (this.calm || u.gone || u.down || u.has('frozen')) return;
    const far = (u.has('frightened') ? 0.035 : 0) + (u.has('shocked') ? 0.02 : 0);
    if (!far) return;
    u.actor.object.position.x += Math.sin(time * 47 + u.id) * far * (0.6 + u.actor.radius * 0.5);
  }

  wear(u, w, keep, now, dt) {
    const { vfx, shapes } = this;
    const a = u.actor;
    const p = a.object.position;
    const { radius: r, height: h } = a;
    /** 0 to 1: how much of an effect is to be seen. It comes quickly and goes in its last moments. */
    const share = (id) => {
      if (u.down || u.gone || !u.has(id)) return 0;
      const { until } = u.st.get(id);
      return until === null ? 1 : clamp01((until - now) / 0.3);
    };
    // While a blow is about to land, the warning comes first.
    const hush = now < (u.alarm ?? 0) ? 0.45 : 1;
    const boss = !!u.view.boss;
    const near = V.set(0, 0, 1).applyQuaternion(vfx.camera?.quaternion ?? Q).clone();

    // ---- all of it
    // Seen from above, a body is as high on the screen as part of its height and part of its depth.
    const [bw, bh] = [Math.max(r, 0.4), Math.max(0.45, h * 0.32 + r * 0.72)];
    let shown = 0;
    for (const [id, kind, color, sx, sy, lift] of ON_BODY) {
      const on = share(id);
      const o = keep(w, `sign-${id}`, on > 0, () => shapes.signs.add({ kind, at: a.at(0.5), w: bw * sx, h: bh * sy, color }));
      if (!o) continue;
      const rank = shown++;
      a.at(0.5, o.p).addScaledVector(near, r * 0.85 + 0.15);
      o.p.y += bh * lift;
      const back = rank < 2 ? 1 : id === 'sunder' || id === 'weaken' ? 0.4 : 0.7;
      o.fade = Math.max(0.003, on * Math.min(1, o.age * 7) * hush * back * (boss && id !== 'bleed' ? 0.85 : 1));
    }

    const cold = share('frozen');
    const ice = keep(w, 'ice', cold > 0, () => shapes.ice.add({ at: p, color: '#d8f4ff', q: Q.setFromAxisAngle(UP, w.turn), look: [0, 0, 0, 0], state: [1, 0, 0, Math.random()] }));
    if (ice) {
      // It shoots up and settles. On a boss it reaches only to the hips: that one goes on fighting.
      const grown = Math.max(0.05, settle(ice.age));
      const wide = r * (boss ? 1.12 : 1.18) + 0.1;
      ice.p.set(p.x, p.y, p.z);
      ice.s.set(wide * (0.8 + 0.2 * grown), (boss ? h * 0.5 : h * 1.04 + 0.12) * grown, wide * (0.8 + 0.2 * grown));
      ice.fade = Math.max(0.003, Math.min(1, cold * 1.6)) * (hush < 1 ? 0.7 : 1);
      ice.state[1] = Math.max(0, ice.state[1] - dt * 1.7);
    }
    if (w.wasCold && !ice) this.crumble(u, 1);
    w.wasCold = !!ice;

    // ---- feet and floor
    const held = share('rooted');
    const roots = keep(w, 'roots', held > 0, () => shapes.roots.add({ at: p, q: Q.setFromAxisAngle(UP, w.turn * 2) }));
    if (roots) {
      const grown = Math.max(0.02, settle(roots.age * 0.8)) * clamp01(held * 1.2);
      const wide = r * 1.06 + 0.14;
      roots.p.set(p.x, 0, p.z);
      roots.s.set(wide, Math.min(1.7, Math.max(0.5, h * 0.52)) * grown, wide);
      if (!w.rootsBroke) {
        w.rootsBroke = true;
        vfx.dimly(1, 0.7, () => vfx.rubble(p, 6, r * 1.3));
        w.earth = vfx.ground.add('crack', { at: p, reach: r * 1.5 + 0.45, color: '#160f0a', power: 1 });
      }
    } else w.rootsBroke = false;
    if (w.earth) {
      w.earth.fade = 0.85 * held;
      if (!held) w.earth = void (w.earth.gone = true);
    }
    const floor = (name, id, kind, color, reach, power, by) => {
      const on = share(id);
      const o = keep(w, name, on > 0, () => vfx.ground.add(kind, { at: p, reach, color, power, ...by }));
      if (!o) return;
      o.p.set(p.x, o.p.y, p.z);
      o.fade = Math.max(0.003, on * Math.min(1, o.age * 4));
      stretch(o, reach * (0.55 + 0.45 * Math.min(1, o.age * 2.6)));
    };
    floor('pool', 'wet', 'puddle', '#7fc4f0', r * 1.45 + 0.35, 1);
    floor('sigil', 'cursed', 'curse', '#a45cff', r * 1.5 + 0.5, 1.15);
    floor('mire', 'slow', 'mire', '#8fdcff', r * 1.35 + 0.35, 0.9);

    // ---- throat and head
    const [fx, fz] = forward(u.yaw);
    const face = Math.min(0.75, r * 0.45);
    const over = (item, share_, lift, ahead) => {
      a.at(share_, item.p).addScaledVector(near, r * 0.55 + 0.1);
      item.p.x += fx * ahead;
      item.p.y += lift;
      item.p.z += fz * ahead;
    };
    const mute = share('silenced');
    const chain = keep(w, 'chain', mute > 0, () => shapes.signs.add({ kind: 'chain', at: p, w: 1, h: 1, color: '#7fe8d0' }));
    if (chain) {
      over(chain, 0.66, 0, face * 0.7);
      // It snaps shut.
      const size = Math.max(0.55, r * 1.12) * (1 + 0.8 * Math.exp(-chain.age * 14));
      chain.s.set(size, 1, size * 0.8);
      Object.assign(chain.look, { 1: size, 2: size * 0.8 });
      chain.fade = Math.max(0.003, mute * Math.min(1, chain.age * 8) * hush);
    }
    const dark = share('blinded');
    const cloud = keep(w, 'cloud', dark > 0, () => shapes.signs.add({ kind: 'gloom', at: p, w: 1, h: 1, color: '#8a7cc0' }));
    if (cloud) {
      over(cloud, 0.86, 0.05, face);
      const size = Math.max(0.52, r * 0.82 + 0.16) * Math.min(1, 0.4 + cloud.age * 4);
      cloud.s.set(size * 1.15, 1, size);
      cloud.fade = Math.max(0.003, dark * Math.min(1, cloud.age * 6)) * (hush < 1 ? 0.6 : 1);
    }
    const daze = share('stun');
    const stars = keep(w, 'stars', daze > 0, () => shapes.signs.add({ kind: 'stars', at: p, w: 1, h: 1, color: '#ffe07a' }));
    if (stars) {
      const size = Math.max(0.72, r * 1.12);
      stars.p.set(p.x, p.y + h + 0.08 + size * 0.1, p.z);
      stars.s.set(size, 1, size * 0.62);
      Object.assign(stars.look, { 1: size, 2: size * 0.62 });
      stars.fade = Math.max(0.003, daze * Math.min(1, stars.age * 8));
    }
    const fear = share('frightened');
    const ghost = keep(w, 'ghost', fear > 0, () => shapes.signs.add({ kind: 'ghost', at: p, w: 1, h: 1, color: '#d4ccff' }));
    if (ghost) {
      const size = 0.5 + r * 0.32;
      // It hangs behind the one that runs, so it is always at its heels.
      ghost.p.set(p.x - fx * (r + 0.4), p.y + h * 0.75 + 0.35 + size * 0.3, p.z - fz * (r + 0.4));
      const looming = size * (1 + 0.5 * Math.exp(-ghost.age * 7));
      ghost.s.set(looming, 1, looming);
      ghost.fade = Math.max(0.003, fear * Math.min(1, ghost.age * 5) * 0.92);
    }

    this.colour(u, w, share, dt);
    this.shed(u, w, share, dt);
  }

  /** The body takes on something of what it suffers. */
  colour(u, w, share, dt) {
    const tint = (w.tint ??= new THREE.Color(1, 1, 1));
    C.copy(WHITE);
    for (const [id, color, part] of TINTS) {
      const on = share(id);
      if (on) C.multiply(STAIN.copy(WHITE).lerp(color, part * on));
    }
    const wet = damp(w.wet ?? 0, share('wet'), 7, dt);
    const away = Math.abs(tint.r - C.r) + Math.abs(tint.g - C.g) + Math.abs(tint.b - C.b) + Math.abs(wet - (w.wet ?? 0));
    if (away < 0.002) return;
    tint.lerp(C, 1 - Math.exp(-9 * dt));
    w.wet = wet;
    for (const m of u.actor.model.materials) {
      const was = (m.userData.plain ??= { color: m.color.clone(), roughness: m.roughness });
      m.color.copy(was.color).multiply(tint);
      if (was.roughness !== undefined) m.roughness = was.roughness + (0.22 - was.roughness) * wet * 0.8;
    }
  }

  /** Small things that fall off or rise: one kind at a time, in turn. */
  shed(u, w, share, dt) {
    w.shed = (w.shed ?? rnd(0, 0.2)) + dt;
    if (w.shed < 0.11) return;
    w.shed = 0;
    const { vfx } = this;
    const a = u.actor;
    const r = a.radius;
    const n = 0.7 + r * 0.6;
    const list = [];
    if (share('wet')) list.push(() => vfx.emit({ at: a.at(0.62), n: n * 2.2, color: '#a8dcff', power: 1.25, speed: 0.25, up: 0, gravity: 9, drag: 0.1, life: 0.6, size: 0.042, spread: r * 0.85 }));
    if (share('burn')) list.push(() => vfx.emit({ at: a.at(0.7), n, color: '#ffa648', power: 1.8, speed: 0.4, up: 2.2, gravity: -1.2, life: 0.8, size: 0.04, spread: r * 0.7 }));
    if (share('cursed')) list.push(() => {
      const turn = rnd(0, 6.28);
      const at = V.set(a.object.position.x + Math.sin(turn) * r * 1.15, 0.12, a.object.position.z + Math.cos(turn) * r * 1.15);
      if (Math.random() < 0.55) vfx.puff(at, '#4a2a86', { n: 1, r: 0.2 + r * 0.16, spread: 0.05, life: 1.1, rise: 1.5, opacity: 0.75 });
      vfx.emit({ at, n: 0.8, color: '#b07aff', power: 1.5, speed: 0.15, up: 1.4, gravity: -0.6, life: 0.9, size: 0.04 });
    });
    if (share('bleed')) list.push(() => vfx.emit({ at: a.at(0.45), n: n * 0.8, color: '#c81e38', power: 0.95, speed: 0.4, up: 0.2, gravity: 9, life: 0.6, size: 0.05, spread: r * 0.6 }));
    if (share('frightened') && !this.calm) list.push(() => vfx.emit({ at: a.at(0.95), n: n * 0.8, color: '#d8f0ff', power: 1.1, speed: 1.5, up: 1.2, gravity: 6, life: 0.45, size: 0.038, spread: r * 0.4 }));
    if (share('frozen')) list.push(() => vfx.emit({ at: a.at(0.3), n: 0.5, color: '#e4f8ff', power: 1, speed: 0.25, up: 0.1, gravity: 0.5, life: 1.2, size: 0.03, spread: r * 1.3 }));
    if (!list.length) return;
    w.drop = ((w.drop ?? 0) + 1) % list.length;
    list[w.drop]();
  }

  /** Pieces of the ice around someone. `much` is 1 when it only falls off, more when it is broken. */
  crumble(u, much) {
    const a = u.actor;
    const r = a.radius;
    this.vfx.chunks(a.at(u.view.boss ? 0.25 : 0.5), '#cdeeff', { n: (5 + r * 4) * much, size: 0.1 + r * 0.05, speed: 1.6 * much, up: 1.4 + much, spread: r * 0.8 });
  }
  /** Light runs through the ice of someone. */
  charge(w) {
    if (w.ice) w.ice.state[1] = 1;
  }
}
