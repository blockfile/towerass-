/**
 * What a modelled player casts next. Every skill they could use now is worth something, counted in multiples of attack:
 * damage as it is, help and hindrance by what they save or add for the party. The best worth per second wins.
 */
import { CLASSES, STATUSES, forward, haste, inShape, skillAt } from '@ascension/shared';

/** Damage per second of an ordinary hero as a multiple of attack. */
const DPS = 2.5;
/** Worth of a full HP bar for someone about to die. */
const LIFE = 100;
/** Share of maximum HP a hero loses per second in a normal fight. */
const DRAIN = 0.012;

const hpShare = (h) => h.hp / h.stats.hp;
const near = (a, x, z) => Math.hypot(a.x - x, a.z - z);
/** What giving `share` of maximum HP is worth to this hero. */
const lifeWorth = (h, share) => LIFE * Math.min(share, 1 - hpShare(h)) * (1 - hpShare(h));
const guardWorth = (h, share) => LIFE * share * (1.25 - hpShare(h));
/** Seconds a new status adds to what is there. */
function adds(fight, u, id, strength, time) {
  const old = u.statuses.get(id);
  if (!old) return time;
  const now = old.dps || old.value;
  if (now > strength + 1e-6) return 0;
  return now < strength - 1e-6 ? time * (1 - now / strength) : Math.max(0, time - (old.until - fight.now));
}

export class Tactics {
  constructor(fight, h, { twist }) {
    Object.assign(this, { fight, h, twist });
    this.known = [CLASSES[h.classId].basic, ...h.slots].map((id) => skillAt(id, h.skills[id]));
    this.healer = this.known.some((s) => s.aid.some((a) => a.heal && a.who !== 'self') && s.kind === 'aid');
    this.songs = this.known.filter((s) => s.kind === 'song');
  }

  /** [{ skill, worth per second, aim }] for everything usable at this moment, best first. `me` is where the player stands. */
  options(me, prey) {
    const { fight, h } = this;
    const allies = fight.standing();
    const might = allies.reduce((n, o) => n + o.stats.atk, 0) / h.stats.atk;
    this.party = { allies, dps: might * DPS };
    const pace = haste(h.stats, fight.value(h, 'swift'));
    const out = [];
    for (const skill of this.known) {
      if (fight.now < (h.ready[skill.id] ?? 0) || h.mana < skill.mana) continue;
      const aim = this.aim(skill, prey);
      const help = this.help(skill, me, aim);
      const harm = this.inReach(skill, me, prey) ? this.harm(skill, me, aim, prey) : 0;
      if (skill.kind !== 'aid' && skill.kind !== 'song' && !harm && !(skill.kind === 'nova' && help)) continue;
      // Whoever keeps others standing does not spend the last mana on damage.
      if (!help && skill.mana && this.reserve() > h.mana - skill.mana) continue;
      const worth = (help + harm) / (Math.max(skill.dur, skill.wind) / pace + 0.08);
      if (worth > 0) out.push({ skill, worth, aim });
    }
    return out.sort((a, b) => b.worth - a.worth);
  }
  reserve() {
    if (this.songs.length) return Math.min(...this.songs.map((s) => s.mana));
    return this.healer && this.party.allies.length > 1 ? this.h.stats.mana * 0.25 : 0;
  }

  aim(skill, prey) {
    const part = skill.kind === 'aid' && skill.aid.find((a) => a.who === 'ally' || a.raise);
    if (!part) return prey;
    const { fight, h } = this;
    if (part.raise) return fight.heroes.find((o) => o.down && !o.gone) ?? h;
    const list = this.party.allies.filter((o) => !(part.others && o === h));
    if (!list.length) return h;
    const lacks = (o) => (part.grant ?? []).reduce((n, s) => n + adds(fight, o, s.id, this.strength(s), s.time), 0) * 0.01;
    const care = (o) => (part.heal ? lifeWorth(o, 1) : 1.2 - hpShare(o)) + lacks(o);
    return list.reduce((a, b) => (care(b) > care(a) ? b : a));
  }
  strength(s) {
    return s.power ? s.power * this.h.stats.atk : (s.value ?? 0);
  }

  inReach(skill, me, prey) {
    if (!prey) return false;
    const d = near(prey, me.x, me.z) - prey.radius;
    return d < (['cone', 'nova', 'song'].includes(skill.kind) ? skill.r : (skill.range ?? 0));
  }

  // ---------------------------------------------------------------- against enemies

