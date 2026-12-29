import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CLASSES, CLASS_IDS, DIFFICULTY_IDS, FINE_FLOOR, ITEM_TEMPLATES, POWERS, RARITY_IDS, Rng, dropChances, findChances, floorOf, lootOf, modsOfItem, rarityOf, relicOf, rollItem } from '@ascension/shared';
import { hurry } from '../scripts/career.mjs';
import { pieceFor, spreadLoot } from '../scripts/spread-loot.mjs';
import { rollRewards } from '../src/game/loot.js';
import { Item } from '../src/models/index.js';
import { database } from './support/harness.js';

describe('what a floor gives', () => {
  it('awards forge materials only on clears, with distinct floor gates and first-clear cores', () => {
    const materials = (floorId, options = {}) => rollRewards({
      hero: { classId: 'mage', level: 100 }, floorId, difficultyId: 'normal',
      won: true, progress: 1, performance: { score: 1 }, seed: 12, ...options,
    }).materials;
    expect(materials(100, { won: false, firstClear: true, finds: ['purse', 'vault', 'merchant'] })).toEqual({});
    for (let floor = 1; floor <= 100; floor++) {
      const base = materials(floor);
      expect(base.ember).toBeGreaterThan(0);
      expect(!!base.resin).toBe(floor >= 6);
      if (floor <= 10) expect(base.core).toBeUndefined();
      if (floor >= 60) expect(base.core).toBe(1);
      const bonus = materials(floor, { firstClear: true });
      expect((bonus.core ?? 0) - (base.core ?? 0)).toBe(floor % 5 ? 0 : floor > 50 ? 2 : 1);
    }
    const firstBossDrops = Array.from({ length: 50 }, (_, seed) => materials(11, { seed }).core ?? 0);
    expect(new Set(firstBossDrops)).toEqual(new Set([0, 1]));
    expect(materials(100, { difficultyId: 'legendary', firstClear: true }).core).toBe(4);
  });

  const win = (over) => rollRewards({ hero: { classId: 'mage', level: 100 }, floorId: 1, difficultyId: 'normal', won: true, progress: 1, performance: { score: 1 }, firstClear: false, seed: 1, ...over }).items;

  it('is its own loot and the relic of its boss, and nothing else', () => {
    for (const classId of CLASS_IDS) {
      for (const floorId of [1, 2, 3, 4, 5, 17, 50, 100]) {
        const finds = lootOf(floorId).map((t) => t.id);
        const relic = relicOf(floorOf(floorId).boss).id;
        const seen = new Set();
        for (let seed = 0; seed < 400; seed++) for (const i of win({ hero: { classId, level: 100 }, floorId, seed, firstClear: seed % 2 > 0 })) seen.add(i.templateId);
        expect([classId, floorId, [...seen].sort()]).toEqual([classId, floorId, [...finds, relic].sort()]);
      }
    }
  });

  it('shares the weapon slot across jobs without crowding out armor and jewelry', () => {
    const count = new Map();
    const weapons = new Set();
    const bonus = new Set();
    for (let seed = 0; seed < 6000; seed++) {
      const [item] = win({ floorId: 1, seed });
      if (item && !ITEM_TEMPLATES[item.templateId].boss) {
        count.set(item.slot, (count.get(item.slot) ?? 0) + 1);
        if (item.slot === 'weapon') weapons.add(ITEM_TEMPLATES[item.templateId].weapon);
      }
      const withCrown = win({ floorId: 1, seed, finds: ['crown'] });
      if (withCrown.length > Number(Boolean(item)) && withCrown.at(-1).slot === 'weapon') bonus.add(ITEM_TEMPLATES[withCrown.at(-1).templateId].weapon);
    }
    const total = [...count.values()].reduce((a, b) => a + b, 0);
    expect(count.size).toBe(3);
    for (const n of count.values()) expect(Math.abs(n / total - 1 / 3)).toBeLessThan(.03);
    expect(weapons).toEqual(new Set(CLASS_IDS.map(id => CLASSES[id].weapon)));
    expect(bonus).toEqual(weapons);
  });

  it('keeps a matching first-clear weapon for every job', () => {
    for (const classId of CLASS_IDS) for (const floorId of [1, 25, 99]) {
      const gift = win({ hero: { classId, level: 100 }, floorId, firstClear: true }).at(-1);
      expect(ITEM_TEMPLATES[gift.templateId].weapon).toBe(CLASSES[classId].weapon);
    }
  });

  it('is a relic about every seventh time, and never a common one', () => {
    const relics = Array.from({ length: 4000 }, (_, seed) => win({ floorId: 7, seed })).flat().filter((i) => ITEM_TEMPLATES[i.templateId].boss);
    expect(relics.length / 4000).toBeCloseTo(0.15, 1);
    expect(relics.some((i) => i.rarity === 'common')).toBe(false);
  });

  it('is at least Rare the first time, and the weapon where the floor has one', () => {
    for (let seed = 0; seed < 200; seed++) {
      const gift = win({ floorId: 3, firstClear: true, seed }).at(-1);
      expect(ITEM_TEMPLATES[gift.templateId]).toMatchObject({ weapon: 'staff', floor: 3 });
      for (const floorId of [3, 4]) expect(['common', 'uncommon']).not.toContain(win({ floorId, firstClear: true, seed }).at(-1).rarity);
    }
  });

  it('is Mythical or Legendary from floor 50 up and nowhere below, first clears and relics included', () => {
    for (const difficultyId of DIFFICULTY_IDS) {
      const found = (floorId) => new Set(Array.from({ length: 1500 }, (_, seed) => win({ floorId, difficultyId, firstClear: seed % 2 > 0, seed })).flat().map((i) => i.rarity));
      for (const floorId of [1, FINE_FLOOR - 1]) expect([difficultyId, floorId, [...found(floorId)].sort()]).toEqual([difficultyId, floorId, ['common', 'rare', 'uncommon']]);
      expect([difficultyId, [...found(FINE_FLOOR)].sort()]).toEqual([difficultyId, [...RARITY_IDS].sort()]);
    }
  });

  it('comes as often as the Tower page says', () => {
    const wins = 20_000;
    for (const [floorId, difficultyId] of [[12, 'normal'], [49, 'legendary'], [50, 'normal'], [77, 'nightmare']]) {
      const count = { find: {}, relic: {}, first: {} };
      let any = 0;
      for (let seed = 0; seed < wins; seed++) {
        const items = win({ floorId, difficultyId, firstClear: true, seed });
        const kinds = items.map((i, n) => (n === items.length - 1 ? 'first' : ITEM_TEMPLATES[i.templateId].boss ? 'relic' : 'find'));
        if (items.length > 1) any++;
        items.forEach((i, n) => (count[kinds[n]][i.rarity] = (count[kinds[n]][i.rarity] ?? 0) + 1));
      }
      const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
      const near = (n, of, pct) => expect(Math.abs((100 * n) / of - pct)).toBeLessThan(4 * Math.sqrt((pct * (100 - pct)) / of) + 0.01);
      near(any, wins, findChances(difficultyId).any);
      near(sum(count.relic), wins, findChances(difficultyId).relic);
      for (const [kind, seen] of Object.entries(count)) {
        const row = dropChances(floorId, difficultyId, kind);
        expect(Object.keys(seen).every((id) => row.some((r) => r.id === id))).toBe(true);
        for (const { id, pct } of row) near(seen[id] ?? 0, sum(seen), pct);
      }
    }
  });

  it('gives regular rings a signature at every rarity and other unbound gear one at Mythical and Legendary', () => {
    for (const classId of CLASS_IDS) {
      const finds = Array.from({ length: 600 }, (_, seed) => win({ hero: { classId, level: 100 }, floorId: 50, difficultyId: 'legendary', firstClear: true, seed })).flat();
      for (const item of finds) {
        const t = ITEM_TEMPLATES[item.templateId];
        const own = !t.boss && !t.bound && (t.slot === 'ring' || rarityOf(item.rarity).power);
        expect([item.templateId, item.rarity, Boolean(item.power)]).toEqual([item.templateId, item.rarity, Boolean(own)]);
        if (!own) continue;
        expect(POWERS).toHaveProperty(item.power);
        expect(modsOfItem(item)).toEqual({ [item.power]: expect.any(Number) });
      }
      expect(finds.some((i) => i.power)).toBe(true);
    }
  });

  it('meets the level requirement even for a hero who hurried here', () => {
    expect(hurry().filter(({ has, needs }) => needs > has)).toEqual([]);
  });
});

