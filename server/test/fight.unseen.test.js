import { describe, expect, it } from 'vitest';
import { ARENA_RADIUS, ENEMIES, FLOORS, GRACE, PATTERNS, SKILLS, TICK, TIRED, UNSEEN, isBehind, skillAt } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { BLOW, basicOf, cast, duel, evenDice, hero, of, press, run, throwBlow, until } from './support/arena.js';

const hide = (fight, h, time = 60, value = 0) => fight.give(h, 'veil', { until: fight.now + time, value });
const unseen = (h) => h.statuses.has('veil');
/** Stand somewhere else, as if they had been there for a while. */
const put = (h, x, z) => Object.assign(h, { x, z, trail: [] });
/** An enemy that means it: it walks, rests as it should, and knows these attacks. */
const awake = (d, { boss = false, patterns, speed = 3 } = {}) => {
  for (const f of d.fight.foes) {
    Object.assign(f, { restUntil: 0, speed, boss });
    if (patterns) f.def = { ...f.def, patterns, later: [] };
  }
  for (const h of d.fight.heroes) h.graceLeft = false;
  return d;
};
/** Every blow warned of within some time, with where it was aimed when it was first shown. */
const blows = (fight, seconds, each = () => {}) => {
  const seen = new Map();
  for (const end = fight.now + seconds; fight.now < end && !fight.result;) {
    run(fight, TICK);
    each();
    for (const b of fight.blows) if (!seen.has(b.id)) seen.set(b.id, { b, target: b.target, x: b.shape?.x, z: b.shape?.z });
  }
  return [...seen.values()];
};

describe('who is seen', () => {
  it.each([[false], [true]])('nobody finds a hero who is alone and unseen (boss: %s)', (boss) => {
    const { fight, h, foe } = awake(duel({ classes: ['assassin'] }), { boss, patterns: ['cleave', 'glob'] });
    hide(fight, h, 20);
    const from = { x: h.x, z: h.z };
    put(h, -9, 6);
    const list = blows(fight, 9);
    expect(list.length).toBeGreaterThan(boss ? 3 : 1);
    expect(list.every(({ target }) => target !== h)).toBe(true);
    // It searches around the place where the hero vanished.
    for (const { target } of list) expect(Math.hypot(target.x - from.x, target.z - from.z)).toBeLessThan(5);
    expect(h.skill.hits).toBe(0);
    expect(foe.hunt).toBeTruthy();
  });

  it('in a party every enemy turns to those it sees', () => {
    const { fight, h } = awake(duel({ classes: ['assassin', 'warrior', 'mage'], foes: 3 }));
    hide(fight, h);
    put(h, -11, -2);
    const ids = new Set(blows(fight, 20, () => fight.heroes.forEach((o) => (o.hp = o.stats.hp))).map(({ target }) => target.id));
    expect([...ids].sort()).toEqual([2, 3]);
    expect(fight.foes.every((f) => f.hunt === null)).toBe(true);
  });

  it('when the last one they saw falls, they search for the other; raising a friend gives nobody away', () => {
    const { fight, h } = awake(duel({ classes: ['assassin', 'warrior'] }), { boss: true });
    const [, friend] = fight.heroes;
    hide(fight, h, 60);
    fight.fall(friend);
    run(fight, 0.2);
    expect(fight.result).toBeNull();
    expect(fight.foes[0].target).toBe(fight.foes[0].hunt);
    Object.assign(fight.foes[0], { inertUntil: Infinity });
    fight.interrupt(fight.foes[0]);
    fight.input('h0', { t: 'revive', target: 'h1', on: true });
    run(fight, 2.2);
    expect(friend.down).toBe(false);
    expect(unseen(h)).toBe(true);
  });

  it('an enemy that arrives while nobody is to be seen searches too, and finds the hero when the time is over', () => {
    const { fight, h, foe } = duel({ classes: ['assassin'] });
    foe.dead = true;
    run(fight, TICK);
    hide(fight, h, 4);
    const boss = fight.spawn(fight.floor.boss, 0, 5.5, 2.4);
    expect(h.statuses.get('veil').until - fight.now).toBeCloseTo(4);
    run(fight, 2.6);
    expect(boss.hunt).toMatchObject({ home: { x: h.lastSeen.x, z: h.lastSeen.z } });
    run(fight, 1.6);
    expect(unseen(h)).toBe(false);
    expect(boss.hunt).toBeNull();
  });

  it('whoever vanishes stops calling enemies, and whoever calls them is seen', () => {
    const { fight, h } = duel({ classes: ['warrior', 'mage'] });
    fight.give(h, 'taunt', { until: fight.now + 9 });
    hide(fight, h);
    expect([...h.statuses.keys()]).toEqual(['veil']);
    fight.give(h, 'taunt', { until: fight.now + 9 });
    expect([...h.statuses.keys()]).toEqual(['taunt']);
  });

  it('a hero who comes back to the fight unseen still is, and is told for how long', () => {
    const { fight, h } = duel({ classes: ['assassin'] });
    hide(fight, h, 3);
    fight.setOnline('h0', false);
    run(fight, 0.5);
    fight.setOnline('h0', true);
    const [st, ...more] = fight.view('h0').units[0].st;
    expect(more).toEqual([]);
    expect(st).toMatchObject({ s: 'veil', v: UNSEEN.ambush });
    expect(st.until - fight.now).toBeCloseTo(2.5);
    expect(unseen(h)).toBe(true);
  });
});

