import { spendArrows } from './loadout.js';
import { contactPatrols } from './journey.js';
import { frostRetaliation, rareDefense } from './rare.js';
import { beginRage, rageFloor } from './rage.js';
import { cardSkill, weaponContact, weaponElement, propertyRate, FAVORED_SIZE, SIZE_BONUS, ITEM_TEMPLATES } from '@ascension/shared';
import { buffCards, spent, interruptedCards, refreshPace } from './cardActions.js';
import { contact, allDamage, cardHit, extraHit, buildBreak } from './cardDamage.js';
import { shieldGiven } from './cardSupport.js';
/** Hero skills, from the press to the blow, the help, the field and the song. Methods of Fight. See shared/src/skills.js. */
import { releaseSpirit, onSpiritHit, punchThrough } from './spirit.js';
import { spiritBlock, BUFFS, skillBuff, BREAK, exposure, SKILLS, TAKES, supportPower, healingPower, basicMana, WEAK, WRONG, attackOf, attackStat, cooldownSeconds, barred, criticalStatus, forward, targetedAid, resolveAid, givesWay, missChance, mitigation, spellTiming, channelDuration, inShape, isStrong, landsTooSoon, meet, skillOf, CHAIN_TIME, SOONER, POT } from '@ascension/shared';
import { extraBreak, extraDamage, onContact, onSongStart } from './techniques.js';
import { linkCast } from './sequences.js';
import { dist, mod, r2, r3 } from './measure.js';

/** Below this share of HP a `low` heal is stronger. */
const LOW = 0.35;
const PERIODIC = { burn: 'fire', poison: 'poison', cursed: 'shadow' };

// The native skill still determines stats, aim, accuracy and status reactions.
// Re-evaluate the weapon element per target, including each foe in a piercing shot.
function elementOf(h, foe, skill, job) {
  return weaponContact(skill, h.basic)
    ? weaponElement(foe.def, skill.element, job?.arrowElement ?? h.weapon?.imprint, h.statuses.has('consecrated'))
    : skill.element;
}

function damageRate(room, h, foe, element) {
  const rate = propertyRate(foe.def, element);
  if (rate >= 100) return rate;
  const valor = room.songs.some(song => song.skill.id === 'hymnOfValor' && song.until > room.now && dist(song.h, h) <= song.r);
  return valor ? (rate + 100) / 2 : rate;
}
const SONG_EVERY = 0.5;
/** How long a song keeps sounding after its bard started another. */
const ENCORE = 5;

/** Seconds of a field's power that count as one blow for what a combo does to others. */
const FIELD_BLOW = 2;

const hpShare = (h) => h.hp / h.stats.hp;
const NOTHING = { x: 1 };
/** What `vsSlow` counts as slowed. */
const CHILLED = ['slow', 'stun', 'frozen'];

