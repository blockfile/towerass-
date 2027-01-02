import { describe, expect, it } from 'vitest';
import { propertyRate, FOCUS, GRACE, manaRegen, PATTERNS, SKILLS, TICK, UNIT_FLAG, mitigation, moveSpeed, skillAt } from '@ascension/shared';
import { BLOW, cast, duel, evenDice, of, press, run, sum, throwBlow, until } from './support/arena.js';

const forever = Infinity;
/** What a blow of strength 1 does to this hero before statuses. */
const plainBlow = (h, foe) => foe.atk * (1 - mitigation(h.stats.def, foe.level));
const take = (fight, h, foe, at = fight.now) => {
  h.mercyUntil = 0;
  const hp = h.hp;
  fight.hurt(h, 1, foe, at);
  return hp - h.hp;
};

describe('one status of each kind', () => {
  it('the stronger replaces, an equal one extends, a weaker one is ignored', () => {
    const { fight, h } = duel();
    const t = fight.now;
    const now = () => [h.statuses.get('might').value, Math.round(h.statuses.get('might').until - t)];
    fight.give(h, 'might', { until: t + 5, value: 0.1 });
    fight.give(h, 'might', { until: t + 20, value: 0.08 });
    expect(now()).toEqual([0.1, 5]);
    fight.give(h, 'might', { until: t + 8, value: 0.1 });
    expect(now()).toEqual([0.1, 8]);
    fight.give(h, 'might', { until: t + 6, value: 0.1 });
    expect(now()).toEqual([0.1, 8]);
    fight.give(h, 'might', { until: t + 2, value: 0.2 });
    expect(now()).toEqual([0.2, 2]);
    expect(of(run(fight, TICK), 'st').map((e) => [e.v, Math.round(e.until - t)])).toEqual([[0.1, 5], [0.1, 8], [0.2, 2]]);
    run(fight, 2.1);
    expect(h.statuses.has('might')).toBe(false);
  });

  it('damage over time compares damage per second, not where it comes from', () => {
    const { fight, foe } = duel({ party: ['assassin', ['assassin', { level: 40 }]] });
    const [weak, strong] = fight.heroes;
    const s = { id: 'poison', time: 6, power: 0.4 };
    fight.grant(foe, s, strong);
    fight.grant(foe, { ...s, time: 60 }, weak);
    expect(foe.statuses.get('poison')).toMatchObject({ h: strong, dps: 0.4 * strong.stats.atk });
    fight.grant(foe, { ...s, time: 2, power: 0.5 }, strong);
    expect(foe.statuses.get('poison').dps).toBeCloseTo(0.5 * strong.stats.atk);
  });

  it('pays damage over time in full, once per second, however often it is refreshed', () => {
    const { fight, foe, h } = duel({ dice: evenDice });
    const t = fight.now;
    fight.grant(foe, { id: 'bleed', time: 2, power: 1 }, h);
    const events = [];
    for (let i = 0; i < 6; i++) {
      events.push(...run(fight, 0.5));
      fight.grant(foe, { id: 'bleed', time: 2, power: 1 }, h);
    }
    events.push(...run(fight, 3));
    const ticks = of(events, 'dmg', { dot: 'bleed' });
    expect(sum(ticks) / h.stats.atk).toBeCloseTo(3 + 2, 1);
    expect(ticks).toHaveLength(5);
    expect(fight.now).toBeGreaterThan(t + 5);
  });

  it('`lesser` statuses do not work on bosses', () => {
    for (const boss of [false, true]) {
      const { fight, foe, h } = duel();
      foe.boss = boss;
      fight.afflict(h, foe, [{ id: 'slow', time: 3, value: 0.2 }, { id: 'stun', time: 1, lesser: true }]);
      expect([foe.statuses.has('slow'), foe.statuses.has('stun')]).toEqual([true, !boss]);
    }
  });
});