describe('an enemy that lost someone', () => {
  it('a blow in the making keeps to the place where they vanished', () => {
    const d = duel({ classes: ['assassin'] });
    const { fight, foe, h } = d;
    const b = throwBlow(d, { ...BLOW, shape: { k: 'cone', r: 3, arc: 1 }, track: true });
    run(fight, 0.1);
    hide(fight, h);
    put(h, 2, 1);
    until(fight, b.hit + GRACE + 0.05);
    expect(b.shape.yaw).toBeCloseTo(Math.PI, 1);
    expect(h.skill.hits).toBe(0);
    expect(unseen(h)).toBe(true);
    expect(foe.target).toBe(h);
  });

  it('who stays there is hit, and being hit shows them', () => {
    const d = duel({ party: [['assassin', { level: 60 }]] });
    const { fight, h } = d;
    const b = throwBlow(d);
    run(fight, 0.1);
    hide(fight, h);
    const events = run(fight, b.hit + GRACE + 0.05 - fight.now);
    expect(h.skill.hits).toBe(1);
    expect(unseen(h)).toBe(false);
    expect(of(events, 'st', { id: 1, s: 'veil', until: 0 })).toHaveLength(1);
  });

  it('strikes there at once, also when it was resting, and then searches around it', () => {
    const d = awake(duel({ classes: ['assassin'] }), { boss: true, patterns: ['cleave'] });
    const { fight, foe, h } = d;
    foe.restUntil = fight.now + 5;
    hide(fight, h, 60);
    const at = { x: h.x, z: h.z };
    put(h, 9, 5);
    const [first] = blows(fight, 1.2);
    expect(Math.hypot(first.target.x - at.x, first.target.z - at.z)).toBeLessThan(0.01);
    const spots = new Set();
    const turns = new Set();
    blows(fight, 9, () => {
      spots.add(`${foe.hunt.x} ${foe.hunt.z}`);
      turns.add(foe.yaw.toFixed(1));
      expect(Math.hypot(foe.hunt.x - at.x, foe.hunt.z - at.z)).toBeLessThan(4.6);
    });
    expect(spots.size).toBeGreaterThan(3);
    expect(turns.size).toBeGreaterThan(10);
  });

  it('is never idle: a boss strikes about as often as when it sees someone', () => {
    const count = (veiled) => {
      const d = awake(duel({ party: [['assassin', { level: 60 }]], seed: 11 }), { boss: true, patterns: ['cleave', 'slam', 'glob'].filter((p) => PATTERNS[p]) });
      if (veiled) hide(d.fight, d.h, 200);
      Object.assign(d.h, { mercyUntil: Infinity });
      return blows(d.fight, 40).length;
    };
    expect(count(true)).toBeGreaterThan(count(false) * 0.7);
  });

  it('every attack there is works without anyone to be seen, and none of them finds the hero', () => {
    for (const id of Object.keys(PATTERNS)) {
      const d = awake(duel({ classes: ['assassin'], seed: 3 }), { boss: true, patterns: [id, 'cleave'] });
      const { fight, foe, h } = d;
      hide(fight, h, 60);
      put(h, 11, 0);
      foe.want = { id, since: fight.now };
      const list = blows(fight, 7, () => {
        Object.assign(h, { mercyUntil: Infinity });
        expect(Math.hypot(foe.x, foe.z), id).toBeLessThanOrEqual(ARENA_RADIUS);
        expect(Number.isFinite(foe.x + foe.z + foe.yaw), id).toBe(true);
      });
      expect(list.length, id).toBeGreaterThan(0);
      expect(list.some(({ target }) => target === h), id).toBe(false);
    }
  });

  it('safe ground still appears for the one nobody sees', () => {
    const d = duel({ classes: ['assassin'] });
    hide(d.fight, d.h);
    put(d.h, -9, 0);
    d.foe.boss = true;
    const blow = throwBlow(d, { shape: { k: 'safe', count: 1, r: 2.4 }, from: 'centre', hold: [1.5, 1.8], dmg: 1.4 });
    expect(blow.shape.spots[0][0]).toBeLessThan(0);
  });

  it('searches from the edge of the arena without leaving it or getting stuck there', () => {
    const d = awake(duel({ classes: ['assassin'], seed: 8 }), { boss: true, patterns: ['cleave'] });
    const { fight, foe, h } = d;
    put(h, 0, -11.5);
    Object.assign(foe, { x: 0, z: -10, radius: 1.6 });
    hide(fight, h, 60);
    put(h, 0, 10);
    const spots = new Set();
    blows(fight, 10, () => spots.add(foe.hunt.z));
    expect(spots.size).toBeGreaterThan(3);
    expect(Math.hypot(foe.x, foe.z)).toBeLessThan(ARENA_RADIUS - 1);
  });

  it.each(['blinded', 'frightened', 'wet', 'slow', 'rooted', 'silenced', 'stun', 'frozen'])('%s at the same time: it goes on, and still finds nobody', (id) => {
    for (const boss of [false, true]) {
      const { fight, foe, h } = awake(duel({ classes: ['assassin'] }), { boss, patterns: ['cleave', 'lunge'].filter((p) => PATTERNS[p]) });
      hide(fight, h, 60);
      put(h, -9, 7);
      h.mercyUntil = Infinity;
      fight.give(foe, id, { until: fight.now + 3, value: 0.3, h });
      const list = blows(fight, 8);
      expect(list.length, `${id} ${boss}`).toBeGreaterThan(0);
      expect(list.some(({ target }) => target === h)).toBe(false);
      expect(unseen(h)).toBe(true);
    }
  });

  it('afraid, a lesser enemy runs from where it lost the hero, not from where they are', () => {
    const { fight, foe, h } = awake(duel({ classes: ['assassin'] }));
    hide(fight, h, 60);
    fight.give(foe, 'frightened', { until: fight.now + 2, h });
    put(h, 0, 9);
    run(fight, 1);
    expect(foe.z).toBeGreaterThan(1);
  });

  it('turns to the hero again as soon as they are seen, also with a blow in the making', () => {
    const d = awake(duel({ classes: ['assassin'] }), { boss: true, patterns: ['cleave'] });
    const { fight, foe, h } = d;
    hide(fight, h, 60);
    while (!fight.blows.length) run(fight, TICK);
    const [b] = fight.blows;
    expect(b.target).toBe(foe.hunt);
    fight.reveal(h);
    run(fight, TICK);
    expect(b.target).toBe(h);
    expect(foe.hunt).toBeNull();
  });

  it('whoever it calls for help searches as well, and a wound does not end the search', () => {
    const { fight, foe, h } = awake(duel({ classes: ['assassin'] }), { boss: true, patterns: ['cleave'] });
    hide(fight, h, 60);
    put(h, 0, 11);
    h.mercyUntil = Infinity;
    run(fight, 0.1);
    fight.release({ step: { summon: 2 }, foe, shape: null });
    Object.assign(foe, { maxHp: 1000, hp: 501 });
    fight.wound(foe, h, 10, {});
    expect(foe.wounded).toBe(true);
    run(fight, 1.5);
    expect(fight.foes.length).toBe(3);
    expect(fight.foes.every((f) => f.hunt)).toBe(true);
    expect(unseen(h)).toBe(true);
  });
});

