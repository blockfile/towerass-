import { describe, expect, it } from 'vitest';
import { CLASSES, CLASS_IDS, GUARDIAN_FLOORS, SKILLS, TICK, classSkills, manaRegen, healingPower, targetedAid, haste, heroStats, isActive, skillAt, spendPoints } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { basicOf, cast, duel, evenDice, hero, of, press, run, sum } from './support/arena.js';

const start = (...heroes) => new Fight({ floorId: 5, difficultyId: 'normal', heroes, seed: 1 });

describe('what a hero can cast', () => {
  it('shows the basic attack, the slots, all levels and what the passives add', () => {
    const fight = start(hero(0, 'warrior', { skills: { shieldBash: 4, rend: 2, whirlwind: 1, noQuarter: 3, riposte: 2 }, slots: ['rend', 'shieldBash'] }));
    const { me } = fight.view('h0');
    expect(me.skills).toEqual(['strike', 'rend', 'shieldBash']);
    expect(me.levels).toEqual({ strike: 1, shieldBash: 4, rend: 2, whirlwind: 1, noQuarter: 3, riposte: 2 });
    expect(me.mods).toEqual({ shatterRush: .06, vsBroken: SKILLS.noQuarter.mods.vsBroken * 3, riposte: SKILLS.riposte.mods.riposte * 2 });
  });

  it('counts the skills on the keys in their order and leaves empty keys out', () => {
    const fight = start(hero(0, 'warrior', { skills: { shieldBash: 4, rend: 2, whirlwind: 1 }, slots: [null, 'rend', null, null, 'shieldBash'] }));
    expect(fight.view('h0').me.skills).toEqual(['strike', 'rend', 'shieldBash']);
  });

  it('keeps only learned active skills of the class in the slots, eight at most', () => {
    const fight = start(hero(0, 'mage', { skills: { frostNova: 1, kindling: 1, icelance: 0 }, slots: ['frostNova', 'fireball', 'frostNova', 'kindling', 'icelance', 'starfall', 'mend', 'arcaneBolt', '__proto__', 'constructor'] }));
    expect(fight.view('h0').me.skills).toEqual(['arcaneBolt', 'frostNova', 'fireball']);
    const all = Object.fromEntries(classSkills('mage').map((id) => [id, 1]));
    expect(start(hero(0, 'mage', { skills: all })).view('h0').me.skills).toHaveLength(9);
  });

  it('refuses a learned skill without a slot, skills of others, passives, and nonsense', () => {
    const { fight, foe, h } = duel({ party: [['warrior', { skills: { rend: 3, whirlwind: 2, riposte: 1 }, slots: ['shieldBash'] }]] });
    for (const skill of ['rend', 'whirlwind', 'riposte', 'executioner', 'fireball', 'mend', '__proto__', 'constructor', 'toString', 'skill that never was']) {
      const mana = h.mana;
      cast(fight, h, skill);
      const events = run(fight, 0.5);
      expect(of(events, 'deny')).toEqual([{ k: 'deny', id: 1, what: skill, why: 'locked', ready: 0 }]);
      expect(of(events, 'cast')).toEqual([]);
      expect(h.mana).toBeGreaterThanOrEqual(mana);
    }
    expect(foe.hp).toBe(foe.maxHp);
  });

  it('casts at the level the hero learned, whatever the message claims', () => {
    const { fight, foe, h } = duel({ party: [['warrior', { skills: { rend: 3 } }]], dice: evenDice });
    h.mana = h.stats.mana;
    press(fight, h, 'cast', fight.now, { skill: 'rend', l: 10, level: 10, skills: { rend: 10 } });
    const events = run(fight, 0.3);
    expect(of(events, 'cast')[0]).toMatchObject({ s: 'rend', l: 3 });
    expect(of(events, 'dmg')[0].n).toBe(Math.round(h.stats.atk * skillAt('rend', 3).power));
    expect(foe.statuses.has('sunder')).toBe(false);
  });

  it('refuses while busy, on cooldown and without mana, and takes nothing for it', () => {
    const { fight, h } = duel({ party: [['warrior', { skills: { rend: 1 } }]] });
    const why = (skill) => {
      press(fight, h, 'cast', fight.now, { skill });
      return of(run(fight, TICK), 'deny').map((e) => e.why);
    };
    expect(why('rend')).toEqual([]);
    expect(why('strike')).toEqual(['busy']);
    run(fight, 0.6);
    expect(why('rend')).toEqual(['cooldown']);
    h.ready = {};
    h.mana = 3;
    expect(why('rend')).toEqual(['mana']);
    expect(h.mana).toBeGreaterThanOrEqual(3);
  });

  it('does not waste a skill that helps others when nobody else is there', () => {
    const { fight, h } = duel({ party: [['warrior', { skills: { oathguard: 1 } }]] });
    cast(fight, h, 'oathguard');
    expect(of(run(fight, 0.3), 'deny')[0]).toMatchObject({ what: 'oathguard', why: 'target' });
    expect(h.mana).toBe(h.stats.mana);
    expect(h.ready.oathguard).toBeUndefined();
  });
});

