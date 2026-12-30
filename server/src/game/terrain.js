import { REGION_RULES } from '@ascension/shared';
import { dist, r2 } from './measure.js';

const near = (h, m) => dist(h, m) <= m.r;
const share = x => Math.floor(100 * x) + '%';
const center = (f, m) => [m.x - f.ground.x, m.z - f.ground.z];
const pulse = (m, now, delay, outer = false) => ({ ...m, start: r2(now), until: r2(now + delay), outer });

/** Geography uses the actual room's walkable coordinates. Transfers go through
 * the same server-side correction as a gate, including the stale-input cutoff. */
export const terrain = {
  startTerrain() {
    const region = this.floor.region;
    const n = this.picks.length;
    const s = this.terrain = { region, side: (this.floorId + n + this.room) % 2 ? -1 : 1, turn: 0, next: this.now + 1, hazards: [] };
    const side = s.side;
    if (region === 'entrance' && !this.finds.includes('cache')) {
      s.cache = this.point('latch', 'switch', 3 * side, -3, 1.55, 'Step here');
    }
    if (region === 'forest' || region === 'frost') {
      s.breakable = this.point('obstacle', region === 'forest' ? 'root' : 'ice', 0, -4.2, 1.45, 'Break');
      s.fill = 0;
    }
    if (region === 'celestial') {
      s.arrivals = new Set();
      s.portals = [-1, 1].map(d => this.point('gate' + d, 'portal', d * 4.5, d * 2.6, 1.1, 'Gate'));
    }
    if (region === 'kings' && !this.finds.includes('banner')) {
      s.banner = this.point('flag', 'banner', side * 2.5, 3.5, 2, 'Capture');
      s.control = 0;
    }
  },

  chipTerrain(n) {
    const s = this.terrain;
    s.fill += n;
    if (s.fill >= 1) {
      s.breakable = null;
      s.hazards = s.hazards.filter(m => m.kind !== 'poison' && m.kind !== 'frost');
      s.hint = s.region === 'forest' ? 'The poison has stopped.' : 'The ice has shattered.';
    } else Object.assign(s.breakable, { fill: r2(s.fill), label: share(s.fill) });
  },

  transfer(h, x, z) {
    const [px, pz] = this.ground.place(x, z);
    this.jump(h, px, pz);
    this.emit('pull', { id: h.id, x: r2(px), z: r2(pz) });
  },

  // Room features alone cannot take the last HP. Normal shields, dodge,
  // defensive skills, linked damage and status cleansing still matter.
  terrainHit(h, fraction, status) {
    if (h.down || h.gone || this.safeAt(h, this.now)) return;
    const foe = this.foes.find(f => !f.dead);
    if (!foe) return;
    const n = Math.round(h.stats.hp * fraction * (1 - this.value(h, 'guard')));
    this.lose(h, this.keepOath(h, n, foe.id, 'terrain'), foe.id, { type: 'area' });
    if (status && !h.down) this.inflict(h, status, foe);
  },

  // Alternate the dangers from one side to the other. Once displayed, an
  // impact point never follows a player. Late arrivals see the same deadline.
  nextTerrain(players) {
    const s = this.terrain, k = s.turn++, d = s.side * (k % 2 ? -1 : 1);
    const now = this.now;
    const at = (id, kind, x, z, r, label, time, outside) => {
      const m = pulse(this.point(id + k, kind, x, z, r, label), now, time, outside);
      s.hazards.push(m);
      return m;
    };
    const aim = (kind, radius, label, delay) => at('aim', kind, ...center(this, players[k % players.length]), radius, label, delay);
    const add = (kind, label) => {
      if (s.reinforced || this.trial.id === 'rush') return;
      s.reinforced = true;
      at('reinforce', kind, d * 4, 3.7, 1.5, label, 2.3);
    };
    s.next = now + 6;
    switch (s.region) {
      case 'forest':
        if (!k) add('ambush', 'Ambush');
        if (s.breakable) aim('poison', 3.2, 'Poison', 2.6);
        break;
      case 'wastes':
        if (!k) add('ambush', 'Buried');
        if (k % 2 === 0) {
          at('eye', 'sand', d * 2, 0, 4.6, 'Eye', 4, true);
          s.hint = 'Shelter inside the eye of the sandstorm.';
        } else {
          const x = 1.7 * d;
          for (let j = -1; j <= 1; j++) at('span' + j, 'bridge', x, j * 3.6, 2.4, 'Collapse', 2.7);
          s.hint = 'Leave the collapsing bridge or dodge the fall.';
        }
        break;
      case 'abyss':
        if (k % 2 === 0) {
          at('flood', 'water', sideOffset(k), -1, Math.max(3.2, 5.4 - k * .42), 'High ground', 4, true);
          aim('trap', 1.65, '', 2.2);
          s.hint = 'Reach high ground.';
        } else {
          for (let row = -1; row <= 1; row++) {
            for (let i = -1; i <= 1; i++) at('tide' + row + i, 'water', 4.2 * i, row * 4, 2.4, 'Wave', 2.3 + row * .85);
          }
          s.hint = 'Step through the wave after it breaks.';
        }
        break;
      case 'frost':
        if (s.breakable) aim('frost', 3.6, 'Freeze', 2.7);
        s.next = now + 4.5;
        break;
      case 'celestial':
        at('lift', 'platform', d * 3.2, d * 1.9, 3.2, 'Rise', 4.5);
        at('well', 'gravity', -d * 2, d * 2, 3, 'Pull', 2.1);
        s.hint = 'Get onto the platform. Gates skip the gravity well.';
        break;
      case 'kings':
        if (!k) add('ambush', 'Siege');
        for (const [j, h] of players.slice(0, 2).entries()) at('mortar' + j, 'danger', ...center(this, h), 2.6, 'Siege', 2.7);
        s.hint = s.banner ? 'Hold the banner for +10% gold. Keep raiders out.' : 'Dodge the siege volleys.';
        break;
      case 'unknown': {
        const shift = (k + this.floorId + this.picks.length) % 3;
        if (shift === 1) {
          at('island', 'safe', d, 0, Math.max(3, 5.5 - k * .5), 'Stay inside', 4);
          aim('crack', 2.1, 'Fracture', 2);
          s.hint = 'Dodge the fracture, then stay on the shrinking island.';
          break;
        }
        if (shift === 2) {
          for (let row = -1; row <= 1; row++) {
            for (let col = -1; col <= 1; col++) {
              if (col !== row * d) at('tear' + row + col, 'crack', col * 4, row * 4, 2.6, 'Fracture', 3);
            }
          }
          s.hint = 'The ground is splitting. Cross along the unbroken diagonal.';
          break;
        }
        const z = (k + this.floorId) % 3 - 1;
        at('truth', 'safe', d * 3, 3 * z, 3.45, 'Refuge', 4);
        at('echo', 'rift', -d * 3, -3 * z, 3.45, 'Echo', 4);
        s.hint = 'Enter the teal refuge.';
        if (k % 2) aim('crack', 2.1, 'Fracture', 2);
        break;
      }
    }
  },

  resolveTerrain(m, players) {
    if (m.kind === 'ambush') {
      const kinds = this.floor.minions;
      const f = this.spawn(kinds[(this.floorId + this.picks.length) % kinds.length], m.x, m.z, .6, false, { hpScale: .62 });
      f.standardBearer = !!this.terrain.banner;
      this.waveSize++;
      return;
    }
    // All adjacent tiles of a collapsing span or wave break together.
    for (const h of players) {
      if (this.safeAt(h, m.until) || h.lastTerrainAt === m.until) continue;
      const outside = m.outer || ['platform', 'safe'].includes(m.kind);
      if (outside === near(h, m)) continue;
      if (m.kind === 'rift') continue; // its punishment is resolved by the paired refuge
      h.lastTerrainAt = m.until;
      switch (m.kind) {
        case 'poison': this.terrainHit(h, .04, { id: 'poison', time: 4, power: .035 }); break;
        case 'frost': {
          const prev = h.trail.at(-3) ?? h;
          const yaw = dist(h, prev) > .05 ? Math.atan2(h.x - prev.x, h.z - prev.z) : h.yaw;
          this.transfer(h, h.x + 2.8 * Math.sin(yaw), h.z + 2.8 * Math.cos(yaw));
          this.terrainHit(h, .05, { id: 'stun', time: .7 });
          break;
        }
        case 'gravity': this.transfer(h, m.x, m.z); break;
        case 'trap': this.terrainHit(h, .04, { id: 'slow', time: 3, value: .35 }); break;
        case 'bridge':
          this.transfer(h, this.ground.x - Math.sign(m.x - this.ground.x) * 4, this.ground.z);
          this.terrainHit(h, .09);
          break;
        case 'water': this.terrainHit(h, .085, { id: 'slow', time: 2, value: .2 }); break;
        case 'safe': this.terrainHit(h, .10, { id: 'weaken', time: 3, value: .14 }); break;
        default: this.terrainHit(h, .10);
      }
    }
  },

  tickTerrain(dt, players) {
    const s = this.terrain;
    if (!players.length) return;
    const [title, rule] = REGION_RULES[s.region];
    if (s.cache && players.some(h => near(h, s.cache))) {
      if (s.cache.kind === 'switch') s.cache = this.point('cache', 'chest', -3 * s.side, 3, 1.6, 'Claim');
      else {
        this.findBonus('cache', 'Hidden chest · +15% gold');
        s.cache = null;
      }
    }
    if (s.portals) for (const h of players) {
      const gate = s.portals.findIndex(m => near(h, m));
      if (gate < 0) {
        s.arrivals.delete(h.id);
        continue;
      }
      if (s.arrivals.has(h.id) || h.gateLock > this.now) continue;
      s.arrivals.add(h.id);
      const to = s.portals[1 - gate];
      this.transfer(h, to.x, to.z);
      h.gateLock = this.now + 2;
    }
    if (s.banner) {
      const allies = players.filter(h => near(h, s.banner)).length;
      const foes = this.foes.filter(f => !f.dead && near(f, s.banner)).length;
      s.control += dt * Math.sign(allies - foes) / 3;
      s.banner.fill = r2(Math.min(1, Math.abs(s.control)));
      s.banner.label = share(Math.abs(s.control)) + (s.control < 0 ? ' enemy' : ' held');
      if (s.control >= 1) {
        this.findBonus('banner', 'Banner captured · +10% gold');
        s.banner = null;
      } else if (s.control <= -1) {
        for (const f of this.foes) f.atk *= 1.15;
        s.banner = null;
        s.hint = 'Banner lost. Enemies hit 15% harder.';
      }
    }
    if (s.breakable && players.some(h => near(h, s.breakable))) this.chipTerrain(dt / 1.6);
    if (this.now >= s.next) this.nextTerrain(players);
    for (const m of s.hazards) if (this.now >= m.until) {
      this.resolveTerrain(m, players);
      if (m.kind === 'trap') {
        s.blowhole = { kind:'atlasTrap', type:'tide', id:m.id, x:m.x, z:m.z, r:m.r, firedAt:r2(this.now) };
      }
    }
    s.hazards = s.hazards.filter(m => this.now < m.until);
    // A submerged plate is invisible until it erupts. The flood has its own marker.
    if (s.blowhole && this.now >= s.blowhole.firedAt + 1.25) s.blowhole = null;
    const markers = [s.cache, s.breakable, s.banner, s.blowhole, ...(s.portals ?? []), ...s.hazards]
      .filter(m => m && m.kind !== 'trap');
    this.terrainView = markers.length ? { title, hint: s.hint ?? rule, markers } : null;
  },
};

const sideOffset = k => k % 4 ? -1.5 : 1.5;
