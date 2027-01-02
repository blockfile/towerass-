import { tickCards, answerCards, recoverDodge, ready } from './cardActions.js';
import { parryBreak } from './cardDamage.js';
import { healingFactor, healCards, incoming, cardDefense, damaged } from './cardSupport.js';
/** What heroes do and suffer apart from their skills: moving, answering blows, potions, wounds, falling. Methods of Fight. */
import {
  ANSWER_TIME, ANSWER_GAP, CHAIN_TIME, SOONER, ANSWER, DODGE, FOCUS, HP_REGEN, hpRegenRate, manaRegen, MAX_REWIND, PARRY, POTIONS, POTION_GAP, ROOM_REVIVE_HP,
  SPRINT, canTravel, dodgeRecharge, evasion, heroControlled, inShape, mitigation, moveSpeed, perfectBonus, pressureBonus, statFactor, statsOf,
} from '@ascension/shared';
import { onPerfect } from './techniques.js';
import { rally } from './journey.js';
import { rareHitHero } from './rare.js';
import { PAD, lerp, mod, r2, r3 } from './measure.js';

/** Seconds in which nothing can hurt a hero again after a blow. */
const MERCY = 0.5;
/** How long a hero may still walk at their old speed after something slowed them. */
const PATIENCE = 0.4;
const BEAT_TIME = 6;
const OVERHEAL = { most: 0.2, time: 8 };
/** A shield that lasts less than this many seconds longer is not announced again. */
const WORTH_TELLING = 0.5;

