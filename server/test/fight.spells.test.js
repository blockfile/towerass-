import { expect, it } from 'vitest';
import { BOUND, attackRate, lent, startingAttrs } from '@ascension/shared';
import { Tactics } from '../scripts/tactics.mjs';
import { Fight } from '../src/game/fight.js';
import { cast, duel, evenDice, hero, of, press, run } from './support/arena.js';

function arena(id, dex = 0, extra = {}) {
  const stats = { speed: 100, attrs: { ...startingAttrs(), dex } };
  return duel({ dice: evenDice, party: [['mage', { level: 70, skills: { [id]: 1 }, slots: [id], stats, ...extra }]] });
}

it.each([
  ['fireball', 0, 0.4, 5.2], ['fireball', 50, .267, 4.94], ['fireball', 100, .133, 4.68],
  ['starfall', 100, .267, 11.7], ['blizzard', 100, .333, 27],
  ['cataclysm', 0, 1.2, 32], ['cataclysm', 50, .8, 30.4], ['cataclysm', 100, .4, 28.8],
  ['cataclysm', 110, .32, 28.48], ['cataclysm', 125, .3, 28],
])('%s with %i DEX separates release from cooldown', (id, dex, wind, cd) => {
  const { fight, h } = arena(id, dex);
  h.stats.speed = 130;
  cast(fight, h, id);
  const [event] = of(fight.events, 'cast');
  expect(h.casting.hit - h.casting.at).toBeCloseTo(wind, 3);
  expect(event.hit - event.at).toBeCloseTo(wind, 2);
  expect(event.ready - event.at).toBeCloseTo(cd, 3);
  expect(h.busyUntil).toBeGreaterThan(event.hit);
  expect(fight.view('h0').me.casting).toMatchObject({ s: id, hit: event.hit });
});

it.each(['fireball', 'starfall', 'blizzard', 'cataclysm', 'skyAnswers', 'midwinter'])('a dodge during %s refunds mana without creating a shot, field or late hit', (id) => {
  const { fight, h, foe } = arena(id);
  cast(fight, h, id);
  const events = run(fight, 0.1);
  expect(h.mana).toBeLessThan(h.stats.mana);
  press(fight, h, 'dodge');
  expect(h.mana).toBe(h.stats.mana);
  expect(h.ready[id]).toBeLessThanOrEqual(fight.now);
  expect(h.busyUntil).toBeLessThanOrEqual(fight.now);
  events.push(...run(fight, 4));
  expect(of(events, 'castCancel')).toHaveLength(1);
  expect(of(events, 'shots')).toEqual([]);
  expect(of(events, 'field')).toEqual([]);
  expect(foe.hp).toBe(foe.maxHp);
});

it.each([[1, .16, 3], [10, 3, 2]])('rank %i Cloudburst starts its rain and lightning timer only at release', (rank, wind, rain) => {
  const { fight, h, foe } = arena('cloudburst', 0, { job: 'stormcaller', jobLevel: 70, skills: { cloudburst: rank } });
  cast(fight, h, 'cloudburst');
  expect(h.casting.hit - fight.now).toBeCloseTo(wind);
  expect(h.ready.cloudburst - fight.now).toBeCloseTo(13);
  expect(of(run(fight, wind - .08), 'field')).toHaveLength(0);
  expect(foe.hp).toBe(foe.maxHp);
  const events = run(fight, rain);
  const [field] = of(events, 'field', { s: 'cloudburst' });
  expect(field.until - field.born).toBeCloseTo(rain);
  const ticks = of(events, 'dmg', { s: 'cloudburst' });
  expect(ticks).toHaveLength(rain * 2);
  const lightning = of(run(fight, .2), 'dmg', { s: 'cloudburst' });
  expect(lightning).toHaveLength(1);
  expect(lightning[0].n).toBeGreaterThan(ticks[0].n);
});