describe('damage a hero does', () => {
  /** Damage of one strike as a multiple of attack x power, with these statuses in place. */
  function strike({ classId = 'warrior', skills = {}, own = {}, theirs = {}, broken = false, skill } = {}) {
    const { fight, foe, h } = duel({ party: [[classId, { skills }]], dice: evenDice });
    for (const [id, value] of Object.entries(own)) fight.give(h, id, { until: forever, value });
    for (const [id, value] of Object.entries(theirs)) fight.give(foe, id, { until: forever, value });
    if (broken) foe.brokenUntil = forever;
    h.stats = { ...h.stats, atk: 10_000, matk: 10_000 };
    const id = skill ?? fight.view('h0').me.skills[0];
    cast(fight, h, id);
    return sum(of(run(fight, 0.6), 'dmg', { s: id })) / (h.stats.atk * skillAt(id, h.skills[id]).power);
  }
  const is = (got, want) => expect(got).toBeCloseTo(want, 3);

  it('adds might and focus, then multiplies by everything else', () => {
    is(strike(), 1);
    is(strike({ own: { might: 0.2 } }), 1.2);
    is(strike({ own: { might: 0.2, focus: FOCUS.bonus } }), 1.5);
    is(strike({ own: { might: 0.2, weaken: 0.25 } }), 1.2 * 0.75);
    is(strike({ theirs: { sunder: 0.1 } }), 1.1);
    is(strike({ own: { might: 0.2 }, theirs: { sunder: 0.1 }, broken: true }), 1.2 * 1.1 * 1.5);
  });
  it('counts what the passives add', () => {
    is(strike({ skills: { noQuarter: 5 }, broken: true }), 1.5 + SKILLS.noQuarter.mods.vsBroken * 5);
    is(strike({ skills: { noQuarter: 5 } }), 1);
    is(strike({ classId: 'assassin', theirs: { slow: 0.2 } }), 1.2);
    is(strike({ classId: 'assassin', skills: { opening: 5 }, theirs: { slow: 0.2 } }), 1.2 + 0.2);
    is(strike({ classId: 'assassin', skills: { opening: 5 } }), 1);
    // At 10,000 M.ATK the spell bonus is capped. Cold snap multiplies the whole hit.
    is(strike({ classId: 'mage', skills: { coldSnap: 5 }, theirs: { slow: 0.2 } }), 4.2 * 1.2);
    is(strike({ classId: 'mage', skills: { coldSnap: 5 }, theirs: { stun: 0 } }), 4.2 * 1.2);
    is(strike({ classId: 'mage', skills: { coldSnap: 5 }, theirs: { weaken: 0.1 } }), 4.2);
  });
  it('keen adds to the critical chance, and `critIf` makes it certain', () => {
    is(strike({ own: { keen: 1 } }), 1.5);
    is(strike({ own: { keen: 0.5 } }), 1);
    is(strike({ classId: 'mage', skills: { icelance: 1 }, skill: 'icelance', theirs: { slow: 0.1 } }), 1.55 + 3.2);
    is(strike({ classId: 'mage', skills: { icelance: 1 }, skill: 'icelance', broken: true }), 4.2 * 1.5);
    is(strike({ classId: 'assassin', skills: { deathmark: 1 }, skill: 'deathmark', broken: true }), 1.7 * 1.5);
    is(strike({ classId: 'assassin', skills: { deathmark: 1 }, skill: 'deathmark', theirs: { poison: 0 } }), 1.7 * 1.2);
  });
  it('might, focus and sunder strengthen damage over time; critical hits, Break and marks do not', () => {
    const { fight, foe, h } = duel({ party: [['assassin', { skills: { toxicology: 5 } }]], dice: evenDice });
    fight.grant(foe, { id: 'poison', time: 10, power: 1 }, h);
    expect(foe.statuses.get('poison').dps).toBeCloseTo(h.stats.atk * 1.4);
    for (const [id, value] of [['might', 0.1], ['focus', 0.3], ['keen', 1]]) fight.give(h, id, { until: forever, value });
    for (const [id, value] of [['sunder', 0.2], ['mark', 0.5]]) fight.give(foe, id, { until: forever, value });
    foe.brokenUntil = forever;
    expect(of(run(fight, 1.1), 'dmg')).toEqual([{ k: 'dmg', id: foe.id, by: 1, n: Math.round(h.stats.atk * 1.4 * 1.4 * 1.2), dot: 'poison' }]);
    expect(foe.statuses.has('mark')).toBe(true);
  });
  it('mods.poise fills the Break bar faster', () => {
    for (const [level, more] of [[0, 1], [5, 1.25]]) {
      const { fight, foe, h } = duel({ party: [['warrior', { skills: { weaponMaster: level } }]] });
      cast(fight, h, 'shieldBash');
      run(fight, 0.3);
      expect(foe.poise).toBeCloseTo(12 * more);
    }
  });
});

