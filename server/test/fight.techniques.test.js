import { onPerfect, onSongStart } from '../src/game/techniques.js';
import { describe, expect, it } from 'vitest';
import { SKILLS, SUPERIOR, isActive, jobSkills, pointsLeft, skillAt, skillOf, skillWords, spendPoints } from '@ascension/shared';
import { duel, evenDice, of, press, run } from './support/arena.js';
import { buildOf } from '../src/services/characters.js';

function practice(job, talents, count = 1) {
  const { classId } = SUPERIOR[job];
  const skills = Object.fromEntries(talents.map(id => [id, SKILLS[id].max]));
  const { fight, h, foe } = duel({
    party: [[classId, { job, jobLevel: 70, level: 100, skills, stats: { hp: 10000, atk: 1000, matk: 1000, mana: 100 } }]],
    dice: evenDice, foes: count,
  });
  for (const f of fight.foes) Object.assign(f, { armor: 0, evasion: 0 });
  const state = (id, target = foe) => fight.give(target, id, { h, until: fight.now + 8, value: .1 });
  function hit(id, targets = [foe], flags = {}) {
    const skill = skillOf(h, id, 1);
    const job = { h, skill, struck: new Map(), judged: new Map(), splashed: new Set(), run: fight.nextId++, ...flags };
    const before = foe.hp;
    fight.strike(h, targets, job);
    return before - foe.hp;
  }
  return { fight, h, foe, state, hit };
}

