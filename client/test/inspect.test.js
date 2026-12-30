import assert from 'node:assert/strict';
import test from 'node:test';
import { SKILLS } from '@ascension/shared';
import { draughtText, skillInfo, statusText } from '../src/lib/inspect.js';

test('skill previews and final ranks resolve all placeholders for every job', () => {
  for (const [id, skill] of Object.entries(SKILLS)) {
    for (const rank of [0, skill.max]) {
      const info = skillInfo(id, rank);
      assert.equal(info.name, skill.name);
      assert.ok(info.text, id);
      assert.doesNotMatch(info.text + info.facts.flat().join(' '), /NaN|undefined|Infinity|[{}]/, id);
      if (skill.kind === 'passive') assert.deepEqual(info.facts, []);
    }
  }
});

test('Stormwall shows the link limit and the free follow-up for the rank in use', () => {
  assert.equal(Object.fromEntries(skillInfo('stormwall', 1).facts).Links, 1);
  const free = { id: 'stormwall', kind: 'repeat', linked: [2], limit: 3, name: 'Link 2/3' };
  const followUp = skillInfo('stormwall', 10, undefined, { free });
  assert.equal(followUp.name, 'Link 2/3');
  assert.match(followUp.text, /70%/);
  assert.deepEqual(Object.fromEntries(followUp.facts), { Mana: 'Free', Cooldown: 'None', Links: '1 / 3' });
});

test('Mend shows its short ranked cooldown with DEX and equipment applied', () => {
  const card = (level, stats) => Object.fromEntries(skillInfo('mend', level, stats).facts);
  assert.deepEqual(card(1), { Mana: 22, Cooldown: '0.5s', Target: 'One hero' });
  assert.equal(card(1, { attrs: { int: 50 }, atk: 900 })['Healing power'], 265);
  assert.equal(card(10).Cooldown, '0.41s');
  assert.equal(card(10, { attrs: { dex: 100 }, cooldown: .2 }).Cooldown, '0.3s');
});

test('skill cards reflect INT, DEX, cast time, channel duration and free casts', () => {
  const stats = { speed: 100, attrs: { dex: 50, int: 64 } };
  const fire = skillInfo('fireball', 1, stats);
  assert.match(fire.text, /277% fire damage/);
  assert.deepEqual(Object.fromEntries(fire.facts), { Mana: 20, Cooldown: '4.94s', Cast: '0.267s' });
  const water = skillInfo('fountain', 3, stats);
  assert.equal(Object.fromEntries(water.facts).Channel, '1.2s');
  const free = skillInfo('fireball', 1, stats, { free: { kind: 'answer' } });
  assert.deepEqual(Object.fromEntries(free.facts), { Mana: 'Free', Cooldown: 'None' });
});

test('ailment cards use the received damage rate, magnitude and target type', () => {
  for (const id of ['poison', 'bleed', 'burn']) assert.match(statusText(id, 7.125), /7\.13 damage per second/);
  assert.match(statusText('slow', 0.25), /movement speed by 25%/);
  assert.match(statusText('weaken', 0.15), /damage dealt by 15%/);
  assert.match(statusText('shield', 6.9), /7 damage/);
  assert.match(statusText('stun'), /Cannot move/);
  assert.match(statusText('stun', 0, true), /more slowly/);
});

test('draught cards describe the immediate recovery of one use', () => {
  assert.match(draughtText('health'), /40%/);
  assert.match(draughtText('health', { first: 0.2 }), /20%/);
  assert.match(draughtText('mana', { first: 0.2 }), /60%/);
  assert.match(draughtText('mana', { sips: 3 }), /20%/);
});

test('Twin shot shows its ASPD interval and responds to live haste', () => {
  const card = (agi, swift = 0) => Object.fromEntries(skillInfo('twinShot', 1, { speed: 108, attrs: { agi } }, { swift }).facts);
  assert.deepEqual(card(99), { Mana: 12, 'ASPD interval': '0.14s' });
  assert.notEqual(card(50)['ASPD interval'], card(50, .2)['ASPD interval']);
  const stats = { speed: 108, attrs: { agi: 99 }, cards: { littleDipper: 5 } };
  const paid = Object.fromEntries(skillInfo('twinShot', 5, stats).facts);
  assert.equal(paid.Mana, 11.4);
  assert.equal(paid['Hit refund'], '5 MP / 2s');
  const free = Object.fromEntries(skillInfo('twinShot', 5, stats, { free: { kind: 'answer' } }).facts);
  assert.equal(free.Mana, 'Free');
  assert.equal(free['Hit refund'], undefined);
});

test('buff tooltips identify the target and show flat attributes at the selected rank', () => {
  const self = skillInfo('longDraw', 10);
  const wind = skillInfo('lanceBolt', 5);
  assert.equal(Object.fromEntries(wind.facts).Buff, 'Entire party');
  assert.match(wind.text, /20% movement speed and \+5% evasion/);
  assert.match(statusText('windWalker', .2), /\+5%.*Boss attacks bypass/);
  const party = skillInfo('windstep', 1);
  assert.equal(Object.fromEntries(self.facts).Buff, 'Self');
  assert.equal(Object.fromEntries(party.facts).Buff, 'Entire party');
  const aid = Object.fromEntries(skillInfo('sanctuary', 7).facts);
  assert.equal(aid.Target, 'One hero');
  assert.equal(aid.Buff, 'Entire party');
  assert.match(self.text, /\+14 DEX \/ AGI/);
  assert.match(statusText('trailWind', 4), /\+4 AGI\./);
  assert.doesNotMatch(statusText('hawkFocus', 14), /%/);
});

test('selected rank agrees with preview, combat, DEX and live card bonuses including borrowed spells', async () => {
  const { skillDemo } = await import('../src/lib/skillDemo.js');
  const { spellTiming, skillAt } = await import('@ascension/shared');
  const stats = { speed: 100, attrs: { dex: 100, int: 20 }, castSpeed: .16, cards: { lastLantern: 16 } };
  const c = { classId: 'mage', stats, skills: { cataclysm: 10 }, castRanks: { cataclysm: 3 } };
  const preview = skillDemo(c, 'cataclysm')[0];
  assert.equal(preview.s.level, 3);
  assert.equal(preview.wind, spellTiming(skillAt('cataclysm', 3), stats).wind);
  assert.equal(Object.fromEntries(skillInfo('cataclysm', 10, stats).facts).Cast, '1.4s');
  assert.equal(Object.fromEntries(skillInfo('cataclysm', 3, stats).facts).Cast, '0.572s');
  assert.equal(Object.fromEntries(skillInfo('cloudburst', 10, stats).facts).Cast, '0.84s');
  assert.equal(skillInfo('lent_fireball', 1, stats).level, 1);
  assert.equal(skillInfo('lent_fireball', undefined, stats).level, 5);
});
