import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/index.js';

const cleared = (n, rank = 1) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, rank]));

test('every floor asks for the level in the table of the core design', () => {
  const table = {
    1: [1, 1, 1, 2, 2], 2: [2, 2, 3, 3, 4], 3: [3, 4, 4, 5, 5], 5: [5, 6, 7, 8, 9], 8: [8, 10, 11, 13, 14], 10: [10, 12, 14, 16, 18], 15: [15, 18, 21, 24, 27],
    20: [20, 24, 28, 32, 36], 30: [30, 34, 38, 42, 46], 40: [40, 44, 48, 52, 56], 60: [60, 64, 68, 72, 76], 80: [80, 84, 88, 92, 96], 90: [90, 94, 98, 100, 100], 100: [100, 100, 100, 100, 100],
  };
  for (const [floor, levels] of Object.entries(table)) assert.deepEqual(G.DIFFICULTY_IDS.map((d) => G.levelFor(Number(floor), d)), levels, `floor ${floor}`);
});

test('the level rises with the floor and with the difficulty, and never above the highest there is', () => {
  for (const { id } of G.FLOORS) {
    G.DIFFICULTY_IDS.forEach((d, i) => {
      const level = G.levelFor(id, d);
      assert.ok(Number.isInteger(level) && level >= 1 && level <= G.MAX_LEVEL, `${id} ${d}`);
      if (i) assert.ok(level >= G.levelFor(id, G.DIFFICULTY_IDS[i - 1]), `${id} ${d}`);
      if (id > 1) assert.ok(level > G.levelFor(id - 1, d) || level === G.MAX_LEVEL, `${id} ${d}`);
    });
  }
});

test('says what keeps a hero out: the floor below, the easier difficulty or the level', () => {
  const block = (level, progress, floor, difficulty = 'normal') => G.entryBlock({ level, progress }, floor, difficulty);
  assert.equal(block(1, {}, 1), null);
  assert.equal(block(50, {}, 2), 'floor');
  assert.equal(block(50, {}, 2, 'hard'), 'floor');
  assert.equal(block(50, {}, 1, 'hard'), 'difficulty');
  assert.equal(block(1, { 1: 1 }, 2), 'level');
  assert.equal(block(2, { 1: 1 }, 2), null);
  assert.equal(block(11, cleared(10), 10, 'hard'), 'level');
  assert.equal(block(12, cleared(10), 10, 'hard'), null);
  assert.equal(block(100, cleared(100), 101), 'floor');
  assert.equal(G.levelsShort(9, 12, 'normal'), 3);
  assert.equal(G.levelsShort(40, 12, 'normal'), 0);
});

test('full tower access preserves level requirements, actual wins and first-clear rewards', () => {
  const progress = { 1: 1, allFloorsUnlocked: true };
  const hero = { level: 100, jobLevel: 70, progress };
  for (const { id } of G.FLOORS) {
    for (const difficulty of G.DIFFICULTY_IDS) assert.equal(G.entryBlock(hero, id, difficulty), null);
  }
  assert.equal(G.isUnlocked(progress, 101, 'normal'), false);
  assert.equal(G.isUnlocked(progress, 1, 'unknown'), false);
  assert.equal(G.entryBlock({ ...hero, level: 99 }, 100, 'legendary'), 'level');
  assert.equal(G.highestFor(hero), 100);
  assert.equal(G.highestCleared(progress), 1);
  assert.equal(G.skillPoints(hero), 70);
  assert.equal(G.winPays(hero, 1, 'normal').first, false);
  assert.equal(G.winPays(hero, 81, 'normal').first, true);
  assert.equal(G.nextUncleared({ ...progress, 100: 1 }), 2);
  assert.equal(G.nextUncleared({ ...progress, ...cleared(100) }), null);
  assert.equal(G.entryBlock({ level: 100, progress: {} }, 81, 'normal'), 'floor');
});

test('the heroes the owner plays can enter their next floor', () => {
  for (const [level, done] of [[4, 2], [4, 3], [6, 5]]) {
    const hero = { level, progress: cleared(done) };
    assert.equal(G.entryBlock(hero, done + 1, 'normal'), null);
    assert.equal(G.highestFor(hero), done + 1);
    assert.equal(G.hardestFor(hero, done + 1), 'normal');
  }
});

test('finds the highest floor and the hardest difficulty a hero can enter', () => {
  assert.equal(G.highestFor({ level: 1, progress: {} }), 1);
  assert.equal(G.highestFor({ level: 9, progress: cleared(12) }), 9);
  assert.equal(G.highestFor({ level: 100, progress: cleared(100) }), 100);
  assert.equal(G.hardestFor({ level: 11, progress: cleared(12, 3) }, 10), 'normal');
  assert.equal(G.hardestFor({ level: 13, progress: cleared(12, 3) }, 10), 'hard');
  assert.equal(G.hardestFor({ level: 13, progress: cleared(12) }, 14), undefined);
});

test('finds the nearest place everyone in a party has the level for', () => {
  assert.deepEqual(G.withinReach([30, 12], 12, 'normal'), { floorId: 12, difficultyId: 'normal' });
  assert.deepEqual(G.withinReach([30, 12], 10, 'legendary'), { floorId: 10, difficultyId: 'hard' });
  assert.deepEqual(G.withinReach([30, 9, 14], 12, 'hard'), { floorId: 9, difficultyId: 'normal' });
  assert.deepEqual(G.withinReach([1, 100], 100, 'legendary'), { floorId: 1, difficultyId: 'normal' });
});

