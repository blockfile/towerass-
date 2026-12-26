/** What enemies do: choosing a target and an attack, warning, striking, breaking and dying. Methods of Fight. */
import { ARENA_RADIUS, BREAK, GRACE, PATTERNS, clampToArena, forward, inShape, yawTo } from '@ascension/shared';
import { PAD, dist, lerp, r2, r3, tidyShape } from './measure.js';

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

export const enemies = {
  addPoise(foe, n) {
    if (foe.dead || foe.brokenUntil > this.now || !n) return;
    foe.poise += n;
    foe.poisedAt = this.now;
    if (foe.poise < foe.poiseMax) return;
    foe.poise = 0;
    foe.brokenUntil = this.now + (foe.boss ? BREAK.time : BREAK.time / 2);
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

  kill(foe) {
    foe.dead = true;
    foe.hp = 0;
    this.interrupt(foe);
    this.emit('die', { id: foe.id });
    if (foe.boss) return void this.finish(true);
    if (this.stage !== 'wave') return;
    this.killed += 1;
    if (this.foes.every((f) => f.dead)) this.takeBreath();
  },

  // ---------------------------------------------------------------- choosing

  tickFoe(foe, dt) {
    if (foe.dead) return;
    this.tickStatuses(foe);
    if (foe.dead || this.now < foe.inertUntil) return;
    if (this.now > foe.poisedAt + 3) foe.poise = Math.max(0, foe.poise - 2.5 * dt);
    if (foe.brokenUntil > this.now || foe.statuses.has('stun')) return;
    if (foe.motion) this.runMotion(foe);
    if (foe.plan) return void this.runPlan(foe, dt);

    const seen = this.seenBy(foe);
    const taunter = this.standing().find((h) => h.statuses.has('taunt'));
    if (taunter) foe.target = taunter;
    else if (!seen.includes(foe.target)) foe.target = this.pickTarget(foe, seen);
    const t = foe.target;
    if (!t) {
      foe.want = null;
      return;
    }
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
  },

  /** Only so many lesser enemies attack at once, so a lone hero can always answer them. */
  mayAttack(foe) {
    const busy = this.foes.filter((f) => f !== foe && !f.boss && !f.dead && (f.plan || f.want)).length;
    return busy < Math.ceil(this.standing().length / 2) + (this.stage === 'wave' && this.floorId > 10 ? 1 : 0);
  },

  /** Heroes an enemy can go for. A veil hides them, but a boss still finds them when nobody else is left. */
  seenBy(foe) {
    const all = this.standing();
    const seen = all.filter((h) => !h.statuses.has('veil'));
    return seen.length || !foe.boss ? seen : all;
  },
  pickTarget(foe, seen = this.seenBy(foe)) {
    const list = seen.map((h) => ({ h, weight: 1 / (2 + dist(foe, h)) }));
    return list.length ? this.rng.weighted(list).h : null;
  },

  choosePattern(foe, gap, near = false) {
    const d = gap - Math.max(0, foe.radius - 0.6);
    const pool = foe.wounded ? [...foe.def.patterns, ...foe.def.later, ...foe.def.later] : foe.def.patterns;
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
    if (PATTERNS[id].once) foe.called = true;
    foe.plan = { beats: beatsOf(id), beat: -1, queue: [], clear: this.now, gridYaw: yawTo(foe.x, foe.z, foe.target.x, foe.target.z) };
    this.runPlan(foe, 0);
  },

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
  },

  rest(foe) {
    foe.plan = null;
    foe.target = null;
    const base = foe.boss ? lerp(1.3, 0.55, (this.floorId - 1) / 99) * (foe.wounded ? 0.75 : 1) : 1.7;
    foe.restUntil = this.now + base * this.rng.range(0.6, 1.4) * (1 + this.value(foe, 'slow'));
  },

  /** Put a blow's warning on the ground. */
  warn(foe, step) {
    const { rng } = this;
    const targets = this.seenBy(foe);
    if (!targets.length) return void this.rest(foe);
    const main = targets.includes(foe.target) || foe.target?.statuses.has('taunt') ? foe.target : rng.pick(targets);
    const t0 = this.now;
    const flash = t0 + Math.max(0.12 + this.late, rng.range(...step.hold));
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
      const all = this.standing();
      for (let i = 0; i < step.shape.count; i++) {
        const near = all[i % all.length];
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
  },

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
  },

  blowView(b) {
    return {
      id: b.id, by: b.foe.id, s: b.shape && tidyShape(b.shape), t0: r3(b.t0), flash: r3(b.flash), hit: r3(b.hit), clip: b.step.clip ?? null,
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
        if (inShape(b.shape, p.x, p.z, PAD)) this.hurt(h, b.step.dmg, b.foe, b.hit, b.step.inflict);
        if (this.result) return;
      }
    }
  },

  release(b) {
    const { step, foe } = b;
    if (step.shots) this.fire(foe, b, step);
    if (step.wave) {
      const from = b.shape ?? foe;
      // Whoever dodged the slam has also cleared the ring it sends out.
      const r0 = (b.shape?.r ?? 1) * 0.6;
      const reach = ARENA_RADIUS + Math.hypot(from.x, from.z);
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