describe('every skill', () => {
  for (const classId of CLASS_IDS) {
    it(`of the ${CLASSES[classId].name} works at levels 1, 5 and 10`, () => {
      for (const id of classSkills(classId).filter(isActive)) for (const level of new Set([1, 5, SKILLS[id].max])) {
        const party = [[classId, { level: 60, skills: { [id]: level } }], 'warrior', 'mage'];
        const { fight, h } = duel({ party, foes: 3 });
        fight.heroes[1].hp *= 0.3;
        if (id === 'callBack') fight.fall(fight.heroes[2]);
        const skill = skillAt(id, level);
        if (classId === 'monk') {
          fight.give(h, 'spiritOrbs', { value: 5, until: 20, h });
          if (id === 'asuraStrike') {
            fight.give(h, 'fury', { value: .15, until: 20, h });
            Object.assign(h.skills, { throwSphere: 3, fury: 3 });
          }
        }
        cast(fight, h, id, targetedAid(skill) ? fight.heroes[id === 'callBack' ? 2 : 1] : undefined);
        const events = run(fight, 9);
        expect(of(events, 'cast')[0], id).toMatchObject({ id: 1, s: id, l: level });
        if (skill.power) expect(of(events, 'dmg', { by: 1 }).length, `${id} ${level}`).toBeGreaterThan(0);
        expect(JSON.stringify([events, fight.view('h0'), fight.snapshot()]), id).not.toMatch(/null,null|NaN|Infinity|undefined/);
      }
    });
  }

  it('is built from parts the engine knows', () => {
    const known = {
      skill: 'id spheres exhaustion arenaExhaustion name text kind element r arc w range n spread speed size blast bolts castTime channel wind dur delay time every hits power poise mana cd gain gainEvery to aid clip fx max level mods pierce sides repeatPower iframes mendOnHit execute critIf rupture keep spreadTo resetOnKill freshDodges leaves leavesTime lingers keepSong of steps step stats ends master fever back readies way stands again price paid freeLow jar jars mirror grows trail len word wordHeal wordSoon thread hand home dare rest note lent emblem advanced opens requires bridge finish arrow attackPaced links linkWindow',
      aid: 'who r others onHit everyHit heal shield grant mana cleanse raise', heal: 'power self low regen', shield: 'power hpPct ownHpPct time self', raise: 'hp n mercy up', status: 'id time value power lesser',
    };
    const check = (what, o, id) => expect(Object.keys(o).filter((k) => !known[what].split(' ').includes(k)), `${id} ${what}`).toEqual([]);
    for (const id of Object.keys(SKILLS)) {
      const s = skillAt(id, SKILLS[id].max);
      check('skill', s, id);
      if (s.attackPaced) {
        expect(s.cd).toBe(0);
        expect(SKILLS[s.attackPaced].dur).toBeGreaterThan(0);
      }
      if (s.gainEvery !== undefined) {
        expect(s.gainEvery).toBeGreaterThan(0);
        expect(s.gain).toBeGreaterThan(0);
        expect(s.gain).toBeLessThan(s.mana);
      }
      if (s.channel) {
        expect(s).toMatchObject({ kind: 'zone', castTime: true, delay: 0 });
        expect(s.every).toBeGreaterThan(0);
        expect(s.hits).toBeGreaterThan(1);
        expect(s.ends).toBeUndefined();
      }
      s.to.forEach((x) => check('status', x, id));
      if (s.kind === 'shot') expect(s.aid.every((a) => a.onHit), `${id}: a shot helps only when it hits`).toBe(true);
      for (const a of s.aid) {
        check('aid', a, id);
        for (const part of ['heal', 'shield', 'raise']) if (a[part]) check(part, a[part], id);
        a.grant?.forEach((x) => check('status', x, id));
        if (a.who !== 'self' && a.who !== 'party' && s.kind !== 'zone' && s.kind !== 'field' && s.kind !== 'song') expect(a.r, `${id} says how far its help reaches`).toBeGreaterThan(0);
      }
    }
  });
});

