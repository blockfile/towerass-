/**
 * What lasts in a fight: songs, ground that belongs to heroes, and the signs of a status on whoever carries it.
 *   auras.field(e), auras.endField(id), auras.song(e), auras.endSong(by, s)   from the server's events
 *   auras.shield(u, share)   the dome of a shield;  auras.me   the player's own unit: what others wear is fainter
 *   auras.update(now, dt, units)   once a frame
 */
import * as THREE from 'three';
import { SKILLS } from '@ascension/shared';
import { stretch } from '../three/decals.js';
import { fxOf } from '../three/spells.js';
import { richness } from '../three/vfxGrand.js';
import { Ailments } from './ailments.js';
import { BuffAuras } from '../three/buffAuras.js';

const UP = new THREE.Vector3(0, 1, 0);
const FORE = new THREE.Vector3(0, 0, 1);
const V = new THREE.Vector3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp01 = (n) => Math.min(1, Math.max(0, n));
/** Small lights that rise from someone with a blessing: colour, upward speed, gravity. */
const MOTES = {
  regen: ['#7fe8a4', 1.5, -0.8], might: ['#ffb47a', 1.7, -0.6], keen: ['#ffe6a8', 1.3, -0.6], swift: ['#9fdcff', 0.7, 0], tempo: ['#b9a8ff', 1.2, -0.5], flow: ['#7fc0ff', 1.2, -0.5], guard: ['#a4bcf0', 0.8, 0],
};
const MOTE_IDS = Object.keys(MOTES);

export class Auras {
  constructor(vfx, calm = false) {
    this.vfx = vfx;
    this.ailments = new Ailments(vfx, calm);
    this.blessings = new BuffAuras(vfx.object);
    this.fields = new Map();
    this.songs = new Map();
    this.inside = (x, z) => Math.hypot(x, z) < 12.4;
    this.worn = new Map();
    this.me = null;
  }

  // ================================================================ ground

