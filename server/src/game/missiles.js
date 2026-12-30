import { spendArrows } from './loadout.js';
import { contactPatrols } from './journey.js';
import { parryBreak } from './cardDamage.js';
/** Shots of both sides, and the rings that spread from an enemy's slam. Methods of Fight. */
import { skillAt, GRACE, PARRY, forward, shotYaw } from '@ascension/shared';
import { PAD, r2, r3 } from './measure.js';

export const missiles = {
  shoot(h, job, born) {
    const { skill, yaw } = job;
    const from = job.origin ?? this.posAt(h, this.now);
    const until = born + skill.range / skill.speed;
    const list = [];
    // Share the cast record so the second projectile never pays mana or triggers traits twice.
    const rank = skill.id === 'quickArrow' && h.skills.steadyGrip;
    if (rank) h.gripShots = ((h.gripShots ?? 0) + 1) % 3;
    const extra = rank && h.gripShots === 0;
    if (extra) this.applySkillBuff(h, skillAt('steadyGrip', rank));
    const count = extra ? 2 : skill.n;
    const arrow = h.quiver;
    const paid = skill.arrow ? spendArrows(this, h, count) : 0;
    for (let i = 0; i < count; i++) {
      const side = count > 1 ? i / (count - 1) - 0.5 : 0;
      const [fx, fz] = forward(yaw + side * (extra ? .032 : skill.spread));
      const s = {
        id: this.nextId++, by: h.id, h, job, side: 'hero', x: from.x + fx * 0.5, z: from.z + fz * 0.5, vx: fx * skill.speed, vz: fz * skill.speed, r: skill.size, born, until, fx: skill.fx,
        arrow: i < paid ? arrow : null, share: side && skill.sides ? skill.sides : 1, through: skill.pierce ? new Set() : null,
      };
      if (this.atlas && (this.stage === 'way' || this.stage === 'wave')) {
        const reach = this.ground.edge(s.x, s.z, fx, fz, 0);
        if (reach < skill.range) {
          s.until = born + reach / skill.speed;
          s.wall = true;
        }
      }
      this.shots.push(s);
      list.push([s.id, r2(s.x), r2(s.z), r2(s.vx), r2(s.vz)]);
    }
    this.emit('shots', { by: h.id, side: 'hero', r: skill.size, born: r3(born), until: r3(until), fx: skill.fx, ...(paid && { arrow, paid }), list });
  },

  /** An enemy's shots, wave after wave from the moment its blow lands. */
  fire(foe, b, { shots: s, dmg, inflict, turn = 0 }) {
    const waves = s.waves ?? 1;
    for (let w = 0; w < waves; w++) {
      const born = b.hit + w * (s.every ?? 0);
      const list = [];
      let until = 0;
      for (let i = 0; i < s.n; i++) {
        const a = shotYaw(b.aim ?? (foe.yaw + turn), s, i, w);
        const [fx, fz] = forward(a);
        const x = foe.x + fx * foe.radius * 0.8;
        const z = foe.z + fz * foe.radius * 0.8;
        // Flight ends at the edge of the arena.
        const edge = this.ground.edge(x, z, fx, fz, 0.4);
        const shot = { id: this.nextId++, by: foe.id, foe, side: 'foe', x, z, vx: fx * s.speed, vz: fz * s.speed, r: s.r, born, until: born + edge / s.speed, dmg, inflict, fx: 'foe' };
        until = Math.max(until, shot.until);
        this.shots.push(shot);
        list.push([shot.id, r2(x), r2(z), r2(shot.vx), r2(shot.vz)]);
      }
      this.emit('shots', { by: foe.id, side: 'foe', r: s.r, born: r3(born), until: r3(until), fx: 'foe', list });
    }
  },

  flyShots() {
    if (!this.shots.length) return;
    const gone = new Set();
    for (const s of this.shots) {
      // Enemy shots are judged a moment late, like blows, so late answers still count.
      const t = s.side === 'foe' ? this.now - GRACE : this.now;
      if (t < s.born) continue;
      const elapsed = (s.wall || (this.atlas && s.side === 'hero') ? Math.min(t, s.until) : t) - s.born;
      const x = s.x + s.vx * elapsed;
      const z = s.z + s.vz * elapsed;
      if (s.side === 'foe' ? this.shotAtHeroes(s, x, z, t) : this.shotAtFoes(s, x, z)) {
        gone.add(s);
        this.emit('gone', { id: s.id, x: r2(x), z: r2(z), ...(s.job?.skill.blast && { blast: s.job.skill.blast }) });
      } else if (t >= s.until) {
        gone.add(s);
        if (s.wall) this.emit('gone', { id:s.id, x:r2(x), z:r2(z) });
      }
      if (this.result) return;
    }
    if (gone.size) this.shots = this.shots.filter((s) => !gone.has(s));
  },
  /** Returns whether the shot ends here. */
  shotAtHeroes(s, x, z, t) {
    for (const h of this.standing()) {
      const p = this.posAt(h, t);
      if (Math.hypot(p.x - x, p.z - z) > s.r + PAD) continue;
      if (t <= h.parryUntil && t >= h.parryUntil - (h.bound.parry?.window ?? PARRY.window)) {
        this.reveal(h);
        this.reward(h, 'parry', false);
        this.freeAfterParry(h, t);
        this.addPoise(s.foe, parryBreak(h, 4), h);
        this.boundParry(h, s.foe, false, true);
        this.emit('parried', { id: h.id, by: s.by, shot: s.id, perfect: false, ms: null });
        return true;
      }
      if (this.safeAt(h, t)) this.nearMiss(h, t);
      else if (t >= h.mercyUntil) {
        this.hurt(h, s.dmg, s.foe, t, s.inflict, 'projectile');
        return true;
      }
    }
    return false;
  },
  shotAtFoes(s, x, z) {
    const px = s.lastX ?? s.x;
    const pz = s.lastZ ?? s.z;
    s.lastX = x;
    s.lastZ = z;
    const lx = x - px;
    const lz = z - pz;
    // Closest approach on this tick's stretch of the flight: fast shots must not skip over a small body.
    const along = (f) => Math.min(1, Math.max(0, ((f.x - px) * lx + (f.z - pz) * lz) / (lx * lx + lz * lz || 1)));
    const touches = (f, radius) => {
      const k = along(f);
      return Math.hypot(px + lx * k - f.x, pz + lz * k - f.z) <= s.r + radius + 0.1;
    };
    const canHit = f => !f.dead && !s.through?.has(f.id) && !(s.job.skill.bolts && this.sleeping(f)) && touches(f, f.radius);
    const touched = this.foes.filter(canHit);
    if (this.atlas) {
      const n = this.foes.length;
      const limit = s.through ? Infinity : touched.reduce((d,f) => Math.min(d,along(f)), Infinity);
      contactPatrols(this, {x,z}, Math.hypot(lx,lz) + s.r, touches, s.through ? null : along, limit);
      for (let i = n; i < this.foes.length; i++) if (canHit(this.foes[i])) touched.push(this.foes[i]);
    }
    if (!touched.length) return false;
    if (s.job.skill.arrow) s.job.arrowElement = s.arrow;
    if (s.through) {
      for (const f of touched) s.through.add(f.id);
      this.strike(s.h, touched, s.job, s.share);
      return false;
    }
    const { blast } = s.job.skill;
    const first = touched.reduce((a, b) => (along(b) < along(a) ? b : a));
    if (blast && this.atlas) contactPatrols(this, {x,z}, blast, (o,r) => Math.hypot(o.x-x, o.z-z) <= blast + r);
    this.strike(s.h, blast ? this.foes.filter((o) => !o.dead && Math.hypot(o.x - x, o.z - z) <= blast + o.radius) : [first], s.job, s.share);
    // The lead bolt picks one target. Later bolts follow it and share the
    // same cast record for damage, marks, card triggers and combo state.
    const { skill } = s.job;
    if (skill.bolts && s.job.struck.has(first.id) && !first.dead && !this.result) {
      for (let i = 1; i < skill.hits; i++) {
        this.effects.push({ h: s.h, job: s.job, at: this.now + i * skill.every, boltTarget: first });
      }
    }
    return true;
  },

  spreadRings() {
    if (!this.rings.length) return;
    const t = this.now - GRACE;
    for (const r of this.rings) {
      if (t < r.born || r.foe.dead) continue;
      const radius = r.r0 + r.speed * (t - r.born);
      for (const h of this.standing()) {
        if (r.done.has(h.id)) continue;
        const p = this.posAt(h, t);
        if (Math.abs(Math.hypot(p.x - r.x, p.z - r.z) - radius) > r.width / 2 + PAD) continue;
        if (this.safeAt(h, t)) this.nearMiss(h, t);
        else {
          r.done.add(h.id);
          this.hurt(h, r.dmg, r.foe, t, r.inflict, 'area');
          if (this.result) return;
        }
      }
    }
    this.rings = this.rings.filter((r) => t < r.until && !r.foe.dead);
  },
};
