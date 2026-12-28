import { describe, expect, it } from 'vitest';
import { SKILLS, TICK, healingPower, skillAt, skillOf } from '@ascension/shared';
import { cast, duel, evenDice, of, press, run } from './support/arena.js';

/** A party with room to heal: everyone at this share of 100,000 HP, attack 1000 and 77 INT. */
function wounded(party, share = 0.5, more = {}) {
  const d = duel({ party, dice: evenDice, ...more });
  for (const h of d.fight.heroes) {
    h.stats = { ...h.stats, hp: 100_000, atk: 1000, matk: 1000 };
    h.attrs = { ...h.attrs, int: 77 };
    h.stats.attrs = h.attrs;
    h.hp = 100_000 * share;
  }
  return d;
}
const healed = (h, share = 0.5) => h.hp - 100_000 * share;

describe('who gets help', () => {
  const party = [['cleric', { skills: { mend: 1 } }], 'warrior', 'mage'];
  it('aim chooses the closest hero under the pointer and a missed aim spends nothing', () => {
    const { fight, h } = wounded(party);
    const [, a, b] = fight.heroes;
    Object.assign(a, { x: 4, z: -2, hp: 40_000 });
    Object.assign(b, { x: 5.2, z: -2, hp: 90_000 });
    const target = (to) => {
      cast(fight, h, 'mend', to);
      return of(run(fight, 0.5), 'heal')[0]?.id;
    };
    expect(target({ x: 5.4, z: -2 })).toBe(b.id);
    expect(target({ x: 4.4, z: -2 })).toBe(a.id);
    expect(target({ x: 0, z: 5 })).toBeUndefined();
    expect(h.ready.mend).toBeUndefined();
    expect(h.mana).toBe(h.stats.mana);
    expect(target(h)).toBe(h.id);
  });
  it('help does not reach further than it says', () => {
    const { fight, h } = wounded([['cleric', { skills: { purify: 1 } }], 'warrior', 'mage']);
    const [, near, far] = fight.heroes;
    Object.assign(h, { x: -8, z: 0 });
    const { r } = skillAt('purify', 1).aid[0];
    Object.assign(near, { x: h.x + r - 0.1, z: 0 });
    Object.assign(far, { x: h.x + r + 0.1, z: 0 });
    cast(fight, h, 'purify', far);
    expect(of(run(fight, 0.4), 'deny')[0].why).toBe('target');
    cast(fight, h, 'purify', near);
    expect(of(run(fight, 0.4), 'heal').map((e) => e.id)).toEqual([near.id]);
  });
  it('`others` leaves out the hero who casts', () => {
    const { fight, h } = wounded([['warrior', { skills: { battleTrance: 10 } }], 'mage']);
    cast(fight, h, 'battleTrance', fight.heroes[1]);
    run(fight, 0.3);
    const might = fight.heroes.map((o) => o.statuses.get('might').value);
    expect(might[0]).toBeCloseTo(0.18 + 0.012 * 9);
    expect(might[1]).toBe(0.1);
  });
});

