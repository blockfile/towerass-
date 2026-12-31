import { describe, expect, it } from 'vitest';
import { BOULDER, GUARDS, GUARD_TIME, RESPAWN_TIME, SPAN, SUPERIOR, TICK, classSkills, isActive, jobSkills } from '@ascension/shared';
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
    a.x = enemy.x - 2;
    expect(a.side.wound(enemy, a, 100, {})).toBe(0);
    const b = room.add(hero(2));
    const friend = room.add(hero(3));
    expect(a.team).toBe(friend.team);
    expect(a.side.foes.map(f => f.id)).toEqual([b.id, enemy.id]);
    expect(room.active).toBe(true);
    a.x = 0;
    expect(a.side.wound(enemy, a, 100, {})).toBe(0);
    a.x = enemy.x - 2;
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
    a.x = r.guards[1].x - 2;
    tick(r, .1);
    expect(r.guards[1].slam).toBeGreaterThan(r.now);
    a.safe.push([r.now, r.now + 2]);
    tick(r, 2);
    expect(a.hp).toBe(a.stats.hp);
    tick(r, 5);
    expect(a.hp).toBeLessThan(a.stats.hp);
    expect(b.hp).toBe(b.stats.hp);
  });

  it('lets both teams travel over the long causeway or either flank without crossing gaps', () => {
    const [a, b] = GUARDS;
    expect(b.x - a.x).toBeGreaterThan(100);
    expect(SPAN.step(a.x, 0, b.x - a.x, 0)[0]).toBeCloseTo(b.x);
    for (const z of [-29, 29]) {
      let [x, y] = SPAN.step(-56, 0, 22, z);
      [x, y] = SPAN.step(x, y, 68, 0);
      [x, y] = SPAN.step(x, y, 22, -z);
      expect(x).toBeCloseTo(56);
      expect(y).toBeCloseTo(0);
      expect(Math.abs(SPAN.step(0, 0, 0, z)[1])).toBeLessThan(13);
    }
  });

  it('locks boulder impacts to the ground and spares allies and heroes who move clear', () => {
    const r = new ArenaMatch('golem8', 8);
    const h = r.add(hero(1)), defender = r.add(hero(2)), friend = r.add(hero(3));
    expect(h.side.ground).toBe(SPAN);
    tick(r, 3);
    const g = r.guards[1];
    h.x = defender.x = friend.x = g.x - 12;
    h.z = defender.z = friend.z = 0;
    tick(r, .1);
    expect(r.board().guards[1].boulder).toMatchObject({ x: h.x, z: 0 });
    h.x -= 5;
    tick(r, BOULDER.flight);
    expect(h.hp).toBe(h.stats.hp);
    expect(defender.hp).toBe(defender.stats.hp);
    expect(friend.hp).toBeLessThan(friend.stats.hp);
    expect(g.boulder).toBeNull();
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

  it('keeps PvP armor and ten seconds of exhaustion for Asura, with no dash on a dodge', () => {
    function strike(def, dodge = false) {
      const r = new ArenaMatch('free', 9);
      const h = r.add(hero(1, 'monk', { level: 99, job: 'champion', jobLevel: 70, skills: { fury: 3, throwSphere: 3, asuraStrike: 5 } }));
      const foe = r.add(hero(2, 'warrior', { level: 99, stats: { def, hp: 100000 } }));
      Object.assign(h, { x: 0, z: -2, trail: [] });
      Object.assign(foe, { x: 0, z: 0, trail: [] });
      tick(r, 3);
      h.side.give(h, 'spiritOrbs', { value: 5, until: 30, h });
      h.side.give(h, 'fury', { value: .18, until: 30, h });
      if (dodge) foe.safe.push([r.now, r.now + 2]);
      attack(r, h, foe, 'asuraStrike');
      tick(r, 2);
      const moves = r.events.filter(e => e.asura);
      if (dodge) {
        expect(moves).toHaveLength(0);
        expect(h.z).toBe(-2);
      } else {
        expect(moves).toHaveLength(1);
        expect(h.z).toBeGreaterThan(foe.z);
        expect(h.statuses.get('drained').until - moves[0].at).toBeCloseTo(10);
      }
      return foe.stats.hp - foe.hp;
    }
    expect(strike(0)).toBeGreaterThan(strike(500));
    expect(strike(0, true)).toBe(0);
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

  it('supports the last ally in an 8v8 match without colliding with a guardian or effect ID', () => {
    const room = new ArenaMatch('golem8', 8);
    const party = Array.from({length:16}, (_,i) => room.add(hero(i, i === 1 ? 'cleric' : 'warrior')));
    const caster = party[1], last = party.at(-1);
    expect(last.id).toBe(16);
    expect(room.add(hero(100))).toBeNull();
    expect(room.guards.map(g => room.count(g.team))).toEqual([8,8]);
    expect(new Set(room.rows().map(row => row[0]).concat(room.nextId)).size).toBe(19);
    for (const h of party) expect(Math.abs(h.x)).toBeGreaterThan(50);
    last.x = caster.x + 1;
    last.z = caster.z;
    last.hp = 5;
    attack(room, caster, last, 'mend', last.id);
    tick(room, 1);
    expect(last.hp).toBeGreaterThan(5);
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
        h.x = GUARDS[1].x - 2;
        rival.x = h.x + 1.4;
        ally.x = h.x + 1;
        ally.hp /= 2;
        tick(r, 2.1);
        if (job.classId === 'monk') {
          h.side.give(h, 'spiritOrbs', { value: 5, until: 20, h });
          if (skill === 'asuraStrike') {
            h.side.give(h, 'fury', { value: .15, until: 20, h });
            Object.assign(h.skills, { throwSphere: 3, fury: 3 });
          }
        }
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