describe('trained skills without hotkeys', () => {
  it('keeps every rank, point and unaffected key on an old Ranger and saved key sets', () => {
    const original = {
      classId: 'archer', level: 100, job: 'ranger', jobLevel: 70,
      skills: { quickArrow: 1, twinShot: 1, windstep: 1, viperShot: 10, siltShot: 5, adderNest: 1, tailTrack: 3 },
      slots: ['twinShot', 'viperShot', 'windstep', 'siltShot'], keySets: [{ slots: ['tailTrack', 'adderNest'] }],
    };
    const hero = buildOf(original);
    expect(hero.skills).toEqual(original.skills);
    expect(hero.slots).toEqual(['twinShot', null, 'windstep']);
    expect(hero.keySets[0].slots).toEqual([null, 'adderNest']);
    expect(pointsLeft(hero)).toEqual(pointsLeft(original));
    expect(skillWords('viperShot', 10)).toContain('28%');
  });

  it('auto builds include signature abilities, preserve eight usable keys and never bind a passive', () => {
    for (const { id, classId, path } of Object.values(SUPERIOR)) {
      const kit = spendPoints({ classId, level: 100, job: id, jobLevel: 70 }, path);
      expect(new Set(kit.slots).size).toBe(8);
      expect(kit.slots.every(isActive)).toBe(true);
      const count = jobSkills(id).filter(key => SKILLS[key].kind === 'passive').length;
      expect(count).toBeGreaterThanOrEqual(7);
      if (id === 'wellkeeper') expect(kit.slots).toContain('callBack');
      if (id === 'warsinger') {
        expect(kit.slots).toContain('hearthsong');
        expect(kit.slots.filter(key => SKILLS[key].kind === 'song')).toHaveLength(2);
      }
      if (id === 'duskwalker') expect(kit.slots).toContain('smokeVeil');
    }
  });

  it('a miss cannot prime a passive and a piercing Quick arrow counts once', () => {
    const { fight, h, foe, hit } = practice('sharpshooter', ['quickArrow', 'viperShot', 'hailLine'], 3);
    h.ready.longDraw = 30;
    foe.evasion = .25;
    fight.accuracy = { chance: () => true };
    h.attrs = { dex: 0 };
    hit('quickArrow');
    expect(h.arrowCount).toBeFalsy();
    expect(foe.statuses.has('poison')).toBe(false);
    foe.evasion = 0;
    hit('quickArrow', fight.foes);
    expect(h.arrowCount).toBe(1);
    expect(fight.foes.filter(f => f.statuses.has('poison'))).toHaveLength(1);
    expect(foe.statuses.get('poison').dps).toBeCloseTo(280);
    for (let i = 0; i < 5; i++) hit('quickArrow', fight.foes);
    expect(h.ready.longDraw).toBe(29);
    fight.strip(foe, 'poison');
    hit('quickArrow');
    expect(foe.statuses.has('poison')).toBe(false);
    fight.now += 5;
    hit('quickArrow');
    expect(foe.statuses.has('poison')).toBe(true);
    press(fight, h, 'cast', fight.now, { skill: 'viperShot' });
    expect(of(run(fight, .1), 'deny')[0]?.why).toBe('locked');
  });

  it('Sharpshooter rewards distance independently of Clear shot and returns mana only once per draw', () => {
    const { fight, h, hit } = practice('sharpshooter', ['whistleBolt', 'stillBreath'], 3);
    h.z = -8;
    const near = hit('quickArrow');
    h.z = -9;
    expect(hit('quickArrow') / near).toBeCloseTo(1.1);
    h.mana = 0;
    hit('horizonShot', fight.foes);
    expect(h.mana).toBe(5);
  });

  it('Ranger traps benefit from poison, rooted prey can be blinded and only a perfect dodge grants speed', () => {
    const { fight, h, foe, hit, state } = practice('ranger', ['siltShot', 'foxFire', 'tailTrack']);
    const plain = hit('thornSnare');
    state('poison');
    expect(hit('thornSnare') / plain).toBeCloseTo(1.25);
    state('rooted');
    hit('quickArrow');
    expect(foe.statuses.has('blinded')).toBe(true);
    fight.reward(h, 'dodge', false);
    expect(h.statuses.has('swift')).toBe(false);
    fight.reward(h, 'dodge', true);
    expect(fight.value(h, 'swift')).toBeCloseTo(.2);
  });

  it('Holdfast rewards a parry with protection and earlier defenses, then gains Break while shielded', () => {
    const { h, foe, fight, hit } = practice('holdfast', ['shieldRush', 'brace', 'thickSkin']);
    h.ready.ironResolve = 15;
    hit('strike');
    const before = foe.poise;
    fight.reward(h, 'parry', true);
    expect(h.shield).toBe(200);
    expect(h.ready.ironResolve).toBe(13);
    hit('strike');
    expect(foe.poise - before).toBeCloseTo(before * 1.3, 1);
  });

  it('Reaver rewards low HP and recovers from bleeding foes at most once per interval', () => {
    const { h, hit, state } = practice('reaver', ['barbedEdge', 'redWind']);
    const base = hit('strike');
    h.hp = 3500;
    expect(hit('strike') / base).toBeCloseTo(1.125);
    state('bleed');
    hit('rend');
    hit('rend');
    expect(h.hp).toBe(3750);
  });

  it('Plaguewright prolongs poison and recovers mana on ignition, with no chance of a poison loop', () => {
    const { fight, h, foe, hit } = practice('plaguewright', ['greenFlood', 'smellingSalts']);
    fight.grant(foe, { id: 'poison', time: 4, power: .2 }, h);
    expect(foe.statuses.get('poison').until - fight.now).toBeCloseTo(5.5);
    h.mana = 0;
    hit('wick');
    expect(h.mana).toBe(5);
    expect(skillAt('antitoxin').aid[0].cleanse).toBe(true);
  });

  it('Duskwalker gets stronger ambushes and conditional mobility recovery', () => {
    const { h, foe, hit, state } = practice('duskwalker', ['mirrorFangs', 'hunterMoon', 'opening']);
    const plain = practice('duskwalker', []);
    const n = plain.hit('twinFangs', [plain.foe], { ambush: .25 });
    h.ready.shadowstep = 18;
    foe.yaw = 0;
    expect(hit('twinFangs', [foe], { ambush: .25 }) / n).toBeCloseTo(1.12);
    expect(h.ready.shadowstep).toBe(17);
    h.ready.smokeVeil = 20;
    state('bleed');
    hit('nightParade');
    expect(h.ready.smokeVeil).toBe(18.5);
  });

  it('Stormcaller rewards a real reaction and a landed cast, not merely starting one', () => {
    const { h, foe, hit, state, fight } = practice('stormcaller', ['ionPulse', 'tailwind', 'kindling']);
    state('wet');
    const plain = practice('stormcaller', []);
    plain.state('wet');
    plain.hit('fork');
    hit('fork');
    expect(foe.poise / plain.foe.poise).toBeCloseTo(1.35);
    expect(fight.value(h, 'swift')).toBeCloseTo(.175);
    state('burn');
    h.mana = 0;
    hit('fireball');
    expect(h.mana).toBe(2.5);
  });

  it('Winterwright gets ice Break against wet foes and defensive cooldown recovery on perfect dodges', () => {
    const { fight, h, foe, hit, state } = practice('winterwright', ['iceAnvil', 'polarStar']);
    const plain = practice('winterwright', []);
    state('wet');
    plain.state('wet');
    hit('icelance');
    plain.hit('icelance');
    expect(foe.poise / plain.foe.poise).toBeCloseTo(1.35);
    h.ready.frostNova = 18;
    fight.reward(h, 'dodge', true);
    expect(h.ready.frostNova).toBe(16.25);
  });

  it('Wellkeeper rewards direct rescue and real cleansing, without boosting area heals', () => {
    const { h, fight, hit, state } = practice('wellkeeper', ['morningMist', 'clearPool', 'gentleHands']);
    state('wet');
    h.mana = 0;
    hit('radiance');
    expect(h.mana).toBe(4);
    const heal = { power: .3 };
    h.hp = 100;
    fight.aid(h, { who: 'allies', heal }, [h]);
    const area = h.hp - 100;
    h.hp = 100;
    fight.aid(h, { who: 'ally', heal, cleanse: true }, [h]);
    expect(h.hp - 100).toBeCloseTo(area * 1.15);
    expect(h.shield).toBe(0);
    state('slow', h);
    fight.aid(h, { who: 'ally', cleanse: true }, [h]);
    expect(h.shield).toBe(300);
  });

  it('Dawnhammer alternates close light attacks and blunt strikes on cursed enemies', () => {
    const { h, foe, hit, state } = practice('dawnhammer', ['sunStance', 'sunWheel']);
    h.ready.noonfall = 10;
    hit('radiance');
    expect(h.ready.noonfall).toBe(8);
    const copy = practice('dawnhammer', []);
    state('cursed');
    copy.state('cursed');
    foe.poise = 0;
    copy.hit('mountainFall');
    hit('mountainFall');
    expect(foe.poise / copy.foe.poise).toBeCloseTo(1.3);
  });

  it('Warsinger needs a live song for the Break bonus and must change songs to recover mana', () => {
    const { h, fight, foe, hit } = practice('warsinger', ['drumRoll', 'upbeat', 'carryingVoice']);
    hit('chord');
    const plain = foe.poise;
    h.mana = 0;
    fight.sing(h, skillAt('quickstep'));
    fight.sing(h, skillAt('quickstep'));
    expect(fight.value(h, 'swift')).toBeCloseTo(.075);
    expect(h.mana).toBe(0);
    fight.sing(h, skillAt('hymnOfValor'));
    fight.sing(h, skillAt('quickstep'));
    expect(h.mana).toBe(5);
    hit('chord');
    expect((foe.poise - plain) / plain).toBeCloseTo(1.25);
  });

  it('Gravesinger exploits silence, and perfect defense shortens two cooldowns', () => {
    const { h, hit, fight, state } = practice('gravesinger', ['hush', 'requital']);
    const plain = hit('chord');
    state('silenced');
    expect(hit('chord') / plain).toBeCloseTo(1.125);
    h.ready.emptyChair = 15;
    h.ready.requiem = 12;
    fight.reward(h, 'parry', true);
    expect(h.ready.emptyChair).toBe(13);
    expect(h.ready.requiem).toBe(10);
  });
});