describe('healing', () => {
  it.each([
    [1, 0, 0, .5],
    [10, 0, 0, .41],
    [10, 100, .2, .2952],
  ])('can recast rank %i Mend at its displayed cooldown with %i DEX and %f gear reduction', (mend, dex, cooldown, seconds) => {
    const { fight, h } = wounded([['cleric', { skills: { mend } }], 'warrior', 'mage']);
    h.stats = { ...h.stats, speed: 100, attrs: { ...h.stats.attrs, dex }, cooldown };
    const [, a, b] = fight.heroes;
    const heal = (ally) => press(fight, h, 'cast', fight.now, { skill: 'mend', allyId: ally.id });
    const start = fight.now;
    heal(a);
    expect(h.ready.mend - start).toBeCloseTo(seconds, 3);
    expect(h.busyUntil - start).toBeLessThanOrEqual(seconds);
    run(fight, .1);
    const paid = h.mana;
    heal(b);
    expect(h.mana).toBe(paid);
    const events = run(fight, seconds - .1);
    expect(of(events, 'heal').map((e) => e.id)).toEqual([a.id]);
    expect(of(events, 'deny', { what: 'mend' })).toHaveLength(1);
    heal(b);
    expect(of(run(fight, .25), 'heal').map((e) => e.id)).toEqual([b.id]);
  });


  it('uses caster INT, heals half on self and heals more below 35% HP', () => {
    const s = skillAt('mend', 10).aid[0].heal;
    const heal = (who, share) => {
      const { fight, h } = wounded([['cleric', { skills: { mend: 10 } }], 'warrior'], share);
      const to = fight.heroes[who];
      fight.heroes[1 - who].hp = 100_000;
      Object.assign(fight.heroes[1], { x: 6 });
      cast(fight, h, 'mend', to);
      run(fight, 0.3);
      return healed(to, share);
    };
    const full = healingPower({ int: 77 }) * s.power;
    expect(heal(1, 0.5)).toBeCloseTo(full);
    expect(heal(0, 0.5)).toBeCloseTo(full * 0.5);
    expect(heal(1, 0.34)).toBeCloseTo(full * 1.5);
    expect(heal(1, 0.36)).toBeCloseTo(full);
  });
  it('says who healed and counts for them; passives strengthen it, also over time', () => {
    const { fight, h } = wounded([['cleric', { skills: { renewal: 1, gentleHands: 5 } }], 'warrior']);
    const friend = fight.heroes[1];
    Object.assign(friend, { x: 5 });
    cast(fight, h, 'renewal', friend);
    const heals = of(run(fight, 9), 'heal');
    const each = healingPower(h.attrs) * skillAt('renewal', 1).aid[0].grant[0].power * (1 + SKILLS.gentleHands.mods.healing * 5);
    expect(heals).toHaveLength(8);
    expect(heals[0]).toEqual({ k: 'heal', id: 2, n: Math.round(each), by: 1 });
    expect(healed(friend)).toBeCloseTo(each * 8, 3);
    expect(h.tally.healing).toBeCloseTo(healed(friend), 3);
  });
  it('rank 10 Renewal lasts longer on the chosen ally without spreading', () => {
    const { fight, h } = wounded([['cleric', { skills: { renewal: 10 } }], 'warrior', 'mage', 'bard']);
    const [, far, near, away] = fight.heroes;
    Object.assign(h, { x: 0, z: 0 });
    Object.assign(far, { x: 11, z: 0 });
    Object.assign(near, { x: 0, z: 5 });
    Object.assign(away, { x: -9, z: 0 });
    cast(fight, h, 'renewal', far);
    run(fight, 0.5);
    expect([h, far, near, away].map((o) => o.statuses.has('regen'))).toEqual([false, true, false, false]);
    expect(far.statuses.get('regen').until - fight.now).toBeCloseTo(15, 0);
  });
  it('potions and perfect answers heal the same whatever a healer has learned', () => {
    const { fight, h } = wounded([['cleric', { skills: { gentleHands: 5, overflowing: 5 } }]]);
    fight.input('h0', { t: 'potion', id: 'health' });
    const [e] = of(run(fight, TICK), 'heal');
    expect(e.by).toBeUndefined();
    expect(h.shield).toBe(0);
  });
  it('overflowing: a share of what is too much becomes a shield, up to a fifth of maximum HP', () => {
    const { fight, h } = wounded([['cleric', { skills: { overflowing: 5 } }], 'warrior'], 1);
    const friend = fight.heroes[1];
    const kept = SKILLS.overflowing.mods.overheal * 5;
    fight.heal(friend, 10_000, h);
    expect(friend.shield).toBeCloseTo(10_000 * kept);
    expect(friend.shieldUntil).toBeCloseTo(fight.now + 8);
    friend.hp -= 5000;
    fight.heal(friend, 10_000, h);
    expect(friend.hp).toBe(100_000);
    expect(friend.shield).toBeCloseTo(15_000 * kept);
    fight.heal(friend, 1e6, h);
    expect(friend.shield).toBeCloseTo(20_000);
    friend.shield = 30_000;
    fight.heal(friend, 1e6, h);
    expect(friend.shield).toBe(30_000);
  });
  it('tells how long a shield lasts: when it comes, when it lasts clearly longer, and to who joins later', () => {
    const { fight, h } = wounded([['cleric', { skills: { sanctuary: 1 } }], 'warrior']);
    cast(fight, h, 'sanctuary', h);
    const told = of(run(fight, 0.5), 'ward');
    expect(told.map((e) => e.id)).toEqual([1]);
    for (const e of told) expect(e.until).toBeCloseTo(fight.heroes[e.id - 1].shieldUntil, 2);
    expect(fight.view('h0').units[0].ward).toBeCloseTo(h.shieldUntil, 2);
    fight.shield(h, 10, 5.8);
    expect(of(run(fight, TICK), 'ward')).toEqual([]);
    fight.shield(h, 10, 9);
    expect(of(run(fight, TICK), 'ward')).toEqual([{ k: 'ward', id: 1, until: expect.closeTo(h.shieldUntil, 2) }]);
    run(fight, 12);
    expect(h.shield).toBe(0);
    expect(fight.view('h0').units[0].ward).toBe(0);
  });
  it('onHit: once per cast that hits something, for the ally who is hurt most', () => {
    const { fight, h } = wounded([['cleric', { skills: { smite: 10 } }], 'warrior', 'mage'], 0.5, { foes: 2 });
    const [, a, b] = fight.heroes;
    Object.assign(a, { x: 0.2, z: -0.4, hp: 60_000 });
    Object.assign(b, { x: 6, z: -2, hp: 30_000 });
    cast(fight, h, 'smite');
    const heals = of(run(fight, 0.4), 'heal');
    expect(heals.filter((e) => e.id !== 1)).toEqual([{ k: 'heal', id: b.id, n: 14, by: 1 }]);
    for (const f of fight.foes) f.x = 11;
    cast(fight, h, 'smite');
    expect(of(run(fight, 0.4), 'heal')).toEqual([]);
  });
  it('everyHit: with every wave, whether it hits or not', () => {
    const { fight, h } = wounded([['bard', { skills: { requiem: 10 } }], 'warrior']);
    fight.foes.splice(0);
    fight.spawn(fight.floor.minions[0], 11, 11);
    cast(fight, h, 'requiem');
    const { hits, every } = h.casting.job.skill;
    const heals = of(run(fight, h.casting.hit - fight.now + (hits - 1) * every + .1), 'heal', { id: 2 });
    expect(heals.map((e) => e.n)).toEqual([24, 24, 24, 24, 24]);
  });
});

