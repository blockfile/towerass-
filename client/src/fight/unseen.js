/**
 * Being unseen, on the screen: how a hero looks who has the status `veil`, what enemies show who cannot find anyone, and
 * the ambush. The rule itself is in server/src/game/unseen.js. Whatever gives the status, a skill, an item or a draught,
 * looks and sounds like this.
 *
 *   vanish(u, mine)      the status has just come             ambush(e, u)   from the server's events
 *   waits(input)         a held attack that must not end it   searches(foe)  whether an enemy looks for someone now
 *   update(now, dt, time, size)   once a frame
 */
import * as THREE from 'three';
import { net } from '../net/socket.js';
import { damp } from '../three/kit.js';
import { DUSK, MIND, Shade, minds } from '../three/vfxUnseen.js';
import { sfx } from './sound.js';

/** How long the shape stays where someone vanished, and the "!" of an enemy that sees them again. In seconds. */
const ECHO = 1.3;
const FOUND = 0.8;
/** What keeps an enemy from looking for anyone. */
const HELD = ['stun', 'frozen', 'frightened'];
const V = new THREE.Vector3();

export class Unseen {
  constructor(game) {
    this.game = game;
    this.shades = new Map();
    this.echoes = [];
    this.signs = new Map();
    this.minds = minds(game.vfx.object);
    game.vfx.swarms.push(this.minds);
    this.waiting = false;
    this.lost = false;
  }

  /** Everything once, behind the loading screen. */
  rehearse(actor) {
    const shade = this.shadeOf(actor);
    shade.wear(true);
    shade.show(1, 0);
    this.spare = shade.echo(this.game.root);
    this.edge = document.createElement('div');
    this.edge.className = 'edge is-unseen';
    this.edge.style.opacity = 0.02;
    this.game.layer.append(this.edge);
  }
  /** The first of each stays, hidden: while it is there the graphics card keeps what it has prepared. */
  settle() {
    this.spare.group.visible = false;
    this.edge.remove();
  }

  /** The player's own hero may vanish at any moment: a few frames at the start of the fight make it ready for that. */
  expect(u) {
    this.warmed = { frames: 3, cool: this.shadeOf(u.actor, true).warm(this.game.root) };
  }

  shadeOf(actor, own) {
    if (!this.shades.has(actor)) this.shades.set(actor, new Shade(actor, own));
    return this.shades.get(actor);
  }

  // ================================================================ moments

  vanish(u, mine) {
    const { vfx } = this.game;
    const a = u.actor;
    u.fresh = true;
    if (vfx.camera) this.echoes.push({ o: this.shadeOf(a, mine).echo(this.game.root), left: ECHO });
    vfx.dimly(mine ? 1 : 0.6, mine ? 1 : 0.6, () => {
      vfx.puff(a.at(0.25), '#4a4070', { n: 7, r: 0.6, spread: 0.45, life: 0.9, rise: 1.1, opacity: 0.7 });
      vfx.ring(a.at(0).setY(0.06), '#8f7fd0', { from: 1.7, to: 0.3, life: 0.5, width: 0.09, power: 1 });
      vfx.emit({ at: a.at(0.5), n: 22, color: DUSK, power: 1.3, speed: 2.2, up: 0.4, gravity: -0.6, drag: 2.4, life: 0.7, size: 0.045, spread: 1.4, inward: true });
    });
    sfx.vanish(mine);
    if (!mine) return;
    this.waiting = !!this.game.input?.held.has('attack');
    this.notice = this.game.float(u, 'Unseen', 'unseen');
  }
  /** An attack that is only held down would give the hero away at once. It waits until the button is pressed afresh. */
  waits({ held }) {
    if (!held.has('attack') || !this.game.me.u.veiled) this.waiting = false;
    return this.waiting;
  }