describe('promotion techniques', () => {
  it('migrates the former attack of every promotion without moving other keys or losing ranks', () => {
    const moves = ['armorPunch', 'webBolt', 'anchorDrop', 'blackLunge', 'thornStitch', 'inkCut', 'rainNeedle', 'meltwater', 'riverStone', 'palmSeal', 'brassBand', 'lowVespers', 'cryptFrost', 'tombSeal'];
    for (const id of moves) {
      const job = Object.keys(SUPERIOR).find(j => jobSkills(j).includes(id));
      const { classId, craft } = SUPERIOR[job];
      const old = { classId, job, level:100, jobLevel:70, skills:{ [id]:5, [craft]:1 }, slots:[id,craft], keySets:[{ slots:[id,craft] }] };
      const next = buildOf(old);
      expect(next.skills[id],id).toBe(5);
      expect(next.slots,id).toEqual([null,craft]);
      expect(next.keySets[0].slots,id).toEqual([null,craft]);
      expect(pointsLeft(next)).toEqual(pointsLeft(old));
    }
  });
  it('lets a Sharpshooter trade keys for distance bleeds, a falcon and a charged opener', () => {
    const { h, foe, fight, hit, state } = practice('sharpshooter', ['broadhead','armorPunch']);
    h.z = -3;
    hit('twinShot');
    expect(foe.statuses.has('bleed')).toBe(false);
    h.z = -9;
    hit('quickArrow');
    expect(foe.statuses.has('bleed')).toBe(true);
    state('falconPact',h);
    const first = hit('quickArrow');
    hit('quickArrow');
    expect(hit('quickArrow')).toBeGreaterThan(first);
    hit('pinningShot');
    expect(fight.value(foe,'sunder')).toBeCloseTo(.08);
  });
  it('works through traps and rewards switching magic elements', () => {
    const r = practice('ranger',['webBolt']);
    r.hit('thornSnare');
    expect(r.foe.statuses.has('rooted')).toBe(true);
    const m = practice('stormcaller',['rainNeedle']);
    m.hit('arcLightning');
    expect(m.foe.statuses.has('wet')).toBe(true);
    expect(m.fight.value(m.h,'stormCharge')).toBe(.25);
    const w = practice('winterwright',['meltwater']);
    w.state('wet');
    w.hit('icelance');
    expect(w.h.shield).toBeGreaterThan(0);
  });
  it('makes Venom, Reaver and the two curse promotions play differently', () => {
    const p = practice('plaguewright',['thornStitch']);
    p.state('poison');
    p.hit('venomBlade');
    expect(p.foe.statuses.has('bleed')).toBe(true);
    const r = practice('reaver',['blackLunge']);
    r.state('bleed');
    const healthy = r.hit('strike');
    r.foe.hp = r.foe.maxHp * .4;
    expect(r.hit('strike')).toBeGreaterThan(healthy);
    for (const [job,trait,effect] of [['lich','cryptFrost','slow'],['harbinger','tombSeal','weaken']]) {
      const n = practice(job,[trait]);
      n.state('cursed');
      n.hit('soulBolt');
      expect(n.foe.statuses.has(effect),job).toBe(true);
    }
  });
  it('rewards perfect defenses, switching songs and protecting wounded allies', () => {
    const a = practice('holdfast',['anchorDrop']);
    onPerfect(a.fight,a.h,'parry');
    expect(a.foe.statuses.has('weaken')).toBe(true);
    const d = practice('duskwalker',['inkCut']);
    onPerfect(d.fight,d.h,'dodge');
    expect(d.fight.value(d.h,'keen')).toBeCloseTo(.17);
    const b = practice('warsinger',['brassBand']);
    onSongStart(b.fight,b.h,false);
    expect(b.h.shield).toBeFalsy();
    onSongStart(b.fight,b.h,true);
    expect(b.h.shield).toBeGreaterThan(0);
    const g = practice('gravesinger',['lowVespers']);
    g.h.ready.lastVerse = 50;
    g.state('silenced');
    g.hit('chord');
    expect(g.h.ready.lastVerse).toBe(49);
    const c = practice('wellkeeper',['riverStone']);
    c.h.hp = 500;
    c.hit('radiance');
    expect(c.h.hp).toBeGreaterThan(500);
    const t = practice('dawnhammer',['palmSeal']);
    t.hit('mountainFall');
    expect(t.foe.statuses.has('silenced')).toBe(true);
  });
});