export const heroes = {
  hero(characterId) {
    return this.heroes.find((h) => h.characterId === String(characterId));
  },
  standing() {
    return this.heroes.filter((h) => !h.down && !h.gone);
  },
  /** Trust a press time only within the allowed window. */
  timeOf(at) {
    return Math.min(this.now + 0.1, Math.max(this.now - MAX_REWIND, at));
  },
  posAt(h, t) {
    const { trail } = h;
    for (let i = trail.length - 1; i >= 0; i--) {
      if (trail[i].at > t) continue;
      const a = trail[i];
      const b = trail[i + 1];
      if (!b) return a;
      const k = (t - a.at) / (b.at - a.at);
      return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k) };
    }
    return trail[0] ?? h;
  },
  safeAt(h, t) {
    return h.safe.some(([a, b]) => t >= a && t <= b);
  },

  tickHero(h, dt) {
    const last = h.trail.at(-1);
    if (!last) h.trail.push({ at: this.now, x: h.x, z: h.z });
    while (h.trail.length > 2 && h.trail[1].at < this.now - 0.6) h.trail.shift();
    h.safe = h.safe.filter(([, b]) => b > this.now - 1);
    if (h.shield && this.now >= h.shieldUntil) h.shield = 0;
    if (h.down) return;
    this.tickStatuses(h);
    // Passive recovery goes directly to HP. It cannot proc healing bonuses,
    // generate shields, or credit a player for healing the party.
    if (!h.down && h.hp < h.stats.hp && this.now > h.hpRegenAt) {
      const elapsed = Math.min(dt, this.now - h.hpRegenAt);
      h.hp = Math.min(h.stats.hp, h.hp + h.stats.hp * hpRegenRate(this.stage) * elapsed);
    }
    if (h.statuses.has('wraith') && !h.down) this.tendWraith(h);
    const regen = h.cards ? tickCards(this, h, dt) : 0;
    const slow = this.value(h, 'slow');
    const speed = moveSpeed(h.stats, this.value(h, 'swift'), slow, this.value(h, 'windWalker'));
    if (speed < h.speed) Object.assign(h, { fast: this.now < h.fastUntil ? Math.max(h.fast, h.speed) : h.speed, fastUntil: this.now + PATIENCE });
    h.speed = speed;
    if (heroControlled(h.statuses)) {
      // During fear the room walks the hero away from the point of impact.
      if (h.statuses.has('frightened')) {
        const distance = speed * 0.6 * dt;
        [h.x, h.z] = this.ground.step(h.x, h.z, Math.sin(h.yaw) * distance, Math.cos(h.yaw) * distance);
      }
      h.controlledThrough = this.now;
      h.movedAt = this.now;
      h.trail.push({ at: this.now, x: h.x, z: h.z });
    }
    if (h.charges < h.maxCharges && this.now >= h.chargeAt) this.recharge(h);
    if (!h.statuses.has('drained')) this.fillMana(h, manaRegen(h.classId) * (1 + this.value(h, 'flow') + mod(h, 'regenMana') + regen) * dt);
  },
  recharge(h) {
    h.charges += 1;
    h.chargeAt += dodgeRecharge(h.stats);
  },
  /** `share` of maximum mana. */
  fillMana(h, share) {
    h.mana = Math.min(h.stats.mana, h.mana + h.stats.mana * share);
  },

  move(h, m) {
    if (h.down || this.shut?.climb != null || m.at < h.jumpedAt) return;
    const at = Math.max(h.movedAt, this.timeOf(m.at));
    const road = canTravel(this.stage, this.lab, h, this.atlas?.camps);
    const pace = road ? this.lab.pace * (m.sprint && !this.shut ? SPRINT : 1) : at < h.glideUntil ? h.bound.space.pace : 1;
    const speed = (at < h.fastUntil ? Math.max(h.fast, h.speed) : h.speed) * pace;
    h.slack = Math.min(speed * 0.4, h.slack + speed * 1.08 * (at - h.movedAt));
    if (at > h.extraUntil) h.extra = 0;
    const [tx, tz] = this.ground.place(m.x, m.z);
    const want = Math.hypot(tx - h.x, tz - h.z);
    const may = h.slack + h.extra;
    const k = want > may + 0.05 ? may / want : 1;
    [h.x, h.z] = this.ground.step(h.x, h.z, (tx - h.x) * k, (tz - h.z) * k);
    // What the tolerance let through is owed: it comes off the next steps.
    const used = k < 1 ? may : want;
    const leapt = Math.min(h.extra, Math.max(0, used - h.slack));
    h.extra -= leapt;
    h.slack -= used - leapt;
    h.movedAt = at;
    if (m.yaw !== undefined) h.yaw = m.yaw;
    h.trail.push({ at, x: h.x, z: h.z });
    if (k < 1) this.emit('pull', { id: h.id, x: r2(h.x), z: r2(h.z) });
  },
  /** Let the hero cover `distance` more than walking allows, for a dash or a leap. */
  allow(h, distance, at) {
    h.extra = Math.max(h.extra, 0) + distance;
    h.extraUntil = at + 0.9;
  },

  // ---------------------------------------------------------------- answering blows

  /** Blows on their way that would touch this hero now. */
  threats(h, at) {
    const p = this.posAt(h, at);
    return this.blows.filter((b) => b.shape && !b.parried && at >= b.t0 && at <= b.hit && inShape(b.shape, p.x, p.z, PAD));
  },
  /**
   * Record a good answer and pay for it. Returns whether it was perfect. A time that was only just corrected, or that
   * was `said` to be later than it can be, tells nothing about a reaction: `ms` is null then.
   */
  answered(h, blow, at, kind, said) {
    const ms = Math.round((at - blow.flash) * 1000);
    // LUK adds fractions of a millisecond. Keep the recorded reaction and parry threshold unchanged.
    const perfect = kind === 'dodge' && h.dodgeBonus != null
      ? at <= blow.flash + (ANSWER.perfect + h.dodgeBonus)
      : ms <= ANSWER.perfect * 1000;
    if (perfect) h.mirror = { shape: blow.shape, dmg: blow.step?.dmg ?? 1, at: this.now };
    this.reward(h, kind, perfect);
    if (at < h.steadyAt || at < said) return { ms: null, perfect };
    h.skill.reaction += ms;
    h.skill.samples += 1;
    h.skill.best = Math.min(h.skill.best ?? Infinity, ms);
    return { ms, perfect };
  },
  reward(h, kind, perfect) {
    answerCards(this, h, kind, perfect);
    if (kind === 'dodge') {
      h.skill.dodges += 1;
      if (perfect) h.skill.perfectDodges += 1;
    } else h.skill.parries += 1;
    if (h.chain && h.chain.until >= this.now) h.chain.until = Math.max(h.chain.until, this.now + CHAIN_TIME);
    if (!perfect) return;
    onPerfect(this, h, kind);
    this.wellAnswered(h);
    if (h.answers.length && this.now >= h.answerNext) { h.answerUntil = this.now + ANSWER_TIME; h.answerNext = this.now + ANSWER_GAP; }
    if (h.master) this.makeReady(h, [h.master], SOONER.perfect);
    this.give(h, 'focus', { until: this.now + FOCUS.time, value: FOCUS.bonus + mod(h, 'focusBonus'), h });
    this.heal(h, h.stats.hp * ANSWER.heal * (kind === 'parry' && h.classId === 'warrior' ? 2 : 1));
    if (kind === 'dodge' && h.charges < h.maxCharges) h.charges += 1;
    this.fillMana(h, mod(h, 'perfectMana'));
    const sooner = mod(h, 'perfectHaste');
    if (sooner) this.makeReady(h, Object.keys(h.ready), sooner);
    if (mod(h, 'beat')) h.beatUntil = this.now + BEAT_TIME;
  },
  /** Bring running cooldowns `sooner` seconds nearer, or end them. */
  makeReady(h, ids, sooner = Infinity) {
    const ready = {};
    for (const id of ids) if (h.ready[id] > this.now) ready[id] = h.ready[id] = r3(Math.max(this.now, h.ready[id] - sooner));
    if (Object.keys(ready).length) this.emit('ready', { id: h.id, ready });
  },

  dodge(h, m) {
    this.move(h, m);
    const at = this.timeOf(m.at);
    if (h.down) return;
    // The last step was a moment ago: a charge may have come since.
    if (h.charges < h.maxCharges && at >= h.chargeAt) this.recharge(h);
    if (h.charges < 1 || at < h.lastDodge + DODGE.gap - 0.06) return void this.emit('deny', { id: h.id, what: 'dodge', charges: h.charges, chargeAt: r3(h.chargeAt) });
    const cancelled = this.cancelCast(h, at);
    if (h.charges === h.maxCharges) h.chargeAt = at + dodgeRecharge(h.stats);
    h.charges -= 1;
    h.lastDodge = at;
    h.dodgeBonus = perfectBonus(h.attrs, h.cards);
    h.dodgePaid = false;
    let first = null;
    for (const b of this.threats(h, at)) {
      if (at < b.flash || b.answered.has(h.id)) continue;
      b.answered.add(h.id);
      if (!first || b.flash < first.flash) first = b;
    }
    this.boundDodge(h, m, first, at);
    if (h.cards) Object.assign(h.cardState, { firstDodge: false, longStep: 0, dashDodge: 0, dodgeCrit: this.now + 3 });
    if (cancelled) this.tellCancel(h, cancelled);
    if (first) {
      h.dodgePaid = true;
      this.emit('evade', { id: h.id, ...this.answered(h, first, at, 'dodge', m.at) });
    }
  },

  parry(h, m) {
    this.move(h, m);
    const at = this.timeOf(m.at);
    if (h.down || at < h.parryLock - 0.05) return;
    if (h.cards) h.cardState.parryTry = this.now;
    h.parryLock = at + PARRY.recover;
    h.busyUntil = Math.max(h.busyUntil, h.parryLock);
    // A slow basic can still yield to a skill once the parry has recovered.
    h.givesWay = Math.max(h.givesWay, h.parryLock);
    h.reflected = 0;
    h.parryUntil = at + (h.bound.parry?.window ?? PARRY.window);
    this.emit('parry', { id: h.id, at: r3(at) });
    let early = false;
    let first = null;
    for (const b of this.threats(h, at)) {
      if (!b.parry || b.flinched.has(h.id)) continue;
      if (at < b.flash) {
        b.flinched.add(h.id);
        early = true;
      } else if (!first || b.flash < first.flash) first = b;
    }
    if (first) {
      const { ms, perfect } = this.answered(h, first, at, 'parry', m.at);
      first.parried = true;
      this.reveal(h);
      this.freeAfterParry(h, at);
      this.emit('parried', { id: h.id, by: first.foe.id, blow: first.id, perfect, ms });
      this.addPoise(first.foe, parryBreak(h, (perfect ? PARRY.perfectPoise : PARRY.poise) * (first.step.poise ?? 1) * (perfect && h.bound.parry?.id === 'coldHandshake' ? h.bound.parry.poise : 1)), h);
      this.boundParry(h, first.foe, perfect);
      const riposte = mod(h, 'riposte');
      if (riposte) this.hit(h, first.foe, riposte * statFactor(h.attrs ?? {}, statsOf('riposte')), { s: 'riposte' });
    } else if (early && at >= m.at) this.emit('early', { id: h.id });
  },
  freeAfterParry(h, at) {
    h.parryLock = at + PARRY.free;
    if (!h.casting) h.busyUntil = h.parryLock;
  },
  /** A dodge that slipped through a shot or a ring. Well timed, it is as good as a perfect dodge. */
  nearMiss(h, t) {
    if (h.dodgePaid || t < h.lastDodge) return;
    h.dodgePaid = true;
    const perfect = t <= h.lastDodge + (DODGE.near + (h.dodgeBonus ?? 0));
    if (perfect) h.mirror = { dmg: 1, at: this.now };
    this.reward(h, 'dodge', perfect);
    this.emit('evade', { id: h.id, perfect, ms: null });
  },

  // ---------------------------------------------------------------- HP

  potion(h, kind) {
    const p = POTIONS[kind];
    if (h.down || h.potions[kind] < 1 || this.now < h.potionAt[p.pool] - 0.1) return void this.emit('deny', { id: h.id, what: kind });
    if (kind === 'fullMana' && h.mana >= h.stats.mana) return void this.emit('deny', { id: h.id, what: kind, why: 'full' });
    const b = h.bound.draught;
    const sips = b?.sips ?? 1;
    if (h.potions[kind] % sips === 0) h.used[kind] += 1;
    h.potions[kind] -= 1;
    h.potionAt[p.pool] = this.now + (b?.gap ?? POTION_GAP);
    if (p.manaPct) this.fillMana(h, (p.manaPct + (h.cards?.runawayWaterskin ?? 0) / 100) / sips);
    this.emit('potion', { id: h.id, kind, left: h.potions[kind], ready: r3(h.potionAt[p.pool]) });
    if (p.hpPct) this.heal(h, h.stats.hp * ((b?.first ?? p.hpPct) + (h.cards?.secondLunch ?? 0) / 100) / sips);
    this.boundDrink(h, kind);
  },

  /** Restore HP. `by` is the hero whose skill heals, if one does: their healing passives count. */
  heal(h, amount, by = null, shared = false, source) {
    if (h.down || h.gone) return;
    if (!shared) amount *= healingFactor(this, h, by, source);
    const full = by && !shared ? amount * (1 + mod(by, 'healing')) : amount;
    const n = Math.min(h.stats.hp - h.hp, full);
    if (!shared && by?.cards) healCards(this, h, by, n, full - n, source?.direct);
    const over = by && !shared ? (full - n) * mod(by, 'overheal') : 0;
    const most = h.stats.hp * OVERHEAL.most;
    if (over && h.shield < most) this.shield(h, over, OVERHEAL.time, most);
    if (n <= 0) return;
    h.hp += n;
    if (by) by.tally.healing += n;
    if (!shared) this.shareHeal(h, n);
    if (n >= 0.5) this.emit('heal', { id: h.id, n: Math.round(n), ...(by && { by: by.id }) });
  },
  /** A hero has one shield: the larger one counts, and it lasts as long as the longer one. */
  shield(h, amount, time, overflowCap) {
    amount *= 1 + (h.cards?.kelpFather ?? 0) / 100;
    // Overflow adds to a shield. Scale only the new portion and respect its cap.
    if (overflowCap != null) {
      if (h.shield >= overflowCap) return;
      amount = Math.min(overflowCap, h.shield + amount);
    }
    time += h.cards?.stubbornKnot ?? 0;
    const had = h.shield > 0;
    h.shieldUntil = Math.max(had ? h.shieldUntil : 0, this.now + time);
    h.shield = Math.max(h.shield, amount);
    // Healing that overflows makes it last a little longer many times a second: not every step is worth telling.
    if (had && h.shieldUntil - h.shieldTold < WORTH_TELLING) return;
    h.shieldTold = h.shieldUntil;
    this.emit('ward', { id: h.id, until: r3(h.shieldUntil) });
  },
  raise(h, { hp = ROOM_REVIVE_HP, mercy = 1.5 } = {}, helper) {
    if (helper && helper !== h) {
      hp = Math.min(1, hp + (helper.cards?.nineHundredth ?? 0) / 100);
      mercy += helper.bound.help?.mercy ?? 0;
      if (helper.cards?.usher) this.fillMana(helper, helper.cards.usher / 100);
      if (h.cards?.wellRope) this.fillMana(h, h.cards.wellRope / 100);
      if (helper.cards?.prizeRibbon) this.heal(helper, helper.stats.hp * helper.cards.prizeRibbon / 100, null, true);
      if (h.cards?.grandmother) this.shield(h, h.stats.hp * h.cards.grandmother / 100, 6);
      if (h.cards) h.cardState.raised = this.now;
    }
    Object.assign(h, { down: false, hp: h.stats.hp * hp, hpRegenAt: this.now + HP_REGEN.delay, mercyUntil: this.now + mercy, movedAt: this.now });
    this.emit('up', { id: h.id });
  },

  /** An enemy's blow, shot or ring reaches a hero. `inflict` is the status it leaves if it does any harm. */
  hurt(h, blow, foe, at, inflict = null, type = 'melee') {
    if (foe.miniboss) {
      const p = this.posAt(h, at);
      if (Math.hypot(p.x - foe.miniboss.x, p.z - foe.miniboss.z) > foe.miniboss.r) return;
    }
    if (h.down || h.gone || at < h.mercyUntil) return;
    const chance = foe.boss ? 0 : evasion(h.attrs, this.value(h, 'windWalker'));
    if (chance > 0 && this.rng.chance(chance)) return void this.emit('evade', { id: h.id, passive: true });
    h.mercyUntil = at + MERCY;
    this.reveal(h);
    const aegis = h.statuses.get('aegis');
    if (aegis) return void this.block(h, aegis, foe);
    let n = foe.atk * blow * incoming(this, h, foe, type) * (1 - mitigation(cardDefense(this, h), foe.level)) * (1 - this.value(h, 'guard')) * (1 - this.value(foe, 'weaken')) * this.rng.range(0.96, 1.04);
    if (foe.pressure) n *= 1 + pressureBonus(foe.pressure, at - foe.inertUntil);
    if (h.classId === 'warrior' && h.hp < h.stats.hp / 2) n *= 0.8;
    n = Math.max(1, Math.round(this.keepOath(h, n * this.takeStand(h) * this.softened(foe), foe.id)));
    h.skill.hits += 1;
    const exposed = n > h.shield;
    const breaksCast = h.casting && exposed;
    const before = h.hp;
    this.lose(h, n, foe.id, { deadly: true, type, ...(foe.boss && { school: foe.def.property }) });
    if (foe.def?.traits) rareHitHero(this, foe, h, before - Math.max(0,h.hp));
    // Only an enemy hit through the shield can break concentration. Damage over time and shared losses bypass hurt().
    if (breaksCast && (h.hp >= 1 || h.graceLeft)) {
      const cancelled = this.cancelCast(h, at);
      if (cancelled) this.tellCancel(h, cancelled, true);
    }
    if (h.hp >= 1) {
      if (inflict && (exposed || !foe.boss)) this.inflict(h, inflict, foe);
      return;
    }
    if (h.graceLeft) {
      h.graceLeft = false;
      h.hp = h.stats.hp * 0.1;
      h.mercyUntil = at + 1.5;
      this.emit('grace', { id: h.id });
      return;
    }
    this.fall(h);
  },
  block(h, aegis, foe) {
    this.emit('blocked', { id: h.id, by: foe.id });
    aegis.value -= 1;
    if (aegis.value > 0) this.tellStatus(h, 'aegis', aegis);
    else this.strip(h, 'aegis');
  },
  /** Split the incoming damage once. Going straight to lose() prevents loops between two tanks. */
  keepOath(h, n, by, dot) {
    const oath = h.statuses.get('oath');
    const protector = oath?.h;
    if (!protector || protector === h || protector.down || protector.gone || oath.until <= this.now) return n;
    const linked = oath.origin === 'stormwall';
    if (dot && !linked) return n;
    const share = n * oath.value;
    // Stormwall carries hostile hits and ailments. Like other ailments, transferred ticks are nonlethal.
    const deadly = linked && !dot;
    this.lose(protector, share * (1 - this.value(protector, 'guard')), by, { oath: 1, deadly, ...(dot && { dot }) });
    if (deadly && protector.hp < 1) this.fall(protector);
    return n - share;
  },

  releaseLinks(h) {
    h.linkAgain = null;
    for (const ally of this.heroes) {
      const oath = ally.statuses.get('oath');
      if (oath?.origin === 'stormwall' && oath.h === h) this.strip(ally, 'oath');
    }
  },
  /** Lose HP, the shield first. Only a deadly loss takes the last one. */
  lose(h, amount, by, { deadly = false, type, ...extra } = {}) {
    const n = deadly ? amount : Math.min(amount, h.shield + h.hp - 1);
    if (n <= 0) return;
    const soaked = Math.min(h.shield, n);
    h.shield -= soaked;
    h.hp -= n - soaked;
    if (n > soaked) h.hpRegenAt = this.now + HP_REGEN.delay;
    h.tally.taken += n;
    damaged(this, h, n, soaked, type);
    this.emit('dmg', { id: h.id, by, n: Math.max(1, Math.round(n)), ...(soaked >= 0.5 && { soaked: Math.round(soaked) }), ...extra });
  },
  fall(h) {
    h.casting = null;
    h.gripShots = 0;
    this.releaseLinks(h);
    Object.assign(h, { hp: 0, down: true, shield: 0 });
    for (const id of h.statuses.keys()) this.strip(h, id);
    this.effects = this.effects.filter((e) => e.h !== h);
    for (const song of this.songs.filter((s) => s.h === h)) this.endSong(song);
    for (const ally of this.standing()) {
      if (ally.cards?.queueJumper && ready(ally.cardState, 'queue', this.now, 15)) recoverDodge(this, ally, ally.cards.queueJumper);
    }
    this.emit('down', { id: h.id });
    this.checkLost();
  },

  checkLost() {
    if (!this.standing().length && !rally(this)) this.finish(false);
  },
};
