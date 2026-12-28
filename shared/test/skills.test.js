import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/index.js';

const all = Object.values(G.SKILLS);
const KINDS = ['cone', 'nova', 'line', 'dash', 'leap', 'blink', 'shot', 'zone', 'field', 'song', 'aid', 'passive', 'chain'];
const STAT_MODS = ['hpPct', 'manaPct', 'atkPct', 'matkPct', 'defPct', 'crit', 'critDmg', 'speed'];

test('six classes, each with a basic attack and two paths of seven skills nobody else has', () => {
  assert.deepEqual(G.CLASS_IDS, ['warrior', 'assassin', 'mage', 'cleric', 'bard', 'archer']);
  const seen = new Set();
  for (const c of Object.values(G.CLASSES)) {
    assert.equal(c.paths.length, 2);
    for (const p of c.paths) {
      assert.equal(p.skills.length, G.PATH_LEVELS.length);
      assert.equal(p.skills.filter((id) => !G.isActive(id)).length, p.id === 'trapper' ? 3 : 2, p.id);
    }
    for (const id of G.classSkills(c.id)) {
      assert.ok(G.SKILLS[id], id);
      assert.ok(!seen.has(id), `${id} belongs to one class`);
      seen.add(id);
    }
    assert.equal(G.placeOfSkill(c.starter).opens, 1);
  }
  for (const job of Object.values(G.SUPERIOR)) {
    for (const id of G.jobSkills(job.id)) {
      assert.equal(G.placeOfSkill(id).job, job.id);
      assert.ok(!seen.has(id), id);
      seen.add(id);
    }
    for (const step of G.SKILLS[job.chain].steps) { assert.ok(!seen.has(step), step); seen.add(step); }
  }
  for (const id of Object.keys(G.LOANS)) seen.add(G.lent(id));
  assert.equal(seen.size, all.length, 'no skill without an owner');
  const roles = Object.values(G.CLASSES).flatMap((c) => c.paths.map((p) => p.role));
  for (const r of ['Tank', 'Healer', 'Buffer', 'Damage', 'Weakener', 'Control']) assert.ok(roles.includes(r), r);
});

test('every skill can be read and used at every level, and never gets weaker', () => {
  for (const base of all) {
    assert.ok(KINDS.includes(base.kind), base.id);
    let prev = null;
    for (let level = 1; level <= base.max; level++) {
      const s = G.skillAt(base.id, level);
      assert.equal(s, G.skillAt(base.id, level), 'the same object every time');
      const words = G.skillWords(base.id, level);
      assert.ok(!/[{}]|NaN|undefined|Infinity/.test(words), `${base.id} ${level}: ${words}`);
      for (const x of [...s.to, ...s.aid.flatMap((a) => a.grant ?? [])]) {
        assert.ok(G.STATUSES[x.id], `${base.id} ${x.id}`);
        assert.ok(x.time > 0, `${base.id} ${x.id}`);
      }
      for (const x of s.to) assert.ok(G.STATUSES[x.id].bad, `${base.id} harms enemies with ${x.id}`);
      for (const a of s.aid) {
        assert.ok(['self', 'ally', 'allies', 'party'].includes(a.who), base.id);
        for (const x of a.grant ?? []) assert.ok(!G.STATUSES[x.id].bad, `${base.id} helps with ${x.id}`);
      }
      if (prev) {
        for (const k of ['power', 'r', 'hits', 'n', 'range', 'time', 'poise', 'gain']) if (k in prev && !(base.id === 'chord' && k === 'power') && !(base.id === 'cloudburst' && k === 'time')) assert.ok(s[k] >= prev[k] - 1e-9, `${base.id} ${k} at ${level}`);
        for (const k of ['mana', 'cd']) assert.ok(s[k] <= prev[k] + 1e-9, `${base.id} ${k} at ${level}`);
      }
      assert.ok(s.cd >= 0 && s.mana >= 0, base.id);
      prev = s;
    }
    if (base.kind === 'passive') assert.ok(Object.keys(base.mods).length, base.id);
    else if (base.kind === 'chain') assert.equal(base.steps.length, 2);
    else if (base.lent) assert.equal(base.max, G.LOAN_PRICE);
    else {
      assert.deepEqual(G.skillMilestones(base.id).map(([rank]) => rank), base.max === 5 ? [3, 5] : [5, 10], base.id);
      assert.ok(base.clip && base.fx && base.dur > 0 && base.wind >= 0, base.id);
    }
  }
});

