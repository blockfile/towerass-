import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heroStats, makeItem, powerOf } from '@ascension/shared';
import { changePiece, compareLoadout, eligibleGear, previewPower } from '../src/lib/loadouts.js';

const piece = (id, templateId, fields) => ({
  id, ...makeItem({ templateId, level: 5, rarity: 'rare' }), cards: [], ...fields,
});

test('a loadout only offers wearable gear, including items already worn', () => {
  const hero = { classId: 'archer', level: 5, items: [
    piece('old', 'en.bow', { equipped: true }), piece('ring', 'en.ring'),
    piece('listed', 'en.bow', { tradeStatus: 'listed' }), piece('wrong', 'en.staff'),
    piece('high', 'en.armor', { needs: 50 }),
  ] };
  assert.deepEqual(eligibleGear(hero).map(i => i.id), ['old', 'ring']);
});

test('replacing a piece recalculates full stats and power without mutating the worn set', () => {
  const worn = [piece('weapon', 'en.bow'), piece('armor', 'en.armor')];
  const hero = { classId: 'archer', jobLevel: 10, level: 20, skills: {}, attrs: { dex: 20 }, items: worn };
  hero.stats = heroStats(hero);
  hero.power = powerOf(hero.stats);
  const bow = piece('spare', 'en.bow', { enhance: 5, cards: ['gatekeeper'] });
  const next = changePiece(worn, 'weapon', bow);
  const rows = compareLoadout(hero, next);
  assert.equal(rows[0].worn, hero.power);
  assert.equal(rows[0].value, previewPower(hero, next));
  assert.equal(rows[0].delta, powerOf(heroStats({ ...hero, items: [bow, worn[1]] })) - hero.power);
  assert.ok(rows[0].delta > 0);
  assert.ok(compareLoadout(hero, worn).every(row => row.delta === 0));
  assert.deepEqual(changePiece(next, 'armor', null), [bow]);
  assert.deepEqual(worn.map(i => i.id), ['weapon', 'armor']);
});