export const skills = {
  /** The basic attack and what is in the slots. */
  usable(h, id) {
    if (id === h.grantedSkill && !h.cards?.usher) return false;
    return id === h.basic || h.slots.includes(id);
  },

  /** Free follow-ups are replicated on change. The ordinary skill keeps its own cooldown. */
  freeCasts(h) {
    const casts = {};
    if (h.down || !(h.chain || h.again || h.linkAgain || h.answerUntil > this.now || h.paid?.until > this.now)) return casts;
    for (const id of [h.basic, ...h.slots]) {
      if (!this.usable(h, id)) continue;
      const { skill, step, answer, again } = this.meant(h, id);
      const paid = h.paid?.n > 0 && this.now <= h.paid.until && (skill.cd || skill.attackPaced) && !skill.paid && skill.id !== 'asuraStrike';
      if (step == null && !answer && !again && !paid) continue;
      const [kind, until] = step != null ? ['chain', h.chain.until] : answer ? ['answer', h.answerUntil]
        : again ? ['repeat', again.until] : ['paid', h.paid.until];
      const name = again?.linked ? `Link ${again.linked.length + 1}/${again.limit}` : skill.name ?? SKILLS[id].name;
      casts[id] = { id: skill.id, name, until: r3(until), kind, level: skill.level, ...(again?.linked && { linked: again.linked, limit: again.limit }), ...(answer && { wind: skill.wind, dur: skill.dur }) };
    }
    return casts;
  },
  tellFreeCasts(h) {
    if (!h.freeKey && !(h.chain || h.again || h.linkAgain || h.answerUntil > this.now || h.paid?.until > this.now)) return;
    const freeCasts = this.freeCasts(h);
    const signature = Object.keys(freeCasts).length ? JSON.stringify(freeCasts) : '';
    if (signature !== (h.freeKey ?? '')) this.emit('freeCasts', { id: h.id, freeCasts });
    h.freeKey = signature;
  },
  /** What a key does now: the next blow of an open chain, an answer, or the skill itself. */
  meant(h, id, at = this.now, held = false) {
    const c = h.chain;
    // Repeating the paid shot leaves the next tap available for the chain.
    if (c && c.of === id && at <= c.until) {
      if (held && SKILLS[id].attackPaced) return { skill: skillOf(h, id, h.skills[id]) };
      return { skill: skillOf(h, h.chainOf.steps[c.next], h.skills[h.chainOf.id]), free: true, step: c.next, run: c.run };
    }
    if (h.linkAgain?.of === id && at <= h.linkAgain.until) return { skill: h.linkAgain.skill, free: true, again: h.linkAgain };
    if (h.again?.of === id && at <= h.again.until) return { skill: h.again.skill, free: true, again: h.again };
    const a = h.answerUntil > 0 && at <= h.answerUntil && h.answers.findLast((x) => x.skill === id);
    if (a) return { skill: skillOf(h, id, h.skills[id], a.change, `answer${h.answers.indexOf(a)}`), free: true, answer: true };
    return { skill: skillOf(h, id, h.skills[id]) };
  },
  cast(h, m) {
    const at = this.timeOf(m.at);
    this.move(h, m);
    if (h.down) return;
    const no = (why) => this.emit('deny', { id: h.id, what: m.skill, why, ready: r3(h.ready[m.skill] ?? 0), busy: r3(h.busyUntil) });
    if (h.glideUntil > at && !h.bound.space.strikes) return void no('busy');
    if (!this.usable(h, m.skill)) return void this.emit('deny', { id: h.id, what: m.skill, why: 'locked', ready: 0 });
    const { skill: original, free, step, answer, run, again } = this.meant(h, m.skill, at, m.held);
    if (h.cards) refreshPace(this, h);
    let skill = cardSkill(original, h.cards, h.stats.cardPace);
    if (h.classId === 'monk') {
      const gate = h.statuses.has('openGate');
      const reason = spiritBlock(skill.id, this.value(h, 'spiritOrbs'), h.statuses.has('fury'), gate, h.mana);
      if (reason) return void no(reason);
      if (skill.id === 'asuraStrike') {
        if (!(h.skills.fury >= 3 && h.skills.throwSphere >= 3)) return void no('locked');
        if (gate) skill = { ...skill, wind: 0, dur: skill.dur - skill.wind };
      }
    }
    const available = skill.id === h.basic ? h.busyUntil : Math.min(h.busyUntil, h.givesWay);
    if (h.casting || at < available - 0.08) return void no('busy');
    if (skill.mirror && !(h.mirror && at <= h.mirror.at + skill.mirror.time)) return void no('nothing');
    if (!free && at < (h.ready[skill.id] ?? 0) - 0.08) return void no('cooldown');
    const paid = !free && h.paid?.n > 0 && at <= h.paid.until && (skill.cd || skill.attackPaced) && !skill.paid && skill.id !== 'asuraStrike' ? h.paid : null;
    if (!free && !paid && h.mana < skill.mana) return void no('mana');
    const from = this.posAt(h, at);
    const { yaw } = m;
    let tx = m.tx ?? from.x + forward(yaw)[0] * 5;
    let tz = m.tz ?? from.z + forward(yaw)[1] * 5;
    const aid = targetedAid(skill);
    const aim = m.tx != null && m.tz != null ? { x: tx, z: tz } : null;
    const { target: ally, problem } = aid ? resolveAid(aid, h, this.heroes, m.allyId, aim) : {};
    if (problem || again?.linked?.includes(ally?.id)) return void no('target');
    if (ally) {
      tx = ally.x;
      tz = ally.z;
    }
    const reach = Math.hypot(tx - from.x, tz - from.z);
    if (skill.range && reach > skill.range) {
      tx = from.x + ((tx - from.x) / reach) * skill.range;
      tz = from.z + ((tz - from.z) / reach) * skill.range;
    }
    [tx, tz] = this.ground.place(tx, tz);
    const job = { h, skill, ally, yaw, tx, tz, x: from.x, z: from.z, judged: new Map(), struck: new Map(), splashed: new Set(), run: run ?? this.nextId++, again, extra: 0 };
    if (skill.kind === 'aid' && !skill.aid.some((a) => this.receivers(a, job).length)) return void no('alone');
    const swift = this.value(h, 'swift');
    const { wind, dur } = spellTiming(skill, h.stats, swift);
    const hit = at + wind;
    if (landsTooSoon(skill, hit, this.foes.filter((f) => !f.dead).map((f) => (f.boss || f.miniboss ? f.rageAt ?? f.inertUntil : 0)))) return void no('asleep');
    if (skill.id === 'asuraStrike') {
      const gap = f => Math.hypot(f.x - tx, f.z - tz);
      job.duel = this.under(job).filter(f => !f.dead && !this.sleeping(f)).sort((a, b) => gap(a) - gap(b))[0];
      if (!job.duel) return void no('Move into melee range');
    }
    this.prepare(h, job);

    job.cost = free || paid ? 0 : skill.mana;
    h.mana -= job.cost;
    if (paid) { paid.n -= 1; job.extra += paid.value; }
    if (!skill.castTime) this.beginWay(h, skill, job, at);
    if (answer) h.answerUntil = 0;
    if (again && !again.linked) h.again = null;
    // What was cut off, or begun a little early, is still owed: nobody gets more done by it.
    const priorBusy = h.busyUntil;
    h.busyUntil = Math.max(at, priorBusy) + dur;
    h.givesWay = skill.id === h.basic ? at + givesWay(skill, wind) : Infinity;
    const until = at + dur + CHAIN_TIME + 0.004 * (h.attrs?.dex ?? 0);
    const chain = step === undefined && h.chainOf?.of === skill.id
      ? { x: from.x, z: from.z, of: skill.id, next: 0, run: job.run, until } : null;
    if (step === 0) Object.assign(h.chain, { next: 1, until });
    else if (step === 1) {
      if (skill.back) {
        const [x, z] = this.ground.place(h.chain.x, h.chain.z);
        this.jump(h, x, z);
        this.emit('go', { at: this.now, list: [[h.id, x, z]] });
      }
      h.chain = null;
      this.makeReady(h, [h.master], SOONER.chain);
    }
    if (skill.cd && !free) h.ready[skill.id] = r3(at + cooldownSeconds(skill, h.stats, this.value(h, 'tempo')) - (job.inTime ?? 0));
    const event = { id: h.id, key: m.skill, s: skill.id, l: skill.level, at: r3(at), hit: r3(hit), x: r2(from.x), z: r2(from.z), yaw: r2(yaw), tx: r2(tx), tz: r2(tz), ready: h.ready[skill.id] ?? 0 };
    if (ally) event.allyId = ally.id;
    if (again?.linked) event.link = true;
    if (skill.id === h.basic || skill.attackPaced) event.duration = r3(dur);
    if (skill.castTime) {
      // Reserve the cost now. No shot, damage, heat or follow-up exists until release.
      const end = hit + channelDuration(skill);
      if (skill.channel) event.channelUntil = r3(end);
      h.casting = { event, at, hit, end, job, chain, paid, priorBusy, released: false };
    } else {
      if (chain) h.chain = chain;
      this.launch(h, skill, job, hit, at);
    }
    this.emit('cast', event);
  },

  cancelCast(h, at) {
    const cast = h.casting;
    if (!cast || (at != null && (at < cast.at || at >= cast.end))) return;
    h.casting = null;
    const { skill } = cast.job;
    h.busyUntil = Math.max(cast.priorBusy, h.parryLock);
    if (cast.released) {
      // Each pulse uses the same job. Earlier hits stand and the committed cost stays spent.
      this.effects = this.effects.filter(e => e.job !== cast.job);
      return cast.event;
    }
    if (cast.paid) {
      cast.paid.n += 1;
      h.freeKey = null; // The local key was consumed even when another paid charge kept the same offer open.
    } else h.mana = Math.min(h.stats.mana, h.mana + (cast.job.cost ?? skill.mana));
    h.ready[skill.id] = 0;
    return cast.event;
  },

  tellCancel(h, event, interrupted = false) {
    if (interrupted) interruptedCards(this, h);
    this.emit('castCancel', { id: h.id, s: event.s, at: event.at, busy: r3(h.busyUntil), mana: Math.floor(h.mana), ready: h.ready[event.s] ?? 0, interrupted });
  },

  releaseSpells() {
    for (const h of this.heroes) {
      const cast = h.casting;
      if (!cast || this.now < cast.hit) continue;
      if (!cast.released && cast.job.duel && (cast.job.duel.dead || this.sleeping(cast.job.duel)
          || !this.under(cast.job).includes(cast.job.duel)
          || spiritBlock('asuraStrike', this.value(h, 'spiritOrbs'), h.statuses.has('fury'), !cast.job.skill.wind, h.mana))) {
        this.tellCancel(h, this.cancelCast(h), true);
        continue;
      }
      if (this.now >= cast.end) h.casting = null;
      if (cast.released || h.down || h.gone) continue;
      cast.released = true;
      const { job, hit, chain } = cast;
      if (chain) h.chain = chain;
      this.beginWay(h, job.skill, job, hit);
      this.launch(h, job.skill, job, hit, hit);
    }
  },

  // Apply exactly once on release, never per target, song pulse or field tick.
  applySkillBuff(h, skill) {
    const buff = skillBuff(skill);
    if (!buff) return;
    buffCards(this, h, buff);
    if (!BUFFS[buff.id].party) return this.grant(h, buff, h);
    for (const ally of this.standing()) if (ally.online) this.grant(ally, buff, h);
  },

  launch(h, skill, job, hit, at) {
    if (h.classId === 'monk') job.skill = skill = releaseSpirit(this, h, skill);
    if (this.stage === 'boss') this.rememberRaidSkill(h, skill);
    if (this.trial) this.strikeMarker(h, skill, job);
    if (h.cards) spent(this, h, job);
    if (skill.ends) this.effects.push({
      h, at: hit + skill.ends.after, first: true,
      job: { ...job, cost: 0, skill: skill.ends, axe: skill.ends.from && this.axeOf(job), judged: new Map(), struck: new Map(), splashed: new Set() },
    });
    job.direct = skill.id !== h.basic && !job.again && !skill.part;
    if (skill.iframes) h.safe.push([at, at + skill.iframes]);
    if (skill.kind === 'dash' || skill.kind === 'leap') this.allow(h, skill.range + 0.4, at);
    if (skill.kind === 'blink') {
      this.allow(h, skill.range + 4, at);
      if (this.atlas) {
        const aim = { x:job.tx, z:job.tz };
        const gap = (p, radius) => dist(aim,p) - radius;
        const live = this.nearestFoe(aim.x,aim.z);
        contactPatrols(this, aim, skill.r, (p,r) => gap(p,r) <= skill.r, gap, live ? gap(live,live.radius) : Infinity);
      }
      job.prey = this.nearestFoe(job.tx, job.tz);
    }
    if (!this.boundBlow(h, job, hit)) {
      if (skill.kind === 'shot') {
        this.applySkillBuff(h, skill);
        this.shoot(h, job, hit);
      } else {
        const arrow = h.quiver;
        const paid = skill.fx === 'arrowRain' ? spendArrows(this, h, skill.hits) : 0;
        for (let i = 0; i < skill.hits; i++) this.effects.push({
          h, job, at: hit + (skill.delay ?? 0) + i * skill.every, first: i === 0, arrow: i < paid ? arrow : null,
        });
      }
    }
  },

  runEffects() {
    const due = this.effects.filter((e) => e.at <= this.now);
    if (!due.length) return;
    this.effects = this.effects.filter((e) => e.at > this.now);
    for (const e of due) if (!e.h.down && !this.result) this.land(e);
  },

  /** One hit of a cast lands; `first` is when everything else it does happens too. */
  land({ h, job, first, boltTarget, arrow }) {
    if (job.skill.fx === 'arrowRain') job.arrowElement = arrow;
    if (boltTarget) {
      if (!boltTarget.dead && this.foes.includes(boltTarget)) this.strike(h, [boltTarget], job);
      return;
    }
    const { skill } = job;
    if (first && (skill.kind === 'aid' || skill.kind === 'song')) linkCast(this, job);
    if (skill.kind === 'aid') for (const f of this.under(job)) this.afflict(h, f, skill.to, true, { run: job.run, skill });
    else if (!skill.jar) this.strike(h, job.duel ? [job.duel] : this.under(job), job);
    if (skill.fever && first && !this.result) this.spreadFever(skill, job);
    if (this.result) return;
    if (!job.saved && skill.kind !== 'field' && skill.kind !== 'song') {
      // Revival must precede any healing or buffs on that same target, including Anthem.
      if (first) for (const a of skill.aid) if (a.raise) this.aid(h, a, this.receivers(a, job), { skill });
      for (const a of skill.aid) if (!a.raise && (a.everyHit || (first && !a.onHit))) this.aid(h, a, this.receivers(a, job), { skill });
    }
    if (!first) return;
    this.applySkillBuff(h, skill);
    if (skill.kind === 'song') this.sing(h, skill);
    if (skill.kind === 'field') this.layField(h, skill, job.tx, job.tz, { direct: job.direct, cover: job.cover, craft: job.craft, run: job.run, extra: job.extra, cost: job.cost, launchedAt: job.launchedAt });
    if (skill.leaves) this.layField(h, { ...skillOf(h, skill.leaves, skill.level), time: skill.leavesTime }, job.tx, job.tz, job);
    if (skill.lingers) this.layField(h, lingering(skill), job.tx, job.tz);
    if (skill.keepSong) this.finishSong(h, skill.keepSong);
    if (skill.readies) this.makeReady(h, skill.readies);
    if (skill.freshDodges) {
      h.charges = h.maxCharges;
      this.emit('ready', { id: h.id, ready: {}, charges: h.charges });
    }
  },
  spreadFever(skill, job) {
    for (const f of this.under(job)) for (const [id, st] of [...f.statuses]) {
      const time = st.until - st.since;
      for (const o of this.foes) if (!o.dead && dist(o, f) <= skill.fever + f.radius) this.give(o, id, { until: this.now + time, value: st.value, dps: st.dps, h: st.h });
    }
  },
  /** Enemies this cast touches when it lands. */
  under(job) {
    const { h, skill, yaw, tx, tz, x, z, prey } = job;
    switch (skill.kind) {
      case 'cone':
        return this.foesIn({ k: 'cone', x: h.x, z: h.z, yaw, r: skill.r, arc: skill.arc });
      case 'nova':
        return this.foesIn({ k: 'circle', x: h.x, z: h.z, r: skill.r });
      case 'aid':
        return skill.r && skill.to.length ? this.foesIn({ k: 'circle', x: h.x, z: h.z, r: skill.r }) : [];
      case 'line':
        if (skill.from) return this.homeward(h, job ?? {}, skill);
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
    const touches = (p, radius) => inShape(shape, p.x, p.z, radius + .15);
    if (this.atlas) contactPatrols(this, shape, shape.r ?? shape.len + shape.w, touches);
    return this.foes.filter(f => !f.dead && touches(f, f.radius));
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
    if (this.atlas) for (const foe of foes) {
      const home = foe.home;
      if (home && !home.chief && dist(h,home) >= 17) home.shooter = h.id;
    }
    // Roll once per target, before consuming marks, granting mana or triggering on-hit effects.
    if (skill.id !== 'asuraStrike' && attackStat(skill) === 'atk') foes = foes.filter(foe => {
      if (foe.dead || this.sleeping(foe) || job.missed?.has(foe.id)) return false;
      if (job.struck.has(foe.id)) return true;
      const chance = missChance(h.attrs, foe.evasion);
      if (!chance || !this.accuracy.chance(chance)) return true;
      (job.missed ??= new Set()).add(foe.id);
      this.emit('miss', { id: foe.id, by: h.id, s: skill.id });
      return false;
    });
    this.spring(h, job, foes);
    // What everyone meets is settled before the first blow lands. What this cast spreads counts for the next one.
    for (const f of foes) if (!f.dead && !this.sleeping(f)) this.judge(h, f, job);
    const before = job.struck.size;
    if (job.direct && !before && job.judged.size) linkCast(this, job);
    if (h.cards) contact(this, h, job, foes);
    const hit = foes.filter((f) => this.strikeFoe(h, f, job, share));
    this.reached(h, hit, job);
    if (!hit.length) return;
    if (!before && h.classId === 'monk') onSpiritHit(this, h, skill.id);
    if (skill.id === 'soulBolt' && h.classId === 'necromancer' && this.now >= (h.harvestAt ?? 0)
        && hit.some(f => f.statuses.has('cursed'))) {
      this.fillMana(h, .01);
      h.harvestAt = this.now + 2;
    }
    if (job.sequence && job.sequence === h.sequence) h.sequence.until = this.now + h.sequence.window;
    if (!before) {
      // The first hit of each successful basic cast draws only the recovery earned since the last.
      let mana = skill.gain;
      if (skill.id === h.basic && mana) {
        mana = basicMana(mana, this.now - (h.lastManaHit ?? -Infinity));
        h.lastManaHit = this.now;
      } else if (skill.gainEvery) {
        // A paid pair can refund once on contact. Free answers don't earn or consume the refund.
        if (!job.cost || this.now < (h.nextShotRefund ?? 0)) mana = 0;
        else h.nextShotRefund = this.now + skill.gainEvery;
      }
      if (!h.statuses.has('drained')) h.mana = Math.min(h.stats.mana, h.mana + mana);
      for (const a of skill.aid) if (a.onHit) this.aid(h, a, this.receivers(a, job), { skill });
    }
    if (skill.mendOnHit) this.heal(h, h.stats.hp * skill.mendOnHit, h);
    if (job.poison) this.spreadPoison(job);
  },

  strikeFoe(h, foe, job, share) {
    if (foe.dead || this.sleeping(foe)) return false;
    const { skill } = job;
    // A mark or an effect counts for every hit of the first cast that finds it, unless that cast was already hitting this enemy.
    const fresh = !job.struck.has(foe.id);
    if (fresh) {
      const reaction = this.judge(h, foe, job);
      // Remember the setup per target before the first wave consumes a mark or another effect.
      job.struck.set(foe.id, this.surprise(h, foe, job, {
        ...reaction, extraBreak: extraBreak(this, h, foe, skill, reaction.combo), mark: skill.id === h.basic ? 0 : this.value(foe, 'mark'),
        critical: criticalStatus(skill, foe.statuses, reaction.wrong),
      }));
    }
    const met = job.struck.get(foe.id);
    const { mark, combo, x } = met;
    // A combo brings its own effect, and what was wet or frozen when it was hit does not catch fire.
    const leaves = fresh ? skill.to.filter((s) => s.id !== combo?.to?.id && !barred(s.id, foe.statuses)) : skill.to;
    if (fresh) onContact(this, h, foe, job);
    const others = fresh && combo ? this.goesOnTo(foe, job, combo) : [];
    if (fresh && combo && job.finisher) h.finisherAt = this.now + job.finisher;
    if (fresh && combo) this.announce(h, foe, job, met, others);
    const part = (skill.kind === 'field' ? skill.every : 1 / skill.hits) * share;
    const power = (1 + (job.extra ?? 0)) * (skill.execute && foe.hp < foe.maxHp * skill.execute.below ? skill.execute.power : skill.power);
    const poison = skill.spreadTo && foe.statuses.get('poison');
    if (poison && !(job.poison?.dps >= poison.dps)) job.poison = { ...poison, from: foe };
    // Each target takes one full hit per spread. Extra projectiles still crit and apply their effects.
    const overlap = fresh ? 1 : skill.repeatPower ?? 1;
    const falcon = job.falcon ?? 0;
    job.falcon = 0;
    this.hit(h, foe, (power * part * overlap + falcon) * (1 + (x >= 1 ? 0 : mark)), skill, {
      ...met, job, x: x >= 1 ? Math.min(POT, x + mark + (job.sequenceBonus ?? 0)) : x, sneak: fresh || skill.kind !== 'field' ? met.sneak : 0,
    });
    if (fresh) {
      if (mark) this.strip(foe, 'mark');
      if (met.wrong && WRONG[met.wrong][1]) this.strip(foe, met.wrong);
      if (combo) this.combine(h, foe, job, met, others);
      if (this.result) return true;
    }
    if (skill.rupture && !foe.dead) this.rupture(h, foe, skill);
    if (foe.dead) {
      if (skill.resetOnKill) this.makeReady(h, [skill.id]);
      return true;
    }
    const poise = skill.poise * part * (1 + met.extraBreak + mod(h, 'poise') + 0.003 * (h.attrs?.str ?? 0) + this.value(h, 'sway')) * (combo?.poise ?? 1);
    this.addPoise(foe, h.cards ? buildBreak(this, h, foe, job, poise, fresh) : poise, h);
    if (fresh || !skill.bolts) this.afflict(h, foe, leaves, fresh, { run: job.run, skill });
    return true;
  },
  /** What a skill leaves on an enemy. What tires the enemy takes hold once per cast, not with every hit. */
  afflict(h, foe, to, fresh = true, how) {
    if (this.sleeping(foe)) return;
    for (const s of to) if (!(s.lesser && foe.boss) && (fresh || !TAKES[s.id])) this.grant(foe, s, h, how);
  },

  // ---------------------------------------------------------------- combos

  /** What a cast meets on an enemy, decided once: { x, combo?, wrong?, st? }. */
  judge(h, foe, job) {
    if (!job.judged.has(foe.id)) job.judged.set(foe.id, job.skill.id === h.basic && (!job.finisher || h.finisherAt > this.now) ? NOTHING : this.meeting(foe, job.skill, job.run));
    return job.judged.get(foe.id);
  },
  meeting(foe, skill, run) {
    const met = meet(skill, foe.statuses);
    if (met?.wrong && run != null && foe.statuses.get(met.wrong)?.run === run) return NOTHING;
    if (!met) return NOTHING;
    if (met.wrong) return { x: WEAK, wrong: met.wrong };
    return { x: met.combo.x, combo: met.combo, st: foe.statuses.get(met.combo.on) };
  },
  /** The enemies a combo goes on to, nearest first. */
  goesOnTo(foe, { judged, splashed }, { id, spread, burst }) {
    const reach = spread ?? burst?.r;
    if (!reach) return [];
    const near = this.foes.filter((f) => f !== foe && !f.dead && !this.sleeping(f) && dist(f, foe) <= reach + f.radius).sort((p, q) => dist(p, foe) - dist(q, foe));
    // Whoever is used up by the same cast does not get it back from a neighbour.
    return spread ? near.filter((f) => judged.get(f.id)?.combo?.id !== id) : near.filter((f) => !splashed.has(f.id)).slice(0, burst.n);
  },
  announce(h, foe, { skill }, { combo, st }, others) {
    const helper = st.h && st.h !== h && !st.h.gone;
    this.emit('combo', { id: foe.id, by: h.id, c: combo.id, s: skill.id, ...(helper && { with: st.h.id }), ...(others.length && { to: others.map((f) => f.id) }) });
  },
  /** Everything a combo does beside the stronger blow. All of it counts for whoever struck. */
  combine(h, foe, job, { combo, st }, others) {
    const { skill, splashed } = job;
    if (!combo.stays) this.strip(foe, combo.on);
    if (h.master && isStrong(combo)) this.makeReady(h, [h.master], SOONER.combo);
    if (combo.rest && !foe.dead) this.wound(foe, h, st.dps * (st.until - st.paid) * this.force(h, foe), { s: skill.id, c: combo.id, e: PERIODIC[combo.on] });
    if (combo.to && !foe.dead) this.grant(foe, combo.to, h, { skill });
    const power = skill.power * (skill.kind === 'field' ? FIELD_BLOW : 1);
    for (const f of others) {
      if (this.result) return;
      if (combo.spread) {
        // This cast may still reach it, and must not live on what it just brought.
        this.judge(h, f, job);
        this.give(f, combo.on, { until: this.now + st.until - st.paid, value: st.value, dps: st.dps, h });
      } else {
        // One cast bursts over the same enemy once, however many it sets off.
        splashed.add(f.id);
        this.wound(f, h, attackOf(h.stats, skill) * power * combo.burst.share * this.force(h, f), { s: skill.id, c: combo.id, e: elementOf(h, f, skill, job) });
      }
    }
  },
  /** A boss that is still making its entrance cannot be hurt. */
  sleeping(foe) {
    return (foe.boss || !!foe.miniboss) && (this.now < foe.inertUntil || (foe.rageAt && !foe.enraged));
  },

  /** What strengthens or weakens all damage of a hero to an enemy, over time as well. */
  force(h, foe) {
    return (1 + this.value(h, 'might') + this.value(h, 'focus') + this.value(h, 'verve') + h.heat * mod(h, 'heat')) * (1 - this.value(h, 'weaken')) * (1 + this.value(foe, 'sunder'));
  },
  /** A single blow of `power` x attack, with everything that only blows profit from. */
  hit(h, foe, power, skill, { x, combo, wrong, critical, sneak = 0, job } = NOTHING) {
    const { id, s = id, critIf } = skill;
    const e = elementOf(h, foe, skill, job);
    const broken = foe.brokenUntil > this.now;
    const sure = critical || (critIf && !wrong && (critIf === 'any' || (broken && [critIf].flat().includes('broken'))));
    const bonus = h.cards && cardHit(this, h, foe, skill, job, sneak, e);
    const crit = skill.id !== 'asuraStrike' && (sneak > 0 || sure || this.rng.chance((bonus?.chance ?? h.stats.crit) / 100 + this.value(h, 'keen') + this.value(h, 'fury')));
    const stats = crit && bonus ? { ...h.stats, critDmg: bonus.crit } : h.stats;
    let n = attackOf(stats, skill, crit) * power * (x + sneak) * this.force(h, foe) * this.rng.range(0.95, 1.05);
    if (skill.kind === 'shot' && attackStat(skill) === 'atk') n *= 1 + mod(h, 'ranged');
    if (h.classId === 'archer' && skill.arrow && Math.hypot(h.x - foe.x, h.z - foe.z) >= 6) n *= 1.12;
    n *= 1 + extraDamage(h, foe, skill, sneak);
    if (broken) n *= 1 + BREAK.bonus + mod(h, 'vsBroken');
    if (foe.statuses.size) n *= 1 + mod(h, 'vsStatus') + (h.classId === 'assassin' ? 0.2 : 0);
    if (CHILLED.some((id) => foe.statuses.has(id))) n *= 1 + mod(h, 'vsSlow');
    if (h.weapon && weaponContact(skill, h.basic) && FAVORED_SIZE[ITEM_TEMPLATES[h.weapon.templateId].weapon] === foe.def.size) n *= 1 + SIZE_BONUS / 100;
    if (bonus) n *= bonus.multiplier;
    const asura = id === 'asuraStrike' && job?.duel === foe;
    const ignore = asura && !this.match ? 1 : bonus ? bonus.ignore + (crit ? bonus.critIgnore : 0) : 0;
    const stat = foe.def.traits && attackStat(skill);
    const dealt = this.wound(foe, h, n, { ignore, crit, s, e, stat, up: combo && isStrong(combo), low: wrong, a: sneak });
    if (dealt && asura && !h.down && !h.gone) punchThrough(this, h, foe, job.yaw);
    if (dealt && foe.frostReady && skill.kind !== 'field') frostRetaliation(this, foe, h);
    if (bonus) extraHit(this, h, foe, job, sneak, dealt);
    const echo = this.value(h, 'echo');
    if (echo && s !== h.basic && !foe.dead && !this.result) this.wound(foe, h, n * echo, { s, e, stat, echo: true });
  },
  wound(foe, h, amount, { crit, echo, dot, s, e, stat, up, low, c, a, summon, ignore = 0, final = false }) {
    if (foe.dead || (foe.rageAt && !foe.enraged)) return 0;
    const floor = rageFloor(this, foe);
    // Echoes start from raw damage. A final card proc is already based on damage dealt.
    const rate = final ? 100 : damageRate(this, h, foe, e ?? PERIODIC[dot]);
    // Enchantments change the element, never the attack stat. A final
    // follow-up already includes the defenses applied to the original hit.
    if (!final && foe.def.traits) amount *= rareDefense(foe, stat ?? attackStat({ id:s, element:s ? undefined : PERIODIC[dot] ?? e }));
    const taken = (1 - (foe.ward ?? 0)) * (1 - mitigation(foe.armor * (1 - ignore), h.level));
    const raw = Math.max(1, Math.round(final ? amount : amount * exposure(this.now - (this.exposureAt ?? this.walked)) * taken * allDamage(this, h, foe) * (rate / 100)));
    const n = floor ? Math.min(raw, Math.max(0, foe.hp - floor)) : raw;
    h.tally.damage += Math.min(n, foe.hp);
    foe.hp -= n;
    if (!final) this.threadHeal(foe, h, n);
    this.emit('dmg', { id: foe.id, by: h.id, n, ...(summon != null && { summon }), ...(crit && { crit: 1 }), ...(echo && { echo: 1 }), ...(dot && { dot }), ...(s && { s }), ...(e && { e }), ...(rate !== 100 && { rate }), ...(up && { up: 1 }), ...(low && { low: 1 }), ...(c && { c }), ...(a && { a: 1 }) });
    if (floor && foe.hp <= floor) beginRage(this, foe);
    else if (foe.hp <= 0) this.kill(foe);
    else if (foe.boss && !foe.wounded && foe.hp < foe.maxHp / 2) {
      foe.wounded = true;
      foe.untilSignature = 0;
      foe.want = null;
      foe.called = false;
      foe.restUntil = Math.max(foe.restUntil, this.now + 0.9);
      this.emit('phase', { id: foe.id });
    }
    return n;
  },

  /** All damage over time still to come happens now. `keep` leaves that share of the poison. */
  rupture(h, foe, skill) {
    let rest = 0;
    for (const [id, st] of foe.statuses) {
      if (!st.dps) continue;
      const left = st.until - st.paid;
      rest += st.dps * left * (st.cardTick ? 1 : damageRate(this, h, foe, PERIODIC[id]) / 100);
      if (id === 'poison' && skill.keep) this.tellStatus(foe, id, Object.assign(st, { until: this.now + left * skill.keep, paid: this.now }));
      else this.strip(foe, id);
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
    if (a.who === 'party') return this.standing().filter(o => o.online);
    if (a.who === 'ally' && !a.onHit) {
      const o = job.ally;
      if (!o || o.gone || o.online === false || o.down !== !!a.raise || (a.others && o === h) || dist(o, h) > a.r) return [];
      return [o];
    }
    const area = a.r ? { x: h.x, z: h.z, r: a.r } : (job.area ?? { x: tx, z: tz, r: skill.r });
    const near = this.standing().filter((o) => !(a.others && o === h) && dist(o, area) <= area.r);
    if (a.who === 'allies') return near;
    // A heal triggered by striking a foe has no friendly aim point.
    const worst = near.sort((p, q) => hpShare(p) - hpShare(q) || dist(p, h) - dist(q, h))[0];
    if (a.others) return worst ? [worst] : [];
    return [worst && hpShare(worst) < 1 ? worst : h];
  },
  /** Give one part of a skill's help. `beat` strengthens and `time` replaces the statuses of a song. */
  aid(h, a, to, { beat = 1, time, song = null, skill } = {}) {
    for (const o of to) {
      const shield = ({ power = 0, hpPct = 0, ownHpPct = 0, self = 1 }) => (power * supportPower(h) + hpPct * o.stats.hp + ownHpPct * h.stats.hp) * (o === h ? self : 1);
      if (a.raise) this.raise(o, a.raise, h);
      if (a.cleanse) {
        const removed = this.cleanse(o);
        if (removed && a.who === 'ally' && h.mods.cleanWard) this.shield(o, o.stats.hp * h.mods.cleanWard, 4);
      }
      if (a.heal) {
        const bonus = a.heal.regen && o.statuses.has('regen') ? 1 + a.heal.regen : 1;
        const amount = a.heal.power * healingPower(h.attrs) * (o === h ? a.heal.self ?? 1 : 1);
        const low = hpShare(o) < LOW;
        const rescue = low && a.who === 'ally' && !a.onHit ? mod(h, 'clearPool') : 0;
        this.heal(o, amount * bonus * (low ? (a.heal.low ?? 1) : 1) * (1 + rescue), h, false, { skill, song, direct: !song && skill?.kind !== 'field' && !a.onHit });
      }
      if (a.mana) this.fillMana(o, a.mana);
      if (a.shield) this.shield(o, shield(a.shield) * shieldGiven(this, h, o, skill), a.shield.time * (o === h ? 1 : 1 + mod(h, 'buffTime')) + (skill?.id === 'windstep' ? h.cards?.turnedWindsock ?? 0 : 0));
      for (const s of a.grant ?? []) this.grant(o, s, h, { beat, time: time ?? s.time, song, skill });
    }
  },

  // ---------------------------------------------------------------- fields

  /** `from` is the cast that left it behind, if one did: they are one for whatever they meet. */
  layField(h, skill, x, z, from) {
    const field = {
      id: this.nextId++, h, skill, x, z, born: this.now, until: this.now + skill.time, next: this.now,
      job: { h, skill, fieldEnd: this.now + skill.time, cost: from?.skill ? 0 : from?.cost, launchedAt: from?.launchedAt, direct: from?.direct && !from.skill, tx: x, tz: z, run: from?.run, extra: from?.extra, area: { x, z, r: skill.r }, judged: from?.judged ?? new Map(), struck: from?.struck ?? new Map(), missed: from?.missed, splashed: from?.splashed ?? new Set(), cover: from?.cover, craft: from?.craft },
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
      // Only the moment it is laid can be an ambush. Later it gives nobody away.
      Object.assign(f.job, { cover: undefined, ambush: 0 });
      for (const a of f.skill.aid) {
        const targets = this.receivers(a, f.job);
        if (targets.length) linkCast(this, f.job);
        this.aid(f.h, a, targets, { skill: f.skill });
      }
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
    this.nextSong(h, skill);
    const mine = this.songs.filter((s) => s.h === h);
    onSongStart(this, h, mine.some(s => !s.fading && s.until > this.now && s.skill.id !== skill.id));
    let song = mine.find((s) => s.skill.id === skill.id);
    for (const s of mine) {
      if (s === song) continue;
      if (s.fading) this.endSong(s);
      else {
        Object.assign(s, { fading: true, until: this.now + ENCORE });
        this.events.push(this.songView(s));
      }
    }
    if (!song) this.songs.push(song = { h, skill, r: skill.r + mod(h, 'songRange') + (h.cards?.cantor ?? 0), born: this.now, next: this.now });
    Object.assign(song, { fading: false, until: this.now + skill.time, strength: h.cardState?.perfectParry + 5 > this.now ? (h.cards?.ninefold ?? 0) / 100 : 0 });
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
    const how = { song, skill, time, beat: (this.now < h.beatUntil ? 1 + mod(h, 'beat') : 1) + (song.strength ?? 0) };
    for (const a of skill.aid) this.aid(h, a, this.receivers(a, { h, skill, area }), how);
    const hear = skill.to.length ? this.foesIn({ k: 'circle', ...area }) : [];
    for (const f of hear) this.afflict(h, f, skill.to, true, how);
    for (const f of this.foes) if (!hear.includes(f)) this.fade(f, song);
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
    for (const u of [...this.heroes, ...this.foes]) this.fade(u, song);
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
