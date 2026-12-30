import { BODY, BOULDER, ENEMIES, GUARDS, GUARD_RADIUS, GUARD_TIME, PARRY, PVP, RESPAWN_TIME, SKILLS, SPAN, evasion, mitigation, propertyRate } from '@ascension/shared';
import { Fight } from './fight.js';
import { allDamage } from './cardDamage.js';
import { cardDefense, incoming } from './cardSupport.js';
import { dist, r2 } from './measure.js';

// Each side runs the existing combat engine with its own allies and hostile
// targets. This also isolates auras, chain attacks, summons and auto-targeting.
// Damage goes back to the one authoritative hero, including shields and oaths.
const humanoid = { property: 'neutral', propertyLevel: 1, size: 'medium', race: 'human' };
const mirrored = new Set(['slow', 'weaken', 'stun', 'frozen', 'frightened', 'rooted']);
function target(h) {
  return {
    player: h, id: h.id, def: humanoid, radius: BODY, boss: false, statuses: new Map(), tired: {},
    brokenUntil: 0, poise: 0, poiseMax: 1, bittenAt: -9,
    get x() { return h.x; }, get z() { return h.z; }, get yaw() { return h.yaw; },
    get hp() { return h.hp; }, get maxHp() { return h.stats.hp; },
    get evasion() { return evasion(h.attrs, h.statuses.get('windWalker')?.value); }, get dead() { return h.down || h.gone; },
  };
}

function guardian(g) {
  return { ...g, enemyId: 'golem', def: ENEMIES.golem, radius: 1.3, boss: true,
    z: 0, yaw: -Math.sign(g.x) * Math.PI / 2, hp: 1, maxHp: 1, evasion: 0, level: 1,
    statuses: new Map(), tired: {}, poise: 0, poiseMax: 1, brokenUntil: 0, inertUntil: 0, bittenAt: -9 };
}

class ArenaSide extends Fight {
  constructor(source, match) {
    super({ heroes: [source], floorId: PVP[match.mode].floor, difficultyId: 'normal', seed: match.seed++ });
    this.match = match;
    this.now = match.now;
    this.setStage('wave');
    if (match.guards.length) this.ground = SPAN;
  }

  // Several engines share the same client scene, so effects need a common ID space.
  get nextId() { return this.match?.nextId ?? 10; }
  set nextId(n) { if (this.match) this.match.nextId = n; }
  emit(k, data) {
    if (!this.match || k === 'stage') return;
    this.match.events.push({ k, ...data });
  }
  checkLost() {} // A team wipe starts respawns, never an end-of-floor result.
  addPoise() {} // Players have dodge and parry instead of a dungeon Break meter.
  tickFoe(f) { if (!f.dead) this.tickStatuses(f); }
  raiseFormation() { return [{ id: 0, enemyId: this.floor.minions[0] }]; }

  // Control effects use the same immunity window as the hero side of PvE.
  // Damage over time and combo marks stay on the attacker's target.
  takeEffect(f, id) {
    const h = f.player;
    if (!h || h.down || !mirrored.has(id) || this.sleeping(f)) return;
    const st = f.statuses.get(id);
    const status = id === 'frozen' ? 'stun' : id === 'rooted' ? 'slow' : id;
    const origin = st.h ?? f;
    h.side.inflict(h, { id: status, value: id === 'rooted' ? .7 : st.value,
      time: Math.min(st.until - this.now, ['stun', 'frightened'].includes(status) ? 1.25 : 5) },
      { id: origin.id, level: origin.level ?? 1, x: origin.x, z: origin.z, atk: 0 });
  }
  tellStatus(u, id, st) {
    if (u.player && mirrored.has(id)) return;
    super.tellStatus(u, id, st);
  }
  cleanse(h) {
    let removed = super.cleanse(h);
    for (const side of this.match.sides.values()) {
      const f = side.foes.find(o => o.player === h);
      if (f) removed += super.cleanse(f);
    }
    return removed;
  }