describe('other help', () => {
  it('cleanse takes away what harms and nothing else', () => {
    const { fight, foe, h } = wounded([['cleric', { skills: { purify: 1 } }], 'warrior']);
    const friend = fight.heroes[1];
    for (const o of [h, friend]) {
      fight.inflict(o, { id: 'poison', time: 30, power: 0.06 }, foe);
      fight.inflict(o, { id: 'slow', time: 30, value: 0.3 }, foe);
      fight.give(o, 'might', { until: fight.now + 30, value: 0.1 });
    }
    cast(fight, h, 'purify', friend);
    const events = run(fight, 0.3);
    expect(fight.heroes.map((o) => [...o.statuses.keys()])).toEqual([['poison', 'slow', 'might'], ['might']]);
    expect(of(events, 'st', { until: 0 }).map((e) => [e.id, e.s])).toEqual([[2, 'poison'], [2, 'slow']]);
  });
  it('shields: attack x power, a share of the receiver’s or the giver’s HP, half for yourself', () => {
    const { fight, h } = wounded([['cleric', { skills: { sanctuary: 1 } }], 'warrior']);
    cast(fight, h, 'sanctuary', h);
    run(fight, 0.5);
    expect(fight.heroes[1].shield).toBe(0);
    cast(fight, h, 'sanctuary', fight.heroes[1]);
    run(fight, 0.3);
    const shield = 1000 * skillOf(h, 'sanctuary', 1).aid[0].shield.power;
    expect(fight.heroes.map((o) => o.shield)).toEqual([shield / 2, shield]);
    const w = wounded([['warrior', { skills: { oathguard: 5 } }], 'mage']);
    w.fight.heroes[1].stats.hp = 50_000;
    cast(w.fight, w.h, 'oathguard', w.fight.heroes[1]);
    run(w.fight, 0.3);
    expect(w.fight.heroes.map((o) => o.shield)).toEqual([0, 8000]);
  });
  it('mana restores a share of the chosen hero’s maximum', () => {
    const { fight, h } = wounded([['cleric', { skills: { sanctuary: 10 } }], 'mage']);
    const friend = fight.heroes[1];
    friend.mana = 0;
    cast(fight, h, 'sanctuary', friend);
    run(fight, 0.2);
    expect(friend.mana / friend.stats.mana).toBeCloseTo(0.2, 1);
  });
  it('buffTime lengthens what is given to others, not to yourself', () => {
    const { fight, h } = wounded([['cleric', { skills: { blessing: 1, sanctuary: 1, lastingLight: 5 } }], 'warrior']);
    const remaining = (o, id) => {
      cast(fight, h, id, o);
      run(fight, 0.2);
      return (id === 'blessing' ? o.statuses.get('might').until : o.shieldUntil) - fight.now;
    };
    const left = fight.heroes.map((o) => remaining(o, 'blessing'));
    expect(left[0]).toBeCloseTo(12, 0);
    expect(left[1] / left[0]).toBeCloseTo(1.3, 1);
    const shields = fight.heroes.map((o) => remaining(o, 'sanctuary'));
    expect(shields[1] - shields[0]).toBeCloseTo(6 * 0.3);
  });
  it('Call back revives and heals only the aimed hero at every milestone', () => {
    const party = (level) => [['cleric', { skills: { callBack: level } }], 'warrior', 'mage', 'bard'];
    for (const [level, back, mercy] of [[1, [3], 1.5], [5, [3], 4], [10, [3], 4]]) {
      const { fight, h } = wounded(party(level));
      const [, ...others] = fight.heroes;
      others.forEach((o, i) => {
        Object.assign(o, { x: i * 4, z: 2 });
        fight.fall(o);
      });
      fight.heroes[3].gone = level === 1;
      cast(fight, h, 'callBack', { x: 4.5, z: 2 });
      const events = run(fight, h.casting.hit - fight.now + .1);
      const up = of(events, 'up').map((e) => e.id);
      expect(up.sort()).toEqual(back);
      const o = fight.heroes[2];
      expect(o.mercyUntil - of(events, 'cast')[0].hit).toBeCloseTo(mercy, 1);
      const { heal } = skillAt('callBack', level).aid[1];
      expect(o.hp).toBeCloseTo(100_000 * skillAt('callBack', level).aid[0].raise.hp + healingPower(h.attrs) * heal.power, 3);
    }
  });
});

