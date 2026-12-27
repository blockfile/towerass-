import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../src/index.js';

test('job EXP banks at 30, resumes at promotion and caps at 70', () => {
  const base = { jobLevel: 29, jobExp: G.jobExpToNext(29) - 1 };
  const bank = G.gainJobExp(base, G.jobExpToNext(31) + 1);
  assert.deepEqual(bank, { jobLevel: 30, jobExp: G.jobExpToNext(31) });
  assert.equal(G.canPromote({ ...bank, level: 34 }), false);
  assert.equal(G.canPromote({ ...bank, level: 35 }), true);
  assert.equal(G.canPromote({ ...base, level: 99 }), false);
  const promoted = { ...bank, jobLevel: 31, job: 'holdfast' };
  assert.deepEqual(G.gainJobExp(promoted, 0), { jobLevel: 32, jobExp: 0 });
  assert.deepEqual(G.gainJobExp(promoted, 1000000), { jobLevel: 70, jobExp: 0 });
  for (let n = 1; n < G.JOB_MAX; n++) assert.ok(G.jobExpToNext(n) > 0 && Number.isFinite(G.jobExpToNext(n)));
  assert.equal(G.jobReward(100, 8, true, 0.5).jobExp, 180);
  assert.equal(G.jobReward(100, 3, false, 1).jobExp, 50);
  assert.equal(G.jobReward(100, 4, true).jobExp, 50);
  assert.equal(G.skillPoints({ jobLevel: 70, progress: Object.fromEntries(G.GUARDIAN_FLOORS.map((f) => [f, 1])) }), 85);
});

test('paid ranks have increasing costs and job bonuses are free', () => {
  const attrs = { ...G.startingAttrs(), str: 25 };
  assert.equal(G.statCost(attrs), 24);
  assert.equal(G.statCost({ ...attrs, str: 26 }), 26);
  assert.equal(G.statCost({ ...attrs, str: 100 }), 249);
  const hero = { classId: 'warrior', level: 100, job: 'holdfast', jobLevel: 70, attrs };
  assert.equal(G.statPointsLeft(hero), 273);
  assert.equal(Object.values(G.jobBonus(hero.classId, hero.jobLevel, hero.job)).reduce((a, b) => a + b), 23);
  assert.ok(G.heroStats(hero).hp > G.heroStats({ ...hero, attrs: G.startingAttrs() }).hp);
  const before = G.skillAt('shieldBash', 5).power;
  const cast = G.skillOf({ attrs: G.totalAttrs(hero) }, 'shieldBash', 5);
  assert.ok(cast.power > before);
  assert.equal(G.skillAt('shieldBash', 5).power, before);
});

test('Vitality increases max HP and defense for every class without changing attack or points spent elsewhere', () => {
  const attrs = G.startingAttrs();
  assert.equal(attrs.vit, 1);
  const trained = { ...attrs, vit: 100 };
  assert.equal(G.statCost(trained), 249);
  for (const classId of G.CLASS_IDS) {
    const hero = { classId, level: 100, jobLevel: 1 };
    const base = G.heroStats({ ...hero, attrs });
    const tank = G.heroStats({ ...hero, attrs: trained });
    const { base: start, growth } = G.CLASSES[classId];
    assert.equal(tank.hp, Math.round((start.hp + growth.hp * 99) * (1 + 0.0015 + 0.4)));
    assert.equal(tank.def, base.def + 99);
    assert.equal(tank.atk, base.atk);
    assert.equal(tank.knack, base.knack);
    assert.ok(G.powerOf(tank) > G.powerOf(base));
  }
});

test('all superior choices have gated skills, exclusive ways and a free craft', () => {
  for (const j of Object.values(G.SUPERIOR)) {
    const hero = { job: j.id, classId: j.classId, level: 100, jobLevel: 35, skills: { ...G.newSkills(j.classId), [j.craft]: 1 } };
    assert.equal(G.pointsLeft(hero), 34);
    const root = G.SKILLS[j.chain].of;
    assert.equal(G.learnBlock(hero, j.chain), 'needs');
    hero.skills[root] = 5;
    assert.equal(G.learnBlock(hero, j.chain), null);
    assert.equal(G.learnBlock({ ...hero, job: null }, j.chain), 'job');
    assert.equal(G.learnBlock(hero, j.master), 'level');
    hero.jobLevel = 45;
    assert.equal(G.learnBlock(hero, j.master), 'needs');
    hero.skills[j.craft] = 5;
    assert.equal(G.learnBlock(hero, j.master), null);
    const [[a, first], [b, second]] = G.WAYS[j.id];
    hero.skills[first] = hero.skills[second] = 5;
    assert.equal(G.learnBlock(hero, a), null);
    const points = G.pointsLeft(hero);
    hero.skills[a] = 1;
    assert.equal(G.pointsLeft(hero), points);
    assert.equal(G.learnBlock(hero, b), 'way');
    assert.equal(G.learnBlock(hero, a), null);
    assert.deepEqual(G.cleanKeys(hero.classId, { ...hero.skills, [j.chain]: 1 }, [j.chain, null, root]), [null, null, root]);
  }
});

test('cross-class loans cost five full points and only one fits on keys', () => {
  const skills = G.newSkills('mage');
  const hero = { classId: 'mage', level: 70, jobLevel: 19, skills };
  const [a, b, c] = G.loanOptions('mage');
  assert.equal(G.learnBlock(hero, G.lent('fireball')), 'class');
  assert.equal(G.learnBlock(hero, a), 'level');
  hero.jobLevel++;
  assert.equal(G.learnBlock(hero, a), null);
  skills[a] = 5;
  assert.equal(G.learnBlock(hero, b), 'loans');
  hero.jobLevel = 50;
  assert.equal(G.learnBlock(hero, b), null);
  skills[b] = 5;
  assert.equal(G.learnBlock(hero, c), 'loans');
  assert.equal(G.pointsLeft(hero), 39);
  assert.deepEqual(G.cleanKeys('mage', skills, [a, b, 'fireball']), [a, null, 'fireball']);
  assert.equal(G.skillMilestones(a).length, 0);
});