  field(e, own) {
    this.endField(e.id);
    const fx = fxOf(SKILLS[e.s].fx);
    const kind = fx.field ?? 'light';
    const rich = richness(e.l);
    const f = { ...e, kind, fx, own, rich, parts: [], owed: 0 };
    f.floor = this.vfx.ground.add(kind, { at: e, reach: e.r, color: kind === 'light' && SKILLS[e.s].fx !== 'spring' ? '#b4f0c8' : fx.ground, power: 1 + rich * 0.06 });
    if (kind === 'cinder') for (let i = 0; i < 7 + rich * 2; i++) f.parts.push(...this.fire(f, i, 7 + rich * 2));
    if (kind === 'light') f.parts.push(this.vfx.pillars.add({ at: { x: e.x, y: 0, z: e.z }, color: '#d8fae0', power: 0.16, size: new THREE.Vector3(e.r * 0.95, 4.5, e.r * 0.95) }));
    this.fields.set(e.id, f);
  }
  /** One fire: three orange tongues close together and their bright heart before them. Fire stands up; what an enemy threatens lies flat. */
  fire({ x, z, r }, i, n) {
    const a = i * 2.4;
    const d = r * 0.82 * Math.sqrt((i + 0.4) / n);
    const at = { x: x + Math.sin(a) * d, y: 0, z: z + Math.cos(a) * d };
    const height = rnd(1.35, 1.75) * (1.15 - d / r / 2);
    const tongue = (color, power, tall, wide, dx, dz) => {
      const phase = rnd(0, 9);
      let t = phase;
      return this.vfx.spears.add({ at: { ...at, x: at.x + dx, z: at.z + dz }, color, power, step: (o, _, dt) => {
        t += dt;
        const lick = 0.68 + 0.32 * Math.sin(t * 9) * Math.sin(t * 5.3 + phase);
        o.q.setFromEuler(E.set(Math.sin(t * 3.1) * 0.1, phase, Math.cos(t * 2.7) * 0.1 - dx * 0.7));
        o.s.set(wide * (1.2 - lick * 0.4), tall * lick, wide * (1.2 - lick * 0.4)).multiplyScalar(o.fade);
      } });
    };
    return [
      tongue('#ff6a1e', 1.2, height, 0.52, 0, 0), tongue('#ff8a2a', 1.2, height * 0.62, 0.4, -0.24, 0.08), tongue('#ff8a2a', 1.2, height * 0.7, 0.4, 0.22, 0.1),
      tongue('#ffe08a', 1.4, height * 0.5, 0.32, 0, 0.26),
    ];
  }
  endField(id) {
    const f = this.fields.get(id);
    if (!f) return;
    for (const o of [f.floor, ...f.parts]) if (o) o.gone = true;
    this.fields.delete(id);
  }
  tendField(f, now, dt) {
    const fade = clamp01((now - f.born) / 0.35) * clamp01((f.until - now) / 0.5) * (f.own ? 1 : 0.75);
    for (const o of [f.floor, ...f.parts]) if (o) o.fade = Math.max(0.003, fade);
    f.owed += dt * f.r * (f.own ? 1 : 0.5) * (1 + f.rich * 0.45) * clamp01(fade * 2);
    while (f.owed > 0.12) {
      f.owed -= 0.12;
      const a = rnd(0, Math.PI * 2);
      const d = f.r * 0.92 * Math.sqrt(Math.random());
      V.set(f.x + Math.sin(a) * d, 0.1, f.z + Math.cos(a) * d);
      if (f.kind === 'venom') {
        this.vfx.emit({ at: V, n: 0.8, color: '#a4ec7a', power: 1.3, speed: 0.3, up: 1.3, gravity: -0.3, life: 0.9, size: 0.05 });
        if (Math.random() < 0.13) this.vfx.puff(V.setY(0.35), '#4f8a44', { n: 1, r: 0.85, spread: 0.2, life: 1.5, rise: 0.35, opacity: 0.34 });
      } else if (f.kind === 'cinder') this.vfx.emit({ at: V, n: 0.9, color: '#ffa048', power: 1.7, speed: 0.5, up: 2.6, gravity: -0.8, life: 0.9, size: 0.045 });
      else if (f.kind === 'snow') {
        const slant = V.set(-0.5, -1, 0.25).clone();
        this.vfx.emit({ at: { x: f.x + Math.sin(a) * d + 1.4, y: rnd(2, 4), z: f.z + Math.cos(a) * d - 0.7 }, n: 3.2, color: '#e4f6ff', power: 1.1, speed: 4.4, dir: slant, up: 0, gravity: 1, drag: 0.2, life: 0.75, size: 0.055, spread: 0.6 });
        if (Math.random() < 0.05) this.vfx.puff({ x: f.x + Math.sin(a) * d, y: 0.6, z: f.z + Math.cos(a) * d }, '#9fc4e4', { n: 1, r: 1.1, spread: 0.2, life: 1.1, rise: 0.1, opacity: 0.24 });
      } else this.vfx.emit({ at: V, n: 0.6, color: '#c4f8d4', power: 1.4, speed: 0.2, up: 1.6, gravity: -0.5, life: 1.2, size: 0.045 });
    }
  }

  // ================================================================ songs

