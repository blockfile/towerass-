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
});

test('job 70 completes one shared budget of 70 points before guardian bonuses', () => {
  for (let n = 1; n < G.JOB_MAX; n++) assert.equal(G.skillPoints({ jobLevel: n }), n - 1);
  assert.equal(G.skillPoints({ jobLevel: 70 }), 70);
  assert.equal(G.skillPoints({ jobLevel: 71 }), 70);
  assert.equal(G.skillPoints({ jobLevel: 70, legacyPoints: 94 }), 94);
  const progress = Object.fromEntries(G.GUARDIAN_FLOORS.map((f) => [f, 2]));
  assert.equal(G.skillPoints({ jobLevel: 70, progress }), 86);
  assert.equal(G.skillPoints({ jobLevel: 69, progress }), 84);
});

test('paid ranks in either job, a chosen way and loans all draw from the same points', () => {
  for (const job of Object.keys(G.SUPERIOR)) {
    const { classId, craft, path } = G.SUPERIOR[job];
    const skills = { ...G.newSkills(classId), [craft]: 1 };
    const c = { job, classId, jobLevel: 70, level: 99, skills };
    const starter = G.CLASSES[classId].starter;
    assert.deepEqual(G.skillAllocation(c), { first: 0, second: 0, borrowed: 0 });
    for (const id of [starter, craft, starter, craft]) {
      const before = G.pointsLeft(c);
      assert.equal(G.learnBlock(c, id), null);
      skills[id]++;
      assert.equal(G.pointsLeft(c), before - 1);
    }
    assert.deepEqual(G.skillAllocation(c), { first: 2, second: 2, borrowed: 0 });
    const [[way, root], [other]] = G.WAYS[job];
    skills[root] = 5;
    const left = G.pointsLeft(c);
    assert.equal(G.learnBlock(c, way), null);
    skills[way] = 1;
    assert.equal(G.pointsLeft(c), left);
    skills[G.loanOptions(classId)[0]] = G.LOAN_PRICE;
    assert.equal(G.pointsLeft(c), left - G.LOAN_PRICE);
    const suggested = { ...c, ...G.spendPoints(c, path) };
    const totals = G.skillAllocation(suggested);
    assert.ok(suggested.skills[way] > 1);
    assert.equal(suggested.skills[other], undefined);
    assert.ok(totals.first > 2 && totals.second > 2);
    assert.equal(totals.borrowed, G.LOAN_PRICE);
    assert.equal(totals.first + totals.second + totals.borrowed, 70);
    assert.equal(G.pointsLeft(suggested), 0);
    assert.equal(G.learnBlock(suggested, starter), 'points');
    assert.equal(G.learnBlock(suggested, craft), 'points');
    const basic = { ...c, skills: { ...G.newSkills(classId), [craft]: 1 } };
    const auto = G.spendPoints(basic, path);
    assert.equal(G.wayOf({ job, skills: auto.skills }), undefined);
    const { chain, master } = G.SUPERIOR[job];
    assert.ok(auto.skills[chain] && auto.skills[master]);
    assert.ok(auto.slots.includes(G.SKILLS[chain].of));
    assert.ok(auto.slots.includes(master));
    assert.equal(auto.slots.length, 8);
    assert.ok(auto.slots.filter(id => G.SKILLS[id].advanced).length >= 3);
    const mix = G.skillAllocation({ ...basic, skills: auto.skills });
    assert.ok(mix.first >= 25 && mix.second >= 25);
  }
});

test('paid ranks have increasing costs and job bonuses are free', () => {
  const attrs = { ...G.startingAttrs(), str: 25 };
  assert.equal(G.statCost(attrs), 24);
  assert.equal(G.statCost({ ...attrs, str: 26 }), 26);
  assert.equal(G.statCost({ ...attrs, str: 100 }), 249);
  const hero = { classId: 'warrior', level: 100, job: 'holdfast', jobLevel: 70, attrs };
  assert.equal(G.statPoints(35), 102);
  assert.equal(G.statPoints(39), 114);
  assert.equal(G.statPoints(40), 121);
  assert.equal(G.statPoints(100), 325);
  assert.equal(G.statPointsLeft(hero), 301);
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

test('all second jobs have sixteen reachable choices and leave points for first-job skills', () => {
  for (const { id: job, classId, craft } of Object.values(G.SUPERIOR)) {
    const book = G.jobSkills(job);
    const extra = book.filter(id => G.SKILLS[id].advanced);
    assert.equal(new Set(book).size, 16);
    assert.equal(extra.filter(G.isActive).length, 6);
    assert.equal(extra.length, 11);
    const hero = { classId, level: 100, job, jobLevel: 70, skills: { ...G.newSkills(classId), [craft]: 1 } };
    for (const id of extra) {
      const at = G.placeOfSkill(id);
      assert.equal(G.learnBlock({ ...hero, job: null }, id), 'job');
      assert.equal(G.learnBlock({ ...hero, jobLevel: at.opens - 1 }, id), 'level');
      if (at.needs) assert.equal(G.learnBlock({ ...hero, skills: { ...hero.skills, [at.needs.id]: 0 } }, id), 'needs');
      for (let n = 1; n <= 5; n++) {
        assert.equal(G.learnBlock(hero, id), null, id);
        hero.skills[id] = n;
      }
      assert.equal(G.learnBlock(hero, id), 'max');
    }
    assert.equal(G.pointsLeft(hero), 15);
    assert.deepEqual(G.skillAllocation(hero), { first: 0, second: 55, borrowed: 0 });
    const slots = [...extra.filter(G.isActive), craft, G.CLASSES[classId].starter];
    assert.deepEqual(G.cleanKeys(classId, hero.skills, slots), slots);
    assert.equal(slots.length, G.SKILL_SLOTS);
  }
});