describe('fields', () => {
  it('strike every `every` seconds from landing to end: attack x power per second in all', () => {
    const { fight, foe, h } = duel({ party: [['mage', { skills: { cinderfield: 1 } }]], dice: evenDice });
    h.stats = { ...h.stats, matk: 1000 };
    const s = skillAt('cinderfield', 1);
    cast(fight, h, 'cinderfield');
    const events = run(fight, s.time + 1.5);
    const [field] = of(events, 'field');
    expect(field).toMatchObject({ by: 1, s: 'cinderfield', l: 1, x: 0, z: 0, r: 3 });
    expect(field.until - field.born).toBeCloseTo(6, 2);
    expect(of(events, 'dmg', { s: 'cinderfield' }).map((e) => e.n)).toEqual(Array(12).fill(Math.round(1000 * 1.5 * s.power * 0.5)));
    expect(foe.poise).toBeCloseTo(s.poise * s.time, 0);
    expect(of(events, 'fieldEnd')).toEqual([]);
    expect(fight.fields).toEqual([]);
  });
  it('keep their status on enemies who stay inside, and it runs out for those who leave', () => {
    const { fight, h } = duel({ party: [['mage', { skills: { blizzard: 1 } }]], foes: 2 });
    const [stays, leaves] = fight.foes;
    cast(fight, h, 'blizzard');
    run(fight, 2);
    leaves.x = 11;
    run(fight, 2);
    expect([stays, leaves].map((f) => f.statuses.has('slow'))).toEqual([true, false]);
  });
  it('help heroes inside, and only them', () => {
    const { fight, h } = duel({ party: [['mage', { skills: { blizzard: 10 } }], 'warrior'] });
    const [, away] = fight.heroes;
    away.x = 11;
    cast(fight, h, 'blizzard');
    run(fight, h.casting.hit - fight.now + 1);
    expect(fight.heroes.map((o) => o.statuses.get('guard')?.value)).toEqual([0.15, undefined]);
    h.x = -11;
    run(fight, 1.3);
    expect(h.statuses.has('guard')).toBe(false);
  });
  it('a hero can have several; they end early when the hero leaves the fight, not when they fall', () => {
    const { fight, h } = duel({ party: [['assassin', { skills: { venomCloud: 1 } }], 'warrior'] });
    cast(fight, h, 'venomCloud');
    run(fight, 0.5);
    cast(fight, h, 'venomCloud', { x: 3, z: 3 });
    run(fight, 0.5);
    expect(fight.fields).toHaveLength(2);
    fight.fall(h);
    run(fight, 0.1);
    expect(fight.fields).toHaveLength(2);
    const ids = fight.fields.map((f) => f.id);
    fight.forfeit('h0');
    expect(of(run(fight, TICK), 'fieldEnd').map((e) => e.id)).toEqual(ids);
    expect(fight.fields).toEqual([]);
  });
});

