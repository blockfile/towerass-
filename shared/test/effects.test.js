import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as G from '../src/index.js';

const active = Object.values(G.SKILLS).filter((s) => s.kind !== 'passive');
const NEW = ['frozen', 'wet', 'shocked', 'rooted', 'blinded', 'silenced', 'cursed', 'frightened'];
const combos = Object.values(G.COMBOS);
/** What a class can put on enemies at skill level 10, and the elements it can meet effects with. */
const kit = (classId) => {
  const skills = G.classSkills(classId).filter(G.isActive).map((id) => G.skillAt(id, G.SKILL_MAX));
  return { effects: new Set(skills.flatMap((s) => s.to.map((x) => x.id))), elements: new Set(skills.filter(G.reacts).map((s) => s.element)) };
};
const between = (from, to) => combos.filter((c) => G.isStrong(c) && kit(from).effects.has(c.on) && kit(to).elements.has(c.with)).map((c) => c.id);

test('every damaging skill has an element and every element is available through a skill or the Forge', () => {
  const count = {};
  for (const s of active) {
    assert.equal(!!s.element, !!s.power, s.id);
    if (s.element) count[s.element] = (count[s.element] ?? 0) + 1;
  }
  assert.deepEqual(Object.keys(G.ELEMENTS).filter(id => !count[id]).sort(), ['earth', 'water']);
  assert.deepEqual([...new Set([...Object.keys(count), ...G.IMBUEMENTS])].sort(), Object.keys(G.ELEMENTS).sort());
});

test('every effect in the table has its two or three right elements at most and one wrong one', () => {
  for (const c of combos) {
    assert.ok(G.STATUSES[c.on]?.bad && G.ELEMENTS[c.with] && c.text && c.name, c.id);
    if (c.to) assert.ok(G.STATUSES[c.to.id].bad, c.id);
  }
  assert.equal(new Set(combos.map((c) => `${c.on} ${c.with}`)).size, combos.length, 'one combo per effect and element');
  for (const id of new Set(combos.map((c) => c.on))) {
    const right = combos.filter((c) => c.on === id && G.isStrong(c));
    assert.ok(right.length >= 1 && right.length <= 3, `${id}: ${right.map((c) => c.with)}`);
    // Fire goes on burning and poison goes on poisoning: only these two have none.
    assert.equal(!!G.WRONG[id], !['burn', 'poison'].includes(id), id);
  }
  for (const [id, [element]] of Object.entries(G.WRONG)) {
    assert.ok(!combos.some((c) => c.on === id && c.with === element), `${element} on ${id} cannot be right and wrong`);
  }
  for (const id of NEW) assert.ok(G.WRONG[id] && G.STATUSES[id].foe && G.STATUSES[id].boss, id);
});

test('the owner’s example: on ice, lightning does clearly more and ice clearly less', () => {
  const ice = new Set(['frozen']);
  assert.ok(G.meet(G.SKILLS.arcLightning, ice).combo.x >= 1.5);
  assert.deepEqual(G.meet(G.SKILLS.icelance, ice), { wrong: 'frozen' });
  assert.ok(G.WEAK <= 0.6);
  const everything = new Set(Object.keys(G.STATUSES));
  assert.deepEqual(G.meet(G.SKILLS.icelance, everything), { wrong: 'frozen' });
  assert.ok(G.meet(G.SKILLS.arcLightning, everything).combo.x >= 1.5);
});

test('both halves of the owner’s example can be learnt by a young mage, and every class has a combo by level 3', () => {
  const opens = (id) => G.placeOfSkill(id).opens;
  const young = (classId, level) => G.classSkills(classId).filter((id) => G.isActive(id) && opens(id) <= level).map((id) => G.SKILLS[id]);
  const mage = young('mage', 6);
  assert.ok(mage.some((s) => s.to.some((x) => x.id === 'frozen')));
  assert.ok(['lightning', 'ice'].every((e) => mage.some((s) => s.element === e && !s.to.some((x) => x.id === 'frozen'))));
  for (const [level, least] of [[3, 1], [15, 2]]) for (const id of G.CLASS_IDS) {
    const known = young(id, level);
    const on = new Set(known.flatMap((s) => s.to.map((x) => x.id)));
    const own = combos.filter((c) => G.isStrong(c) && on.has(c.on) && known.some((s) => G.reacts(s) && s.element === c.with));
    assert.ok(own.length >= least, `${id} at ${level}: ${own.map((c) => c.id)}`);
  }
});