describe('shapes', () => {
  it('a line goes through everything ahead, and nothing beside or behind', () => {
    const { fight, h } = duel({ party: [['mage', { skills: { arcLightning: 1 } }]], foes: 4 });
    const at = [[0, 0], [0, 6], [2.5, 2], [0, -5]];
    fight.foes.forEach((f, i) => Object.assign(f, { x: at[i][0], z: at[i][1] }));
    const [a, b] = fight.foes;
    cast(fight, h, 'arcLightning', { x: 0, z: 5 });
    expect(new Set(of(run(fight, 0.5), 'dmg').map((e) => e.id))).toEqual(new Set([a.id, b.id]));
  });

  it('a shot stops at the first enemy on its way; with `pierce` it hits each on its way once', () => {
    for (const [level, count] of [[1, 1], [5, 3]]) {
      const { fight, h } = duel({ party: [['mage', { skills: { icelance: level } }]], foes: 3 });
      fight.foes.forEach((f, i) => Object.assign(f, { x: 0, z: [4, 0, 2][i] }));
      cast(fight, h, 'icelance', { x: 0, z: 5 });
      const hits = of(run(fight, 1.2), 'dmg').map((e) => e.id);
      expect(hits).toEqual([fight.foes[1], fight.foes[2], fight.foes[0]].slice(0, count).map((f) => f.id));
    }
  });

  it('a second cast gets its own full first needle, even when the target is still poisoned', () => {
    const { fight, h, foe } = duel({ party: [['assassin', { skills: { thousandStings: 10 } }]], dice: evenDice });
    Object.assign(foe, { radius: 1.5, armor: 0 });
    for (let i = 0; i < 2; i++) {
      cast(fight, h, 'thousandStings');
      const [first, ...rest] = of(run(fight, 1), 'dmg', { s: 'thousandStings' });
      expect(rest.length).toBeGreaterThan(0);
      const full = skillAt('thousandStings', 10).power * h.stats.atk;
      expect(first.n).toBe(Math.round(full * (i ? 1.2 : 1)));
      for (const hit of rest) expect(hit.n).toBe(Math.round(full * 1.2 * 0.6));
    }
  });

  it.each([1, 2, 5, 10])('Fire Bolt rank %i follows one foe and divides its total damage across the volley', rank => {
    const { fight, h, foe } = duel({ party: [['mage', { skills: { fireball: rank } }]], foes: 2, dice: evenDice });
    cast(fight, h, 'fireball');
    const s = skillAt('fireball', rank);
    const events = run(fight, h.casting.hit - fight.now + .1);
    const burn = foe.statuses.get('burn')?.until;
    expect(burn).toBeGreaterThan(fight.now);
    expect(of(events, 'dmg', { s: s.id })).toHaveLength(1);
    foe.x = 6;
    events.push(...run(fight, 1));
    const hits = of(events, 'dmg', { s: s.id });
    expect(hits).toHaveLength(rank);
    expect(hits.every(e => e.id === foe.id && e.n === Math.round(h.stats.matk * s.power / rank))).toBe(true);
    expect(foe.statuses.get('burn').until).toBe(burn);
    expect(fight.foes[1].hp).toBe(fight.foes[1].maxHp);
    expect(of(events, 'shots')).toHaveLength(1);
  });

  it('several hits share the power, arrive `every` apart, and mana comes back once', () => {
    const { fight, h } = duel({ party: [['assassin', { skills: { twinFangs: 10 } }]], dice: evenDice });
    const s = skillAt('twinFangs', 10);
    const t = fight.now;
    Object.assign(h, { mana: 0 });
    press(fight, h, 'cast', t, { skill: 'twinFangs' });
    const hits = of(run(fight, 0.5), 'dmg');
    expect(hits.map((e) => e.n)).toEqual(Array(3).fill(Math.round((h.stats.atk * s.power) / 3)));
    expect(h.mana).toBeCloseTo(s.gain + h.stats.mana * manaRegen(h.classId) * 0.5, 0);
  });
});