describe('songs', () => {
  const bard = (skills, ...others) => duel({ party: [['bard', { level: 60, skills }], ...others], dice: evenDice });
  const might = (o) => o.statuses.get('might')?.value;
  const valor = (level) => skillAt('hymnOfValor', level).aid[0].grant[0].value;

  it('follow the bard: whoever hears one has it without end, whoever walks away keeps it until it fades', () => {
    const { fight, h } = bard({ hymnOfValor: 1 }, 'warrior');
    const [, friend] = fight.heroes;
    cast(fight, h, 'hymnOfValor');
    const events = run(fight, 2);
    expect(of(events, 'song')).toEqual([{ k: 'song', by: 1, s: 'hymnOfValor', l: 1, r: 9, born: expect.any(Number), until: expect.any(Number) }]);
    expect(of(events, 'st')).toEqual([1, 2].map((id) => ({ k: 'st', id, s: 'might', until: null, v: valor(1) })));
    Object.assign(friend, { x: 0, z: 9 });
    Object.assign(h, { x: 0, z: -2 });
    const [fading, ...more] = of(run(fight, 0.6), 'st');
    expect(more).toEqual([]);
    expect(fading).toMatchObject({ id: 2, s: 'might', v: valor(1) });
    expect(fading.until - fight.now).toBeLessThan(1.4);
    run(fight, 1.4);
    expect([might(h), might(friend)]).toEqual([valor(1), undefined]);
    h.z = 3;
    expect(of(run(fight, 0.5), 'st')).toEqual([{ k: 'st', id: 2, s: 'might', until: null, v: valor(1) }]);
  });

  it('end after their time, and carry further with Carrying voice', () => {
    const { fight, h } = bard({ hymnOfValor: 1, carryingVoice: 5 }, 'warrior');
    Object.assign(fight.heroes[1], { x: 0, z: 10.9 });
    cast(fight, h, 'hymnOfValor');
    const first = run(fight, 1);
    expect(of(first, 'song')[0].r).toBe(13);
    expect(might(fight.heroes[1])).toBe(valor(1));
    const later = run(fight, 19.5);
    expect(of(later, 'songEnd')).toEqual([{ k: 'songEnd', by: 1, s: 'hymnOfValor' }]);
    expect(fight.songs).toEqual([]);
    expect(of(later, 'st').every((e) => e.until > 0)).toBe(true);
    run(fight, 1.8);
    expect(fight.heroes.map(might)).toEqual([undefined, undefined]);
  });

  it('Encore: the old song sounds 5 s longer; a third one ends the first', () => {
    const { fight, h } = bard({ hymnOfValor: 1, quickstep: 1, hearthsong: 1 });
    cast(fight, h, 'hymnOfValor');
    run(fight, 1);
    cast(fight, h, 'quickstep');
    const t = fight.now;
    const events = run(fight, 1);
    const [old, fresh] = of(events, 'song');
    expect([old.s, fresh.s]).toEqual(['hymnOfValor', 'quickstep']);
    expect(old.until - t).toBeCloseTo(5, 0);
    expect(fresh.until - t).toBeCloseTo(20, 0);
    expect([...h.statuses.keys()]).toEqual(['might', 'tuningCall', 'swift']);
    cast(fight, h, 'hearthsong');
    expect(of(run(fight, 0.5), 'songEnd').map((e) => e.s)).toEqual(['hymnOfValor']);
    expect(fight.songs.map((s) => s.skill.id)).toEqual(['quickstep', 'hearthsong']);
    run(fight, 5);
    expect(fight.songs.map((s) => s.skill.id)).toEqual(['hearthsong']);
  });

  it('starting the same song again only renews it, and calls it back from fading', () => {
    const { fight, h } = bard({ hymnOfValor: 1, quickstep: 1 });
    cast(fight, h, 'hymnOfValor');
    run(fight, 1);
    cast(fight, h, 'quickstep');
    run(fight, 1);
    cast(fight, h, 'hymnOfValor');
    const events = run(fight, 0.5);
    expect(of(events, 'songEnd')).toEqual([]);
    expect(of(events, 'st')).toEqual([]);
    expect(fight.songs.map((s) => [s.skill.id, s.fading])).toEqual([['hymnOfValor', false], ['quickstep', true]]);
  });

  it('end when the bard falls or leaves', () => {
    for (const end of [(f, h) => f.fall(h), (f) => f.forfeit('h0')]) {
      const { fight, h } = bard({ hymnOfValor: 1 }, 'warrior');
      cast(fight, h, 'hymnOfValor');
      run(fight, 1);
      end(fight, h);
      const events = run(fight, TICK);
      expect(of(events, 'songEnd')).toHaveLength(1);
      expect(of(events, 'st', { id: 2 })[0].until).toBeGreaterThan(fight.now);
      expect(fight.songs).toEqual([]);
    }
  });

  it('a dirge works on enemies in reach', () => {
    const { fight, h } = duel({ party: [['bard', { skills: { dirgeOfDoubt: 5 } }]], foes: 2 });
    fight.foes[1].x = 11;
    cast(fight, h, 'dirgeOfDoubt');
    run(fight, 1);
    expect(fight.foes.map((f) => [...f.statuses.keys()])).toEqual([['weaken', 'sunder'], []]);
    expect(fight.foes[0].statuses.get('weaken').value).toBeCloseTo(skillAt('dirgeOfDoubt', 5).to[0].value);
  });

  it('On the beat: for 6 s after a perfect answer songs are stronger, without a gap afterwards', () => {
    const { fight, h } = bard({ hymnOfValor: 1, onTheBeat: 5 }, 'warrior');
    cast(fight, h, 'hymnOfValor');
    run(fight, 1);
    fight.reward(h, 'dodge', true);
    run(fight, 0.6);
    const loud = valor(1) * (1 + SKILLS.onTheBeat.mods.beat * 5);
    expect(fight.heroes.map(might)).toEqual([loud, loud].map((x) => expect.closeTo(x)));
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
      run(fight, TICK);
      seen.add(might(fight.heroes[1])?.toFixed(3));
    }
    expect([...seen]).toEqual([loud.toFixed(3), valor(1).toFixed(3)]);
  });

  it('something stronger wins over a song for as long as it lasts, then the song is heard again', () => {
    const { fight, h } = bard({ hymnOfValor: 1 });
    cast(fight, h, 'hymnOfValor');
    run(fight, 1);
    fight.give(h, 'might', { until: fight.now + 2, value: 0.3 });
    run(fight, 1);
    expect(might(h)).toBe(0.3);
    run(fight, 1.6);
    expect(might(h)).toBe(valor(1));
  });

  it('Crescendo: everyone in reach keeps the running song, it ends, and all songs are ready', () => {
    const { fight, h } = bard({ hymnOfValor: 5, quickstep: 1, crescendo: 1 }, 'warrior', 'mage');
    Object.assign(fight.heroes[2], { x: 0, z: 11 });
    cast(fight, h, 'hymnOfValor');
    run(fight, 1);
    h.ready = { hymnOfValor: fight.now + 2, quickstep: fight.now + 1.5 };
    Object.assign(h, { mana: 99, busyUntil: 0 });
    press(fight, h, 'cast', fight.now, { skill: 'crescendo', allyId: 2 });
    const events = run(fight, 0.4);
    expect(of(events, 'songEnd')).toHaveLength(1);
    expect(Object.keys(of(events, 'ready')[0].ready)).toEqual(['hymnOfValor', 'quickstep']);
    expect(h.ready.quickstep).toBeLessThanOrEqual(fight.now);
    const kept = fight.heroes.map((o) => (o.statuses.get('might')?.until ?? 0) - of(events, 'cast')[0].hit);
    expect(kept[0]).toBeCloseTo(10, 1);
    expect(kept[1]).toBeCloseTo(10, 1);
    expect(kept[2]).toBeLessThan(0);
    expect(of(events, 'st', { id: 2 }).map((e) => [e.s, e.until > fight.now + 9])).toEqual([['might', true], ['keen', true]]);
    expect(fight.heroes.map((o) => o.shield > 0)).toEqual([false, true, false]);
    run(fight, 9);
    expect(might(h)).toBeCloseTo(valor(5));
    run(fight, 1.2);
    expect(might(h)).toBeUndefined();
  });
});

