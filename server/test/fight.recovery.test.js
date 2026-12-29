import { describe, expect, it } from 'vitest';
import { HP_REGEN, UNIT_FLAG, hpRegenRate, skillAt, skillText } from '@ascension/shared';
import { duel, evenDice, of, press, run } from './support/arena.js';

function party(rank = 10) {
  const stats = { hp: 10000, mana: 1000, def: 0 };
  const tank = ['warrior', { job: 'holdfast', jobLevel: 70, stats, skills: { stormwall: rank, standard: 1 } }];
  const allies = ['mage', 'cleric', 'bard', 'archer', 'assassin'].map(c => [c, { stats }]);
  const { fight, h, foe } = duel({ party: [tank, ...allies], dice: evenDice });
  const link = ally => press(fight, h, 'cast', fight.now, { skill: 'stormwall', allyId: ally.id });
  return { fight, h, foe, allies: fight.heroes.slice(1), link };
}

const recovering = fight => !!(fight.snapshot()[0][7] & UNIT_FLAG.recovering);

describe('Natural recovery', () => {
  it('waits five seconds, restores 0.5% per second in battle and 2% between rooms without healing procs', () => {
    const { fight, h, foe } = party();
    fight.lose(h, 1000, foe.id);
    run(fight, 4.9);
    expect(recovering(fight)).toBe(false);
    run(fight, .1);
    expect(h.hp).toBeCloseTo(9000);
    const events = run(fight, 1);
    expect(recovering(fight)).toBe(true);
    expect(h.hp).toBeCloseTo(9050);
    expect(of(events, 'heal')).toHaveLength(0);
    expect(hpRegenRate('boss')).toBe(.005);
    expect(hpRegenRate('way')).toBe(.02);
    fight.setStage('breath');
    run(fight, 2);
    expect(h.hp).toBeCloseTo(9450);
    run(fight, 3);
    expect(h.hp).toBe(10000);
    expect(recovering(fight)).toBe(false);
  });

  it('ignores fully shielded hits and restarts the delay on a partial hit or a poison tick', () => {
    const { fight, h, foe } = party();
    fight.lose(h, 500, foe.id);
    run(fight, 4);
    fight.shield(h, 100, 8);
    fight.lose(h, 80, foe.id);
    run(fight, 2);
    expect(h.hp).toBeCloseTo(9550);
    fight.lose(h, 70, foe.id);
    expect(recovering(fight)).toBe(false);
    expect(h.hp).toBeCloseTo(9500);
    run(fight, 4);
    fight.give(h, 'poison', { until: fight.now + 2, by: foe.id, dps: 100 });
    run(fight, 6);
    expect(h.hp).toBeCloseTo(9300);
    expect(recovering(fight)).toBe(false);
    run(fight, 2);
    expect(h.hp).toBeCloseTo(9350);
  });

  it('does not raise downed heroes and waits after revival', () => {
    const { fight, h, foe } = party();
    fight.lose(h, 500, foe.id);
    fight.fall(h);
    run(fight, 7);
    expect(h.hp).toBe(0);
    expect(recovering(fight)).toBe(false);
    fight.raise(h);
    const raised = h.hp;
    run(fight, HP_REGEN.delay);
    expect(h.hp).toBeCloseTo(raised);
    run(fight, 1);
    expect(h.hp).toBeCloseTo(raised + 50);
  });
});

