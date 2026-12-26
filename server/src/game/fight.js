/**
 * One running fight. Pure: no sockets, database or clock; times are seconds of room time.
 *
 * Heroes move themselves and say when they pressed something; the engine caps the movement and decides everything else.
 * Blows are settled GRACE seconds after they land, looking back at where heroes were and what they had pressed, so
 * ordinary latency never turns a good answer into a hit.
 *
 * Events sent to players (`k` is the kind, `id` the unit it is about, all times in room time):
 *   stage   { stage: intro|wave|boss|won|lost, until? }      spawn { unit }        die { id }       left { id }
 *   warn    { by, s, t0, flash, hit, parry, track, clip, go?, sky? }   lock { id, s, go? }          cancel { ids }
 *   shots   { by, side, r, born, until, fx, list: [[id, x, z, vx, vz]] }                            gone { id, x, z }
 *   ring    { id, by, x, z, r0, speed, width, born, until }  blink { id, x, z, yaw }                phase { id }
 *   cast    { id, s, at, hit, x, z, yaw, tx, tz, ready }     dodge { id, at, dx, dz }   parry { id, at }
 *   evade   { id, perfect, ms }   parried { id, by, perfect, ms }   early { id }        broken { id, until }
 *   dmg     { id, by, n, crit?, dot?, s? }   heal { id, n }  potion { id, kind, left, ready }
 *   down { id }   up { id }   pull { id, x, z }   deny { id, what }
 */
import {
  ANSWER, ARENA_RADIUS, BODY, BREAK, DODGE, ENEMIES, FOCUS, GRACE, MANA_REGEN, MAX_REWIND, PARRY, PATTERNS, POTIONS, POTION_GAP,
  REVIVE, Rng, SKILLS, STATUS_ORDER, clampToArena, dodgeCharges, floorOf, foeStats, forward, haste, inShape, mitigation, moveSpeed,
  recommendedParty, unlockedSkills, yawTo,
} from '@ascension/shared';

const PAD = BODY * 0.6;
const INTRO = 1.6;
const BOSS_INTRO = 2.4;
const BREATH = 1.8;
const MERCY = 0.5;
const WAVE_SHARE = 0.3;
const BIT = Object.fromEntries(STATUS_ORDER.map((id, i) => [id, 1 << i]));
const FLAG = { down: 1 << 12, broken: 1 << 13, offline: 1 << 14, wounded: 1 << 15 };

const lerp = (a, b, t) => a + (b - a) * t;
const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const steps = new Map();
/** Split a pattern into beats: a step and everything that happens `together` with it. */
function beatsOf(id) {
  if (!steps.has(id)) {
    const beats = [];
    for (const s of PATTERNS[id].steps) (s.together ? beats.at(-1) : (beats.push([]), beats.at(-1))).push(s);
    steps.set(id, beats);
  }
  return steps.get(id);
}
/** Shapes that start from a big body reach further. */
const grown = (shape, radius) => {
  const more = Math.max(0, radius - 0.6);
  if (shape.k === 'donut') return { ...shape, r0: shape.r0 + more };
  return shape.r ? { ...shape, r: shape.r + more } : { ...shape };
};
const tidyShape = (s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'number' ? r2(v) : k === 'spots' ? v.map((p) => p.map(r2)) : v]));

export class Fight {
  constructor({ floorId, difficultyId, heroes, seed }) {
    this.floorId = floorId;
    this.difficultyId = difficultyId;
    this.floor = floorOf(floorId);
    this.rng = new Rng(seed);
    this.now = 0;
    this.nextId = 10;
    this.events = [];
    this.foes = [];
    this.blows = [];
    this.shots = [];
    this.rings = [];
    this.effects = [];
    this.result = null;
    this.killed = 0;
    this.waveSize = 0;
    this.heroes = heroes.map((h, i) => ({
      id: i + 1, characterId: String(h.characterId), name: h.name, classId: h.classId, level: h.level, stats: h.stats, look: h.look ?? {},
      potions: { health: 0, mana: 0, ...h.potions }, used: { health: 0, mana: 0 }, skills: unlockedSkills(h.classId, h.level),
      hp: h.stats.hp, mana: h.stats.mana, shield: 0, shieldUntil: 0, statuses: new Map(),
      x: (i - (heroes.length - 1) / 2) * 1.7, z: -6, yaw: 0, trail: [], movedAt: 0, slack: 0.5, extra: 0, extraUntil: 0,
      charges: dodgeCharges(h.classId), maxCharges: dodgeCharges(h.classId), chargeAt: 0, lastDodge: -9, dodgePaid: true, parryLock: 0, parryUntil: 0, busyUntil: 0, ready: {}, potionAt: 0,
      safe: [], mercyUntil: 0, graceLeft: h.classId === 'cleric', down: false, gone: false, online: true, reviving: null, revived: 0,
      tally: { damage: 0, healing: 0, taken: 0 }, skill: { reaction: 0, samples: 0, best: null, perfectDodges: 0, dodges: 0, parries: 0, hits: 0 },
    }));
    this.setStage('intro', INTRO);
  }

  // ================================================================ what the room calls

  input(characterId, m) {
    const h = this.hero(characterId);
    if (!h || h.gone || this.result) return;
    if (m.t === 'in') this.move(h, m);
    else if (m.t === 'dodge') this.dodge(h, m);
    else if (m.t === 'parry') this.parry(h, m);
    else if (m.t === 'cast') this.cast(h, m);
    else if (m.t === 'potion') this.potion(h, m.id);
    else if (m.t === 'revive') h.reviving = m.on && !h.down ? String(m.target) : null;
  }

  step(now) {
    const dt = Math.min(0.1, now - this.now);
    this.now = now;
    if (!this.result && dt > 0) {
      this.runStage();
      for (const h of this.heroes) if (!h.gone) this.tickHero(h, dt);
      for (const f of this.foes) this.tickFoe(f, dt);
      this.runEffects();
      this.settleBlows();
      this.flyShots();
      this.spreadRings();
      this.foes = this.foes.filter((f) => !f.dead);
    }
    const out = this.events;
    this.events = [];
    return out;
  }

