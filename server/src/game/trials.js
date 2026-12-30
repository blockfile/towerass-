import { OBJECTIVES, objectiveAt, bossOf } from '@ascension/shared';
import { dist, r2 } from './measure.js';

const inside = (p, m) => dist(p, m) <= m.r;
const seconds = (until, now) => Math.max(0, Math.ceil(until - now)) + 's';
const fraction = p => Math.min(100, Math.floor(p * 100)) + '%';

/** A trial owns one stop. Optional discoveries are separate enemies and can never be skipped by capturing a point. */
export const trials = {
  point(id, kind, dx, dz, r, label) {
    const g = this.ground;
    const [x, z] = g.place(g.x + dx, g.z + dz, r + 0.25);
    return { id, kind, x: r2(x), z: r2(z), r, label };
  },

  findBonus(find, message) {
    if (this.finds.includes(find)) return;
    this.finds.push(find);
    this.emit('discovery', { find, message });
  },

  startTrial(stop, kinds, size, crown) {
    const n = this.picks.length;
    const id = objectiveAt(this.floorId, n, this.room, this.lab.stops[n].length > 1);
    const g = this.ground, from = stop.gates[0];
    const far = Math.atan2(g.x - from.x, g.z - from.z);
    const count = id === 'rush' ? (this.floorId >= 41 ? 3 : 2) : id === 'survive' ? Math.max(3, size) : size;
    const t = this.trial = {
      id, count, far, crown, kinds, born: this.now, batch: 0, points: [], done: false,
      until: this.now + ({ survive: 18, defend: 22, rescue: 24 }[id] ?? 0),
    };
    this.waveSize = count;
    if (id === 'defend') {
      t.points.push(this.point('heart', 'crystal', 0, 0, 2.2, 'Protect'));
      t.integrity = 100;
    } else if (id === 'rescue' || id === 'seals') {
      const rescue = id === 'rescue';
      for (const side of [-1, 1]) {
        t.points.push(this.point('ward' + side, rescue ? 'captive' : 'seal', side * 4, 0, 1.8, rescue ? 'Free' : 'Break'));
      }
    } else if (id === 'vault') {
      t.points.push(this.point('treasure', 'vault', 0, 0, 2, 'Open'));
      t.pulse = this.now + 4;
    } else if (id === 'escort') {
      const offset = sign => [sign * Math.sin(far) * g.reach * .62, sign * Math.cos(far) * g.reach * .62];
      t.start = this.point('guide', 'courier', ...offset(-1), 2.3, 'Escort');
      t.points.push({ ...t.start }, this.point('escape', 'portal', ...offset(1), 1.45, 'Exit'));
      t.escorted = 0;
    } else if (id === 'snare') {
      t.points.push(this.point('snare', 'snare', 0, 0, 3.2, 'Lure here'));
      t.required = Math.min(2, count);
    } else if (id === 'battery') {
      t.points.push(this.point('gun', 'cannon', Math.cos(far) * 4, -Math.sin(far) * 4, 1.7, 'Bait here'));
      t.nextShot = this.now + 2;
    }
    this.startTerrain();
    this.spawnBatch();
    this.showTrial();
  },

  spawnBatch() {
    const t = this.trial, g = this.ground;
    const rush = t.id === 'rush', survival = t.id === 'survive';
    const batches = rush ? t.count : survival ? 3 : 1;
    const i0 = Math.floor(t.batch * t.count / batches);
    const end = Math.floor(++t.batch * t.count / batches);
    t.more = t.batch < batches;
    t.next = this.now + 6;
    for (let i = i0; i < end; i++) {
      const angle = t.far + (t.batch - 1) * 2.1 + (end > i0 + 1 ? -1.1 + 2.2 * (i - i0) / (end - 1 - i0) : 0);
      const [x, z] = g.place(g.x + Math.sin(angle) * g.reach * .62, g.z + Math.cos(angle) * g.reach * .62, 2);
      const crowned = t.crown && i === (rush || survival ? 0 : t.count >> 1);
      const quarry = t.id === 'hunt' && i === (t.count >> 1);
      const kind = t.kinds[(i + this.picks.length) % t.kinds.length];
      const scale = rush ? { hpScale: 1.35 + .18 * i, speedScale: 1.15 + .16 * i, atkScale: 1.12 + .08 * i }
        : quarry ? { hpScale: crowned ? 1.15 : 1.85, speedScale: 1.3 } : {};
      const f = this.spawn(kind, x, z, .9, crowned, scale);
      f.cardEligible = true;
      if (rush || quarry) {
        t.mark = f;
        t.seek = this.now + 3;
        // A champion learns one of the floor boss's opening moves.
        if (rush) {
          const patterns = bossOf(this.floorId).patterns;
          f.def = { ...f.def, patterns: [...f.def.patterns, patterns[i % patterns.length]] };
        }
      }
      if (t.id === 'defend' && i % 2 === 0) f.sieger = true;
      if (this.terrain.banner && !f.sieger && i % 2) f.standardBearer = true;
    }
  },

  trialMove(f, dt) {
    const t = this.trial;
    if (t.done || f.discovery || this.standing().some(h => h.statuses.has('taunt'))) return false;
    if (this.terrain.banner && f.standardBearer && !this.standing().some(h => dist(h, f) < 2)) {
      this.walk(f, this.terrain.banner, 1, f.speed * this.footing(f), dt);
      return true;
    }
    if (f.sieger && t.integrity > 0) {
      // Block a siege by putting a hero in the attacker's path.
      if (this.standing().some(h => dist(h, f) < 2.2)) return false;
      this.walk(f, t.points[0], 1.45, f.speed * this.footing(f), dt);
      return true;
    }
    if (t.id === 'hunt' && f === t.mark && this.now >= t.seek) {
      if (this.now > t.seek + 1.6) t.seek = this.now + 4;
      else {
        this.flee(f, dt);
        return true;
      }
    }
    return false;
  },

  trialKill(foe) {
    const t = this.trial;
    if (t.done) {
      if (this.foes.every(f => f.dead)) this.roomWon();
      return;
    }
    if (t.id === 'hunt' && foe === t.mark) return this.completeTrial();
    if (!this.foes.every(f => f.dead || f.discovery)) return;
    if (t.more) return this.spawnBatch();
    if (t.id === 'defend' && t.integrity > 0) this.findBonus('defense', 'Crystal saved · +10% gold');
    if (t.id === 'rescue' && this.now <= t.until) this.findBonus('rescue', 'Captives freed · +10% gold');
    this.completeTrial();
  },

  completeTrial() {
    const t = this.trial;
    t.done = true;
    t.more = false;
    // Escaping foes do not count for cards, summons, experience or kill effects.
    for (const f of this.foes) if (!f.dead && !f.discovery) {
      this.interrupt(f);
      f.dead = true;
      this.emit('left', { id: f.id });
    }
    if (this.foes.every(f => f.dead)) this.roomWon();
    else {
      this.terrainView = null;
      this.trialView = { title: 'Unfinished business', hint: 'Defeat the hidden enemy to open the gate.', markers: [] };
    }
  },

  tickTrial(dt) {
    const t = this.trial;
    if (!t || t.done) return;
    const players = this.standing().filter(h => h.online);
    const foes = this.foes.filter(f => !f.discovery && !f.dead);
    const held = m => players.filter(h => inside(h, m)).length;
    if (t.id === 'escort') {
      const [guide, exit] = t.points;
      if (held(guide)) {
        t.escorted = Math.min(1, t.escorted + dt / 7);
        guide.x = r2(t.start.x + (exit.x - t.start.x) * t.escorted);
        guide.z = r2(t.start.z + (exit.z - t.start.z) * t.escorted);
        if (t.escorted >= 1) {
          this.findBonus('courier', 'Courier safe · +12% gold');
          return this.completeTrial();
        }
      }
    } else if (t.id === 'snare' && t.points.length) {
      t.required = Math.min(t.required, foes.length);
      const n = foes.filter(f => inside(f, t.points[0]) && !this.sleeping(f)).length;
      t.points[0].label = n + '/' + t.required + ' inside';
      if (n && n >= t.required) {
        for (const foe of foes) this.addPoise(foe, foe.poiseMax, players[0]);
        this.findBonus('snare', 'Trap sprung · +10% gold');
        t.points = [];
      }
    } else if (t.id === 'battery' && t.points.length) {
      const [seal, shell] = t.points;
      if (shell && this.now >= shell.until) {
        for (const h of players) if (inside(h, shell)) this.terrainHit(h, .12);
        if (inside(seal, shell)) {
          this.findBonus('battery', 'Cannon silenced · +15% gold');
          t.points = [];
        } else {
          t.points.pop();
          t.nextShot = this.now + 2.5;
        }
      } else if (!shell && players.length && this.now >= t.nextShot) {
        const target = players.reduce((a, b) => dist(a, seal) < dist(b, seal) ? a : b);
        t.points.push({ id: 'shell', kind: 'shell', x: r2(target.x), z: r2(target.z), r: 2.8,
          start: this.now, until: this.now + 1.8, label: 'Shell' });
      }
    }
    if (t.id === 'survive') {
      if (t.more && this.now >= t.next) this.spawnBatch();
      if (this.now >= t.until) return this.completeTrial();
    } else if (t.id === 'defend' && t.integrity > 0) {
      const m = t.points[0];
      const n = foes.filter(f => f.sieger && inside(f, m) && !this.held(f) && f.brokenUntil <= this.now
        && !players.some(h => dist(h, f) < 2.2)).length;
      t.integrity = Math.min(100, t.integrity + dt * (Math.min(2, held(m)) * 4 - Math.min(3, n) * 9));
      if (t.integrity <= 0) {
        t.points = [];
        for (const f of foes) f.atk *= 1.2;
      } else if (this.now >= t.until) {
        this.findBonus('defense', 'Crystal saved · +10% gold');
        return this.completeTrial();
      }
    } else if (t.id === 'rescue' && this.now > t.until) {
      t.points = [];
    } else if (t.id === 'vault' && t.points.length && this.now >= t.pulse) {
      for (const h of players) if (dist(h, t.points[0]) < 3.5) this.terrainHit(h, .14);
      t.pulse = this.now + 4;
    }
    if (['vault', 'rescue', 'seals'].includes(t.id) && t.points.length) {
      for (const m of [...t.points]) {
        if (held(m)) this.workPoint(m, dt * Math.min(2, held(m)) / (t.id === 'vault' ? 2.6 : 1.45));
      }
      if (t.id === 'rescue' && !t.points.length) {
        this.findBonus('rescue', 'Captives freed · +10% gold');
        return this.completeTrial();
      }
    }
    this.tickTerrain(dt, players);
    this.showTrial();
  },

  workPoint(m, amount) {
    const t = this.trial;
    m.fill = (m.fill ?? 0) + amount;
    if (m.fill < 1) return;
    if (m.kind === 'seal') this.sealsBroken++;
    if (m.kind === 'vault') this.findBonus('vault', 'Vault opened · +35% gold, +50% embers');
    t.points = t.points.filter(p => p !== m);
  },

  // Only a released offensive skill aimed along a valid trajectory can damage scenery.
  strikeMarker(h, skill, job) {
    const t = this.trial;
    if (t.done || !skill.power || skill.part || job.again) return;
    const range = Math.min(18, skill.range || 2.8);
    const points = t.points.filter(m => m.kind === 'seal');
    if (this.terrain.breakable) points.push(this.terrain.breakable);
    for (const m of points.sort((a,b) => dist(a,h) - dist(b,h))) {
      if (dist(h, m) > range + m.r) continue;
      const dx = m.x - h.x, dz = m.z - h.z;
      const aim = dx * Math.sin(job.yaw) + dz * Math.cos(job.yaw);
      if (Math.hypot(job.tx - m.x, job.tz - m.z) > m.r && (aim < 0 || Math.abs(dx * Math.cos(job.yaw) - dz * Math.sin(job.yaw)) > m.r)) continue;
      if (m.kind === 'seal') this.workPoint(m, .5);
      else this.chipTerrain(.5);
      break;
    }
  },

  showTrial() {
    const t = this.trial, objective = OBJECTIVES[t.id];
    const markers = t.points.map(({ fill, ...m }) => fill ? { ...m, fill: r2(fill), label: fraction(fill) } : m);
    const view = { title: objective.name, hint: objective.hint, markers };
    if (t.id === 'escort') view.progress = fraction(t.escorted);
    if ((t.id === 'battery' || t.id === 'snare') && !markers.length) view.hint = 'Bonus secured. Defeat the remaining enemies.';
    if (t.mark && !t.mark.dead) {
      const hunt = t.id === 'hunt';
      markers.push({ id: 'champion', kind: hunt ? 'hunt' : 'elite', target: t.mark.id, x: Math.round(t.mark.x), z: Math.round(t.mark.z), r: 1.35, label: hunt ? 'Quarry' : 'Champion' });
      view.progress = hunt ? t.mark.def.name : t.batch + ' / ' + t.count;
    }
    if (t.id === 'survive') view.progress = 'Wave ' + t.batch + '/3 · ' + seconds(t.until, this.now);
    if (t.id === 'defend') {
      if (t.integrity > 0) view.progress = Math.ceil(t.integrity) + '% · ' + seconds(t.until, this.now);
      else view.hint = 'Crystal shattered. Defeat the enraged attackers.';
    }
    if (t.id === 'seals') view.progress = (2 - t.points.length) + '/2 broken';
    if (t.id === 'rescue') {
      if (t.points.length) view.progress = (2 - t.points.length) + '/2 · ' + seconds(t.until, this.now);
      else view.hint = 'Too late to rescue them. Defeat the guards.';
    }
    if (t.id === 'vault') {
      if (t.points.length) {
        view.progress = 'Blast in ' + seconds(t.pulse, this.now);
        markers.push(this.point('blast', 'danger', 0, 0, 3.5, 'Blast'));
        Object.assign(markers.at(-1), { start: t.pulse - 4, until: t.pulse });
      } else view.hint = 'Treasure secured. Defeat the remaining guards.';
    }
    this.trialView = view;
  },
};