describe('special parts of skills', () => {
  it('iframes: nothing can touch the hero while they last', () => {
    const { fight, h } = duel({ party: [['assassin', { skills: { shadowstep: 1 } }]] });
    const t = fight.now;
    cast(fight, h, 'shadowstep');
    expect([0, 0.59, 0.61].map((x) => fight.safeAt(h, t + x))).toEqual([true, true, false]);
  });

  it('execute: other power below the limit', () => {
    const s = skillAt('executioner', 1);
    for (const [share, power] of [[0.36, s.power], [0.34, s.execute.power]]) {
      const { fight, foe, h } = duel({ party: [['warrior', { skills: { executioner: 1 } }]], dice: evenDice });
      foe.hp = foe.maxHp * share;
      cast(fight, h, 'executioner');
      expect(sum(of(run(fight, 0.8), 'dmg'))).toBe(Math.round(h.stats.atk * power));
    }
  });

  it('resetOnKill: ready again only when it kills', () => {
    for (const [hp, ready] of [[1, true], [1e9, false]]) {
      const { fight, foe, h } = duel({ party: [['warrior', { skills: { executioner: 10 } }]], foes: 2 });
      Object.assign(foe, { hp });
      cast(fight, h, 'executioner');
      const told = of(run(fight, 0.8), 'ready');
      expect(h.ready.executioner <= fight.now).toBe(ready);
      expect(told.map((e) => Object.keys(e.ready))).toEqual(ready ? [['executioner']] : []);
    }
  });

  it('mendOnHit: every turn that hits heals once, however many it hits', () => {
    const { fight, h } = duel({ party: [['warrior', { level: 50, skills: { whirlwind: 10 } }]], foes: 2, dice: evenDice });
    h.hp = h.stats.hp / 2;
    cast(fight, h, 'whirlwind');
    const heals = of(run(fight, 1.2), 'heal');
    expect(heals.map((e) => e.n)).toEqual(Array(4).fill(Math.round(h.stats.hp * 0.01)));
  });

  it('rupture: all damage over time still to come happens at once, plus its share', () => {
    const { fight, foe, h } = duel({ party: [['assassin', { skills: { rupture: 1 } }]], dice: evenDice });
    fight.grant(foe, { id: 'poison', time: 6, power: 0.4 }, h);
    fight.grant(foe, { id: 'burn', time: 3, power: 0.2 }, h);
    cast(fight, h, 'rupture');
    const events = run(fight, 0.3);
    const [cut, burst] = of(events, 'dmg', { s: 'rupture' });
    expect(cut.n).toBe(Math.round(h.stats.atk * skillAt('rupture', 1).power * 1.2));
    expect(burst.n / (h.stats.atk * (0.4 * 6 + 0.2 * 3) * 1.2)).toBeCloseTo(1, 1);
    expect([...foe.statuses.keys()], 'only the wound itself is left').toEqual(['bleed']);
  });

  it('rupture keeps a third of the poison from level 5 and passes it on from level 10', () => {
    const { fight, foe, h } = duel({ party: [['assassin', { skills: { rupture: 10 } }]], foes: 3 });
    const [, near, far] = fight.foes;
    Object.assign(near, { x: 0, z: 3.4 });
    Object.assign(far, { x: 0, z: 9 });
    fight.grant(foe, { id: 'poison', time: 6, power: 0.4 }, h);
    fight.grant(foe, { id: 'bleed', time: 6, power: 0.4 }, h);
    cast(fight, h, 'rupture');
    run(fight, 0.2);
    expect([...foe.statuses.keys()]).toEqual(['poison', 'bleed']);
    expect(foe.statuses.get('poison').until - fight.now).toBeCloseTo(6 * 0.34, 0);
    expect(near.statuses.get('poison').dps).toBeCloseTo(h.stats.atk * 0.4);
    expect(near.statuses.get('poison').until - fight.now).toBeCloseTo(6, 0);
    expect(near.hp).toBe(near.maxHp);
    expect(far.statuses.size).toBe(0);
  });

  it('freshDodges: every dodge is ready again', () => {
    const { fight, h } = duel({ party: [['assassin', { skills: { smokeVeil: 10 } }]] });
    h.charges = 0;
    h.chargeAt = fight.now + 1;
    cast(fight, h, 'smokeVeil');
    expect(of(run(fight, 0.2), 'ready')).toEqual([{ k: 'ready', id: 1, ready: {}, charges: 3 }]);
    expect(h.charges).toBe(3);
  });

  it('leaves: burning ground of its own, at the level of the skill', () => {
    const { fight, h } = duel({ party: [['mage', { skills: { cataclysm: 10 } }]] });
    cast(fight, h, 'cataclysm');
    const impact = h.casting.hit + h.casting.job.skill.delay;
    const [field, ...more] = of(run(fight, impact - fight.now + .1), 'field');
    expect(more).toEqual([]);
    expect(field).toMatchObject({ by: 1, s: 'cinderfield', l: 10, x: 0, z: 0, r: skillAt('cinderfield', 10).r });
    expect(field.until - field.born).toBeCloseTo(5);
  });

  it('lingers: a light that goes on healing', () => {
    const { fight, h } = duel({ party: [['cleric', { level: 80, skills: { daybreak: 10 } }], 'warrior'], dice: evenDice });
    const [, friend] = fight.heroes;
    cast(fight, h, 'daybreak', { x: 0, z: -2 });
    const first = run(fight, h.casting.hit - fight.now + h.casting.job.skill.delay + .1);
    expect(of(first, 'field')[0]).toMatchObject({ s: 'daybreak', l: 10, r: skillAt('daybreak', 10).r });
    friend.hp = 1;
    h.hp = 1;
    run(fight, 6);
    const { heal } = skillAt('daybreak', 10).lingers;
    const each = heal * 0.5 * healingPower(h.attrs);
    expect((friend.hp - 1) / each).toBeGreaterThan(7);
    expect((friend.hp - 1) / each).toBeCloseTo(Math.round((friend.hp - 1) / each), 5);
    expect((h.hp - 1) * 2).toBeCloseTo(friend.hp - 1, 5);
  });
});

