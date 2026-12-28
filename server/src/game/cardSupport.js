import { reviveReach, secondaryBonus } from '@ascension/shared';
import { ready, partyNear } from './cardActions.js';
import { dist } from './measure.js';

function crowdBonus(room, h) {
  return h.cards?.kingOfKings && partyNear(room, h, 8) >= 3 ? h.cards.kingOfKings : 0;
}

export function shieldGiven(room, from, to, skill) {
  const c = from.cards;
  if (!c) return 1;
  let bonus = (c.ladyUndine ?? 0) + crowdBonus(room, from);
  if (skill?.id === 'manaWard') bonus += c.gardenGnome ?? 0;
  if (to !== from) {
    if (to.hp < to.stats.hp / 2) bonus += c.smallTide ?? 0;
    if (c.crowdedNest && ready(from.cardState, 'nest', room.now, 10))
      room.shield(from, from.stats.hp * c.crowdedNest / 100, 4);
  }
  return 1 + bonus / 100;
}

export function healingFactor(room, to, from, { skill, song, direct, periodic } = {}) {
  const now = room.now, c = from?.cards, p = from?.cardState;
  const ratio = to.hp / to.stats.hp;
  let bonus = to.cards?.antlerOffering ?? 0;
  if (periodic) bonus += to.cards?.hotWaterBottle ?? 0;
  if (to.cardState?.echoHeal > now) bonus += to.cards?.echoSeed ?? 0;
  if (to.cardState?.fieldHeal > now) bonus += to.cards?.airBubble ?? 0;
  let songBonus = 0;
  for (const s of room.songs) {
    if (s.h.cards?.legion && dist(s.h, to) <= s.r) songBonus = Math.max(songBonus, s.h.cards.legion);
  }
  bonus += songBonus;
  if (direct && to.cards?.echoSeed) to.cardState.echoHeal = now + 3;
  if (!c) return 1 + bonus / 100;
  bonus += (c.antlerPriest ?? 0) + secondaryBonus(c, 'firstVoice') + crowdBonus(room, from);
  if (to === from && ratio < .4) bonus += c.vainDaffodil ?? 0;
  if (skill?.kind === 'field') bonus += c.kingRain ?? 0;
  if (song) {
    bonus += c.squeezebox ?? 0;
    if (song.skill.id === 'hearthsong') bonus += c.musicBox ?? 0;
  }
  if (periodic) {
    bonus += (c.gardener ?? 0) + (c.smilingShoal ?? 0);
    if (skill?.id === 'renewal') bonus += c.knittingNest ?? 0;
  }
  if (direct) {
    if (ratio < .4) bonus += c.kindLight ?? 0;
    if (dist(from, to) >= 6) bonus += c.beckoningHand ?? 0;
    if ((skill?.lent ?? skill?.id) === 'mend' && ratio < .5 && from !== to) bonus += c.insomniac ?? 0;
    if (p.song + 5 > now) { bonus += c.loneCello ?? 0; p.song = -Infinity; }
    if (p.lastSeal > now) { bonus += c.lastSeal ?? 0; p.lastSeal = 0; }
  }
  return 1 + bonus / 100;
}

export function healCards(room, to, from, n, excess, direct) {
  const c = from.cards;
  if (excess > 0 && c.abbessNil) {
    room.shield(to, excess * c.abbessNil / 100, 5, to.stats.hp * .08);
  }
  if (n <= 0) return;
  if (direct && c.nanny) room.shield(to, n * c.nanny / 100, 4);
  if (from === to || from.down || from.gone) return;
  if (c.leakyPail && to.hp < to.stats.hp * .3 && ready(from.cardState, 'pail', room.now, 10)) room.fillMana(from, c.leakyPail / 100);
  if (direct && c.firstVoice) room.heal(from, n * c.firstVoice / 100, from, true);
  if (c.trailMarker && dist(from, to) >= 8) {
    // An ally can receive this even with no cards of their own.
    to.cards ??= {};
    Object.assign(to.cardState, { trail: room.now + 3, trailSpeed: c.trailMarker });
  }
}

export function cardDefense(room, h) {
  const c = h.cards, p = h.cardState, now = room.now;
  if (!c) return h.stats.def;
  let bonus = 0;
  if (now - p.still >= 2) bonus += c.welcomeMat ?? 0;
  if (p.parry + 4 > now) bonus += c.golem ?? 0;
  if (p.damaged + 3 > now) bonus += c.marbleNose ?? 0;
  if (p.lostShield + 4 > now) bonus += c.stairCrab ?? 0;
  if (h.hp < h.stats.hp / 2) bonus += c.hallfather ?? 0;
  if (h.hp <= h.stats.hp / 2 && c.maybeTree) bonus += c.maybeTree;
  if (h.shield <= 0) bonus += c.emptyBark ?? 0;
  return h.stats.def * (1 + bonus / 100);
}

