import * as THREE from 'three';
import { Actor } from './actor.js';
import { brushCast } from './brush.js';
import { asuraRush, castFx, descent, strikeWith } from './spells.js';
import { Vfx } from './vfx.js';
import { BuffAuras, auraColor } from './buffAuras.js';
import { raisedMonsters } from '../fight/raised.js';
import { Shots } from '../fight/shots.js';

const GOLD = '#ffd484';
const MINT = '#65f0ce';
const ground = actor => actor.at(0).setY(.05);
const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const compact = s => ['cone', 'nova', 'dash', 'blink'].includes(s?.kind);
const DOT = ['bleed', 'burn', 'poison'];
const heals = a => a.heal || a.raise || a.grant?.some(g => g.id === 'regen');
const groupHeal = step => step.s?.aid.some(a => a.who === 'allies' && heals(a));

// A self-cast can still need room for a second figure, e.g. a summon attacking a foe.
export function rehearsalCast(steps) {
  const foe = steps.some(step => step.s?.id === 'raiseDead' || step.target === 'enemy');
  const friend = steps.some(step => step.party || step.target === 'ally' || groupHeal(step));
  return { foe, friend };
}

// A local clock keeps the animation, projectiles and captions together even
// when the browser suspends a frame. It has no socket, inputs or combat state.
export class SkillRehearsal {
  constructor(root, camera, classId, look) {
    this.hero = new Actor(classId, { look });
    this.enemy = new Actor('golem', { scale: .87, phase: 1 });
    this.ally = new Actor(classId === 'warrior' ? 'cleric' : 'warrior', { phase: 2 });
    this.actors = [this.hero, this.enemy, this.ally];
    this.v = new Vfx();
    this.blessings = new BuffAuras(this.v.object);
    this.bearers = [this.hero, this.ally].map(actor => ({ kind: 'hero', actor, st: new Map() }));
    this.v.camera = camera;
    this.v.calm = true;
    this.shots = new Shots(root);
    this.root = root;
    root.add(this.v.object, ...this.actors.map(a => a.object));
  }

  start(steps, play, report) {
    const { hero, enemy, ally, v } = this;
    v.settle();
    this.blessings.clear();
    for (const bearer of this.bearers) bearer.st.clear();
    this.shots.clear();
    this.time = 0;
    this.queue = [];
    this.end = 0;
    this.songUntil = 0;
    this.spirit?.dispose();
    this.spirit = null;
    const { foe, friend } = rehearsalCast(steps);
    const close = steps.some(step => step.reaction || compact(step.s));
    const width = close ? 1.1 : 1.72;
    // Illustrate the direction of HP changes, without predicting real combat values.
    this.hp = { enemy: 1, ally: steps[0].trait === 'overheal' ? .93 : .28 };
    for (const a of this.actors) {
      a.rise();
      a.relax();
      a.move = null;
      a.moving = a.playing = 0;
      a.dim(1);
    }
    hero.place(foe || friend ? -width : 0, -.15, foe || friend ? .95 : .3);
    enemy.place(steps[0].s?.kind === 'blink' ? .35 : width, .15, -1.12);
    ally.place(foe ? 0 : width, foe ? .76 : .15, -.72);
    enemy.object.visible = foe;
    ally.object.visible = friend;
    if (steps[0].s?.aid.some(a => a.raise)) {
      this.hp.ally = 0;
      ally.fall();
      ally.clipTime = 1.5;
    }
    report(0, false);
    if (!play) return;
    let start = .32;
    for (const [index, step] of steps.entries()) {
      this.at(start, () => report(index, false));
      const contact = step.s ? this.cast(step, start) : this.trait(step, start);
      this.at(contact, () => report(index, true));
      start = this.end + .72;
    }
    this.queue.sort((a, b) => a.time - b.time);
    this.end += 1.45;
  }

  at(time, run) {
    this.end = Math.max(this.end, time);
    this.queue.push({ time, run });
  }