  sleeping(f) {
    if (!f.player) return !this.match.active || f.dead;
    return f.dead || this.now < f.player.mercyUntil;
  }
  defended(f, by) {
    const h = f.player;
    if (this.sleeping(f)) return true;
    if (!h) return dist(f, by) > GUARD_RADIUS;
    const side = h.side;
    if (side.safeAt(h, this.now)) {
      side.nearMiss(h, this.now);
      return true;
    }
    if (h.parryUntil > this.now && this.now >= h.parryUntil - (h.bound.parry?.window ?? PARRY.window)) {
      if (h.arenaParry !== h.parryUntil) {
        h.arenaParry = h.parryUntil;
        side.reward(h, 'parry', false);
        side.freeAfterParry(h, this.now);
        side.emit('parried', { id: h.id, by: by.id, perfect: false, ms: null });
      }
      return true;
    }
    return false;
  }
  strike(h, foes, job, share) {
    if (h.gone || h.down) return;
    super.strike(h, foes.filter(f => !this.defended(f, h)), job, share);
  }
  wound(f, h, amount, options) {
    const { final, ignore = 0, ...info } = options;
    if (!h || h.gone || f.dead || this.sleeping(f) || this.match.result || (f.player ?? f).team === h.team) return 0;
    const victim = f.player;
    if (!victim) {
      if (dist(h, f) > GUARD_RADIUS) return 0;
      const rate = propertyRate(f.def, info.e);
      const n = Math.min(f.hp, Math.max(1, Math.round(amount * (final ? 1 : allDamage(this, h, f) * rate / 100))));
      f.hp -= n;
      h.tally.damage += n;
      h.score.siege += n;
      this.emit('dmg', { ...info, id: f.id, by: h.id, n, rate });
      if (f.hp <= 0) {
        f.dead = true;
        this.emit('die', { id: f.id });
        this.match.finish(h.team, 'destroyed');
      }
      return n;
    }
    const side = victim.side;
    if (!info.dot && this.defended(f, h)) return 0;
    const aegis = victim.statuses.get('aegis');
    if (aegis && !info.dot) {
      side.block(victim, aegis, h);
      return 0;
    }
    const kind = SKILLS[info.s]?.kind;
    const type = kind === 'shot' ? 'projectile' : ['field', 'zone', 'nova'].includes(kind) ? 'area' : 'melee';
    // Tower abilities are tuned against much larger monster HP pools.
    const armor = cardDefense(side, victim) * (1 - ignore);
    const defense = (1 - mitigation(armor, h.level)) * (1 - side.value(victim, 'guard'));
    const tank = victim.classId === 'warrior' && victim.hp < victim.stats.hp / 2 ? .8 : 1;
    const raw = final ? amount : amount * .32 * allDamage(this, h, f) * defense * tank * incoming(side, victim, h, type);
    const n = Math.max(1, Math.round(raw * (info.dot ? 1 : side.takeStand(victim))));
    h.tally.damage += Math.min(victim.hp + victim.shield, n);
    side.reveal(victim);
    if (!final) this.threadHeal(f, h, n);
    side.damage(victim, n, h, type, info);
    return n;
  }

  damage(h, n, by, type, info) {
    const hit = this.keepOath(h, n, by.id, info.dot);
    const interrupt = h.casting && !info.dot && hit > h.shield;
    this.lose(h, hit, by.id, { ...info, deadly: true, type });
    if (interrupt) {
      const cast = this.cancelCast(h, this.now);
      if (cast) this.tellCancel(h, cast, true);
    }
    if (h.hp >= 1) return;
    if (h.graceLeft) {
      h.graceLeft = false;
      h.hp = h.stats.hp * .1;
      h.mercyUntil = this.now + 1.5;
      this.emit('grace', { id: h.id });
    } else this.fall(h);
  }
  lose(h, amount, by, info) {
    if (info?.deadly && amount >= h.hp + h.shield) h.killer = by;
    super.lose(h, amount, by, info);
  }
  fall(h) {
    if (h.down) return;
    super.fall(h);
    this.match.down(h);
  }
  raise(h, options, helper) {
    super.raise(h, options, helper);
    h.respawn = null;
    h.killer = null;
  }
}

// No persistent rewards or penalties. Every hero has one life at a time,
// with a fresh spawn point on death and a brief shield broken by casting.
export class ArenaMatch {
  constructor(mode, seed) {
    this.mode = mode;
    this.seed = seed;
    this.now = 0;
    this.nextId = GUARDS.at(-1).id + 1;
    this.players = new Map();
    this.sides = new Map();
    this.guards = PVP[mode].teamSize ? GUARDS.map(guardian) : [];
    this.events = [];
    this.feed = [];
    this.active = mode === 'free';
    this.result = null;
  }

