/**
 * The fight as the player sees it. The server decides everything; this class
 *   - moves the player's own hero at once and tells the server where it is,
 *   - shows everyone else a moment in the past, between two snapshots,
 *   - plays warnings, blows and shots on the shared clock, so what flashes on screen is what the server judges.
 */
import * as THREE from 'three';
import {
  ARENA_RADIUS, BODY, DODGE, ENEMIES, PARRY, REVIVE, SKILLS, STATUS_ORDER, clampToArena, difficultyOf, floorOf, forward, haste, moveSpeed, yawTo,
} from '@ascension/shared';
import { Actor } from '../three/actor.js';
import { damp, ease, glowMaterial } from '../three/kit.js';
import { FX, Vfx } from '../three/vfx.js';
import { net } from '../net/socket.js';
import { sfx } from './sound.js';
import { useFight } from './store.js';
import { GOLD, Mark, RED } from './telegraph.js';

const FLAG = { down: 1 << 12, broken: 1 << 13, offline: 1 << 14, wounded: 1 << 15 };
const has = (bits, status) => !!(bits & (1 << STATUS_ORDER.indexOf(status)));
const MAX_SHOTS = 260;
const FOE_SHOT = new THREE.Color('#ff2f49').multiplyScalar(1.7);
/** Drawn after everything solid and before the hero itself, and only where it is hidden. */
const GHOST = new THREE.MeshBasicMaterial({ color: '#4fd6bd', depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false });
const V = new THREE.Vector3();
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const plane = new THREE.Plane(UP, 0);
const ray = new THREE.Raycaster();
const lerp = (a, b, k) => a + (b - a) * k;
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** Seen from high up, a little behind: ground shapes stay readable and the arena fits. */
const VIEW = new THREE.Vector3(0, 15.5, 11.6);

export class Game {
  constructor({ fightId, layer, calm = false }) {
    this.fightId = fightId;
    this.layer = layer;
    this.calm = calm;
    this.root = new THREE.Group();
    this.vfx = new Vfx();
    this.root.add(this.vfx.object);
    this.units = new Map();
    this.marks = new Map();
    this.shots = new Map();
    this.rings = new Map();
    this.frames = [];
    this.later = [];
    this.watchers = new Set();
    this.focus = new THREE.Vector3(0, 0, -3);
    this.shake = 0;
    this.sentAt = 0;
    this.hudAt = 0;
    this.me = null;
    this.over = false;
    this.input = null;
    this.buildShots();
    this.buildReticle();
    this.hurt = document.createElement('div');
    this.hurt.className = 'edge is-hurt';
    layer.append(this.hurt);
    this.footing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8ff0dc', transparent: true, opacity: 0.6, depthWrite: false }));
    this.footing.visible = false;
    this.root.add(this.footing);
    this.off = [
      net.on('fight.state', (m) => this.load(m)),
      net.on('f', (m) => this.receive(m)),
      net.on('fight.end', ({ result }) => this.end(result)),
      net.on('error', (m) => m.re?.startsWith('fight') && this.trouble(m)),
      net.on('open', () => this.join()),
      net.on('close', () => !this.over && useFight.setState({ offline: true })),
    ];
  }

  // ================================================================ before the fight

