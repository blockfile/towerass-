import { stairPuzzle } from './stairPuzzle.js';
import { trials } from './trials.js';
import { terrain } from './terrain.js';
import { raid } from './raid.js';
import { returnFromHunt, startJourney, tickJourney } from './journey.js';
import { prepareRare } from './rare.js';
import { discoveries } from './discoveries.js';
import { tickExpedition } from './expedition.js';
import { initLoadout, barView, useItem } from './loadout.js';
import { initCards, startRoom } from './cardActions.js';
/**
 * One running fight. Pure: no sockets, database or clock; times are seconds of room time.
 *
 * Heroes move themselves and say when they pressed something; the engine caps the movement and decides everything else.
 * Blows are settled GRACE seconds after they land, looking back at where heroes were and what they had pressed, so
 * ordinary latency never turns a good answer into a hit.
 *
 * This file holds the state, the stages and what the room and the players see. The rest of the methods, by subject:
 * heroes.js, skills.js, statuses.js, unseen.js, enemies.js, missiles.js.
 *
 * Events sent to players (`k` is the kind, `id` the unit it is about, all times in room time, `l` a skill's level):
 *   stage   { stage: intro|way|wave|breath|boss|won|lost, until?, walked }      spawn { unit, at, wake }    die { id }      left { id }
 *   warn    { by, s, t0, flash, hit, parry, track, clip, go?, sky?, ailment?, school?, move?, volley?, aim? }   lock { id, s?, go?, aim? }          cancel { ids }
 *   shots   { by, side, r, born, until, fx, list: [[id, x, z, vx, vz]] }                            gone { id, x, z, blast? }
 *   ring    { id, by, x, z, r0, speed, width, born, until }  blink { id, x, z, yaw }                phase { id }
 *   cast    { id, s, l, at, hit, x, z, yaw, tx, tz, allyId?, ready }  dodge { id, at, dx, dz }   parry { id, at }
 *   castCancel { id, s, at, busy, mana }      evade { id, passive: true } for an automatic evade
 *   evade   { id, perfect, ms }   parried { id, by, perfect, ms, blow? | shot? }   early { id }     broken { id, until }
 *   miss    { id, by, s }: the enemy evaded this physical cast
 *   dmg     { id, by, n, crit?, echo?, summon?, soaked?, dot?, s?, oath?, e?, rate?, up?, low?, c?, a? }
 *           `dot`: the status that did it, also `cursed`   `oath`: taken for an ally   `e`: the element of a skill's blow
 *           `rate`: percent of damage after the elemental matchup, omitted at 100%
 *           `up`: 1, a combo made this blow stronger   `low`: 1, the enemy's effect made it weaker ("Resisted")
 *           `c`: this damage is what a combo did on top (a burst on others, the rest of a poison), not a blow of its own
 *           `a`: 1, the ambush of a hero nobody saw
 *   ambush  { id, by, s, back? }: the first blow out of hiding met this enemy, `back`: 1 from behind. Once per enemy, before its `dmg`.
 *           The hero is seen again: their `veil` ends in the same message, unless it had just run out.
 *   combo   { id, by, c, s, with?, to? }: skill `s` of hero `by` met an effect on enemy `id`; `c` is a key of COMBOS, whose `on`
 *           is gone now unless it `stays`, and whose `x` is 1 where one effect only turned into another. `with`: the other hero
 *           who had put the effect there. `to`: the enemies the lightning, splinters, fire or fear went on to, nearest first.
 *           Sent once per cast and enemy, right before the blow (`dmg` with `up`) and the effects that end and begin (`st`).
 *   shrug   { id, s }: the enemy has had too much of this effect lately, and it did nothing ("Used to it")
 *   heal    { id, n, by? }        blocked { id, by }: aegis stopped a blow             potion { id, kind, left, ready }
 *   field   { id, by, s, l, x, z, r, born, until }           fieldEnd { id }: before its time
 *   song    { by, s, l, r, born, until }: starts, or its end changes                   songEnd { by, s }
 *   stats   { id, stats }: effective combat stats after an attribute change or dungeon boon.
 *   st      { id, s, until, v, by?, raised? }: a status changed. `raised` lists the summoned monsters by unit and enemy ID.
 *           A null end means a song or a paused summon. An end of 0 means early removal. Ordinary expiry is silent.
 *           `v` is the strength or HP per second. `by`: the hero who swore the
 *           oath, or who put the effect on the enemy. A foe's times are final: shorter on a boss, and shorter when it is used to it.
 *           An enemy that dies and a hero who leaves lose all of them without a word; of a hero who falls each is told.
 *   ward    { id, until }: a hero got a shield or it lasts longer; how much is left of it is in the snapshot
 *   ready   { id, ready: { [skill]: time }, charges? }: cooldowns (or dodges) that changed outside a cast
 *   down { id }   up { id }   grace { id }   pull { id, x, z }
 *   deny    { id, what, why?, ready?, busy?, charges?, chargeAt? }
 *           `busy`: when the hero's hands are really free
 *           why: locked|busy|cooldown|mana|target (missing or invalid hero)|alone (nobody to help)|asleep (it would only hit a boss at its entrance, which cannot be hurt yet)
 * `unit` in `spawn` and `units` in view() carry `st`, a list of what each one has: [{ s, until, v, by?, span? }], `span` being how long it lasts in all.
 */