describe('direct support rules', () => {
  it('requires a target while in a party, accepts Self, and defaults to self when alone', () => {
    for (const party of [['cleric', 'mage'], ['cleric']]) {
      const { fight, h } = wounded(party);
      const mana = h.mana;
      press(fight, h, 'cast', fight.now, { skill: 'mend' });
      if (party.length > 1) {
        expect(of(fight.events, 'deny')[0].why).toBe('target');
        expect(h.mana).toBe(mana);
        expect(h.ready.mend).toBeUndefined();
        press(fight, h, 'cast', fight.now, { skill: 'mend', allyId: h.id });
      }
      expect(of(run(fight, .4), 'heal').map(e => e.id)).toEqual([h.id]);
    }
  });

  it('ignores ATK, M.ATK, other attributes and recipient HP for both Mend and its regeneration', () => {
    function measure(int, gear, hp) {
      const { fight, h } = wounded([['cleric', { skills: { mend: 5 } }], 'mage']);
      h.attrs = { int, str: gear, dex: gear };
      Object.assign(h.stats, { atk: gear, matk: gear });
      const ally = fight.heroes[1];
      ally.stats.hp = hp;
      ally.hp = hp / 2;
      cast(fight, h, 'mend', ally);
      run(fight, .4);
      return [ally.hp - hp / 2, ally.statuses.get('regen').dps];
    }
    const base = measure(17, 1, 5000);
    const stronger = measure(37, 99, 9000);
    for (const [i, value] of measure(17, 99, 9000).entries()) {
      expect(value).toBeCloseTo(base[i]);
      expect(stronger[i]).toBeCloseTo(2 * base[i]);
    }
  });

  it('keeps the enemy area, refuses an offline choice and never sends a buff to a bystander', () => {
    const { fight, h, foe } = wounded([['cleric', { skills: { blessing: 5 } }], 'warrior', 'mage']);
    const [, chosen, other] = fight.heroes;
    chosen.online = false;
    press(fight, h, 'cast', fight.now, { skill: 'blessing', allyId: chosen.id, tx: other.x, tz: other.z });
    expect(h.ready.blessing).toBeUndefined();
    chosen.online = true;
    cast(fight, h, 'blessing', chosen);
    run(fight, .4);
    expect(foe.statuses.has('frightened')).toBe(true);
    expect(chosen.statuses.get('might').value).toBeCloseTo(.116);
    expect(chosen.statuses.get('swift').value).toBeCloseTo(.08);
    expect(other.statuses.size).toBe(0);
    expect(h.statuses.size).toBe(0);
  });
});
