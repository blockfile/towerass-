import { describe, expect, it } from 'vitest';
import { attackStat, skillAt, skillOf } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { cast, duel, evenDice, hero, of, run } from './support/arena.js';

function arena(skills = {}, foes = 1) {
  return duel({ party: [['necromancer', { skills }]], foes, dice: evenDice });
}
const attacks = events => of(events, 'dmg', { s: 'raiseDead' });

describe('Necromancer', () => {
  const roster = (fight, index = 0) => fight.view('h0').units[index].st.find(s => s.s === 'wraith');

  it('replaces an opening shade with actual party kills and keeps their identities on reconnect', () => {
    const { fight, h } = duel({ floorId: 1, party: [['necromancer', { jobLevel: 30 }], 'warrior'], foes: 3 });
    const [a, b, live] = fight.foes;
    cast(fight, h, 'raiseDead');
    run(fight, .7);
    expect(roster(fight).raised).toEqual([{ id: 0, enemyId: a.enemyId }]);
    fight.wound(b, fight.heroes[1], 1e10, { final: true });
    fight.kill(b);
    const [change] = of(run(fight, .1), 'st', { s: 'wraith' });
    expect(change.raised).toMatchObject([{ id: b.id, enemyId: b.enemyId, x: b.x, z: b.z }]);
    fight.kill(a);
    fight.setOnline('h0', false);
    run(fight, .1);
    fight.setOnline('h0', true);
    expect(roster(fight).raised.map(m => m.enemyId)).toEqual([b.enemyId, a.enemyId]);
    expect(new Set(attacks(run(fight, 2.6)).map(e => e.summon))).toEqual(new Set([a.id, b.id]));
    expect(fight.foes).toEqual([live]);
    expect(fight.heroes).toHaveLength(2);
    expect(fight.defeated).toEqual([b.enemyId, a.enemyId]);
  });

  it.each([[1, null, 1], [15, null, 2], [30, null, 3], [41, 'lich', 4], [70, 'lich', 5], [70, 'harbinger', 3]])(
    'raises only the latest bodies at job %i (%s), capped at %i', (jobLevel, job, cap) => {
      const { fight, h } = duel({ party: [['necromancer', { jobLevel, job }]], foes: 7 });
      const killed = fight.foes.slice(0, 6);
      killed.forEach(f => fight.kill(f));
      const expected = killed.slice(-cap).map(f => f.id);
      for (let castNumber = 0; castNumber < 2; castNumber++) {
        cast(fight, h, 'raiseDead');
        const hits = attacks(run(fight, 3.1));
        expect(roster(fight).raised.map(m => m.id)).toEqual(expected);
        expect(new Set(hits.map(e => e.summon))).toEqual(new Set(expected));
        expect(hits.every(e => e.by === h.id && e.id === fight.foes[0].id)).toBe(true);
      }
    });

  it('gives a full Lich formation 40% more sustained summon damage, shared among the five', () => {
    function cycle(job) {
      const { fight, h } = duel({ party: [['necromancer', { job, jobLevel: 70, stats: { matk: 1000 } }]], foes: 6 });
      if (job) fight.foes.slice(0, 5).forEach(f => fight.kill(f));
      cast(fight, h, 'raiseDead');
      return attacks(run(fight, 2.94)).reduce((n, hit) => n + hit.n, 0);
    }
    expect(cycle('lich') / cycle(null)).toBeCloseTo(1.4, 1);
  });

  it('pauses across real labyrinth gates and the stairs, and can recall the same kills on the boss', () => {
    const fight = new Fight({ floorId: 1, difficultyId: 'normal', heroes: [hero(0, 'necromancer', { jobLevel: 30 })], seed: 78, day: 20431 });
    const h = fight.heroes[0];
    run(fight, 1.7);
    const lost = [];
    for (let i = 0; i < fight.lab.need; i++) {
      fight.enter({ room: 0, list: [] });
      if (i === 0) cast(fight, h, 'raiseDead');
      run(fight, .65);
      for (const f of fight.foes) {
        lost.push(f.enemyId);
        fight.kill(f);
      }
      expect(fight.stage).toBe('way');
      run(fight, 16);
      expect(roster(fight).until).toBeNull();
      expect(roster(fight).raised.map(m => m.enemyId)).toEqual(lost.slice(-3));
    }
    fight.enter({ room: 0, list: [] });
    expect(attacks(run(fight, 4))).toHaveLength(0);
    const boss = fight.boss;
    Object.assign(boss, { hp: 1e8, maxHp: 1e8, restUntil: Infinity, speed: 0 });
    expect(attacks(run(fight, 1)).length).toBeGreaterThan(0);
    run(fight, 12);
    expect(roster(fight)).toBeUndefined();
    cast(fight, h, 'raiseDead');
    run(fight, .7);
    expect(roster(fight).raised.map(m => m.enemyId)).toEqual(lost.slice(-3));
    fight.kill(boss);
    expect(fight.fallen.some(m => m.id === boss.id)).toBe(false);
    expect(fight.result.defeated).toEqual([...lost, boss.enemyId]);
  });

  it('uses a local shade on direct stair entry until the party kills a boss reinforcement', () => {
    const fight = new Fight({ floorId: 100, difficultyId: 'legendary', from: 'stair', heroes: [hero(0, 'necromancer')], seed: 78 });
    run(fight, 2);
    cast(fight, fight.heroes[0], 'raiseDead');
    run(fight, 2.4);
    const [shade] = roster(fight).raised;
    expect(shade.id).toBe(0);
    expect(fight.floor.minions).toContain(shade.enemyId);
    const add = fight.spawn(fight.floor.minions[1], 0, 0);
    fight.kill(add);
    expect(roster(fight).raised).toMatchObject([{ id: add.id, enemyId: add.enemyId }]);
    expect(fight.defeated).toEqual([]);
  });

  it('keeps the formations of all eight Liches independent without generating more loot rolls', () => {
    const party = Array.from({ length: 8 }, () => ['necromancer', { job: 'lich', jobLevel: 70 }]);
    const { fight } = duel({ party, floorId: 100, foes: 7 });
    for (const h of fight.heroes) cast(fight, h, 'raiseDead');
    run(fight, 1);
    const fallen = fight.foes.slice(0, 5);
    for (const f of fallen) fight.kill(f);
    fight.setOnline('h0', false);
    const hits = attacks(run(fight, 3));
    expect(hits.some(hit => hit.by === fight.heroes[0].id)).toBe(false);
    for (const h of fight.heroes.slice(1)) {
      expect(new Set(hits.filter(e => e.by === h.id).map(e => e.summon))).toEqual(new Set(fallen.map(f => f.id)));
    }
    expect(fight.heroes).toHaveLength(8);
    expect(fight.defeated).toEqual(fallen.map(f => f.enemyId));
  });

  it('summons without a corpse, follows on reconnect and expires without adding a party member', () => {
    const { fight, foe, h } = arena();
    cast(fight, h, 'raiseDead');
    const hits = attacks(run(fight, 2.25));
    expect(hits).toHaveLength(2);
    expect(hits[0]).toMatchObject({ by: h.id, id: foe.id, e: 'shadow' });
    expect(fight.heroes).toHaveLength(1);
    expect(fight.view('h0').units[0].st).toContainEqual(expect.objectContaining({ s: 'wraith' }));
    fight.setOnline('h0', false);
    expect(attacks(run(fight, 2))).toHaveLength(0);
    fight.setOnline('h0', true);
    expect(attacks(run(fight, .1))).toHaveLength(1);
    run(fight, 7);
    expect(h.statuses.has('wraith')).toBe(false);
    expect(attacks(run(fight, 2))).toHaveLength(0);
  });

  it('respects reach, the boss entrance and a single bond on refresh', () => {
    const { fight, foe, h } = arena();
    foe.boss = true;
    foe.inertUntil = fight.now + 2;
    cast(fight, h, 'raiseDead');
    expect(attacks(run(fight, 1.9))).toHaveLength(0);
    // Both units stay inside the arena while the gap exceeds spirit range.
    h.x = -9;
    foe.x = 9;
    expect(attacks(run(fight, 1))).toHaveLength(0);
    foe.x = 0;
    h.x = 0;
    expect(attacks(run(fight, 1))).toHaveLength(1);
    cast(fight, h, 'raiseDead');
    run(fight, .65);
    expect(attacks(run(fight, 2.4))).toHaveLength(2);
    h.down = true;
    expect(attacks(run(fight, 2))).toHaveLength(0);
  });

  it('prioritizes cursed enemies, switches targets and credits the owner', () => {
    const { fight, h } = arena({}, 2);
    const [near, far] = fight.foes;
    far.def = near.def;
    far.armor = near.armor;
    fight.grant(far, { id: 'cursed', value: .3, time: 5 }, h);
    cast(fight, h, 'raiseDead');
    const [first] = attacks(run(fight, 1));
    expect(first.id).toBe(far.id);
    fight.strip(far, 'cursed');
    const [second] = attacks(run(fight, 1.2));
    expect(second.id).toBe(near.id);
    expect(Math.abs(first.n - second.n * 1.25)).toBeLessThanOrEqual(1);
    expect(h.tally.damage).toBe(first.n + second.n);
  });

  it('uses INT and M.ATK even for poison, and Soul keeper improves summon damage', () => {
    const summon = (skills, atk, matk) => {
      const { fight, h } = arena(skills);
      Object.assign(h.stats, { atk, matk });
      cast(fight, h, 'raiseDead');
      return attacks(run(fight, 1))[0].n;
    };
    expect(attackStat(skillAt('graveMist'))).toBe('matk');
    expect(attackStat(skillAt('raiseDead'))).toBe('matk');
    const spirit = int => skillOf({ attrs: { int }, skills: { raiseDead: 1 } }, 'raiseDead').aid[0].grant[0].value;
    expect(spirit(99)).toBeGreaterThan(spirit(1));
    const normal = summon({}, 50, 400);
    expect(summon({}, 100, 400)).toBe(normal);
    expect(summon({}, 50, 500)).toBeGreaterThan(normal);
    expect(summon({ soulKeeper: 5 }, 50, 400)).toBeGreaterThan(normal * 1.2);
  });

  it('limits Soul harvest to one mana refund per two seconds across pierced foes', () => {
    function shoot(cursed) {
      const { fight, h } = arena({ soulBolt: 10 }, 2);
      for (const foe of fight.foes) {
        foe.x = 0;
        if (cursed) fight.grant(foe, { id: 'cursed', value: .2, time: 6 }, h);
      }
      cast(fight, h, 'soulBolt');
      h.mana = 0;
      run(fight, .87);
      const first = h.mana;
      cast(fight, h, 'soulBolt');
      h.mana = 0;
      run(fight, .87);
      return { first, second: h.mana, max: h.stats.mana };
    }
    const normal = shoot(false), extra = shoot(true);
    expect(extra.first - normal.first).toBeCloseTo(extra.max * .01);
    expect(extra.second).toBeCloseTo(normal.second);
  });

  it('keeps damage and healing on the released pulses of Soul siphon', () => {
    const { fight, h } = arena({ soulSiphon: 1 }, 3);
    h.hp = h.stats.hp / 2;
    cast(fight, h, 'soulSiphon');
    expect(of(run(fight, .25), 'dmg')).toHaveLength(0);
    expect(of(run(fight, 2.4), 'dmg', { s: 'soulSiphon' }).length).toBeGreaterThanOrEqual(4);
    expect(h.hp - h.stats.hp / 2).toBeCloseTo(h.stats.hp * .012 * 4, -1);
  });
});
