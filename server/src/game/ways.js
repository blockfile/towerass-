/** What the ways need beyond casting, hitting and healing. Methods of Fight. */
import { FOCUS, forward, inShape, skillOf, supportPower, healingPower } from '@ascension/shared';
import { dist, mod } from './measure.js';

const wallShape = (j) => ({ k: 'line', x: j.x - Math.cos(j.yaw) * j.skill.wall / 2, z: j.z + Math.sin(j.yaw) * j.skill.wall / 2, yaw: j.yaw + Math.PI / 2, len: j.skill.wall, w: 1 });

export const ways = {
  axeOf({ x, z, yaw, skill }) {
    const [fx, fz] = forward(yaw);
    return this.ground.place(x + fx * skill.range, z + fz * skill.range);
  },
  homeward(h, job, skill) {
    const [ax, az] = job.axe ?? job.again?.axe ?? [h.x, h.z];
    const len = Math.hypot(h.x - ax, h.z - az);
    return len < 0.5 ? [] : this.foesIn({ k: 'line', x: ax, z: az, yaw: Math.atan2(h.x - ax, h.z - az), len, w: skill.w });
  },
  castPart(h, skill, x, z, wait = 0, more = {}) {
    this.effects.push({ h, job: { h, skill, yaw: h.yaw, tx: x, tz: z, x: h.x, z: h.z, judged: new Map(), struck: new Map(), splashed: new Set(), run: this.nextId++, ...more }, at: this.now + wait, first: true });
    for (let i = 1; i < skill.hits; i++) this.effects.push({ h, job: this.effects.at(-1).job, at: this.now + wait + i * skill.every, first: false });
  },

  showHeat(h) {
    const full = h.heat === 5;
    this.strip(h, 'heat');
    this.strip(h, 'overheat');
    if (h.heat) this.give(h, full ? 'overheat' : 'heat', { until: h.heatAt, value: h.heat, h });
  },

  /** At the press. */
  beginWay(h, skill, job, at) {
    if (skill.links && job.ally && job.ally !== h) {
      // Every extra target uses the same window. Keep Standard's separate recast available.
      const linked = [...(job.again?.linked ?? []), job.ally.id];
      const limit = Math.min(skill.links, this.standing().filter(o => o !== h && o.online).length);
      h.linkAgain = linked.length < limit ? {
        of: skill.id, skill: skill.again ?? skill, linked, limit,
        born: job.again?.born ?? at, until: job.again?.until ?? at + skill.linkWindow,
      } : null;
    }
    if (job.again) {
      if (job.again.of === 'standard') {
        const field = this.fields.find((f) => f.h === h && f.skill.id === 'standard');
        if (field) {
          this.fields.splice(this.fields.indexOf(field), 1);
          this.emit('fieldEnd', { id: field.id });
          Object.assign(job, { tx: field.x, tz: field.z, skill: { ...skill, kind: 'zone' } });
        }
      }
      job.extra += (job.again.grows ?? 0) * Math.min(at - job.again.born, job.again.most ?? 9);
      return;
    }
    if (h.again?.of === 'longNote') this.fallAgain(h);
    const fire = skill.element === 'fire' && skill.id !== h.basic;
    if (fire && h.mods.heat) {
      if (h.heat >= 5) { h.heat = 0; this.lose(h, h.stats.hp * 0.08, h.id); } else h.heat += 1;
      h.heatAt = at + 7;
      this.showHeat(h);
    }
    if (skill.again && !skill.links) h.again = { of: skill.id, skill: skill.again, born: at, until: at + skill.again.time, grows: skill.grows, axe: skill.again.from ? this.axeOf(job) : null, tx: job.tx, tz: job.tz };
    if (skill.paid) {
      if (!(skill.freeLow && h.hp < h.stats.hp / 2)) this.lose(h, h.stats.hp * skill.price, h.id);
      h.paid = { n: skill.paid.n, until: at + skill.paid.time, value: skill.paid.value };
    }
    if (skill.stands) h.stands = { until: at + skill.stands.time, skill, used: false };
    if (skill.trail) h.trailing = { until: at + skill.trail.time, next: at, t: skill.trail };
    if (skill.hand) h.hand = h.hand ? null : { ...skill.hand, next: at };
    if (skill.dare) h.dare = { until: at + skill.dare.time, skill, h };
    if (skill.thread) {
      const foe = this.nearestFoe(job.tx, job.tz);
      const ally = job.ally;
      h.thread = { ally, foe: ally ? null : foe, until: at + skill.thread.time, value: skill.thread.value };
      if (!ally && foe && skill.thread.weaken) this.grant(foe, { id: 'weaken', time: skill.thread.time, value: skill.thread.weaken }, h);
    }
    const delayed = skill.rest && new Set();
    if (skill.rest) for (const b of this.blows) {
      if (b.released || b.flash <= this.now || dist(b.foe, h) > skill.r + b.foe.radius) continue;
      b.flash += skill.rest.time;
      b.hit += skill.rest.time;
      if (b.foe.motion && !delayed.has(b.foe)) {
        delayed.add(b.foe);
        b.foe.motion.a += skill.rest.time;
        b.foe.motion.b += skill.rest.time;
      }
      if (b.go) b.go = [b.go[0], b.go[1], b.go[2] + skill.rest.time, b.go[3] + skill.rest.time];
      if (skill.rest.soft) b.foe.softUntil = b.hit + 0.5;
      this.emit('cancel', { ids: [b.id] });
      this.emit('warn', this.blowView(b));
    }
    if (skill.word) {
      const near = job.ally;
      const b = this.threats(near, at).find((x) => at >= x.flash && !x.answered.has(near.id));
      if (b) {
        b.answered.add(near.id);
        near.safe.push([at, b.hit + 0.15]);
        for (const o of new Set([near, h])) this.give(o, 'focus', { until: this.now + FOCUS.time, value: FOCUS.bonus, h });
        if (skill.wordHeal) this.heal(near, skill.wordHeal * healingPower(h.attrs), h);
        job.saved = true;
        job.inTime = skill.wordSoon;
      }
    }
    if (skill.mirror) {
      const { shape: s, dmg } = h.mirror;
      job.extra += 0.7 + 0.35 * dmg - 1;
      const shape = s?.k === 'line' ? { kind: 'line', range: Math.max(5, s.len), w: Math.max(2, s.w) } : s?.k === 'cone' ? { kind: 'cone', r: Math.max(skill.r, s.r), arc: s.arc } : { kind: 'nova', r: Math.max(skill.r, Math.min(6, s?.r ?? 4)) };
      job.skill = { ...skill, ...shape };
      h.mirror = null;
    }
    if (skill.jar) {
      const mine = this.jars.filter((j) => j.h === h && j.skill.id === skill.id);
      if (mine.length >= (skill.jar.wall ? 1 : skill.jars ?? 3)) {
        this.jars.splice(this.jars.indexOf(mine[0]), 1);
        this.emit('fieldEnd', { id: mine[0].id });
      }
      this.jars.push({ id: this.nextId++, born: at, h, x: job.tx, z: job.tz, yaw: job.yaw, until: at + skill.jar.time, trigger: skill.r, skill: skill.jar, from: at + 0.15, touched: new Set() });
      this.events.push(this.fieldView(this.jars.at(-1)));
    }
  },

  /** A cast has hit these enemies. */
  reached(h, hit, job) {
    const { skill } = job;
    if (skill.id === h.basic) {
      const more = h.mods.steep;
      if (more) for (const f of hit) for (const st of f.statuses.values()) if (st.dps && st.until - this.now < 12) st.until = Math.min(this.now + 12, st.until + more);
      return;
    }
    if (skill.from && job.axe) this.comesHome(h, job);
    const mine = this.jars.filter((j) => j.h === h && this.now >= j.from && j.skill !== skill && (j.skill.by ? skill.element === j.skill.by : true));
    for (const j of mine) if (hit.some((f) => (j.skill.wall ? inShape(wallShape(j), f.x, f.z, f.radius + 1.4) : dist(f, j) <= j.trigger + f.radius)) || Math.hypot(job.tx - j.x, job.tz - j.z) < j.trigger) this.breakJar(j);
  },
  comesHome(h, job) {
    if (job.home) return;
    job.home = true;
    const { power, time } = skillOf(h, 'homewardHammer', h.skills.homewardHammer).home;
    const [ax, az] = job.axe;
    const line = { k: 'line', x: ax, z: az, yaw: Math.atan2(h.x - ax, h.z - az), len: Math.hypot(h.x - ax, h.z - az), w: 2.4 };
    for (const o of this.standing()) if (o === h || inShape(line, o.x, o.z, 0.5)) this.shield(o, power * supportPower(h), time);
  },
  breakJar(j, wait = 0.06) {
    const i = this.jars.indexOf(j);
    if (i < 0) return;
    this.jars.splice(i, 1);
    this.emit('fieldEnd', { id: j.id });
    this.castPart(j.h, j.skill, j.x, j.z, wait);
    for (const o of [...this.jars]) if (o.h === j.h && !o.skill.by && Math.hypot(o.x - j.x, o.z - j.z) < 3.6) this.breakJar(o, wait + 0.14);
  },

  takeStand(h) {
    const st = h.stands;
    if (!st || st.used || this.now > st.until + 0.2) return 1;
    st.used = true;
    const { answer, keep, perfect } = st.skill.stands;
    this.castPart(h, answer, h.x, h.z);
    if (perfect) this.reward(h, 'parry', true);
    return keep;
  },
  softened(foe) {
    return this.now < (foe.softUntil ?? 0) ? 0.75 : 1;
  },
  wellAnswered(h) {
    if (h.skills.giveBack && h.mirror?.at !== this.now) h.mirror = { dmg: 1, at: this.now };
    if (h.heat && h.mods.heat) { h.heat -= 1; this.showHeat(h); this.fillMana(h, 0.04); }
    for (const o of this.standing()) {
      if (o.hand) this.fillMana(o, o.hand.back);
      if (o.dare && this.now <= o.dare.until) {
        const { skill } = o.dare;
        o.dare = null;
        for (const a of this.standing()) this.give(a, 'focus', { until: this.now + skill.dare.focus, value: FOCUS.bonus + mod(a, 'focusBonus'), h: a });
        this.castPart(o, { ...skill.dare, kind: 'zone' }, h.x, h.z, 0.05);
        if (o.chainOf) o.chain = { of: o.chainOf.of, next: 0, run: this.nextId++, until: this.now + 2.2 };
      }
    }
    if (h.skills.giveBack >= 10) this.makeReady(h, ['giveBack']);
  },
  threadHeal(foe, h, n) {
    const t = h?.thread;
    if (!t || t.foe !== foe || this.now > t.until) return;
    const worst = this.standing().reduce((a, b) => (b.hp / b.stats.hp < a.hp / a.stats.hp ? b : a), h);
    this.heal(worst, n * t.value, h);
  },
  shareHeal(h, n) {
    for (const caster of this.standing()) {
      const t = caster.thread;
      if (!t?.ally || this.now > t.until) continue;
      if (caster === h || t.ally === h) this.heal(caster === h ? t.ally : caster, n / 2, caster, true);
    }
  },
  nextSong(h, skill) {
    const each = h.mods.medley;
    if (!each) return;
    if (h.lastSong && h.lastSong !== skill.id) h.verve = Math.min(3, h.verve + 1);
    else if (h.lastSong === skill.id) {
      h.verve = 0;
      for (const o of this.standing()) if (o.statuses.get('verve')?.h === h) this.strip(o, 'verve');
    }
    h.lastSong = skill.id;
    if (h.verve) for (const o of this.standing()) if (dist(o, h) <= skill.r) this.give(o, 'verve', { until: this.now + 10, value: each * h.verve, h });
  },
  fallAgain(h) {
    const a = h.again;
    h.again = null;
    if (a?.skill.falls) this.castPart(h, a.skill, a.of === 'hangingStar' ? (this.nearestFoe(a.tx, a.tz)?.x ?? a.tx) : a.tx, a.of === 'hangingStar' ? (this.nearestFoe(a.tx, a.tz)?.z ?? a.tz) : a.tz, 0.1, { again: a, extra: (a.grows ?? 0) * (this.now - a.born) });
  },
  tendWays() {
    for (const h of this.heroes) {
      if (h.chain && this.now > h.chain.until) h.chain = null;
      if (h.linkAgain && (this.now > h.linkAgain.until || h.down || h.gone)) h.linkAgain = null;
      if (h.sequence && (this.now > h.sequence.until || h.down || h.gone)) h.sequence = null;
      if (h.down || h.gone) {
        h.again = h.hand = h.thread = h.paid = h.stands = h.dare = h.chain = null;
        h.answerUntil = 0;
        continue;
      }
      if (h.again && this.now > h.again.until) this.fallAgain(h);
      if (h.heat && this.now > h.heatAt) { h.heat -= 1; h.heatAt = this.now + 7; this.showHeat(h); }
      if (h.stands && !h.stands.used && this.now > h.stands.until + 0.25) { h.stands.used = true; this.makeReady(h, ['bedrock'], 4.5); }
      if (h.dare && this.now > h.dare.until) { if (h.dare.skill.dare.half) this.makeReady(h, ['dare'], 6); h.dare = null; }
      if (h.trailing && this.now < h.trailing.until && this.now >= h.trailing.next) {
        const { t } = h.trailing;
        h.trailing.next = this.now + 0.3;
        const ice = { id: this.nextId++, h, skill: { id: 'blackIce', level: h.skills.blackIce, r: t.r }, x: h.x, z: h.z, born: this.now, until: this.now + t.stays, next: Infinity, ice: t, job: {} };
        this.fields.push(ice);
        this.events.push(this.fieldView(ice));
      }
      if (h.again?.of === 'longNote' && (h.again.next ?? 0) <= this.now) {
        const { note } = skillOf(h, 'longNote', h.skills.longNote);
        h.again.next = this.now + 0.5;
        const held = this.now - h.again.born;
        for (const f of this.foesIn({ k: 'circle', x: h.x, z: h.z, r: note.r })) {
          this.grant(f, { id: 'slow', time: 0.8, value: Math.min(0.45, 0.1 + note.slow * held) }, h);
          if (note.weaken) this.grant(f, { id: 'weaken', time: 1.5, value: note.weaken }, h);
        }
      }
      if (h.hand && this.now >= h.hand.next) {
        h.hand.next = this.now + 0.5;
        h.mana -= h.stats.mana * h.hand.drain * 0.5;
        if (h.mana <= 0) { h.mana = 0; h.hand = null; continue; }
        for (const o of this.standing()) if (dist(o, h) < h.hand.r) {
          this.give(o, 'might', { until: this.now + 1.2, value: h.hand.value, h });
          if (h.hand.keen) this.give(o, 'keen', { until: this.now + 1.2, value: h.hand.keen, h });
          if (h.hand.guard) this.give(o, 'guard', { until: this.now + 1.2, value: h.hand.guard, h });
        }
      }
    }
    if (Math.floor(this.now * 4) !== this.iceBeat) {
      this.iceBeat = Math.floor(this.now * 4);
      const ice = this.fields.filter((f) => f.ice && this.now < f.until);
      if (ice.length) {
        for (const f of this.foes) { const on = ice.find((i) => dist(i, f) < i.ice.r + f.radius); if (on) { this.grant(f, { id: 'wet', time: 1.5 }, on.h); this.grant(f, { id: 'slow', time: 0.8, value: on.ice.slow }, on.h); if (on.ice.sunder) this.grant(f, { id: 'sunder', time: 0.8, value: on.ice.sunder }, on.h); } }
        for (const o of this.standing()) if (ice.some((i) => dist(i, o) < i.ice.r)) this.give(o, 'swift', { until: this.now + 0.6, value: ice[0].ice.swift, h: ice[0].h });
      }
    }
    for (const j of [...this.jars]) {
      if (this.now > j.until || j.h.down || j.h.gone) { this.jars.splice(this.jars.indexOf(j), 1); this.emit('fieldEnd', { id: j.id }); continue; }
      if (!j.skill.wall) continue;
      const line = wallShape(j);
      for (const f of this.foesIn(line)) if (!j.touched.has(f.id)) { j.touched.add(f.id); this.afflict(j.h, f, j.skill.touch, true, { skill: j.skill }); }
      this.shots = this.shots.filter((s) => {
        if (s.side !== 'foe' || this.now < s.born) return true;
        const x = s.x + s.vx * (this.now - s.born), z = s.z + s.vz * (this.now - s.born);
        if (!inShape(line, x, z, 0.4)) return true;
        this.emit('gone', { id: s.id, x, z });
        return false;
      });
    }
  },
};