  /**
   * Draw everything this floor can show once, behind the loading screen. Only then is the server told that this
   * player is ready: nothing may stutter for the first time in the middle of a blow.
   */
  rehearse(floorId) {
    const floor = floorOf(floorId);
    const kinds = ['warrior', floor.boss, ...floor.minions];
    this.troupe = kinds.map((kind, i) => {
      const actor = new Actor(kind, {});
      actor.object.position.set((i - kinds.length / 2) * 2, 0, -2);
      actor.object.traverse((o) => (o.frustumCulled = false));
      this.root.add(actor.object);
      return actor;
    });
    this.haunt(this.troupe[0]);
    this.props = [new Mark({ k: 'circle', x: 0, z: 0, r: 2 }, RED)];
    this.props[0].uniforms.alpha.value = 1;
    this.root.add(this.props[0].object);
    this.shotMesh.count = 1;
    this.shotMarks.count = 1;
    this.reticle.visible = true;
    this.footing.visible = true;
    this.vfx.rehearse(this.troupe[0], this.troupe[1]);
    // The browser prepares styled text on first use as well.
    this.words = ['damage', 'crit', 'hurt', 'heal', 'burn', 'poison', 'note', 'good', 'perfect'].map((tone, i) => {
      const el = document.createElement('div');
      el.className = `fight-float is-${tone}`;
      el.style.cssText = `left: ${10 + i * 9}%; top: 60%; animation: none; opacity: 0.02`;
      el.innerHTML = '0123456789<small>ms</small>';
      this.layer.append(el);
      return el;
    });
    this.hurt.style.opacity = 0.02;
    this.drawn = 0;
  }
  /** Called after each frame has been drawn. */
  rendered(gl) {
    if (this.ready || this.closed || !this.troupe || ++this.drawn < 3) return;
    // Reading a pixel back waits until the graphics card has really finished.
    const c = gl.getContext();
    c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, new Uint8Array(4));
    this.vfx.settle();
    for (const a of this.troupe) {
      a.object.visible = false;
      a.object.traverse((o) => (o.frustumCulled = true));
    }
    this.props[0].object.visible = false;
    for (const el of this.words) el.remove();
    this.hurt.style.opacity = '';
    this.shotMesh.count = 0;
    this.shotMarks.count = 0;
    this.reticle.visible = false;
    this.footing.visible = false;
    this.enter();
  }
  enter() {
    this.ready = true;
    this.join();
  }

  join() {
    if (!this.ready || this.over || !net.online()) return;
    useFight.setState({ offline: false });
    net.send({ t: 'fight.join', fightId: this.fightId });
  }
  trouble(m) {
    if (m.code === 'no_room') return void setTimeout(() => this.join(), 1200);
    if (!this.over) useFight.setState({ problem: m.message });
  }

  close() {
    this.closed = true;
    for (const f of this.off) f();
    net.stopClock();
    clearTimeout(this.endTimer);
    this.clear();
    for (const a of this.troupe ?? []) a.dispose();
    for (const p of this.props ?? []) p.dispose();
    this.vfx.dispose();
    for (const m of [this.shotMesh, this.shotMarks]) {
      m.geometry.dispose();
      m.material.dispose();
      m.dispose();
    }
    for (const m of [this.reticle, this.footing]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.layer.replaceChildren();
  }
  clear() {
    for (const u of this.units.values()) this.drop(u);
    this.units.clear();
    for (const m of this.marks.values()) m.mark?.dispose();
    this.marks.clear();
    for (const r of this.rings.values()) this.dropRing(r);
    this.rings.clear();
    this.shots.clear();
    this.frames = [];
    this.later = [];
  }

  // ================================================================ state from the server

  load({ now, fight }) {
    net.syncClock(now);
    this.clear();
    this.floorId = fight.floorId;
    this.stage = fight.stage;
    const floor = floorOf(fight.floorId);
    for (const v of fight.units) this.add(v);
    this.frames.push({ t: now, rows: new Map(fight.u.map((r) => [r[0], r])) });
    for (const [id, row] of this.frames[0].rows) this.place(this.units.get(id), row);
    const u = this.units.get(fight.me.id);
    const m = fight.me;
    this.me = {
      u, id: m.id, classId: u.view.classId, stats: m.stats, skills: m.skills, ready: { ...m.ready }, charges: m.charges, maxCharges: m.maxCharges, chargeAt: m.chargeAt,
      potions: { ...m.potions }, potionAt: m.potionAt, x: m.x, z: m.z, yaw: u.yaw, busyUntil: 0, lockUntil: 0, lastDodge: -9, dash: null, buffered: null, mana: m.stats.mana, down: u.down,
      pace: haste(m.stats), speed: moveSpeed(m.stats),
    };
    for (const b of fight.blows) this.warn(b);
    for (const s of [...fight.shots, ...fight.rings]) this.on(s);
    useFight.setState({
      phase: 'live', offline: false, problem: null, floorId: fight.floorId, difficultyId: fight.difficultyId, boss: null,
      ...(fight.stage === 'intro' && { banner: { key: 'intro', title: floor.name, sub: `Floor ${floor.id}${fight.difficultyId === 'normal' ? '' : `, ${difficultyOf(fight.difficultyId).name}`}`, tone: 'floor' } }),
    });
    // The names say who the others are; a ring on the floor says which one is you.
    u.bar.el.remove();
    u.bar = null;
    this.footing.visible = true;
    this.haunt(u.actor);
    this.refreshHud(true);
  }

  receive({ now, u, e }) {
    if (!this.me) return;
    this.frames.push({ t: now, rows: new Map(u.map((r) => [r[0], r])) });
    while (this.frames.length > 2 && this.frames[1].t < now - 1) this.frames.shift();
    for (const ev of e) this.on(ev);
    for (const r of u) {
      const unit = this.units.get(r[0]);
      if (unit) this.apply(unit, r);
    }
    if (now - this.hudAt > 0.06) {
      this.hudAt = now;
      this.refreshHud();
    }
  }

  /** Everything in a snapshot except the position, which is played back smoothly in update(). */
  apply(u, [, , , yaw, hp, shield, res, bits, revive = 0]) {
    Object.assign(u, { hp, shield, res, bits, revive, rawYaw: yaw });
    const down = !!(bits & FLAG.down);
    if (down !== u.down) {
      u.down = down;
      if (down) u.actor.fall();
      else u.actor.rise();
    }
    const share = shield / u.maxHp;
    if (share > 0 !== !!u.shielded || share > (u.shielded ?? 0) + 0.02) {
      this.vfx.setShield(u.actor, share);
      u.shielded = share;
    }
    u.actor.tired = u.kind === 'hero' ? (hp < u.maxHp * 0.3 && !down ? 1 : 0) : bits & FLAG.broken ? 1 : 0;
    if (u.bar) {
      u.bar.fill.style.transform = `scaleX(${Math.max(0, hp / u.maxHp)})`;
      u.bar.el.classList.toggle('is-down', down);
    }
  }
  place(u, [, x, z, yaw, ...rest]) {
    if (!u) return;
    Object.assign(u, { x, z, yaw });
    u.actor.object.position.set(x, 0, z);
    u.actor.object.rotation.y = yaw;
    this.apply(u, [0, 0, 0, yaw, ...rest]);
  }

  add(v) {
    this.units.get(v.id) && this.drop(this.units.get(v.id));
    const hero = v.kind === 'hero';
    // The boss was already built for the rehearsal; the minions there stay in the wings to keep their materials ready.
    const spare = v.boss ? (this.troupe ?? []).findIndex((a) => a.kind === v.enemyId) : -1;
    const actor = spare >= 0 ? this.troupe.splice(spare, 1)[0] : new Actor(hero ? v.classId : v.enemyId, { look: v.look, phase: v.id * 1.7 });
    actor.object.visible = true;
    const u = { id: v.id, kind: v.kind, view: v, actor, maxHp: v.maxHp, hp: v.maxHp, shield: 0, res: 0, bits: 0, x: v.x ?? 0, z: v.z ?? 0, yaw: v.yaw ?? 0, rawYaw: v.yaw ?? 0, radius: hero ? BODY : v.radius, down: false, name: hero ? v.name : ENEMIES[v.enemyId].name, override: null };
    actor.object.position.set(u.x, 0, u.z);
    actor.object.rotation.y = u.yaw;
    this.root.add(actor.object);
    if (!v.boss) u.bar = this.makeBar(u);
    this.units.set(v.id, u);
    return u;
  }
  /** Where something stands in front of the player's own hero, its outline shows through. */
  haunt(actor) {
    const solid = [];
    actor.object.traverse((o) => o.isMesh && !o.material.transparent && solid.push(o));
    for (const mesh of solid) {
      const ghost = new THREE.Mesh(mesh.geometry, GHOST);
      ghost.renderOrder = 1;
      mesh.renderOrder = 2;
      mesh.add(ghost);
    }
  }
  drop(u) {
    this.vfx.domes.has(u.actor) && this.vfx.setShield(u.actor, 0);
    u.actor.dispose();
    u.bar?.el.remove();
  }
  makeBar(u) {
    const el = document.createElement('div');
    el.className = `fight-bar ${u.kind === 'hero' ? 'is-hero' : 'is-foe'}`;
    if (u.kind === 'hero') {
      const name = document.createElement('span');
      name.textContent = u.name;
      el.append(name);
    }
    const track = document.createElement('i');
    const fill = document.createElement('b');
    track.append(fill);
    el.append(track);
    this.layer.append(el);
    return { el, fill };
  }

  // ================================================================ events

  /** Run something at a moment on the room's clock. */
  at(t, fn) {
    if (t <= net.now()) fn();
    else this.later.push({ t, fn });
  }
  banner(banner) {
    useFight.setState({ banner: { key: Math.random(), ...banner } });
  }

  on(e) {
    const u = this.units.get(e.id);
    const mine = e.id === this.me?.id;
    switch (e.k) {
      case 'stage':
        this.onStage(e);
        break;
      case 'spawn': {
        const s = this.add(e.unit);
        this.vfx.pillar(V.set(s.x, 0, s.z), '#b48cff', { radius: s.radius * 1.3, height: 4, life: 0.8 });
        this.puff(s.x, s.z, '#b48cff', 24, s.radius);
        s.risenAt = e.at;
        s.wakeAt = e.wake;
        if (e.unit.boss) {
          const def = ENEMIES[e.unit.enemyId];
          this.boss = s;
          this.banner({ title: def.name, sub: def.title, tone: 'boss' });
          sfx.boss();
          this.jolt(0.6);
          this.at(e.wake - 0.9, () => !s.gone && s.actor.play('cast'));
        }
        break;
      }
      case 'die':
        if (!u) break;
        u.gone = true;
        u.actor.relax();
        u.actor.die();
        u.bar?.el.remove();
        this.vfx.shatter(u.actor);
        if (u.view.boss) {
          this.jolt(1);
          this.vfx.ring(u.actor.at(0).setY(0.06), '#ffd9a0', { to: 10, life: 1.1, width: 0.2 });
          this.vfx.flare(u.actor.at(0.5), '#ffd9a0', 9, 0.5);
          sfx.broken();
        }
        this.later.push({ t: net.now() + 1.7, fn: () => {
          this.drop(u);
          if (this.units.get(u.id) === u) this.units.delete(u.id);
        } });
        break;
      case 'left':
        if (!u || mine) break;
        this.puff(u.x, u.z, '#a99bc7', 20, 0.5);
        this.drop(u);
        this.units.delete(u.id);
        break;
      case 'warn':
        this.warn(e);
        break;
      case 'lock': {
        const m = this.marks.get(e.id);
        if (!m) break;
        m.track = false;
        m.s = e.s;
        m.mark?.set(e.s);
        if (e.go) this.carry(m, e.go);
        break;
      }
      case 'cancel':
        for (const id of e.ids) this.unwarn(id);
        break;
      case 'shots':
        for (const [id, x, z, vx, vz] of e.list) this.shots.set(id, { x, z, vx, vz, r: e.r, born: e.born, until: e.until, foe: e.side === 'foe', color: e.side === 'foe' ? FOE_SHOT : new THREE.Color(FX[e.fx].color).multiplyScalar(2), spark: e.side === 'foe' ? '#ff4a5f' : FX[e.fx].spark, fx: e.fx });
        break;
      case 'gone': {
        const s = this.shots.get(e.id);
        this.shots.delete(e.id);
        const at = V.set(e.x, 0.9, e.z).clone();
        if (e.blast) {
          this.vfx.quietly(() => {
            this.vfx.flare(at, s ? FX[s.fx].color : '#ffae52', 3.4, 0.3);
            this.vfx.ring(at.clone().setY(0.06), '#ff7a3a', { to: e.blast, life: 0.4, width: 0.16 });
          });
          this.vfx.emit({ at, n: 34, color: '#ff6a2a', speed: 6, up: 2, gravity: 3, life: 0.6, size: 0.075 });
          sfx.hit(true);
        } else this.vfx.emit({ at, n: 9, color: s?.spark ?? '#fff', speed: 3.5, up: 1, life: 0.35, size: 0.045 });
        break;
      }
      case 'ring': {
        const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.55, 56, 1, true), glowMaterial('#ff4a5f', 1.5, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
        wall.position.set(e.x, 0.27, e.z);
        const mark = new Mark({ k: 'ring', x: e.x, z: e.z, r: e.r0, w: e.width }, RED, { order: 3 });
        this.root.add(wall, mark.object);
        this.rings.set(e.id, { ...e, wall, mark });
        break;
      }
      case 'blink':
        if (!u) break;
        this.puff(u.x, u.z, '#7c5bd6', 26, u.radius);
        this.puff(e.x, e.z, '#7c5bd6', 26, u.radius);
        Object.assign(u, { x: e.x, z: e.z, yaw: e.yaw });
        u.override = { x0: e.x, z0: e.z, x1: e.x, z1: e.z, a: 0, b: net.now(), hop: 0 };
        break;
      case 'phase':
        if (!u) break;
        this.banner({ title: `${u.name} is wounded`, sub: 'New attacks', tone: 'phase' });
        u.actor.flash('#ff5a2c', 1.4);
        for (let i = 0; i < 4; i++) this.vfx.ring(u.actor.at(0.6), '#ff5a5a', { to: 3 + i, life: 0.7, width: 0.05, delay: i * 0.09, vertical: true });
        this.jolt(0.6);
        sfx.boss();
        break;
      case 'cast':
        if (mine) {
          if (e.ready) this.me.ready[e.s] = e.ready;
        } else if (u) this.showCast(u, SKILLS[e.s], e);
        break;
      case 'dodge':
        if (!mine && u) {
          u.actor.play('roll');
          u.rollYaw = Math.atan2(e.dx, e.dz);
          u.rollUntil = e.at + DODGE.time;
        }
        break;
      case 'parry':
        if (!mine) u?.actor.play('parry');
        break;
      case 'evade':
        if (!u) break;
        if (mine && e.perfect) this.me.charges = Math.min(this.me.maxCharges, this.me.charges + 1);
        if (e.perfect) this.vfx.ring(u.actor.at(0.45), '#8ff0dc', { to: 1.9, life: 0.35, width: 0.09, vertical: true });
        if (mine) this.answered(e, 'Dodged');
        break;
      case 'parried':
        this.onParried(e, u, mine);
        break;
      case 'early':
        if (!mine) break;
        this.float(u, 'Too early', 'note');
        sfx.early();
        break;
      case 'broken': {
        if (!u) break;
        u.actor.relax();
        u.actor.play('hit');
        u.actor.flash('#ffd36a', 1.6);
        const at = u.actor.at(0.6);
        this.vfx.flare(at, '#ffd36a', 5, 0.35);
        this.vfx.emit({ at, n: 50, color: '#ffc21f', speed: 6.5, up: 2.5, life: 0.9, size: 0.07 });
        this.vfx.ring(at, '#ffd36a', { to: 3.4, life: 0.5, vertical: true });
        this.float(u, 'Broken', 'perfect');
        this.jolt(0.7);
        sfx.broken();
        break;
      }
      case 'dmg':
        this.onDamage(e, u, mine);
        break;
      case 'heal':
        if (!u) break;
        if (e.n > u.maxHp * 0.03) {
          this.vfx.mend(u.actor);
          this.float(u, `+${e.n}`, 'heal');
          if (mine) sfx.heal();
        }
        break;
      case 'potion':
        u?.actor.play('potion');
        if (mine) {
          this.me.potions[e.kind] = e.left;
          this.me.potionAt = e.ready;
          if (e.kind === 'mana') this.vfx.mana(u.actor);
        }
        break;
      case 'grace':
        if (!u) break;
        this.vfx.pillar(u.actor.object.position, FX.holy.color, { radius: 0.8, height: 7, life: 1.1 });
        this.float(u, 'Grace', 'perfect');
        break;
      case 'down':
        if (!u) break;
        this.float(u, mine ? 'You are down' : `${u.name} is down`, 'hurt');
        sfx.down();
        break;
      case 'up':
        if (!u) break;
        this.vfx.pillar(u.actor.object.position, FX.heal.color, { radius: 0.7, height: 6, life: 0.9 });
        if (mine) Object.assign(this.me, { x: u.x, z: u.z });
        break;
      case 'pull':
        if (mine && Math.hypot(this.me.x - e.x, this.me.z - e.z) > 0.35) Object.assign(this.me, { x: e.x, z: e.z, dash: null });
        break;
      case 'deny':
        if (mine) this.onDeny(e);
        break;
      default:
    }
  }

  onStage({ stage }) {
    this.stage = stage;
    if (stage === 'won' || stage === 'lost') {
      for (const id of [...this.marks.keys()]) this.unwarn(id);
      this.shots.clear();
      this.over = true;
      if (stage === 'won') {
        this.at(net.now() + 0.5, () => {
          for (const u of this.units.values()) if (u.kind === 'hero' && !u.down) u.actor.play('victory');
          this.banner({ title: 'Floor cleared', tone: 'won' });
          sfx.win();
        });
      } else {
        this.banner({ title: 'You have fallen', tone: 'lost' });
        sfx.lose();
      }
    }
  }

  /** The result waits until the last blow has been seen. */
  end(result) {
    this.over = true;
    const shown = this.stage === 'won' ? 2600 : this.stage === 'lost' ? 1700 : 0;
    this.endTimer = setTimeout(() => {
      this.input?.clear();
      useFight.setState({ phase: 'over', result: result ?? { won: false, aborted: true, items: [], materials: {}, salvaged: {} }, offline: false, problem: null });
    }, shown);
  }

  answered({ perfect, ms }, word) {
    this.float(this.me.u, perfect ? 'Perfect' : word, perfect ? 'perfect' : 'good', ms ? `${ms} ms` : null);
    if (perfect) sfx.perfect();
  }

  onParried(e, u, mine) {
    const foe = this.units.get(e.by);
    if (e.blow) this.unwarn(e.blow);
    if (e.shot) this.shots.delete(e.shot);
    if (!u) return;
    const at = u.actor.at(0.65);
    if (foe) at.lerp(V.set(foe.x, at.y, foe.z), Math.min(0.5, 0.9 / Math.max(1, Math.hypot(foe.x - u.x, foe.z - u.z))));
    this.vfx.flare(at, '#ffe2a0', e.perfect ? 3.2 : 2, 0.18);
    this.vfx.emit({ at, n: e.perfect ? 46 : 24, color: '#ffc21f', power: 2.6, speed: 7.5, up: 2, life: 0.5, size: 0.05 });
    this.vfx.ring(at, '#ffe9a8', { to: e.perfect ? 2.6 : 1.6, life: 0.28, vertical: true, width: 0.12 });
    this.vfx.glow(at, '#ffd36a', 40);
    if (foe && !e.shot) {
      foe.actor.relax();
      foe.actor.play('hit');
      foe.actor.flash('#ffd36a', 1.2);
    }
    if (!mine) return;
    this.me.busyUntil = 0;
    this.me.lockUntil = 0;
    this.freeze = e.perfect ? 0.09 : 0.05;
    this.jolt(e.perfect ? 0.45 : 0.25);
    sfx.parry(e.perfect);
    this.float(u, e.perfect ? 'Perfect parry' : 'Parried', e.perfect ? 'perfect' : 'good', e.ms ? `${e.ms} ms` : null);
  }

  onDamage(e, u, mine) {
    if (!u) return;
    const by = this.units.get(e.by);
    if (u.kind === 'hero') {
      u.actor.flash('#ff3b4e', 1.3);
      if (!u.actor.clip || u.actor.clip === 'hit') u.actor.play('hit');
      this.vfx.emit({ at: u.actor.at(0.55), n: 18, color: '#ff4a5f', speed: 4, up: 1.6, life: 0.5, size: 0.055 });
      this.float(u, String(e.n), 'hurt');
      if (mine) {
        this.jolt(0.55);
        sfx.hurt();
        this.hurt.animate([{ opacity: 1 }, { opacity: 0 }], 420);
      }
      return;
    }
    const own = e.by === this.me?.id;
    if (e.dot) {
      this.vfx.tick(u.actor, e.dot);
      if (own) this.float(u, String(e.n), e.dot);
      return;
    }
    if (by && e.s) this.vfx.quietly(() => this.vfx.impact(SKILLS[e.s].fx, by.actor, u.actor));
    // A boss is hit all the time: a strong flash would drown the one that has to be answered.
    u.actor.flash('#ffffff', (e.crit ? 1.2 : 0.8) * (u.view.boss ? 0.35 : 1));
    if (!u.view.boss && !u.actor.blow) u.actor.play('hit');
    // Everyone's numbers at once would bury the warnings: allies' hits only spark.
    if (!own) return;
    this.float(u, String(e.n), e.crit ? 'crit' : 'damage');
    if (e.crit) this.jolt(0.12);
    sfx.hit(e.crit || SKILLS[e.s]?.poise > 7);
  }

  onDeny(e) {
    const m = this.me;
    if (e.what === 'dodge') Object.assign(m, { charges: e.charges, chargeAt: e.chargeAt });
    else if (SKILLS[e.what]) {
      m.ready[e.what] = e.ready;
      if (e.why === 'mana') this.float(m.u, 'Not enough mana', 'note');
    }
  }

  // ================================================================ warnings

  warn(b) {
    const foe = this.units.get(b.by);
    const gold = !!b.parry;
    const m = { ...b, foe, gold, track: !!b.track, turn: b.turn ?? 0, lit: false, landed: false, mark: b.s && new Mark(b.s, gold ? GOLD : RED, { gold }) };
    if (m.mark) this.root.add(m.mark.object);
    this.marks.set(b.id, m);
    if (foe && b.clip) foe.actor.threaten(b.clip, b.t0, b.flash, b.hit);
    if (b.go) this.carry(m, b.go);
  }
  /** The attacker travels with this blow: play it on the clock instead of waiting for snapshots. */
  carry(m, [x, z, a, b]) {
    if (m.foe) m.foe.override = { x0: null, z0: null, x1: x, z1: z, a, b, hop: m.track || m.s.k === 'line' ? 0 : 2.2 };
  }
  unwarn(id) {
    const m = this.marks.get(id);
    if (!m) return;
    m.mark?.dispose();
    this.marks.delete(id);
    if (m.foe && !m.foe.gone) {
      if (![...this.marks.values()].some((o) => o.foe === m.foe)) m.foe.actor.relax();
      if (m.foe.override && net.now() < m.foe.override.a) m.foe.override = null;
    }
  }

  updateMarks(now, time) {
    for (const [id, m] of this.marks) {
      const u = m.mark?.uniforms;
      if (m.track && m.foe && m.mark) {
        Object.assign(m.s, { x: m.foe.x, z: m.foe.z, yaw: m.foe.rawYaw + m.turn });
        m.mark.set(m.s);
      }
      if (!m.lit && now >= m.flash) {
        m.lit = true;
        this.flash(m);
      }
      if (!m.landed && now >= m.hit) {
        m.landed = true;
        this.blowLands(m);
      }
      if (now > m.hit + 0.18) {
        m.mark?.dispose();
        this.marks.delete(id);
        continue;
      }
      if (!u) continue;
      u.time.value = time;
      u.aiming.value = m.track && !m.lit ? 1 : 0;
      u.alpha.value = now > m.hit ? Math.max(0, 1 - (now - m.hit) / 0.18) : Math.min(1, (now - m.t0) / 0.12);
      u.lit.value = m.lit ? Math.exp(-(now - m.flash) * 9) + (now > m.hit ? 0.7 : 0) : 0;
      u.shut.value = m.lit ? Math.min(1, (now - m.flash) / (m.hit - m.flash)) : 0;
    }
  }

  flash(m) {
    if (!m.foe) return;
    const color = m.gold ? '#ffc21f' : '#ff2f49';
    m.foe.actor.flash(color, 1.5);
    if (m.clip) {
      const at = m.foe.actor.at(0.95);
      this.vfx.flare(at, color, 2.4 + m.foe.radius * 1.4, 0.22);
      if (now0 !== m.flash) sfx.flash(m.gold);
      now0 = m.flash;
    }
  }

  blowLands(m) {
    if (!m.s) return;
    const big = m.s.k !== 'line' && m.s.k !== 'cone';
    if (m.s.k === 'cone' && m.foe) this.swipe(m.foe.x, m.foe.z, m.s.yaw, m.s.r, m.s.arc, '#ffd9c0');
    if (m.s.k === 'circle') {
      V.set(m.s.x, 0, m.s.z);
      this.vfx.ring(V.clone().setY(0.07), '#ffb08a', { to: m.s.r, life: 0.32, width: 0.14 });
      if (m.sky) {
        this.vfx.pillar(V, '#ffcf8a', { radius: m.s.r * 0.45, height: 9, life: 0.35 });
        this.vfx.emit({ at: V.clone().setY(0.4), n: 16, color: '#ffb066', speed: 6, up: 3, life: 0.55, size: 0.06 });
      } else this.vfx.rubble(V, 6, m.s.r);
    }
    if (m.s.k === 'line') {
      const [fx, fz] = forward(m.s.yaw);
      for (let d = 1; d < Math.min(m.s.len, 22); d += 2.6) {
        const [x, z] = [m.s.x + fx * d, m.s.z + fz * d];
        if (Math.hypot(x, z) < ARENA_RADIUS) this.vfx.emit({ at: new THREE.Vector3(x, 0.15, z), n: 5, color: '#ff9a7a', speed: 3, up: 3.2, life: 0.45, size: 0.06, spread: m.s.w * 0.3 });
      }
    }
    if (big && m.clip) {
      sfx.slam();
      const near = Math.hypot(m.s.x - this.me.x, m.s.z - this.me.z);
      this.jolt(0.4 * Math.max(0.2, 1 - near / 14));
    } else if (m.clip) sfx.swing();
  }

  // ================================================================ what the player does

  /** A key or button went down. `stamp` is the event's own time. */
  press(what, stamp) {
    const m = this.me;
    if (!m || this.over || m.down || !net.online()) return;
    const at = Math.min(net.now(), net.at(stamp));
    if (what === 'dodge') this.dodge(at);
    else if (what === 'parry') this.parry(at);
    else if (what === 'health' || what === 'mana') {
      if (m.potions[what] < 1) return void this.float(m.u, `No ${what} draughts`, 'note');
      net.send({ t: 'potion', id: what });
    } else {
      const id = m.skills[Number(what.slice(-1))];
      if (id) this.cast(id, at, true);
    }
  }
  where() {
    return { x: Math.round(this.me.x * 1000) / 1000, z: Math.round(this.me.z * 1000) / 1000 };
  }

  dodge(at) {
    const m = this.me;
    if (m.charges < 1 || at < m.lastDodge + DODGE.gap) return;
    let [dx, dz] = this.input.move;
    const d = Math.hypot(dx, dz);
    // Standing still, step back from where you are looking.
    if (d < 0.2) [dx, dz] = forward(m.yaw + Math.PI);
    else [dx, dz] = [dx / d, dz / d];
    net.send({ t: 'dodge', ...this.where(), dx, dz, at });
    if (m.charges === m.maxCharges) m.chargeAt = at + DODGE.recharge;
    m.charges -= 1;
    m.lastDodge = at;
    const now = net.now();
    m.dash = { x: dx, z: dz, speed: DODGE.distance / DODGE.time, until: now + DODGE.time };
    m.rollYaw = Math.atan2(dx, dz);
    m.rollUntil = now + DODGE.time;
    m.u.actor.play('roll');
    this.puff(m.x, m.z, '#cdbfae', 8, 0.3);
    sfx.dodge();
  }

  parry(at) {
    const m = this.me;
    if (at < m.lockUntil) return;
    net.send({ t: 'parry', ...this.where(), yaw: m.yaw, at });
    m.lockUntil = at + PARRY.recover;
    m.busyUntil = Math.max(m.busyUntil, m.lockUntil);
    m.u.actor.play('parry');
    this.vfx.arc(m.u.actor.at(0.6), '#fff0c0', { size: 0.9, life: 0.18 });
    sfx.swing();
  }

  cast(id, at, pressed = false) {
    const m = this.me;
    const s = SKILLS[id];
    const now = net.now();
    if (now < m.busyUntil) {
      // Pressed a moment too soon: do it as soon as the hero is free.
      if (pressed) m.buffered = { id, until: now + 0.35 };
      return false;
    }
    if (now < (m.ready[id] ?? 0)) return false;
    if (m.mana < s.mana) {
      if (pressed) this.float(m.u, 'Not enough mana', 'note');
      return false;
    }
    const aim = this.aimPoint(s.range ?? 6);
    const yaw = aim ? yawTo(m.x, m.z, aim.x, aim.z) : m.yaw;
    let [tx, tz] = aim ? [aim.x, aim.z] : [m.x + forward(yaw)[0] * 4, m.z + forward(yaw)[1] * 4];
    const reach = Math.hypot(tx - m.x, tz - m.z);
    if (s.range && reach > s.range) [tx, tz] = [lerp(m.x, tx, s.range / reach), lerp(m.z, tz, s.range / reach)];
    [tx, tz] = clampToArena(tx, tz);
    net.send({ t: 'cast', skill: id, ...this.where(), yaw, tx, tz, at });
    m.yaw = yaw;
    m.mana -= s.mana;
    m.buffered = null;
    if (s.cd) m.ready[id] = at + s.cd;
    m.busyUntil = now + s.dur / m.pace;
    const hit = at + s.wind / m.pace;
    this.showCast(m.u, s, { x: m.x, z: m.z, yaw, tx, tz, at, hit });
    this.travel(s, yaw, tx, tz, hit);
    (s.kind === 'cone' || s.kind === 'dash' ? sfx.swing : sfx.cast)();
    return true;
  }

  /** Skills that carry the hero somewhere. */
  travel(s, yaw, tx, tz, hit) {
    const m = this.me;
    const now = net.now();
    const go = (x, z, dur) => {
      const d = Math.hypot(x - m.x, z - m.z);
      if (d > 0.05) m.dash = { x: (x - m.x) / d, z: (z - m.z) / d, speed: d / dur, until: now + dur };
    };
    if (s.kind === 'dash') {
      const [fx, fz] = forward(yaw);
      let d = s.range;
      // A bash stops at what it hits; a blade runs through.
      if (s.fx === 'impact') for (const f of this.foes()) {
        const along = (f.x - m.x) * fx + (f.z - m.z) * fz;
        const off = Math.abs((f.x - m.x) * fz - (f.z - m.z) * fx);
        if (along > 0 && off < f.radius + 0.6) d = Math.min(d, Math.max(0, along - f.radius - 0.6));
      }
      go(m.x + fx * d, m.z + fz * d, 0.2);
    } else if (s.kind === 'leap') go(tx, tz, Math.max(0.15, hit - now));
    else if (s.kind === 'blink') {
      const prey = this.nearest(tx, tz);
      if (!prey || Math.hypot(prey.x - m.x, prey.z - m.z) > s.range + 3) return;
      const [fx, fz] = forward(prey.yaw);
      const back = prey.radius + 1;
      this.puff(m.x, m.z, FX.shadow.spark, 22, 0.4);
      [m.x, m.z] = clampToArena(prey.x - fx * back, prey.z - fz * back);
      m.yaw = yawTo(m.x, m.z, prey.x, prey.z);
      this.puff(m.x, m.z, FX.shadow.spark, 22, 0.4);
    }
  }

  /** Animation and effects of a hero's skill, on time for its effect. */
  showCast(u, s, e) {
    const a = u.actor;
    const c = a.play(s.clip);
    // Fit the clip to the skill: it must reach its impact when the skill does.
    const lead = Math.max(0.02, e.hit - net.now());
    a.clipTime = Math.max(0, c.at - lead);
    const fx = FX[s.fx];
    const spot = V.set(e.tx, 0, e.tz).clone();
    if (s.kind === 'zone') {
      const land = e.hit + s.delay;
      const mark = new Mark({ k: 'circle', x: e.tx, z: e.tz, r: s.r }, new THREE.Color(fx.color), { order: 1 });
      mark.uniforms.alpha.value = 0.55;
      this.root.add(mark.object);
      this.later.push({ t: land - 0.42, fn: () => {
        const n = s.fx === 'starfall' ? 7 : 1;
        for (let i = 0; i < n; i++) {
          const r = i ? s.r * 0.7 : 0;
          this.vfx.bolt(spot, new THREE.Vector3(e.tx + Math.sin(i * 1.05) * r, 0.3, e.tz + Math.cos(i * 1.05) * r), s.fx);
        }
      } });
      this.later.push({ t: land, fn: () => {
        mark.dispose();
        this.vfx.ring(spot.clone().setY(0.08), fx.color, { to: s.r * 1.1, life: 0.55, width: 0.2 });
        this.vfx.pillar(spot, fx.color, { radius: s.r * 0.4, height: 8, life: 0.55 });
        this.vfx.emit({ at: spot.clone().setY(0.4), n: 40, color: fx.spark, speed: 7, up: 3.5, life: 0.8, size: 0.065 });
        this.jolt(0.3);
        sfx.slam();
      } });
      return;
    }
    this.at(e.hit, () => {
      if (u.down || this.closed) return;
      if (s.kind === 'cone') this.swipe(u.x, u.z, e.yaw, s.r, s.arc, fx.color, s.hits > 1);
      else if (s.kind === 'nova') this.vfx.quietly(() => this.vfx.launch(s.fx, a, []));
      else if (s.kind === 'dash') this.streak(e.x, e.z, u.x, u.z, fx.color);
      else if (s.kind === 'leap') {
        this.vfx.ring(spot.clone().setY(0.07), fx.color, { to: s.r * 1.1, life: 0.45, width: 0.2 });
        this.vfx.rubble(spot, 9, s.r);
        this.jolt(0.35);
        sfx.slam();
      } else if (s.kind === 'ally' || s.kind === 'allies') this.vfx.ring(a.at(0).setY(0.06), fx.color, { to: 2.6, life: 0.5, width: 0.08 });
      else if (s.kind === 'self') this.vfx.ring(a.at(0.5), fx.color, { to: 1.7, life: 0.4, width: 0.1, vertical: true });
    });
  }

  // ================================================================ aiming

  foes() {
    return [...this.units.values()].filter((u) => u.kind === 'foe' && !u.gone);
  }
  nearest(x, z) {
    let best = null;
    let least = Infinity;
    for (const f of this.foes()) {
      const d = Math.hypot(f.x - x, f.z - z) - f.radius;
      if (d < least) [best, least] = [f, d];
    }
    return best;
  }
  aimPoint() {
    const { aim } = this.input;
    if (aim && this.camera) {
      ray.setFromCamera({ x: (aim.x / this.size.width) * 2 - 1, y: 1 - (aim.y / this.size.height) * 2 }, this.camera);
      const p = ray.ray.intersectPlane(plane, V);
      if (p) return { x: p.x, z: p.z };
    }
    return this.nearest(this.me.x, this.me.z);
  }

  // ================================================================ every frame

  update(rawDt, time, camera, size) {
    if (this.closed) return;
    this.camera = camera;
    this.size = size;
    this.vfx.camera = camera;
    const dt = Math.min(rawDt, 0.05);
    const now = net.now();
    if (this.later.length) {
      const due = this.later.filter((l) => l.t <= now);
      if (due.length) {
        this.later = this.later.filter((l) => l.t > now);
        for (const l of due) l.fn();
      }
    }
    if (this.me) {
      if (this.input) this.steer(dt, now);
      this.follow(now, dt);
    }
    this.updateMarks(now, time);
    this.updateShots(now);
    this.updateRings(now);
    // A clean parry stops the animation, not the clock, for an instant.
    this.freeze = Math.max(0, (this.freeze ?? 0) - rawDt);
    const slow = this.freeze > 0 ? 0.08 : 1;
    for (const u of this.units.values()) u.actor.update(dt * slow, time, now);
    this.vfx.update(dt, time);
    this.moveCamera(dt, time);
    this.moveBars();
    for (const w of this.watchers) w(now);
  }

  steer(dt, now) {
    const m = this.me;
    m.down = m.u.down;
    if (m.charges < m.maxCharges && now >= m.chargeAt) {
      m.charges += 1;
      m.chargeAt += DODGE.recharge;
    }
    if (m.down || this.over || !net.online()) {
      m.u.actor.running = 0;
      return;
    }
    const aim = this.aimPoint();
    if (aim) m.yaw = yawTo(m.x, m.z, aim.x, aim.z);
    const [ix, iz] = this.input.move;
    let going = 0;
    if (m.dash && now < m.dash.until) {
      m.x += m.dash.x * m.dash.speed * dt;
      m.z += m.dash.z * m.dash.speed * dt;
    } else {
      m.dash = null;
      const speed = m.speed * (now < m.lockUntil ? 0.35 : now < m.busyUntil ? 0.5 : 1) * (this.reviving ? 0 : 1);
      m.x += ix * speed * dt;
      m.z += iz * speed * dt;
      going = Math.hypot(ix, iz);
      for (const f of this.foes()) {
        const d = Math.hypot(m.x - f.x, m.z - f.z);
        const room = f.radius * 0.85 + BODY * 0.6;
        if (d < room && d > 0.001) {
          m.x = f.x + ((m.x - f.x) / d) * room;
          m.z = f.z + ((m.z - f.z) / d) * room;
        }
      }
    }
    [m.x, m.z] = clampToArena(m.x, m.z);
    m.u.actor.running = going > 0.15 ? 1 : 0;

    if (m.buffered) {
      if (now > m.buffered.until) m.buffered = null;
      else if (now >= m.busyUntil) this.cast(m.buffered.id, now);
    } else if (this.input.held.has('attack') && now >= m.busyUntil) this.cast(m.skills[0], now);
    this.tendAllies();
    if (now - this.sentAt > 0.048) {
      this.sentAt = now;
      net.send({ t: 'in', ...this.where(), yaw: Math.round(m.yaw * 100) / 100, at: now });
    }
  }

  tendAllies() {
    const m = this.me;
    const fallen = [...this.units.values()].find((u) => u.kind === 'hero' && u.down && u.id !== m.id && Math.hypot(u.x - m.x, u.z - m.z) < REVIVE.range - 0.2);
    const near = fallen?.name ?? null;
    if (useFight.getState().reviving !== near) useFight.setState({ reviving: near });
    const want = fallen && this.input.held.has('revive') ? fallen.view.characterId : null;
    if (want === this.reviving) return;
    net.send({ t: 'revive', target: want ?? this.reviving, on: !!want });
    this.reviving = want;
  }

  /** Place everyone: this hero where the player put it, the rest between the two snapshots around a moment ago. */
  follow(now, dt) {
    const m = this.me;
    const then = now - 0.075 - Math.min(0.12, (net.ping() ?? 0) / 2000);
    let i = this.frames.length - 1;
    while (i > 0 && this.frames[i].t > then) i--;
    const a = this.frames[i];
    const b = this.frames[i + 1] ?? a;
    const k = a === b ? 0 : Math.min(1, Math.max(0, (then - a.t) / (b.t - a.t)));
    for (const u of this.units.values()) {
      const o = u.actor.object;
      if (u === m.u && !u.down) {
        Object.assign(u, { x: m.x, z: m.z });
        u.yaw = turnTo(u.yaw, now < (m.rollUntil ?? 0) ? m.rollYaw : m.yaw, 1 - Math.exp(-24 * dt));
      } else {
        const ra = a.rows.get(u.id) ?? b.rows.get(u.id);
        const rb = b.rows.get(u.id) ?? ra;
        if (ra && !u.gone) {
          const [px, pz] = [u.x, u.z];
          const v = u.override;
          if (v && now < v.b) {
            if (now >= v.a) {
              if (v.x0 === null) [v.x0, v.z0] = [u.x, u.z];
              const t = (now - v.a) / (v.b - v.a);
              const e = v.hop ? ease(t) : t;
              Object.assign(u, { x: lerp(v.x0, v.x1, e), z: lerp(v.z0, v.z1, e) });
              o.position.y = Math.sin(t * Math.PI) * v.hop;
            }
          } else {
            if (v && then > v.b) u.override = null;
            if (u.override) Object.assign(u, { x: v.x1, z: v.z1 });
            else Object.assign(u, { x: lerp(ra[1], rb[1], k), z: lerp(ra[2], rb[2], k) });
            o.position.y = 0;
          }
          const yaw = now < (u.rollUntil ?? 0) ? u.rollYaw : turnTo(ra[3], rb[3], k);
          u.yaw = turnTo(u.yaw, yaw, 1 - Math.exp(-20 * dt));
          const speed = Math.hypot(u.x - px, u.z - pz) / Math.max(dt, 0.001);
          u.pace = damp(u.pace ?? 0, speed, 12, dt);
          u.actor.running = u.pace > 0.6 && !u.override ? Math.min(1, u.pace / 3) : 0;
        }
      }
      o.position.x = u.x;
      o.position.z = u.z;
      o.rotation.y = u.yaw;
      // New arrivals climb out of the floor.
      if (u.risenAt !== undefined) {
        const t = Math.min(1, (now - u.risenAt) / 0.7);
        o.position.y = -(1 - ease(Math.max(0, t))) * u.actor.height;
        if (t >= 1) u.risenAt = undefined;
      }
    }
    this.footing.position.set(m.u.x, 0.04, m.u.z);
    const { aim } = this.input ?? {};
    const p = this.input && !this.over && !m.down ? this.aimPoint() : null;
    this.reticle.visible = !!p && !aim;
    if (p && !aim) {
      this.reticle.position.set(p.x, 0.05, p.z);
      this.reticle.scale.setScalar((p.radius ?? 0.5) * 1.35);
    }
  }

  moveCamera(dt, time) {
    const { camera, size } = this;
    if (this.me) {
      const lean = this.boss && !this.boss.gone ? this.boss : null;
      const tx = lean ? lerp(this.me.x, lean.x, 0.36) : this.me.x * 0.85;
      // Aim a little below the middle: the controls cover the bottom of the screen.
      const tz = (lean ? lerp(this.me.z, lean.z, 0.42) : this.me.z * 0.85) + 1.1;
      this.focus.x = damp(this.focus.x, tx, 5, dt);
      this.focus.z = damp(this.focus.z, tz, 5, dt);
    }
    // Narrow screens step back so an attack from the side is still seen coming.
    const back = Math.min(1.5, Math.max(1, 1.25 / Math.max(0.5, size.width / size.height)));
    // On a phone held sideways the buttons cover the right side: keep the action left of them.
    const aside = this.input?.touch && size.width > size.height ? 1.7 : 0;
    camera.position.set(this.focus.x + aside + VIEW.x * back, VIEW.y * back, this.focus.z + VIEW.z * back);
    if (this.shake > 0.004) {
      camera.position.x += Math.sin(time * 71) * this.shake * 0.24;
      camera.position.y += Math.sin(time * 83 + 1) * this.shake * 0.2;
      this.shake *= Math.exp(-7.5 * dt);
    }
    camera.lookAt(this.focus.x + aside, 0.4, this.focus.z);
    camera.updateMatrixWorld();
  }
  jolt(amount) {
    if (!this.calm) this.shake = Math.min(1.1, Math.max(this.shake, amount));
  }

  updateShots(now) {
    let n = 0;
    for (const [id, s] of this.shots) {
      if (now > s.until) {
        this.shots.delete(id);
        continue;
      }
      if (now < s.born || n >= MAX_SHOTS) continue;
      const age = now - s.born;
      const x = s.x + s.vx * age;
      const z = s.z + s.vz * age;
      const speed = Math.hypot(s.vx, s.vz);
      Q.setFromUnitVectors(UP, V.set(s.vx / speed, 0, s.vz / speed));
      M.compose(V.set(x, 0.75, z), Q, S.set(s.r * 1.15, s.r * (s.foe ? 1.5 : 2.6), s.r * 1.15));
      this.shotMesh.setMatrixAt(n, M);
      this.shotMesh.setColorAt(n, s.color);
      M.compose(V.set(x, 0.045, z), Q.identity(), S.setScalar(s.foe ? s.r * 1.25 : 0.0001));
      this.shotMarks.setMatrixAt(n, M);
      n++;
    }
    this.shotMesh.count = n;
    this.shotMarks.count = n;
    if (!n) return;
    this.shotMesh.instanceMatrix.needsUpdate = true;
    this.shotMesh.instanceColor.needsUpdate = true;
    this.shotMarks.instanceMatrix.needsUpdate = true;
  }

  updateRings(now) {
    for (const [id, r] of this.rings) {
      if (now > r.until || r.foe?.gone) {
        this.dropRing(r);
        this.rings.delete(id);
        continue;
      }
      const radius = r.r0 + r.speed * Math.max(0, now - r.born);
      r.wall.visible = now >= r.born;
      r.wall.scale.set(radius, 1, radius);
      r.mark.uniforms.alpha.value = now >= r.born ? 1 : 0;
      r.mark.set({ k: 'ring', x: r.x, z: r.z, r: radius, w: r.width });
    }
  }
  dropRing(r) {
    r.wall.removeFromParent();
    r.wall.geometry.dispose();
    r.wall.material.dispose();
    r.mark.dispose();
  }

  // ================================================================ small effects

  buildShots() {
    // Unlit, so that shots glow in any light; each face gets its own shade to keep them solid.
    const gem = new THREE.OctahedronGeometry(1, 0);
    const n = gem.attributes.normal;
    gem.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n.count * 3 }, (_, i) => {
      const v = (i / 3) | 0;
      return 0.75 + 0.35 * n.getY(v) + 0.3 * n.getZ(v) - 0.2 * n.getX(v);
    }), 3));
    this.shotMesh = new THREE.InstancedMesh(gem, new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: true }), MAX_SHOTS);
    this.shotMarks = new THREE.InstancedMesh(new THREE.RingGeometry(0.72, 1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2f49', transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }), MAX_SHOTS);
    this.shotMesh.setColorAt(0, FOE_SHOT);
    for (const m of [this.shotMesh, this.shotMarks]) {
      m.count = 0;
      m.frustumCulled = false;
      this.root.add(m);
    }
  }
  buildReticle() {
    this.reticle = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f1e7d3', transparent: true, opacity: 0.55, depthWrite: false }));
    this.reticle.visible = false;
    this.root.add(this.reticle);
  }
  puff(x, z, color, n, spread) {
    this.vfx.emit({ at: new THREE.Vector3(x, 0.6, z), n, color, power: 1.5, speed: 2.4, up: 1.8, gravity: -0.4, drag: 2.4, life: 0.7, size: 0.06, spread });
  }
  /** The path of a blade: a flat sector sweeping across its arc. */
  swipe(x, z, yaw, r, arc, color, twice = false) {
    for (let i = 0; i < (twice ? 2 : 1); i++) {
      const dir = i ? -1 : 1;
      const geo = new THREE.RingGeometry(r * 0.45, r, 20, 1, Math.PI / 2 - arc / 2, arc).rotateX(-Math.PI / 2);
      const mat = glowMaterial(color, 0.95, { transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.85 + i * 0.12, z);
      this.vfx.add(mesh, 0.2, (k) => {
        const e = 1 - (1 - k) ** 2;
        mesh.rotation.y = yaw + Math.PI + dir * arc * 0.35 * (1 - e);
        const count = geo.index.count;
        const n = Math.max(6, Math.floor((count * (0.35 + 0.65 * e)) / 6) * 6);
        geo.setDrawRange(dir > 0 ? count - n : 0, n);
        mat.opacity = 0.55 * (1 - k) ** 1.3;
      }, i * 0.08);
    }
  }
  streak(x0, z0, x1, z1, color) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.3) return;
    const mat = glowMaterial(color, 1, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, len).rotateX(-Math.PI / 2), mat);
    mesh.position.set((x0 + x1) / 2, 0.8, (z0 + z1) / 2);
    mesh.rotation.y = yawTo(x0, z0, x1, z1);
    this.vfx.add(mesh, 0.28, (k) => {
      mesh.scale.x = 1 - k;
      mat.opacity = 0.8 * (1 - k);
    });
  }

  // ================================================================ HTML over the scene

  project(p) {
    const v = p.project(this.camera);
    return { x: ((v.x + 1) / 2) * this.size.width, y: ((1 - v.y) / 2) * this.size.height };
  }
  float(u, text, tone, small = null) {
    if (!u || !this.camera || this.layer.childElementCount > 70) return;
    const p = this.project(u.actor.at(tone === 'damage' || tone === 'crit' ? 0.75 : 1.05));
    const el = document.createElement('div');
    el.className = `fight-float is-${tone}`;
    el.textContent = text;
    if (small) {
      const s = document.createElement('small');
      s.textContent = small;
      el.append(s);
    }
    const loose = tone === 'damage' || tone === 'crit' ? 60 : 0;
    el.style.left = `${(p.x + (Math.random() - 0.5) * loose).toFixed(0)}px`;
    el.style.top = `${(p.y + (Math.random() - 0.5) * loose * 0.4).toFixed(0)}px`;
    el.addEventListener('animationend', () => el.remove());
    this.layer.append(el);
  }
  moveBars() {
    for (const u of this.units.values()) {
      if (!u.bar || u.gone) continue;
      const p = this.project(u.actor.at(1).setY(u.actor.object.position.y + u.actor.height + 0.25));
      u.bar.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  refreshHud(all = false) {
    const { me: m } = this;
    if (!m) return;
    const u = m.u;
    m.mana = u.res;
    const heroes = [...this.units.values()].filter((h) => h.kind === 'hero' && h !== u);
    const boss = [...this.units.values()].find((x) => x.view.boss && !x.gone) ?? null;
    if (all && boss) this.boss = boss;
    useFight.setState({
      me: {
        id: m.id, name: u.name, classId: m.classId, level: u.view.level, skills: m.skills, hp: u.hp, maxHp: u.maxHp, mana: u.res, maxMana: m.stats.mana, shield: u.shield,
        charges: m.charges, maxCharges: m.maxCharges, health: m.potions.health, manaPotions: m.potions.mana, focus: has(u.bits, 'focus'), down: u.down, revive: u.revive,
      },
      allies: heroes.map((h) => ({ id: h.id, name: h.name, classId: h.view.classId, level: h.view.level, hp: h.hp, maxHp: h.maxHp, shield: h.shield, down: h.down, offline: !!(h.bits & FLAG.offline), revive: h.revive })),
      boss: boss && { name: boss.name, title: ENEMIES[boss.view.enemyId].title, hp: boss.hp, maxHp: boss.maxHp, brk: boss.res, broken: !!(boss.bits & FLAG.broken), wounded: !!(boss.bits & FLAG.wounded), statuses: STATUS_ORDER.filter((s) => has(boss.bits, s)) },
    });
  }
}
/** Flashes that share a moment make one sound. */
let now0 = -1;