  trait({ reaction, trait }, start) {
    const { hero, enemy, v } = this;
    const hit = start + .62;
    if (!reaction) {
      // Demonstrate the affected stat without implying a heal or presenting
      // an always-on bonus as an extra castable spell.
      this.at(hit, () => {
        const guard = trait === 'hpPct' || trait === 'defPct';
        const spell = ['matkPct','buffTime','manaPct','regenMana'].includes(trait);
        const color = guard ? '#96d9ff' : spell ? '#bea5ff' : trait === 'dot' ? '#b0ef78' : GOLD;
        const center = hero.at(guard ? .45 : .68);
        if (guard) {
          v.ring(center,color,{from:1.24,to:.63,vertical:true,life:.58});
          v.ring(ground(hero),color,{from:.52,to:1.14,life:.45});
        } else if (trait === 'speed') {
          hero.moveTo(.68,-.15,.33);
          v.streak(ground(hero),hero,MINT,{width:.24,life:.46,y:.36});
        } else if (trait === 'manaPct' || trait === 'regenMana') v.mana(hero);
        else {
          const grip = hero.model.joints.handR.getWorldPosition(center);
          v.flare(grip,color,.84,.33);
          v.emit({at:grip,color,n:12,speed:1.26,up:.9,gravity:1,life:.64,size:.032});
        }
        hero.flash(color,.28);
      });
      return hit;
    }
    this.at(start, () => enemy.threaten('attack', start, start, hit));
    this.at(hit - .11, () => {
      hero.play(reaction);
      if (reaction === 'roll') hero.moveTo(-1.95, .55, .4);
    });
    this.at(hit, () => {
      v.ring(ground(hero), MINT, { to: 1.5, life: .7 });
      v.flare(hero.at(), GOLD, 1.65, .26);
      if (trait === 'perfectMana' || trait === 'manaPct') v.mana(hero);
      else v.emit({at:hero.at(.58),color:GOLD,n:9,size:.035,life:.28,up:2});
      if (trait === 'riposte') {
        this.hp.enemy -= .34;
        enemy.play('hit');
        strikeWith(v, 'slash', hero, enemy);
      }
    });
    return hit;
  }

