import { describe, expect, it } from 'vitest';
import { BOUND, BOUND_IDS, ITEM_TEMPLATES, Rng, SLOT_KEY, boundOf, boundOn, boundWords, rollItem } from '@ascension/shared';
import { bindings } from '../src/game/bound.js';
import { Fight } from '../src/game/fight.js';
import { cast, duel, hero, press, run } from './support/arena.js';

const pieces = Object.values(ITEM_TEMPLATES).filter((t) => t.bound);
const piece = (id, rarity = 'legendary') => ({ templateId: pieces.find((t) => t.bound === id).id, rarity, level: 95 });
const use = (h, id, rarity) => { h.bound = bindings(boundOn([piece(id, rarity)])); };

describe('equipment bindings', () => {
  it('has a real drop in the correct slot and a usable description at both tiers for every skill', () => {
    expect(new Set(pieces.map((t) => t.bound))).toEqual(new Set(BOUND_IDS));
    expect(BOUND_IDS).toHaveLength(22);
    for (const t of pieces) {
      expect(t.floor).toBeGreaterThanOrEqual(50);
      expect(BOUND[t.bound].key).toBe(SLOT_KEY[t.slot]);
      for (const rarity of ['common', 'uncommon', 'rare', 'epic', 'legendary']) {
        const item = rollItem(new Rng(96), { templateId: t.id, rarity, level: t.floor, classId: 'mage' });
        const b = boundOf(item);
        if (!['epic', 'legendary'].includes(rarity)) expect(b).toBeNull();
        else {
          expect(b).toEqual({ id: t.bound, level: rarity === 'legendary' ? 2 : 1 });
          expect(JSON.stringify(boundWords(b))).not.toMatch(/undefined|NaN/);
          expect(item.power).toBeUndefined();
        }
      }
    }
    expect(boundOn([piece('thirdStroke', 'epic'), piece('finishingTouch')]).blow.id).toBe('finishingTouch');
  });

  it('teleports without granting a roll, caps distance and ignores old movement', () => {
    const { h, fight } = duel();
    use(h, 'elsewhere');
    press(fight, h, 'dodge', fight.now, { dx: 1, dz: 0 });
    expect(h.x).toBe(6);
    expect(h.safe).toEqual([]);
    expect(h.charges).toBe(h.maxCharges - 1);
    press(fight, h, 'in', fight.now - 0.05, { x: 0 });
    expect(h.x).toBe(6);
    expect(run(fight, 0.3).some((e) => e.k === 'go')).toBe(true);
    run(fight, 0.3);
    press(fight, h, 'dodge', fight.now, { dx: 1, dz: 0 });
    expect(Math.hypot(h.x, h.z)).toBeLessThan(12);
  });

  it('splits a full MP draught into thirds with Small sips and bills a single bottle', () => {
    const member = { ...hero(1), gear: [piece('smallSips')], potions: { fullMana: 1 } };
    const f = new Fight({ floorId: 1, difficultyId: 'normal', heroes: [member], seed: 4 });
    const [h] = f.heroes;
    expect(h.potions.fullMana).toBe(3);
    for (const left of [2, 1, 0]) {
      h.mana = 0;
      press(f, h, 'potion', f.now, { id: 'fullMana' });
      expect(h.mana).toBeCloseTo(h.stats.mana / 3);
      expect(h.potions.fullMana).toBe(left);
      expect(h.used.fullMana).toBe(1);
      run(f, 1.3);
    }
  });

  it('only bills the bottles that have been opened', () => {
    const f = new Fight({ floorId: 1, difficultyId: 'normal', heroes: [{ ...hero(1), gear: [piece('smallSips')] }], seed: 4 });
    const [h] = f.heroes;
    expect(h.potions.health).toBe(6);
    for (const used of [1, 1, 1, 2]) {
      press(f, h, 'potion', f.now, { id: 'health' });
      expect(h.used.health).toBe(used);
      run(f, 1.3);
    }
  });

  for (const id of BOUND_IDS) it('executes ' + id + ' through its assigned control', () => {
    for (const rarity of ['epic', 'legendary']) {
      const { fight: f, h, foe } = duel({ party: id === 'longArm' ? [['cleric', { skills: { callBack: 1 } }], 'warrior'] : ['warrior', 'cleric'] });
      const o = f.heroes[1];
      use(h, id, rarity);
      const key = BOUND[id].key;
      const before = foe.hp;
      if (key === 'space') {
        press(f, h, 'dodge', f.now, { dz: 1 });
        run(f, 0.8);
        if (id === 'thinIce' || id === 'burntGround' || id === 'bothFeet') expect(foe.hp).toBeLessThan(before);
        if (id === 'standIn') expect(f.marks(foe)[0].decoy).toBe(true);
        if (id === 'longGlide') expect(h.glideUntil).toBeGreaterThan(f.now);
      } else if (key === 'parry') {
        press(f, h, 'parry');
        f.boundParry(h, foe, true, true);
        if (id === 'returnToSender') expect(f.shots).toHaveLength(1);
        if (id === 'coldHandshake') expect(foe.statuses.has('frozen')).toBe(true);
        if (id === 'comeCloser' || id === 'armsLength') expect(foe.z).not.toBe(0);
        if (id === 'notAnotherWord') expect(foe.statuses.has('stun')).toBe(true);
      } else if (key === 'blow') {
        if (id === 'itComesBack' || id === 'rightDistance') foe.z = 3;
        if (id === 'finishingTouch') f.grant(foe, { id: 'stun', time: 3 }, h);
        for (let i = 0; i < 3; i++) {
          cast(f, h, h.basic, foe);
          run(f, 0.9);
        }
        expect(foe.hp).toBeLessThan(before);
        if (id === 'finishingTouch') expect(h.finisherAt).toBeGreaterThan(f.now);
        if (id === 'thirdStroke') expect(h.stroke).toBe(0);
      } else if (key === 'draught') {
        h.hp = 1;
        press(f, h, 'potion', f.now, { id: 'health' });
        run(f, 1.2);
        expect(h.hp).toBeGreaterThan(1);
        if (id === 'spilledCup') expect(foe.statuses.has('wet')).toBe(true);
        if (id === 'putItDown') expect(h.hp).toBeGreaterThan(0.24 * h.stats.hp);
      } else {
        expect(key).toBe('help');
        f.fall(o);
        press(f, h, 'revive', f.now, { target: o.characterId, on: true });
        run(f, 3.2);
        expect(o.down).toBe(true);
        cast(f, h, 'callBack', o);
        run(f, 1);
        expect(o.down).toBe(false);
        expect(o.mercyUntil - o.movedAt).toBeCloseTo(rarity === 'epic' ? 2.5 : 3.5);
      }
      expect(Number.isFinite(h.mana)).toBe(true);
      expect(Number.isFinite(foe.hp)).toBe(true);
    }
  });
});
