import { expect, it } from 'vitest';
import { duel } from './support/arena.js';

it('keeps travel out of the bonus and exposes the same timer after rejoining', () => {
  const { fight, foe, h } = duel();
  fight.walked = 42;
  fight.now = 492;
  fight.setStage('wave');
  expect(fight.events.at(-1)).toMatchObject({ k: 'stage', walked: 42 });
  expect(fight.view(h.characterId).walked).toBe(42);
  const hit = (info) => {
    const hp = foe.hp;
    fight.wound(foe, h, 100, info);
    return hp - foe.hp;
  };
  expect(hit({})).toBe(100);
  fight.now += 30;
  expect(hit({})).toBe(175);
  expect(hit({ dot: 'poison' })).toBe(175);
  expect(h.tally.damage).toBe(450);
});

it('never kills the boss or awards loot just because time passed', () => {
  const { fight, h } = duel({ floorId: 100 });
  fight.setStage('boss');
  const boss = fight.boss = fight.spawn(fight.floor.boss, 0, 0, 0);
  boss.restUntil = Infinity;
  fight.step(605);
  expect(boss.hp).toBe(boss.maxHp);
  expect(fight.result).toBeFalsy();
  fight.wound(boss, h, 100, {});
  expect(boss.maxHp - boss.hp).toBeGreaterThan(100);
});