describe('spreading old loot over the floors', () => {
  let stopDb;
  beforeAll(async () => {
    stopDb = await database();
  });
  afterAll(() => stopDb?.());
  beforeEach(() => Item.deleteMany({}));

  const characterId = new mongoose.Types.ObjectId();
  const put = async (templateId, source, more = {}) => {
    const item = { ...rollItem(new Rng(3), { templateId, rarity: 'rare', level: 5 }), characterId, enhance: 4, source, ...more };
    return (await Item.create([item]))[0]._id;
  };
  const drop = (floorId) => ({ kind: 'drop', floorId, difficultyId: 'normal' });
  const all = () => Item.find().sort({ _id: 1 }).lean();
  // The sergeant’s band lies on floor 3 now. What was found on floor 1 becomes the key ring of floor 1.
  const [band, keyRing] = ['en.ring', 'en2.ring'];

  it('gives a find the name and picture of its floor and leaves every number', async () => {
    const id = await put(band, drop(1));
    const before = await Item.findById(id).lean();
    expect(await spreadLoot({ write: true })).toMatchObject({ moved: 1, moves: { [`${band} > ${keyRing}`]: 1 } });
    expect(await Item.findById(id).lean()).toEqual({ ...before, templateId: keyRing });
  });

  it('only counts unless it is told to write', async () => {
    await put(band, drop(1));
    const before = await all();
    expect((await spreadLoot()).moved).toBe(1);
    expect(await all()).toEqual(before);
  });

  it('finds nothing left to do the second time', async () => {
    for (const floorId of [1, 2, 3, 4, 5]) for (const kind of ['ring', 'boots', 'sword', 'lute']) await put(`en.${kind}`, drop(floorId));
    await spreadLoot({ write: true });
    const after = await all();
    expect(await spreadLoot({ write: true })).toMatchObject({ moved: 0, stays: 20 });
    expect(await all()).toEqual(after);
  });

  it('leaves starting gear, relics, old shop goods and what is on the market', async () => {
    await put(band, { kind: 'starter' });
    await put(band, { kind: 'shop' });
    await put(band, undefined);
    await put('b.eldergrove', drop(2));
    await put(band, drop(1), { tradeStatus: 'listed' });
    const before = await all();
    expect(await spreadLoot({ write: true })).toEqual({ moves: {}, moved: 0, stays: 4, waiting: 0, listed: 1 });
    expect(await all()).toEqual(before);
  });

  it('never turns a find into another kind of thing, or into one without a name', () => {
    for (const t of Object.values(ITEM_TEMPLATES).filter((x) => /^[a-z]+2?\./.test(x.id) && !x.boss)) {
      for (let floorId = 1; floorId <= 100; floorId++) {
        if (floorOf(floorId).region !== t.region) continue;
        const to = pieceFor({ templateId: t.id, source: drop(floorId) });
        if (to === null) continue;
        expect(ITEM_TEMPLATES[to]).toMatchObject({ slot: t.slot, region: t.region, name: expect.stringMatching(/./) });
        expect(ITEM_TEMPLATES[to].weapon).toBe(t.weapon);
      }
    }
  });
});
