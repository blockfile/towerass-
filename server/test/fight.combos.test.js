import { describe, expect, it } from 'vitest';
import { BREAK, CLASS_IDS, COMBOS, EFFECT, SKILLS, TAKES, TICK, TIRED, UNIT_FLAG, WEAK, WRONG, classSkills, isStrong, skillAt } from '@ascension/shared';
import { BLOW, cast, duel, evenDice, of, run, sum, throwBlow, until } from './support/arena.js';

const OVER_TIME = ['poison', 'burn', 'bleed'];
/** One skill of each element that strikes the enemy in the middle alone. */
const WITH = { blade: 'rend', blunt: 'shieldBash', fire: 'fireball', ice: 'icelance', lightning: 'arcLightning', poison: 'numbingDart', light: 'judgement', shadow: 'deathmark', arcane: 'starfall', sound: 'shatterpoint' };
const put = (fight, foe, id, h = fight.heroes.at(-1), time = 5) => fight.grant(foe, { id, time, value: 0.2, ...(OVER_TIME.includes(id) && { power: 0.4 }) }, h);
const caster = (skill, level = 1) => [CLASS_IDS.find((id) => classSkills(id).includes(skill)), { level: 60, skills: { [skill]: level } }];
const setting = (skill, { boss = false, foes = 1, level } = {}) => {
  const d = duel({ party: [caster(skill, level), 'warrior'], foes, dice: evenDice });
  for (const f of d.fight.foes) {
    f.boss = boss;
    // Anything harmful makes assassins stronger, so there is always something.
    d.fight.give(f, 'weaken', { until: Infinity, value: 0 });
  }
  return d;
};
/** Damage of one cast on the enemy in the middle, without what a combo does on top. */
const blowOf = (events, foe, skill) => sum(of(events, 'dmg', { id: foe.id, s: skill }).filter((e) => !e.c));
const plain = (skill, boss) => {
  const { fight, foe, h } = setting(skill, { boss });
  cast(fight, h, skill);
  return blowOf(run(fight, 1.2), foe, skill);
};

describe('every combo of the table', () => {
  for (const c of Object.values(COMBOS)) for (const boss of [false, true]) it(`${c.name}: ${c.with} on ${c.on}${boss ? ', on a boss' : ''}`, () => {
    const skill = WITH[c.with];
    const { fight, foe, h } = setting(skill, { boss, foes: 2 });
    const [, helper] = fight.heroes;
    const [, other] = fight.foes;
    const reach = c.spread ?? c.burst?.r ?? 3;
    Object.assign(other, { x: -0.95 * (reach + 0.4), z: 0.3 * (reach + 0.4) });
    put(fight, foe, c.on, helper);
    cast(fight, h, skill);
    const events = run(fight, 1.2);

    const goesOn = c.spread || c.burst;
    expect(of(events, 'combo')).toEqual([{ k: 'combo', id: foe.id, by: h.id, c: c.id, s: skill, with: helper.id, ...(goesOn && { to: [other.id] }) }]);
    const first = of(events, 'dmg', { id: foe.id, s: skill })[0];
    expect(blowOf(events, foe, skill) / plain(skill, boss)).toBeCloseTo(c.x, 1);
    expect([first.e, first.up, first.low]).toEqual([c.with, isStrong(c) ? 1 : undefined, undefined]);
    expect(of(events, 'st', { id: foe.id, s: c.on, until: 0 })).toHaveLength(c.stays ? 0 : 1);
    // Judgement burns the old curse and leaves its own.
    expect(foe.statuses.has(c.on)).toBe(!!c.stays || SKILLS[skill].to.some((s) => s.id === c.on));
    if (c.to) expect(foe.statuses.get(c.to.id)?.h).toBe(h);
    if (c.burst) {
      const [splash, ...more] = of(events, 'dmg', { id: other.id, c: c.id });
      expect(more).toEqual([]);
      expect(splash.by).toBe(h.id);
      expect(splash.n / (h.stats.atk * SKILLS[skill].power * c.burst.share)).toBeCloseTo(1, 1);
    }
    if (c.spread) expect(other.statuses.get(c.on).until).toBeCloseTo(of(events, 'st', { id: other.id, s: c.on })[0].until, 2);
    if (c.rest) {
      const rest = of(events, 'dmg', { id: foe.id, c: c.id })[0];
      const paid = sum(of(events, 'dmg', { dot: c.on }));
      expect((rest.n + paid) / (helper.stats.atk * 0.4 * 5)).toBeCloseTo(1, 1);
    }
    expect(foe.poise).toBeCloseTo(SKILLS[skill].poise * (c.poise ?? 1) * (c.to?.id === 'shocked' ? EFFECT.shocked : 1), 1);
    expect(sum(of(events, 'dmg', { by: h.id }))).toBe(h.tally.damage);
  });
});

