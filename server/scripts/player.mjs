/**
 * A modelled player for tests and balancing. It sees what a person sees, and answers with a person's limits:
 *   reaction  mean seconds from flash to press;  spread: standard deviation
 *   lapse     chance of not answering a blow at all
 *   nerves    chance per second of pressing too early while a warning is held
 *   greed     chance of finishing an attack instead of stepping out of a warning
 *   craft     chance of choosing the best skill at a moment instead of any that is worth something
 *   twist     a bard who lets two songs overlap on purpose
 *   combos    knows what effects do to skills and uses it; balance.mjs --combos=well
 * What the best skill is, tactics.mjs decides.
 */
import { ARENA_RADIUS, DODGE, forward, heroControlled, inShape, yawTo } from '@ascension/shared';
import { Tactics, carried } from './tactics.mjs';

export const PLAYERS = {
  beginner: { reaction: 0.36, spread: 0.07, lapse: 0.2, nerves: 0.12, greed: 0.5, craft: 0.5 },
  average: { reaction: 0.285, spread: 0.045, lapse: 0.09, nerves: 0.05, greed: 0.3, craft: 0.75 },
  skilled: { reaction: 0.245, spread: 0.032, lapse: 0.045, nerves: 0.02, greed: 0.15, craft: 0.92, twist: true },
  prodigy: { reaction: 0.2, spread: 0.022, lapse: 0.012, nerves: 0.004, greed: 0.05, craft: 1, twist: true },
};
/** Seconds a screen and mouse add to every reaction. */
const SCREEN = 0.025;
const RANGE = { warrior: 1.7, assassin: 1.5, mage: 7, necromancer: 7, cleric: 1.8, bard: 6, archer: 8 };

export class Player {
  constructor(fight, characterId, skill, rng) {
    Object.assign(this, { fight, characterId, skill, rng, plans: new Map(), nextAct: 0, dash: null, side: 1 });
    this.h = fight.hero(characterId);
    this.tactics = new Tactics(fight, this.h, skill);
    this.sent = 0;
  }
  gauss() {
    return Math.sqrt(-2 * Math.log(1 - this.rng.next())) * Math.cos(Math.PI * 2 * this.rng.next());
  }
  send(t, m = {}) {
    this.fight.input(this.characterId, { t, x: this.x, z: this.z, yaw: this.yaw, at: this.fight.now, ...m });
  }

  /** One tick, after fight.step(). */
  act(dt) {
    const { fight, h, skill, rng } = this;
    if (h.gone || fight.result) return;
    const now = fight.now;
    if (h.down || heroControlled(h.statuses)) {
      this.x = undefined;
      return;
    }
    if (this.x === undefined) Object.assign(this, { x: h.x, z: h.z, yaw: h.yaw });
    const prey = fight.nearestFoe(this.x, this.z);
    const ally = fight.heroes.find((o) => o.down && !o.gone && o !== h);
    if (prey) this.yaw = yawTo(this.x, this.z, prey.x, prey.z);

    // Badly hurt and unseen, they keep out of the way until the last moment.
    const low = prey && fight.hidden(h) && h.hp < h.stats.hp * 0.5 && h.statuses.get('veil').until - now > 0.4 && Math.hypot(prey.x - this.x, prey.z - this.z) < 7;

    // Decide once per blow how, and how fast, this player will answer it.
    let away = null;
    let soonest = Infinity;
    for (const b of fight.blows) {
      if (!b.shape || b.parried || b.answered.has(h.id) || now > b.hit) continue;
      if (!this.plans.has(b.id)) this.plans.set(b.id, { rt: Math.max(0.14, skill.reaction + SCREEN + this.gauss() * skill.spread), lapse: rng.chance(skill.lapse), notice: b.t0 + 0.2 + skill.reaction * 0.5, greedy: rng.chance(skill.greed) });
      const p = this.plans.get(b.id);
      if (!inShape(b.shape, this.x, this.z, 0.35)) continue;
      if (now < b.flash && p.lapse === false && rng.chance(skill.nerves * dt)) this.answer(b);
      else if (!p.lapse && now >= b.flash + p.rt && !p.done) {
        p.done = true;
        this.answer(b);
      } else if (now >= p.notice && !p.greedy && !p.lapse && b.shape.k !== 'cone' && b.hit < soonest) {
        soonest = b.hit;
        away = this.wayOut(b.shape);
      }
    }
    for (const r of fight.rings) {
      const d = Math.hypot(this.x - r.x, this.z - r.z);
      const eta = (d - r.r0) / r.speed + r.born - now;
      if (!this.plans.has(r.id)) this.plans.set(r.id, { lapse: rng.chance(skill.lapse), aim: 0.12 + this.gauss() * skill.spread * 1.5 });
      const p = this.plans.get(r.id);
      if (!p.lapse && !p.done && eta < p.aim && eta > -0.1) {
        p.done = true;
        this.roll([(r.x - this.x) / (d || 1), (r.z - this.z) / (d || 1)]);
      }
    }
    // Weave between shots: try every direction and take the one that stays clear the longest.
    const seen = fight.shots.filter((s) => {
      if (s.side !== 'foe' || Math.hypot(s.x - this.x, s.z - this.z) > 14) return false;
      if (!this.plans.has(s.id)) this.plans.set(s.id, { lapse: rng.chance(skill.lapse) });
      return !this.plans.get(s.id).lapse;
    });
    if (seen.length) {
      const walk = h.speed * (now < h.busyUntil ? 0.5 : 1);
      const clear = (dx, dz) => {
        for (let t = 0; t <= 0.6; t += 0.06) {
          const [x, z] = [this.x + dx * walk * t, this.z + dz * walk * t];
          if (fight.lab && fight.stage === 'wave') {
            const [px, pz] = fight.ground.place(x, z, 0.5);
            if (Math.hypot(px - x, pz - z) > 0.001) return t;
          } else if (Math.hypot(x, z) > ARENA_RADIUS - 0.5) return t;
          for (const s of seen) if (now + t >= s.born && Math.hypot(s.x + s.vx * (now + t - s.born) - x, s.z + s.vz * (now + t - s.born) - z) < s.r + 0.38) return t;
        }
        return 1;
      };
      const wish = away ?? [0, 0];
      const now0 = clear(...wish);
      if (now0 < 1) {
        let best = { t: now0, d: wish };
        for (let i = 0; i < 12; i++) {
          const d = [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)];
          const t = clear(...d);
          if (t > best.t + 0.01) best = { t, d };
        }
        away = best.d;
        if (best.t < 0.13) this.roll(away[0] || away[1] ? away : [1, 0]);
      }
    }

