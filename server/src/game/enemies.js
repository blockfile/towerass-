import { finishRage } from './rage.js';
import { onBreak } from './cardDamage.js';
/** What enemies do: choosing a target and an attack, warning, striking, breaking and dying. Methods of Fight. */
import { BREAK, EFFECT, ENDGAME_FLOOR, GRACE, PATTERNS, forward, inShape, yawTo } from '@ascension/shared';
import { PAD, dist, lerp, r2, r3, tidyShape, localTarget } from './measure.js';
import { tickRare } from './rare.js';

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

/** What a silenced enemy cannot do, and what a rooted one cannot. */
const casts = (id) => PATTERNS[id].steps.some((s) => s.shots || s.summon || s.sky || s.clip === 'cast' || s.clip === 'castBig');
const travels = (id) => PATTERNS[id].steps.some((s) => s.move);

// Flight and wave profiles change the timing and space to dodge, never the
// reaction window or a hero's elemental matchup against this monster.
const pace = {
  neutral: [1, 1], fire: [1.05, 1.05], water: [.9, 1.18], earth: [.83, 1.28],
  wind: [1.22, .8], holy: [1.1, .9], poison: [.8, 1.24], ice: [1.14, .85],
  undead: [.95, 1.08], shadow: [1.12, .94], ghost: [1.04, .87],
};

function attune(step, property) {
  const [speed, width] = pace[property];
  if (step.shots) {
    const s = step.shots;
    return { ...step, shots: { ...s, speed: s.speed * speed, r: s.r * width } };
  }
  if (step.wave) {
    const w = step.wave;
    return { ...step, wave: { ...w, speed: w.speed * speed, width: w.width * width } };
  }
  return step;
}