describe('the wrong element', () => {
  for (const [effect, [element, ends]] of Object.entries(WRONG)) it(`${element} on ${effect} does half`, () => {
    const skill = WITH[element];
    const { fight, foe, h } = setting(skill);
    put(fight, foe, effect);
    cast(fight, h, skill);
    const events = run(fight, 1.2);
    const [first] = of(events, 'dmg', { id: foe.id, s: skill });
    expect(blowOf(events, foe, skill) / plain(skill, false)).toBeCloseTo(WEAK, 1);
    expect([first.low, first.up]).toEqual([1, undefined]);
    expect(of(events, 'combo')).toEqual([]);
    expect(of(events, 'st', { id: foe.id, s: effect, until: 0 })).toHaveLength(ends ? 1 : 0);
  });

  it('does not get its certain critical hit either', () => {
    const { fight, foe, h } = setting('icelance');
    put(fight, foe, 'frozen');
    put(fight, foe, 'slow');
    cast(fight, h, 'icelance');
    expect(of(run(fight, 1), 'dmg')[0]).not.toHaveProperty('crit');
  });
});

describe('what counts when much happens at once', () => {
  it('several effects: the strongest combo, once, and the others stay', () => {
    const { fight, foe, h } = setting('fireball');
    for (const id of ['rooted', 'poison', 'wet']) put(fight, foe, id);
    cast(fight, h, 'fireball');
    expect(of(run(fight, 1), 'combo').map((e) => e.c)).toEqual(['pyre']);
    expect(['rooted', 'poison', 'wet'].map((id) => foe.statuses.has(id))).toEqual([false, true, true]);
  });

  it('all hits of a cast keep what the first one met, though the effect is gone by then', () => {
    const { fight, foe, h } = setting('moonless');
    put(fight, foe, 'blinded');
    cast(fight, h, 'moonless');
    const events = run(fight, 1.5);
    const hits = of(events, 'dmg', { s: 'moonless' });
    expect(hits).toHaveLength(5);
    expect(new Set(hits.map((e) => `${e.n} ${e.up}`)).size).toBe(1);
    expect(hits[0].n / (h.stats.atk * (6.6 / 5) * 1.2)).toBeCloseTo(COMBOS.fromTheDark.x, 1);
    expect(of(events, 'combo')).toHaveLength(1);
  });

  it('an effect that arrives between two hits of a cast changes nothing for it', () => {
    const { fight, foe, h } = setting('moonless');
    cast(fight, h, 'moonless');
    run(fight, 0.35);
    put(fight, foe, 'blinded');
    const events = run(fight, 1);
    expect(of(events, 'combo')).toEqual([]);
    expect(of(events, 'dmg').some((e) => e.up || e.low)).toBe(false);
    expect(foe.statuses.has('blinded')).toBe(true);
  });

  it('a field meets an effect once per enemy, however long it lies there', () => {
    const { fight, foe, h } = setting('cinderfield');
    put(fight, foe, 'frozen');
    cast(fight, h, 'cinderfield');
    const events = run(fight, 1.5);
    put(fight, foe, 'poison');
    events.push(...run(fight, 4));
    expect(of(events, 'dmg', { s: 'cinderfield' }).length).toBeGreaterThan(5);
    expect(of(events, 'combo').map((e) => e.c)).toEqual(['thaw']);
  });

  it('burning ground left by a skill belongs to the same cast', () => {
    const { fight, foe, h } = setting('cataclysm', { level: 10 });
    put(fight, foe, 'poison', undefined, 20);
    cast(fight, h, 'cataclysm');
    const events = run(fight, 2);
    put(fight, foe, 'poison', undefined, 20);
    events.push(...run(fight, 4));
    expect(of(events, 'combo').map((e) => e.c)).toEqual(['combustion']);
  });

  it('songs and light blows meet nothing', () => {
    const { fight, foe, h } = setting('dirgeOfDoubt');
    put(fight, foe, 'burn', undefined, 20);
    put(fight, foe, 'silenced', undefined, 20);
    cast(fight, h, 'dirgeOfDoubt');
    const events = run(fight, 2);
    cast(fight, h, 'chord');
    events.push(...run(fight, 1));
    expect(of(events, 'dmg', { s: 'chord' })).toHaveLength(1);
    expect(of(events, 'combo')).toEqual([]);
    expect(of(events, 'dmg').some((e) => e.low || e.up)).toBe(false);
  });

  it('one cast bursts over the same enemy once, however many it sets off, and a burst sets off nothing', () => {
    const { fight, h } = setting('arcLightning', { foes: 4 });
    const at = [[0, 0], [0, 2], [0, 4], [-3, 2]];
    fight.foes.forEach((f, i) => Object.assign(f, { x: at[i][0], z: at[i][1] }));
    for (const f of fight.foes) put(fight, f, 'frozen');
    const apart = fight.foes[3];
    cast(fight, h, 'arcLightning', { x: 0, z: 5 });
    const events = run(fight, 1);
    expect(of(events, 'combo').map((e) => e.id)).toEqual(fight.foes.slice(0, 3).map((f) => f.id));
    for (const f of fight.foes) expect(of(events, 'dmg', { id: f.id, c: 'overload' }), `${f.id}`).toHaveLength(1);
    expect(apart.statuses.has('frozen')).toBe(true);
  });

  it('fire and fear that a cast carries on feed nothing in the same cast, whoever comes first', () => {
    for (const [skill, effect, id] of [['requiem', 'burn', 'wildfire'], ['requiem', 'frightened', 'panic']]) {
      const damage = [];
      for (const at of [0, 2, 4]) {
        const { fight, h } = setting(skill, { foes: 5 });
        fight.foes.forEach((f, i) => (f.x = i));
        put(fight, fight.foes[at], effect);
        cast(fight, h, skill);
        const events = run(fight, 2.5);
        expect(of(events, 'combo').map((e) => [e.c, e.id]), `${effect} on ${at}`).toEqual([[id, fight.foes[at].id]]);
        expect(fight.foes.map((f) => f.statuses.has(effect))).toEqual(fight.foes.map((f, i) => i !== at));
        damage.push(sum(of(events, 'dmg', { s: skill })));
      }
      expect(damage[1]).toBe(damage[0]);
      expect(damage[2]).toBe(damage[0]);
    }
  });

  it('two that burn side by side are both used up', () => {
    const { fight, h } = setting('requiem', { foes: 3 });
    put(fight, fight.foes[0], 'burn');
    put(fight, fight.foes[1], 'burn');
    cast(fight, h, 'requiem');
    expect(of(run(fight, 2.5), 'combo')).toHaveLength(2);
    expect(fight.foes.map((f) => f.statuses.has('burn'))).toEqual([false, false, true]);
  });

  it('a combo is told before its blow, and of the dead nothing more is said', () => {
    const { fight, foe, h } = setting('icelance');
    put(fight, foe, 'wet', fight.heroes[1]);
    fight.forfeit('h1');
    foe.hp = 1;
    run(fight, TICK);
    cast(fight, h, 'icelance');
    const events = run(fight, 1).filter((e) => e.id === foe.id);
    expect(events.map((e) => e.k)).toEqual(['combo', 'dmg', 'die']);
    expect(events[0]).not.toHaveProperty('with');
  });

  it('the damage belongs to whoever strikes, and an own effect is not told as somebody else’s', () => {
    const { fight, foe, h } = setting('arcLightning');
    put(fight, foe, 'frozen', h);
    cast(fight, h, 'arcLightning');
    expect(of(run(fight, 1), 'combo')).toEqual([{ k: 'combo', id: foe.id, by: h.id, c: 'overload', s: 'arcLightning' }]);
    expect(fight.heroes[1].tally.damage).toBe(0);
  });

  it('an effect of a hero who left still works, and nothing breaks when a combo kills', () => {
    const { fight, foe, h } = setting('fireball', { foes: 2 });
    put(fight, foe, 'poison', fight.heroes[1]);
    fight.forfeit('h1');
    foe.hp = 1;
    cast(fight, h, 'fireball');
    const events = run(fight, 1);
    expect(of(events, 'combo')).toHaveLength(1);
    expect(of(events, 'die')).toHaveLength(1);
    expect(of(events, 'dmg', { c: 'combustion' })).toEqual([]);
  });

  it('a combo that takes a boss below half still lets it change', () => {
    const { fight, foe, h } = setting('fireball', { boss: true });
    put(fight, foe, 'poison');
    Object.assign(foe, { maxHp: 1e6, hp: 5e5 + 1 });
    cast(fight, h, 'fireball');
    const events = run(fight, 1);
    expect(of(events, 'phase')).toHaveLength(1);
    expect(of(events, 'combo')).toHaveLength(1);
  });

  it('a boss at its entrance is spared by bursts too', () => {
    const { fight, foe, h } = setting('arcLightning', { foes: 2 });
    const [, boss] = fight.foes;
    Object.assign(boss, { boss: true, x: -3, z: 0, inertUntil: Infinity });
    put(fight, foe, 'frozen');
    cast(fight, h, 'arcLightning');
    expect(of(run(fight, 1), 'combo')[0]).not.toHaveProperty('to');
    expect(boss.hp).toBe(boss.maxHp);
  });
});