    // Move.
    const speed = h.speed * (now < h.busyUntil ? 0.5 : 1);
    let dir = away;
    if (this.dash && now < this.dash.until) {
      this.x += this.dash.x * dt;
      this.z += this.dash.z * dt;
    } else {
      if (!dir && ally && !fight.blows.some((b) => b.target === h)) {
        const d = Math.hypot(ally.x - this.x, ally.z - this.z);
        if (d > 1.4) dir = [(ally.x - this.x) / d, (ally.z - this.z) / d];
        else if (!h.reviving) this.send('revive', { target: ally.characterId, on: true });
      }
      if (!dir && low) dir = unit(this.x - prey.x || 0.01, this.z - prey.z);
      if (!dir && !h.reviving && fight.raidView?.markers.length) dir = this.raidDirection();
      if (!dir && prey && !h.reviving) {
        const d = Math.hypot(prey.x - this.x, prey.z - this.z) || 1;
        const want = prey.radius + RANGE[h.classId];
        const [ux, uz] = [(prey.x - this.x) / d, (prey.z - this.z) / d];
        if (d > want + 0.2) dir = [ux, uz];
        else if (d < want - 0.8) dir = [-ux, -uz];
        else if (RANGE[h.classId] >= 7) dir = [uz * this.side * 0.7, -ux * this.side * 0.7];
      }
      // Nobody walks into a marked area on purpose.
      const inside = (x, z) => fight.blows.some((b) => b.shape && b.shape.k !== 'cone' && !b.parried && b.hit > now && now > b.t0 + 0.2 && inShape(b.shape, x, z, 0.4));
      if (dir && !away && inside(this.x + dir[0] * 0.5, this.z + dir[1] * 0.5) && !inside(this.x, this.z)) dir = null;
      if (dir) {
        this.x += dir[0] * speed * dt;
        this.z += dir[1] * speed * dt;
      }
    }
    const r = Math.hypot(this.x, this.z);
    if (fight.lab && fight.stage === 'wave') {
      [this.x, this.z] = fight.ground.place(this.x, this.z);
    } else if (r > ARENA_RADIUS - 0.5) {
      this.x *= (ARENA_RADIUS - 0.5) / r;
      this.z *= (ARENA_RADIUS - 0.5) / r;
      this.side *= -1;
    }
    if (++this.sent % 2 === 0) this.send('in');