describe('the ambush', () => {
  const facing = (d) => Object.assign(d.foe, { yaw: Math.PI });
  const strike = (skill, { veiled = true, back = false, party = [['assassin', { skills: { [skill]: 1 } }]], foes = 1, value } = {}) => {
    const d = duel({ party, dice: evenDice, foes });
    facing(d);
    for (const f of d.fight.foes) f.yaw = back ? 0 : Math.PI;
    if (veiled) hide(d.fight, d.h, 60, value);
    cast(d.fight, d.h, skill);
    return { ...d, events: run(d.fight, 1.6) };
  };

  it('is always a critical hit and half as strong again, more from behind, and shows the hero', () => {
    const plain = of(strike('rupture', { veiled: false }).events, 'dmg', { s: 'rupture' })[0];
    const d = strike('rupture');
    const [dmg] = of(d.events, 'dmg', { s: 'rupture' });
    const crit = d.h.stats.critDmg / 100;
    expect(plain.crit).toBeUndefined();
    expect(dmg).toMatchObject({ crit: 1, a: 1 });
    expect(dmg.n / plain.n).toBeCloseTo((1 + UNSEEN.ambush) * crit, 1);
    expect(of(d.events, 'ambush')).toEqual([{ k: 'ambush', id: d.foe.id, by: 1, s: 'rupture' }]);
    expect(unseen(d.h)).toBe(false);
    const b = strike('rupture', { back: true });
    expect(of(b.events, 'ambush')[0].back).toBe(1);
    expect(of(b.events, 'dmg', { s: 'rupture' })[0].n / plain.n).toBeCloseTo((1 + UNSEEN.ambush * UNSEEN.behind) * crit, 1);
    const strong = strike('rupture', { value: 1 });
    expect(of(strong.events, 'dmg', { s: 'rupture' })[0].n / plain.n).toBeCloseTo(2 * crit, 1);
  });

  it('works with the ordinary attack, and only the first blow has it', () => {
    const d = strike('twinFangs');
    expect(of(d.events, 'ambush')).toHaveLength(1);
    cast(d.fight, d.h, 'twinFangs');
    const next = run(d.fight, 0.5);
    expect(of(next, 'dmg')).not.toHaveLength(0);
    expect(of(next, 'dmg').some((e) => e.a)).toBe(false);
  });

  it('holds for every blow and every enemy of one skill', () => {
    const d = strike('moonless', { foes: 2 });
    const hits = of(d.events, 'dmg', { s: 'moonless' });
    expect(hits).toHaveLength(2 * SKILLS.moonless.hits);
    expect(hits.every((e) => e.a && e.crit)).toBe(true);
    expect(of(d.events, 'ambush')).toHaveLength(2);
  });

  it('adds to a combo instead of multiplying it', () => {
    const d = duel({ party: [['assassin', { skills: { deathmark: 1 } }]], dice: evenDice });
    facing(d);
    d.fight.give(d.foe, 'blinded', { until: d.fight.now + 9, h: d.h });
    hide(d.fight, d.h);
    cast(d.fight, d.h, 'deathmark');
    const [e] = of(run(d.fight, 1), 'dmg', { s: 'deathmark' });
    const { stats } = d.h;
    const expected = stats.atk * skillAt('deathmark', 1).power * (2.2 + UNSEEN.ambush) * (stats.critDmg / 100) * 1.2;
    expect(e.n / expected).toBeCloseTo(1, 1);
  });

  it('a blow that meets nobody gives nobody away', () => {
    const { fight, h } = duel({ classes: ['assassin'] });
    put(h, 0, -9);
    hide(fight, h);
    cast(fight, h, basicOf(h), { x: 0, z: -11 });
    run(fight, 0.5);
    expect(unseen(h)).toBe(true);
  });

  it('what was on its way before the hero vanished neither shows them nor is an ambush', () => {
    const { fight, foe, h } = duel({ party: [['mage', { skills: { starfall: 1 } }]] });
    Object.assign(h, { z: -8 });
    cast(fight, h, 'arcaneBolt');
    run(fight, 0.2);
    cast(fight, h, 'starfall');
    run(fight, 0.05);
    hide(fight, h);
    const events = run(fight, 1.5);
    expect(new Set(of(events, 'dmg', { id: foe.id }).map((e) => e.s))).toEqual(new Set(['arcaneBolt', 'starfall']));
    expect(of(events, 'ambush')).toEqual([]);
    expect(unseen(h)).toBe(true);
  });

  it('a shot out of hiding shows the hero only when it arrives, and only the first of two is an ambush', () => {
    const { fight, h } = duel({ classes: ['mage'] });
    Object.assign(h, { z: -10 });
    hide(fight, h);
    cast(fight, h, 'arcaneBolt');
    run(fight, 0.25);
    expect(unseen(h)).toBe(true);
    cast(fight, h, 'arcaneBolt');
    const events = run(fight, 1);
    expect(of(events, 'dmg').map((e) => e.a)).toEqual([1, undefined]);
    expect(unseen(h)).toBe(false);
  });

  it('a blow begun in the last moment is still an ambush', () => {
    const { fight, h } = duel({ party: [['assassin', { skills: { deathmark: 1 } }]] });
    hide(fight, h, 0.1);
    cast(fight, h, 'deathmark');
    expect(of(run(fight, 1), 'ambush')).toHaveLength(1);
    cast(fight, h, 'deathmark');
    expect(of(run(fight, 1), 'ambush')).toHaveLength(0);
  });

  it('poison, and ground laid before, do not give the hero away; ground laid out of hiding strikes from it once', () => {
    const { fight, foe, h } = duel({ party: [['assassin', { skills: { venomCloud: 1 } }]] });
    foe.inertUntil = Infinity;
    cast(fight, h, 'venomCloud');
    run(fight, 0.6);
    hide(fight, h);
    const quiet = run(fight, 3);
    expect(of(quiet, 'dmg', { id: foe.id, s: 'venomCloud' }).length).toBeGreaterThan(4);
    expect(of(quiet, 'dmg', { id: foe.id, dot: 'poison' }).length).toBeGreaterThan(1);
    expect(unseen(h)).toBe(true);
    run(fight, 6);
    cast(fight, h, 'venomCloud');
    const loud = run(fight, 4);
    expect(of(loud, 'dmg', { s: 'venomCloud' }).map((e) => e.a ?? 0)).toEqual([1, ...Array(of(loud, 'dmg', { s: 'venomCloud' }).length - 1).fill(0)]);
    expect(unseen(h)).toBe(false);
  });

  it('dodging, walking, drinking and helping friends do not give the hero away', () => {
    const { fight, h } = duel({ party: [['cleric', { skills: { sanctuary: 1 } }], 'warrior'] });
    fight.foes[0].inertUntil = Infinity;
    fight.heroes[1].hp = 5;
    hide(fight, h);
    press(fight, h, 'dodge');
    const events = run(fight, 0.5);
    press(fight, h, 'potion', fight.now, { id: 'health' });
    cast(fight, h, 'mend', fight.heroes[1]);
    events.push(...run(fight, 0.8));
    cast(fight, h, 'sanctuary', fight.heroes[1]);
    events.push(...run(fight, 0.8));
    expect(of(events, 'potion')).toHaveLength(1);
    expect(fight.foes[0].statuses.has('silenced')).toBe(true);
    expect(of(events, 'heal', { by: 1 }).length).toBeGreaterThan(0);
    expect(unseen(h)).toBe(true);
  });

  it('a parry gives them away: blade has met blade', () => {
    const d = duel({ classes: ['assassin'] });
    const { fight, h } = d;
    hide(fight, h);
    const b = throwBlow(d, { shape: { k: 'cone', r: 3, arc: 2 }, hold: [0.3, 0.3], parry: true, dmg: 1 });
    d.foe.yaw = Math.PI;
    Object.assign(b.shape, { yaw: Math.PI });
    until(fight, b.flash + 0.1);
    press(fight, h, 'parry');
    expect(b.parried).toBe(true);
    expect(unseen(h)).toBe(false);
  });

  it('knows behind from before', () => {
    const foe = { x: 0, z: 0, yaw: 0 };
    expect(isBehind(foe, 0, -2)).toBe(true);
    expect(isBehind(foe, 1.5, -1.5)).toBe(true);
    expect(isBehind(foe, 2, 0)).toBe(false);
    expect(isBehind(foe, 0, 2)).toBe(false);
  });
});