describe('water, ice and fire', () => {
  const has = (foe) => ['frozen', 'wet', 'burn'].filter((id) => foe.statuses.has(id));
  const after = (...ids) => {
    const { fight, foe } = setting('fireball');
    for (const id of ids) put(fight, foe, id);
    return has(foe);
  };
  it('push each other out: an enemy is only one of them', () => {
    expect(after('wet', 'frozen')).toEqual(['frozen']);
    expect(after('burn', 'frozen')).toEqual(['frozen']);
    expect(after('frozen', 'wet')).toEqual(['frozen']);
    expect(after('frozen', 'burn')).toEqual(['frozen']);
    expect(after('burn', 'wet')).toEqual(['wet']);
    expect(after('wet', 'burn')).toEqual(['wet']);
  });

  it('fire that thaws or dries does not set on fire as well', () => {
    for (const [effect, left] of [['frozen', ['wet']], ['wet', []]]) {
      const { fight, foe, h } = setting('fireball');
      put(fight, foe, effect);
      cast(fight, h, 'fireball');
      run(fight, 1);
      expect(has(foe), effect).toEqual(left);
    }
  });

  it('ice never does much to a frozen enemy, whatever else it has: not in a snowstorm, not after holy water, not cursed', () => {
    for (const boss of [false, true]) for (const more of [[], ['wet'], ['cursed'], ['slow', 'cursed', 'wet']]) {
      const { fight, foe, h } = setting('icelance', { boss });
      put(fight, foe, 'frozen');
      for (const id of more) put(fight, foe, id);
      cast(fight, h, 'icelance');
      const events = run(fight, 1);
      expect(of(events, 'combo')).toEqual([]);
      expect(blowOf(events, foe, 'icelance') / plain('icelance', boss), `${more}`).toBeCloseTo(WEAK, 1);
    }
    const { fight, foe, h } = duel({ party: [['mage', { level: 60, skills: { blizzard: 1, frostNova: 1, icelance: 1 } }]], dice: evenDice });
    cast(fight, h, 'blizzard');
    run(fight, 1.5);
    cast(fight, h, 'frostNova');
    run(fight, 0.8);
    expect(has(foe)).toEqual(['frozen']);
    cast(fight, h, 'icelance');
    expect(of(run(fight, 0.4), 'dmg', { s: 'icelance' })[0].low).toBe(1);
  });

  it('a skill that freezes what a combo has frozen already does not count twice against its patience', () => {
    const { fight, foe, h } = setting('frostNova');
    put(fight, foe, 'wet');
    foe.tired.hold = { n: 2, until: Infinity };
    cast(fight, h, 'frostNova');
    expect(of(run(fight, 1), 'shrug')).toEqual([]);
    expect(foe.tired.hold.n).toBe(3);
  });
});

