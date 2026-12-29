import { describe, expect, it } from 'vitest';
import { ENEMIES, EQUIPMENT_SWAP, IMBUEMENTS, ITEM_KEYS, ITEM_TEMPLATES, bestElements, propertyRate, withBoon } from '@ascension/shared';
import { clientMessage } from '../src/net/messages.js';
import { cast, duel, evenDice, of, run } from './support/arena.js';

const archer = (stock, skills = {}) => {
  const state = duel({ party: [['archer', { skills }]], dice: evenDice });
  Object.assign(state.foe, { def: ENEMIES.sergeantVane, armor: 0, evasion: 0 });
  Object.assign(state.h, { arrows: { ...stock }, quiver: 'light', itemKeys: ['light', 'fire'] });
  return state;
};

describe('combat items', () => {
  it('only accepts real shortcut indices and arrow types on the wire', () => {
    const accepts = m => clientMessage.safeParse(m).success;
    for (const index of [-1, 1.5, ITEM_KEYS.length]) expect(accepts({ t: 'item', index })).toBe(false);
    expect(accepts({ t: 'item', index: 5 })).toBe(true);
    expect(accepts({ t: 'quiver', element: 'blade' })).toBe(false);
    expect(accepts({ t: 'quiver', element: null })).toBe(true);
  });

  it('recommends the strongest available elements, including ties, for every enemy', () => {
    for (const foe of Object.values(ENEMIES)) {
      const best = Math.max(100, ...IMBUEMENTS.map(id => propertyRate(foe, id)));
      expect(bestElements(foe)).toEqual(IMBUEMENTS.filter(id => best > 100 && propertyRate(foe, id) === best));
    }
    expect(bestElements(ENEMIES.sergeantVane).sort()).toEqual(['fire', 'light']);
  });

  it('fires the last charged arrow and a regular arrow from the same Twin shot, even on a mid-flight switch', () => {
    const { fight, h } = archer({ light: 1, fire: 3 }, { twinShot: 3 });
    h.weapon = { templateId: 'en.bow', imprint: 'poison' };
    cast(fight, h, 'twinShot');
    expect(h.arrowsUsed).toEqual({ light: 1 });
    expect(h.quiver).toBeNull();
    expect(fight.view(h.characterId).shots.map(s => s.arrow)).toEqual(['light', undefined]);
    fight.input(h.characterId, { t: 'item', index: 1 });
    expect(h.quiver).toBe('fire');
    fight.input(h.characterId, { t: 'quiver', element: null });
    expect(h.quiver).toBe('fire');
    const hits = of(run(fight, 1.1), 'dmg', { by: h.id });
    expect(hits.map(e => [e.e, e.rate])).toEqual([['light', 140], ['poison', 65]]);
    expect(fight.view(h.characterId).me.bar).toMatchObject({ quiver: 'fire', arrows: { light: 0, fire: 3 } });
    fight.input(h.characterId, { t: 'item', index: 1 });
    expect(h.quiver).toBeNull();
    fight.input(h.characterId, { t: 'item', index: 0 });
    expect(h.quiver).toBeNull();
    expect(fight.heroResult(h).arrowsUsed).toEqual({ light: 1 });
  });

  it('spends per arrow or rain wave, including passive extra arrows, and skips interrupted casts', () => {
    const { fight, h } = archer({ light: 20 }, { steadyGrip: 2, skyfallVolley: 10, splitVolley: 5 });
    for (let i = 0; i < 3; i++) { cast(fight, h, h.basic); run(fight, 1.2); }
    expect(h.arrowsUsed.light).toBe(4);
    cast(fight, h, 'splitVolley');
    run(fight, 1.3);
    expect(h.arrowsUsed.light).toBe(11);
    cast(fight, h, 'skyfallVolley');
    expect(h.casting).toBeTruthy();
    fight.cancelCast(h);
    expect(h.arrowsUsed.light).toBe(11);
    cast(fight, h, 'skyfallVolley');
    run(fight, 8);
    expect(h.arrowsUsed.light).toBe(15);
  });

  it('keeps both bars exactly full on swaps even when the ratio rounds up', () => {
    const { fight, h } = duel();
    h.stats = { ...h.stats, hp: 397, mana: 397 };
    h.hp = h.mana = 397;
    const stats = { ...h.stats, hp: 505, mana: 505 };
    h.itemKeys = [{ name: 'Guard', stats, gear: [{ templateId: 'en.sword' }], look: {} }];
    fight.input(h.characterId, { t: 'item', index: 0 });
    expect(h.hp).toBe(505);
    expect(h.mana).toBe(505);
  });

  it('keeps buff and boon benefits, cooldowns, partial bottles and resource fractions on gear swaps', () => {
    const { fight, h } = duel();
    const base = h.entry.stats;
    const stats = { ...base, hp: base.hp * 2, mana: base.mana * 2, cards: { maybeTree: 3 } };
    h.itemKeys = [{ ids: ['a'], name: 'Guard', stats, gear: [{ templateId: 'en.sword', imprint: 'fire' }], look: { job: 'holdfast' } }];
    const necklace = Object.values(ITEM_TEMPLATES).find(t => t.bound === 'smallSips');
    h.entry.gear = [{ templateId: necklace.id, rarity: 'legendary', level: 95 }];
    h.bound.draught = { sips: 3 };
    h.potions.health = 5;
    fight.share = 1;
    fight.finds = ['jar', 'heart'];
    fight.refreshStats(h, withBoon(base, 'heart', 1));
    fight.give(h, 'ironRoots', { value: 12, until: fight.now + 30 });
    h.cardState.parry = 17;
    h.ready.shieldBash = 99;
    const initial = h.stats.hp;
    h.hp = initial * .75;
    h.mana = h.stats.mana * .35;
    const swap = () => fight.input(h.characterId, { t: 'item', index: 0 });
    swap();
    expect(h.stats.hp).toBeGreaterThan(stats.hp);
    expect(h.hp / h.stats.hp).toBeCloseTo(.75);
    expect(h.mana / h.stats.mana).toBeCloseTo(.35);
    expect(h.potions.health).toBe(1);
    expect(h.partial.health).toBe(2);
    expect(h.weapon.imprint).toBe('fire');
    expect(h.cards.maybeTree).toBe(3);
    expect(fight.view(h.characterId).me.bar.active).toBe(0);
    swap();
    expect(h.activeSet).toBe(0);
    fight.now += EQUIPMENT_SWAP;
    swap();
    expect(h.activeSet).toBeNull();
    expect(h.potions.health).toBe(5);
    expect(h.stats.hp).toBe(initial);
    expect(h.hp).toBeCloseTo(initial * .75);
    expect(h.ready.shieldBash).toBe(99);
    expect(h.cardState.parry).toBe(17);
    expect(h.cards).toBeFalsy();
  });
});