describe('speed', () => {
  it('swift shortens wind and recovery; tempo shortens the cooldown and nothing else', () => {
    const { fight, h } = duel({ party: [['warrior', { skills: { rend: 1 } }]] });
    const s = skillAt('rend', 1);
    const timing = () => {
      const t = fight.now;
      cast(fight, h, 'rend');
      const [e] = of(run(fight, 0.3), 'cast');
      return [e.hit - e.at, h.busyUntil - t, e.ready - e.at];
    };
    const near = (got, want) => got.forEach((x, i) => expect(x).toBeCloseTo(want[i], 2));
    const plain = haste(h.stats);
    near(timing(), [s.wind / plain, s.dur / plain, s.cd]);
    fight.give(h, 'swift', { until: Infinity, value: 0.2 });
    const quick = haste(h.stats, 0.2);
    near(timing(), [s.wind / quick, s.dur / quick, s.cd]);
    fight.give(h, 'tempo', { until: Infinity, value: 0.25 });
    near(timing(), [s.wind / quick, s.dur / quick, s.cd / 1.25]);
  });
});

it('five heroes at level 100 with everything running cost far less than a tick', () => {
  const progress = Object.fromEntries(GUARDIAN_FLOORS.map((f) => [f, 1]));
  const party = [['warrior', 'bulwark'], ['cleric', 'dawn'], ['bard', 'hymns'], ['mage', 'rime'], ['assassin', 'venom']];
  const heroes = party.map(([classId, path], i) => {
    const { skills, slots } = spendPoints({ classId, level: 100, progress }, path);
    return { ...hero(i, classId), level: 100, skills, slots, stats: heroStats({ classId, level: 100, skills }) };
  });
  const fight = new Fight({ floorId: 100, difficultyId: 'normal', heroes, seed: 7 });
  let spent = 0;
  let steps = 0;
  let most = 0;
  const seen = new Set();
  while (fight.now < 60) {
    for (const h of fight.heroes) {
      Object.assign(h, { hp: h.stats.hp * 0.6, mana: h.stats.mana });
      for (const id of [...h.slots, basicOf(h)]) if (fight.now >= (h.ready[id] ?? 0)) press(fight, h, 'cast', fight.now, { skill: id, tx: fight.foes[0]?.x, tz: fight.foes[0]?.z });
    }
    for (const f of fight.foes) f.hp = Math.max(f.hp, f.maxHp * 0.4);
    const t = performance.now();
    for (const e of fight.step(fight.now + TICK)) seen.add(e.k);
    fight.snapshot();
    spent += performance.now() - t;
    steps += 1;
    most = Math.max(most, fight.fields.length + fight.songs.length);
  }
  for (const k of ['cast', 'field', 'song', 'st', 'dmg', 'heal', 'shots']) expect(seen, k).toContain(k);
  expect(most).toBeGreaterThan(2);
  expect(spent / steps).toBeLessThan(0.5);
});