describe('a boss at its entrance', () => {
  const sleeper = (skill, lasts = 2) => {
    const d = setting(skill, { boss: true });
    Object.assign(d.foe, { inertUntil: d.fight.now + lasts });
    d.foe.statuses.clear();
    return d;
  };
  it('is touched by no help and no song', () => {
    for (const skill of ['purify', 'blessing', 'sanctuary', 'crescendo', 'battleTrance', 'smokeVeil', 'dirgeOfDoubt']) {
      const { fight, foe, h } = sleeper(skill);
      cast(fight, h, skill);
      run(fight, 1.2);
      expect([...foe.statuses.keys()], skill).toEqual([]);
      expect(foe.tired.hold, skill).toBeUndefined();
    }
  });

  it('an attack that would only be wasted on it does not start and costs nothing', () => {
    for (const skill of ['frostNova', 'fireball', 'shieldBash', 'deathmark']) {
      const { fight, h } = sleeper(skill);
      const { mana } = h.stats;
      cast(fight, h, skill);
      const events = run(fight, TICK);
      expect(of(events, 'deny'), skill).toEqual([{ k: 'deny', id: h.id, what: skill, why: 'asleep', ready: 0, busy: 0 }]);
      expect(of(events, 'cast')).toEqual([]);
      expect([h.mana, h.ready[skill], h.busyUntil]).toEqual([mana, undefined, 0]);
    }
  });

  it('what lands when it can be hurt, stays on the ground or also meets others starts at once', () => {
    for (const [skill, lasts, foes] of [['cataclysm', 1, 1], ['cinderfield', 2, 1], ['fireball', 2, 2]]) {
      const { fight, foe, h } = sleeper(skill, lasts);
      if (foes > 1) fight.spawn(fight.floor.minions[0], 0, 0, 0);
      cast(fight, h, skill);
      const events = run(fight, 2.6);
      expect(of(events, 'deny'), skill).toEqual([]);
      expect(of(events, 'dmg', { s: skill }).length, skill).toBeGreaterThan(0);
      expect(foe.dead).toBe(false);
    }
  });
});

