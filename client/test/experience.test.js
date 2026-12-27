import assert from 'node:assert/strict';
import test from 'node:test';
import { FIRST_JOB, JOB_BASE, JOB_MAX, MAX_LEVEL } from '@ascension/shared';
import { experience } from '../src/lib/experience.js';

const hero = { level: 9, exp: 28, expToNext: 140, jobLevel: 12, jobExp: 72, jobExpToNext: 435 };

test('Base and Job show their own XP, level and remaining amounts', () => {
  const [base, job] = experience(hero);
  assert.equal(base.brief, '20%');
  assert.equal(base.note, '112 EXP to base level 10.');
  assert.equal(job.text, '72 / 435');
  assert.equal(job.note, '363 EXP to job level 13.');
  assert.equal(experience({ ...hero, exp: 999, expToNext: 1000 })[0].brief, '99%');
});

test('the unpromoted job cap shows saved XP even when it exceeds the next threshold', () => {
  const banked = { ...hero, jobLevel: FIRST_JOB, jobExp: 2345 };
  const job = experience(banked)[1];
  assert.equal(job.text, '2,345 saved');
  assert.equal(job.full, true);
  assert.match(job.note, new RegExp('base level ' + JOB_BASE));
  assert.match(experience({ ...banked, level: JOB_BASE })[1].note, /Job & stats/);
  assert.equal(experience({ ...hero, job: 'stormcaller', jobLevel: FIRST_JOB + 1 })[1].text, '72 / 435');
});

test('both end caps are full without inventing another level', () => {
  for (const meter of experience({ level: MAX_LEVEL, exp: 0, expToNext: null, jobLevel: JOB_MAX, jobExp: 0, jobExpToNext: null })) {
    assert.equal(meter.text, 'Max level');
    assert.equal(meter.full, true);
  }
});