import {
  ITEM_TEMPLATES, boundOn, SUPERIOR, SKILLS, answersOf, jobBonus, cleanKeys, ARENA, SIGNS, atlasLab, labyrinth, JUMP_TIME, CLASSES, ENEMIES, MAX_REWIND, Rng, SCORE, UNIT_FLAG, cleanSlots, dodgeCharges, dungeonScale, floorOf, foeStats, modsOf, moveSpeed, recommendedParty, heroControlled, yawTo,
} from '@ascension/shared';
import { bindings, bound } from './bound.js';
import { way } from './way.js';
import { enemies } from './enemies.js';
import { necromancy } from './necromancy.js';
import { heroes } from './heroes.js';
import { formationX, lerp, r2, r3 } from './measure.js';
import { missiles } from './missiles.js';
import { skills } from './skills.js';
import { statuses } from './statuses.js';
import { unseen } from './unseen.js';
import { ways } from './ways.js';

const INTRO = 1.6;
const BOSS_INTRO = 2.4;
const BREATH = 1.8;
const WAVE_SHARE = 0.3;
/** Lost time shorter than this is less than any reaction: a blow answered on the screen is answered here as well. */
const UNNOTICED = 0.15;
/** For this long after a clock was corrected, no reaction goes into a record. */
const UNSURE = 2;

