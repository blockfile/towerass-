/**
 * An Actor is any creature on screen: it owns a model, plays clips, moves, flashes when hit and dissolves when it dies.
 *
 * Models come from two builders:
 *   humanoid.js  jointed rigs posed by keyframes
 *   monsters.js  MONSTERS[model]() -> { object, materials, height, radius, animate(p) }
 *     object     THREE.Group with its feet at y = 0, facing +Z
 *     materials  lit materials (their emissive is used for hit flashes)
 *     height     top of the model, for name plates;  radius: footprint on the ground
 *     animate(p) poses the model every frame. p = {
 *       time     seconds, for idle motion
 *       attack   -1 = fully wound up, +1 = moment of impact, 0 = rest
 *       heavy    true while the running attack is a heavy one
 *       leap     true while the running attack is a leap or a dash
 *       cast     0..1 how far into a spell gesture
 *       guard    0..1 bracing
 *       hit      0..1 recoil, 1 right after being struck
 *       death    0..1 collapse
 *       past     0..1 how much of the time after the impact is over; 0 before it
 *       walk     0..1 how briskly it is on its way
 *       stride   way covered on the ground so far, in the model's own units: feet that follow it do not skate
 *     }
 */
import * as THREE from 'three';
import { ENEMIES, ITEM_TEMPLATES } from '@ascension/shared';
import { circleShadow } from './textures.js';
import { buildGatekeeper, buildHero, buildHollow, buildPriest, clipOf, poseHumanoid, windupOf } from './humanoid.js';
import { damp, disposeTree, ease } from './kit.js';
import { MONSTERS } from './monsters.js';

const HUMANOIDS = { hollow: buildHollow, gatekeeper: buildGatekeeper, priest: buildPriest };
export const CLASS_MODELS = ['warrior', 'assassin', 'mage', 'cleric', 'bard'];
/** Display size of the humanoid enemies, before the scale each enemy brings itself. */
const SCALE = { gatekeeper: 1.2, priest: 1.2 };
/** No boss may hide the arena behind itself. */
const TALLEST = 4.7;
const WIDEST = 2.4;

/** Timing of clips on non-humanoid models: total seconds, moment of impact, and what they drive. */
const MONSTER_CLIPS = {
  attack: { dur: 0.7, at: 0.32, drive: 'attack' },
  flurry: { dur: 0.7, at: 0.32, drive: 'attack' },
  spin: { dur: 0.8, at: 0.4, drive: 'attack' },
  leap: { dur: 0.8, at: 0.4, drive: 'attack', hop: 0.7 },
  heavy: { dur: 1.05, at: 0.55, drive: 'attack', heavy: true },
  cast: { dur: 0.95, at: 0.45, drive: 'cast' },
  castBig: { dur: 1.25, at: 0.7, drive: 'cast' },
  guard: { dur: 1, at: 0.35, drive: 'guard' },
  hit: { dur: 0.4, at: 0, drive: 'hit' },
  death: { dur: 1, at: 0.6, drive: 'death', hold: true },
};

function envelope(c, t) {
  if (c.drive === 'attack') {
    const wind = c.at * 0.6;
    if (t < wind) return -ease(t / wind);
    if (t < c.at) return -1 + 2 * ease((t - wind) / (c.at - wind));
    return 1 - ease(Math.min(1, (t - c.at) / (c.dur - c.at)));
  }
  if (c.drive === 'hit') return 1 - ease(Math.min(1, t / c.dur));
  if (c.hold) return ease(Math.min(1, t / c.dur));
  return t < c.at ? ease(t / c.at) : 1 - ease(Math.min(1, (t - c.at) / (c.dur - c.at)));
}

/** What a hero wears, reduced to what the model needs. */
export function lookOf(items = []) {
  const look = {};
  for (const i of items) if (i.equipped !== false) look[i.slot] = { rarity: i.rarity, enhance: i.enhance, region: ITEM_TEMPLATES[i.templateId].region };
  return look;
}

function buildModel(kind, look) {
  if (CLASS_MODELS.includes(kind)) return { humanoid: true, ...buildHero(kind, look), size: 1 };
  const e = ENEMIES[kind];
  const model = e?.model ?? kind;
  const style = { palette: e?.palette, adorn: e?.adorn };
  const built = CLASS_MODELS.includes(model) ? { humanoid: true, ...buildHero(model, BOSS_GEAR, style) }
    : HUMANOIDS[model] ? { humanoid: true, ...HUMANOIDS[model](style) }
      : MONSTERS[model](style);
  const size = (SCALE[model] ?? 1) * (e?.scale ?? 1);
  return { ...built, size: Math.min(size, TALLEST / built.height, WIDEST / (built.radius ?? 0.45)) };
}
const worn = { rarity: 'epic', enhance: 10, region: 'unknown' };
const BOSS_GEAR = { weapon: worn, armor: worn, helmet: worn, gloves: worn, boots: worn };