export const enemies = {
  addPoise(foe, n, by) {
    if (foe.dead || this.sleeping(foe) || foe.brokenUntil > this.now || !n) return;
    foe.poise += n * (foe.statuses.has('shocked') ? EFFECT.shocked : 1);
    foe.poisedAt = this.now;
    if (foe.poise < foe.poiseMax) return;
    foe.poise = 0;
    const share = foe.boss ? 1 : this.patience(foe, 'broken') / 2;
    if (!share) return;
    foe.brokenUntil = this.now + BREAK.time * share;
    onBreak(this, foe, by);
    if (!foe.boss) this.tire(foe, 'broken', foe.brokenUntil);
    this.interrupt(foe);
    this.emit('broken', { id: foe.id, until: r3(foe.brokenUntil) });
  },

  /** Stop whatever the foe was doing and take back its warnings. */
  interrupt(foe) {
    const ids = this.blows.filter((b) => b.foe === foe && !b.released).map((b) => b.id);
    this.blows = this.blows.filter((b) => b.foe !== foe || b.released);
    foe.plan = null;
    foe.want = null;
    foe.motion = null;
    if (ids.length) this.emit('cancel', { ids });
  },

  /**
   * Give up what is still being held back, if `which` says so of the running pattern. A blow that has flashed is
   * committed: it lands as the ground says, and nothing follows it.
   */
  callOff(foe, which = () => true) {
    foe.want = null;
    const { plan } = foe;
    if (!plan || !which(foe.last)) return;
    const held = this.blows.filter((b) => b.foe === foe && !b.released && this.now < b.flash);
    if (!held.length && !plan.queue.length && plan.beat >= plan.beats.length - 1) return;
    const committed = this.blows.some((b) => b.foe === foe && !b.released && this.now >= b.flash);
    if (!committed) {
      this.interrupt(foe);
      foe.restUntil = Math.max(foe.restUntil, this.now + 0.4);
      return;
    }
    this.blows = this.blows.filter((b) => !held.includes(b));
    Object.assign(plan, { queue: [], beat: plan.beats.length, clear: Math.max(...this.blows.filter((b) => b.foe === foe).map((b) => b.hit)) + 0.08 });
    if (held.length) this.emit('cancel', { ids: held.map((b) => b.id) });
  },
  /** Whether an enemy can use this pattern now. */
  able(foe, id) {
    return !(foe.statuses.has('silenced') && casts(id)) && !(foe.statuses.has('rooted') && travels(id));
  },

  kill(foe) {
    if (foe.dead || this.result) return;
    // Only native enemies from rooms and roaming packs get a roll. Summons never do, even if killed in a wave.
    if (foe.cardEligible) {
      // A starred leader can share its species with an escort in the same pack.
      const leader = foe.home?.rare && foe.home.foeId === foe.id;
      this.defeated.push(leader ? { enemyId: foe.enemyId, rareLeader: true } : foe.enemyId);
      foe.cardEligible = false;
    }
    foe.dead = true;
    if (this.lab) this.endDiscovery(foe);
    foe.hp = 0;
    this.interrupt(foe);
    this.emit('die', { id: foe.id });
    if (foe.boss) return void this.finish(true);
    this.rememberFallen(foe);
    if (this.stage !== 'wave') return;
    this.killed += 1;
    if (this.atlas) {
      if (foe.home?.lane != null) {
        this.atlas.slain++;
        this.atlas.nextView = 0;
      }
      return;
    }
    if (this.trial) this.trialKill(foe);
    else if (this.foes.every((f) => f.dead)) this.takeBreath();
  },

  // ---------------------------------------------------------------- choosing

  tickFoe(foe, dt) {
    if (foe.dead) return;
    if (foe.rageAt && !foe.enraged && this.now >= foe.rageAt) finishRage(this, foe);
    this.tickStatuses(foe);
    if (foe.dead || foe.singer || this.now < foe.inertUntil || this.now < foe.rageAt) return;
    if (foe.def.traits) tickRare(this, foe);
    if (this.now > foe.poisedAt + 3) foe.poise = Math.max(0, foe.poise - 2.5 * dt);
    if (foe.brokenUntil > this.now || this.held(foe)) return;
    if (foe.motion) this.runMotion(foe);
    // A displacement or chain of leaps must not strand a patrol on a
    // neighbouring road. Returning preserves damage and the current phase.
    if (foe.home && dist(foe.home, foe) > (foe.home.shooter != null ? 33 : 21)) {
      this.interrupt(foe);
      foe.x = foe.home.x;
      foe.z = foe.home.z;
      foe.restUntil = this.now + 1;
      this.emit('blink', { id:foe.id, x:r2(foe.x), z:r2(foe.z), yaw:r2(foe.yaw) });
      return;
    }
    if (foe.plan) return void this.runPlan(foe, dt);
    if (this.now < foe.restUntil) foe.restUntil += this.drag(foe) * dt;
    const afraid = foe.statuses.has('frightened');
    if (afraid && !foe.boss) return this.flee(foe, dt);

    if (this.trial && this.trialMove(foe, dt)) return;
    const marks = this.marks(foe);
    const taunter = this.standing().find(h => h.statuses.has('taunt') && (!foe.home || marks.includes(h)));
    if (taunter) foe.target = taunter;
    else if (!marks.includes(foe.target)) foe.target = foe.hunt ?? this.pickTarget(foe, marks);
    const t = foe.target;
    if (!t) {
      if (foe.home && dist(foe, foe.home) > 1) this.walk(foe, foe.home, 1, foe.speed, dt);
      foe.want = null;
      return;
    }
    const gap = dist(foe, t);
    const speed = foe.speed * this.footing(foe);
    const face = () => this.turn(foe, yawTo(foe.x, foe.z, t.x, t.z), (foe.boss ? 5 : 6) * this.agility(foe) * dt);
    if (t !== foe.hunt) face();

    if (this.now >= foe.restUntil && !foe.want && (foe.boss || this.mayAttack(foe))) foe.want = this.wish(foe, gap);
    if (this.now >= foe.restUntil && foe.want) {
      if (t === foe.hunt) face();
      const p = PATTERNS[foe.want.id];
      const reach = p.max + Math.max(0, foe.radius - 0.6);
      if (gap <= reach * 0.85 || this.now - foe.want.since > 1.6) {
        if (gap <= reach + 1.5) return void this.begin(foe, foe.want.id);
        foe.want = this.wish(foe, gap, true);
      }
      if (afraid) this.flee(foe, dt);
      else this.walk(foe, t, Math.max(foe.radius + 0.9, p.max * 0.6), speed * (foe.boss ? 1.15 : 1), dt);
    } else if (afraid) this.flee(foe, dt);
    else if (t === foe.hunt) this.search(foe, speed, dt);
    else this.walk(foe, t, foe.boss ? foe.radius + 1.6 : 3.4, speed * 0.55, dt, true);
  },
  /** Away from the nearest hero it sees, or from where it lost them, and along the wall where there is no further away. */
  flee(foe, dt) {
    const from = this.marks(foe).reduce((a, b) => (a && dist(a, foe) <= dist(b, foe) ? a : b), null);
    if (!from) return;
    const gap = dist(from, foe) || 1;
    let [vx, vz] = [(foe.x - from.x) / gap, (foe.z - from.z) / gap];
    const center = foe.home ?? this.ground;
    const x = foe.x - center.x, z = foe.z - center.z;
    const out = Math.hypot(x, z);
    if (out > (foe.home?.r ?? this.ground.reach) - 2 && (vx * x + vz * z) / out > 0.3) {
      const [tx, tz] = [z / out, -x / out];
      const way = Math.abs(vx * tx + vz * tz) > 0.15 ? Math.sign(vx * tx + vz * tz) : foe.side;
      [vx, vz] = [tx * way, tz * way];
    }
    // A boss backs away and keeps its eyes on them.
    if (!foe.boss) this.turn(foe, Math.atan2(vx, vz), 9 * this.agility(foe) * dt);
    this.go(foe, vx, vz, foe.speed * this.footing(foe) * (foe.boss ? 0.7 : 1.1), dt);
  },

  /** Only so many lesser enemies attack at once, so a lone hero can always answer them. */
  mayAttack(foe) {
    const busy = this.foes.filter(f => f !== foe && !f.boss && !f.dead && (!foe.home || f.home === foe.home) && (f.plan || f.want)).length;
    const party = this.standing();
    const nearby = foe.home ? party.filter(h => localTarget(foe,h)) : party;
    return busy < Math.ceil(nearby.length / 2) + (this.stage === 'wave' && this.floorId > 10 ? 1 : 0);
  },

  /** One of the heroes it sees, the near ones more often. */
  pickTarget(foe, seen = this.seenHeroes()) {
    const list = seen.map((h) => ({ h, weight: 1 / (2 + dist(foe, h)) }));
    return list.length ? this.rng.weighted(list).h : null;
  },

  /** The attack an enemy would like to make next, or null if it can make none. */
  wish(foe, gap, near) {
    const id = this.choosePattern(foe, gap, near);
    return id && { id, since: this.now };
  },
  choosePattern(foe, gap, near = false) {
    if (foe.enraged && !foe.untilUltimate && this.able(foe, foe.def.ultimate)) return foe.def.ultimate;
    // Count launched sequences, not choices. A retarget or approach must not
    // consume the opener. Keep the raid's own phase-specific pool between them.
    if (foe.boss && foe.def.signatures && !foe.untilSignature) {
      const id = foe.def.signatures[+foe.wounded];
      if (this.able(foe, id)) return id;
    }
    const d = gap - Math.max(0, foe.radius - 0.6);
    const all = foe.wounded ? [...foe.def.patterns, ...foe.def.later, ...foe.def.later] : foe.def.patterns;
    const can = all.filter((id) => this.able(foe, id));
    // A lesser enemy that knows nothing else waits. A boss does it all the same: its attacks never stop.
    if (!can.length && !foe.boss) return null;
    const pool = can.some((id) => !(PATTERNS[id].once && foe.called)) ? can : all;
    const options = pool.filter((id) => !(PATTERNS[id].once && foe.called)).map((id) => {
      const p = PATTERNS[id];
      const fits = d >= p.min && d <= p.max;
      return { id, weight: d < p.min - 0.5 ? 0.02 : (fits ? 3 : near ? 0.01 : 1) * (id === foe.last ? 0.25 : 1) };
    });
    return this.rng.weighted(options).id;
  },

  turn(foe, yaw, most) {
    let d = (yaw - foe.yaw) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    foe.yaw += Math.max(-most, Math.min(most, d));
  },

  walk(foe, t, keep, speed, dt, circle = false) {
    const gap = dist(foe, t);
    let vx = 0;
    let vz = 0;
    if (gap > keep + 0.15) [vx, vz] = [(t.x - foe.x) / gap, (t.z - foe.z) / gap];
    else if (circle && gap > 0.1) [vx, vz] = [((t.z - foe.z) / gap) * foe.side * 0.6, (-(t.x - foe.x) / gap) * foe.side * 0.6];
    this.go(foe, vx, vz, speed, dt);
  },
  /** One step, keeping clear of the other enemies and inside the arena. */
  go(foe, vx, vz, speed, dt) {
    for (const o of this.foes) {
      if (o === foe || o.dead) continue;
      const d = dist(foe, o);
      const room = foe.radius + o.radius + 0.5;
      if (d < room && d > 0.01) {
        vx += ((foe.x - o.x) / d) * (1 - d / room) * 1.6;
        vz += ((foe.z - o.z) / d) * (1 - d / room) * 1.6;
      }
    }
    [foe.x, foe.z] = this.ground.place(foe.x + vx * speed * dt, foe.z + vz * speed * dt, Math.min(1.2, foe.radius));
  },

  runMotion(foe) {
    const { x0, z0, x1, z1, a, b } = foe.motion;
    const k = Math.min(1, Math.max(0, (this.now - a) / (b - a)));
    foe.x = lerp(x0, x1, k);
    foe.z = lerp(z0, z1, k);
    if (k >= 1) foe.motion = null;
  },

  // ---------------------------------------------------------------- attacks

  begin(foe, id) {
    foe.want = null;
    foe.last = id;
    if (foe.enraged) {
      if (id === foe.def.ultimate) foe.untilUltimate = 5;
      else if (foe.untilUltimate) foe.untilUltimate--;
    }
    if (foe.boss && foe.def.signatures) {
      if (foe.def.signatures.includes(id)) foe.untilSignature = 2;
      else if (foe.untilSignature) foe.untilSignature--;
    }
    if (PATTERNS[id].once) foe.called = true;
    foe.plan = { beats: beatsOf(id), inflict: foe.def.ailments?.[id], beat: -1, queue: [], clear: this.now, gridYaw: yawTo(foe.x, foe.z, foe.target.x, foe.target.z) };
    this.runPlan(foe, 0);
  },

  runPlan(foe, dt) {
    const { plan } = foe;
    // Long volleys may span the end of a veil. Clear the search indicator
    // without moving the origin of any strike already shown.
    if (foe.hunt && this.seenHeroes().length) foe.hunt = null;
    if (!plan.queue.length && this.now >= plan.clear) {
      plan.beat += 1;
      if (plan.beat >= plan.beats.length) return void this.rest(foe);
      plan.anchor = null;
      const base = this.now;
      plan.queue = plan.beats[plan.beat].map((step) => ({ step, t0: base + (step.after ?? 0) }));
    }
    while (plan.queue.length && plan.queue[0].t0 <= this.now) {
      // The cached steps are shared between floors. Only this boss's version carries its signature.
      const { step } = plan.queue.shift();
      this.warn(foe, plan.inflict ? { ...step, inflict: plan.inflict } : step);
      if (foe.plan !== plan) return;
    }
    // Keep facing the target, or where it vanished, until the flash commits the blow.
    const live = this.blows.find((b) => b.foe === foe && b.track && !b.locked);
    if (live) {
      live.target = this.heed(foe, live.target);
      const t = this.where(live.target);
      if (!foe.statuses.has('blinded')) this.turn(foe, yawTo(foe.x, foe.z, t.x, t.z), 6.5 * this.agility(foe) * dt);
    }
    for (const b of this.blows) if (b.foe === foe && !b.locked) this.follow(b);
  },

  rest(foe) {
    this.lookAbout(foe);
    foe.plan = null;
    foe.target = null;
    // A final push on high floors. Keep the full warning and reaction window.
    const pressing = this.floorId >= ENDGAME_FLOOR && (foe.enraged || foe.hp <= foe.maxHp / 4);
    const recovery = pressing ? 0.5 : foe.wounded ? 0.75 : 1;
    const base = foe.boss ? lerp(1.3, 0.55, (this.floorId - 1) / 99) * recovery : 1.7;
    foe.restUntil = this.now + base * this.rng.range(0.6, 1.4) * (1 + this.value(foe, 'slow')) / (foe.tempo ?? 1);
  },

  /** Put a blow's warning on the ground. */
  warn(foe, step) {
    const { rng } = this;
    if (foe.boss || foe.miniboss) step = attune(step, foe.def.property);
    const targets = this.marks(foe);
    if (!targets.length) return void this.rest(foe);
    const main = targets.includes(foe.target) || (!foe.home && foe.target?.statuses?.has('taunt')) ? foe.target : rng.pick(targets);
    const t0 = this.now;
    const flash = t0 + Math.max(0.12 + this.late, rng.range(...step.hold) / (foe.tempo ?? 1));
    const hit = flash + foe.lead;
    foe.plan.clear = Math.max(foe.plan.clear, hit + 0.08);
    // Whoever sees nothing strikes where they believe someone is. The ground still says where it will land.
    const blind = foe.statuses.has('blinded');
    const track = !!step.track && !blind;
    if (blind) foe.plan.astray ??= rng.range(...EFFECT.blinded.turn[+foe.boss]) * (rng.chance(0.5) ? 1 : -1);
    const astray = blind ? foe.plan.astray : 0;

    if (step.move === 'blink') {
      const [fx, fz] = forward((main.yaw ?? foe.yaw) + rng.range(-0.7, 0.7));
      const back = foe.radius + 1.5;
      [foe.x, foe.z] = this.ground.place(main.x - fx * back, main.z - fz * back);
      foe.yaw = yawTo(foe.x, foe.z, main.x, main.z);
      this.emit('blink', { id: foe.id, x: r2(foe.x), z: r2(foe.z), yaw: r2(foe.yaw) });
    }
    const add = (shape, more) => {
      const b = { id: this.nextId++, foe, move: foe.last, step, shape, target: main, t0, flash, hit, parry: !!step.parry, track, locked: false, parried: false, released: false, answered: new Set(), flinched: new Set(), ...more };
      this.blows.push(b);
      if (!b.track && !shape) b.locked = true;
      this.emit('warn', this.blowView(b));
    };
    const turn = step.turn ?? 0;
    if (!step.shape) {
      if (blind) foe.yaw = yawTo(foe.x, foe.z, main.x, main.z) + astray;
      return void add(null, { locked: !track, ...(step.shots && !track && { aim: foe.yaw + turn }) });
    }
    // Capture the aim once per beat so a staggered sweep cannot stack all
    // its tines by following a running player. Hail reacquires on each drop.
    if (step.fixed && !track) {
      foe.plan.anchor ??= { x: main.x, z: main.z, yaw: yawTo(foe.x, foe.z, main.x, main.z) + astray };
      foe.yaw = foe.plan.anchor.yaw;
    }
    if (step.from === 'prey' || step.from === 'petal') {
      const anchor = foe.plan.anchor;
      const centre = step.from === 'prey' ? main : anchor;
      const [fx, fz] = forward(anchor.yaw + turn);
      const off = step.offset ?? 0;
      const [x, z] = this.ground.place(centre.x + fx * off + (blind ? astray * 3 : 0), centre.z + fz * off);
      return void add({ ...step.shape, x, z }, { locked: true });
    }
    if (step.shape.k === 'safe') {
      const spots = [];
      const all = this.standing();
      for (let i = 0; i < step.shape.count; i++) {
        const near = all[i % all.length];
        const a = rng.range(0, Math.PI * 2);
        const [x, z] = this.ground.place(near.x + Math.sin(a) * rng.range(3, 6), near.z + Math.cos(a) * rng.range(3, 6), 2);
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
      const center = foe.home ?? this.ground;
      const d = Math.sqrt(rng.next()) * ((foe.home?.r ?? this.ground.reach) - 1);
      return void add({ ...step.shape, x: center.x + Math.sin(a) * d, z: center.z + Math.cos(a) * d }, { locked: true });
    }
    if (step.from === 'target') {
      // Thrown at everyone, unless the enemy has to carry the blow there itself.
      for (const h of step.move ? [main] : targets) {
        const off = blind ? rng.range(...EFFECT.blinded.off[+foe.boss]) : 0;
        const a = off && rng.range(0, Math.PI * 2);
        const [x, z] = off ? this.ground.place(h.x + Math.sin(a) * off, h.z + Math.cos(a) * off) : [h.x, h.z];
        const shape = { ...(step.move ? grown(step.shape, foe.radius) : step.shape), x, z };
        const go = step.move === 'leap' ? [x, z, flash, hit] : null;
        if (go) foe.motion = { x0: foe.x, z0: foe.z, x1: x, z1: z, a: flash, b: hit };
        add(shape, { locked: true, go });
      }
      return;
    }
    const yaw = foe.plan.anchor?.yaw ?? ((step.track ? foe.yaw : yawTo(foe.x, foe.z, main.x, main.z)) + astray);
    if (blind || (!step.track && !turn)) foe.yaw = yaw;
    // A charge gets its way at the flash, also when it was aimed blindly.
    add({ ...grown(step.shape, foe.radius), x: foe.x, z: foe.z, yaw: yaw + turn }, { turn, track: track || step.move === 'dash', locked: !track && step.move !== 'dash' });
  },

  /** Keep a tracking blow attached to its attacker, and fix it in place at the flash. */
  follow(b) {
    const { foe, shape } = b;
    if (shape) Object.assign(shape, { x: foe.x, z: foe.z, yaw: foe.yaw + (b.turn ?? 0) });
    if (this.now < b.flash) return;
    b.locked = true;
    if (!shape) {
      if (b.step.shots) {
        b.aim = foe.yaw + (b.step.turn ?? 0);
        if (foe.boss || foe.miniboss) this.emit('lock', { id: b.id, aim: r3(b.aim) });
      }
      return;
    }
    if (b.step.move === 'dash') {
      const [fx, fz] = forward(shape.yaw);
      // Limit the actual strike and the displayed charge to the same wall.
      if (foe.home) shape.len = Math.min(shape.len, this.ground.edge(foe.x, foe.z, fx, fz));
      if (foe.miniboss) {
        const { x, z, r } = foe.miniboss;
        const dx = foe.x - x, dz = foe.z - z, along = dx * fx + dz * fz;
        const limit = Math.sqrt(Math.max(0, (r - foe.radius) ** 2 - (dx * fz - dz * fx) ** 2)) - along;
        shape.len = Math.min(shape.len, Math.max(0, limit));
      }
      const [x1, z1] = this.ground.place(foe.x + fx * shape.len, foe.z + fz * shape.len, Math.min(1.2, foe.radius));
      foe.motion = { x0: foe.x, z0: foe.z, x1, z1, a: b.hit - 0.1, b: b.hit + 0.08 };
      b.go = [x1, z1, foe.motion.a, foe.motion.b];
    }
    this.emit('lock', { id: b.id, s: tidyShape(shape), ...(b.go && { go: b.go.map(r3) }) });
  },

  blowView(b) {
    const named = b.foe.boss || b.foe.miniboss;
    return {
      id: b.id, by: b.foe.id, s: b.shape && tidyShape(b.shape), t0: r3(b.t0), flash: r3(b.flash), hit: r3(b.hit), clip: b.step.clip ?? null,
      ...(named && { move: b.move, school: b.foe.def.property, ...(b.step.shots && { volley: b.step.shots, ...(b.aim != null && { aim: r3(b.aim) }) }) }),
      ...(named && b.step.inflict && { ailment: b.step.inflict.id }),
      ...(b.parry && { parry: 1 }), ...(!b.locked && { track: 1 }), ...(b.turn && { turn: r2(b.turn) }), ...(b.go && { go: b.go.map(r3) }), ...(b.step.sky && { sky: 1 }),
    };
  },
  ringView(r) {
    return { k: 'ring', id: r.id, by: r.foe.id, x: r2(r.x), z: r2(r.z), r0: r2(r.r0), speed: r.speed, width: r.width, born: r3(r.born), until: r3(r.until) };
  },

  settleBlows() {
    if (!this.blows.length) return;
    for (const b of this.blows) {
      // What a blow sets off starts exactly when it lands; only the damage waits for late answers.
      if (!b.released && this.now >= b.hit) {
        b.released = true;
        if (!b.parried && !b.foe.dead) {
          this.release(b);
          this.biteBack(b.foe);
          if (this.result) return;
        }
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
        if (inShape(b.shape, p.x, p.z, PAD)) this.hurt(h, b.step.dmg, b.foe, b.hit, b.step.inflict, b.step.move ? 'charge' : b.parry || b.shape.k === 'cone' ? 'melee' : 'area');
        if (this.result) return;
      }
    }
  },

  /** A cursed enemy hurts itself with every attack. */
  biteBack(foe) {
    const curse = foe.statuses.get('cursed');
    if (!curse || this.now < foe.bittenAt + EFFECT.cursed) return;
    foe.bittenAt = this.now;
    this.wound(foe, curse.h, curse.value * (curse.attack ?? curse.h.stats.atk) * this.force(curse.h, foe), { dot: 'cursed', stat:'matk' });
  },

  release(b) {
    const { step, foe } = b;
    if (step.shots) this.fire(foe, b, step);
    if (step.wave) {
      const from = b.shape ?? foe;
      // Whoever dodged the slam has also cleared the ring it sends out.
      const r0 = (b.shape?.r ?? 1) * 0.6;
      const reach = step.wave.reach ?? (foe.home ? 24 : this.ground.reach + Math.hypot(from.x - this.ground.x, from.z - this.ground.z));
      const ring = { id: this.nextId++, foe, x: from.x, z: from.z, r0, speed: step.wave.speed, width: step.wave.width, born: b.hit, until: b.hit + (reach - r0) / step.wave.speed, dmg: step.wave.dmg, inflict: step.inflict, done: new Set(b.answered) };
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
  },
};