describe('mark', () => {
  const marked = (party, foes = 1) => {
    const d = duel({ party, foes, dice: evenDice });
    for (const f of d.fight.foes) d.fight.give(f, 'mark', { until: forever, value: 0.5 });
    return d;
  };
  it('is left alone by basic attacks and used up by the next skill, for all of its hits', () => {
    const { fight, foe, h } = marked([['warrior', { skills: { whirlwind: 1 } }]], 2);
    cast(fight, h, 'strike');
    expect(of(run(fight, 0.5), 'dmg')[0].n).toBe(Math.round(h.stats.atk * skillAt('strike', 1).power));
    expect(foe.statuses.has('mark')).toBe(true);
    cast(fight, h, 'whirlwind');
    const hits = of(run(fight, 1), 'dmg');
    const turn = (h.stats.atk * skillAt('whirlwind', 1).power) / 3;
    expect(hits).toHaveLength(6);
    for (const e of hits) expect(e.n).toBe(Math.round(turn * 1.5));
    expect(fight.foes.some((f) => f.statuses.has('mark'))).toBe(false);
    cast(fight, h, 'whirlwind');
    expect(of(run(fight, 1), 'dmg')[0].n).toBe(Math.round(turn));
  });
  it('is not wasted on ground that was already burning under the enemy', () => {
    const { fight, foe, h } = duel({ party: [['mage', { skills: { cinderfield: 1, arcLightning: 1 } }]], dice: evenDice });
    cast(fight, h, 'cinderfield');
    run(fight, 1);
    fight.give(foe, 'mark', { until: forever, value: 0.5 });
    run(fight, 2);
    expect(foe.statuses.has('mark')).toBe(true);
    cast(fight, h, 'arcLightning');
    const bolt = of(run(fight, 1), 'dmg', { s: 'arcLightning' })[0];
    expect(bolt.crit).toBe(1); // The enemy is still burning. The critical hit also gets the mark exactly once.
    const rate = propertyRate(foe.def, 'lightning');
    expect(bolt.rate ?? 100).toBe(rate);
    expect(bolt.n).toBe(Math.round(h.stats.atk * skillAt('arcLightning', 1).power * 1.5 * h.stats.critDmg / 100 * (rate / 100)));
    expect(foe.statuses.has('mark')).toBe(false);
  });
  it('a skill that marks does not use its own mark', () => {
    const { fight, foe, h } = duel({ party: [['bard', { skills: { shatterpoint: 1 } }]], dice: evenDice });
    cast(fight, h, 'shatterpoint');
    expect(of(run(fight, 0.5), 'dmg')[0].n).toBe(Math.round(h.stats.atk * skillAt('shatterpoint', 1).power));
    expect(foe.statuses.get('mark').value).toBeCloseTo(0.35);
  });
});

