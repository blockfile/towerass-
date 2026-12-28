import { expect, it } from 'vitest';
import { JUMP_TIME, SPRINT, TICK } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { duel, hero, of, press, run } from './support/arena.js';

function corridor() {
  const fight = new Fight({ floorId: 1, difficultyId: 'normal', heroes: [hero(0)], day: 20600, seed: 1 });
  run(fight, 1.7);
  expect(fight.stage).toBe('way');
  return { fight, h: fight.heroes[0] };
}

it('allows one jump at a time in a passage, without consuming dodge or granting protection', () => {
  const { fight, h } = corridor();
  const charges = h.charges;
  press(fight, h, 'jump');
  press(fight, h, 'jump');
  expect(of(run(fight, JUMP_TIME + TICK), 'jump')).toHaveLength(1);
  expect(h.charges).toBe(charges);
  expect(h.safe).toHaveLength(0);
  press(fight, h, 'jump');
  expect(of(run(fight, TICK), 'jump')).toHaveLength(1);
});

it('only increases legal movement speed on the way to a room', () => {
  function movement({ fight, h }, sprint) {
    h.movedAt = fight.now - .08;
    h.slack = 0;
    const before = h.z;
    press(fight, h, 'in', fight.now, { z: before - 4, sprint });
    return before - h.z;
  }
  expect(movement(corridor(), true)).toBeCloseTo(movement(corridor(), false) * SPRINT);
  expect(movement(duel(), true)).toBeCloseTo(movement(duel(), false));
  const { fight, h } = duel();
  press(fight, h, 'jump');
  expect(of(run(fight, TICK), 'jump')).toHaveLength(0);
});

const support = () => duel({ party: [['cleric', { skills: { renewal: 1, blessing: 1, callBack: 1 } }], 'archer', 'warrior'] });
const help = (fight, h, skill, allyId) => press(fight, h, 'cast', fight.now, { skill, allyId, tx: h.x, tz: h.z });

it('sends a heal or buff to the selected ally in a crowd, even after they move', () => {
  const { fight, h } = support();
  const [, a, b] = fight.heroes;
  a.hp = 1;
  b.hp = 10;
  Object.assign(b, { x: a.x, z: a.z });
  help(fight, h, 'mend', b.id);
  b.x += 3;
  expect(of(run(fight, .7), 'cast')[0].allyId).toBe(b.id);
  expect(a.hp).toBe(1);
  expect(b.hp).toBeGreaterThan(10);
  help(fight, h, 'renewal', a.id);
  run(fight, .6);
  expect(a.statuses.has('regen')).toBe(true);
  expect(b.statuses.has('regen')).toBe(false);
});

it('refuses invalid manual targets before paying and does not retarget a failed heal', () => {
  const { fight, h, foe } = support();
  const [, a, b] = fight.heroes;
  const before = h.mana;
  help(fight, h, 'mend', foe.id);
  a.down = true;
  help(fight, h, 'mend', a.id);
  b.x = 30;
  help(fight, h, 'mend', b.id);
  expect(h.mana).toBe(before);
  expect(h.ready.mend).toBeFalsy();
  a.down = false;
  a.hp = 1;
  b.x = 1;
  help(fight, h, 'mend', b.id);
  b.x = 30;
  run(fight, .6);
  expect(a.hp).toBe(1);
});

it('directs a buff and a revival to the selected hero only', () => {
  const { fight, h } = support();
  const [, a, b] = fight.heroes;
  help(fight, h, 'blessing', b.id);
  run(fight, .6);
  expect(a.statuses.size).toBe(0);
  expect(h.statuses.size).toBe(0);
  expect(b.statuses.has('consecrated')).toBe(true);
  a.down = b.down = true;
  h.mana = h.stats.mana;
  help(fight, h, 'callBack', b.id);
  run(fight, 1);
  expect(a.down).toBe(true);
  expect(b.down).toBe(false);
});
