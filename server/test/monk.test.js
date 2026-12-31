import { describe, expect, it } from 'vitest';
import { asuraPower, ground, learnBlock, skillAt, spiritBlock } from '@ascension/shared';
import { duel, evenDice, of, press, run } from './support/arena.js';

const skills = { gatherSpirit: 10, throwSphere: 3, fury: 3, risingPalm: 5, asuraStrike: 5, zen: 5, skySequence: 5 };
function temple(foes = 2, zen = 5) {
  const { fight, h, foe } = duel({ party: [['monk', { skills: { ...skills, zen }, job: 'champion', level: 99, jobLevel: 70 }]], foes, dice: evenDice });
  const play = (skill, seconds = .7) => {
    press(fight, h, 'cast', fight.now, { skill, tx: 0, tz: 0 });
    return run(fight, seconds);
  };
  const count = () => fight.value(h, 'spiritOrbs');
  const give = (value = 5, time = 15) => {
    fight.give(h, 'spiritOrbs', { value, until: fight.now + 60, h });
    fight.give(h, 'fury', { value: .18, until: fight.now + time, h });
  };
  return { fight, h, foe, play, give, count };
}

describe('Monk spirit economy', () => {
  it('requires both trained skills and limits the finisher to five ranks', () => {
    const hero = { classId:'monk', jobLevel:40, level:50 };
    for (const [throwSphere, fury] of [[2,3],[3,2]]) {
      expect(learnBlock({ ...hero, skills:{ throwSphere, fury } }, 'asuraStrike')).toBe('needs');
    }
    expect(learnBlock({ ...hero, skills:{ throwSphere:3, fury:3 } }, 'asuraStrike')).toBeNull();
    expect(skillAt('asuraStrike',10)).toMatchObject({ level:5, wind:1, element:'neutral' });
    expect(spiritBlock('asuraStrike',5,true,false,0)).toBeTruthy();
    expect(spiritBlock('asuraStrike',4,true,false,100)).toBeTruthy();
  });

  it('gains once per landed basic swing, spends for Throw, and refills after Fury', () => {
    const { play, count, fight, h } = temple();
    expect(of(play('throwSphere'), 'deny')).toHaveLength(1);
    fight.accuracy = evenDice;
    for (let i=0;i<3;i++) expect(of(play('palmStrike', 1.4), 'dmg').length).toBeGreaterThan(0);
    expect(count()).toBe(1);
    play('gatherSpirit');
    expect(count()).toBe(5);
    play('throwSphere');
    expect(count()).toBe(4);
    expect(of(play('fury'), 'deny')).toHaveLength(1);
    play('risingPalm');
    expect(count()).toBe(5);
    play('fury');
    expect(count()).toBe(0);
    expect(fight.value(h,'fury')).toBeGreaterThan(0);
    play('zen');
    expect(count()).toBe(5);
  });

  it.each([[1, 6, 14, 4.89], [5, 4, 11, 3.26], [10, 2, 11, 1.63]])('Zen rank %i fills spheres without a shield and respects cooldown reduction', (rank, cd, mana, effective) => {
    expect(skillAt('zen', rank)).toMatchObject({ cd, mana, spheres: 5, aid: [{ who: 'self' }] });
    const { fight, h, play, count } = temple(1, rank);
    h.stats = { ...h.stats, attrs: { ...h.attrs, dex: 79 }, cooldown: .115 };
    const start = fight.now;
    const cast = play('zen');
    expect(of(cast, 'deny')).toHaveLength(0);
    expect(count()).toBe(5);
    expect(h.shield).toBe(0);
    expect(h.ready.zen - start).toBeCloseTo(effective, 2);
    play('fury');
    expect(count()).toBe(0);
    expect(of(play('zen', .1), 'deny')).toMatchObject([{ why: 'cooldown' }]);
    run(fight, h.ready.zen - fight.now + .05);
    expect(of(play('zen'), 'deny')).toHaveLength(0);
    expect(count()).toBe(5);
    expect(h.shield).toBe(0);
  });

  it('keeps resources on interruption and never redirects a lost target', () => {
    const { play, give, h, fight, foe, count } = temple();
    give();
    play('asuraStrike',.2);
    expect(h.casting).toBeTruthy();
    fight.cancelCast(h);
    expect(count()).toBe(5);
    expect(h.ready.asuraStrike).toBe(0);
    play('asuraStrike',.2);
    foe.x = 15;
    expect(of(run(fight,1.6),'dmg',{s:'asuraStrike'})).toHaveLength(0);
    expect(count()).toBe(5);
    expect(h.statuses.has('drained')).toBe(false);
    expect(h.z).toBe(-2);
  });

  it('rechecks Fury on release and cannot skip requirements with paid casts', () => {
    const { play, give, h, count } = temple();
    h.paid = { n:2, value:.2, until:100 };
    expect(of(play('asuraStrike'),'deny')).toHaveLength(1);
    give(5,.15);
    expect(of(play('asuraStrike',1.7),'dmg',{s:'asuraStrike'})).toHaveLength(0);
    expect(count()).toBe(5);
    expect(h.paid.n).toBe(2);
  });

  it('punches through exactly one enemy, ends Fury and exhausts mana for twenty seconds', () => {
    const { play, give, fight, h, count, foe } = temple();
    give();
    const events = play('asuraStrike',2);
    expect(of(events,'dmg',{s:'asuraStrike'})).toMatchObject([{ id: foe.id, e: 'neutral' }]);
    expect(h.z).toBeGreaterThan(foe.z + foe.radius);
    expect(of(events, 'go')).toMatchObject([{
      list: [[h.id, h.x, h.z]], asura: { x: 0, z: -2, tx: 0, tz: 0 },
    }]);
    expect(h.statuses.get('drained').until - h.jumpedAt).toBeCloseTo(20);
    expect(h.statuses.has('fury')).toBe(false);
    expect(count()).toBe(0);
    run(fight, 11);
    press(fight, h, 'cast', fight.now, { skill: 'palmStrike', tx: 0, tz: 0, yaw: Math.PI });
    expect(of(run(fight, .7), 'dmg', {s:'palmStrike', id: foe.id})).toHaveLength(1);
    expect(h.mana).toBe(0);
    run(fight, 8);
    expect(h.mana).toBeGreaterThan(0);
  });

  it('clears a large boss and remains within Palm strike range', () => {
    const { h, foe, give, play } = temple(1);
    Object.assign(foe, { boss: true, radius: 1.25 });
    give();
    play('asuraStrike', 2);
    const gap = h.z - foe.z - foe.radius;
    expect(gap).toBeGreaterThan(2);
    expect(gap).toBeLessThan(skillAt('palmStrike').r);
  });

  it('bypasses Tower armor and stays in front when a gap blocks the far side', () => {
    const hit = armor => {
      const { fight, h, foe, play, give } = temple(1);
      fight.ground = ground([
        { ax: 0, az: -2, bx: 0, bz: 0, r: 1 },
        { ax: 0, az: 1.7, bx: 0, bz: 4, r: .6 },
      ]);
      foe.armor = armor;
      give();
      const events = play('asuraStrike', 2);
      expect(h.z).toBe(-2);
      return of(events, 'dmg', { s: 'asuraStrike' })[0].n;
    };
    expect(hit(999)).toBe(hit(0));
  });

  it('can release in the short four-sphere window after a successful Champion chain', () => {
    const { play, give, fight, h, count } = temple();
    give(3);
    for (let i=0;i<3;i++) play('risingPalm');
    expect(count()).toBe(4);
    expect(h.statuses.has('openGate')).toBe(true);
    const events = play('asuraStrike',.16);
    expect(of(events,'dmg',{s:'asuraStrike'})).toHaveLength(1);
    expect(of(events, 'go')[0].asura).toBeTruthy();
    expect(fight.value(h,'spiritOrbs')).toBe(0);
  });

  it('values both mental and physical investment and the actual mana remaining', () => {
    const damage = (atk, str, int, mana) => {
      const { play, give, h } = temple(1);
      give();
      h.stats = { ...h.stats, atk };
      h.attrs = { ...h.attrs, str, int };
      h.mana = mana;
      return of(play('asuraStrike',2),'dmg',{s:'asuraStrike'})[0].n;
    };
    const low = damage(200,1,1,70);
    for (const args of [[350,1,1,70],[200,80,1,70],[200,1,80,70],[200,1,1,300]]) expect(damage(...args)).toBeGreaterThan(low);
    expect(asuraPower(1, 320, 0, 99)).toBe(3);
    expect(asuraPower(1, 450, 50, 99, true)).toBeLessThan(2);
  });
});