  /** [enemy, how many times the skill's power it takes] */
  targets(skill, me, aim, prey) {
    const { foes } = this.fight;
    const yaw = Math.atan2(prey.x - me.x, prey.z - me.z);
    const within = (shape) => foes.filter((f) => inShape(shape, f.x, f.z, f.radius + 0.1)).map((f) => [f, 1]);
    switch (skill.kind) {
      case 'cone':
        return within({ k: 'cone', x: me.x, z: me.z, yaw, r: skill.r, arc: skill.arc });
      case 'nova':
        return within({ k: 'circle', x: me.x, z: me.z, r: skill.r });
      case 'line':
      case 'dash':
        return within({ k: 'line', x: me.x, z: me.z, yaw, len: skill.range, w: skill.w });
      case 'zone':
      case 'leap':
      case 'field':
        return within({ k: 'circle', x: aim.x, z: aim.z, r: skill.r });
      case 'song':
        return within({ k: 'circle', x: me.x, z: me.z, r: skill.r });
      case 'blink':
        return [[prey, 1]];
      case 'shot': {
        if (skill.blast) return within({ k: 'circle', x: prey.x, z: prey.z, r: skill.blast });
        const count = new Map();
        for (let i = 0; i < skill.n; i++) {
          const a = yaw + (skill.n > 1 ? (i / (skill.n - 1) - 0.5) * skill.spread : 0);
          const hit = foes.filter((f) => inShape({ k: 'line', x: me.x, z: me.z, yaw: a, len: skill.range, w: skill.size * 2 }, f.x, f.z, f.radius));
          const first = skill.pierce ? hit : hit.sort((p, q) => near(p, me.x, me.z) - near(q, me.x, me.z)).slice(0, 1);
          for (const f of first) count.set(f, (count.get(f) ?? 0) + 1);
        }
        return [...count];
      }
      default:
        return [];
    }
  }

  harm(skill, me, aim, prey) {
    if (!skill.power && !skill.to.length) return 0;
    const { fight, h } = this;
    if (skill.kind === 'song') return this.songWorth(skill, this.targets(skill, me, aim, prey).reduce((n, [f]) => n + this.hinder(skill, f, skill.time), 0) / skill.time);
    let worth = 0;
    for (const [foe, times] of this.targets(skill, me, aim, prey)) {
      const broken = foe.brokenUntil > fight.now;
      const sure = [skill.critIf ?? []].flat().some((c) => (c === 'broken' ? broken : foe.statuses.has(c)));
      const chance = sure ? 1 : Math.min(1, h.stats.crit / 100 + fight.value(h, 'keen'));
      let power = skill.execute && foe.hp < foe.maxHp * skill.execute.below ? skill.execute.power : skill.power;
      // Enemies walk out of a field sooner or later.
      if (skill.kind === 'field') power *= skill.time * (foe.boss ? 0.7 : 0.5);
      let n = power * times * (1 + chance * (h.stats.critDmg / 100 - 1)) * (broken ? 1.5 : 1) * (skill.cd ? 1 + fight.value(foe, 'mark') : 1);
      if (skill.rupture) n += this.dueDamage(foe) * (skill.rupture + 0.25);
      // The long cooldowns wait for a stance that is about to break.
      if (skill.cd >= 20 && foe.boss && !broken && foe.poise > foe.poiseMax * 0.7) n *= 0.25;
      worth += Math.min(n, (foe.hp / h.stats.atk) * 1.2) + this.hinder(skill, foe) + (skill.poise * times * (1 + (h.mods.poise ?? 0)) * (this.party.dps * 2 + 4)) / Math.max(60, foe.poiseMax);
    }
    return worth;
  }
  /** Damage over time still to come, as a multiple of attack. */
  dueDamage(foe) {
    let n = 0;
    for (const st of foe.statuses.values()) n += st.dps * (st.until - st.paid);
    return n / this.h.stats.atk;
  }
  /** What the statuses of a skill do to an enemy who lives long enough to feel them. */
  hinder(skill, foe, lasts) {
    const { fight, h, party } = this;
    const life = foe.hp / (party.dps * h.stats.atk);
    let worth = 0;
    for (const s of skill.to) {
      if (s.lesser && foe.boss) continue;
      const strength = s.power ? this.strength(s) * (1 + (h.mods.dot ?? 0)) : (s.value ?? 0);
      const time = Math.min(life, adds(fight, foe, s.id, strength, lasts ?? s.time));
      if (s.power) worth += time * (strength / h.stats.atk);
      else if (s.id === 'sunder') worth += time * s.value * party.dps;
      else if (s.id === 'mark') worth += time > 1 ? s.value * 3 : 0;
      else if (s.id === 'weaken') worth += time * s.value * (foe.boss ? party.allies.length : 1) * LIFE * DRAIN * 1.5;
      else if (s.id === 'stun') worth += time * 1.5;
      else if (s.id === 'slow') worth += time * s.value;
    }
    return worth;
  }

  // ---------------------------------------------------------------- for heroes