  /** [id, x, z, yaw, hp, shield, mana or break %, flags, revive %] for everyone still in the fight. */
  snapshot() {
    return [...this.heroes.filter((h) => !h.gone), ...this.foes].map((u) => {
      const foe = !u.characterId;
      let bits = 0;
      for (const id of u.statuses.keys()) bits |= BIT[id];
      if (u.down) bits |= FLAG.down;
      if (foe && u.brokenUntil > this.now) bits |= FLAG.broken;
      if (foe && u.wounded) bits |= FLAG.wounded;
      if (!foe && !u.online) bits |= FLAG.offline;
      const row = [u.id, r2(u.x), r2(u.z), r2(u.yaw), Math.ceil(u.hp), Math.round(u.shield ?? 0), foe ? Math.round((u.poise / u.poiseMax) * 100) : Math.floor(u.mana), bits];
      if (u.revived) row.push(Math.round(u.revived * 100));
      return row;
    });
  }

  view(characterId) {
    const me = this.hero(characterId);
    return {
      floorId: this.floorId, difficultyId: this.difficultyId, stage: this.stage, until: this.stageUntil,
      units: [...this.heroes.filter((h) => !h.gone).map((h) => this.heroView(h)), ...this.foes.map((f) => this.foeView(f))],
      u: this.snapshot(),
      blows: this.blows.map((b) => this.blowView(b)),
      shots: this.shots.map((s) => ({ k: 'shots', by: s.by, side: s.side, r: s.r, born: s.born, until: s.until, fx: s.fx, list: [[s.id, s.x, s.z, s.vx, s.vz]] })),
      rings: this.rings.map((r) => this.ringView(r)),
      me: me && {
        id: me.id, stats: me.stats, skills: me.skills, ready: me.ready, charges: me.charges, maxCharges: me.maxCharges, chargeAt: me.chargeAt,
        potions: me.potions, potionAt: me.potionAt, x: r2(me.x), z: r2(me.z),
      },
    };
  }

  setOnline(characterId, online) {
    const h = this.hero(characterId);
    if (!h) return;
    h.online = online;
    // Time passed while they were away must not turn into a stored-up sprint.
    h.movedAt = Math.max(h.movedAt, this.now);
    if (!online) h.reviving = null;
  }

  forfeit(characterId) {
    const h = this.hero(characterId);
    if (!h || h.gone) return;
    h.gone = true;
    h.down = true;
    h.hp = 0;
    this.effects = this.effects.filter((e) => e.h !== h);
    this.emit('left', { id: h.id });
    this.checkLost();
  }

  heroOutcome(characterId) {
    return { won: false, progress: this.progress(), duration: r2(this.now), hero: this.heroResult(this.hero(characterId)), team: this.heroes.map((h) => this.heroResult(h)) };
  }

  // ================================================================ small helpers

