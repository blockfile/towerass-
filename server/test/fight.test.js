import { describe, expect, it } from 'vitest';
import {
  ANSWER, BREAK, CLASS_IDS, DIFFICULTY_IDS, DODGE, FLOORS, GRACE, ITEM_TEMPLATES, MAX_REWIND, PATTERNS, ROOM_REVIVE_HP, Rng, SCORE, TICK, difficultyOf, farmingFactor, floorOf, leadOf, moveSpeed, recommendedParty, winPays,
} from '@ascension/shared';
import { clientMessage, FIGHT_INPUT } from '../src/net/messages.js';
import { Fight } from '../src/game/fight.js';
import { rollRewards } from '../src/game/loot.js';
import { playFight } from '../scripts/balance.mjs';
import { ALL_BUILDS } from '../scripts/career.mjs';
import { BLOW, duel, hero, press, run, throwBlow, until } from './support/arena.js';

describe('answering a blow', () => {
  it('hits a hero who does nothing, a moment after it lands', () => {
    const d = duel();
    const b = throwBlow(d);
    until(d.fight, b.hit + GRACE - TICK);
    expect(d.h.skill.hits).toBe(0);
    until(d.fight, b.hit + GRACE + TICK * 2);
    expect(d.h.skill.hits).toBe(1);
    expect(d.h.hp).toBeLessThan(d.h.stats.hp);
  });

  it('a dodge right after the flash is perfect: Focus, HP and the charge back', () => {
    const d = duel();
    d.h.hp *= 0.5;
    const before = d.h.hp;
    const b = throwBlow(d);
    until(d.fight, b.flash + 0.2);
    press(d.fight, d.h, 'dodge', b.flash + 0.2);
    const events = until(d.fight, b.hit + GRACE + 0.1);
    expect(events.find((e) => e.k === 'evade')).toMatchObject({ id: 1, perfect: true, ms: 200 });
    expect(d.h.skill).toMatchObject({ hits: 0, dodges: 1, perfectDodges: 1, samples: 1 });
    expect(d.h.charges).toBe(DODGE.charges);
    expect(d.h.statuses.has('focus')).toBe(true);
    expect(d.h.hp).toBeGreaterThan(before);
  });

  it('a slower dodge still works, but is not perfect', () => {
    const d = duel({ floorId: 1 });
    const b = throwBlow(d);
    const at = b.flash + ANSWER.perfect + 0.1;
    until(d.fight, at);
    press(d.fight, d.h, 'dodge', at);
    until(d.fight, b.hit + GRACE + 0.1);
    expect(d.h.skill).toMatchObject({ hits: 0, dodges: 1, perfectDodges: 0 });
    expect(d.h.charges).toBe(DODGE.charges - 1);
  });

  it('dodging before the flash fails', () => {
    const d = duel();
    const b = throwBlow(d);
    until(d.fight, b.flash - 0.2);
    press(d.fight, d.h, 'dodge', b.flash - 0.2);
    until(d.fight, b.hit + GRACE + 0.1);
    expect(d.h.skill).toMatchObject({ hits: 1, dodges: 0 });
  });

  it('a parry cancels the blow for the whole party and fills the Break bar', () => {
    const d = duel({ classes: ['warrior', 'mage'] });
    const b = throwBlow(d, { ...BLOW, parry: true });
    until(d.fight, b.flash + 0.15);
    press(d.fight, d.h, 'parry', b.flash + 0.15);
    const events = until(d.fight, b.hit + GRACE + 0.1);
    expect(events.find((e) => e.k === 'parried')).toMatchObject({ id: 1, by: d.foe.id, perfect: true });
    expect(d.fight.heroes.map((h) => h.skill.hits)).toEqual([0, 0]);
    expect(d.foe.brokenUntil || d.foe.poise).toBeGreaterThan(0);
  });

  it('red blows cannot be parried', () => {
    const d = duel();
    const b = throwBlow(d);
    until(d.fight, b.flash + 0.1);
    press(d.fight, d.h, 'parry', b.flash + 0.1);
    until(d.fight, b.hit + GRACE + 0.1);
    expect(d.h.skill).toMatchObject({ hits: 1, parries: 0 });
  });

  it('mashing parry never works: the first early press gives the blow away', () => {
    for (let seed = 0; seed < 20; seed++) {
      const d = duel({ floorId: 1, seed });
      const b = throwBlow(d, { ...BLOW, hold: [0.3, 1.4], parry: true });
      while (d.fight.now < b.hit + GRACE + 0.1) {
        d.fight.step(d.fight.now + TICK);
        press(d.fight, d.h, 'parry', d.fight.now);
      }
      expect(d.h.skill).toMatchObject({ hits: 1, parries: 0 });
    }
  });

  it('counts a press made in time that arrives after the blow landed', () => {
    const d = duel();
    const b = throwBlow(d);
    until(d.fight, b.hit + 0.08);
    press(d.fight, d.h, 'dodge', b.hit - 0.02);
    until(d.fight, b.hit + GRACE + 0.1);
    expect(d.h.skill.hits).toBe(0);
  });

  it('does not believe a press dated further back than the network explains', () => {
    const d = duel({ floorId: 1 });
    const b = throwBlow(d);
    const now = b.flash + 0.45;
    until(d.fight, now);
    press(d.fight, d.h, 'dodge', b.flash + 0.01);
    expect(d.h.skill.reaction).toBeGreaterThanOrEqual(Math.floor((0.45 - MAX_REWIND) * 1000) - 34);
  });

  it('whoever dodges a slam has also cleared its ring', () => {
    const d = duel();
    const b = throwBlow(d, { ...BLOW, wave: { speed: 9, width: 0.7, dmg: 1 } });
    until(d.fight, b.flash + 0.2);
    press(d.fight, d.h, 'dodge', b.flash + 0.2);
    until(d.fight, b.hit + 1.5);
    expect(d.h.skill.hits).toBe(0);
  });

  it('every attack leaves time to react, on every floor', () => {
    for (const p of Object.values(PATTERNS)) for (const s of p.steps) expect(s.hold[0]).toBeLessThanOrEqual(s.hold[1]);
    for (const f of FLOORS) expect(leadOf(f.id)).toBeGreaterThan(ANSWER.perfect);
  });
});