test('water, ice and fire push each other out', () => {
  const now = (...ids) => new Set(ids);
  assert.deepEqual(['wet', 'burn', 'frozen'].map((id) => G.barred(id, now('frozen'))), [true, true, false]);
  assert.deepEqual(['wet', 'burn', 'frozen'].map((id) => G.barred(id, now('wet'))), [false, true, false]);
  assert.deepEqual(['wet', 'burn', 'frozen'].map((id) => G.barred(id, now('burn', 'poison'))), [false, false, false]);
});

test('what levels 5 and 10 promise is what the skill then does', () => {
  const seconds = (id, level) => Number(G.skillMilestones(id).find(([n]) => n === level)[1].match(/([\d.]+) s/)[1]);
  for (const s of active) for (const [level, words] of G.skillMilestones(s.id)) {
    assert.ok(!/[{}]/.test(words), words);
    if (!/^Lasts [\d.]+ s\.$/.test(words)) continue;
    const { aid } = G.skillAt(s.id, level);
    assert.ok(Math.abs((aid[0].shield?.time ?? aid[0].grant[0].time) - seconds(s.id, level)) < 0.06, `${s.id} at ${level}: ${words}`);
  }
});

test('every class has at least two combos of its own, and every two classes at least one together', () => {
  for (const a of G.CLASS_IDS) {
    assert.ok(between(a, a).length >= 2, `${a} alone: ${between(a, a)}`);
    for (const b of G.CLASS_IDS) if (a !== b) assert.ok([...between(a, b), ...between(b, a)].length >= 1, `${a} and ${b}`);
  }
});

test('every class can cause at least two of the new effects, and no two skills of a class the same new one at first', () => {
  for (const id of G.CLASS_IDS) {
    const own = G.classSkills(id).filter(G.isActive).flatMap((x) => G.SKILLS[x].to.map((s) => s.id)).filter((x) => NEW.includes(x));
    assert.ok(new Set(own).size >= 2, `${id}: ${own}`);
    assert.equal(new Set(own).size, own.length, `${id}: ${own}`);
  }
});

test('the best combo counts, a wrong effect only without one, and light blows never react', () => {
  assert.equal(G.meet(G.SKILLS.moonless, new Set(['bleed', 'blinded', 'cursed'])).combo.id, 'fromTheDark');
  assert.equal(G.meet(G.SKILLS.fireball, new Set(['burn', 'frozen'])).combo.id, 'thaw');
  assert.deepEqual(G.meet(G.SKILLS.fireball, new Set(['bleed'])), { wrong: 'bleed' });
  assert.equal(G.meet(G.SKILLS.fireball, new Set(['burn'])), null);
  assert.equal(G.meet(G.SKILLS.numbingDart, new Set(['poison'])), null);
  assert.equal(G.meet(G.SKILLS.fireball, new Set(['slow', 'mark'])), null);
  for (const c of Object.values(G.CLASSES)) assert.equal(G.meet(G.SKILLS[c.basic], new Set(Object.keys(G.WRONG))), null, c.basic);
  assert.equal(G.meet(G.SKILLS.dirgeOfDoubt, new Set(Object.keys(G.WRONG))), null);
  assert.deepEqual(G.skillReactions('strike'), { combos: [], wrong: [] });
  assert.deepEqual(G.skillReactions('icelance').wrong, ['frozen']);
});