/** An enemy that wants to fight: a real one with real attacks, and heroes who cannot fall. */
function alive({ enemy = 'footlocker', boss = false, party = ['warrior'], floorId = 20 } = {}) {
  const d = duel({ party, floorId });
  const { fight } = d;
  fight.foes = [];
  const foe = fight.spawn(boss ? fight.floor.boss : enemy, 0, 3, 0);
  Object.assign(foe, { hp: 1e9, maxHp: 1e9, restUntil: 0 });
  if (boss) fight.boss = foe;
  return { ...d, foe };
}
const heal = (fight) => fight.heroes.forEach((h) => Object.assign(h, { hp: h.stats.hp, down: false }));
/** Go on for some time, with `every` called at each tick; all events. */
function live(fight, seconds, every = () => {}) {
  const events = [];
  for (const end = fight.now + seconds; fight.now < end && !fight.result;) {
    heal(fight);
    every();
    events.push(...run(fight, TICK));
  }
  return events;
}

describe('what effects do to an enemy', () => {
  it('stunned and frozen: a lesser enemy does nothing at all, a boss is slower and goes on', () => {
    for (const id of ['stun', 'frozen']) {
      const small = alive();
      put(small.fight, small.foe, id, undefined, 3);
      const at = [small.foe.x, small.foe.z, small.foe.yaw];
      expect(of(live(small.fight, 2.8), 'warn')).toEqual([]);
      expect([small.foe.x, small.foe.z, small.foe.yaw]).toEqual(at);
      expect(of(live(small.fight, 3), 'warn').length).toBeGreaterThan(0);

      const big = alive({ boss: true });
      expect([big.fight.footing(big.foe), big.fight.agility(big.foe)]).toEqual([1, 1]);
      put(big.fight, big.foe, id, undefined, 5);
      expect([big.fight.footing(big.foe), big.fight.agility(big.foe)]).toEqual([1 - TAKES[id].drag, 1 - TAKES[id].drag]);
      expect(of(live(big.fight, 4.5), 'warn').length, id).toBeGreaterThan(0);
    }
  });

  it('a frozen enemy’s blow on its way: warned and visibly called off for a lesser enemy, landing for a boss', () => {
    for (const boss of [false, true]) {
      const d = duel({ dice: evenDice });
      d.foe.boss = boss;
      const b = throwBlow(d);
      run(d.fight, 0.2);
      put(d.fight, d.foe, 'frozen');
      const events = until(d.fight, b.hit + 0.2);
      expect(of(events, 'cancel').flatMap((e) => e.ids)).toEqual(boss ? [] : [b.id]);
      expect(d.h.skill.hits).toBe(boss ? 1 : 0);
    }
  });

  it('fear and roots call off what has not flashed; what has flashed lands', () => {
    const LEAP = { shape: { k: 'circle', r: 1.5 }, from: 'target', hold: [0.5, 0.5], dmg: 1, move: 'leap' };
    for (const [id, step] of [['frightened', BLOW], ['rooted', LEAP], ['shocked', BLOW]]) {
      for (const late of [false, true]) {
        const d = duel({ dice: evenDice });
        const b = throwBlow(d, step);
        d.foe.last = id === 'rooted' ? 'hop' : 'bite';
        d.foe.plan.beats = [[step]];
        until(d.fight, late ? b.flash + 0.05 : b.flash - 0.1);
        put(d.fight, d.foe, id);
        const events = until(d.fight, b.hit + 0.2);
        expect(of(events, 'cancel').flatMap((e) => e.ids), `${id} ${late}`).toEqual(late ? [] : [b.id]);
        expect(d.h.skill.hits, `${id} ${late}`).toBe(late ? 1 : 0);
      }
    }
  });

  it('rooted: no step and no pounce for a lesser enemy, a boss drags its feet', () => {
    const { fight, foe } = alive();
    put(fight, foe, 'rooted', undefined, 20);
    const at = [foe.x, foe.z];
    const events = live(fight, 12);
    expect([foe.x, foe.z]).toEqual(at);
    expect(of(events, 'warn').every((e) => e.clip !== 'leap')).toBe(true);
    const big = alive({ boss: true });
    put(big.fight, big.foe, 'rooted');
    expect(big.fight.footing(big.foe)).toBe(EFFECT.rooted[1]);
  });

  it('silenced: no shots and no magic; what knows nothing else waits, and a boss attacks all the same', () => {
    const { fight, foe } = alive({ enemy: 'oathCandle', floorId: 60 });
    put(fight, foe, 'silenced', undefined, 10);
    expect(of(live(fight, 9), 'warn')).toEqual([]);
    expect(of(live(fight, 5), 'warn').length).toBeGreaterThan(0);
    const big = alive({ boss: true });
    big.foe.def = { ...big.foe.def, patterns: ['volley'], later: [] };
    put(big.fight, big.foe, 'silenced', undefined, 10);
    expect(of(live(big.fight, 6), 'warn').length).toBeGreaterThan(0);
  });

  it('blinded: the blow goes astray, and the ground says so from the start', () => {
    for (const boss of [false, true]) {
      const d = duel({ dice: evenDice });
      const { fight, foe, h } = d;
      foe.boss = boss;
      put(fight, foe, 'blinded');
      const b = throwBlow(d, { ...BLOW, shape: { k: 'cone', r: 4, arc: 0.4 }, track: true });
      const yaw = b.shape.yaw;
      const straight = Math.atan2(h.x - foe.x, h.z - foe.z);
      const off = Math.abs(Math.atan2(Math.sin(yaw - straight), Math.cos(yaw - straight)));
      expect(off).toBeGreaterThanOrEqual(EFFECT.blinded.turn[+boss][0]);
      expect(b.track).toBe(false);
      until(fight, b.hit + 0.2);
      expect(b.shape.yaw).toBe(yaw);
      expect(h.skill.hits).toBe(0);
    }
  });
  it('blinded: what is thrown at a place lands beside it', () => {
    const d = duel({ dice: evenDice });
    put(d.fight, d.foe, 'blinded');
    const b = throwBlow(d, { shape: { k: 'circle', r: 1 }, from: 'target', hold: [0.5, 0.5], dmg: 1 });
    expect(Math.hypot(b.shape.x - d.h.x, b.shape.z - d.h.z)).toBeCloseTo(2.3);
  });

  it('frightened: a lesser enemy runs and never leaves the arena or gets stuck at its edge; a boss backs away and attacks', () => {
    const { fight, foe, h } = alive();
    Object.assign(h, { x: 0, z: 0 });
    Object.assign(foe, { x: 0, z: 10.5 });
    put(fight, foe, 'frightened', undefined, 4);
    let [way, last] = [0, [foe.x, foe.z]];
    const events = live(fight, 3.9, () => {
      way += Math.hypot(foe.x - last[0], foe.z - last[1]);
      last = [foe.x, foe.z];
      expect(Math.hypot(foe.x, foe.z)).toBeLessThan(12);
    });
    expect(of(events, 'warn')).toEqual([]);
    expect(way).toBeGreaterThan(foe.speed * 2);
    const big = alive({ boss: true });
    Object.assign(big.foe, { x: 0, z: 1, restUntil: big.fight.now + 1 });
    put(big.fight, big.foe, 'frightened', undefined, 6);
    const before = Math.hypot(big.foe.x - big.h.x, big.foe.z - big.h.z);
    live(big.fight, 0.8);
    expect(Math.hypot(big.foe.x - big.h.x, big.foe.z - big.h.z)).toBeGreaterThan(before);
    expect(of(live(big.fight, 5), 'warn').length).toBeGreaterThan(0);
  });

  it('wet: it turns more slowly', () => {
    for (const boss of [false, true]) {
      const { fight, foe } = duel();
      foe.boss = boss;
      put(fight, foe, 'wet');
      expect(fight.agility(foe)).toBe(EFFECT.wet[+boss]);
    }
  });

  it('shocked: blows fill more of the Break bar', () => {
    const { fight, foe } = duel();
    put(fight, foe, 'shocked');
    fight.addPoise(foe, 10);
    expect(foe.poise).toBeCloseTo(10 * EFFECT.shocked);
  });

  it('cursed: it hurts itself with every blow that lands or misses, not more than twice a second', () => {
    const d = duel({ dice: evenDice });
    const { fight, foe, h } = d;
    put(fight, foe, 'cursed', h, 20);
    throwBlow(d);
    throwBlow(d);
    const events = run(fight, 1.5);
    expect(of(events, 'dmg', { id: foe.id })).toEqual([{ k: 'dmg', id: foe.id, by: h.id, n: Math.round(0.2 * h.stats.atk), dot: 'cursed' }]);
    throwBlow(d);
    expect(of(run(fight, 1.5), 'dmg', { dot: 'cursed' })).toHaveLength(1);
  });

  it('what a boss calls to its side takes effects like any lesser enemy', () => {
    const d = duel({ dice: evenDice });
    d.foe.boss = true;
    throwBlow(d, { hold: [0.2, 0.2], summon: 1, clip: 'castBig' });
    run(d.fight, 0.8);
    const [, minion] = d.fight.foes;
    expect(minion.boss).toBe(false);
    put(d.fight, minion, 'frozen');
    expect(d.fight.held(minion)).toBe(true);
  });
});

