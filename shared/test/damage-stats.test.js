import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../src/index.js';

const attrs = { str: 20, int: 50, dex: 80, agi: 90, luk: 10 };
const close = (actual, expected, id) => assert.ok(Math.abs(actual - expected) < 1e-9, `${id}: got ${actual}, expected ${expected}`);

for (const [stat, skills] of Object.entries({
  str: ['strike', 'shieldBash', 'twinFangs', 'venomBlade', 'rupture', 'shadowstep', 'deathmark', 'backCut', 'hammerfall', 'verse'],
  dex: ['numbingDart', 'fanOfKnives', 'thousandStings', 'venomCloud', 'lent_fanOfKnives'],
  int: ['arcaneBolt', 'fireball', 'smite', 'chord', 'icelance', 'splinter', 'iceHammer', 'secondFire', 'lent_fireball'],
})) {
  test(`${stat} adds 0.6% per point to its own attacks and their damage over time`, () => {
    for (const id of skills) {
      assert.deepEqual(G.statsOf(id), [stat], id);
      const original = G.skillAt(id, 10);
      const factor = 1 + 0.006 * attrs[stat];
      const cast = G.skillOf({ attrs }, id, 10);
      close(cast.power, original.power * factor, id);
      close(G.skillOf({ attrs: { [stat]: attrs[stat] } }, id, 10).power, cast.power, id);
      close(G.skillOf({ attrs: { agi: 100 } }, id, 10).power, original.power, id);
      if (original.execute) close(cast.execute.power, original.execute.power * factor, id);
      original.to.forEach((effect, i) => {
        if (effect.power) close(cast.to[i].power, effect.power * factor, id);
      });
    }
  });
}

test('a perfect answer uses the attack it becomes and keeps the ordinary cast unchanged', () => {
  const h = { attrs };
  const original = G.skillAt('chord', 1).power;
  const answer = G.skillOf(h, 'chord', 1, G.SUPERIOR.warsinger.answer.change, 'answer');
  close(answer.power, original * 2.4 * 1.12, 'blade answer');
  close(G.skillOf(h, 'chord', 1).power, original * 1.3, 'chord');
  assert.equal(G.skillAt('chord', 1).power, original);
});

test('the Riposte preview includes strength and leaves the raw passive available for gear stacking', () => {
  close(G.skillOf({ attrs }, 'riposte', 5).mods.riposte, 2 * 1.12, 'riposte');
  assert.equal(G.modsOf({ riposte: 5 }).riposte, 2);
});

test('declared hybrids keep 0.4% per listed stat, including follow-ups', () => {
  for (const [id, part, factor] of [['cloudburst', 'ends', 1.52], ['stayingAxe', 'again', 1.44]]) {
    const base = G.skillAt(id, 10);
    const cast = G.skillOf({ attrs }, id, 10);
    assert.deepEqual(G.statsOf(id), G.SKILLS[id].stats);
    close(cast.power, base.power * factor, id);
    close(cast[part].power, base[part].power * factor, id);
  }
});

test('healing power uses only INT, shield power keeps its existing scaling', () => {
  for (const [id, amount] of [
    ['mend', (s) => s.aid[0].heal.power],
    ['hearthsong', (s) => s.aid[0].grant[0].power],
    ['daybreak', (s) => s.lingers.heal],
    ['lastLine', (s) => s.aid[0].heal.power],
  ]) {
    close(amount(G.skillOf({ attrs }, id, 10)), amount(G.skillAt(id, 10)), id);
    assert.deepEqual(G.helpStatsOf(id), ['int'], id);
  }
  assert.equal(G.healingPower({ int: 1 }), 20);
  assert.equal(G.healingPower({ int: 100, dex: 99, str: 99 }), 515);
  close(G.skillOf({ attrs }, 'crescendo', 10).aid[0].shield.power, G.skillAt('crescendo', 10).aid[0].shield.power * 1.1, 'shield');
  close(G.skillOf({ attrs }, 'lastLine', 10).power, G.skillAt('lastLine', 10).power * 1.12, 'last line');
  close(G.skillOf({ attrs }, 'inGoodTime', 5).wordHeal, 0.25, 'hybrid heal');
});

test('power reflects relevant attacks without also multiplying raw attack', () => {
  const stats = (classId, skills) => G.heroStats({ classId, level: 50, jobLevel: 1, attrs, skills });
  close(stats('warrior').knack, 1.12, 'warrior');
  close(stats('mage').knack, 1.3, 'mage');
  close(stats('assassin').knack, 1.12, 'melee assassin');
  const mixed = stats('assassin', { numbingDart: 1 });
  assert.ok(mixed.knack > 1.12 && mixed.knack < 1.48);
  assert.equal(mixed.atk, G.heroStats({ classId: 'assassin', level: 50 }).atk);
});

test('auto-allocation trains both assassin attacks and magical bard skills', () => {
  const venom = G.usualAttrs('assassin', 'venom', 60, 55, 'plaguewright');
  const shadow = G.usualAttrs('assassin', 'shadow', 60, 55, 'duskwalker');
  const hymns = G.usualAttrs('bard', 'hymns', 60, 55, 'warsinger');
  assert.ok(venom.dex > venom.str && venom.str > venom.int);
  assert.ok(shadow.str > shadow.luk && shadow.luk > shadow.agi);
  assert.ok(hymns.int > hymns.dex);
});