describe('movement', () => {
  it('follows honest movement and pulls back a hero who moves too fast', () => {
    const { fight, h } = duel();
    const speed = moveSpeed(h.stats);
    const x0 = h.x;
    for (let i = 1; i <= 30; i++) {
      fight.step(fight.now + TICK);
      fight.input('h0', { t: 'in', x: x0 + speed * TICK * i, z: h.z, yaw: 0, at: fight.now });
    }
    expect(h.x).toBeCloseTo(x0 + speed, 1);
    fight.input('h0', { t: 'in', x: -11, z: h.z, yaw: 0, at: fight.now });
    expect(h.x).toBeGreaterThan(0);
    expect(fight.step(fight.now + TICK).some((e) => e.k === 'pull')).toBe(true);
  });

  it('never lets a hero cover more ground than walking and dodging allow, whatever the client claims', () => {
    const { fight, h } = duel();
    let far = 0;
    let [x, z] = [h.x, h.z];
    const rng = new Rng(3);
    const t0 = fight.now;
    while (fight.now < t0 + 6) {
      fight.step(fight.now + TICK);
      fight.input('h0', { t: rng.chance(0.2) ? 'dodge' : 'in', x: rng.range(-12, 12), z: rng.range(-12, 12), yaw: 0, dx: 1, dz: 0, at: fight.now + rng.range(-1, 1) });
      far += Math.hypot(h.x - x, h.z - z);
      [x, z] = [h.x, h.z];
    }
    const dodges = DODGE.charges + 6 / DODGE.recharge + 1;
    expect(far).toBeLessThan(moveSpeed(h.stats) * 1.08 * 6.5 + dodges * (DODGE.distance + 0.2) + 3);
  });
});

