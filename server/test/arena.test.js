import { describe, expect, it } from 'vitest';
import { GUARD_TIME, RESPAWN_TIME, SUPERIOR, TICK, classSkills, isActive, jobSkills } from '@ascension/shared';
import { ArenaMatch } from '../src/game/arena.js';
import { hero } from './support/arena.js';

function tick(room, seconds) {
  const end = room.now + seconds - .00001;
  while (!room.result && room.now < end) room.step(room.now + TICK);
}
function attack(room, h, o, skill = h.basic, allyId) {
  room.input(h.characterId, { t: 'cast', x: h.x, z: h.z, at: room.now, skill, allyId,
    tx: o.x, tz: o.z, yaw: Math.atan2(o.x - h.x, o.z - h.z) });
}

describe('public PvP rooms', () => {
  it('keeps both golems immune until there are two teams and requires the attacker inside the ring', () => {
    const room = new ArenaMatch('golem', 1);
    const a = room.add(hero(1));
    const [home, enemy] = room.guards;
    a.x = 6;
    expect(a.side.wound(enemy, a, 100, {})).toBe(0);
    const b = room.add(hero(2));
    const friend = room.add(hero(3));
    expect(a.team).toBe(friend.team);
    expect(a.side.foes.map(f => f.id)).toEqual([b.id, enemy.id]);
    expect(room.active).toBe(true);
    a.x = 0;
    expect(a.side.wound(enemy, a, 100, {})).toBe(0);
    a.x = 6;
    tick(room, 2.1);
    attack(room, a, enemy);
    tick(room, 1);
    expect(a.score.siege).toBeGreaterThan(0);
    expect(home.hp).toBe(home.maxHp);
    const fraction = enemy.hp / enemy.maxHp;
    room.add(hero(4, 'mage', { level: 100 }));
    expect(enemy.hp / enemy.maxHp).toBeCloseTo(fraction);
    a.side.wound(enemy, a, enemy.maxHp * 2, {});
    expect(room.result).toEqual({ team: a.team, reason: 'destroyed' });
    expect(room.add(hero(5))).toBeNull();
  });

  it('telegraphs a golem strike, checks the dodge and never hurts its defenders', () => {
    const r = new ArenaMatch('golem', 17);
    const a = r.add(hero(1));
    const b = r.add(hero(2));
    tick(r, 3);
    a.x = 6;
    tick(r, .1);
    expect(r.guards[1].slam).toBeGreaterThan(r.now);
    a.safe.push([r.now, r.now + 2]);
    tick(r, 2);
    expect(a.hp).toBe(a.stats.hp);
    tick(r, 5);
    expect(a.hp).toBeLessThan(a.stats.hp);
    expect(b.hp).toBe(b.stats.hp);
  });

  it('resolves the time limit, draws, and an empty team after grace', () => {
    for (const reason of ['draw', 'time', 'forfeit']) {
      const r = new ArenaMatch('golem', 17);
      const a = r.add(hero(1));
      r.add(hero(2));
      if (reason === 'time') r.guards[1].hp--;
      if (reason === 'forfeit') r.remove('h2');
      r.step(GUARD_TIME - 1);
      if (reason !== 'forfeit') {
        expect(r.result).toBeNull();
        r.step(GUARD_TIME + .1);
      }
      expect(r.result).toEqual({ team: reason === 'draw' ? null : a.team, reason: reason === 'draw' ? 'time' : reason });
    }
  });

  it('uses the real hero loadout, rejects unlearned attacks, and never hits a teammate', () => {
    const r = new ArenaMatch('golem', 2);
    const h = r.add(hero(1, 'warrior', { level: 100, skills: { whirlwind: 6 }, slots: ['whirlwind'] }));
    const enemy = r.add(hero(2));
    const ally = r.add(hero(3));
    for (const o of [h, enemy, ally]) o.x = o.z = 0;
    tick(r, 2.1);
    attack(r, h, enemy, 'fireball');
    expect(r.events.some(e => e.k === 'deny' && e.why === 'locked')).toBe(true);
    attack(r, h, enemy, 'whirlwind');
    tick(r, 1.5);
    expect(r.events.find(e => e.k === 'cast')).toMatchObject({ s: 'whirlwind', l: 6 });
    expect(enemy.hp).toBeLessThan(enemy.stats.hp);
    expect(ally.hp).toBe(ally.stats.hp);
    expect(r.view('h1').me.stats).toEqual(h.stats);
  });

  it('does not let an enemy select a hostile player for a direct heal', () => {
    const r = new ArenaMatch('golem', 68);
    const h = r.add(hero(1, 'cleric'));
    const enemy = r.add(hero(2));
    const ally = r.add(hero(3));
    h.x = ally.x = enemy.x = 0;
    ally.hp = enemy.hp = 5;
    attack(r, h, enemy, 'mend', enemy.id);
    tick(r, 1);
    expect(enemy.hp).toBe(5);
    expect(r.events.some(e => e.k === 'deny' && e.why === 'target')).toBe(true);
    attack(r, h, ally, 'mend', ally.id);
    tick(r, 1);
    expect(ally.hp).toBeGreaterThan(5);
    expect(enemy.hp).toBe(5);
  });

  it('counts a kill only once, respawns away from enemies, and keeps the free room running', () => {
    const r = new ArenaMatch('free', 9);
    const a = r.add(hero(1, 'mage'));
    const b = r.add(hero(2, 'warrior'));
    const f = a.side.foes[0];
    expect(a.side.wound(f, a, 1e6, {})).toBe(0);
    tick(r, 2.5);
    a.side.wound(f, a, 1e6, {});
    a.side.wound(f, a, 1e6, {});
    expect(a.score.kills).toBe(1);
    expect(b.score.deaths).toBe(1);
    expect(b.down).toBe(true);
    tick(r, RESPAWN_TIME + .1);
    expect(b.down).toBe(false);
    expect(b.hp).toBe(b.stats.hp);
    expect(a.side.foes[0]).not.toBe(f);
    expect(a.side.wound(a.side.foes[0], a, 100, {})).toBe(0);
    r.step(GUARD_TIME * 2);
    expect(r.result).toBeNull();
    r.remove(a.characterId);
    expect(b.side.foes).toHaveLength(0);
    expect(r.add(hero(3)).score.kills).toBe(0);
  });

  it('keeps eight heroes distinct and serializes a full roster on reconnect', () => {
    const r = new ArenaMatch('golem', 3);
    for (let i = 0; i < 8; i++) r.add(hero(i));
    expect(r.add(hero(8))).toBeNull();
    expect(r.guards.map(g => r.count(g.team))).toEqual([4,4]);
    const v = JSON.parse(JSON.stringify(r.view('h6')));
    expect(v.me.id).toBe(7);
    expect(new Set(v.u.map(row => row[0])).size).toBe(10);
    expect(v.units).toHaveLength(10);
  });

  it('runs each active class and job skill against live hero and golem targets', () => {
    const seen = new Set();
    for (const job of Object.values(SUPERIOR)) {
      for (const skill of [...classSkills(job.classId), ...jobSkills(job.id)].filter(isActive)) {
        if (seen.has(skill)) continue;
        seen.add(skill);
        const r = new ArenaMatch('golem', 7);
        const h = r.add(hero(1, job.classId, { level: 100, job: job.id, jobLevel: 70,
          skills: { [skill]: 5 }, slots: [skill], stats: { mana: 3000 } }));
        const rival = r.add(hero(2, 'warrior', { level: 100 }));
        const ally = r.add(hero(3, 'mage', { level: 100 }));
        h.x = 6;
        rival.x = 7.4;
        ally.x = 7;
        ally.hp /= 2;
        tick(r, 2.1);
        if (skill === 'giveBack') {
          h.dodgePaid = false;
          h.lastDodge = r.now;
          h.side.nearMiss(h, r.now);
        }
        attack(r, h, rival, skill, ally.id);
        tick(r, 6);
        expect(r.events.some(e => e.k === 'cast' && e.s === skill), skill).toBe(true);
        expect(r.rows().flat().every(Number.isFinite), skill).toBe(true);
        expect(() => JSON.stringify(r.events), skill).not.toThrow();
      }
    }
  });
});