export class Fight {
  constructor({ floorId, difficultyId, heroes, seed, day, from, explore = false }) {
    this.floorId = floorId;
    this.difficultyId = difficultyId;
    this.floor = floorOf(floorId);
    this.rng = new Rng(seed);
    // Accuracy rolls do not advance the enemy and damage dice.
    this.accuracy = new Rng(seed ^ 0x53da02e1);
    this.rareDice = new Rng(seed ^ 0x77da6b10);
    this.now = 0;
    /** How far this step lies in the past, when the room catches up: no warning may flash before it can be seen. */
    this.late = 0;
    this.nextId = 10;
    this.events = [];
    this.foes = [];
    this.blows = [];
    this.boundEffects = [];
    this.shots = [];
    this.rings = [];
    this.effects = [];
    this.result = null;
    // One entry per defeated native enemy across every room, including repeated kinds.
    this.defeated = [];
    this.fallen = [];
    this.killed = 0;
    this.waveSize = 0;
    this.fields = [];
    this.jars = [];
    this.songs = [];
    this.scale = dungeonScale(floorId, heroes);
    this.heroes = heroes.map((h, i) => ({
      id: i + 1, characterId: String(h.characterId), name: h.name, classId: h.classId, level: h.level, stats: h.stats, look: h.look ?? {},
      potions: { health: 0, mana: 0, ...h.potions }, used: { health: 0, mana: 0 },
      weapon: h.gear?.find(i => ITEM_TEMPLATES[i.templateId]?.slot === 'weapon'),
      bound: bindings(boundOn(h.gear ?? [])),
      basic: CLASSES[h.classId].basic, skills: h.skills, slots: cleanSlots(h.classId, h.skills, h.slots), mods: modsOf(h.skills, h.gear), beatUntil: 0,
      keys: cleanKeys(h.classId, h.skills, h.slots), attrs: h.stats.attrs, job: h.job ?? null, jobLevel: h.jobLevel,
      answers: answersOf(h.classId, h.job, h.jobLevel ?? 0), answerUntil: 0, answerNext: 0,
      chainOf: h.job && h.skills[SUPERIOR[h.job].chain] ? SKILLS[SUPERIOR[h.job].chain] : null,
      master: h.job ? SUPERIOR[h.job].master : null, chain: null, book: new Map(),
      heat: 0, heatAt: 0, verve: 0, lastSong: null, again: null,
      hp: h.stats.hp, hpRegenAt: Infinity, mana: h.stats.mana, shield: 0, shieldUntil: 0, shieldTold: 0, statuses: new Map(),
      x: formationX(i, heroes.length), z: 5, yaw: Math.PI, trail: [], movedAt: 0, slack: 0.5, extra: 0, extraUntil: 0, speed: moveSpeed(h.stats), fast: 0, fastUntil: 0,
      charges: dodgeCharges(h.classId), maxCharges: dodgeCharges(h.classId), chargeAt: 0, lastDodge: -9, dodgePaid: true, parryLock: 0, parryUntil: 0, busyUntil: 0, givesWay: Infinity, steadyAt: 0, ready: {}, potionAt: 0,
      lastSeen: null, cover: 0, safe: [], mercyUntil: 0, controlledThrough: 0, controlReadyAt: 0, graceLeft: h.classId === 'cleric', down: false, gone: false, online: true, reviving: null, revived: 0,
      tally: { damage: 0, healing: 0, taken: 0 }, skill: { reaction: 0, samples: 0, best: null, perfectDodges: 0, dodges: 0, parries: 0, hits: 0 },
    }));
    for (const h of this.heroes) {
      initCards(h, heroes[h.id - 1].gear);
      initLoadout(h, heroes[h.id - 1]);
      if (h.bound.draught?.sips) for (const id of ['health', 'mana']) h.potions[id] *= h.bound.draught.sips;
    }
    this.fromStair = from === 'stair';
    this.ground = ARENA;
    this.walked = 0;
    this.encounterKey = '[]';
    this.sealsBroken = 0;
    this.partyFor = recommendedParty(floorId);
    this.lab = !this.fromStair && day != null ? (explore && floorId < 100 ? atlasLab : labyrinth)(floorId, day) : null;
    this.replaySeal = heroes.every(h => h.floorCleared === true);
    if (this.lab) this.startWay();
    if (this.lab?.atlas) startJourney(this);
    this.setStage('intro', INTRO);
  }

  // ================================================================ what the room calls