  /** The first blow out of nowhere. One that meets many at once is said and heard once. */
  ambush(e, u) {
    const { game } = this;
    const { vfx } = game;
    const by = game.units.get(e.by);
    const own = e.by === game.me.id;
    const a = u.actor;
    const at = a.at(0.55);
    if (by) {
      by.struck = net.now();
      at.lerp(new THREE.Vector3(by.x, at.y, by.z), Math.min(0.4, a.radius / Math.max(1, Math.hypot(by.x - u.x, by.z - u.z))));
    }
    const size = 1.5 + a.radius * 0.6;
    vfx.dimly(own ? 1 : 0.5, own ? 1 : 0.5, () => {
      for (const roll of [0.72, -0.72]) vfx.arc(at, '#e6dcff', { size, roll, turn: Math.sign(roll), life: 0.34, power: 2.5, span: 1.5, delay: roll > 0 ? 0 : 0.05 });
      vfx.flare(at, '#b79bff', 2.6 + a.radius, 0.26);
      vfx.ring(at, DUSK, { to: 1.5 + a.radius, life: 0.36, vertical: true, width: 0.1 });
      vfx.emit({ at, n: 34, color: '#a98cff', power: 2.2, speed: 6.5, up: 1.6, gravity: 2, drag: 2, life: 0.7, size: 0.06 });
      vfx.puff(at, '#2a1c4e', { n: 4, r: 0.6, spread: 0.4, life: 0.7, opacity: 0.6 });
    });
    a.flash('#c3a4ff', u.view.boss ? 0.6 : 1);
    const key = `${e.by} ${e.s}`;
    const now = net.now();
    // It knows better than the others, and the word stands there.
    u.sprung = now + 0.5;
    if (this.said?.key === key && now < this.said.until) return;
    this.said = { key, until: now + 0.6 };
    sfx.ambush(own);
    if (!own) return;
    this.notice?.remove();
    game.jolt(0.4);
    game.freeze = 0.07;
    game.float(u, 'Ambush', 'ambush', e.back ? 'From behind' : null);
  }

  // ================================================================ every frame

  update(now, dt, time, size) {
    const { game } = this;
    if (this.warmed && this.warmed.frames-- === 0) this.cool();
    const heroes = game.heroes().filter((u) => !u.down);
    for (const u of game.heroes()) this.tend(u, now, dt, time, size);
    this.lost = heroes.length > 0 && heroes.every((u) => u.veiled);
    for (const f of this.signs.keys()) if (f.gone) this.unsign(f);
    for (const f of game.foes()) this.wonder(f, now, dt, time);
    for (const e of this.echoes) {
      e.left -= dt;
      if (e.left > 0) e.o.show(Math.min(1, e.left / ECHO), time);
      else e.o.dispose();
    }
    this.echoes = this.echoes.filter((e) => e.left > 0);
  }

  tend(u, now, dt, time, size) {
    const { vfx } = this.game;
    const mine = u === this.game.me.u;
    if (u.veiled && !u.shaded) {
      const shade = this.shadeOf(u.actor, mine);
      shade.wear(true);
      // Someone who comes back to a fight finds things as they are.
      u.shaded = { k: u.fresh ? 0 : 1, owed: 0 };
      u.fresh = false;
    } else if (!u.veiled && u.shaded) {
      u.shaded = null;
      this.shadeOf(u.actor).wear(false);
      this.appear(u, mine, now);
    }
    if (!u.shaded) return;
    const s = u.shaded;
    s.k = damp(s.k, 1, 9, dt);
    // In its last moments it flickers back, so that the end does not come out of the blue.
    const left = u.st.get('veil').until - now;
    const ending = left < 0.7 ? (this.game.calm ? 0.22 : 0.18 + 0.18 * Math.sin(now * 24)) : 0;
    this.shadeOf(u.actor).show(Math.max(0, s.k - ending), time, size);
    s.owed += dt * (this.game.calm ? 0.5 : 1);
    if (s.owed < 0.1) return;
    s.owed = 0;
    vfx.dimly(1, mine ? 1 : 0.6, () => vfx.puff(u.actor.at(0.06), Math.random() < 0.5 ? '#5d4f94' : '#8478b8', { n: 1, r: 0.4, spread: 0.24, life: 0.9, rise: 0.5, opacity: mine ? 0.5 : 0.36 }));
  }
  /** Seen again: by the ambush, or only because the time was up or a blow found them. */
  appear(u, mine, now) {
    if (u.down || u.gone) return;
    const { game } = this;
    game.vfx.dimly(mine ? 0.9 : 0.5, mine ? 1 : 0.5, () => {
      game.vfx.puff(u.actor.at(0.35), '#5a4f88', { n: 5, r: 0.55, spread: 0.4, life: 0.6, rise: 0.8, opacity: 0.55 });
      game.vfx.emit({ at: u.actor.at(0.5), n: 14, color: '#8f7fd0', power: 1.2, speed: 2.6, up: 0.8, gravity: 0.5, drag: 2.5, life: 0.6, size: 0.045, spread: 0.4 });
    });
    if (!mine || game.over || now - (u.struck ?? -9) < 0.4) return;
    game.float(u, 'Seen again', 'seen');
    sfx.found();
  }