test('every skill with a reach reaches further with every level, at the same rate per rank', () => {
  const far = ({ kind }) => Object.entries(G.REACH[kind] ?? {}).filter(([, share]) => share === 1).map(([k]) => k);
  for (const s of active) {
    const keys = far(s).filter((k) => s[k]);
    for (let level = 2; level <= s.max; level++) {
      const [was, is] = [G.skillAt(s.id, level - 1), G.skillAt(s.id, level)];
      for (const k of keys) assert.ok(is[k] > was[k], `${s.id} ${k} at ${level}`);
      if (keys.length) assert.ok(G.skillReach(s.id, level - 1).some((r) => r.next > r.now), `${s.id} at ${level}`);
    }
    for (const k of keys) {
      const share = G.skillAt(s.id, 4)[k] / s[k];
      assert.ok(share > 1.08 && share < 1.14, `${s.id} ${k} ${share}`);
      const all = G.skillAt(s.id, s.max)[k] / s[k];
      assert.ok(all > (s.lent || s.advanced ? 1.12 : 1.3) && (s.kind === 'song' || all < 1.9), `${s.id} ${k} ${all}`);
    }
  }
});

test('help without a reach lasts longer with every level instead', () => {
  for (const id of ['ironResolve', 'manaWard', 'anthem']) {
    const time = (level) => G.skillAt(id, level).aid[0].shield?.time ?? G.skillAt(id, level).aid[0].grant[0].time;
    for (let level = 2; level <= G.SKILL_MAX; level++) assert.ok(time(level) > time(level - 1), `${id} at ${level}`);
  }
});

test('the texts name the reach, with what the next level brings', () => {
  for (const s of active) {
    const own = Object.keys(G.REACH[s.kind] ?? {}).filter((k) => s[k] && !['arc', 'size'].includes(k));
    if (own.length) assert.ok(own.some((k) => s.text.includes(`{${k}}`)), `${s.id}: ${own}`);
  }
  const reach = G.skillText('earthshaker', 1).filter((p) => p.now)[1];
  assert.deepEqual(reach, { now: '4.6', next: '4.75' });
});

test('Smoke veil says how long it hides, from a boss as well, and how much its ambush adds', () => {
  assert.match(G.skillWords('smokeVeil', 1), /for 3 s, or 2\.1 s with a boss there.* 50% stronger/);
  assert.match(G.skillWords('smokeVeil', 10), /for 4 s, or 2\.8 s with a boss there.* 68% stronger/);
});

test('what was already learned is never weaker than before skills grew in reach', () => {
  const before = JSON.parse(fs.readFileSync(new URL('./fixtures/skills-before.json', import.meta.url)));
  for (const [id, levels] of Object.entries(before)) for (const [level, was] of Object.entries(levels)) {
    const s = G.skillAt(id, Number(level));
    for (const [path, v] of Object.entries(was)) {
      // Fire Bolt replaced a splash and a spread with a single-target volley.
      if (id === 'fireball' && (path === 'blast' || path === 'n')) {
        assert.equal(s.hits, Number(level));
        assert.equal(s.n, 1);
        assert.equal(s.blast, undefined);
        continue;
      }
      // Being unseen took the place of the old veil: shorter, but now it hides from everyone, also from a boss, and ends in an ambush.
      if (path.endsWith('.veil.time')) continue;
      // INT-based spell power replaces the former fraction of the recipient's max HP.
      if (path.endsWith('.heal.hpPct')) {
        const heal = s.aid[path.split('.')[1]].heal;
        assert.ok(heal.power > 0 && !heal.hpPct, id);
        continue;
      }
      const [a, b, c] = path.split('.');
      // What used to be called a stun and froze is a freeze of its own now.
      const effect = id === 'frostNova' && b === 'stun' ? 'frozen' : b;
      const now = a === 'to' ? s.to.find((x) => x.id === effect)?.[c]
        : a !== 'aid' ? (b ? s[a][b] : s[a])
          : s.aid[b][c] === undefined ? s.aid[b].grant.find((x) => x.id === c)[path.split('.')[3]]
            : typeof s.aid[b][c] === 'object' ? s.aid[b][c][path.split('.')[3]] : s.aid[b][c];
      const fine = path === 'mana' || path === 'cd' ? now <= v + 1e-9 : now >= v - 0.026;
      assert.ok(fine, `${id} ${path} at ${level}: ${v} before, ${now} now`);
    }
  }
});