it('interrupting rank 10 Cloudburst refunds the cast and leaves no rain or delayed lightning', () => {
  const { fight, h, foe } = arena('cloudburst', 0, { job: 'stormcaller', jobLevel: 70, skills: { cloudburst: 10 } });
  cast(fight, h, 'cloudburst');
  run(fight, 2.8);
  expect(h.mana).toBeLessThan(h.stats.mana);
  press(fight, h, 'dodge');
  expect(h.ready.cloudburst).toBeLessThanOrEqual(fight.now);
  expect(h.mana).toBe(h.stats.mana);
  const events = run(fight, 4);
  expect(of(events, 'castCancel')).toHaveLength(1);
  expect(of(events, 'field')).toHaveLength(0);
  expect(foe.hp).toBe(foe.maxHp);
});

it('a failed dodge leaves the cast intact and a dodge after release cannot refund a falling spell', () => {
  const { fight, h, foe } = arena('cataclysm', 100);
  const at = fight.now;
  cast(fight, h, 'cataclysm');
  h.charges = 0;
  h.chargeAt = at + 10;
  run(fight, 0.3);
  press(fight, h, 'dodge');
  expect(of(run(fight, 0.15), 'deny')).toHaveLength(1);
  h.charges = 1;
  press(fight, h, 'dodge');
  expect(h.ready.cataclysm - at).toBeCloseTo(28.8);
  expect(h.mana).toBeLessThan(h.stats.mana);
  run(fight, 0.35);
  expect(foe.hp).toBe(foe.maxHp);
  run(fight, 0.1);
  expect(foe.hp).toBeLessThan(foe.maxHp);
});

it('a cancelled Fire Bolt cannot open a Stormcaller chain or build heat', () => {
  const { fight, h } = arena('fireball', 0, { job: 'stormcaller', jobLevel: 60, skills: { fireball: 5, threeFires: 1, whiteHeat: 2 } });
  cast(fight, h, 'fireball');
  run(fight, 0.1);
  press(fight, h, 'dodge');
  run(fight, 0.5);
  expect(h.heat).toBe(0);
  expect(fight.view('h0').me.freeCasts).toEqual({});
  press(fight, h, 'cast', fight.now, { skill: 'fireball' });
  run(fight, h.casting.hit - fight.now + .1);
  expect(h.heat).toBe(1);
  expect(fight.view('h0').me.freeCasts.fireball.kind).toBe('chain');
});

it('a Perfect Dodge answer stays free and instant', () => {
  const { fight, h } = arena('fireball', 100, { jobLevel: 30 });
  fight.reward(h, 'dodge', true);
  cast(fight, h, 'fireball');
  const [event] = of(fight.events, 'cast');
  expect(event.hit - event.at).toBeLessThan(0.03);
  expect(h.mana).toBe(h.stats.mana);
  expect(fight.view('h0').me.casting).toBeFalsy();
});

it('a borrowed Fire Bolt uses the borrower’s DEX and stays interruptible', () => {
  const id = lent('fireball');
  const { fight, h } = duel({ party: [['warrior', { level: 65, skills: { [id]: 5 }, slots: [id], stats: { attrs: { ...startingAttrs(), dex: 50 } } }]] });
  cast(fight, h, id);
  const [event] = of(fight.events, 'cast');
  expect(event.hit - event.at).toBeCloseTo(1.037, 3); // Native rank 5 with 50 DEX.
  press(fight, h, 'dodge');
  expect(of(run(fight, 1), 'shots')).toEqual([]);
});

it.each([['judgement', .133], ['daybreak', .2], ['callBack', .2]])('cleric %s can be interrupted and uses DEX', (id, wind) => {
  const { fight, h } = duel({ party: [['cleric', { level: 70, skills: { [id]: 1 }, slots: [id], stats: { attrs: { ...startingAttrs(), dex: 100 } } }], 'mage'] });
  if (id === 'callBack') fight.fall(fight.heroes[1]);
  cast(fight, h, id, id === 'callBack' ? fight.heroes[1] : undefined);
  const [event] = of(fight.events, 'cast');
  expect(h.casting.hit - h.casting.at).toBeCloseTo(wind, 3);
  expect(event.hit - event.at).toBeCloseTo(wind, 2);
  press(fight, h, 'dodge');
  expect(of(run(fight, 1), 'castCancel')).toHaveLength(1);
  expect(fight.heroes[1].down).toBe(id === 'callBack');
});