test('the text shows what the next level changes', () => {
  const now = G.skillText('fireball', 1).filter((p) => typeof p === 'object');
  assert.deepEqual(now[0], { now: '200%', next: '214%' });
  assert.deepEqual(now[1], { now: '2.5', next: '2.6' }, 'the explosion');
  assert.equal(now[3].next, undefined, 'the burn lasts as long as before');
  assert.ok(G.skillText('fireball', G.SKILL_MAX).every((p) => typeof p === 'string' || !p.next));
});

test('unit flags are single bits that do not overlap', () => {
  const flags = Object.values(G.UNIT_FLAG);
  for (const f of flags) assert.ok(f > 0 && (f & (f - 1)) === 0);
  assert.equal(new Set(flags).size, flags.length);
});

test('one skill point per level and one per guardian', () => {
  assert.equal(G.skillPoints({ level: 1 }), 0);
  assert.equal(G.skillPoints({ level: 12, progress: { 5: 1, 6: 1, 10: 2 } }), 13);
  const skills = G.newSkills('cleric');
  assert.equal(G.pointsSpent('cleric', skills), 0);
  assert.equal(G.pointsLeft({ classId: 'cleric', level: 4, progress: {}, skills: { ...skills, mend: 3 } }), 1);
});

test('skills open by hero level, by the skill before them and by points', () => {
  const hero = (level, skills = {}) => ({ classId: 'warrior', level, progress: {}, skills: { ...G.newSkills('warrior'), ...skills } });
  assert.equal(G.learnBlock(hero(2), 'whirlwind'), null);
  assert.equal(G.learnBlock(hero(1), 'whirlwind'), 'points');
  assert.equal(G.learnBlock(hero(2), 'ironResolve'), 'level');
  assert.equal(G.learnBlock(hero(12), 'executioner'), 'needs');
  assert.equal(G.learnBlock(hero(12, { whirlwind: 1, rend: 2 }), 'executioner'), null);
  assert.equal(G.learnBlock(hero(50), 'fireball'), 'class');
  assert.equal(G.learnBlock(hero(50), 'nonsense'), 'class');
  assert.equal(G.learnBlock(hero(50, { shieldBash: 10 }), 'shieldBash'), 'max');
});

test('slots hold learned active skills only, each once', () => {
  const skills = { ...G.newSkills('mage'), kindling: 2, frostNova: 1 };
  assert.deepEqual(G.cleanSlots('mage', skills, ['frostNova', 'arcaneBolt', 'kindling', 'fireball', 'fireball', 'starfall', 'mend', 'constructor']), ['frostNova', 'fireball']);
});

test('an empty key stays empty, and what may not be on a key leaves its key empty', () => {
  const skills = { ...G.newSkills('mage'), kindling: 2, frostNova: 1 };
  const keys = (slots) => G.cleanKeys('mage', skills, slots);
  assert.deepEqual(keys([null, 'frostNova', null, null, null, 'fireball']), [null, 'frostNova', null, null, null, 'fireball']);
  assert.deepEqual(keys(['kindling', 'fireball', 'fireball', 'mend', 'frostNova', null]), [null, 'fireball', null, null, 'frostNova']);
  assert.deepEqual(keys([...Array(7).fill(null), 'fireball']), [...Array(7).fill(null), 'fireball']);
  assert.deepEqual(keys([...Array(8).fill(null), 'fireball']), []);
  assert.deepEqual(keys([]), []);
});

test('a new skill takes the first free key and pushes nobody off', () => {
  assert.deepEqual(G.onFreeKey(['a'], 'n'), ['a', 'n']);
  assert.deepEqual(G.onFreeKey(['a', null, 'b', null], 'n'), ['a', 'n', 'b', null]);
  const six = ['a', 'b', 'c', 'd', 'e', 'f'];
  const eight = G.onFreeKey(G.onFreeKey(six, 'g'), 'h');
  assert.deepEqual(eight, [...six, 'g', 'h']);
  assert.equal(G.onFreeKey(eight, 'n'), eight);
});

test('choosing for someone fills their empty keys and moves nothing', () => {
  const slots = [null, null, 'fireball', null, null, 'frostNova'];
  const next = G.spendPoints({ classId: 'mage', level: 30, progress: {}, skills: { ...G.newSkills('mage'), frostNova: 1 }, slots }, 'rime');
  assert.equal(next.slots.length, G.SKILL_SLOTS);
  assert.ok(next.slots.every(Boolean));
  assert.equal(next.slots[5], 'frostNova');
  assert.ok(['fireball', 'icelance', 'spellweave', 'manaWard', 'blizzard'].includes(next.slots[2]));
});

