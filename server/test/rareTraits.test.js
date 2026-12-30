import { expect, it } from 'vitest';
import { ENEMIES, RARE_TRAITS, Rng, VARIANT_HUNTS, propertyRate, rollRareTraits, skillAt } from '@ascension/shared';
import { Fight } from '../src/game/fight.js';
import { prepareRare, rareHitHero, tickRare } from '../src/game/rare.js';
import { duel, evenDice, hero, run } from './support/arena.js';

function rare(...ids) {
  const arena = duel({ classes:['archer','mage'], dice:evenDice });
  Object.assign(arena.foe, { hp:5000, maxHp:10000, armor:0, speed:3, atk:100 });
  prepareRare(arena.foe, ids);
  return arena;
}

it('rolls distinct traits by floor, with one healing source and one damage-type defense at most', () => {
  const rng = new Rng(53);
  const seen = new Set();
  for (let floor = 1; floor <= 99; floor++) for (let i = 0; i < 20; i++) {
    const ids = rollRareTraits(floor, rng);
    expect(new Set(ids).size).toBe(floor <= 30 ? 1 : floor <= 70 ? 2 : 3);
    expect(ids.includes('armored') && ids.includes('arcaneShield')).toBe(false);
    expect(ids.includes('vampiric') && ids.includes('regenerating')).toBe(false);
    for (const id of ids) seen.add(id);
  }
  expect(seen).toEqual(new Set(Object.keys(RARE_TRAITS)));
});

it('carries the same map roll through engagement and reconnect for the entire party, only on the leader', () => {
  const f = new Fight({ floorId:83, difficultyId:'normal', explore:true, day:20812, seed:19,
    heroes:[hero(0, 'warrior', { level:100 }), hero(1, 'mage', { level:100 })] });
  run(f, 1.7);
  const pack = f.atlas.packs.find(p => p.rare);
  const preview = f.view('h0').encounters.flatMap(e => e.markers).find(m => m.id === 'pack' + pack.lane);
  expect(preview.traits).toHaveLength(3);
  f.jump(f.heroes[0], pack.x, pack.z);
  run(f, .1);
  const members = f.foes.filter(u => u.home === pack);
  expect(members.filter(u => u.def.traits)).toHaveLength(1);
  expect(ENEMIES[pack.enemyId].traits).toBeUndefined();
  for (const h of f.heroes) {
    const unit = f.view(h.characterId).units.find(u => u.id === pack.foeId);
    expect(unit.traits).toEqual(preview.traits);
  }
});

it.each(Object.keys(VARIANT_HUNTS))('gives the named variant on floor %s its own traits and name', floor => {
  const { fight } = duel({floorId:Number(floor)});
  fight.discovery = { kind:'variant', pending:true, accepted:true };
  fight.spawnDiscovery({x:0,z:0});
  const marker = fight.discoveryView.markers[0];
  const unit = fight.view('h0').units.find(u => u.id === marker.target);
  expect(unit.rareName).toBe(VARIANT_HUNTS[floor].name);
  expect(unit.traits).toHaveLength(floor <= 30 ? 1 : floor <= 70 ? 2 : 3);
  expect(marker.traits).toEqual(unit.traits);
});

it('combines the natural matchup with the element and physical defense without making a monster immune', () => {
  const {fight, foe, h} = rare('flameborn', 'frostbound', 'armored');
  const natural = ENEMIES[foe.enemyId];
  for (const e of ['fire', 'ice']) {
    const rate = Math.round(propertyRate(natural, e) * .6);
    expect(rate).toBeGreaterThan(0);
    expect(propertyRate(foe.def, e)).toBe(rate);
    expect(fight.wound(foe, h, 100, {s:'quickArrow', e})).toBe(Math.round(rate * .7));
    expect(fight.wound(foe, h, 100, {s:'fireball', e})).toBe(rate);
  }
  expect(fight.wound(foe, h, 100, {final:true, e:'fire'})).toBe(100);
});

it('protects against magic and its echoes without reducing physical arrows', () => {
  const {fight, foe, h} = rare('arcaneShield');
  expect(fight.wound(foe,h,100,{s:'quickArrow'})).toBe(100);
  expect(fight.wound(foe,h,100,{s:'fireball', echo:true})).toBe(70);
});

it('slows direct attackers separately, never on periodic ticks or every shot in a volley', () => {
  const {fight, foe, h} = rare('frostbound');
  const other = fight.heroes[1];
  fight.wound(foe, h, 100, {dot:'bleed'});
  expect(h.statuses.has('slow')).toBe(false);
  const shoot = who => fight.hit(who, foe, 1, skillAt('quickArrow',1));
  shoot(h);
  expect(h.statuses.get('slow').value).toBe(.2);
  fight.strip(h,'slow');
  shoot(h);
  shoot(other);
  expect(h.statuses.has('slow')).toBe(false);
  expect(other.statuses.has('slow')).toBe(true);
  fight.now += 5;
  shoot(h);
  expect(h.statuses.has('slow')).toBe(true);
});

it('requires actual HP loss to burn and drain, and caps healing per blow and per monster', () => {
  const {fight, foe, h} = rare('flameborn', 'vampiric');
  const before = h.hp;
  h.shield = 200;
  h.mercyUntil = 0;
  fight.hurt(h, 1, foe, fight.now);
  expect(h.hp).toBe(before);
  expect(foe.hp).toBe(5000);
  expect(h.statuses.has('burn')).toBe(false);
  h.shield = h.mercyUntil = 0;
  fight.hurt(h, 1, foe, fight.now);
  expect(h.statuses.get('burn').dps).toBeGreaterThan(0);
  expect(foe.hp).toBe(5000 + Math.round((before - h.hp) * .2));
  const start = foe.hp;
  rareHitHero(fight, foe, h, 9999);
  expect(foe.hp).toBe(start + 200);
  for (let i=0; i<20; i++) rareHitHero(fight, foe, h, 9999);
  expect(foe.hp).toBe(6500);
});

it('regenerates only during combat and stops at the shared healing cap', () => {
  const {fight, foe} = rare('regenerating');
  const tick = () => { fight.now += 1.01; tickRare(fight, foe); };
  for (const h of fight.heroes) h.online = false;
  tick();
  expect(foe.hp).toBe(5000);
  fight.heroes[0].online = true;
  tick();
  expect(foe.hp).toBe(5050);
  for (let i=0; i<45; i++) tick();
  expect(foe.hp).toBe(6500);
});

it('stacks Swift with one persistent Berserker trigger below 30% HP', () => {
  const {fight, foe} = rare('swift', 'berserker');
  expect(foe.speed).toBeCloseTo(3.6);
  expect(foe.tempo).toBe(1.15);
  foe.hp = 3000;
  tickRare(fight, foe);
  expect(foe.atk).toBe(100);
  foe.hp--;
  tickRare(fight, foe);
  tickRare(fight, foe);
  expect(foe.tempo).toBeCloseTo(1.38);
  expect(foe.atk).toBe(125);
  expect(fight.foeView(foe).berserk).toBe(true);
});
