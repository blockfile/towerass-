import { BOUND, DODGE, boundAt, forward, yawTo } from '@ascension/shared';
import { dist, r3 } from './measure.js';

export function bindings(items) {
  return Object.fromEntries(Object.entries(items).map(([key, { id, level }]) => [key, { id, level, ...boundAt(id, level) }]));
}

const ready = (until, now) => !until || until <= now;
const unit = (x, z) => {
  const d = Math.hypot(x, z);
  return d > 0.01 ? [x / d, z / d] : [0, -1];
};

// Gear shares the normal hit, status, immunity and projectile rules. Each effect has its own set of targets.
export const bound = {
  boundJob(h, b, power, to = []) {
    const skill = { id: b.id, element: BOUND[b.id].element, cd: 1, hits: 1, gain: 0, level: b.level, power, poise: b.poise ?? 0, to, aid: [] };
    return { skill, h, run: this.nextId++, judged: new Map(), struck: new Map(), splashed: new Set() };
  },
  boundAtPoint(h, b, x, z, extra = {}) {
    this.emit('binding', { id: h.id, skill: b.id, x, z, r: b.r, time: b.time, ...extra });
  },
  displace(u, tx, tz) {
    const [x, z] = this.ground.place(tx, tz, u.characterId ? undefined : Math.min(1.2, u.radius));
    if (u.characterId) {
      this.jump(u, x, z);
      this.emit('go', { at: this.now, list: [[u.id, x, z]] });
    } else {
      u.motion = null;
      Object.assign(u, { x, z });
      this.emit('blink', { id: u.id, x, z, yaw: u.yaw });
    }
  },
  knock(h, f, n) {
    const [x, z] = unit(f.x - h.x, f.z - h.z);
    this.displace(f, f.x + x * n, f.z + z * n);
  },
  nearBound(h, r) {
    return this.foes.filter((f) => !f.dead && !this.sleeping(f) && dist(f, h) <= r + f.radius);
  },
  laterBound(h, delay, fn) {
    this.boundEffects.push({ h, at: this.now + delay, fn });
  },
  tickBound() {
    const due = this.boundEffects.filter((e) => e.at <= this.now);
    this.boundEffects = this.boundEffects.filter((e) => e.at > this.now);
    for (const { h, fn } of due) if (!this.result && !h.down && !h.gone && !this.shut && !this.puzzle) fn();
  },

  boundDodge(h, m, first, at) {
    const b = h.bound.space;
    const { x, z } = h;
    const [dx, dz] = unit(m.dx, m.dz);
    if (b?.id === 'elsewhere') {
      this.boundAtPoint(h, b, x, z);
      this.displace(h, x + b.distance * dx, z + b.distance * dz);
      h.busyUntil = Math.max(h.busyUntil, at + b.pause);
      h.givesWay = Infinity;
      return;
    }
    h.safe.push([at, at + DODGE.iframes]);
    if (b?.id === 'behindYou' && m.still && first && dist(h, first.foe) <= b.reach) {
      const f = first.foe;
      if (b.chases || !first.step.move) {
        const [fx, fz] = forward(f.yaw);
        const target = b.chases && first.go ? { x: first.go[0], z: first.go[1] } : f;
        this.displace(h, target.x - fx * (f.radius + 1), target.z - fz * (f.radius + 1));
        h.busyUntil = Math.max(h.busyUntil, at + b.pause);
        h.givesWay = Infinity;
        return;
      }
    }
    this.allow(h, (b?.distance ?? DODGE.distance) + (h.stats.cardPace?.distance ?? 0) + 0.2, at);
    this.emit('dodge', { id: h.id, at: r3(at), dx, dz });
    if (!b) return;
    const yaw = Math.atan2(dx, dz);
    if (b.id === 'thinIce') {
      const job = this.boundJob(h, b, b.power, [{ id: 'slow', ...b.slow }]);
      const strip = { k: 'line', x, z, yaw, w: b.width, len: b.length };
      this.boundAtPoint(h, b, x, z, { yaw, w: b.width, len: b.length });
      for (let i = 0; i < b.time; i += 0.1) this.laterBound(h, i, () => {
        const fresh = this.foesIn(strip).filter((f) => !job.struck.has(f.id));
        if (fresh.length) this.strike(h, fresh, job);
      });
    } else if (b.id === 'burntGround') {
      this.laterBound(h, b.delay, () => {
        this.boundAtPoint(h, b, x, z);
        this.strike(h, this.nearBound({ x, z }, b.r), this.boundJob(h, b, b.power, [{ id: 'burn', ...b.burn }]));
      });
    } else if (b.id === 'bothFeet') {
      h.busyUntil = Math.max(h.busyUntil, at + b.land + b.pause);
      h.givesWay = Infinity;
      this.laterBound(h, b.land, () => {
        const [px, pz] = this.ground.place(x + dx * b.distance, z + dz * b.distance);
        this.displace(h, px, pz);
        this.boundAtPoint(h, b, px, pz);
        this.strike(h, this.nearBound(h, b.r), this.boundJob(h, b, b.power));
      });
    } else if (b.id === 'longGlide') h.glideUntil = at + DODGE.time + b.time;
    else if (b.id === 'standIn') {
      h.decoy = { x, z, until: at + b.time, decoy: true };
      this.boundAtPoint(h, b, x, z);
      for (const blow of this.blows) {
        if (blow.locked || blow.target !== h || dist(blow.foe, h) > b.reach) continue;
        if (blow.foe.boss) {
          if (!ready(h.decoyAt, at)) continue;
          h.decoyAt = at + b.bossGap;
        }
        blow.target = h.decoy;
      }
    }
  },

  boundParry(h, foe, perfect, shot = false) {
    const b = h.bound.parry;
    if (!b) return;
    const { x, z } = h;
    if (b.id === 'returnToSender' && shot && h.reflected < b.shots) {
      h.reflected++;
      h.parryLock = h.busyUntil = Math.max(h.busyUntil, h.parryUntil);
      this.boundShot(h, b, yawTo(x, z, foe.x, foe.z), b.power, b.speed, 24, 0.28, !!b.pierce);
      if (h.reflected >= b.shots) h.parryUntil = 0;
    } else if (b.id === 'coldHandshake' && perfect) {
      this.grant(foe, { id: 'frozen', time: b.frozen }, h);
    } else if (b.id === 'comeCloser' || b.id === 'armsLength' || (b.id === 'notAnotherWord' && perfect)) {
      const [dx, dz] = forward(h.yaw);
      this.boundAtPoint(h, b, x, z);
      for (const f of this.nearBound(h, b.r)) {
        if (b.id === 'comeCloser') {
          if (!f.boss) this.displace(f, x + dx * 1.7, z + dz * 1.7);
          if (f.boss || b.root) this.grant(f, { id: 'rooted', time: f.boss ? b.bossRoot : b.root }, h);
        } else if (b.id === 'armsLength') {
          if (f.boss) this.knock(f, h, b.bossStep);
          else this.knock(h, f, b.push);
          if (b.slow) this.grant(f, { id: 'slow', ...b.slow }, h);
        } else this.grant(f, { id: f.boss ? 'silenced' : 'stun', time: f.boss ? b.silenced : b.hush }, h);
      }
    }
  },

  boundShot(h, b, yaw, power, speed, length, size, pierce, at = this.now, origin) {
    const job = this.boundJob(h, b, power);
    Object.assign(job, { yaw, origin });
    Object.assign(job.skill, { kind: 'shot', n: 1, speed, range: length, spread: 0, size, pierce, fx: 'arcane' });
    this.shoot(h, job, at);
  },
  boundBlow(h, job, hit) {
    const b = h.bound.blow;
    if (!b || job.skill.id !== h.basic) return false;
    const { yaw, skill } = job;
    const now = this.now;
    const ranged = skill.kind === 'shot';
    if (b.id === 'onTheRun') job.skill = { ...skill, poise: skill.poise * b.poise };
    if (b.id === 'finishingTouch' && ready(h.finisherAt, now)) {
      job.skill = { ...skill, element: b.elements[h.classId], part: true };
      job.finisher = b.gap;
    }
    if (b.id === 'thirdStroke') {
      h.stroke = now <= h.strokeUntil ? h.stroke + 1 : 1;
      h.strokeUntil = now + b.within;
      this.emit('strokes', { id: h.id, n: h.stroke % b.every, until: h.strokeUntil });
      if (h.stroke >= b.every) {
        h.stroke = 0;
        this.boundShot(h, b, yaw, b.power, b.speed, b.length, b.width / 2, true, hit);
      }
    }
    const [dx, dz] = forward(yaw);
    const enemy = this.nearBound(h, b.reach ?? b.length ?? 0)
      .filter((f) => (f.x - h.x) * dx + (f.z - h.z) * dz > dist(f, h) * 0.5)
      .sort((a, c) => dist(h, a) - dist(h, c))[0];
    const gap = enemy ? dist(enemy, h) - enemy.radius : Infinity;
    if (b.id === 'rightDistance' && ready(h.stepAt, now) && enemy) {
      if (ranged && gap < b.from) this.knock(enemy, h, b.back);
      else if (!ranged && gap > skill.r) {
        const [fx, fz] = unit(enemy.x - h.x, enemy.z - h.z);
        this.displace(h, enemy.x - fx * (enemy.radius + 1.2), enemy.z - fz * (enemy.radius + 1.2));
      } else return false;
      h.stepAt = now + b.gap;
    }
    if (b.id !== 'itComesBack' || (!ranged && gap <= b.from)) return false;
    const speed = b.length / (b.busy / 2);
    const power = ranged ? b.out.far : b.out.near;
    const len = Math.min(b.length, this.ground.edge(h.x, h.z, dx, dz));
    const home = { x: h.x + len * dx, z: h.z + len * dz };
    this.boundShot(h, b, yaw, power, speed, len, 0.45, true, hit);
    this.boundShot(h, b, yaw + Math.PI, power * b.back, speed, len, 0.45, true, hit + len / speed, home);
    h.busyUntil = Math.max(h.busyUntil, now + b.busy);
    return true;
  },

  boundDrink(h, kind) {
    const b = h.bound.draught;
    if (!b) return;
    const { x, z } = h;
    this.boundAtPoint(h, b, x, z);
    if (b.id === 'spilledCup') {
      for (const f of this.nearBound(h, b.r)) {
        if (f.statuses.has('burn')) this.strip(f, 'burn');
        else this.grant(f, { id: 'wet', time: b.wet }, h);
        if (!f.boss) this.knock(h, f, b.push);
      }
      if (b.allies) for (const o of this.standing()) if (h !== o && dist(o, h) <= b.r) {
        if (kind === 'health') this.heal(o, o.stats.hp * b.allies, h);
        else this.fillMana(o, b.allies);
      }
    } else if (b.id === 'putItDown' && kind === 'health') {
      for (let i = 1; i <= b.time; i++) this.laterBound(h, i, () => {
        for (const o of this.standing()) if (dist(o, { x, z }) <= b.r) this.heal(o, o.stats.hp * b.rate, h);
      });
    } else if (b.id === 'drinkFirst') {
      h.safe.push([this.now, this.now + b.safe]);
      h.dodgePaid = false;
      h.lastDodge = this.now;
      h.dodgeBonus = null; // Drink first uses the base timing even after a manual dodge.
      const blow = this.threats(h, this.now).find((o) => o.flash <= this.now && !o.answered.has(h.id));
      if (blow) {
        blow.answered.add(h.id);
        h.dodgePaid = true;
        this.emit('evade', { id: h.id, ...this.answered(h, blow, this.now, 'dodge', this.now) });
        if (b.charges) {
          h.charges = h.maxCharges;
          this.emit('ready', { id: h.id, ready: {}, charges: h.charges });
        }
      }
    }
  },
};