describe('nothing can hold an enemy for ever', () => {
  it('each time lasts less, then nothing, until it had its peace', () => {
    for (const boss of [false, true]) {
      const { fight, foe } = duel();
      foe.boss = boss;
      const share = TIRED.share[+boss];
      /** How long two seconds of ice last now, as told to the players. */
      const lasted = () => {
        const t = fight.now;
        put(fight, foe, 'frozen', undefined, 2);
        const events = run(fight, 2.2);
        const [st] = of(events, 'st');
        expect(of(events, 'shrug')).toEqual(st ? [] : [{ k: 'shrug', id: foe.id, s: 'frozen' }]);
        return st ? st.until - t : 0;
      };
      for (const part of [...share, 0, 0]) expect(lasted()).toBeCloseTo(2 * part, 1);
      run(fight, TIRED.forget);
      expect(lasted()).toBeCloseTo(2, 1);
    }
  });

  it('stun, ice and fear tire it together; roots, blindness and silence each for themselves', () => {
    const { fight, foe } = duel();
    put(fight, foe, 'stun', undefined, 1);
    run(fight, 1.1);
    put(fight, foe, 'frozen', undefined, 1);
    expect(foe.statuses.get('frozen').until - fight.now).toBeCloseTo(0.6);
    put(fight, foe, 'rooted', undefined, 1);
    expect(foe.statuses.get('rooted').until - fight.now).toBeCloseTo(1);
  });

  it('a skill with many hits tires it once', () => {
    const { fight, foe, h } = duel({ party: [caster('moonless')] });
    const skill = { ...skillAt('moonless', 1), to: [{ id: 'stun', time: 2 }] };
    const job = { h, skill, judged: new Map(), struck: new Map(), splashed: new Set() };
    for (let i = 0; i < 5; i++) fight.strikeFoe(h, foe, job, 1);
    expect(foe.tired.hold.n).toBe(1);
    expect(foe.statuses.get('stun').until - fight.now).toBeCloseTo(2);
  });

  it('five heroes who throw everything at it at every moment: it still attacks, again and again', () => {
    const everything = [...Object.keys(TAKES), 'wet', 'shocked', 'slow'];
    for (const boss of [false, true]) for (const enemy of ['footlocker', 'barracksCrab']) {
      const { fight, foe } = alive({ boss, enemy, party: ['warrior', 'assassin', 'mage', 'cleric', 'bard'] });
      let [last, longest] = [fight.now, 0];
      live(fight, 120, () => {
        for (const id of everything) if (!foe.statuses.has(id)) put(fight, foe, id, undefined, 2.5);
        fight.addPoise(foe, boss ? 0 : 3);
        if (foe.plan) last = fight.now;
        longest = Math.max(longest, fight.now - last);
      });
      expect(longest, `${foe.enemyId}`).toBeLessThan(boss ? 4 : 14);
    }
  });

  it('a lesser enemy is not broken again and again either, and a boss only by its full bar', () => {
    const { fight, foe } = duel();
    foe.poiseMax = 10;
    const times = [];
    for (let i = 0; i < 4; i++) {
      fight.addPoise(foe, 10);
      times.push(Math.max(0, foe.brokenUntil - fight.now));
      run(fight, 2.1);
    }
    [1, 0.6, 0.3, 0].forEach((part, i) => expect(times[i]).toBeCloseTo((BREAK.time / 2) * part));
    foe.boss = true;
    fight.addPoise(foe, 10);
    expect(foe.brokenUntil - fight.now).toBeCloseTo(BREAK.time);
  });
});