it('a fallen caster cannot finish the cast after being raised', () => {
  const { fight, h } = duel({ party: [['mage', { skills: { fireball: 1 } }], 'cleric'] });
  cast(fight, h, 'fireball');
  fight.fall(h);
  fight.raise(h);
  expect(of(run(fight, 1), 'shots')).toEqual([]);
});

it('a successful parry cannot shorten an ongoing spell below its release time', () => {
  const { fight, h } = arena('cataclysm');
  cast(fight, h, 'cataclysm');
  fight.freeAfterParry(h, fight.now + 0.2);
  expect(h.busyUntil).toBeGreaterThan(fight.now + 1.2);
});

it.each([
  ['warrior', 1.1765], ['assassin', 1.7341], ['mage', 1.2550],
  ['cleric', 1.1367], ['bard', 1.3462], ['archer', 1.3200],
])('%s attacks faster with AGI and matches the rate in the stat preview', (classId, low) => {
  for (const [agi, rate] of [[0, low], [99, 1 / 0.14], [100, 1 / 0.14]]) {
    const { fight, h } = duel({ party: [[classId, { level: 99, jobLevel: 1, attrs: { ...startingAttrs(), agi } }]] });
    cast(fight, h, h.basic);
    expect(1 / (h.busyUntil - fight.now)).toBeCloseTo(rate, 3);
    expect(attackRate(classId, h.stats)).toBeCloseTo(rate, 3);
  }
});

it('cancelling a cast keeps the Elsewhere recovery on both sides', () => {
  const { fight, h } = arena('blizzard');
  h.bound.space = { id: 'elsewhere', ...BOUND.elsewhere.at };
  cast(fight, h, 'blizzard');
  run(fight, 0.15);
  press(fight, h, 'dodge', fight.now, { dx: 1 });
  const [cancel] = of(fight.events, 'castCancel');
  expect(h.busyUntil - fight.now).toBeCloseTo(0.2);
  expect(cancel.busy).toBeCloseTo(h.busyUntil, 3);
});

it('leaving a cleared labyrinth room ends a pending spell without a field in the corridor', () => {
  const fight = new Fight({ floorId: 1, day: 20431, seed: 78, difficultyId: 'normal',
    heroes: [hero(0, 'mage', { level: 70, skills: { blizzard: 1 }, slots: ['blizzard'] }), hero(1)] });
  run(fight, 1.7);
  fight.enter({ room: 0, list: [] });
  run(fight, 1.2);
  const [h] = fight.heroes;
  cast(fight, h, 'blizzard', h);
  expect(of(fight.events, 'cast')).toHaveLength(1);
  for (const foe of fight.foes) fight.kill(foe);
  const events = run(fight, 1.5);
  expect(fight.stage).toBe('way');
  expect(fight.fields.map((field) => field.skill.id)).toEqual([]);
  expect(of(events, 'castCancel')).toHaveLength(1);
  expect(h.mana).toBe(h.stats.mana);
});

it('restores a paid borrowed spell and tells the client it can be cast again without mana', () => {
  const id = lent('fireball');
  const { fight, h } = duel({ party: [['assassin', { level: 65, skills: { [id]: 5 }, slots: [id] }]] });
  h.paid = { n: 3, until: fight.now + 5, value: 0.2 };
  h.mana = 0;
  run(fight, 0.1);
  press(fight, h, 'cast', fight.now, { skill: id });
  run(fight, 0.1);
  expect(h.paid.n).toBe(2);
  press(fight, h, 'dodge');
  expect(h.paid.n).toBe(3);
  const [free] = of(run(fight, 0.1), 'freeCasts');
  expect(free?.freeCasts[id]?.kind).toBe('paid');
  expect(h.mana).toBeLessThan(10);
});

it('a dodge received after the spell has already launched never duplicates a refund', () => {
  const { fight, h } = arena('fireball');
  const t = fight.now;
  cast(fight, h, 'fireball');
  const events = run(fight, 0.44);
  press(fight, h, 'dodge', t + 0.37);
  events.push(...run(fight, 0.3));
  expect(of(events, 'shots')).toHaveLength(1);
  expect(of(events, 'castCancel')).toEqual([]);
  expect(h.ready.fireball).toBeGreaterThan(fight.now);
});