  song(e, own) {
    const key = `${e.by}:${e.s}`;
    const old = this.songs.get(key);
    if (old) return void Object.assign(old, e);
    const { color, ground } = fxOf(SKILLS[e.s].fx);
    const o = { ...e, own, color, owed: 0, turn: rnd(0, 6), beat: 0, fade: 0, notes: [] };
    o.floor = this.vfx.ground.add('song', { at: { x: 0, z: 0 }, reach: e.r, color: ground, power: own ? 1 : 0.8 });
    for (let i = 0; i < 7 + richness(e.l) * 3; i++) o.notes.push(this.vfx.notes.add({ at: { x: 0, y: 0.5, z: 0 }, color: o.color, power: own ? 1.05 : 0.8, face: true, size: 0.26 }));
    this.songs.set(key, o);
  }
  endSong(by, s) {
    const o = this.songs.get(`${by}:${s}`);
    if (o) o.until = Math.min(o.until, o.now ?? 0);
  }
  dropSong(key, o) {
    for (const x of [o.floor, ...o.notes]) if (x) x.gone = true;
    this.songs.delete(key);
  }
  tendSong(key, o, now, dt, units) {
    const u = units.get(o.by);
    o.now = now;
    // A song that has ended rings out for a moment.
    const want = u && !u.down && now >= o.born && now < o.until ? 1 : 0;
    if (want) u.actor.song = true;
    o.fade += (want - o.fade) * (1 - Math.exp(-7 * dt));
    if (!u || (!want && now > o.born && o.fade < 0.02)) return this.dropSong(key, o);
    // The new song of the same bard has the outer ring; the one fading away moves inward.
    const older = [...this.songs.values()].some((x) => x !== o && x.by === o.by && x.born > o.born);
    const reach = o.r - (older ? 0.95 : 0);
    const fade = o.fade * (older ? 0.55 : 1);
    o.turn += dt * 0.22;
    if (o.floor) {
      o.floor.p.set(u.x, o.floor.p.y, u.z);
      o.floor.fade = Math.max(0.003, fade);
      stretch(o.floor, reach);
    }
    o.notes.forEach((n, i) => {
      if (!n) return;
      const a = o.turn + (i / o.notes.length) * Math.PI * 2;
      n.p.set(u.x + Math.sin(a) * (reach - 0.4), 0.42 + 0.16 * Math.sin(o.turn * 9 + i * 1.7), u.z + Math.cos(a) * (reach - 0.4));
      n.roll = Math.sin(o.turn * 7 + i) * 0.3;
      n.s.setScalar(this.inside(n.p.x, n.p.z) ? 0.3 * fade : 0);
    });
    // The bard is the one the notes come from.
    o.owed += dt * fade;
    if (o.owed > 0.55 && !older) {
      o.owed = 0;
      this.vfx.chime(u.actor.at(1.02), o.color, { n: 1, speed: 0.5, up: 0.9, life: 1.2, size: 0.27, spread: 0.25 });
    }
  }

  // ================================================================ on people

  wornBy(u) {
    let w = this.worn.get(u);
    if (!w) this.worn.set(u, (w = { owed: rnd(0, 0.3), turn: rnd(0, 6), next: 0 }));
    return w;
  }
  /** Keep one item for as long as `on` holds. */
  keep(w, name, on, make) {
    if (on && (!w[name] || w[name].gone)) w[name] = make();
    else if (!on && w[name]) {
      w[name].gone = true;
      w[name] = null;
    }
    return w[name];
  }

  shield(u, share) {
    const w = this.wornBy(u);
    const a = u.actor;
    if (share <= 0) {
      if (w.dome) this.vfx.emit({ at: a.at(0.5), n: 18, color: '#7fe6d2', speed: 3.2, size: 0.045, spread: a.height * 0.35 });
      return void this.keep(w, 'dome', false);
    }
    this.keep(w, 'dome', true, () => this.vfx.domes.add({ at: a.at(0.5), color: '#8ff0dc', look: [0, 0, 0, 0], state: [1, share, 1, 0], size: 1 }));
    if (!w.dome) return;
    Object.assign(w.dome.state, { 1: share, 2: 1 });
    w.dome.fade = u === this.me ? 0.85 : 0.5;
  }