  /** Awake, free to move, and nobody to be seen. */
  searches(f, now = net.now()) {
    return this.lost && !this.game.over && now >= (f.wakeAt ?? 0) && !f.actor.tired && !HELD.some((id) => f.has(id));
  }
  wonder(f, now, dt, time) {
    const lost = this.searches(f, now);
    let s = this.signs.get(f);
    if (lost && s?.kind !== 'lost') s = this.sign(f, 'lost', Infinity);
    else if (!lost && s?.kind === 'lost') s = this.lost || this.game.over || now < (f.sprung ?? 0) ? this.unsign(f) : this.sign(f, 'found', now + FOUND);
    else if (s && now > s.until) s = this.unsign(f);
    if (!s) return;
    const { o } = s;
    const { camera, size } = this.game;
    // As large on every screen, and clear of the bar and the small signs on it, which are part of the page.
    f.actor.at(1, o.p).y += 0.25;
    const pixel = camera.isOrthographicCamera
      ? (camera.top - camera.bottom) / (camera.zoom * size.height)
      : (2 * o.p.distanceTo(camera.position) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / size.height;
    const half = f.view.boss ? 27 : 17;
    const lift = f.bar?.shown ? 56 : f.bar ? 9 : 0;
    // At the upper edge of the picture it stands beside them.
    const top = ((1 - V.copy(o.p).project(camera).y) / 2) * size.height;
    const aside = f.bar && top < lift + 2 * half;
    s.up = damp(s.up ?? lift, aside ? 0 : lift, 12, dt);
    s.side = damp(s.side ?? 0, aside ? 34 + half : 0, 12, dt);
    o.p.addScaledVector(V.set(0, 1, 0).applyQuaternion(camera.quaternion), (s.up + half) * pixel);
    o.p.addScaledVector(V.set(1, 0, 0).applyQuaternion(camera.quaternion), s.side * pixel);
    const wide = half * pixel * (1 + 0.7 * Math.exp(-o.age * 11));
    o.s.set(wide, 1, wide);
    o.roll = s.kind === 'lost' && !this.game.calm ? Math.sin(time * 2.6 + f.id) * 0.2 : 0;
    o.fade = Math.min(1, o.age * 9) * (s.kind === 'found' ? Math.min(1, (s.until - now) * 4) : 1);
    if (o.fade <= 0) o.fade = 0.003;
  }
  sign(f, kind, until) {
    this.unsign(f);
    const o = this.minds.add({ at: f.actor.at(1), size: 0.5, color: kind === 'lost' ? DUSK : '#fff3dc', power: kind === 'lost' ? 1 : 1.15, look: MIND[kind], state: [1, 0, 0, 0], face: true });
    if (!o) return null;
    const s = { o, kind, until };
    this.signs.set(f, s);
    return s;
  }
  unsign(f) {
    const s = this.signs.get(f);
    if (s) s.o.gone = true;
    this.signs.delete(f);
    return null;
  }

  forget(u) {
    this.unsign(u);
    this.shades.get(u.actor)?.dispose();
    this.shades.delete(u.actor);
    u.shaded = null;
  }
  cool() {
    this.warmed?.cool();
    this.warmed = null;
  }
  clear() {
    this.cool();
    for (const e of this.echoes) e.o.dispose();
    this.echoes = [];
    for (const f of [...this.signs.keys()]) this.unsign(f);
  }
  close() {
    this.clear();
    this.spare?.dispose();
    for (const shade of this.shades.values()) shade.dispose();
    this.shades.clear();
  }
}