  cast(step, start) {
    const { s, target, trait } = step;
    const { hero, v } = this;
    const recipient = this[target === 'self' ? 'hero' : target];
    const hit = start + Math.max(.26, step.wind);
    const { kind } = s;
    const field = kind === 'field' || kind === 'song';
    const pulses = field ? 3 : s.hits;
    const spacing = field ? .55 : s.every;
    const travel = { shot: .39, field: .23, dash: .15, line: .12, song: .25 }[kind] ?? 0;
    const first = hit + (s.delay ?? 0);
    const last = first + (pulses - 1) * spacing;
    // Compress distances so long-range casts still fit on the practice stage.
    const fx = castFx(s);
    const ctx = { a: hero, caster: hero, s: { ...s, r: Math.min(s.r ?? 2, field ? 3.8 : 2.6), range: Math.min(s.range ?? 4, 4.7) }, ...fx };
    this.at(start, () => {
      ctx.at = ground(hero);
      ctx.spot = ground(recipient);
      ctx.yaw = hero.object.rotation.y = hero === recipient ? .3 : face(ctx.at, ctx.spot);
      if (s.from === 'axe') {
        ctx.yaw += Math.PI;
        ctx.at = ctx.spot.clone().add(new THREE.Vector3(.85, 0, 0));
        ctx.s.range = ctx.at.distanceTo(ground(hero));
      }
      hero.perform(s, { at: start, hit, channelUntil: s.channel ? hit + (pulses - 1) * spacing : hit });
      v.trails.watch(hero, fx, true);
      if (s.castTime) v.ring(ctx.at, fx.color, { from: 1.35, to: .2, life: hit - start });
      if (kind === 'zone' || kind === 'field' || kind === 'leap') {
        if (s.range < 1) ctx.spot.copy(ctx.at);
        v.ring(ctx.spot, fx.ground ?? fx.color, { from: .48, to: 1.52, life: first - start + .18 });
      }
      if (kind === 'leap') hero.moveTo(ctx.spot.x - .95, ctx.spot.z, hit - start, .86);
      if (kind === 'song') this.songUntil = last;
      if (trait === 'siltShot') v.spikes(ctx.spot, MINT, { height: .5, life: 1.3 });
      if (trait === 'foxFire' || trait === 'steep' || trait === 'smellingSalts') v.tick(recipient, 'poison');
      if (trait === 'barbedEdge' || trait === 'hunterMoon') v.tick(recipient, 'bleed');
      if (trait === 'burnReturn') v.tick(recipient, 'burn');
      if (trait === 'night' || trait === 'mirrorFangs') v.puff(hero.at(), '#7165aa', { r: 1, life: .72 });
    });
    for (let i = 0; i < pulses; i++) {
      const release = first + i * spacing;
      if (kind === 'zone' && fx.fall) this.at(Math.max(start, release - descent(s)), () => fx.fall(v, { ...ctx, i }));
      this.at(release, () => {
        if (s.id === 'asuraStrike') {
          const { at, spot, yaw } = ctx;
          asuraRush(v, hero, { x: at.x, z: at.z, tx: spot.x, tz: spot.z, yaw },
            spot.x + Math.sin(yaw) * 1.12, spot.z + Math.cos(yaw) * 1.12);
        }
        if (kind === 'dash') hero.moveTo(ctx.spot.x + Math.sign(ctx.spot.x - ctx.at.x) * 1.25, .25, .29);
        if (kind === 'blink') {
          hero.place(ctx.spot.x + 1.32, .15, -1.32);
          ctx.yaw = -Math.PI / 2;
        }
        if (s.bolts && i) return;
        if (kind === 'shot') this.fire(s, ctx, release, travel);
        if (kind === 'aid' && target === 'ally') {
          v.beam(hero.at(), recipient.at(), fx.spark, { width: .08, life: s.thread ? 1.35 : .46, grow: .12 });
          ctx.a = recipient;
          ctx.at = ctx.spot;
        }
        if (s.fx !== 'asura') brushCast(v, { ...ctx, i });
        if (kind === 'zone' || kind === 'leap') {
          fx.land(v, { ...ctx, i });
          if (s.jar) v.spikes(ctx.spot, fx.color, { n: s.len ? 9 : 1, height: 1.25, life: 1.3 });
        } else if (!field || !i) fx.cast?.(v, { ...ctx, i });
        if (field) {
          v.ring(kind === 'song' ? ctx.at : ctx.spot, fx.color, { to: ctx.s.r, life: .75 });
          if (kind === 'song' && i) v.chime(hero.at(), fx.spark);
        }
        if (s.trail) {
          hero.moveTo(1.32, .2, .9);
          for (let j = 0; j < 6; j++) v.after(.14 * j, () => v.spikes(ground(hero), '#8fd0ff', { height: .32, radius: .42 }));
        }
      });
      this.at(release + travel, () => this.impact(step, recipient, fx, i));
    }
    if (s.id === 'raiseDead') {
      this.at(first, () => {
        // The rehearsal already loads the Court crow and the Rubble golem together.
        const raised = [{ id: 1, enemyId: 'graveCrow', x: -.65, z: .68, at: first }];
        this.spirit = raisedMonsters(this.root, { actor: hero, has: () => true, st: new Map([['wraith', { raised }]]) }, Actor);
      });
      for (const t of [.48, 1.68]) this.at(first + t, () => {
        this.spirit.strike(v, { actor: this.enemy }, 1, this.time);
        strikeWith(v, s.fx, hero, this.enemy);
        this.enemy.play('hit');
        this.hp.enemy -= .22;
      });
    }
    if (s.id === 'soulSiphon') this.at(first + travel, () => v.mend(hero, MINT));
    this.at(last + travel + .48, () => {
      if (target !== 'self') hero.object.rotation.y = hero.object.position.x < recipient.object.position.x ? .95 : -.95;
    });
    return first + travel;
  }