  input(characterId, m) {
    const h = this.hero(characterId);
    if (!h || h.gone || this.result) return;
    if (m.t === 'puzzle') return this.puzzleInput(h, m);
    if (this.puzzle) return;
    if (heroControlled(h.statuses) || m.at < h.controlledThrough) {
      // Undo actions predicted before the client heard about the hit.
      if (m.t === 'dodge') this.emit('deny', { id: h.id, what: 'dodge', charges: h.charges, chargeAt: r3(h.chargeAt) });
      if (m.t === 'cast') this.emit('deny', { id: h.id, what: m.skill, why: 'busy', ready: r3(h.ready[m.skill] ?? 0), busy: r3(h.busyUntil) });
      return;
    }
    if (m.t === 'item' || m.t === 'quiver') return useItem(this, h, m);
    if (m.t === 'atlas.return') return returnFromHunt(this, h);
    if (m.t === 'regroup') return this.regroup(h);
    if (m.t === 'in') this.move(h, m);
    else if (m.t === 'jump') {
      if (this.stage !== 'way' || this.shut || h.down || this.now < h.landAt) return;
      h.landAt = this.now + JUMP_TIME;
      this.emit('jump', { id: h.id, at: this.now });
    } else if (m.t === 'glide.end') h.glideUntil = 0;
    else if (this.shut || (this.lab && this.stage === 'intro')) return;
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
      if (this.atlas && (this.stage === 'way' || this.stage === 'wave')) tickJourney(this);
      if (this.stage === 'way') this.runWay(dt);
      if (this.lab && !this.result && !this.atlas) {
        if (!this.puzzle) this.tickDiscoveries(dt);
        tickExpedition(this, dt);
        if (this.stage === 'wave') this.tickTrial(dt);
      }
      if (this.stage === 'boss') this.tickRaid(dt);
      for (const h of this.heroes) if (!h.gone) this.tickHero(h, dt);
      for (const f of this.foes) this.tickFoe(f, dt);
      this.releaseSpells();
      this.runEffects();
      this.tickBound();
      this.tendFields();
      this.tendSongs();
      this.tendWays(dt);
      this.settleBlows();
      this.flyShots();
      this.spreadRings();
      for (const h of this.heroes) if (!h.gone) this.tellFreeCasts(h);
      this.foes = this.foes.filter((f) => !f.dead);
      // Apply after movement, charges and knockbacks, before publishing positions.
      for (const foe of this.foes) if (foe.home?.chief) {
        const { x, z, r } = foe.home;
        const dx = foe.x - x, dz = foe.z - z;
        const d = Math.hypot(dx, dz), limit = r - foe.radius;
        if (d > limit) {
          foe.x = x + dx * limit / d;
          foe.z = z + dz * limit / d;
        }
      }
      // Keep late joins and live clients on the same server clock. Static markers only travel once.
      const encounters = this.encounters();
      const key = JSON.stringify(encounters);
      if (key !== this.encounterKey) {
        this.encounterKey = key;
        this.emit('encounters', { encounters: JSON.parse(key) });
      }
    }
    const out = this.events;
    this.events = [];
    return out;
  }

  /**
   * The room stood still and lost `lost` seconds, while the players' screens ran on to `seen`. An attack that flashed or
   * landed there meanwhile is taken back and its enemy begins anew, because nobody can answer what was already over.
   */
  skip(lost, seen) {
    const on = seen - lost;
    for (const h of this.heroes) h.steadyAt = on + UNSURE;
    if (lost < UNNOTICED) return;
    // Until a player hears of it, the screen runs on a little further.
    const shown = (t) => t > this.now && t < seen + MAX_REWIND;
    for (const f of this.foes) {
      if (!this.blows.some((b) => b.foe === f && !b.released && (shown(b.flash) || shown(b.hit)))) continue;
      this.interrupt(f);
      f.restUntil = Math.max(f.restUntil, on);
    }
    this.shots = this.shots.filter((s) => s.side === 'hero' || !shown(s.until));
    this.rings = this.rings.filter((r) => !shown(r.until));
  }

  /** [id, x, z, yaw, hp, shield, mana or break %, UNIT_FLAG bits, revive %] for everyone still in the fight. Statuses are not in it: see `st`. */
  snapshot() {
    return [...this.heroes.filter((h) => !h.gone), ...this.foes].map((u) => {
      const foe = !u.characterId;
      let bits = 0;
      if (u.down) bits |= UNIT_FLAG.down;
      if (!foe && !u.down && u.hp < u.stats.hp && this.now >= u.hpRegenAt) bits |= UNIT_FLAG.recovering;
      if (foe && u.brokenUntil > this.now) bits |= UNIT_FLAG.broken;
      if (foe && u.wounded) bits |= UNIT_FLAG.wounded;
      if (!foe && !u.online) bits |= UNIT_FLAG.offline;
      const row = [u.id, r2(u.x), r2(u.z), r2(u.yaw), Math.ceil(u.hp), Math.round(u.shield ?? 0), foe ? Math.round((u.poise / u.poiseMax) * 100) : u.cards ? Math.floor(u.mana * 100) / 100 : Math.floor(u.mana), bits];
      if (u.revived) row.push(Math.round(u.revived * 100));
      return row;
    });
  }

  encounters() {
    if (this.result) return [];
    return [this.atlas?.view, this.trialView, this.terrainView, this.expeditionView, this.discoveryView, this.raidView].filter(Boolean);
  }

  view(characterId) {
    const me = this.hero(characterId);
    return {
      floorId: this.floorId, monsterLevel: this.scale.level, difficultyId: this.difficultyId, stage: this.stage, until: this.stageUntil, walked: r3(this.exposureAt ?? this.walked),
      way: this.wayView(me), encounters: this.encounters(),
      units: [...this.heroes.filter((h) => !h.gone).map((h) => this.heroView(h)), ...this.foes.map((f) => this.foeView(f))],
      u: this.snapshot(),
      blows: this.blows.map((b) => this.blowView(b)),
      shots: this.shots.map((s) => ({ k: 'shots', by: s.by, side: s.side, r: s.r, born: s.born, until: s.until, fx: s.fx, ...(s.arrow && { arrow: s.arrow, paid: 1 }), list: [[s.id, s.x, s.z, s.vx, s.vz]] })),
      rings: this.rings.map((r) => this.ringView(r)),
      fields: [...this.fields, ...this.jars].map((f) => this.fieldView(f)),
      songs: this.songs.map((s) => this.songView(s)),
      me: me && {
        // A reconnect can arrive mid-buff. Keep the permanent baseline separate.
        baseAttrs: (me.unbuffed ?? me.stats).attrs, jobBonus: jobBonus(me.classId, me.jobLevel, me.job),
        id: me.id, bound: me.bound, stats: me.stats, skills: [me.basic, ...me.slots], keys: [me.basic, ...me.keys], freeCasts: this.freeCasts(me), levels: me.skills, mods: me.mods, ready: me.ready, charges: me.charges, maxCharges: me.maxCharges, chargeAt: me.chargeAt,
        ...(me.casting && { casting: me.casting.event, busy: r3(me.busyUntil) }),
        bar: barView(me), potions: me.potions, potionAt: me.potionAt, x: r2(me.x), z: r2(me.z),
      },
    };
  }

  setOnline(characterId, online) {
    const h = this.hero(characterId);
    if (!h) return;
    h.online = online;
    // Time passed while they were away must not turn into a stored-up sprint.
    h.movedAt = Math.max(h.movedAt, this.now);
    h.steadyAt = this.now + UNSURE;
    if (!online) {
      h.reviving = null;
      this.releaseLinks(h);
    }
  }

  forfeit(characterId) {
    const h = this.hero(characterId);
    if (!h || h.gone) return;
    h.casting = null;
    h.gone = true;
    h.down = true;
    h.hp = 0;
    h.statuses.clear();
    this.releaseLinks(h);
    if (h.unbuffed) this.refreshStats(h);
    this.effects = this.effects.filter((e) => e.h !== h);
    for (const f of this.fields) if (f.h === h) this.emit('fieldEnd', { id: f.id });
    this.fields = this.fields.filter((f) => f.h !== h);
    for (const song of this.songs.filter((s) => s.h === h)) this.endSong(song);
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
  setStage(stage, lasts) {
    startRoom(this, stage);
    this.stage = stage;
    if (this.atlas && (stage === 'wave' || stage === 'boss')) this.exposureAt = this.now;
    if (this.atlas && stage !== 'wave' && stage !== 'way') this.atlas.view = null;
    this.moveSummons(stage, stage === 'boss' ? BOSS_INTRO : 0);
    this.stageUntil = lasts === undefined ? null : r3(this.now + lasts);
    this.emit('stage', { stage, ...(this.regroupAt && stage === 'way' && { regroupAt: this.regroupAt }), until: this.stageUntil, walked: r3(this.exposureAt ?? this.walked) });
  }

  progress() {
    if (this.stage === 'won') return 1;
    const boss = this.boss;
    // The last stand fills the final 15% of the run, including the restored
    // life. Reaching it cannot reduce the progress credited on a defeat.
    const remaining = boss && Math.max(0, boss.hp) * (boss.enraged ? boss.rageStartHp / boss.rageFullHp : 1);
    const wave = this.waveSize ? WAVE_SHARE * (Math.min(1, this.killed / this.waveSize)) : 0;
    if (this.fromStair) return boss ? r3((1 - WAVE_SHARE) * (1 - remaining / boss.maxHp)) : 0;
    if (this.lab && !boss) {
      if (this.atlas) {
        const required = this.atlas.camps.filter(c => !c.optional);
        const roads = Math.min(1, this.atlas.slain / this.atlas.need);
        return r3(WAVE_SHARE * (required.filter(c => c.done).length + roads) / (required.length + 1));
      }
      if (!this.lab.need) return this.stage === 'breath' ? WAVE_SHARE : 0;
      return r3((WAVE_SHARE * this.picks.length + (this.stage === 'wave' ? wave : 0)) / this.lab.need);
    }
    return r3(boss ? WAVE_SHARE + (1 - WAVE_SHARE) * (1 - remaining / boss.maxHp) : Math.min(WAVE_SHARE, wave));
  }

  // ================================================================ stages

  runStage() {
    if (this.stageUntil === null || this.now < this.stageUntil) return;
    if (this.stage === 'intro') {
      if (this.fromStair) return this.takeBreath(true);
      if (this.lab) return this.goOn();
      this.setStage('wave');
      const heads = Math.max(recommendedParty(this.floorId), this.heroes.length);
      this.waveSize = Math.min(7, this.rng.int(2, this.floorId < 3 ? 2 : 3) + heads - 1);
      this.company(this.waveSize).forEach((id, i) => {
        const fan = heads > 2 ? 1.1 : 0.7;
        const a = lerp(-fan, fan, i / (this.waveSize - 1));
        this.spawn(id, Math.sin(a) * 6.5, -Math.cos(a) * 6.5).cardEligible = true;
      });
    } else if (this.stage === 'breath') {
      this.setStage('boss');
      for (const h of this.heroes) {
        if (h.gone) continue;
        if (h.down) this.raise(h);
        else this.heal(h, h.stats.hp * 0.2);
      }
      this.boss = this.spawn(this.floor.boss, ...this.stageFor(8.5), BOSS_INTRO, false, { hpScale: 1 - Math.min(6, this.sealsBroken) * 0.02 });
      this.boss.cardEligible = true;
      this.startRaid(this.boss);
    }
  }

  /** The middle of the heroes. */
  middle() {
    const here = this.heroes.filter((h) => !h.gone);
    return ['x', 'z'].map((k) => here.reduce((a, h) => a + h[k], 0) / Math.max(1, here.length));
  }

  /**
   * Where the boss enters: up the picture from the heroes and `room` units away, so that the player sees its face. Where
   * the arena ends too soon it comes a little nearer or from the side, never from behind their backs.
   */
  stageFor(room) {
    const [x, z] = this.middle();
    let best = null;
    for (let far = room; far >= 5; far -= 0.5) for (let a = 0; a < 2.6; a += 0.1) for (const side of x > 0 ? [-1, 1] : [1, -1]) {
      const at = [x + Math.sin(a) * side * far, z - Math.cos(a) * far];
      const cost = room - far + 4 * a * a;
      if (Math.hypot(...at) < 9.8 && cost < (best?.cost ?? Infinity)) best = { at, cost };
    }
    return best.at;
  }

  /** Who comes in the wave: every kind of the floor before any comes twice. */
  company(size) {
    const kinds = [...this.floor.minions];
    return Array.from({ length: size }, () => (kinds.length ? kinds.splice(this.rng.int(0, kinds.length - 1), 1)[0] : this.rng.pick(this.floor.minions)));
  }

  /** The wave is beaten: a moment of quiet before the boss. */
  takeBreath(atStair = false) {
    if (this.lab && !atStair) return this.roomWon();
    this.setStage('breath', BREATH);
    this.shots = [];
    this.rings = [];
  }

  spawn(enemyId, x, z, inert = 0.9, crowned = false, options = {}) {
    const def = ENEMIES[enemyId];
    // A wide party cannot lower the level at entry and then shed its extra HP by leaving.
    const heads = this.scale.mixed ? this.heroes.length : Math.max(1, this.heroes.filter(h => !h.gone).length);
    const s = foeStats(enemyId, this.floorId, this.difficultyId, heads, this.scale);
    const boss = def.rank === 'boss';
    const [mx, mz] = this.middle();
    const foe = {
      // Whoever arrives looks at the heroes and a little towards the player.
      id: this.nextId++, enemyId, def, boss, x, z, yaw: yawTo(x, z, mx, mz + 3), hp: s.hp, maxHp: s.hp, armor: s.armor, evasion: s.evasion, pressure: s.pressure, atk: s.atk, speed: s.speed, lead: s.lead, level: s.level,
      radius: def.radius, poise: 0, poiseMax: s.poiseMax, poisedAt: 0, brokenUntil: 0, statuses: new Map(), tired: {}, bittenAt: -9,
      plan: null, want: null, target: null, hunt: null, motion: null, wounded: false, called: false, last: null, dead: false,
      inertUntil: this.now + inert, restUntil: this.now + inert + (boss ? 0.4 : this.rng.range(0.2, 1.4)), side: this.rng.chance(0.5) ? 1 : -1,
    };
    if (crowned) {
      foe.crowned = true;
      foe.hp = foe.maxHp = Math.round(foe.hp * SIGNS.crown.hp);
    }
    const { hpScale = 1, speedScale = 1, atkScale = 1, mirrorOf, singer } = options;
    if (options.miniboss) {
      foe.miniboss = options.miniboss;
      foe.radius *= options.scale;
    }
    if (mirrorOf) foe.mirrorOf = mirrorOf;
    if (singer) foe.singer = true;
    foe.hp = foe.maxHp = Math.max(1, options.minHp ?? 0, Math.round(foe.hp * hpScale));
    foe.atk *= atkScale;
    foe.speed *= speedScale;
    if (this.lab) this.applyDiscovery(foe);
    if (options.traits) prepareRare(foe, options.traits, options.rareName);
    this.foes.push(foe);
    this.emit('spawn', { unit: this.foeView(foe), at: r3(this.now), wake: r3(foe.inertUntil),
      ...(options.patrol && { patrol: options.patrol }) });
    return foe;
  }

  // ================================================================ endings and views

  finish(won) {
    if (this.result) return;
    const progress = won ? 1 : this.progress();
    this.setStage(won ? 'won' : 'lost');
    this.blows = [];
    this.shots = [];
    this.rings = [];
    this.fields = [];
    this.songs = [];
    this.result = { won, progress, defeated: this.defeated, duration: r2(this.now), heroes: this.heroes.map((h) => this.heroResult(h)) };
  }

  heroResult(h) {
    const k = h.skill;
    const reactionMs = k.samples ? Math.round(k.reaction / k.samples) : null;
    return {
      characterId: h.characterId,
      finds: this.finds ?? [], share: this.share, reachedBoss: !!this.boss && !h.gone,
      alive: !h.down && !h.gone,
      part: this.part(h),
      potionsUsed: { ...h.used },
      ...(h.classId === 'archer' && { arrowsUsed: { ...h.arrowsUsed }, quiver: h.quiver }),
      performance: this.performance(h, reactionMs),
      skill: { reactionMs, samples: k.samples, bestReactionMs: k.best, perfectDodges: k.perfectDodges, dodges: k.dodges, parries: k.parries, hits: k.hits },
      tally: { damage: Math.round(h.tally.damage), healing: Math.round(h.tally.healing), taken: Math.round(h.tally.taken) },
    };
  }

  /**
   * How much a hero had to do with it, by damage and healing: 0 for nothing, 1 from a quarter of an equal share on. Tanks,
   * healers and buffers in a party of equals do at least a third of one.
   */
  part(h) {
    const work = ({ tally }) => tally.damage + tally.healing;
    const all = this.heroes.reduce((sum, x) => sum + work(x), 0);
    return all ? r3(Math.min(1, work(h) / ((all / this.heroes.length) * 0.25))) : 1;
  }

  /** SCORE.worst to SCORE.best from how few blows landed, how quick the answers were and how many blows were answered at all. */
  performance(h, reactionMs) {
    const k = h.skill;
    const allowed = 4 + (this.now - this.walked) / 25;
    const clean = Math.max(0, 1 - k.hits / allowed);
    const quick = reactionMs === null ? 0.3 : Math.min(1, Math.max(0, (480 - reactionMs) / 260));
    const answers = k.dodges + k.parries;
    const share = answers ? answers / (answers + k.hits) : clean;
    const score = r2(SCORE.worst + (SCORE.best - SCORE.worst) * (0.5 * clean + 0.25 * quick + 0.25 * share));
    return { score, grade: score >= 1.2 ? 'S' : score >= 1.1 ? 'A' : score >= 0.98 ? 'B' : 'C' };
  }

  heroView(h) {
    return { id: h.id, kind: 'hero', characterId: h.characterId, name: h.name, classId: h.classId, level: h.level, look: h.look, maxHp: h.stats.hp, maxMana: h.stats.mana, speed: r2(moveSpeed(h.stats)), online: h.online, ward: h.shield ? r3(h.shieldUntil) : 0, st: this.statusList(h) };
  }
  foeView(f) {
    return { id: f.id, kind: 'foe', ...(f.mirrorOf && { mirrorOf: f.mirrorOf }), ...(f.singer && { singer: true }), enemyId: f.enemyId, level: f.level, crowned: f.crowned, boss: f.boss,
      ...(f.def.traits && { traits:f.def.traits, rareName:f.def.name, berserk:!!f.berserk }),
      ...(f.miniboss && { miniboss:f.miniboss, wake:f.inertUntil, miniRageAt:f.miniRageAt }),
      ...(f.rageAt && { rageAt: f.rageAt }), ...(f.pressure && { pressure: f.pressure, wake: f.inertUntil }), maxHp: f.maxHp, hp: Math.ceil(f.hp), x: r2(f.x), z: r2(f.z), yaw: r2(f.yaw), radius: f.radius, st: this.statusList(f) };
  }
}

Object.assign(Fight.prototype, bound, stairPuzzle, trials, terrain, raid, discoveries, way, ways, heroes, skills, statuses, unseen, enemies, missiles, necromancy);