describe('what protects a hero', () => {
  it('guard on the hero and weaken on the enemy lower a blow', () => {
    const { fight, foe, h } = duel({ dice: evenDice });
    h.stats = { ...h.stats, hp: 1e6 };
    h.hp = 1e6;
    const plain = plainBlow(h, foe);
    expect(take(fight, h, foe)).toBe(Math.round(plain));
    fight.give(h, 'guard', { until: forever, value: 0.2 });
    expect(take(fight, h, foe)).toBe(Math.round(plain * 0.8));
    fight.give(foe, 'weaken', { until: forever, value: 0.25 });
    expect(take(fight, h, foe)).toBe(Math.round(plain * 0.8 * 0.75));
  });

  it('aegis stops as many blows as it is strong: no harm, no hit counted, the usual mercy', () => {
    const { fight, foe, h } = duel();
    fight.give(h, 'aegis', { until: forever, value: 2 });
    expect(take(fight, h, foe)).toBe(0);
    expect(h.mercyUntil).toBeCloseTo(fight.now + 0.5);
    fight.hurt(h, 1, foe, fight.now + 0.2);
    expect(h.statuses.get('aegis').value).toBe(1);
    expect(take(fight, h, foe)).toBe(0);
    expect(h.skill.hits).toBe(0);
    expect(h.tally.taken).toBe(0);
    const events = run(fight, TICK);
    expect(of(events, 'blocked')).toEqual(Array(2).fill({ k: 'blocked', id: 1, by: foe.id }));
    expect(of(events, 'st').slice(1)).toEqual([{ k: 'st', id: 1, s: 'aegis', until: forever, v: 1 }, { k: 'st', id: 1, s: 'aegis', until: 0, v: 0 }]);
    expect(take(fight, h, foe)).toBeGreaterThan(0);
  });

  it('oath: the warrior takes the sworn share after their own guard, never the last HP, while they stand', () => {
    const { fight, foe } = duel({ party: [['warrior', { skills: { oathguard: 1 } }], 'mage'], dice: evenDice });
    const [warrior, mage] = fight.heroes;
    for (const h of [warrior, mage]) Object.assign(h, { stats: { ...h.stats, hp: 1e6 }, hp: 1e6 });
    cast(fight, warrior, 'oathguard', mage);
    run(fight, 0.2);
    const share = skillAt('oathguard', 1).aid[0].grant[0].value;
    expect(mage.statuses.get('oath')).toMatchObject({ value: share, h: warrior });
    fight.give(warrior, 'guard', { until: forever, value: 0.5 });
    const plain = plainBlow(mage, foe);
    expect(take(fight, mage, foe)).toBe(Math.round(plain * (1 - share)));
    expect(1e6 - warrior.hp).toBeCloseTo(plain * share * 0.5, 3);
    expect(warrior.skill.hits).toBe(0);
    expect(of(run(fight, TICK), 'dmg')).toMatchObject([{ id: 1, by: foe.id, oath: 1 }, { id: 2, by: foe.id }]);
    warrior.hp = 5;
    take(fight, mage, foe);
    expect(warrior).toMatchObject({ hp: 1, down: false });
    fight.fall(warrior);
    expect(take(fight, mage, foe)).toBe(Math.round(plain));
  });

  it('a shield takes the damage first; the larger one counts', () => {
    const { fight, foe, h } = duel({ dice: evenDice });
    fight.shield(h, 30, 5);
    fight.shield(h, 20, 8);
    expect(h).toMatchObject({ shield: 30, shieldUntil: fight.now + 8 });
    expect(take(fight, h, foe)).toBe(Math.round(plainBlow(h, foe)) - 30);
    fight.shield(h, 20, 1);
    run(fight, 1.1);
    expect(h.shield).toBe(0);
  });
});

describe('moving', () => {
  const walk = (d, speed, seconds) => {
    const { fight, h } = d;
    let pulled = 0;
    for (let i = 0; i < seconds / TICK; i++) {
      const events = fight.step(fight.now + TICK);
      pulled += of(events, 'pull').length;
      const x = h.x + speed * TICK;
      fight.input('h0', { t: 'in', x, z: h.z, yaw: 0, at: fight.now });
    }
    return pulled + of(fight.step(fight.now + TICK), 'pull').length;
  };
  it('swift lets a hero walk faster, slow holds them back; neither does the other’s work', () => {
    const { h } = duel();
    expect(moveSpeed(h.stats, 0.2)).toBeGreaterThan(moveSpeed(h.stats) * 1.15);
    const at = (own, factor) => {
      const d = duel();
      for (const [id, value] of Object.entries(own)) d.fight.give(d.h, id, { until: forever, value });
      run(d.fight, 0.5);
      d.h.slack = 0;
      d.h.movedAt = d.fight.now;
      return walk(d, moveSpeed(d.h.stats) * factor, 2);
    };
    expect(at({}, 1)).toBe(0);
    expect(at({}, 1.2)).toBeGreaterThan(5);
    expect(at({ swift: 0.2 }, 1.2)).toBe(0);
    expect(at({ slow: 0.3 }, 0.7)).toBe(0);
    expect(at({ slow: 0.3 }, 1)).toBeGreaterThan(5);
  });
  it('is patient for 0.4 s after a change', () => {
    const d = duel();
    const speed = moveSpeed(d.h.stats);
    d.h.slack = 0;
    d.h.movedAt = d.fight.now;
    d.fight.give(d.h, 'slow', { until: forever, value: 0.5 });
    expect(walk(d, speed, 0.4)).toBe(0);
    expect(walk(d, speed, 0.6)).toBeGreaterThan(3);
  });
  it('slow does not make a hero act more slowly', () => {
    const { fight, h } = duel();
    cast(fight, h, 'strike');
    const plain = h.busyUntil - fight.now;
    fight.give(h, 'slow', { until: forever, value: 0.5 });
    cast(fight, h, 'strike');
    expect(h.busyUntil - fight.now).toBeCloseTo(plain);
  });
});