it('balance simulations prefer the same spell more when it takes less time to cast', () => {
  function value(dex) {
    const { fight, h, foe } = arena('cataclysm', dex);
    const bot = new Tactics(fight, h, { combos: false });
    return bot.options(h, foe).find((o) => o.skill.id === 'cataclysm').worth;
  }
  expect(value(100)).toBeGreaterThan(value(0));
});

it.each([['skyAnswers', 1, 7], ['skyAnswers', 10, 9], ['fallingShelf', 1, 3], ['fountain', 5, 3]])(
  '%s rank %i holds the caster until every pulse lands', (id, rank, pulses) => {
    const job = { fountain: 'wellkeeper', skyAnswers: 'stormcaller', fallingShelf: 'winterwright' }[id];
    const { fight, h, foe } = duel({ dice: evenDice, party: [[id === 'fountain' ? 'cleric' : 'mage',
      { level: 70, job, jobLevel: 70, skills: { [id]: rank }, slots: [id], attrs: { ...startingAttrs(), dex: 50 } }]] });
    cast(fight, h, id);
    const event = h.casting.event;
    const events = run(fight, event.hit - fight.now + .05);
    expect(foe.hp).toBeLessThan(foe.maxHp);
    expect(h.busyUntil).toBeGreaterThan(event.channelUntil);
    expect(fight.view('h0').me.casting).toMatchObject({ s: id, channelUntil: event.channelUntil });
    press(fight, h, 'cast', fight.now, { skill: h.basic });
    events.push(...run(fight, 4));
    expect(of(events, 'deny', { why: 'busy' })).toHaveLength(1);
    expect(of(events, 'dmg', { by: h.id, id: foe.id, s: id })).toHaveLength(pulses);
    expect(h.casting).toBeNull();
  },
);

it.each(['dodge', 'hit'])('%s stops future pulses only and keeps the spent mana and cooldown', (cause) => {
  const { fight, h, foe } = arena('skyAnswers');
  cast(fight, h, 'skyAnswers');
  run(fight, .9);
  const hp = foe.hp;
  const ready = h.ready.skyAnswers;
  const mana = h.mana;
  if (cause === 'hit') fight.hurt(h, .25, foe, fight.now);
  else press(fight, h, 'dodge');
  expect(h.casting).toBeNull();
  expect(h.mana).toBe(mana);
  expect(h.ready.skyAnswers).toBe(ready);
  expect(h.busyUntil).toBeLessThanOrEqual(fight.now);
  const events = run(fight, 4);
  expect(of(events, 'castCancel')).toMatchObject([{ ready, interrupted: cause === 'hit' }]);
  expect(foe.hp).toBe(hp);
});

it('direct HP damage breaks preparation, while shields and indirect losses protect the cast', () => {
  const { fight, h, foe } = arena('cataclysm');
  cast(fight, h, 'cataclysm');
  fight.lose(h, 2, foe.id, { dot: 'burn' });
  fight.shield(h, 1000, 2);
  fight.hurt(h, .25, foe, fight.now);
  expect(h.casting).toBeTruthy();
  run(fight, .45);
  h.shield = 0;
  h.mercyUntil = 0;
  fight.hurt(h, .25, foe, fight.now);
  expect(h.casting).toBeNull();
  expect(h.ready.cataclysm).toBe(0);
  expect(h.mana).toBe(h.stats.mana);
  expect(of(run(fight, 2), 'dmg', { by: h.id })).toHaveLength(0);
});

it('Silver fountain restores allies inside each ripple, then stops healing when interrupted', () => {
  const { fight, h, foe } = duel({ dice: evenDice, party: [['cleric', { level: 70, job: 'wellkeeper', jobLevel: 70, skills: { fountain: 1 } }], 'warrior'] });
  const ally = fight.heroes[1];
  ally.hp *= .4;
  const before = ally.hp;
  cast(fight, h, 'fountain');
  run(fight, .6);
  expect(ally.hp).toBeGreaterThan(before);
  expect(foe.statuses.has('wet')).toBe(true);
  const afterOne = ally.hp;
  run(fight, .6);
  expect(ally.hp).toBeGreaterThan(afterOne);
  press(fight, h, 'dodge');
  expect(of(run(fight, 1), 'heal', { by: h.id })).toEqual([]);
});