  add(source) {
    if (this.result || this.players.size >= PVP[this.mode].capacity || this.players.has(source.characterId)) return null;
    const all = [...this.players.values()];
    let id = 1;
    while (all.some(o => o.id === id)) id++;
    const team = this.guards.length
      ? [...this.guards].sort((a, b) => this.count(a.team) - this.count(b.team))[0].team
      : id;
    // Construct the new member with the same equipment, passives and card
    // state as a dungeon entrant, then put them in their side's simulation.
    const fresh = new ArenaSide(source, this);
    const h = fresh.heroes[0];
    const side = this.sides.get(team) ?? fresh;
    if (side !== fresh) side.heroes.push(h);
    this.sides.set(team, side);
    Object.assign(h, { id, team, side, score: { kills: 0, deaths: 0, siege: 0 }, respawn: null });
    this.players.set(h.characterId, h);
    this.place(h);
    this.syncTargets();
    this.balance();
    this.events.push({ k: 'spawn', unit: this.unit(h), at: this.now, wake: this.now });
    return h;
  }
  count(team) { return this.sides.get(team)?.heroes.length ?? 0; }
  balance() {
    if (!this.guards.length || this.result) return;
    if (this.sides.size === 2) {
      if (!this.active) {
        this.active = true;
        this.until = this.now + GUARD_TIME;
      }
      this.forfeitAt = null;
    } else if (this.active) this.forfeitAt ??= this.now + 15;
    // Raise both maxima proportionally as stronger attackers arrive.
    // Leaving never reduces a golem's HP, and joining cannot repair damage.
    const force = Math.max(...[...this.sides.values()].map(side => side.heroes.reduce((n, h) =>
      n + Math.max(h.entry.stats.atk, h.entry.stats.matk ?? 0), 0)), 1);
    for (const g of this.guards) {
      const max = Math.max(g.maxHp, Math.ceil(force * 100));
      if (g.maxHp === max) continue;
      g.hp = Math.ceil(g.hp / g.maxHp * max);
      g.maxHp = max;
    }
  }
  syncTargets() {
    for (const [team, side] of this.sides) {
      const opponents = [...this.players.values()].filter(h => h.team !== team && !h.down);
      side.foes = [...opponents.map(h => side.foes.find(f => f.player === h) ?? target(h)),
        ...this.guards.filter(g => g.team !== team && !g.dead)];
    }
  }
  place(h) {
    const others = [...this.players.values()].filter(o => o !== h && !o.down);
    const g = this.guards.find(o => o.team === h.team);
    const spots = g ? 16 : 12;
    const places = Array.from({ length: spots }, (_, i) => {
      const a = i / spots * Math.PI * 2;
      const x = g ? g.x + Math.cos(a) * 6 : Math.cos(a) * 8;
      const z = Math.sin(a) * (g ? 6 : 8);
      return { x, z, yaw: Math.atan2(-x, -z), distance: Math.min(30, ...others.map(o => Math.hypot(o.x - x, o.z - z))) };
    });
    const { x, z, yaw } = g && this.count(h.team) === 1 && h.score.deaths === 0
      ? places[g.x < 0 ? 0 : spots / 2] : places.sort((a, b) => b.distance - a.distance)[0];
    Object.assign(h, { x, z, yaw, trail: [], movedAt: this.now, extra: 0, slack: .5,
      safe: [], parryUntil: 0, mercyUntil: this.now + 2 });
  }
  remove(id) {
    const h = this.players.get(id);
    if (!h) return;
    h.side.forfeit(id);
    h.side.heroes = h.side.heroes.filter(o => o !== h);
    h.side.shots = h.side.shots.filter(s => s.h !== h);
    h.side.jars = h.side.jars.filter(f => f.h !== h);
    h.side.boundEffects = h.side.boundEffects.filter(e => e.h !== h);
    if (!h.side.heroes.length) this.sides.delete(h.team);
    this.players.delete(id);
    this.syncTargets();
    this.balance();
  }
  down(h) {
    const by = [...this.players.values(), ...this.guards].find(p => p.id === h.killer);
    if (by?.score && by.team !== h.team) by.score.kills++;
    h.score.deaths++;
    h.respawn = this.now + RESPAWN_TIME;
    this.feed.unshift({ by: by?.score ? by.name : by ? by.name + ' golem' : 'Arena', name: h.name, at: this.now });
    this.feed.length = Math.min(this.feed.length, 4);
  }
  input(id, m) {
    const h = this.players.get(id);
    if (!h?.online || h.down || this.result || ['regroup', 'puzzle', 'jump'].includes(m.t)) return;
    if (m.t === 'cast' && h.side.usable(h, m.skill)) h.mercyUntil = Math.min(h.mercyUntil, this.now);
    h.side.input(id, m);
  }