describe('mana', () => {
  it('flow and deep well add to the regeneration', () => {
    const gained = (classId, skills, flow) => {
      const { fight, h } = duel({ party: [[classId, { skills }]] });
      if (flow) fight.give(h, 'flow', { until: forever, value: flow });
      h.mana = 0;
      const t = fight.now;
      run(fight, 1);
      return h.mana / (h.stats.mana * manaRegen(classId) * (fight.now - t));
    };
    expect(gained('warrior', {})).toBeCloseTo(1);
    expect(gained('warrior', {}, 0.5)).toBeCloseTo(1.5);
    expect(gained('mage', { deepWell: 5 }, 0.6)).toBeCloseTo(1 + 0.6 + 0.4);
  });
});

describe('perfect answers', () => {
  const perfect = (party, before = () => {}) => {
    const d = duel({ party: [party], dice: evenDice });
    before(d);
    const b = throwBlow(d, { ...BLOW, parry: true });
    until(d.fight, b.flash + 0.1);
    return { ...d, b };
  };
  it('Arcane surge: mana comes back and Focus is stronger', () => {
    const d = perfect(['mage', { skills: { surge: 5 } }]);
    d.h.mana = 0;
    press(d.fight, d.h, 'dodge', d.b.flash + 0.1);
    expect(d.h.mana).toBeCloseTo(d.h.stats.mana * 0.15);
    expect(d.h.statuses.get('focus').value).toBeCloseTo(FOCUS.bonus + SKILLS.surge.mods.focusBonus * 5);
  });
  it('Afterimage: running cooldowns shrink and the player is told', () => {
    const d = perfect(['assassin', { skills: { afterimage: 4 } }]);
    const t = d.fight.now;
    d.h.ready = { venomBlade: t + 3, shadowstep: t + 0.4, moonless: t - 5 };
    press(d.fight, d.h, 'dodge', d.b.flash + 0.1);
    const [e] = of(run(d.fight, TICK), 'ready');
    expect(Object.keys(e.ready)).toEqual(['venomBlade', 'shadowstep']);
    expect(e.ready.venomBlade).toBeCloseTo(t + 2, 2);
    expect(e.ready.shadowstep).toBeCloseTo(t, 2);
    expect(d.h.ready.moonless).toBe(t - 5);
  });
  it('Riposte: a parried blow strikes back, a parried shot does not', () => {
    const d = perfect(['warrior', { skills: { riposte: 5 } }]);
    press(d.fight, d.h, 'parry', d.b.flash + 0.1);
    const force = 1 + FOCUS.bonus;
    expect(of(run(d.fight, 0.1), 'dmg')).toEqual([{ k: 'dmg', id: d.foe.id, by: 1, n: Math.round(d.h.stats.atk * 2 * force), s: 'riposte' }]);
    const s = duel({ party: [['warrior', { skills: { riposte: 5 } }]] });
    const shot = throwBlow(s, PATTERNS.spit.steps[0]);
    s.foe.yaw = Math.PI;
    until(s.fight, shot.hit + 0.05);
    press(s.fight, s.h, 'parry');
    const events = run(s.fight, 0.5);
    expect(of(events, 'parried')).toHaveLength(1);
    expect(of(events, 'dmg')).toEqual([]);
  });
});