describe('skills', () => {
  it('spends mana, starts the cooldown and refuses a second cast', () => {
    const { fight, foe, h } = duel();
    const mana = h.mana;
    press(fight, h, 'cast', fight.now, { skill: 'shieldBash' });
    expect(h.mana).toBeLessThan(mana);
    const hp = foe.hp;
    run(fight, 0.8);
    expect(foe.hp).toBeLessThan(hp);
    press(fight, h, 'cast', fight.now, { skill: 'shieldBash' });
    expect(run(fight, 0.1).find((e) => e.k === 'deny')).toMatchObject({ what: 'shieldBash', why: 'cooldown' });
  });

  it('refuses skills of other classes and locked ones', () => {
    const fight = new Fight({ floorId: 1, difficultyId: 'normal', heroes: [hero(0, 'warrior', { level: 1 })], seed: 1 });
    run(fight, 0.2);
    for (const skill of ['fireball', 'executioner', '__proto__', 'constructor']) fight.input('h0', { t: 'cast', skill, x: 0, z: -6, yaw: 0, at: fight.now });
    expect(run(fight, 0.1).filter((e) => e.k === 'deny')).toHaveLength(4);
  });

  it('a broken enemy stops attacking and takes more damage', () => {
    const d = duel();
    throwBlow(d);
    d.fight.addPoise(d.foe, 1e9);
    const events = run(d.fight, 0.1);
    expect(events.map((e) => e.k)).toEqual(expect.arrayContaining(['cancel', 'broken']));
    expect(d.fight.blows).toHaveLength(0);
    expect(d.foe.brokenUntil).toBeGreaterThan(d.fight.now);
    expect(BREAK.bonus).toBeGreaterThan(0);
  });
});

describe('falling, reviving and leaving', () => {
  it('rejects the retired manual revive action at the network boundary', () => {
    expect(clientMessage.safeParse({ t: 'revive', target: '0'.repeat(24), on: true }).success).toBe(false);
    expect(FIGHT_INPUT.has('revive')).toBe(false);
  });

  it('a nearby ally cannot raise a fallen hero by hand and the last one falling loses the fight', () => {
    const { fight, foe } = duel({ classes: ['warrior', 'mage'] });
    const [a, b] = fight.heroes;
    a.mercyUntil = 0;
    fight.hurt(a, 1000, foe, fight.now);
    expect(a.down).toBe(true);
    fight.input('h1', { t: 'revive', target: 'h0', on: true });
    const events = run(fight, 4);
    expect(events.some(e => e.k === 'up')).toBe(false);
    expect(a).toMatchObject({ hp: 0, down: true });
    fight.hurt(b, 1000, foe, fight.now + 1);
    expect(fight.result).toMatchObject({ won: false });
  });

  it('begins the boss fight with fallen allies back at 40% HP after the party clears the approach', () => {
    const { fight, h } = duel({ classes: ['warrior', 'archer'] });
    fight.fall(h);
    fight.setStage('breath');
    fight.stageUntil = fight.now;
    fight.runStage();
    expect(fight.stage).toBe('boss');
    expect(h.down).toBe(false);
    expect(ROOM_REVIVE_HP).toBe(.4);
    expect(h.hp).toBeCloseTo(h.stats.hp * ROOM_REVIVE_HP);
  });

  it('a Cleric survives one killing blow', () => {
    const { fight, foe, h } = duel({ classes: ['cleric'] });
    fight.hurt(h, 1000, foe, fight.now);
    expect(h.down).toBe(false);
    fight.hurt(h, 1000, foe, fight.now + 2);
    expect(h.down).toBe(true);
  });

  it('heroOutcome closes one hero’s part; the last forfeit ends the fight', () => {
    const { fight } = duel({ classes: ['warrior', 'mage'] });
    fight.forfeit('h0');
    expect(fight.result).toBeNull();
    const o = fight.heroOutcome('h0');
    expect(o).toMatchObject({ won: false, hero: { characterId: 'h0', alive: false } });
    expect(o.team).toHaveLength(2);
    expect(fight.snapshot().some((u) => u[0] === 1)).toBe(false);
    fight.forfeit('h1');
    expect(fight.result).toMatchObject({ won: false });
  });
});