describe('Holdfast — Stormwall', () => {
  it('scales the displayed split and actual number of targets through all ten ranks', () => {
    const shares = [20, 26, 31, 37, 42, 48, 53, 59, 64, 70];
    for (const [i, pct] of shares.entries()) {
      const rank = i + 1;
      const limit = 1 + Math.floor(i / 3);
      const skill = skillAt('stormwall', rank);
      expect(skill.links).toBe(limit);
      expect(skillText('stormwall', rank).some(word => word.now === pct + '%')).toBe(true);
      const { fight, h, allies, link } = party(rank);
      for (const ally of allies.slice(0, limit + 1)) {
        link(ally);
        run(fight, .45);
      }
      expect(allies.map(ally => fight.value(ally, 'oath'))).toEqual(allies.map((_, index) => index < limit ? pct / 100 : 0));
      expect(fight.freeCasts(h).stormwall).toBeUndefined();
    }
    expect(skillText('stormwall', 3)).toContainEqual({ now: '1', next: '2' });
  });

  it('spends MP once, skips duplicate targets and shares one five-second window without repeating the taunt', () => {
    const { fight, h, allies, link } = party();
    const [mage, cleric, bard] = allies;
    link(mage);
    const ready = h.ready.stormwall;
    const first = fight.freeCasts(h).stormwall;
    expect(first).toMatchObject({ linked: [mage.id], limit: 4, name: 'Link 2/4' });
    expect(h.mana).toBe(974);
    run(fight, .5);
    const taunt = h.statuses.get('taunt').until;
    const mana = h.mana;
    link(mage);
    expect(fight.freeCasts(h).stormwall).toEqual(first);
    link(cleric);
    expect(h.mana).toBe(mana);
    expect(h.ready.stormwall).toBe(ready);
    expect(fight.freeCasts(h).stormwall).toMatchObject({ linked: [mage.id, cleric.id], until: first.until });
    run(fight, .5);
    expect(h.statuses.get('taunt').until).toBe(taunt);
    expect(fight.value(cleric, 'guard')).toBe(.15);
    run(fight, 4.2);
    link(bard);
    run(fight, .5);
    expect(bard.statuses.has('oath')).toBe(false);
    expect(fight.freeCasts(h).stormwall).toBeUndefined();
    run(fight, 7);
    expect(mage.statuses.has('oath')).toBe(false);
    expect(cleric.statuses.has('oath')).toBe(false);
  });

  it('redirects direct hits and poison once and resets recovery for both heroes', () => {
    const { fight, h, foe, allies: [mage], link } = party();
    link(mage);
    run(fight, 5.5);
    expect(h.shield).toBe(0);
    foe.atk = 1000;
    fight.hurt(mage, 1, foe, fight.now);
    expect(h.hp).toBeCloseTo(9300);
    expect(mage.hp).toBeCloseTo(9700);
    fight.give(mage, 'poison', { until: fight.now + 1, dps: 100, by: foe.id });
    run(fight, 1.1);
    expect(h.hp).toBeCloseTo(9230);
    expect(mage.hp).toBeCloseTo(9670);
    expect(h.hpRegenAt).toBeCloseTo(mage.hpRegenAt);
    expect(h.hpRegenAt).toBeGreaterThan(fight.now + 4.8);
    fight.lose(mage, 100, mage.id);
    expect(h.hp).toBeCloseTo(9230);
  });

  it('applies the tank’s guard and shield, then breaks all links if a hit downs the tank', () => {
    const { fight, h, foe, allies: [mage, cleric], link } = party();
    link(mage);
    run(fight, .5);
    link(cleric);
    run(fight, .5);
    const shield = h.shield;
    expect(fight.keepOath(mage, 100, foe.id)).toBeCloseTo(30);
    expect(h.shield).toBeCloseTo(shield - 49);
    expect(h.hp).toBe(h.stats.hp);
    run(fight, 4.5);
    h.hp = 20;
    fight.keepOath(mage, 100, foe.id);
    expect(h.down).toBe(true);
    expect(mage.statuses.has('oath')).toBe(false);
    expect(fight.keepOath(cleric, 100, foe.id)).toBe(100);
  });

  it('preserves a planted Standard and rejects self and out-of-range recasts without spending a link', () => {
    const { fight, h, allies: [mage, cleric], link } = party(4);
    press(fight, h, 'cast', fight.now, { skill: 'standard', tx: 0, tz: 0 });
    run(fight, .7);
    link(mage);
    run(fight, .5);
    const offer = fight.freeCasts(h);
    expect(offer.standard.kind).toBe('repeat');
    expect(offer.stormwall.name).toBe('Link 2/2');
    link(h);
    cleric.x = 25;
    link(cleric);
    expect(fight.freeCasts(h)).toEqual(offer);
    cleric.x = 1;
    link(cleric);
    run(fight, .5);
    expect(fight.value(cleric, 'oath')).toBe(.37);
    expect(fight.freeCasts(h)).toEqual({ standard: offer.standard });
  });

  it('does not offer more links than there are teammates', () => {
    const { fight, h } = duel({ party: [['warrior', { job: 'holdfast', jobLevel: 70, skills: { stormwall: 10 } }], 'cleric'] });
    press(fight, h, 'cast', fight.now, { skill: 'stormwall', allyId: fight.heroes[1].id });
    run(fight, .5);
    expect(fight.value(fight.heroes[1], 'oath')).toBe(.7);
    expect(fight.freeCasts(h).stormwall).toBeUndefined();
  });

  it('retires the oldest overlapping link and removes protection on disconnect', () => {
    const { fight, h, allies, link } = party(4);
    for (const ally of allies.slice(0, 2)) { link(ally); run(fight, .5); }
    h.ready.stormwall = 0;
    link(allies[2]);
    run(fight, .5);
    expect(allies.map(a => a.statuses.has('oath'))).toEqual([false, true, true, false, false]);
    fight.setOnline(h.characterId, false);
    expect(allies.every(a => !a.statuses.has('oath'))).toBe(true);
    expect(fight.freeCasts(h).stormwall).toBeUndefined();
  });
});