describe('what players are told about an enemy', () => {
  it('each effect with its end, who caused it, and no word when it simply runs out', () => {
    const { fight, foe, h } = duel();
    put(fight, foe, 'wet', h, 1);
    const events = run(fight, 1.5);
    expect(of(events, 'st')).toEqual([{ k: 'st', id: foe.id, s: 'wet', until: expect.any(Number), v: 0.2, by: h.id }]);
    expect(foe.statuses.size).toBe(0);
  });

  it('the shorter time of a tired enemy, not the one on the skill', () => {
    const { fight, foe, h } = duel();
    put(fight, foe, 'rooted', h, 1);
    run(fight, 1.1);
    const t = fight.now;
    put(fight, foe, 'rooted', h, 1);
    expect(of(run(fight, TICK), 'st')[0].until - t).toBeCloseTo(0.6, 2);
  });

  it('a song’s effect has no end while it plays, and gets one when the enemy leaves its reach', () => {
    const { fight, foe, h } = duel({ party: [caster('dirgeOfDoubt')] });
    cast(fight, h, 'dirgeOfDoubt');
    expect(of(run(fight, 1), 'st', { id: foe.id })).toEqual([{ k: 'st', id: foe.id, s: 'weaken', until: null, v: 0.1, by: h.id }]);
    foe.x = 11;
    h.x = -11;
    const [st] = of(run(fight, 0.6), 'st', { id: foe.id });
    expect(st.until).toBeGreaterThan(fight.now);
  });

  it('a field that keeps an effect going does not repeat itself ten times a second', () => {
    const { fight, foe, h } = duel({ party: [caster('blizzard')], dice: evenDice });
    cast(fight, h, 'blizzard');
    const told = of(run(fight, 4), 'st', { id: foe.id, s: 'wet' });
    expect(told.length).toBeGreaterThan(1);
    expect(told.length).toBeLessThanOrEqual(12);
  });

  it('whoever joins or returns sees them at once, and snapshots carry only the flags', () => {
    const { fight, foe, h } = duel();
    put(fight, foe, 'cursed', h);
    put(fight, foe, 'frozen', h);
    const unit = fight.view('h0').units.find((u) => u.id === foe.id);
    expect(unit.st).toEqual([
      { s: 'cursed', until: expect.any(Number), v: 0.2, by: h.id, span: 5 },
      { s: 'frozen', until: expect.any(Number), v: 0.2, by: h.id, span: 5 },
    ]);
    expect(fight.snapshot().find((u) => u[0] === foe.id)[7] & ~UNIT_FLAG.broken).toBe(0);
  });
});