  fire(s, { at, spot, yaw }, born, flight) {
    const speed = spot.distanceTo(at) / flight;
    const list = Array.from({ length: s.n }, (_, i) => {
      const angle = yaw + (s.n === 1 ? 0 : s.spread >= 6.28 ? i * s.spread / s.n : (i / (s.n - 1) - .5) * s.spread);
      const offset = s.n === 2 ? (i - .5) * .42 : 0;
      return [i, at.x, at.z + offset, Math.sin(angle) * speed, Math.cos(angle) * speed];
    });
    this.shots.add({ fx: s.fx, r: s.size, born, until: born + flight * (s.pierce ? 1.45 : 1), list }, true, { actor: this.hero });
  }

  impact(step, recipient, fx, i) {
    const { s, target, trait } = step;
    const { v, hero } = this;
    const [caster, ally] = this.bearers;
    const apply = (to, buff) => {
      if (auraColor(buff.id)) to.st.set(buff.id, { until: this.time + (buff.time ?? 2) });
    };
    if (!i && step.buff) {
      const color = auraColor(step.buff.id) ?? MINT;
      for (const bearer of step.party ? this.bearers : [caster]) {
        apply(bearer, step.buff);
        v.ring(ground(bearer.actor), color, { to: 1.45, life: .75 });
        bearer.actor.flash(color, .55);
      }
    }
    for (const aid of s.aid) for (const grant of aid.grant ?? []) {
      if (aid.who !== 'ally' && !aid.others) apply(caster, grant);
      if (aid.who !== 'self') apply(ally, grant);
    }
    if (groupHeal(step) || (target === 'ally' && s.aid.some(heals))) {
      v.mend(this.ally);
      this.hp.ally = Math.min(1, this.hp.ally + (s.hits > 1 || s.kind === 'song' || s.kind === 'field' ? .18 : .55));
    }
    if (target === 'enemy') {
      if (s.power && !s.jar) {
        this.hp.enemy = Math.max(.1, this.hp.enemy - .32 / (s.kind === 'field' ? 3 : s.hits));
        recipient.play('hit');
        strikeWith(v, s.fx, hero, recipient, s.bolts);
        if (s.blast) fx.burst?.(v, recipient.at(.35), Math.min(s.blast, 1.75));
      }
      if (s.thread) v.beam(hero.at(), recipient.at(), GOLD, { width: .1, life: 1.5 });
      const dot = trait === 'viperShot' ? 'poison' : s.to.find(x => DOT.includes(x.id))?.id;
      if (dot && !i) for (const t of [.18, .65, 1]) v.after(t, () => {
        this.hp.enemy = Math.max(.1, this.hp.enemy - .06);
        v.tick(recipient, dot);
      });
      if (trait === 'siltShot') v.puff(recipient.at(.83), '#a283e3', { n: 6, life: .87 });
    } else {
      if (recipient.fallen) recipient.rise();
      if (target === 'self' && s.aid.some(heals)) v.mend(recipient);
      if (s.aid.some(a => a.shield) || trait === 'overheal' || trait === 'cleanWard') {
        v.ring(recipient.at(), MINT, { vertical: true, from: .6, to: 1.28, life: .94 });
      }
    }
    if (['stillBreath', 'smellingSalts', 'burnReturn', 'morningMist', 'upbeat'].includes(trait)) v.mana(hero);
    if (trait === 'barbedEdge') v.mend(hero);
    recipient.flash(fx.spark, .56);
  }

  update(dt, calm = false) {
    this.v.calm = calm;
    this.time += dt;
    while (this.queue[0]?.time <= this.time) this.queue.shift().run();
    this.hero.song = this.time < this.songUntil;
    for (const actor of this.actors) if (actor.object.visible) actor.update(dt, this.time, this.time);
    this.spirit?.update(dt, this.time, this.time);
    this.shots.update(this.time, dt, this.v.camera, this.v);
    this.blessings.update(this.bearers, this.bearers[0], this.time, this.v.camera, this.v.particleScale, calm);
    this.v.update(dt, this.time);
    return this.time < this.end;
  }

  dispose() {
    this.spirit?.dispose();
    this.shots.dispose();
    this.blessings.dispose();
    this.v.dispose();
    for (const actor of this.actors) actor.dispose();
  }
}
