import { expect, it } from 'vitest';
import { BOSSES, BOSS_AILMENTS, CONTROL_RECOVERY, GRACE, PATTERNS, STATUSES, heroControlled } from '@ascension/shared';
import { basicOf, cast, duel, evenDice, of, press, run, until } from './support/arena.js';

function encounter(floorId = 1, party = [['warrior', { level: 40 }]]) {
  const { fight, h } = duel({ floorId, party, foes: 0, dice: evenDice });
  const boss = fight.boss = fight.spawn(fight.floor.boss, 0, 0, 0);
  Object.assign(boss, { target: h, yaw: Math.PI, restUntil: Infinity, speed: 0 });
  fight.stage = 'boss';
  return { fight, h, boss };
}

it('every boss warns about a signature on one of its own damaging attacks', () => {
  expect(Object.keys(BOSS_AILMENTS)).toHaveLength(BOSSES.length);
  for (const boss of BOSSES) {
    expect(Object.keys(boss.ailments).some((id) => boss.patterns.includes(id))).toBe(true);
    for (const [move, effect] of Object.entries(boss.ailments)) {
      expect([...boss.patterns, ...boss.later]).toContain(move);
      expect(STATUSES[effect.id].bad).toBe(true);
      expect(effect.time).toBeGreaterThan(0);
      const { fight, boss: enemy } = encounter(boss.floorId);
      fight.begin(enemy, move);
      const warnings = fight.view('h0').blows;
      expect(warnings.length).toBeGreaterThan(0);
      expect(warnings.every((b) => b.ailment === effect.id)).toBe(true);
      expect(PATTERNS[move].steps.every((s) => s.dmg && !s.inflict)).toBe(true);
    }
  }
});

it('only heroes hurt by the Gatekeeper slam are stunned, and another boss can use the same slam normally', () => {
  const { fight, h, boss } = encounter(1, Array(8).fill('warrior'));
  const [, dodged, shielded, guarded] = fight.heroes;
  fight.shield(shielded, 1000, 5);
  fight.give(guarded, 'aegis', { until: fight.now + 5, value: 1 });
  fight.begin(boss, 'slam');
  const [b] = fight.blows;
  until(fight, b.flash + 0.1);
  press(fight, dodged, 'dodge');
  until(fight, b.hit + GRACE + 0.1);
  expect(fight.heroes.map((o) => o.statuses.has('stun'))).toEqual([true, false, false, false, true, true, true, true]);
  expect(fight.view(h.characterId).units[0].st).toMatchObject([{ s: 'stun' }]);
  const other = encounter(2);
  other.fight.begin(other.boss, 'slam');
  expect(other.fight.blows[0].step.inflict).toBeUndefined();
});

it('stun stops movement, skills, items, dodging, parrying and reviving, then restores input', () => {
  const { fight, h, boss } = encounter(1, ['warrior', 'mage']);
  const ally = fight.heroes[1];
  fight.fall(ally);
  h.reviving = ally.characterId;
  h.hp *= 0.75;
  const charges = h.charges;
  fight.inflict(h, boss.def.ailments.slam, boss);
  run(fight, 0.25);
  for (const t of ['in', 'cast', 'potion', 'dodge', 'parry', 'revive']) {
    press(fight, h, t, fight.now, { x: 1, skill: basicOf(h), id: 'health', on: true, target: ally.characterId });
  }
  expect(h).toMatchObject({ charges, x: 0, parryUntil: 0, reviving: null, potions: { health: 2 }, busyUntil: 0 });
  expect(of(run(fight, 0.6), 'deny')).toHaveLength(2);
  expect(heroControlled(h.statuses)).toBe(false);
  press(fight, h, 'dodge');
  expect(h.charges).toBe(charges - 1);
});

it('fear drives a hero away inside the arena, respects cleanse and shares recovery with stun', () => {
  const { fight, h, boss } = encounter(7);
  const fear = boss.def.ailments.charge;
  const stun = BOSS_AILMENTS.gatekeeper.slam;
  h.z = -10;
  fight.inflict(h, fear, boss);
  const start = fight.now;
  run(fight, 0.65);
  expect(h.z).toBeLessThan(-11);
  expect(fight.ground.place(h.x, h.z)).toEqual([h.x, h.z]);
  expect(fight.posAt(h, fight.now).z).toBe(h.z);
  fight.cleanse(h);
  fight.inflict(h, stun, boss);
  expect(heroControlled(h.statuses)).toBe(false);
  until(fight, start + fear.time + CONTROL_RECOVERY + 0.1);
  fight.inflict(h, stun, boss);
  expect(h.statuses.has('stun')).toBe(true);
});

it.each([[3, 'cleave', 'bleed'], [6, 'volley', 'poison'], [5, 'volley', 'burn']])(
  'floor %i passes %s damage over time to the hero until cleansed', (floor, move, id) => {
    const { fight, h, boss } = encounter(floor);
    fight.begin(boss, move);
    const events = run(fight, 2.9);
    expect(h.statuses.has(id)).toBe(true);
    expect(of(events, 'dmg', { dot: id }).length).toBeGreaterThan(0);
    fight.cleanse(h);
    expect(of(run(fight, 1.2), 'dmg', { dot: id })).toHaveLength(0);
  },
);

it('a control hit interrupts channeling once and preserves its committed cooldown', () => {
  const { fight, h, boss } = encounter(1, [['mage', { level: 70, skills: { skyAnswers: 1 }, slots: ['skyAnswers'] }]]);
  boss.hp = boss.maxHp = 1e9;
  cast(fight, h, 'skyAnswers');
  run(fight, 0.9);
  const ready = h.ready.skyAnswers;
  expect(h.casting?.released).toBe(true);
  fight.hurt(h, 1, boss, fight.now, boss.def.ailments.slam);
  expect(h.casting).toBeNull();
  expect(h.ready.skyAnswers).toBe(ready);
  expect(of(run(fight, 0.2), 'castCancel')).toMatchObject([{ interrupted: true, ready }]);
});