export function incoming(room, h, foe, type) {
  const c = h.cards, p = h.cardState, now = room.now;
  if (!c) return 1;
  let n = foe.boss ? c.secondGatekeeper ?? 0 : ['melee','charge','projectile'].includes(type) ? c.barracksCrab ?? 0 : 0;
  n += h.hunt?.wards[foe.def?.property] ?? 0;
  if (type === 'charge') n += c.rootboar ?? 0;
  if (type === 'area') n += c.bellHermit ?? 0;
  if (type === 'melee' || type === 'charge') n += c.ballAndChain ?? 0;
  if (type === 'projectile') {
    n += c.insideOutUmbrella ?? 0;
    if (p.movingUntil > now) n += c.bentCane ?? 0;
  }
  if (now - p.peace >= 2) n += c.pew ?? 0;
  if (h.casting) n += c.paperweight ?? 0;
  if (h.reviving && room.heroes.some(o => o.down && h.reviving === o.characterId && dist(h,o) <= reviveReach(h))) n += c.velvetRope ?? 0;
  if (h.hp < h.stats.hp * .25) n += c.threadbareBear ?? 0;
  if (h.statuses.has('stun')) n += c.groundedCoffin ?? 0;
  if (h.statuses.has('burn')) n += c.coalHog ?? 0;
  if (h.statuses.has('poison')) n += c.organCactus ?? 0;
  if (h.statuses.has('slow')) n += c.upsideDownAnchor ?? 0;
  if (p.perfectDodge + 3 > now) n += c.dustSheet ?? 0;
  if (p.focusEnd + 3 > now && !h.statuses.has('focus')) n += c.lastCurtain ?? 0;
  if (h.lastDodge + 1.5 > now) n += c.chewedSlipper ?? 0;
  if (p.parryTry + 2 > now && now > h.parryUntil && !(p.parry >= p.parryTry)) n += c.sorryFish ?? 0;
  if (c.tributeChest && partyNear(room,h,5,o => o.hp < o.stats.hp * .3)) n += c.tributeChest;
  return 1 - n / 100;
}

export function damaged(room, h, n, soaked, type) {
  const c = h.cards, p = h.cardState, now = room.now;
  if (!c) return;
  if (type === 'melee' || type === 'charge') p.meleeHit = now;
  if (c.drainSnail && type && ready(p, 'drain', now, 12)) room.fillMana(h, c.drainSnail / 100);
  if (soaked > 0) {
    if (!h.shield) p.lostShield = now;
    if (type) p.soaked = now;
  }
  if (n <= soaked || h.hp < 1) return;
  p.damaged = now;
  if (type && c.abandonedBoot && ready(p, 'boot', now, 6)) p.hurry = now + 2;
  if (c.overtow && n - soaked >= h.stats.hp * .15 && ready(p, 'tide', now, 20))
    room.shield(h, h.stats.hp * c.overtow / 100, 5);
  const low = h.stats.hp * .3;
  if (h.hp < low && h.hp + n - soaked >= low) {
    if (c.eldergrove && ready(p, 'grove', now, 30)) room.shield(h, h.stats.hp * c.eldergrove / 100, 5);
    if (c.runawayUrn && ready(p, 'urn', now, 20)) p.escape = now + 4;
  }
}

// Enemy ailments shorten before the room calculates control immunity and mercy.
export function durationFactor(room, h, id) {
  const c = h.cards, p = h.cardState;
  if (!c) return 1;
  let n = (room.now < p.cleansed + 5) ? c.loomMother ?? 0 : 0;
  if (id === 'stun') {
    n += (c.bellcap ?? 0) + (c.censor ?? 0);
    if (p.stunned + 8 > room.now) n += c.lightSleeper ?? 0;
    p.stunned = room.now;
  }
  if (id === 'frightened') {
    n += (c.woodEar ?? 0) + (c.censor ?? 0);
    if (h.hp < h.stats.hp / 2) n += c.underBed ?? 0;
  }
  if (id === 'slow') n += c.tipOfTheIceberg ?? 0;
  if (id === 'poison') n += (c.weaver ?? 0) + (c.goodBoy ?? 0);
  if (id === 'bleed') n += (c.pickledJury ?? 0) + (c.goodBoy ?? 0);
  if (id === 'weaken') n += c.choker ?? 0;
  if (id === 'burn') n += c.woodenDuck ?? 0;
  return 1 - n / 100;
}

export function tickFactor(h, id) {
  const c = h.cards;
  if (id === 'burn' && c) return 1 - ((c.hungryTent ?? 0) + (h.hp < h.stats.hp / 2 ? c.burntToast ?? 0 : 0)) / 100;
  if (id === 'poison' && c) return 1 - (c.sourGrape ?? 0) / 100;
  return 1;
}