describe('whole fights', () => {
  it('gives the same result for the same seed and the same inputs', () => {
    const play = () => playFight({ floorId: 40, classes: ['warrior:bulwark', 'cleric:mercy', 'bard:hymns', 'assassin:venom', 'mage:rime'], player: 'average', seed: 99 }).result;
    expect(play()).toEqual(play());
  });

  it('plays all 100 floors to an end, with finite numbers and messages of a sane size', () => {
    let largest = 0;
    for (const f of FLOORS) {
      const fight = new Fight({ floorId: f.id, difficultyId: 'normal', heroes: Array.from({ length: recommendedParty(f.id) }, (_, i) => hero(i, CLASS_IDS[i % CLASS_IDS.length], { level: f.id })), seed: f.id });
      for (let i = 0; i < 400 && !fight.result; i++) {
        const events = fight.step(fight.now + TICK);
        if (fight.stage === 'wave') for (const foe of [...fight.foes]) fight.kill(foe);
        for (const h of fight.heroes) h.hp = h.stats.hp;
        const text = JSON.stringify({ t: 'f', now: fight.now, u: fight.snapshot(), e: events });
        expect(text).not.toMatch(/null,null|NaN|Infinity/);
        largest = Math.max(largest, text.length);
      }
      expect(fight.boss.enemyId).toBe(floorOf(f.id).boss);
      expect(JSON.stringify(fight.view('h0')).length).toBeLessThan(40_000);
    }
    expect(largest).toBeLessThan(20_000);
  });

  it('a strong player clears floor 1 and the result has everything rewards need', () => {
    const { result } = playFight({ floorId: 1, classes: ['warrior'], player: 'skilled', seed: 4 });
    expect(result).toMatchObject({ won: true, progress: 1 });
    expect(result.heroes[0]).toMatchObject({ alive: true, potionsUsed: { health: expect.any(Number), mana: expect.any(Number) }, performance: { score: expect.any(Number), grade: expect.stringMatching(/^[SABC]$/) } });
    expect(result.heroes[0].performance.score).toBeGreaterThanOrEqual(0.85);
    expect(result.heroes[0].performance.score).toBeLessThanOrEqual(1.3);
  });

  it('no average player clears floor 100 alone', () => {
    for (const [i, build] of ALL_BUILDS.entries()) {
      const { result, bossTime } = playFight({ floorId: 100, classes: [build], player: 'average', seed: 500 + i });
      expect(result?.won).not.toBe(true);
      expect(bossTime).toBeNull();
    }
  });

  it.each([
    [81, ['warrior:bulwark', 'cleric:mercy', 'mage:ruin', 'assassin:shadow', 'bard:hymns', 'archer:marksman', 'warrior:warpath', 'mage:rime'], 3],
    [100, ['warrior:bulwark', 'assassin:shadow', 'mage:ruin', 'cleric:mercy', 'bard:hymns'], 6],
  ])('skilled parties average five to eight minutes fighting the boss on floor %i', (floorId, classes, runs) => {
    const wins = [];
    for (let i = 0; i < runs; i++) {
      const { fight, result, bossTime } = playFight({ floorId, classes, player: 'skilled', seed: 500 + i });
      if (!result?.won) continue;
      expect(bossTime).toBeCloseTo(fight.now - fight.boss.inertUntil);
      wins.push(bossTime);
    }
    expect(wins.length).toBeGreaterThanOrEqual(runs - 1);
    const mean = wins.reduce((n, time) => n + time, 0) / wins.length;
    expect(mean).toBeGreaterThanOrEqual(300);
    expect(mean).toBeLessThanOrEqual(480);
  });

  it('the modelled player of every path uses each skill in their slots', () => {
    for (const build of ALL_BUILDS) {
      const unused = new Set();
      for (let seed = 1; seed <= 3; seed++) {
        // The cooldown table omits skills paced by attack speed. Count actual casts.
        const used = new Set();
        const { fight } = playFight({
          floorId: 60, classes: [build, 'warrior:bulwark', 'mage:ruin'], player: 'average', seed,
          onCast(e, arena) { if (e.id === arena.heroes[0].id) used.add(e.key); },
        });
        if (seed === 1) for (const id of fight.heroes[0].slots) unused.add(id);
        for (const id of used) unused.delete(id);
      }
      // Nobody has to fall in a fight that goes well.
      unused.delete('callBack');
      expect([...unused], build).toEqual([]);
    }
  });
});

