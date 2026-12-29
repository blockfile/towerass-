import { describe, expect, it } from 'vitest';
import { ARENA, SIGNS, compass, ground, openCells } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { rollRewards } from '../src/game/loot.js';
import { hero, press, run } from './support/arena.js';

function start(floorId, n = 1, from = 'entrance') {
  const f = new Fight({ floorId, day: 20431, seed: 78, difficultyId: 'normal', from, heroes: Array.from({ length: n }, (_, i) => ({ ...hero(i), floorCleared: true })) });
  run(f, 1.7);
  return f;
}

describe('the way to a guardian', () => {
  it('walks from every entrance through the gates and into the boss arena', () => {
    for (let floor = 1; floor <= 100; floor++) {
      const f = start(floor);
      const h = f.heroes[0];
      expect(f.stage).toBe('way');
      expect(f.progress()).toBe(0);
      for (let i = 0; i <= f.lab.need; i++) {
        const room = (i + floor) % f.ahead().length;
        const goal = f.ahead()[room];
        const guide = compass(openCells(f.lab, f.picks), [goal]);
        for (let n = 0; n < 800 && !f.shut; n++) {
          const t = guide(h.x, h.z);
          const gap = Math.hypot(t.x - h.x, t.z - h.z);
          const amount = Math.min(1, 0.32 / (gap || 1));
          press(f, h, 'in', f.now, { x: h.x + (t.x - h.x) * amount, z: h.z + (t.z - h.z) * amount });
          f.step(f.now + 0.05);
          if (f.puzzle) f.input(h.characterId, { t: 'puzzle', version: f.puzzle.version, action: 'skip' });
        }
        expect(f.shut?.room, 'floor ' + floor + ', gate ' + i).toBe(room);
        expect(f.view('h0').way.gate.room).toBe(room);
        run(f, i === f.lab.need ? 2.35 : 0.6);
        if (i === f.lab.need) break;
        expect(f.stage).toBe('wave');
        expect(f.ground.cells).toEqual([goal]);
        const crown = f.signs[i]?.[room] === 'crown';
        expect(f.foes.filter((o) => o.crowned)).toHaveLength(crown ? 1 : 0);
        expect(f.foes.every((o) => f.ground.place(o.x, o.z)[1] === o.z)).toBe(true);
        run(f, 1.2);
        for (const foe of f.foes) f.kill(foe);
        run(f, 0.1);
        expect(f.stage).toBe('way');
        expect(f.picks[i]).toBe(room);
        expect(f.progress()).toBeCloseTo(0.3 * (i + 1) / f.lab.need, 3);
      }
      expect(f.ground).toBe(ARENA);
      expect(h.z).toBe(5);
      run(f, 2);
      expect(f.stage).toBe('boss');
      expect(f.heroResult(h).reachedBoss).toBe(true);
    }
  }, 30000);

  it('keeps the party together on the stair and gives everyone the full preparation window', () => {
    const f = start(1, 3);
    f.picks = f.lab.stops.map(() => 0);
    f.goOn();
    const { ax, az } = f.lab.stair;
    const [a, b, c] = f.heroes;
    for (const [i, h] of f.heroes.entries()) f.jump(h, ax + i, az);
    run(f, .1);
    expect(f.puzzle.mode).toBe('seal');
    for (const h of [a,b]) f.input(h.characterId, { t: 'puzzle', version: f.puzzle.version, action: 'skip' });
    const events = run(f, 0.05);
    const gate = events.find((e) => e.k === 'gate');
    expect(gate.at - gate.climb).toBeCloseTo(2.25);
    expect(events.find((e) => e.k === 'go').at).toBe(gate.at);
    f.setOnline(b.characterId, false);
    run(f, 1);
    f.setOnline(b.characterId, true);
    const resume = f.view(b.characterId).way.gate;
    expect(resume).toMatchObject({ at: gate.at, climb: gate.climb });
    expect(resume.list).toHaveLength(3);
    press(f, a, 'in', f.now, { x: ax - 1, z: az + 1 });
    expect([a.x, a.z]).toEqual([ax, az]);
    run(f, 1);
    expect(f.stage).toBe('way');
    expect(f.foes).toHaveLength(0);
    run(f, 0.3);
    expect(f.stage).toBe('breath');
    expect(f.stageUntil - gate.at).toBeCloseTo(1.8, 1);
    expect(f.heroes.map((h) => [h.id, h.x, h.z])).toEqual(resume.list);
    expect([b.jumpedAt, c.jumpedAt]).toEqual([a.jumpedAt, a.jumpedAt]);
    run(f, 1.5);
    expect(f.foes).toHaveLength(0);
    run(f, 0.3);
    expect(f.stage).toBe('boss');
    expect(f.boss.inertUntil - f.now).toBeGreaterThan(2);
  });

  it('waits for the other half of a party and brings them through, ignoring delayed movement', () => {
    const f = start(1, 2);
    const [a, b] = f.heroes;
    const c = f.ahead()[0];
    const [x, z] = [b.x, b.z];
    f.jump(a, c.ax, c.az);
    run(f, 3);
    expect(f.wait.room).toBe(0);
    expect(f.stage).toBe('way');
    run(f, 6);
    expect(f.stage).toBe('wave');
    const before = [b.x, b.z];
    press(f, b, 'in', 0, { x, z });
    expect([b.x, b.z]).toEqual(before);
    expect(ground([c]).place(b.x, b.z)).toEqual(before);
    b.down = true;
    b.hp = b.mana = 0;
    for (const foe of f.foes) f.kill(foe);
    expect(b.down).toBe(false);
    expect(b.hp).toBeGreaterThan(0);
    expect(b.mana).toBeGreaterThan(0);
  });

  it('counts a jar once and keeps it separate from combat fields on reconnect', () => {
    const f = start(9);
    const j = f.lab.jars.find((o) => o.leg === 0);
    if (!j) throw Error('expected a jar on the first leg');
    f.jump(f.heroes[0], j.x, j.z);
    run(f, 1);
    expect(f.view('h0').way.finds).toEqual(['jar']);
    expect(f.view('h0').fields).toEqual([]);
  });

  it('gives no early credit or route bonuses for a retry', () => {
    const f = start(50, 1, 'stair');
    run(f, 3);
    expect(f.stage).toBe('boss');
    expect(f.progress()).toBe(0);
    f.boss.hp *= 0.5;
    expect(f.progress()).toBe(0.35);
    expect(f.heroResult(f.heroes[0]).finds).toEqual([]);
  });

  it('shares fork bonuses, counts all jars and pays them only on victory', () => {
    const args = { floorId: 70, difficultyId: 'normal', hero: { classId: 'mage', level: 70 }, performance: { score: 1 }, progress: 1, seed: 662, won: true };
    const base = rollRewards(args);
    const wins = rollRewards({ ...args, finds: ['purse', 'jar', 'jar'], share: 0.5 });
    expect(wins.gold).toBe(base.gold + Math.round(base.gold * (SIGNS.purse.gold / 2 + 0.2)));
    expect(wins.materials.ember).toBe(base.materials.ember + Math.round(base.materials.ember / 2));
    expect(rollRewards({ ...args, won: false, finds: ['purse', 'jar'] })).toEqual(rollRewards({ ...args, won: false }));
  });
});