describe('what enemies leave on heroes', () => {
  const POISON = { id: 'poison', time: 4, power: 0.06 };
  const sturdy = ['warrior', { level: 40 }];
  it('a blow, a shot and a ring each pass on their status, but only to whoever they hurt', () => {
    const blow = duel({ party: [sturdy, sturdy] });
    const b = throwBlow(blow, { ...BLOW, inflict: POISON });
    until(blow.fight, b.flash + 0.1);
    press(blow.fight, blow.fight.heroes[1], 'dodge', b.flash + 0.1);
    until(blow.fight, b.hit + GRACE + 0.1);
    expect(blow.fight.heroes.map((h) => h.statuses.has('poison'))).toEqual([true, false]);

    const shot = duel({ party: [sturdy] });
    shot.foe.yaw = Math.PI;
    throwBlow(shot, { hold: [0.2, 0.2], dmg: 0.3, inflict: POISON, shots: { n: 1, spread: 0, speed: 8, r: 0.3 } });
    run(shot.fight, 2);
    expect(shot.h.statuses.has('poison')).toBe(true);

    const ring = duel({ party: [sturdy] });
    Object.assign(ring.h, { z: -6, trail: [] });
    throwBlow(ring, { ...BLOW, shape: { k: 'circle', r: 2 }, inflict: POISON, wave: { speed: 9, width: 0.7, dmg: 0.5 } });
    run(ring.fight, 2.2);
    expect(ring.h.skill.hits).toBe(1);
    expect(ring.h.statuses.has('poison')).toBe(true);

    const aegis = duel({ party: [sturdy] });
    aegis.fight.give(aegis.h, 'aegis', { until: forever, value: 1 });
    throwBlow(aegis, { ...BLOW, inflict: POISON });
    run(aegis.fight, 1.6);
    expect([...aegis.h.statuses.keys()]).toEqual([]);
  });

  it('damage over time is `power` x attack after defense; it spares the last HP and is no hit', () => {
    const { fight, foe } = duel({ classes: ['warrior', 'mage'], floorId: 40 });
    const [h, friend] = fight.heroes;
    fight.fall(friend);
    fight.inflict(h, { id: 'burn', time: 3, power: 0.1 }, foe);
    const hp = h.hp;
    const events = run(fight, 1.5);
    const dps = 0.1 * plainBlow(h, foe);
    expect(of(events, 'dmg')).toEqual([{ k: 'dmg', id: 1, by: foe.id, n: Math.round(dps), dot: 'burn' }]);
    expect(hp - h.hp).toBeCloseTo(dps, 0);
    expect(h.mercyUntil).toBe(0);
    expect(h.skill.hits).toBe(0);
    h.hp = 1.5;
    run(fight, 1.6);
    expect(h).toMatchObject({ hp: 1, down: false });
    expect(h.statuses.has('burn')).toBe(false);
  });

  it('a slow holds the hero’s feet for as long as it says', () => {
    const { fight, foe, h } = duel();
    fight.inflict(h, PATTERNS.glob.steps[0].inflict, foe);
    expect(of(run(fight, TICK), 'st')[0]).toMatchObject({ id: 1, s: 'slow', v: 0.3 });
    expect(h.speed).toBeCloseTo(moveSpeed(h.stats, 0, 0.3));
    run(fight, 2.6);
    expect(h.speed).toBeCloseTo(moveSpeed(h.stats));
  });
});

describe('what everyone sees', () => {
  it('snapshots carry the shared unit flags, and no statuses', () => {
    const { fight, foe } = duel({ classes: ['warrior', 'mage'] });
    const [a, b] = fight.heroes;
    fight.give(a, 'veil', { until: forever });
    fight.give(a, 'swift', { until: forever, value: 0.1 });
    fight.setOnline('h1', false);
    fight.fall(b);
    Object.assign(foe, { boss: true, wounded: true, brokenUntil: forever });
    const bits = Object.fromEntries(fight.snapshot().map((u) => [u[0], u[7]]));
    expect(bits[1]).toBe(0);
    expect(bits[2]).toBe(UNIT_FLAG.down | UNIT_FLAG.offline);
    expect(bits[foe.id]).toBe(UNIT_FLAG.broken | UNIT_FLAG.wounded);
  });

  it('a hero who falls loses every status, and each is announced', () => {
    const { fight, h } = duel({ classes: ['warrior', 'mage'] });
    fight.give(h, 'might', { until: fight.now + 9, value: 0.1 });
    fight.give(h, 'poison', { until: fight.now + 9, dps: 1, by: 10 });
    fight.fall(h);
    const events = run(fight, TICK);
    expect(of(events, 'st', { until: 0 }).map((e) => e.s)).toEqual(['might', 'poison']);
    expect(fight.view('h1').units[0].st).toEqual([]);
  });

  it('a view shows statuses, fields and songs in full', () => {
    const { fight, h } = duel({ party: [['bard', { skills: { hymnOfValor: 3 } }]] });
    cast(fight, h, 'hymnOfValor');
    run(fight, 0.3);
    fight.give(h, 'guard', { until: fight.now + 2, value: 0.1 });
    fight.layField(h, skillAt('cinderfield', 2), 1, 1);
    const view = fight.view('h0');
    expect(view.units[0].st).toEqual([{ s: 'might', until: null, v: skillAt('hymnOfValor', 3).aid[0].grant[0].value }, { s: 'guard', until: expect.any(Number), v: 0.1, span: 2 }]);
    expect(view.songs).toEqual([{ k: 'song', by: 1, s: 'hymnOfValor', l: 3, r: skillAt('hymnOfValor', 3).r, born: expect.any(Number), until: expect.any(Number) }]);
    expect(view.fields).toEqual([{ k: 'field', id: expect.any(Number), by: 1, s: 'cinderfield', l: 2, x: 1, z: 1, r: skillAt('cinderfield', 2).r, born: expect.any(Number), until: expect.any(Number) }]);
  });
});