  // Boulder targets lock at launch. Moving away, parrying or dodging saves
  // the target, but another attacker can still be caught in the impact.
  defend(g) {
    const foes = [...this.players.values()].filter(h => h.team !== g.team && !h.down);
    if (g.boulder && this.now >= g.boulder.hit) {
      const { x, z } = g.boulder;
      for (const h of foes) {
        if (dist(h, g.boulder) <= BOULDER.radius && !h.side.defended({ player: h, dead: false }, g)) {
          h.side.damage(h, Math.round(h.stats.hp * .15), g, 'area', { school: 'earth' });
        }
      }
      g.boulder = null;
      g.throwAt = this.now + BOULDER.cooldown;
      this.events.push({ k: 'boulderHit', id: g.id, x, z });
    }
    const intruders = foes.filter(h => !h.down && dist(h, g) <= GUARD_RADIUS);
    if (g.slam && this.now >= g.slam) {
      for (const h of intruders) {
        if (!h.side.defended({ player: h, dead: false }, g)) h.side.damage(h, Math.round(h.stats.hp * .18), g, 'area', { school: 'earth' });
      }
      g.slam = null;
      g.next = this.now + 3;
      this.events.push({ k: 'slam', id: g.id });
    } else if (!g.slam && intruders.length && this.now >= (g.next ?? 0)) {
      g.slam = this.now + 1.35;
      g.yaw = Math.atan2(intruders[0].x - g.x, intruders[0].z - g.z);
    } else if (!g.slam && !g.boulder && this.now >= (g.throwAt ?? 0)) {
      const prey = foes.filter(h => !h.down && dist(h, g) <= BOULDER.range && dist(h, g) > GUARD_RADIUS)
        .sort((a, b) => dist(a, g) - dist(b, g))[0];
      if (!prey) return;
      g.yaw = Math.atan2(prey.x - g.x, prey.z - g.z);
      g.boulder = { x: prey.x, z: prey.z, hit: this.now + BOULDER.flight };
      this.events.push({ k: 'throwRock', id: g.id });
    }
  }
  step(now) {
    if (this.result || now <= this.now) return;
    this.now = now;
    for (const h of this.players.values()) if (h.down && now >= h.respawn) {
      h.side.raise(h, { hp: 1 });
      this.place(h);
      h.mana = h.stats.mana;
      h.charges = h.maxCharges;
      this.events.push({ k: 'go', list: [[h.id, h.x, h.z]] }, { k: 'ready', id: h.id, ready: {}, charges: h.charges });
    }
    this.syncTargets();
    for (const side of this.sides.values()) {
      side.step(now);
      if (this.result) return;
    }
    if (!this.guards.length || !this.active) return;
    for (const g of this.guards) this.defend(g);
    if (now >= this.until) {
      const [a, b] = this.guards;
      this.finish(a.hp === b.hp ? null : a.hp > b.hp ? a.team : b.team, 'time');
    } else if (this.forfeitAt && now >= this.forfeitAt) this.finish([...this.sides.keys()][0], 'forfeit');
  }
  finish(team, reason) {
    this.result = { team, reason };
  }

  unit(h) {
    return { ...h.side.heroView(h), x: h.x, z: h.z, yaw: h.yaw, team: h.team };
  }
  board() {
    return { mode: this.mode, active: this.active, until: this.until, forfeitAt: this.forfeitAt,
      result: this.result, feed: this.feed,
      guards: this.guards.map(g => ({ id: g.id, team: g.team, hp: Math.ceil(g.hp), maxHp: g.maxHp, slam: g.slam, boulder: g.boulder })),
      players: [...this.players.values()].map(h => ({ id: h.id, name: h.name, team: h.team, online: h.online,
        ...h.score, respawn: h.respawn, protection: h.mercyUntil })) };
  }
  rows() {
    return [...[...this.sides.values()].flatMap(side => side.snapshot().slice(0, side.heroes.length)),
      ...this.guards.map(g => [g.id, g.x, 0, r2(g.yaw), Math.ceil(g.hp), 0, 0, 0])];
  }
  view(id) {
    const own = this.players.get(id).side;
    const sides = [...this.sides.values()];
    const effects = sides.map(side => side.view(id));
    const guards = this.guards.map(g => ({ ...own.foeView(g), boss: false, guardian: true, team: g.team, name: g.name + ' golem' }));
    return { ...effects[sides.indexOf(own)], arena: this.board(), u: this.rows(),
      units: [...[...this.players.values()].map(h => this.unit(h)), ...guards],
      shots: effects.flatMap(o => o.shots), fields: effects.flatMap(o => o.fields), songs: effects.flatMap(o => o.songs) };
  }
}