describe('it cannot be kept up for ever', () => {
  const lasts = (fight, h, time) => {
    hide(fight, h, time);
    return unseen(h) ? h.statuses.get('veil').until - fight.now : 0;
  };

  it('is shorter with a boss, which gets used to it and forgets after a while', () => {
    const { fight, foe, h } = duel({ classes: ['assassin'] });
    foe.boss = true;
    const times = [];
    for (let i = 0; i < 4; i++) {
      times.push(lasts(fight, h, 3) / 3);
      if (unseen(h)) fight.reveal(h);
      run(fight, 0.5);
    }
    TIRED.share[1].forEach((share, i) => expect(times[i]).toBeCloseTo(UNSEEN.boss * share));
    expect(times[3]).toBe(0);
    run(fight, TIRED.forget);
    expect(lasts(fight, h, 3)).toBeCloseTo(3 * UNSEEN.boss);
  });
  it('lesser enemies get used to it as well, and the player is told', () => {
    const { fight, foe, h } = duel({ classes: ['assassin'] });
    for (const share of TIRED.share[0]) {
      expect(lasts(fight, h, 3)).toBeCloseTo(3 * share);
      fight.reveal(h);
    }
    run(fight, TICK);
    expect(lasts(fight, h, 3)).toBe(0);
    expect(of(run(fight, TICK), 'shrug')).toEqual([{ k: 'shrug', id: foe.id, s: 'veil' }]);
  });
  it('two sources that never stop do not hide anyone all the time', () => {
    for (const boss of [false, true]) {
      const { fight, foe, h } = duel({ classes: ['assassin'] });
      foe.boss = boss;
      let away = 0;
      for (let i = 0; i < 60 / TICK; i++) {
        if (i % 45 === 0) hide(fight, h, 1);
        if (i % 90 === 0) hide(fight, h, 3);
        run(fight, TICK);
        if (unseen(h)) away += TICK;
      }
      expect(away / 60).toBeLessThan(0.35);
    }
  });
  it('a second source makes it last longer or its ambush stronger, never shorter or weaker', () => {
    const { fight, foe, h } = duel({ classes: ['assassin'] });
    foe.dead = true;
    run(fight, TICK);
    hide(fight, h, 3, 0.6);
    const { until: end } = h.statuses.get('veil');
    const { at } = h.lastSeen;
    run(fight, 0.5);
    hide(fight, h, 1);
    expect(h.statuses.get('veil')).toMatchObject({ until: end, value: 0.6 });
    hide(fight, h, 1, 0.9);
    expect(h.statuses.get('veil')).toMatchObject({ until: end, value: 0.9 });
    hide(fight, h, 4);
    expect(h.statuses.get('veil')).toMatchObject({ until: fight.now + 4, value: 0.9 });
    expect(h.lastSeen.at).toBe(at);
  });
});