  help(skill, me, aim) {
    const { fight, h, party } = this;
    if (skill.kind === 'song' && !skill.aid.length) return 0;
    let worth = 0;
    for (const a of skill.aid) {
      const list = a.raise ? fight.heroes.filter((o) => o.down && !o.gone).slice(0, a.raise.n)
        : a.who === 'self' ? [h]
          : a.who === 'ally' ? [aim === h || !aim?.characterId ? h : aim].filter((o) => !(a.others && o === h))
            : party.allies.filter((o) => !(a.others && o === h) && (a.r ? near(o, me.x, me.z) <= a.r : skill.kind === 'song' ? near(o, me.x, me.z) <= skill.r : aim && near(o, aim.x, aim.z) <= skill.r));
      for (const o of list) worth += a.raise ? 60 : this.partWorth(skill, a, o);
    }
    if (skill.kind === 'song') return this.songWorth(skill, worth / skill.time);
    if (skill.keepSong) worth += this.crescendoWorth(skill);
    if (skill.freshDodges && h.charges === 0) worth += 3;
    return worth;
  }
  partWorth(skill, a, o) {
    const { fight, h } = this;
    const own = o === h ? (a.heal?.self ?? 1) : 1;
    const times = a.everyHit ? skill.hits : 1;
    let worth = 0;
    if (a.heal) worth += lifeWorth(o, (((a.heal.power ?? 0) * h.stats.atk) / o.stats.hp + (a.heal.hpPct ?? 0)) * own * times * (1 + (h.mods.healing ?? 0)));
    if (a.shield) worth += guardWorth(o, ((a.shield.power ?? 0) * h.stats.atk + (a.shield.ownHpPct ?? 0) * h.stats.hp) / o.stats.hp + (a.shield.hpPct ?? 0)) * (o.shield ? 0.3 : 0.7);
    if (a.mana) worth += Math.min(a.mana, 1 - o.mana / o.stats.mana) * 14;
    if (a.cleanse) {
      for (const [id, st] of o.statuses) if (STATUSES[id].bad) worth += 1 + (st.dps * Math.max(0, st.until - fight.now) * LIFE) / o.stats.hp;
    }
    for (const s of a.grant ?? []) worth += this.grantWorth(s, o, skill.kind === 'song' ? skill.time : s.time);
    return worth;
  }
  grantWorth(s, o, lasts) {
    const { fight, h, party } = this;
    const time = adds(fight, o, s.id, this.strength(s), lasts);
    const dps = (DPS * o.stats.atk) / h.stats.atk;
    switch (s.id) {
      case 'might':
        return time * s.value * dps;
      case 'swift':
        return time * s.value * dps * 0.7;
      case 'tempo':
        return time * s.value * dps * 0.6;
      case 'keen':
        return time * Math.min(s.value, 1 - o.stats.crit / 100) * dps * (o.stats.critDmg / 100 - 1);
      case 'flow':
        return time * s.value * (1 - o.mana / o.stats.mana) * 0.8;
      case 'regen':
        return lifeWorth(o, (this.strength(s) * time) / o.stats.hp + 0.02);
      case 'guard':
        return guardWorth(o, time * s.value * DRAIN * 1.5);
      case 'aegis':
        return time > 1 ? guardWorth(o, 0.06 * s.value) : 0;
      case 'oath':
        return hpShare(h) > 0.4 ? guardWorth(o, time * s.value * DRAIN) : 0;
      case 'taunt':
        return party.allies.length > 1 && hpShare(h) > 0.4 && time > 0 ? 3 : 0;
      case 'veil':
        return party.allies.length > 1 && hpShare(o) < 0.6 ? 4 : 0;
      default:
        return 0;
    }
  }

  // ---------------------------------------------------------------- songs

  running() {
    return this.fight.songs.find((s) => s.h === this.h && !s.fading);
  }
  /** `rate`: what the song is worth per second to those who would hear it and do not yet. */
  songWorth(skill, rate) {
    const { fight, h } = this;
    const song = this.running();
    if (!song) return rate * 12;
    if (song.skill.id === skill.id) return song.until - fight.now < 1.5 ? 6 : 0;
    const fading = fight.songs.some((s) => s.h === h && s.fading && s.until - fight.now > 0.6);
    // Those who can, start the other song whenever the last one has faded: both sound for the Encore.
    if (this.twist) return fading || h.mana < h.stats.mana * 0.35 ? 0 : rate * 5;
    return rate > this.songRate(song.skill) * 1.5 ? rate * 4 : 0;
  }
  /** What a running song gives per second, as if nobody had its effects. */
  songRate(skill) {
    const { party, h } = this;
    let rate = 0;
    for (const a of skill.aid) for (const s of a.grant ?? []) {
      for (const o of party.allies) rate += s.id === 'regen' ? lifeWorth(o, this.strength(s) / o.stats.hp) : s.id === 'might' ? (s.value * DPS * o.stats.atk) / h.stats.atk : (s.value ?? 0) * DPS * 0.6;
    }
    for (const s of skill.to) rate += s.id === 'sunder' ? s.value * party.dps : (s.value ?? 0) * party.allies.length * 0.8;
    return rate;
  }
  crescendoWorth(skill) {
    const song = this.running();
    return song && this.songs.length > 1 ? this.songRate(song.skill) * skill.keepSong * 0.8 : 0;
  }
}

/** Where a skill sends the hero: the distance walked during a dash, a leap or a step through the shadows. */
export function carried(skill, d, yaw) {
  if (!['dash', 'leap', 'blink'].includes(skill.kind)) return null;
  const go = Math.max(0, Math.min(skill.range, d - 0.8));
  const [fx, fz] = forward(yaw);
  return { x: (fx * go) / 0.25, z: (fz * go) / 0.25 };
}