  /** `has(id)` tells whether the unit carries a status, `value(id)` how strong it is. */
  tendUnit(u, now, dt, units) {
    const w = this.wornBy(u);
    const a = u.actor;
    const on = (id) => !u.down && !u.gone && u.has(id);
    w.turn += dt;
    if (w.dome) {
      const r = Math.max(a.height * 0.62, a.radius * 1.5);
      w.dome.state[2] = Math.max(0, w.dome.state[2] - dt * 2);
      a.at(0.5, w.dome.p);
      w.dome.s.setScalar(r * (1 + w.dome.state[2] * 0.1));
      w.dome.q.setFromAxisAngle(UP, w.turn * 0.25);
    }
    for (let i = 0; i < 3; i++) {
      const k = this.keep(w, `kite${i}`, on('aegis') && i < Math.max(1, u.value('aegis')), () => this.vfx.kites.add({ at: a.at(0.5), color: '#b8ccff', power: 1.05 }));
      if (!k) continue;
      const turn = w.turn * 1.5 + (i * Math.PI * 2) / Math.max(1, u.value('aegis'));
      k.p.set(a.object.position.x + Math.sin(turn) * 0.95, a.height * 0.5 + Math.sin(w.turn * 2.4) * 0.06, a.object.position.z + Math.cos(turn) * 0.95);
      k.q.setFromAxisAngle(UP, turn);
      k.s.setScalar(0.95 * Math.min(1, k.age * 5));
    }
    const mark = this.keep(w, 'mark', on('mark'), () => this.vfx.air.add('mark', { at: a.at(1), reach: 0.36 + a.radius * 0.12, color: '#f0a0ff', power: 1.2, face: true }));
    if (mark) {
      mark.p.set(a.object.position.x, a.object.position.y + a.height + (u.bar ? 2.3 : 0.55), a.object.position.z);
      mark.s.setScalar(mark.look[1] * 1.14 * (1 + 0.9 * Math.max(0, 1 - mark.age * 5)));
    }
    this.ailments.wear(u, w, this.keep, now, dt);
    this.bond(u, w, on('oath'), units);

    // Heroes wear their own blessing art. Keep the small motes for monsters.
    if (u.kind === 'hero') return;
    w.owed += dt;
    if (w.owed < 0.2) return;
    w.owed = 0;
    for (let i = 0; i < MOTE_IDS.length; i++) {
      const id = MOTE_IDS[(w.next + i) % MOTE_IDS.length];
      if (!on(id)) continue;
      w.next = (w.next + i + 1) % MOTE_IDS.length;
      const [color, up, gravity] = MOTES[id];
      this.vfx.emit({ at: a.at(0.12), n: 1.3, color, power: 1.5, speed: 0.25, up, gravity, life: 0.85, size: 0.04, spread: a.radius * 1.2 });
      break;
    }
  }
  /** The oath of a warrior: links that run from the one protected to the one who takes the blows. */
  bond(u, w, on, units) {
    const by = units.get(u.st.get('oath')?.by);
    const o = this.keep(w, 'bond', on && by && by !== u && !by.down, () => this.vfx.air.add('beam', { at: u, reach: 0.24, a: 1, b: 1, c: 1, color: '#a8c4ff', power: 1.6 }));
    if (!o) return;
    const [dx, dz] = [by.x - u.x, by.z - u.z];
    const len = Math.max(0.1, Math.hypot(dx, dz) - 0.7);
    o.p.set((u.x + by.x) / 2, 0.95, (u.z + by.z) / 2);
    o.q.setFromUnitVectors(FORE, V.set(dx, 0, dz).normalize());
    o.s.set(0.24, 1, len / 2);
    o.look[2] = len / 2;
  }

  update(now, dt, units) {
    this.ailments.shapes.update(dt);
    for (const f of [...this.fields.values()]) {
      if (now > f.until) {
        if (f.fx.expire) this.vfx.dimly(f.own ? 1 : .42, 1, () => f.fx.expire(this.vfx, { spot: f, s: f }));
        this.endField(f.id);
      } else this.tendField(f, now, dt);
    }
    for (const [key, o] of [...this.songs]) this.tendSong(key, o, now, dt, units);
    for (const u of units.values()) this.tendUnit(u, now, dt, units);
  }
  /** Light runs through the ice of someone. */
  charge(u) {
    this.ailments.charge(this.wornBy(u));
  }
  forget(u) {
    const w = this.worn.get(u);
    if (!w) return;
    if (u.gone && w.ice) this.ailments.crumble(u, 1.6);
    for (const o of Object.values(w)) if (o && typeof o === 'object') o.gone = true;
    this.worn.delete(u);
  }
  clear() {
    this.blessings.clear();
    for (const id of [...this.fields.keys()]) this.endField(id);
    for (const [key, o] of [...this.songs]) this.dropSong(key, o);
    for (const u of [...this.worn.keys()]) this.forget(u);
  }
}