describe('Smoke veil', () => {
  it('lasts 3 s at level 1 and 4 s at level 10, and its ambush grows', () => {
    const veil = (n) => skillAt('smokeVeil', n).aid[0].grant[0];
    expect(veil(1)).toMatchObject({ id: 'veil', time: 3, value: 0.5 });
    expect(veil(10).time).toBeCloseTo(4, 1);
    expect(veil(10).value).toBeCloseTo(0.68);
  });
  it('hides the assassin and blinds those near without giving them away', () => {
    const { fight, foe, h } = duel({ party: [['assassin', { skills: { smokeVeil: 5 } }]] });
    cast(fight, h, 'smokeVeil');
    run(fight, 0.2);
    expect(foe.statuses.has('blinded')).toBe(true);
    expect([...h.statuses.keys()]).toEqual(['veil', 'swift', 'keen', 'knifeDance']);
    fight.reveal(h);
    expect([...h.statuses.keys()]).toEqual(['swift', 'keen', 'knifeDance']);
  });
  it('whole fights end with it, on every kind of floor', () => {
    for (const floorId of [3, 25, 62, FLOORS.length]) {
      const fight = new Fight({ floorId, difficultyId: 'normal', heroes: [hero(0, 'assassin', { level: Math.min(100, floorId + 5), skills: { smokeVeil: 10 } })], seed: floorId });
      const [h] = fight.heroes;
      for (let t = 0; t < 60 && !fight.result; t += 0.5) {
        run(fight, 0.5);
        Object.assign(h, { hp: h.stats.hp });
        if (t % 5 === 0) cast(fight, h, 'smokeVeil');
        else if (!unseen(h)) cast(fight, h, basicOf(h), fight.nearestFoe(h.x, h.z) ?? undefined);
        for (const f of fight.foes) expect(Number.isFinite(f.x + f.z + f.yaw)).toBe(true);
      }
      expect(Object.keys(ENEMIES)).toContain(fight.foes[0]?.enemyId ?? fight.floor.boss);
    }
  });
});
