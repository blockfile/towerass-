import { describe, expect, it } from 'vitest';
import { CARD_DEFS, cardValues, heroStats, makeItem, skillAt, startingAttrs } from '@ascension/shared';
import { incoming } from '../src/game/cardSupport.js';
import { cast, duel, evenDice, of, press, run } from './support/arena.js';

function loadout(...ids) {
  const groups = new Map();
  for (const id of ids) {
    const { slot } = CARD_DEFS[id];
    if (!groups.has(slot)) groups.set(slot, []);
    groups.get(slot).push(id);
  }
  return Array.from(groups, ([slot, cards]) => ({
    ...makeItem({ templateId: slot === 'weapon' ? 'f3.sword' : 'en.' + slot, rarity: 'rare', level: 25 }),
    cards, equipped: true,
  }));
}

function equipped(ids, classId = 'warrior', skills = {}) {
  return [classId, { skills, stats: { cards: cardValues(loadout(...ids)) } }];
}

function arena(...party) {
  const a = duel({ party, dice: evenDice });
  a.foe.evasion = 0;
  return a;
}

describe('monster cards in combat', () => {
  it('applies both copies only against bosses and also allows a different third card', () => {
    const { fight, h, foe } = arena(equipped(['gatekeeper', 'gatekeeper', 'sergeantVane']));
    expect(h.cards).toEqual({ gatekeeper: 10, sergeantVane: 8 });
    foe.armor = 0;
    foe.boss = false;
    expect(fight.wound(foe, h, 1000, {})).toBe(1000);
    foe.boss = true;
    expect(fight.wound(foe, h, 1000, {})).toBe(1100);
    expect(fight.wound(foe, h, 1000, { dot: 'burn' })).toBe(1100);
  });

  it('two Parched One cards share a timer and pay only on a manual Perfect Dodge', () => {
    const { fight, h } = arena(equipped(['parchedOne', 'parchedOne']));
    h.mana = 0;
    fight.reward(h, 'dodge', false);
    fight.reward(h, 'parry', true);
    expect(h.mana).toBe(0);
    fight.reward(h, 'dodge', true);
    fight.reward(h, 'dodge', true);
    expect(h.mana).toBeCloseTo(h.stats.mana * .08);
    fight.now += 6;
    fight.reward(h, 'dodge', true);
    expect(h.mana).toBeCloseTo(h.stats.mana * .16);
  });

  it('two Pack of One cards produce one extra strike every fourth successful basic, without recursion', () => {
    const { fight, h } = arena(equipped(['packOfOne', 'packOfOne'], 'archer'));
    for (let i = 1; i <= 8; i++) {
      cast(fight, h, h.basic);
      const hits = of(run(fight, .9), 'dmg', { by: h.id });
      expect(hits.length).toBe(i % 4 === 0 ? 2 : 1);
      if (i % 4 === 0) {
        expect(hits[1].echo).toBe(1);
        expect(hits[1].n).toBe(Math.max(1, Math.round(hits[0].n * .36)));
      }
    }
  });

  it('charges a discounted Twin shot once and refunds once for its two arrows', () => {
    function attack(ids) {
      const { fight, h } = arena(equipped(ids, 'archer', { twinShot: 1 }));
      cast(fight, h, 'twinShot');
      const cost = h.stats.mana - h.mana;
      expect(cost).toBeCloseTo(skillAt('twinShot', 1).mana * .95);
      expect(of(run(fight, 1.4), 'dmg', { by: h.id }).length).toBe(2);
      return h.mana;
    }
    expect(attack(['rubricant', 'rubricant', 'littleDipper']) - attack(['littleDipper'])).toBeCloseTo(1.14);
  });

  it('settles a single-target refund after the last field tick, including late arrivals', () => {
    function field(ids, second) {
      const { fight, h } = arena(equipped(ids, 'mage', { cinderfield: 1 }));
      const skill = skillAt('cinderfield', 1);
      h.mana = 10;
      fight.layField(h, skill, 0, 0, { cost: 20, run: 42 });
      run(fight, .5);
      if (second) {
        const late = fight.spawn(fight.floor.minions[0], 0, 0);
        Object.assign(late, { restUntil: Infinity, inertUntil: 0, speed: 0 });
      }
      run(fight, skill.time + .25);
      return h.mana;
    }
    const baseline = field([], false);
    expect(field(['rubricant'], false) - baseline).toBeCloseTo(1);
    expect(field(['rubricant'], true)).toBeCloseTo(baseline);
  });

  it('strengthens each new portion of overflow without re-scaling old shields or exceeding the cap', () => {
    const { fight, h } = arena(equipped(['abbessNil', 'abbessNil'], 'cleric'), equipped(['kelpFather']));
    const ally = fight.heroes[1];
    fight.heal(ally, 10, h);
    fight.heal(ally, 10, h);
    expect(ally.shield).toBeCloseTo(4 * 1.08);
    fight.heal(ally, 1e4, h);
    expect(ally.shield).toBeCloseTo(ally.stats.hp * .08);
    fight.shield(ally, 200, 4);
    fight.heal(ally, 20, h);
    expect(ally.shield).toBeCloseTo(216);
  });

  it('only grants Air Bubble after leaving a healing field and expires it after four seconds', () => {
    const { fight, h } = arena(equipped(['airBubble']));
    fight.fields.push({ x: h.x, z: h.z, skill: { r: 1, aid: [{ heal: {} }] }, next: Infinity, until: fight.now + 8 });
    function heal() {
      run(fight, .1);
      h.hp = 10;
      fight.heal(h, 50);
      return h.hp;
    }
    expect(heal()).toBe(60);
    h.x += 2;
    expect(heal()).toBeCloseTo(63);
    run(fight, 4);
    expect(heal()).toBe(60);
  });

  it('one Usher skill occupies a key, checks the active weapon and shares the cooldown across swaps', () => {
    const cards = cardValues(loadout('usher', 'usher'));
    const { fight, h } = arena(['warrior', { slots: [null, 'callBack', 'callBack'], stats: { cards } }], 'mage');
    const ally = fight.heroes[1];
    const revive = () => press(fight, h, 'cast', fight.now, { skill: 'callBack', allyId: ally.id });
    expect(h.keys).toEqual([null, 'callBack']);
    expect(h.skills.callBack).toBe(1);
    expect(fight.view(h.characterId).me.grantedSkill).toBe('callBack');
    fight.fall(ally);
    h.itemKeys = [{ name: 'Reserve', ids: ['spare'], gear: [], stats: { ...h.stats, cards: {} } }];
    const swap = () => press(fight, h, 'item', fight.now, { index: 0 });
    swap();
    revive();
    expect(fight.usable(h, 'callBack')).toBe(false);
    expect(h.casting).toBeFalsy();
    run(fight, 5);
    expect(ally.down).toBe(true);
    swap();
    const mana = h.mana;
    revive();
    expect(h.casting.job.skill.level).toBe(1);
    expect(mana - h.mana).toBe(50);
    run(fight, 5);
    expect(ally.down).toBe(false);
    const ready = h.ready.callBack;
    expect(ready).toBeGreaterThan(fight.now);
    fight.fall(ally);
    swap();
    run(fight, 5);
    swap();
    h.mana = h.stats.mana;
    revive();
    expect(fight.usable(h, 'callBack')).toBe(true);
    expect(h.ready.callBack).toBe(ready);
    expect(h.casting).toBeFalsy();
    expect(fight.view(h.characterId).me.ready.callBack).toBe(ready);
  });

  it('never overrides a Cleric’s learned rank or automatically adds an unslotted card skill', () => {
    const { fight, h } = arena(equipped(['usher'], 'cleric', { callBack: 10 }), equipped(['usher']));
    expect(h.skills.callBack).toBe(10);
    expect(h.grantedSkill).toBeNull();
    expect(fight.usable(fight.heroes[1], 'callBack')).toBe(false);
  });

  it('applies Well rope and both Usher cards to skill resurrection only', () => {
    const { fight, h } = arena(equipped(['usher', 'usher'], 'cleric', { callBack: 1 }), equipped(['wellRope']));
    const ally = fight.heroes[1];
    fight.fall(ally);
    ally.mana = h.mana = 0;
    fight.raise(ally);
    expect(ally.mana).toBe(0);
    fight.fall(ally);
    fight.raise(ally, {}, h);
    expect(h.mana).toBeCloseTo(h.stats.mana * .16);
    expect(ally.mana).toBeCloseTo(ally.stats.mana * .10);
  });

  it('Velvet rope protects only near a fallen teammate still in the fight', () => {
    const { fight, h, foe } = arena(equipped(['velvetRope']), 'mage');
    const ally = fight.heroes[1];
    const damage = () => incoming(fight, h, foe, 'melee');
    expect(damage()).toBe(1);
    fight.fall(ally);
    ally.x = h.x + 4;
    expect(damage()).toBeCloseTo(.92);
    ally.x += .1;
    expect(damage()).toBe(1);
    ally.x = h.x;
    ally.gone = true;
    expect(damage()).toBe(1);
  });

  it('reduces incoming stun and poison durations and increases outgoing burn damage', () => {
    const { fight, h, foe } = arena(equipped(['weaver', 'bellcap', 'lampkeeper', 'lampkeeper']));
    fight.inflict(h, { id: 'poison', time: 5, power: .05 }, foe);
    fight.inflict(h, { id: 'stun', time: 2 }, foe);
    expect(h.statuses.get('stun').until - fight.now).toBeCloseTo(1.7);
    expect(h.statuses.get('poison').until - fight.now).toBeCloseTo(4);
    fight.grant(foe, { id: 'burn', power: 1, time: 3 }, h);
    expect(foe.statuses.get('burn').dps).toBeCloseTo(h.stats.atk * 1.24);
  });

  it('can load and simulate every real card on matching gear without non-finite results', () => {
    for (const { id, value } of Object.values(CARD_DEFS)) {
      const items = loadout(id);
      const stats = heroStats({ classId: 'warrior', level: 25, attrs: startingAttrs(), items, skills: {} });
      const { fight, h, foe } = arena(['warrior', { level: 25, stats }]);
      expect(h.cards[id], id).toBe(value);
      h.hp *= .4;
      fight.reward(h, 'parry', true);
      fight.reward(h, 'dodge', true);
      fight.heal(h, 10, h, false, { direct: true });
      fight.hurt(h, .2, foe, fight.now, undefined, 'projectile');
      cast(fight, h, h.basic);
      const hits = of(run(fight, .8), 'dmg', { by: h.id });
      expect(hits.length, id).toBeGreaterThan(0);
      const results = [h.hp, h.mana, h.shield, h.speed, foe.hp, ...hits.map(e => e.n), ...Object.values(h.stats.cardPace)];
      expect(results.every(Number.isFinite), id).toBe(true);
    }
  });
});
