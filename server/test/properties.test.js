import { describe, expect, it } from 'vitest';
import { ENEMIES, cardValues, skillAt } from '@ascension/shared';
import { incoming, healingFactor } from '../src/game/cardSupport.js';
import { cast, duel, evenDice, of, run } from './support/arena.js';

const room = (classId = 'archer', cards) => {
  const state = duel({ party: [[classId, { stats: { cards } }]], dice: evenDice });
  Object.assign(state.foe, { def: ENEMIES.sergeantVane, armor: 0, evasion: 0 });
  return state;
};

describe('monster properties', () => {
  it('resolves direct, periodic and already-final damage exactly once', () => {
    const { fight, h, foe } = room();
    const hit = data => fight.wound(foe, h, 1000, data);
    expect(hit({ e: 'fire' })).toBe(1400);
    expect(hit({ e: 'light', echo: true })).toBe(1400);
    expect(hit({ dot: 'burn' })).toBe(1400);
    expect(hit({ dot: 'poison' })).toBe(650);
    expect(hit({ dot: 'bleed' })).toBe(1000);
    expect(hit({ dot: 'poison', final: true })).toBe(1000);
    fight.songs.push({ skill: { id: 'hymnOfValor' }, h, until: 100, r: 9 });
    expect(hit({ dot: 'poison' })).toBe(825);
    expect(hit({ e: 'fire' })).toBe(1400);
    fight.songs[0].until = fight.now;
    expect(hit({ dot: 'poison' })).toBe(650);
  });

  it('enchants arrows, preserves weapon identity and applies Blessing only when better', () => {
    const { fight, h, foe } = room();
    const basic = () => {
      cast(fight, h, h.basic);
      return of(run(fight, 1.1), 'dmg', { by: h.id })[0];
    };
    h.weapon = { templateId: 'en.bow', imprint: 'poison' };
    expect(basic()).toMatchObject({ e: 'poison', rate: 65 });
    fight.give(h, 'consecrated', { until: fight.now + 8 });
    expect(basic()).toMatchObject({ e: 'light', rate: 140 });
    foe.def = ENEMIES.theAscendant;
    h.weapon.imprint = 'shadow';
    expect(basic()).toMatchObject({ e: 'shadow', rate: 175 });
    expect(skillAt(h.basic).element).toBe('blade');
  });

  it('honors weapon size and keeps spell elements and spell accuracy intact', () => {
    const swing = size => {
      const { fight, h, foe } = room('warrior');
      h.weapon = { templateId: 'en.sword' };
      foe.def = { ...foe.def, size };
      cast(fight, h, h.basic);
      return of(run(fight, 1), 'dmg', { by: h.id })[0].n;
    };
    expect(Math.abs(swing('medium') - swing('large') * 1.05)).toBeLessThan(1);
    const { fight, h, foe } = duel({ party: [['mage', { skills: { fireball: 1 } }]], dice: evenDice });
    h.weapon = { templateId: 'en.staff', imprint: 'ice' };
    Object.assign(foe, { evasion: 1, def: ENEMIES.sergeantVane });
    cast(fight, h, 'fireball');
    expect(of(run(fight, 3), 'dmg', { by: h.id })[0]).toMatchObject({ e: 'fire', rate: 140 });
  });

  it('gives late support and tank cards stronger bonuses without extra triggers', () => {
    const { fight, h, foe } = room('cleric', cardValues([{ templateId: 'f3.sword', cards: ['firstVoice', 'firstVoice', 'secondGatekeeper'] }]));
    expect(healingFactor(fight, h, h, { direct: true })).toBeCloseTo(1.2);
    foe.boss = true;
    expect(incoming(fight, h, foe, 'melee')).toBeCloseTo(.95);
  });

  it('uses race separately from defensive property and applies upper-floor perks', () => {
    const cards = cardValues([
      { templateId: 'f3.sword', cards: ['legion', 'legion', 'theAscendant'] },
      { templateId: 'en.boots', cards: ['abandonedBoot'] },
    ]);
    const { fight, foe, h } = room('warrior', cards);
    foe.boss = true;
    expect(fight.wound(foe, h, 1000, {})).toBe(1280);
    expect(incoming(fight, h, foe, 'area')).toBeCloseTo(.92);
    foe.def = ENEMIES.firstAscender;
    expect(fight.wound(foe, h, 1000, {})).toBe(1080);
    expect(incoming(fight, h, foe, 'area')).toBeCloseTo(.92);
  });
});