describe('rewards', () => {
  const base = { hero: { classId: 'mage', level: 10 }, floorId: 10, difficultyId: 'normal', won: true, progress: 1, performance: { score: 1 }, firstClear: false, seed: 1 };
  it('drops only what the class can use, at the floor’s level', () => {
    for (let seed = 0; seed < 400; seed++) {
      for (const item of rollRewards({ ...base, difficultyId: 'legendary', firstClear: true, seed }).items) {
        const t = ITEM_TEMPLATES[item.templateId];
        expect(t.weapon ?? 'staff').toBe('staff');
        expect(item.level).toBe(10 + difficultyOf('legendary').itemLevel);
      }
    }
  });
  it('pays a defeat half of its progress and no loot', () => {
    const win = rollRewards(base);
    const loss = rollRewards({ ...base, won: false, progress: 0.5 });
    expect(loss.exp).toBeCloseTo(win.exp / 4, -1);
    expect(loss.items).toEqual([]);
    expect(loss.materials).toEqual({});
  });
  it('drops relics from their boss only', () => {
    const relics = new Set();
    for (let seed = 0; seed < 300; seed++) for (const i of rollRewards({ ...base, seed }).items) if (ITEM_TEMPLATES[i.templateId].boss) relics.add(i.templateId);
    expect([...relics]).toEqual(['b.eldergrove']);
  });
  it('pays what the screens promise', () => {
    for (const [level, floorId, difficultyId] of [[9, 9, 'normal'], [9, 9, 'hard'], [20, 9, 'normal'], [100, 40, 'legendary']]) {
      for (const firstClear of [true, false]) {
        const rank = DIFFICULTY_IDS.indexOf(difficultyId);
        const hero = { classId: 'mage', level, progress: { [floorId]: firstClear ? rank : rank + 1 } };
        for (const score of [SCORE.worst, 1, SCORE.best]) {
          const { exp } = rollRewards({ ...base, hero, floorId, difficultyId, firstClear, performance: { score } });
          expect(Math.abs(exp - winPays(hero, floorId, difficultyId, score).exp), `${level} on ${floorId} ${difficultyId}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });
  it('pays less for farming far below your level', () => {
    expect(farmingFactor(10, floorOf(10), difficultyOf('normal'))).toBe(1);
    expect(farmingFactor(60, floorOf(10), difficultyOf('normal'))).toBe(0.2);
    expect(rollRewards({ ...base, hero: { classId: 'mage', level: 60 } }).reducedBy).toBe(80);
  });
});

describe('taking part', () => {
  const endWith = (...work) => {
    const d = duel({ classes: work.map(() => 'warrior') });
    work.forEach(([damage, healing], i) => Object.assign(d.fight.heroes[i].tally, { damage, healing }));
    d.fight.finish(true);
    return d.fight.result.heroes.map((h) => h.part);
  };
  it('is full for a quarter of an equal share, by damage or by healing, and falls below that', () => {
    expect(endWith([1000, 0], [0, 200], [100, 0])).toEqual([1, 1, 0.923]);
    expect(endWith([1000, 0], [0, 0])).toEqual([1, 0]);
    expect(endWith([0, 0], [0, 0])).toEqual([1, 1]);
    expect(endWith([5, 0])).toEqual([1]);
  });
  it('is full for every role in a party of equals', () => {
    const { result } = playFight({ floorId: 40, classes: ['warrior:bulwark', 'cleric:mercy', 'bard:hymns', 'mage:ruin', 'assassin:shadow'], player: 'skilled', seed: 50, limit: 900 });
    expect(result.heroes.map((h) => h.part)).toEqual([1, 1, 1, 1, 1]);
  });
});
