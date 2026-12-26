/** Hero skills, from the press to the blow, the help, the field and the song. Methods of Fight. See shared/src/skills.js. */
import { BREAK, SKILLS, clampToArena, forward, givesWay, haste, inShape, skillAt } from '@ascension/shared';
import { dist, mod, r2, r3 } from './measure.js';

/** An ally this close to the aim point is the one that is meant. */
const POINTED = 1.6;
/** Below this share of HP a `low` heal is stronger. */
const LOW = 0.35;
const SONG_EVERY = 0.5;
/** How long a song keeps sounding after its bard started another. */
const ENCORE = 5;

const hpShare = (h) => h.hp / h.stats.hp;

export const skills = {
  /** The basic attack and what is in the slots. */
  usable(h, id) {
    return id === h.basic || h.slots.includes(id);
  },

  cast(h, m) {
    const at = this.timeOf(m.at);
    this.move(h, m);
    if (h.down) return;
    const no = (why) => this.emit('deny', { id: h.id, what: m.skill, why, ready: r3(h.ready[m.skill] ?? 0), busy: r3(h.busyUntil) });
    if (!this.usable(h, m.skill)) return void this.emit('deny', { id: h.id, what: m.skill, why: 'locked', ready: 0 });
    const skill = skillAt(m.skill, h.skills[m.skill]);
    const free = skill.id === h.basic ? h.busyUntil : Math.min(h.busyUntil, h.givesWay);
    if (at < free - 0.08) return void no('busy');
    if (at < (h.ready[skill.id] ?? 0) - 0.08) return void no('cooldown');
    if (h.mana < skill.mana) return void no('mana');
    const from = this.posAt(h, at);
    const { yaw } = m;
    let tx = m.tx ?? from.x + forward(yaw)[0] * 5;
    let tz = m.tz ?? from.z + forward(yaw)[1] * 5;
    const reach = Math.hypot(tx - from.x, tz - from.z);
    if (skill.range && reach > skill.range) {
      tx = from.x + ((tx - from.x) / reach) * skill.range;
      tz = from.z + ((tz - from.z) / reach) * skill.range;
    }
    [tx, tz] = clampToArena(tx, tz);
    const job = { h, skill, yaw, tx, tz, x: from.x, z: from.z, struck: new Map() };
    if (skill.kind === 'aid' && !skill.aid.some((a) => this.receivers(a, job).length)) return void no('alone');

    const pace = haste(h.stats, this.value(h, 'swift'));
    h.mana -= skill.mana;
    h.reviving = null;
    // What was cut off, or begun a little early, is still owed: nobody gets more done by it.
    h.busyUntil = Math.max(at, h.busyUntil) + skill.dur / pace;
    h.givesWay = skill.id === h.basic ? at + givesWay(skill, pace) : Infinity;
    if (skill.cd) h.ready[skill.id] = r3(at + skill.cd / (1 + this.value(h, 'tempo')));
    const hit = at + skill.wind / pace;
    if (skill.iframes) h.safe.push([at, at + skill.iframes]);
    if (skill.kind === 'dash' || skill.kind === 'leap') this.allow(h, skill.range + 0.4, at);
    if (skill.kind === 'blink') {
      this.allow(h, skill.range + 4, at);
      job.prey = this.nearestFoe(tx, tz);
    }
    if (skill.kind === 'shot') this.shoot(h, job, hit);
    else for (let i = 0; i < skill.hits; i++) this.effects.push({ h, job, at: hit + (skill.delay ?? 0) + i * skill.every, first: i === 0 });
    this.emit('cast', { id: h.id, s: skill.id, l: skill.level, at: r3(at), hit: r3(hit), x: r2(from.x), z: r2(from.z), yaw: r2(yaw), tx: r2(tx), tz: r2(tz), ready: skill.cd ? h.ready[skill.id] : 0 });
  },

  runEffects() {
    const due = this.effects.filter((e) => e.at <= this.now);
    if (!due.length) return;
    this.effects = this.effects.filter((e) => e.at > this.now);
    for (const e of due) if (!e.h.down && !this.result) this.land(e);
  },

  /** One hit of a cast lands; `first` is when everything else it does happens too. */
  land({ h, job, first }) {
    const { skill } = job;
    this.strike(h, this.under(job), job);
    if (this.result) return;
    if (skill.kind !== 'field' && skill.kind !== 'song') {
      for (const a of skill.aid) if (a.everyHit || (first && !a.onHit)) this.aid(h, a, this.receivers(a, job));
    }
    if (!first) return;
    if (skill.kind === 'song') this.sing(h, skill);
    if (skill.kind === 'field') this.layField(h, skill, job.tx, job.tz);
    if (skill.leaves) this.layField(h, { ...skillAt(skill.leaves, skill.level), time: skill.leavesTime }, job.tx, job.tz);
    if (skill.lingers) this.layField(h, lingering(skill), job.tx, job.tz);
    if (skill.keepSong) this.finishSong(h, skill.keepSong);
    if (skill.freshDodges) {
      h.charges = h.maxCharges;
      this.emit('ready', { id: h.id, ready: {}, charges: h.charges });
    }
  },
  /** Enemies this cast touches when it lands. */
  under({ h, skill, yaw, tx, tz, x, z, prey }) {
    switch (skill.kind) {
      case 'cone':
        return this.foesIn({ k: 'cone', x: h.x, z: h.z, yaw, r: skill.r, arc: skill.arc });
      case 'nova':
        return this.foesIn({ k: 'circle', x: h.x, z: h.z, r: skill.r });
      case 'line':
        return this.foesIn({ k: 'line', x: h.x, z: h.z, yaw, len: skill.range, w: skill.w });
      case 'dash':
        return this.foesIn({ k: 'line', x, z, yaw, len: skill.range + 0.8, w: skill.w });
      case 'leap':
      case 'zone':
        return this.foesIn({ k: 'circle', x: tx, z: tz, r: skill.r });
      case 'blink': {
        const near = prey && !prey.dead ? prey : this.nearestFoe(h.x, h.z);
        return near && dist(near, h) <= skill.r + near.radius + 0.8 ? [near] : [];
      }
      default:
        return [];
    }
  },
  foesIn(shape) {
    return this.foes.filter((f) => !f.dead && inShape(shape, f.x, f.z, f.radius + 0.15));
  },
  nearestFoe(x, z) {
    let best = null;
    for (const f of this.foes) if (!f.dead && (!best || Math.hypot(f.x - x, f.z - z) - f.radius < Math.hypot(best.x - x, best.z - z) - best.radius)) best = f;
    return best;
  },

  // ---------------------------------------------------------------- damage

  /** A cast hits these enemies at one moment. `share` lowers the damage of side shots. */
  strike(h, foes, job, share = 1) {
    const { skill } = job;
    const before = job.struck.size;
    const hit = foes.filter((f) => this.strikeFoe(h, f, job, share));
    if (!hit.length) return;
    if (!before) {
      h.mana = Math.min(h.stats.mana, h.mana + skill.gain);
      for (const a of skill.aid) if (a.onHit) this.aid(h, a, this.receivers(a, job));
    }
    if (skill.mendOnHit) this.heal(h, h.stats.hp * skill.mendOnHit, h);
    if (job.poison) this.spreadPoison(job);
  },

  strikeFoe(h, foe, job, share) {
    if (foe.dead || (foe.boss && this.now < foe.inertUntil)) return false;
    const { skill } = job;
    // A mark counts for every hit of the first cast that finds it, unless that cast was already hitting this enemy.
    const fresh = !job.struck.has(foe.id);
    if (fresh) job.struck.set(foe.id, skill.id === h.basic ? 0 : this.value(foe, 'mark'));
    const mark = job.struck.get(foe.id);
    const part = (skill.kind === 'field' ? skill.every : 1 / skill.hits) * share;
    const power = skill.execute && foe.hp < foe.maxHp * skill.execute.below ? skill.execute.power : skill.power;
    const poison = skill.spreadTo && foe.statuses.get('poison');
    if (poison && !(job.poison?.dps >= poison.dps)) job.poison = { ...poison, from: foe };
    this.hit(h, foe, power * part * (1 + mark), skill);
    if (fresh && mark) foe.statuses.delete('mark');
    if (skill.rupture && !foe.dead) this.rupture(h, foe, skill);
    if (foe.dead) {
      if (skill.resetOnKill) this.makeReady(h, [skill.id]);
      return true;
    }
    this.addPoise(foe, skill.poise * part * (1 + mod(h, 'poise')));
    for (const s of skill.to) if (!(s.lesser && foe.boss)) this.grant(foe, s, h);
    return true;
  },

  /** What strengthens or weakens all damage of a hero to an enemy, over time as well. */
  force(h, foe) {
    return (1 + this.value(h, 'might') + this.value(h, 'focus')) * (1 - this.value(h, 'weaken')) * (1 + this.value(foe, 'sunder'));
  },
  /** A single blow of `power` x attack, with everything that only blows profit from. */
  hit(h, foe, power, { id, s = id, critIf }) {
    const broken = foe.brokenUntil > this.now;
    const sure = critIf && [critIf].flat().some((c) => (c === 'broken' ? broken : foe.statuses.has(c)));
    const crit = sure || this.rng.chance(h.stats.crit / 100 + this.value(h, 'keen'));
    let n = h.stats.atk * power * this.force(h, foe) * this.rng.range(0.95, 1.05);
    if (crit) n *= h.stats.critDmg / 100;
    if (broken) n *= 1 + BREAK.bonus + mod(h, 'vsBroken');
    if (foe.statuses.size) n *= 1 + mod(h, 'vsStatus') + (h.classId === 'assassin' ? 0.2 : 0);
    if (foe.statuses.has('slow') || foe.statuses.has('stun')) n *= 1 + mod(h, 'vsSlow');
    this.wound(foe, h, n, { crit, s });
  },
  wound(foe, h, amount, { crit, dot, s }) {
    const n = Math.max(1, Math.round(amount));
    h.tally.damage += Math.min(n, foe.hp);
    foe.hp -= n;
    this.emit('dmg', { id: foe.id, by: h.id, n, ...(crit && { crit: 1 }), ...(dot && { dot }), ...(s && { s }) });
    if (foe.hp <= 0) this.kill(foe);
    else if (foe.boss && !foe.wounded && foe.hp < foe.maxHp / 2) {
      foe.wounded = true;
      foe.called = false;
      foe.restUntil = Math.max(foe.restUntil, this.now + 0.9);
      this.emit('phase', { id: foe.id });
    }
  },

  /** All damage over time still to come happens now. `keep` leaves that share of the poison. */
  rupture(h, foe, skill) {
    let rest = 0;
    for (const [id, st] of foe.statuses) {
      if (!st.dps) continue;
      const left = st.until - st.paid;
      rest += st.dps * left;
      if (id === 'poison' && skill.keep) foe.statuses.set(id, { ...st, until: this.now + left * skill.keep, paid: this.now });
      else foe.statuses.delete(id);
    }
    if (rest) this.wound(foe, h, rest * (1 + skill.rupture) * this.force(h, foe), { s: skill.id });
  },
  /** The poison of a ruptured enemy, as it was, goes to those near it that the cut itself did not reach. */
  spreadPoison({ skill, struck, poison: { from, h, dps, until, paid } }) {
    for (const f of this.foes) {
      if (!f.dead && !struck.has(f.id) && dist(from, f) <= skill.spreadTo + from.radius) this.give(f, 'poison', { until: this.now + until - paid, dps, h });
    }
  },

  // ---------------------------------------------------------------- help

  /**
   * Who one part of a skill's help goes to. `job` says where: { h, skill, tx, tz, area }.
   * Without a reach of its own, the help stays inside `area`, or the circle at the aim point.
   */
  receivers(a, job) {
    const { h, skill, tx, tz } = job;
    if (a.who === 'self') return [h];
    const area = a.r ? { x: h.x, z: h.z, r: a.r } : (job.area ?? { x: tx, z: tz, r: skill.r });
    const near = (a.raise ? this.heroes.filter((o) => o.down && !o.gone) : this.standing()).filter((o) => !(a.others && o === h) && dist(o, area) <= area.r);
    const aim = { x: tx, z: tz };
    if (a.raise) return near.sort((p, q) => dist(p, aim) - dist(q, aim)).slice(0, a.raise.n);
    if (a.who === 'allies') return near;
    // What a blow sets off was aimed at an enemy, so it cannot mean the ally who stands there.
    const meant = a.onHit ? [] : near.filter((o) => dist(o, aim) <= POINTED).sort((p, q) => dist(p, aim) - dist(q, aim));
    if (meant.length) return meant.slice(0, 1);
    const worst = near.sort((p, q) => hpShare(p) - hpShare(q) || dist(p, h) - dist(q, h))[0];
    if (a.others) return worst ? [worst] : [];
    return [worst && hpShare(worst) < 1 ? worst : h];
  },
  /** Give one part of a skill's help. `beat` strengthens and `time` replaces the statuses of a song. */
  aid(h, a, to, { beat = 1, time, song = null } = {}) {
    for (const o of to) {
      const worth = ({ power = 0, hpPct = 0, ownHpPct = 0, self = 1 }) => (power * h.stats.atk + hpPct * o.stats.hp + ownHpPct * h.stats.hp) * (o === h ? self : 1);
      if (a.raise) this.raise(o, a.raise);
      if (a.cleanse) this.cleanse(o);
      if (a.heal) this.heal(o, worth(a.heal) * (hpShare(o) < LOW ? (a.heal.low ?? 1) : 1), h);
      if (a.mana) this.fillMana(o, a.mana);
      if (a.shield) this.shield(o, worth(a.shield), a.shield.time * (o === h ? 1 : 1 + mod(h, 'buffTime')));
      for (const s of a.grant ?? []) this.grant(o, s, h, { beat, time: time ?? s.time, song });
    }
  },

  // ---------------------------------------------------------------- fields

  layField(h, skill, x, z) {
    const field = {
      id: this.nextId++, h, skill, x, z, born: this.now, until: this.now + skill.time, next: this.now,
      job: { h, skill, tx: x, tz: z, area: { x, z, r: skill.r }, struck: new Map() },
    };
    this.fields.push(field);
    this.events.push(this.fieldView(field));
  },
  tendFields() {
    if (!this.fields.length) return;
    for (const f of this.fields) {
      if (this.now < f.next || f.next >= f.until - 1e-6) continue;
      f.next += f.skill.every;
      if (f.skill.power) this.strike(f.h, this.foesIn({ k: 'circle', ...f.job.area }), f.job);
      for (const a of f.skill.aid) this.aid(f.h, a, this.receivers(a, f.job));
      if (this.result) return;
    }
    this.fields = this.fields.filter((f) => this.now < f.until);
  },
  fieldView({ id, h, skill, x, z, born, until }) {
    return { k: 'field', id, by: h.id, s: skill.id, l: skill.level, x: r2(x), z: r2(z), r: skill.r, born: r3(born), until: r3(until) };
  },

  // ---------------------------------------------------------------- songs

  /** Start a song. The one before it sounds a little longer, and one that was already fading stops. */
  sing(h, skill) {
    const mine = this.songs.filter((s) => s.h === h);
    let song = mine.find((s) => s.skill.id === skill.id);
    for (const s of mine) {
      if (s === song) continue;
      if (s.fading) this.endSong(s);
      else {
        Object.assign(s, { fading: true, until: this.now + ENCORE });
        this.events.push(this.songView(s));
      }
    }
    if (!song) this.songs.push(song = { h, skill, r: skill.r + mod(h, 'songRange'), born: this.now, next: this.now });
    Object.assign(song, { fading: false, until: this.now + skill.time });
    this.events.push(this.songView(song));
  },
  tendSongs() {
    for (const song of this.songs) {
      if (this.now >= song.until) this.endSong(song);
      else if (this.now >= song.next) {
        song.next += SONG_EVERY;
        this.soundSong(song);
      }
    }
  },
  /** Everyone who hears the song gets what it gives; whoever does not any more keeps it only until it fades. */
  soundSong(song, time) {
    const { h, skill, r } = song;
    const area = { x: h.x, z: h.z, r };
    const how = { song, time, beat: this.now < h.beatUntil ? 1 + mod(h, 'beat') : 1 };
    for (const a of skill.aid) this.aid(h, a, this.receivers(a, { h, skill, area }), how);
    for (const f of skill.to.length ? this.foesIn({ k: 'circle', ...area }) : []) {
      for (const s of skill.to) if (!(s.lesser && f.boss)) this.grant(f, s, h, { ...how, time: time ?? s.time });
    }
    for (const o of this.heroes) if (dist(o, area) > r) this.fade(o, song);
  },
  /** Everyone in reach keeps the running song's effect for `time`; the song ends and all songs are ready. */
  finishSong(h, time) {
    const song = this.songs.find((s) => s.h === h && !s.fading);
    if (song) {
      this.soundSong(song, time);
      this.endSong(song);
    }
    this.makeReady(h, h.slots.filter((id) => SKILLS[id].kind === 'song'));
  },
  endSong(song) {
    this.songs = this.songs.filter((s) => s !== song);
    for (const h of this.heroes) this.fade(h, song);
    this.emit('songEnd', { by: song.h.id, s: song.skill.id });
  },
  songView({ h, skill, r, born, until }) {
    return { k: 'song', by: h.id, s: skill.id, l: skill.level, r: r2(r), born: r3(born), until: r3(until) };
  },
};

/** The healing light some skills leave behind, as a field. */
function lingering({ id, level, r, lingers, aid }) {
  const every = 0.5;
  return { id, level, kind: 'field', r, time: lingers.time, every, power: 0, to: [], aid: [{ who: 'allies', heal: { power: lingers.heal * every, self: aid[0].heal.self } }] };
}