  emit(k, data) {
    this.events.push({ k, ...data });
  }
  hero(characterId) {
    return this.heroes.find((h) => h.characterId === String(characterId));
  }
  standing() {
    return this.heroes.filter((h) => !h.down && !h.gone);
  }
  /** Trust a press time only within the allowed window. */
  timeOf(at) {
    return Math.min(this.now + 0.1, Math.max(this.now - MAX_REWIND, at));
  }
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
  }
  safeAt(h, t) {
    return h.safe.some(([a, b]) => t >= a && t <= b);
  }
  value(u, id) {
    return u.statuses.get(id)?.value ?? 0;
  }

  setStage(stage, lasts) {
    this.stage = stage;
    this.stageUntil = lasts === undefined ? null : r3(this.now + lasts);
    this.emit('stage', { stage, until: this.stageUntil });
  }

  progress() {
    if (this.stage === 'won') return 1;
    const boss = this.boss;
    const wave = this.waveSize ? WAVE_SHARE * (this.killed / this.waveSize) : 0;
    return r3(boss ? WAVE_SHARE + (1 - WAVE_SHARE) * (1 - Math.max(0, boss.hp) / boss.maxHp) : Math.min(WAVE_SHARE, wave));
  }

  // ================================================================ stages

  runStage() {
    if (this.stageUntil === null || this.now < this.stageUntil) return;
    if (this.stage === 'intro') {
      this.setStage('wave');
      const heads = Math.max(recommendedParty(this.floorId), this.heroes.length);
      this.waveSize = Math.min(7, this.rng.int(2, this.floorId < 3 ? 2 : 3) + heads - 1);
      for (let i = 0; i < this.waveSize; i++) {
        const a = lerp(-1.1, 1.1, this.waveSize === 1 ? 0.5 : i / (this.waveSize - 1));
        this.spawn(this.rng.pick(this.floor.minions), Math.sin(a) * 8, Math.cos(a) * 8);
      }
    } else if (this.stage === 'breath') {
      this.setStage('boss');
      for (const h of this.heroes) {
        if (h.gone) continue;
        if (h.down) this.raise(h);
        else this.heal(h, h.stats.hp * 0.2);
      }
      this.boss = this.spawn(this.floor.boss, 0, 5.5, BOSS_INTRO);
    }
  }

  spawn(enemyId, x, z, inert = 0.9) {
    const def = ENEMIES[enemyId];
    const heads = Math.max(1, this.heroes.filter((h) => !h.gone).length);
    const s = foeStats(enemyId, this.floorId, this.difficultyId, heads);
    const boss = def.rank === 'boss';
    const foe = {
      id: this.nextId++, enemyId, def, boss, x, z, yaw: yawTo(x, z, 0, -4), hp: s.hp, maxHp: s.hp, atk: s.atk, speed: s.speed, lead: s.lead, level: s.level,
      radius: def.radius, poise: 0, poiseMax: boss ? BREAK.max * (1 + 0.55 * (Math.max(heads, 1) - 1)) : 26, poisedAt: 0, brokenUntil: 0, statuses: new Map(),
      plan: null, want: null, target: null, motion: null, wounded: false, called: false, last: null, dead: false,
      inertUntil: this.now + inert, restUntil: this.now + inert + (boss ? 0.4 : this.rng.range(0.2, 1.4)), side: this.rng.chance(0.5) ? 1 : -1,
    };
    this.foes.push(foe);
    this.emit('spawn', { unit: this.foeView(foe), at: r3(this.now), wake: r3(foe.inertUntil) });
    return foe;
  }

  // ================================================================ heroes

  tickHero(h, dt) {
    const last = h.trail.at(-1);
    if (!last) h.trail.push({ at: this.now, x: h.x, z: h.z });
    while (h.trail.length > 2 && h.trail[1].at < this.now - 0.6) h.trail.shift();
    h.safe = h.safe.filter(([, b]) => b > this.now - 1);
    if (h.shield && this.now >= h.shieldUntil) h.shield = 0;
    this.tickStatuses(h);
    if (h.down) {
      const helper = this.standing().find((o) => o.reviving === h.characterId && dist(o, h) <= REVIVE.range);
      h.revived = Math.max(0, h.revived + (helper ? dt / REVIVE.time : -dt / REVIVE.time));
      if (h.revived >= 1) this.raise(h);
      return;
    }
    if (h.charges < h.maxCharges && this.now >= h.chargeAt) {
      h.charges += 1;
      h.chargeAt += DODGE.recharge;
    }
    h.mana = Math.min(h.stats.mana, h.mana + h.stats.mana * MANA_REGEN * (h.classId === 'mage' ? 2 : 1) * dt);
  }

  move(h, m) {
    if (h.down) return;
    const at = Math.max(h.movedAt, this.timeOf(m.at));
    const speed = moveSpeed(h.stats);
    h.slack = Math.min(speed * 0.4, h.slack + speed * 1.08 * (at - h.movedAt));
    if (at > h.extraUntil) h.extra = 0;
    const [tx, tz] = clampToArena(m.x, m.z);
    const want = Math.hypot(tx - h.x, tz - h.z);
    const may = h.slack + h.extra;
    const k = want > may + 0.05 ? may / want : 1;
    h.x += (tx - h.x) * k;
    h.z += (tz - h.z) * k;
    const used = Math.min(want, may);
    h.slack -= Math.min(h.slack, used);
    h.extra -= Math.max(0, used - may + h.extra);
    h.movedAt = at;
    if (m.yaw !== undefined) h.yaw = m.yaw;
    h.trail.push({ at, x: h.x, z: h.z });
    if (k < 1) this.emit('pull', { id: h.id, x: r2(h.x), z: r2(h.z) });
  }
  /** Let the hero cover `distance` more than walking allows, for a dash or a leap. */
  allow(h, distance, at) {
    h.extra = Math.max(h.extra, 0) + distance;
    h.extraUntil = at + 0.9;
  }

  /** Blows on their way that would touch this hero now. */
  threats(h, at) {
    const p = this.posAt(h, at);
    return this.blows.filter((b) => b.shape && !b.parried && at >= b.t0 && at <= b.hit && inShape(b.shape, p.x, p.z, PAD));
  }
  /** Record a good answer and pay for it. Returns whether it was perfect. */
  answered(h, blow, at, kind) {
    const ms = Math.round((at - blow.flash) * 1000);
    const perfect = ms <= ANSWER.perfect * 1000;
    h.skill.reaction += ms;
    h.skill.samples += 1;
    h.skill.best = Math.min(h.skill.best ?? Infinity, ms);
    this.reward(h, kind, perfect);
    return { ms, perfect };
  }
  reward(h, kind, perfect) {
    if (kind === 'dodge') {
      h.skill.dodges += 1;
      if (perfect) h.skill.perfectDodges += 1;
    } else h.skill.parries += 1;
    if (!perfect) return;
    h.statuses.set('focus', { until: this.now + FOCUS.time });
    this.heal(h, h.stats.hp * ANSWER.heal * (kind === 'parry' && h.classId === 'warrior' ? 2 : 1));
    if (kind === 'dodge' && h.charges < h.maxCharges) h.charges += 1;
  }

  dodge(h, m) {
    this.move(h, m);
    const at = this.timeOf(m.at);
    if (h.down) return;
    if (h.charges < 1 || at < h.lastDodge + DODGE.gap - 0.06) return void this.emit('deny', { id: h.id, what: 'dodge', charges: h.charges, chargeAt: r3(h.chargeAt) });
    if (h.charges === h.maxCharges) h.chargeAt = at + DODGE.recharge;
    h.charges -= 1;
    h.lastDodge = at;
    h.dodgePaid = false;
    h.reviving = null;
    h.safe.push([at, at + DODGE.iframes]);
    this.allow(h, DODGE.distance + 0.2, at);
    this.emit('dodge', { id: h.id, at: r3(at), dx: r2(m.dx), dz: r2(m.dz) });
    let first = null;
    for (const b of this.threats(h, at)) {
      if (at < b.flash || b.answered.has(h.id)) continue;
      b.answered.add(h.id);
      if (!first || b.flash < first.flash) first = b;
    }
    if (first) {
      h.dodgePaid = true;
      this.emit('evade', { id: h.id, ...this.answered(h, first, at, 'dodge') });
    }
  }

  parry(h, m) {
    this.move(h, m);
    const at = this.timeOf(m.at);
    if (h.down || at < h.parryLock - 0.05) return;
    h.reviving = null;
    h.parryLock = at + PARRY.recover;
    h.busyUntil = Math.max(h.busyUntil, h.parryLock);
    h.parryUntil = at + PARRY.window;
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
      const { ms, perfect } = this.answered(h, first, at, 'parry');
      first.parried = true;
      this.freeAfterParry(h, at);
      this.emit('parried', { id: h.id, by: first.foe.id, blow: first.id, perfect, ms });
      this.addPoise(first.foe, (perfect ? PARRY.perfectPoise : PARRY.poise) * (first.step.poise ?? 1));
    } else if (early) this.emit('early', { id: h.id });
  }
  freeAfterParry(h, at) {
    h.parryLock = at + 0.12;
    h.busyUntil = at + 0.12;
  }

  cast(h, m) {
    const skill = SKILLS[m.skill];
    const at = this.timeOf(m.at);
    this.move(h, m);
    if (h.down) return;
    const no = (why) => this.emit('deny', { id: h.id, what: m.skill, why, ready: r3(h.ready[m.skill] ?? 0) });
    if (!skill || !h.skills.includes(m.skill)) return void no('locked');
    if (at < h.busyUntil - 0.08) return void no('busy');
    if (at < (h.ready[skill.id] ?? 0) - 0.08) return void no('cooldown');
    if (h.mana < skill.mana) return void no('mana');
    const pace = haste(h.stats);
    h.mana -= skill.mana;
    h.reviving = null;
    h.busyUntil = at + skill.dur / pace;
    if (skill.cd) h.ready[skill.id] = at + skill.cd;
    const from = this.posAt(h, at);
    const yaw = m.yaw;
    let tx = m.tx ?? from.x + forward(yaw)[0] * 5;
    let tz = m.tz ?? from.z + forward(yaw)[1] * 5;
    const reach = Math.hypot(tx - from.x, tz - from.z);
    if (skill.range && reach > skill.range) {
      tx = from.x + ((tx - from.x) / reach) * skill.range;
      tz = from.z + ((tz - from.z) / reach) * skill.range;
    }
    [tx, tz] = clampToArena(tx, tz);
    const hit = at + skill.wind / pace;
    const job = { h, skill, yaw, tx, tz, x: from.x, z: from.z, struck: new Set() };
    if (skill.iframes) h.safe.push([at, at + skill.iframes]);
    if (skill.kind === 'dash' || skill.kind === 'leap') this.allow(h, skill.range + 0.4, at);
    if (skill.kind === 'blink') {
      this.allow(h, skill.range + 4, at);
      job.prey = this.nearestFoe(tx, tz);
    }
    if (skill.kind === 'shot') this.shoot(h, job, hit);
    else for (let i = 0; i < skill.hits; i++) this.effects.push({ h, job, at: hit + (skill.delay ?? 0) + i * skill.every, first: i === 0 });
    this.emit('cast', { id: h.id, s: skill.id, at: r3(at), hit: r3(hit), x: r2(from.x), z: r2(from.z), yaw: r2(yaw), tx: r2(tx), tz: r2(tz), ready: skill.cd ? r3(h.ready[skill.id]) : 0 });
  }

  potion(h, kind) {
    const p = POTIONS[kind];
    if (h.down || h.potions[kind] < 1 || this.now < h.potionAt - 0.1) return void this.emit('deny', { id: h.id, what: kind });
    h.potions[kind] -= 1;
    h.used[kind] += 1;
    h.potionAt = this.now + POTION_GAP;
    if (p.manaPct) h.mana = Math.min(h.stats.mana, h.mana + h.stats.mana * p.manaPct);
    this.emit('potion', { id: h.id, kind, left: h.potions[kind], ready: r3(h.potionAt) });
    if (p.hpPct) this.heal(h, h.stats.hp * p.hpPct);
  }

  heal(h, amount, by = null) {
    if (h.down || h.gone) return;
    const n = Math.min(h.stats.hp - h.hp, amount);
    if (n < 1) return;
    h.hp += n;
    if (by) by.tally.healing += n;
    this.emit('heal', { id: h.id, n: Math.round(n) });
  }
  raise(h) {
    Object.assign(h, { down: false, hp: h.stats.hp * REVIVE.hp, revived: 0, mercyUntil: this.now + 1.5, movedAt: this.now });
    this.emit('up', { id: h.id });
  }

  hurt(h, blow, foe, at) {
    if (h.down || h.gone || at < h.mercyUntil) return;
    let n = foe.atk * blow * (1 - mitigation(h.stats.def, foe.level)) * (1 - this.value(h, 'guard')) * (1 - this.value(foe, 'weaken')) * this.rng.range(0.96, 1.04);
    if (h.classId === 'warrior' && h.hp < h.stats.hp / 2) n *= 0.8;
    n = Math.max(1, Math.round(n));
    h.mercyUntil = at + MERCY;
    h.reviving = null;
    h.skill.hits += 1;
    h.tally.taken += n;
    const soaked = Math.min(h.shield, n);
    h.shield -= soaked;
    h.hp -= n - soaked;
    this.emit('dmg', { id: h.id, by: foe.id, n, ...(soaked && { soaked: Math.round(soaked) }) });
    if (h.hp >= 1) return;
    if (h.graceLeft) {
      h.graceLeft = false;
      h.hp = h.stats.hp * 0.1;
      h.mercyUntil = at + 1.5;
      this.emit('grace', { id: h.id });
      return;
    }
    Object.assign(h, { hp: 0, down: true, shield: 0, revived: 0 });
    h.statuses.clear();
    this.effects = this.effects.filter((e) => e.h !== h);
    this.emit('down', { id: h.id });
    this.checkLost();
  }

  checkLost() {
    if (!this.standing().length) this.finish(false);
  }

  // ================================================================ what hero skills do

  nearestFoe(x, z) {
    let best = null;
    for (const f of this.foes) if (!f.dead && (!best || Math.hypot(f.x - x, f.z - z) - f.radius < Math.hypot(best.x - x, best.z - z) - best.radius)) best = f;
    return best;
  }

  runEffects() {
    const due = this.effects.filter((e) => e.at <= this.now);
    if (!due.length) return;
    this.effects = this.effects.filter((e) => e.at > this.now);
    for (const e of due) if (!e.h.down && !this.result) this.land(e);
  }

  land({ h, job, first }) {
    const { skill } = job;
    const inside = (shape) => this.foes.filter((f) => !f.dead && inShape(shape, f.x, f.z, f.radius + 0.15));
    const strike = (foes) => {
      for (const f of foes) this.strikeFoe(h, f, skill, job);
    };
    switch (skill.kind) {
      case 'cone':
        strike(inside({ k: 'cone', x: h.x, z: h.z, yaw: job.yaw, r: skill.r, arc: skill.arc }));
        break;
      case 'nova':
        strike(inside({ k: 'circle', x: h.x, z: h.z, r: skill.r }));
        break;
      case 'dash':
        strike(inside({ k: 'line', x: job.x, z: job.z, yaw: job.yaw, len: skill.range + 0.8, w: skill.w }));
        break;
      case 'leap':
      case 'zone':
        strike(inside({ k: 'circle', x: job.tx, z: job.tz, r: skill.r }));
        break;
      case 'blink': {
        const prey = job.prey && !job.prey.dead ? job.prey : this.nearestFoe(h.x, h.z);
        if (prey && dist(prey, h) <= skill.r + prey.radius + 0.8) strike([prey]);
        break;
      }
      default:
    }
    if (!first) return;
    const pool = (o) => o && (o.hpPct ?? 0) * h.stats.hp + (o.power ?? 0) * h.stats.atk;
    const allies = this.standing().filter((o) => dist(o, h) <= (skill.range ?? skill.r ?? 0));
    if (skill.kind === 'ally') {
      const pointed = allies.filter((o) => Math.hypot(o.x - job.tx, o.z - job.tz) < 1.6).sort((a, b) => a.hp / a.stats.hp - b.hp / b.stats.hp)[0];
      const to = pointed ?? allies.sort((a, b) => a.hp / a.stats.hp - b.hp / b.stats.hp)[0] ?? h;
      this.heal(to, (skill.heal.power * h.stats.atk + skill.heal.hpPct * to.stats.hp) * (to === h ? skill.heal.self : 1), h);
    }
    if (skill.heal?.allies) for (const o of allies) this.heal(o, skill.heal.power * h.stats.atk * (o === h ? skill.heal.self : 1), h);
    if (skill.manaPct) h.mana = Math.min(h.stats.mana, h.mana + h.stats.mana * skill.manaPct);
    if (skill.kind === 'self' || skill.kind === 'allies') {
      for (const o of skill.kind === 'self' ? [h] : allies) {
        if (skill.shield) Object.assign(o, { shield: Math.max(o.shield, pool(skill.shield) * (o === h ? (skill.shield.self ?? 1) : 1)), shieldUntil: this.now + skill.shield.time });
        for (const s of [skill.status, skill.status2]) if (s) this.afflict(o, s, h);
      }
    }
  }

  shoot(h, job, born) {
    const { skill, yaw } = job;
    const from = this.posAt(h, this.now);
    const list = [];
    for (let i = 0; i < skill.n; i++) {
      const a = yaw + (skill.n > 1 ? (i / (skill.n - 1) - 0.5) * skill.spread : 0);
      const [fx, fz] = forward(a);
      const s = { id: this.nextId++, by: h.id, h, job, side: 'hero', x: from.x + fx * 0.5, z: from.z + fz * 0.5, vx: fx * skill.speed, vz: fz * skill.speed, r: skill.size, born, until: born + skill.range / skill.speed, fx: skill.fx };
      this.shots.push(s);
      list.push([s.id, r2(s.x), r2(s.z), r2(s.vx), r2(s.vz)]);
    }
    this.emit('shots', { by: h.id, side: 'hero', r: skill.size, born: r3(born), until: r3(born + skill.range / skill.speed), fx: skill.fx, list });
  }

  strikeFoe(h, foe, skill, job) {
    if (foe.dead || (foe.boss && this.now < foe.inertUntil)) return;
    const broken = foe.brokenUntil > this.now;
    let power = skill.power / skill.hits;
    if (skill.execute && foe.hp < foe.maxHp * skill.execute.below) power = skill.execute.power;
    const crit = (skill.critIf && (broken || foe.statuses.has(skill.critIf))) || this.rng.chance(h.stats.crit / 100);
    let n = h.stats.atk * power * this.rng.range(0.95, 1.05) * (crit ? h.stats.critDmg / 100 : 1);
    if (h.statuses.has('focus')) n *= 1 + FOCUS.bonus;
    if (broken) n *= 1 + BREAK.bonus;
    if (h.classId === 'assassin' && foe.statuses.size) n *= 1.2;
    this.woundFoe(foe, h, n, { crit, s: skill.id });
    if (!job.struck.size) {
      h.mana = Math.min(h.stats.mana, h.mana + skill.gain);
      if (skill.mendOnHit) this.heal(h, h.stats.hp * skill.mendOnHit, h);
    }
    const again = job.struck.has(foe.id);
    job.struck.add(foe.id);
    if (foe.dead) return;
    this.addPoise(foe, skill.poise / skill.hits);
    if (!again) for (const s of [skill.status, skill.status2]) if (s && !(s.lesser && foe.boss)) this.afflict(foe, s, h);
  }

  woundFoe(foe, h, amount, extra) {
    const n = Math.max(1, Math.round(amount));
    h.tally.damage += Math.min(n, foe.hp);
    foe.hp -= n;
    this.emit('dmg', { id: foe.id, by: h.id, n, ...(extra.crit && { crit: 1 }), ...(extra.dot && { dot: extra.dot }), ...(extra.s && { s: extra.s }) });
    if (foe.hp <= 0) this.kill(foe);
    else if (foe.boss && !foe.wounded && foe.hp < foe.maxHp / 2) {
      foe.wounded = true;
      foe.called = false;
      foe.restUntil = Math.max(foe.restUntil, this.now + 0.9);
      this.emit('phase', { id: foe.id });
    }
  }

  afflict(u, s, h) {
    const st = { until: this.now + s.time };
    if (s.value) st.value = s.value;
    if (s.power) Object.assign(st, { dps: s.power * h.stats.atk, h, next: this.now + 0.5 });
    u.statuses.set(s.id, st);
    if (s.id === 'stun') this.interrupt(u);
  }
  tickStatuses(u) {
    for (const [id, st] of u.statuses) {
      while (st.dps && this.now >= st.next && st.next <= st.until + 1e-6) {
        st.next += 0.5;
        if (u.characterId) this.heal(u, st.dps / 2, st.h);
        else if (!u.dead) this.woundFoe(u, st.h, st.dps / 2, { dot: id });
        if (u.dead) return;
      }
      if (this.now >= st.until) u.statuses.delete(id);
    }
  }

  addPoise(foe, n) {
    if (foe.dead || foe.brokenUntil > this.now || !n) return;
    foe.poise += n;
    foe.poisedAt = this.now;
    if (foe.poise < foe.poiseMax) return;
    foe.poise = 0;
    foe.brokenUntil = this.now + (foe.boss ? BREAK.time : BREAK.time / 2);
    this.interrupt(foe);
    this.emit('broken', { id: foe.id, until: r3(foe.brokenUntil) });
  }

  /** Stop whatever the foe was doing and take back its warnings. */
  interrupt(foe) {
    const ids = this.blows.filter((b) => b.foe === foe && !b.released).map((b) => b.id);
    this.blows = this.blows.filter((b) => b.foe !== foe || b.released);
    foe.plan = null;
    foe.want = null;
    foe.motion = null;
    if (ids.length) this.emit('cancel', { ids });
  }

  kill(foe) {
    foe.dead = true;
    foe.hp = 0;
    this.interrupt(foe);
    this.emit('die', { id: foe.id });
    if (foe.boss) return void this.finish(true);
    if (this.stage !== 'wave') return;
    this.killed += 1;
    if (this.foes.every((f) => f.dead)) {
      this.setStage('breath', BREATH);
      this.shots = [];
      this.rings = [];
    }
  }

  // ================================================================ enemies

  tickFoe(foe, dt) {
    if (foe.dead) return;
    this.tickStatuses(foe);
    if (foe.dead || this.now < foe.inertUntil) return;
    if (this.now > foe.poisedAt + 3) foe.poise = Math.max(0, foe.poise - 2.5 * dt);
    if (foe.brokenUntil > this.now || foe.statuses.has('stun')) return;
    if (foe.motion) this.runMotion(foe);
    if (foe.plan) return void this.runPlan(foe, dt);

    const taunter = this.standing().find((h) => h.statuses.has('taunt'));
    if (taunter) foe.target = taunter;
    if (!foe.target || foe.target.down || foe.target.gone) foe.target = this.pickTarget(foe);
    const t = foe.target;
    if (!t) return;
    const gap = dist(foe, t);
    const slow = 1 - this.value(foe, 'slow');
    this.turn(foe, yawTo(foe.x, foe.z, t.x, t.z), (foe.boss ? 5 : 6) * dt);

    if (this.now >= foe.restUntil && (foe.boss || this.mayAttack(foe))) {
      if (!foe.want) foe.want = { id: this.choosePattern(foe, gap), since: this.now };
      const p = PATTERNS[foe.want.id];
      const reach = p.max + Math.max(0, foe.radius - 0.6);
      if (gap <= reach * 0.85 || this.now - foe.want.since > 1.6) {
        if (gap <= reach + 1.5) return void this.begin(foe, foe.want.id);
        foe.want = { id: this.choosePattern(foe, gap, true), since: this.now };
      }
      this.walk(foe, t, Math.max(foe.radius + 0.9, p.max * 0.6), foe.speed * slow * (foe.boss ? 1.15 : 1), dt);
    } else this.walk(foe, t, foe.boss ? foe.radius + 1.6 : 3.4, foe.speed * slow * 0.55, dt, true);
  }

  /** Only so many lesser enemies attack at once, so a lone hero can always answer them. */
  mayAttack(foe) {
    const busy = this.foes.filter((f) => f !== foe && !f.boss && !f.dead && (f.plan || f.want)).length;
    return busy < Math.ceil(this.standing().length / 2) + (this.stage === 'wave' && this.floorId > 10 ? 1 : 0);
  }

  pickTarget(foe) {
    const list = this.standing().map((h) => ({ h, weight: 1 / (2 + dist(foe, h)) }));
    return list.length ? this.rng.weighted(list).h : null;
  }

  choosePattern(foe, gap, near = false) {
    const d = gap - Math.max(0, foe.radius - 0.6);
    const pool = foe.wounded ? [...foe.def.patterns, ...foe.def.later, ...foe.def.later] : foe.def.patterns;
    const options = pool.filter((id) => !(PATTERNS[id].once && foe.called)).map((id) => {
      const p = PATTERNS[id];
      const fits = d >= p.min && d <= p.max;
      return { id, weight: d < p.min - 0.5 ? 0.02 : (fits ? 3 : near ? 0.01 : 1) * (id === foe.last ? 0.25 : 1) };
    });
    return this.rng.weighted(options).id;
  }

  turn(foe, yaw, most) {
    let d = (yaw - foe.yaw) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    foe.yaw += Math.max(-most, Math.min(most, d));
  }

  walk(foe, t, keep, speed, dt, circle = false) {
    const gap = dist(foe, t);
    let vx = 0;
    let vz = 0;
    if (gap > keep + 0.15) [vx, vz] = [(t.x - foe.x) / gap, (t.z - foe.z) / gap];
    else if (circle && gap > 0.1) [vx, vz] = [((t.z - foe.z) / gap) * foe.side * 0.6, (-(t.x - foe.x) / gap) * foe.side * 0.6];
    for (const o of this.foes) {
      if (o === foe || o.dead) continue;
      const d = dist(foe, o);
      const room = foe.radius + o.radius + 0.5;
      if (d < room && d > 0.01) {
        vx += ((foe.x - o.x) / d) * (1 - d / room) * 1.6;
        vz += ((foe.z - o.z) / d) * (1 - d / room) * 1.6;
      }
    }
    [foe.x, foe.z] = clampToArena(foe.x + vx * speed * dt, foe.z + vz * speed * dt, ARENA_RADIUS - Math.min(1.2, foe.radius));
  }

  runMotion(foe) {
    const { x0, z0, x1, z1, a, b } = foe.motion;
    const k = Math.min(1, Math.max(0, (this.now - a) / (b - a)));
    foe.x = lerp(x0, x1, k);
    foe.z = lerp(z0, z1, k);
    if (k >= 1) foe.motion = null;
  }

  // ---------------------------------------------------------------- attacks

  begin(foe, id) {
    foe.want = null;
    foe.last = id;
    if (PATTERNS[id].once) foe.called = true;
    foe.plan = { beats: beatsOf(id), beat: -1, queue: [], clear: this.now, gridYaw: yawTo(foe.x, foe.z, foe.target.x, foe.target.z) };
    this.runPlan(foe, 0);
  }

  runPlan(foe, dt) {
    const { plan } = foe;
    if (!plan.queue.length && this.now >= plan.clear) {
      plan.beat += 1;
      if (plan.beat >= plan.beats.length) return void this.rest(foe);
      const base = this.now;
      plan.queue = plan.beats[plan.beat].map((step) => ({ step, t0: base + (step.after ?? 0) }));
    }
    while (plan.queue.length && plan.queue[0].t0 <= this.now) {
      this.warn(foe, plan.queue.shift().step);
      if (foe.plan !== plan) return;
    }
    // Keep facing the target until the flash commits the blow.
    const live = this.blows.find((b) => b.foe === foe && b.track && !b.locked);
    if (live) {
      const t = live.target.down || live.target.gone ? (this.pickTarget(foe) ?? live.target) : live.target;
      live.target = t;
      this.turn(foe, yawTo(foe.x, foe.z, t.x, t.z), 6.5 * dt);
    }
    for (const b of this.blows) if (b.foe === foe && !b.locked) this.follow(b);
  }

  rest(foe) {
    foe.plan = null;
    foe.target = null;
    const base = foe.boss ? lerp(1.3, 0.55, (this.floorId - 1) / 99) * (foe.wounded ? 0.75 : 1) : 1.7;
    foe.restUntil = this.now + base * this.rng.range(0.6, 1.4) * (1 + this.value(foe, 'slow'));
  }

  /** Put a blow's warning on the ground. */
  warn(foe, step) {
    const { rng } = this;
    const targets = this.standing();
    if (!targets.length) return;
    const main = foe.target && !foe.target.down && !foe.target.gone ? foe.target : rng.pick(targets);
    const t0 = this.now;
    const flash = t0 + Math.max(0.12, rng.range(...step.hold));
    const hit = flash + foe.lead;
    foe.plan.clear = Math.max(foe.plan.clear, hit + 0.08);

    if (step.move === 'blink') {
      const [fx, fz] = forward(main.yaw + rng.range(-0.7, 0.7));
      const back = foe.radius + 1.5;
      [foe.x, foe.z] = clampToArena(main.x - fx * back, main.z - fz * back);
      foe.yaw = yawTo(foe.x, foe.z, main.x, main.z);
      this.emit('blink', { id: foe.id, x: r2(foe.x), z: r2(foe.z), yaw: r2(foe.yaw) });
    }
    const add = (shape, more) => {
      const b = { id: this.nextId++, foe, step, shape, target: main, t0, flash, hit, parry: !!step.parry, track: !!step.track, locked: false, parried: false, released: false, answered: new Set(), flinched: new Set(), ...more };
      this.blows.push(b);
      if (!b.track && !shape) b.locked = true;
      this.emit('warn', this.blowView(b));
    };
    const turn = step.turn ?? 0;
    if (!step.shape) return void add(null, { locked: !step.track });
    if (step.shape.k === 'safe') {
      const spots = [];
      for (let i = 0; i < step.shape.count; i++) {
        const near = targets[i % targets.length];
        const a = rng.range(0, Math.PI * 2);
        const [x, z] = clampToArena(near.x + Math.sin(a) * rng.range(3, 6), near.z + Math.cos(a) * rng.range(3, 6), ARENA_RADIUS - 2);
        spots.push([x, z, step.shape.r]);
      }
      return void add({ k: 'safe', x: 0, z: 0, spots }, { locked: true });
    }
    if (step.from === 'grid') {
      const yaw = foe.plan.gridYaw;
      const [fx, fz] = forward(yaw);
      return void add({ ...step.shape, x: -fx * 13 + fz * step.offset, z: -fz * 13 - fx * step.offset, yaw }, { locked: true });
    }
    if (step.from === 'random') {
      const a = rng.range(0, Math.PI * 2);
      const d = Math.sqrt(rng.next()) * (ARENA_RADIUS - 1);
      return void add({ ...step.shape, x: Math.sin(a) * d, z: Math.cos(a) * d }, { locked: true });
    }
    if (step.from === 'target') {
      // Thrown at everyone, unless the enemy has to carry the blow there itself.
      for (const h of step.move ? [main] : targets) {
        const shape = { ...(step.move ? grown(step.shape, foe.radius) : step.shape), x: h.x, z: h.z };
        const go = step.move === 'leap' ? [h.x, h.z, flash, hit] : null;
        if (go) foe.motion = { x0: foe.x, z0: foe.z, x1: h.x, z1: h.z, a: flash, b: hit };
        add(shape, { locked: true, go });
      }
      return;
    }
    const yaw = step.track ? foe.yaw : yawTo(foe.x, foe.z, main.x, main.z);
    if (!step.track && !turn) foe.yaw = yaw;
    add({ ...grown(step.shape, foe.radius), x: foe.x, z: foe.z, yaw: yaw + turn }, { turn, locked: !step.track });
  }

  /** Keep a tracking blow attached to its attacker, and fix it in place at the flash. */
  follow(b) {
    const { foe, shape } = b;
    if (shape) Object.assign(shape, { x: foe.x, z: foe.z, yaw: foe.yaw + (b.turn ?? 0) });
    if (this.now < b.flash) return;
    b.locked = true;
    if (!shape) return;
    if (b.step.move === 'dash') {
      const [fx, fz] = forward(shape.yaw);
      const [x1, z1] = clampToArena(foe.x + fx * shape.len, foe.z + fz * shape.len, ARENA_RADIUS - Math.min(1.2, foe.radius));
      foe.motion = { x0: foe.x, z0: foe.z, x1, z1, a: b.hit - 0.1, b: b.hit + 0.08 };
      b.go = [x1, z1, foe.motion.a, foe.motion.b];
    }
    this.emit('lock', { id: b.id, s: tidyShape(shape), ...(b.go && { go: b.go.map(r3) }) });
  }

  blowView(b) {
    return {
      id: b.id, by: b.foe.id, s: b.shape && tidyShape(b.shape), t0: r3(b.t0), flash: r3(b.flash), hit: r3(b.hit), clip: b.step.clip ?? null,
      ...(b.parry && { parry: 1 }), ...(!b.locked && { track: 1 }), ...(b.turn && { turn: r2(b.turn) }), ...(b.go && { go: b.go.map(r3) }), ...(b.step.sky && { sky: 1 }),
    };
  }
  ringView(r) {
    return { k: 'ring', id: r.id, by: r.foe.id, x: r2(r.x), z: r2(r.z), r0: r2(r.r0), speed: r.speed, width: r.width, born: r3(r.born), until: r3(r.until) };
  }

  settleBlows() {
    if (!this.blows.length) return;
    for (const b of this.blows) {
      // What a blow sets off starts exactly when it lands; only the damage waits for late answers.
      if (!b.released && this.now >= b.hit) {
        b.released = true;
        if (!b.parried && !b.foe.dead) this.release(b);
      }
    }
    const due = this.blows.filter((b) => this.now >= b.hit + GRACE);
    if (!due.length) return;
    this.blows = this.blows.filter((b) => this.now < b.hit + GRACE);
    for (const b of due) {
      if (b.parried || !b.shape || b.foe.dead) continue;
      for (const h of this.standing()) {
        if (b.answered.has(h.id) || this.safeAt(h, b.hit)) continue;
        const p = this.posAt(h, b.hit);
        if (inShape(b.shape, p.x, p.z, PAD)) this.hurt(h, b.step.dmg, b.foe, b.hit);
        if (this.result) return;
      }
    }
  }

  release(b) {
    const { step, foe } = b;
    if (step.shots) this.fire(foe, b, step);
    if (step.wave) {
      const from = b.shape ?? foe;
      // Whoever dodged the slam has also cleared the ring it sends out.
      const r0 = (b.shape?.r ?? 1) * 0.6;
      const reach = ARENA_RADIUS + Math.hypot(from.x, from.z);
      const ring = { id: this.nextId++, foe, x: from.x, z: from.z, r0, speed: step.wave.speed, width: step.wave.width, born: b.hit, until: b.hit + (reach - r0) / step.wave.speed, dmg: step.wave.dmg, done: new Set(b.answered) };
      this.rings.push(ring);
      this.events.push(this.ringView(ring));
    }
    if (step.summon) {
      for (let i = 0; i < step.summon + Math.floor((this.standing().length - 1) / 2); i++) {
        const a = this.rng.range(0, Math.PI * 2);
        const minion = this.spawn(this.rng.pick(this.floor.minions), Math.sin(a) * 9.5, Math.cos(a) * 9.5);
        minion.hp = minion.maxHp = Math.round(minion.maxHp * 0.6);
        this.events.at(-1).unit = this.foeView(minion);
      }
    }
  }

  fire(foe, b, { shots: s, dmg, turn = 0 }) {
    const waves = s.waves ?? 1;
    for (let w = 0; w < waves; w++) {
      const born = b.hit + w * (s.every ?? 0);
      const list = [];
      let until = 0;
      for (let i = 0; i < s.n; i++) {
        const round = s.spread >= Math.PI * 2;
        const a = foe.yaw + turn + w * (s.spin ?? 0) + (s.n === 1 ? 0 : round ? (i / s.n) * s.spread : (i / (s.n - 1) - 0.5) * s.spread);
        const [fx, fz] = forward(a);
        const x = foe.x + fx * foe.radius * 0.8;
        const z = foe.z + fz * foe.radius * 0.8;
        // Flight ends at the edge of the arena.
        const along = x * fx + z * fz;
        const edge = -along + Math.sqrt(Math.max(0, along ** 2 - (x * x + z * z) + (ARENA_RADIUS + 0.4) ** 2));
        const shot = { id: this.nextId++, by: foe.id, foe, side: 'foe', x, z, vx: fx * s.speed, vz: fz * s.speed, r: s.r, born, until: born + edge / s.speed, dmg, fx: 'foe' };
        until = Math.max(until, shot.until);
        this.shots.push(shot);
        list.push([shot.id, r2(x), r2(z), r2(shot.vx), r2(shot.vz)]);
      }
      this.emit('shots', { by: foe.id, side: 'foe', r: s.r, born: r3(born), until: r3(until), fx: 'foe', list });
    }
  }

  // ================================================================ shots and rings

  flyShots() {
    if (!this.shots.length) return;
    const gone = new Set();
    for (const s of this.shots) {
      // Enemy shots are judged a moment late, like blows, so late answers still count.
      const t = s.side === 'foe' ? this.now - GRACE : this.now;
      if (t < s.born) continue;
      const age = t - s.born;
      const x = s.x + s.vx * age;
      const z = s.z + s.vz * age;
      if (s.side === 'foe') {
        for (const h of this.standing()) {
          const p = this.posAt(h, t);
          if (Math.hypot(p.x - x, p.z - z) > s.r + PAD) continue;
          if (t <= h.parryUntil && t >= h.parryUntil - PARRY.window) {
            gone.add(s);
            this.reward(h, 'parry', false);
            this.freeAfterParry(h, t);
            this.addPoise(s.foe, 4);
            this.emit('parried', { id: h.id, by: s.by, shot: s.id, perfect: false, ms: null });
          } else if (this.safeAt(h, t)) this.nearMiss(h, t);
          else if (t >= h.mercyUntil) {
            gone.add(s);
            this.hurt(h, s.dmg, s.foe, t);
          }
          if (gone.has(s)) {
            this.emit('gone', { id: s.id, x: r2(x), z: r2(z) });
            break;
          }
        }
      } else {
        const px = s.lastX ?? s.x;
        const pz = s.lastZ ?? s.z;
        for (const f of this.foes) {
          if (f.dead) continue;
          // Closest approach on this tick's stretch of the flight: fast shots must not skip over a small body.
          const lx = x - px;
          const lz = z - pz;
          const k = Math.min(1, Math.max(0, ((f.x - px) * lx + (f.z - pz) * lz) / (lx * lx + lz * lz || 1)));
          if (Math.hypot(px + lx * k - f.x, pz + lz * k - f.z) > s.r + f.radius + 0.1) continue;
          gone.add(s);
          const { skill } = s.job;
          const struck = skill.blast ? this.foes.filter((o) => !o.dead && Math.hypot(o.x - x, o.z - z) <= skill.blast + o.radius) : [f];
          this.emit('gone', { id: s.id, x: r2(x), z: r2(z), ...(skill.blast && { blast: skill.blast }) });
          for (const o of struck) this.strikeFoe(s.h, o, skill, s.job);
          break;
        }
        s.lastX = x;
        s.lastZ = z;
      }
      if (this.result) return;
      if (t >= s.until) gone.add(s);
    }
    if (gone.size) this.shots = this.shots.filter((s) => !gone.has(s));
  }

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
          this.hurt(h, r.dmg, r.foe, t);
          if (this.result) return;
        }
      }
    }
    this.rings = this.rings.filter((r) => t < r.until && !r.foe.dead);
  }

  /** A dodge that slipped through a shot or a ring. Well timed, it is as good as a perfect dodge. */
  nearMiss(h, t) {
    if (h.dodgePaid) return;
    h.dodgePaid = true;
    const perfect = t - h.lastDodge <= DODGE.near;
    this.reward(h, 'dodge', perfect);
    this.emit('evade', { id: h.id, perfect, ms: null });
  }

  // ================================================================ endings and views

  finish(won) {
    if (this.result) return;
    const progress = won ? 1 : this.progress();
    this.setStage(won ? 'won' : 'lost');
    this.blows = [];
    this.shots = [];
    this.rings = [];
    this.result = { won, progress, duration: r2(this.now), heroes: this.heroes.map((h) => this.heroResult(h)) };
  }

  heroResult(h) {
    const k = h.skill;
    const reactionMs = k.samples ? Math.round(k.reaction / k.samples) : null;
    return {
      characterId: h.characterId,
      alive: !h.down && !h.gone,
      potionsUsed: { ...h.used },
      performance: this.performance(h, reactionMs),
      skill: { reactionMs, samples: k.samples, bestReactionMs: k.best, perfectDodges: k.perfectDodges, dodges: k.dodges, parries: k.parries, hits: k.hits },
      tally: { damage: Math.round(h.tally.damage), healing: Math.round(h.tally.healing), taken: Math.round(h.tally.taken) },
    };
  }

  /** 0.85 to 1.3 from how few blows landed, how quick the answers were and how many blows were answered at all. */
  performance(h, reactionMs) {
    const k = h.skill;
    const allowed = 4 + this.now / 25;
    const clean = Math.max(0, 1 - k.hits / allowed);
    const quick = reactionMs === null ? 0.3 : Math.min(1, Math.max(0, (480 - reactionMs) / 260));
    const answers = k.dodges + k.parries;
    const share = answers ? answers / (answers + k.hits) : clean;
    const score = r2(0.85 + 0.45 * (0.5 * clean + 0.25 * quick + 0.25 * share));
    return { score, grade: score >= 1.2 ? 'S' : score >= 1.1 ? 'A' : score >= 0.98 ? 'B' : 'C' };
  }

  heroView(h) {
    return { id: h.id, kind: 'hero', characterId: h.characterId, name: h.name, classId: h.classId, level: h.level, look: h.look, maxHp: h.stats.hp, maxMana: h.stats.mana, speed: r2(moveSpeed(h.stats)), online: h.online };
  }
  foeView(f) {
    return { id: f.id, kind: 'foe', enemyId: f.enemyId, boss: f.boss, maxHp: f.maxHp, hp: Math.ceil(f.hp), x: r2(f.x), z: r2(f.z), yaw: r2(f.yaw), radius: f.radius };
  }
}