describe('mana recovery during combat', () => {
  it('pays the first basic hit in full, then shares recovery across rapid attacks', () => {
    const { fight, h } = duel({ party: [['warrior', { skills: { strike: 5 }, stats: { attrs: { agi: 100 } } }]], dice: evenDice });
    h.mana = 0;
    const start = fight.now;
    const gain = skillAt('strike', 5).gain;
    let first;
    for (let i = 0; i < 10; i++) {
      press(fight, h, 'cast', fight.now, { skill: 'strike' });
      const hits = of(run(fight, .2), 'dmg');
      expect(hits).toHaveLength(1);
      first ??= h.lastManaHit;
    }
    const passive = (fight.now - start) * h.stats.mana * .006;
    expect(h.mana - passive).toBeCloseTo(gain * (1 + h.lastManaHit - first));
    expect(h.mana).toBeLessThan(4 * gain);
    run(fight, 2);
    const before = h.mana;
    press(fight, h, 'cast', fight.now, { skill: 'strike' });
    run(fight, .2);
    expect(h.mana - before).toBeCloseTo(gain + .2 * h.stats.mana * .006);
  });

  it('keeps HP and MP independent, including after reconnect and staggered uses', () => {
    const { fight, h } = duel();
    h.hp = 1;
    h.mana = 0;
    h.potions.fullMana = 1;
    const drink = id => press(fight, h, 'potion', fight.now, { id });
    const start = fight.now;
    drink('health');
    expect(h.hp).toBeGreaterThan(1);
    expect(fight.view('h0').me.potionAt).toEqual({ health: start + 6, mana: 0 });
    run(fight, 2);
    drink('mana');
    expect(h.mana).toBeGreaterThan(h.stats.mana * .5);
    drink('health');
    drink('fullMana');
    expect(h.used).toEqual({ health: 1, mana: 1, fullMana: 0 });
    const resume = fight.view('h0').me.potionAt;
    expect(resume.health).toBeCloseTo(start + 6);
    expect(resume.mana).toBeCloseTo(start + 8);
    run(fight, 4.1);
    drink('health');
    drink('fullMana');
    expect(h.used).toEqual({ health: 2, mana: 1, fullMana: 0 });
    run(fight, 2);
    drink('fullMana');
    expect(h.used.fullMana).toBe(1);
    expect(h.mana).toBe(h.stats.mana);
  });

  it('protects Full MP at full mana and allows immediate HP recovery while both mana draughts cool down', () => {
    const { fight, h } = duel({ classes: ['monk'] });
    h.potions.fullMana = 2;
    const drink = id => press(fight, h, 'potion', fight.now, { id });
    drink('fullMana');
    expect(h.used.fullMana).toBe(0);
    expect(h.potionAt).toEqual({ health: 0, mana: 0 });
    h.mana = 0;
    fight.grant(h, { id: 'drained', time: 20 }, h);
    drink('fullMana');
    expect(h.mana).toBe(h.stats.mana);
    expect(h.statuses.has('drained')).toBe(true);
    expect(h.used.fullMana).toBe(1);
    expect(h.potions.fullMana).toBe(1);
    expect(h.potionAt.mana).toBeCloseTo(fight.now + 6);
    expect(h.potionAt.health).toBe(0);
    h.hp = 1;
    h.mana = 1;
    drink('mana');
    drink('health');
    drink('fullMana');
    expect(h.mana).toBe(1);
    expect(h.hp).toBeGreaterThan(1);
    expect(h.used).toEqual({ health: 1, mana: 0, fullMana: 1 });
  });

  it('retains the Mage recovery bonus and a draught still restores 60% instantly', () => {
    const { fight, h } = duel({ classes: ['mage'] });
    h.mana = 0;
    run(fight, 1);
    expect(h.mana / h.stats.mana).toBeCloseTo(.008, 5);
    press(fight, h, 'potion', fight.now, { id: 'mana' });
    expect(h.mana / h.stats.mana).toBeCloseTo(.608, 5);
  });
});