test('a hero kept out by their level always has a place that pays in full, close to what they need', () => {
  const check = (hero, floorId, difficultyId) => {
    const place = G.trainingPlace(hero);
    const where = `level ${hero.level} before ${floorId} ${difficultyId}`;
    assert.ok(place, where);
    assert.equal(G.entryBlock(hero, place.floorId, place.difficultyId), null, where);
    assert.equal(G.farmingFactor(hero.level, G.floorOf(place.floorId), G.difficultyOf(place.difficultyId)), 1, where);
    return place;
  };
  for (let floor = 2; floor <= G.TOP_FLOOR; floor++) {
    // One level short of the next floor: the one below, which they have beaten.
    const place = check({ level: G.levelFor(floor, 'normal') - 1, progress: cleared(floor - 1) }, floor, 'normal');
    assert.equal(place.floorId, floor - 1);
    // Short of a harder difficulty of a floor, wherever they stand in the climb.
    G.DIFFICULTY_IDS.slice(1).forEach((difficultyId, i) => {
      for (const top of [floor, Math.min(G.TOP_FLOOR, floor + 5), G.TOP_FLOOR]) check({ level: G.levelFor(floor, difficultyId) - 1, progress: { ...cleared(top), [floor]: i + 1 } }, floor, difficultyId);
    });
  }
});

test('every hero there can be has a place to gain levels, also far above the floors they have opened', () => {
  for (let level = 1; level <= G.MAX_LEVEL; level++) {
    for (let done = 0; done <= G.TOP_FLOOR; done++) {
      const hero = { level, exp: 0, progress: cleared(done) };
      const { floorId, difficultyId } = G.trainingPlace(hero);
      assert.equal(G.entryBlock(hero, floorId, difficultyId), null, `level ${level}, ${done} cleared`);
      // Where nothing they have opened pays in full any more, not even on Hard, they climb on.
      if (level > done + 10) assert.equal(floorId, done + 1, `level ${level}, ${done} cleared`);
    }
  }
});

test('a win pays what the floor, the grade, the first clear and the level of the hero say', () => {
  const floor9 = G.BASE_EXP * G.floorOf(9).reward;
  const hero = { level: 9, progress: cleared(8) };
  assert.deepEqual(G.winPays(hero, 9, 'normal'), { exp: Math.round(floor9 * 2), gold: Math.round(G.BASE_GOLD * G.floorOf(9).reward * 2), first: true, less: 0 });
  assert.equal(G.winPays({ level: 9, progress: cleared(9) }, 9, 'normal').exp, Math.round(floor9));
  assert.equal(G.winPays({ level: 9, progress: cleared(9) }, 9, 'normal', G.SCORE.worst).exp, Math.round(floor9 * 0.85));
  assert.equal(G.winPays({ level: 9, progress: cleared(9) }, 9, 'hard').exp, Math.round(floor9 * 1.3 * 2));
  // Eleven levels above a floor: five more than it pays in full for.
  const far = G.winPays({ level: 20, progress: cleared(12) }, 9, 'normal');
  assert.equal(far.exp, Math.round(floor9 * 0.65));
  assert.equal(Math.round(far.less * 100), 35);
  // The bonus of a first clear is never made smaller.
  assert.equal(G.winPays({ level: 20, progress: cleared(8) }, 9, 'normal').exp, Math.round(floor9 * 1.65));
});

test('tells on which floor a climb brings the missing levels', () => {
  // Levels and floors rise together, so level 15 comes with floor 14 or next to it.
  const floor = G.levelComesAt({ level: 5, exp: 0, progress: cleared(4) }, 15);
  assert.ok(Math.abs(floor - 14) <= 1, `floor ${floor}`);
  assert.equal(G.levelComesAt({ level: 1, exp: 0, progress: {} }, 2), 1);
  // Kept out of the next floor, a hero wins on the last one again, also one who came far with the help of others.
  assert.equal(G.levelComesAt({ level: 9, exp: 0, progress: cleared(9) }, 10), 9);
  assert.equal(G.levelComesAt({ level: 20, exp: 0, progress: cleared(50) }, 21), 20);
  // There is an end to it, wherever a hero starts.
  for (let level = 1; level < G.MAX_LEVEL; level++) {
    for (const done of [0, level - 1, G.TOP_FLOOR]) assert.ok(G.levelComesAt({ level, exp: 0, progress: cleared(done) }, G.MAX_LEVEL) <= G.TOP_FLOOR, `level ${level}, ${done} cleared`);
  }
});

test('a missing level is one win away after a weak climb, and three at most', () => {
  const weak = G.SCORE.worst;
  for (let level = 1; level < G.MAX_LEVEL; level++) {
    const win = G.BASE_EXP * G.floorOf(level).reward;
    const left = G.expUntil(G.gainExp({ level, exp: 0 }, Math.round(win * (1 + weak))), level + 1);
    assert.ok(left <= win * weak, `level ${level}: ${left} left, ${win} a win`);
    assert.ok(G.expUntil({ level, exp: 0 }, level + 1) <= win * weak * 3, `level ${level}`);
  }
  assert.equal(G.expUntil({ level: 3, exp: 10 }, 5), G.expToNext(3) + G.expToNext(4) - 10);
  assert.equal(G.expUntil({ level: 6, exp: 10 }, 5), 0);
});