const FLASH = new THREE.Color();

export class Actor {
  constructor(kind, { look, scale = 1, elite = false, phase = 0 } = {}) {
    this.kind = kind;
    this.elite = elite;
    this.object = new THREE.Group();
    this.pivot = new THREE.Group();
    this.object.add(this.pivot);
    this.scale = scale;
    this.phase = phase;
    this.home = new THREE.Vector3();
    this.homeYaw = 0;
    this.clip = null;
    this.clipTime = 0;
    this.flashLevel = 0;
    this.flashColor = new THREE.Color('#ffffff');
    this.move = null;
    this.moving = 0;
    this.stride = 0;
    this.trail = { x: 0, z: 0 };
    this.tired = 0;
    this.fade = 0;
    this.dead = false;
    this.blow = null;
    this.running = 0;
    /** Set to true every frame while a bard's song sounds: the hands keep playing. */
    this.song = false;
    this.playing = 0;
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: circleShadow(), transparent: true, depthWrite: false, opacity: 0.55, color: '#0d0716' }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.015;
    this.shadow.renderOrder = 1;
    this.object.add(this.shadow);
    this.setLook(look);
  }

  setLook(look) {
    if (this.model) {
      this.pivot.remove(this.model.object);
      disposeTree(this.model.object);
    }
    this.model = buildModel(this.kind, look);
    const s = this.scale * (this.model.size ?? 1);
    this.pivot.scale.setScalar(s);
    this.pivot.add(this.model.object);
    this.height = this.model.height * s;
    this.radius = (this.model.radius ?? 0.45) * s;
    this.shadow.scale.setScalar(this.radius * 3.2);
    this.base = this.model.materials.map((m) => ({ m, color: m.emissive.clone(), power: m.emissiveIntensity }));
    if (this.elite) for (const b of this.base) Object.assign(b, { color: new THREE.Color('#ff5a2c'), power: 0.16 });
    this.applyFlash();
  }

  place(x, z, yaw = 0) {
    this.home.set(x, 0, z);
    this.homeYaw = yaw;
    this.object.position.copy(this.home);
    this.object.rotation.y = yaw;
    return this;
  }

  clipInfo(name) {
    return this.model.humanoid ? clipOf(this.model, name) : (MONSTER_CLIPS[name] ?? MONSTER_CLIPS.attack);
  }

  /**
   * Hold an attack at full wind-up from t0, and land it exactly at `hit`. Times are on the clock given to update().
   */
  threaten(clip, t0, flash, hit) {
    if (this.dead || !clip) return;
    const c = this.clipInfo(clip);
    this.clip = clip;
    this.blow = { t0, flash, hit, clip, wind: this.model.humanoid ? windupOf(c) : c.at * 0.6, at: c.at, dur: c.dur };
  }
  /** Let go of a held attack. */
  relax() {
    if (!this.blow) return;
    this.blow = null;
    this.clip = null;
  }
  /** Where the running clip should be at time `now` for the blow to land on time. */
  blowTime(now) {
    const b = this.blow;
    const swing = Math.min(0.15, (b.hit - b.flash) * 0.55);
    if (now < b.hit - swing) return b.wind * ease(Math.min(1, Math.max(0, (now - b.t0) / 0.3)));
    if (now < b.hit) return b.wind + (b.at - b.wind) * ((now - b.hit + swing) / swing) ** 2;
    return b.at + (now - b.hit);
  }

  /** Start a clip. Returns its length and the moment of impact, in seconds. */
  play(name) {
    if (this.dead && name !== 'death') return { dur: 0, at: 0 };
    this.clip = name;
    this.clipTime = 0;
    this.blow = null;
    const { dur, at } = this.clipInfo(name);
    return { dur, at };
  }

  /** A weaker flash never replaces a stronger one: warnings must stay visible under a rain of hits. */
  flash(color = '#ffffff', level = 1) {
    if (level < this.flashLevel) return;
    this.flashColor.set(color);
    this.flashLevel = level;
  }

  /** Glide to a point over `dur` seconds, hopping `arc` high. */
  moveTo(x, z, dur = 0.25, arc = 0) {
    this.move = { from: this.object.position.clone(), to: new THREE.Vector3(x, 0, z), t: 0, dur, arc };
  }
  goHome(dur = 0.3, arc = 0) {
    this.moveTo(this.home.x, this.home.z, dur, arc);
  }

  die() {
    this.dead = true;
    this.play('death');
  }

  /** Collapse but stay, for a hero who can still be revived. */
  fall() {
    this.play('death');
    this.fallen = true;
  }
  rise() {
    this.fallen = false;
    this.clip = null;
    this.clipTime = 0;
  }

  /** World position of a point on the body: 0 = feet, 1 = top. */
  at(share = 0.55, out = new THREE.Vector3()) {
    return out.set(this.object.position.x, this.object.position.y + this.height * share, this.object.position.z);
  }

  applyFlash() {
    for (const b of this.base) {
      FLASH.copy(b.color).multiplyScalar(b.power);
      b.m.emissive.copy(FLASH.lerp(this.flashColor, Math.min(1, this.flashLevel * 0.75)));
      b.m.emissiveIntensity = 1;
    }
  }

  /** `now` is the clock used by threaten(); it is only needed while attacks are held that way. */
  update(dt, time, now = 0) {
    const t = time + this.phase;
    if (this.move) {
      const m = this.move;
      m.t = Math.min(m.dur, m.t + dt);
      const k = ease(m.t / m.dur);
      this.object.position.lerpVectors(m.from, m.to, k);
      this.object.position.y = Math.sin(k * Math.PI) * m.arc;
      if (m.t >= m.dur) this.move = null;
    }
    this.moving = damp(this.moving, this.move ? 1 : this.running, 14, dt);
    this.playing = damp(this.playing, this.song ? 1 : 0, 6, dt);
    this.song = false;

    let c = null;
    if (this.clip) {
      c = this.clipInfo(this.clip);
      if (this.blow) this.clipTime = this.blowTime(now);
      else this.clipTime += dt;
      if (this.clipTime >= c.dur && !c.hold) {
        this.clip = null;
        this.blow = null;
        c = null;
      } else this.clipTime = Math.min(this.clipTime, c.dur);
    }

    if (this.model.humanoid) {
      const held = this.blow && now < this.blow.hit - 0.1 ? Math.sin(time * 46) * 0.012 : 0;
      poseHumanoid(this.model, { time: t, clip: this.clip, clipTime: this.clipTime, tired: this.tired, moving: this.moving, song: this.playing });
      this.pivot.position.x = held;
      this.model.tick?.({ time: t, attack: this.blow ? (now < this.blow.hit ? -1 : 0) : 0, heavy: false, cast: 0, guard: 0, hit: this.clip === 'hit' ? 1 : 0, death: this.dead ? Math.min(1, this.clipTime) : 0 });
    } else {
      const { x, z } = this.object.position;
      this.stride += Math.hypot(x - this.trail.x, z - this.trail.z) / this.pivot.scale.x;
      this.trail = { x, z };
      const p = { time: t, attack: 0, heavy: !!c?.heavy, leap: !!c?.hop, cast: 0, guard: 0, hit: 0, death: 0, past: 0, walk: this.moving, stride: this.stride };
      if (c) {
        p[c.drive] = envelope(c, this.clipTime);
        p.past = Math.max(0, (this.clipTime - c.at) / (c.dur - c.at));
        // Carried through the air it is stretched out in mid-leap, not still crouching for it.
        if (c.hop) p.attack += (1 - p.attack) * Math.min(1, Math.max(0, this.object.position.y * 1.5));
      }
      this.model.animate(p);
      // In a fight the room moves a leaping body; anywhere else the leap goes up and down on the spot.
      this.pivot.position.y = c?.hop && !this.blow ? Math.sin(Math.min(1, this.clipTime / c.dur) * Math.PI) * c.hop : 0;
      this.pivot.position.z = p.attack * 0.35 - p.hit * 0.22;
    }

    if (this.dead) {
      // Fall first, then sink and shrink away.
      this.fade = Math.min(1, this.fade + dt / 1.5);
      const gone = ease(Math.max(0, (this.fade - 0.55) / 0.45));
      this.pivot.scale.setScalar(this.scale * (this.model.size ?? 1) * (1 - gone * 0.999));
      this.shadow.material.opacity = 0.55 * (1 - gone);
      if (this.fade >= 1) this.object.visible = false;
    }
    this.dim(dt);
  }
  /** Let the flash fade. For itself where a body is held still: its light goes out all the same. */
  dim(dt) {
    if (this.flashLevel <= 0) return;
    this.flashLevel = Math.max(0, this.flashLevel - dt * 4.5);
    this.applyFlash();
  }

  /** Free the GPU memory. Under React the scene removes the object itself, so ActorNode keeps it attached. */
  dispose(detach = true) {
    disposeTree(this.model.object);
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
    if (detach) this.object.removeFromParent();
  }
}