test('automatic builds are legal at every level, on every path', () => {
  for (const c of Object.values(G.CLASSES)) for (const p of c.paths) {
    for (let level = 1; level <= 100; level += 3) {
      const progress = Object.fromEntries(G.FLOORS.filter((f) => f.id < level).map((f) => [f.id, 1]));
      const { skills, slots } = G.spendPoints({ classId: c.id, level, progress }, p.id);
      assert.equal(G.pointsSpent(c.id, skills), G.skillPoints({ level, progress }), `${p.id} ${level}`);
      assert.deepEqual(G.cleanSlots(c.id, skills, slots), slots);
      for (const [id, n] of Object.entries(skills)) {
        const at = G.placeOfSkill(id);
        assert.ok(n <= G.SKILLS[id].max && level >= at.opens, id);
        if (at.needs) assert.ok(skills[at.needs.id] >= at.needs.level, id);
      }
      if (level > 9) assert.equal(G.roleOf(c.id, skills), p.role, `${p.id} at ${level}`);
    }
  }
});

test('whoever lets the game choose at every level has the great skills of the path on their keys, and keeps the order', () => {
  for (const c of Object.values(G.CLASSES)) for (const p of c.paths) {
    let kit = { skills: G.newSkills(c.id), slots: G.newSlots(c.id) };
    for (let level = 2; level <= 60; level++) {
      const next = G.spendPoints({ classId: c.id, level, progress: {}, ...kit }, p.id);
      for (const id of p.skills.filter((x) => G.isActive(x) && next.skills[x])) assert.ok(next.slots.includes(id), `${id} at ${level}`);
      next.slots.forEach((id, i) => assert.ok(i >= kit.slots.length || id === kit.slots[i] || !kit.skills[id], `only a new skill may take a key: ${id} at ${level}`));
      kit = next;
    }
  }
  const { skills } = G.spendPoints({ classId: 'bard', level: 60, progress: {} }, 'hymns');
  const own = ['dissonance', 'anthem'];
  assert.deepEqual(G.spendPoints({ classId: 'bard', level: 61, progress: {}, skills, slots: own }, 'hymns').slots.slice(0, 2), own);
});

test('healing over time is told as a whole', () => {
  const { power, time } = G.skillAt('renewal', 5).aid[0].grant[0];
  assert.ok(G.skillWords('renewal', 5).includes(`${Math.round(power * time * 100)}% of your healing power in HP over ${time} s`), G.skillWords('renewal', 5));
});

test('passive skills raise hero stats and never lower one', () => {
  const plain = G.heroStats({ classId: 'warrior', level: 20 });
  const tough = G.heroStats({ classId: 'warrior', level: 20, skills: { thickSkin: 5 } });
  assert.ok(Math.abs(tough.hp - plain.hp * (1 + G.SKILLS.thickSkin.mods.hpPct * 5)) <= 1 && tough.def > plain.def && tough.atk === plain.atk);
  for (const s of all.filter((x) => x.mods)) for (const [k, v] of Object.entries(s.mods)) assert.ok(v > 0, `${s.id} ${k}`);
  assert.ok(all.some((s) => s.mods && Object.keys(s.mods).some((k) => STAT_MODS.includes(k))));
});

test('cast descriptions show the actual delay from release to impact, even below 100 ms', () => {
  assert.match(G.skillWords('cataclysm', 1), /0[.]45 s/);
  assert.match(G.skillWords('starfall', 5), /0[.]05 s/);
});

test('all ranks of direct support keep one target and songs and fields keep their areas', () => {
  for (const { id, max } of all) for (let rank = 1; rank <= max; rank++) {
    const s = G.skillAt(id, rank);
    const target = G.targetedAid(s);
    if (s.kind === 'aid') {
      assert.ok(!s.aid.some(a => a.who === 'allies'), id);
      assert.equal(s.aid.some(a => a.who === 'party'), !!G.BUFFS[id]?.party, id);
      if (G.BUFFS[id]) {
        assert.equal(target, null, id);
        assert.equal(s.aid[0].who, G.BUFFS[id].party ? 'party' : 'self');
        assert.equal(s.aid[0].grant[0].id, id);
      }
      for (const a of s.aid) {
        if (a.who === 'ally') assert.equal(target.r, a.r, id);
        if (a.raise) assert.equal(a.raise.n, 1, id);
      }
    }
    if (s.kind === 'field' || s.kind === 'song') {
      assert.equal(target, null, id);
      assert.ok(s.aid.every(a => a.who !== 'ally'), id);
    }
    for (const a of s.aid) if (a.heal) {
      assert.ok(a.heal.power > 0, id);
      assert.equal(a.heal.hpPct, undefined, id);
    }
  }
});