    // Heal, then attack.
    if (h.hp < h.stats.hp * 0.42 && h.potions.health && now >= h.potionAt) this.send('potion', { id: 'health' });
    else if (h.mana < h.stats.mana * 0.15 && h.potions.mana && now >= h.potionAt) this.send('potion', { id: 'mana' });
    if (h.reviving || now < h.busyUntil || now < this.nextAct || !prey || low) return;
    const options = this.tactics.options(this, prey);
    this.nextAct = now + 0.04 + rng.next() * 0.08;
    if (!options.length) return;
    const { skill: s, aim } = rng.chance(skill.craft) ? options[0] : rng.pick(options);
    this.send('cast', { skill: s.key ?? s.id, tx: aim.x, tz: aim.z, ...(aim.characterId && { allyId: aim.id }) });
    const go = carried(s, Math.hypot(prey.x - this.x, prey.z - this.z) - prey.radius, this.yaw);
    if (go) this.dash = { ...go, until: now + 0.25 };
  }

  /** Respond only to visible signals, after the same delay as a normal attack.
   * Existing dodges, avoiding blows and reviving a teammate take priority. */
  raidDirection() {
    const { fight, h, skill, rng, x, z } = this;
    const markers = fight.raidView.markers.filter(m => {
      if (m.kind === 'mirror' || m.kind === 'flame') return false;
      if (!this.plans.has(m.id)) {
        const delay = Math.max(.14, skill.reaction + SCREEN + this.gauss() * skill.spread);
        this.plans.set(m.id, { notice: m.start + delay, lapse: rng.chance(skill.lapse) });
      }
      const p = this.plans.get(m.id);
      // Persistent ledges are hard to miss twice.
      return fight.now >= p.notice + (p.lapse ? 2 : 0);
    });
    const [first] = markers;
    if (!first) return null;
    if (first.kind === 'safe' || first.kind === 'rift') {
      const refuge = markers.find(m => m.kind === 'safe');
      if (!refuge) return null;
      return Math.hypot(x - refuge.x, z - refuge.z) < refuge.r - .7 ? [0, 0] : unit(refuge.x - x, refuge.z - z);
    }
    if (first.outer) return Math.hypot(x, z) > first.r - .75 ? unit(-x, -z) : null;
    if (first.kind === 'nova' || first.kind === 'judgment') {
      // Pick a direction clear of overlapping blasts and still inside the arena.
      const distance = (px, pz) => Math.min(...markers.map(m => {
        const center = m.target ? fight.heroes.find(o => o.id === m.target) ?? m : m;
        return Math.hypot(px - center.x, pz - center.z) - m.r;
      }));
      if (distance(x, z) > .65) return null;
      let best = -Infinity;
      let dir;
      for (let i = 0; i < 12; i++) {
        const dx = Math.sin(i * Math.PI / 6), dz = Math.cos(i * Math.PI / 6);
        const px = x + 3 * dx, pz = z + 3 * dz;
        const score = Math.min(distance(px, pz), ARENA_RADIUS - Math.hypot(px, pz));
        if (score > best) [best, dir] = [score, [dx, dz]];
      }
      return dir;
    }
    // Send the closest free player to each flame, singer or star.
    const free = fight.standing().filter(ally => ally.online);
    for (const m of markers) {
      if (!free.length) break;
      const d = who => Math.hypot(m.x - who.x, m.z - who.z);
      const nearest = free.reduce((a, b) => d(a) <= d(b) ? a : b);
      if (nearest === h) return unit(m.x - x, m.z - z);
      free.splice(free.indexOf(nearest), 1);
    }
    return null;
  }

  answer(b) {
    if (b.parry && this.fight.now >= this.h.parryLock) this.send('parry');
    else this.roll(this.wayOut(b.shape));
  }
  roll([dx, dz]) {
    if (this.h.charges < 1 || this.fight.now < this.h.lastDodge + DODGE.gap) return;
    this.send('dodge', { dx, dz });
    const v = DODGE.distance / DODGE.time;
    this.dash = { x: dx * v, z: dz * v, until: this.fight.now + DODGE.time };
  }
  /** Direction that leaves a shape soonest. */
  wayOut(s) {
    if (s.k === 'safe') {
      const [x, z] = s.spots.reduce((a, b) => (Math.hypot(b[0] - this.x, b[1] - this.z) < Math.hypot(a[0] - this.x, a[1] - this.z) ? b : a));
      return unit(x - this.x, z - this.z);
    }
    if (s.k === 'donut') return unit(s.x - this.x, s.z - this.z);
    if (s.k === 'line') {
      const [fx, fz] = forward(s.yaw);
      const off = Math.sign((this.x - s.x) * fz - (this.z - s.z) * fx) || 1;
      return [fz * off, -fx * off];
    }
    return unit(this.x - s.x || 0.01, this.z - s.z);
  }
}
const unit = (x, z) => {
  const d = Math.hypot(x, z) || 1;
  return [x / d, z / d];
};
