import { BUFFS, cardValues, huntBonuses } from '@ascension/shared';
import { dist, r3 } from './measure.js';

export function ready(p, key, now, gap) {
  if (p[key] > now) return false;
  p[key] = now + gap;
  return true;
}
export function partyNear(room, h, range, test = () => true) {
  return room.heroes.filter(o => o !== h && !o.gone && !o.down && dist(h, o) <= range && test(o)).length;
}
export const inCombat = room => room.stage === 'boss' || room.stage === 'wave';

export function startRoom(room, stage) {
  for (const h of room.heroes) {
    if (!h.cards) continue;
    const p = h.cardState;
    if (stage === 'wave' || stage === 'boss') {
      p.firstPaid = p.firstDodge = p.firstBoss = true;
      p.idle = p.still = p.peace = room.now;
      p.x = h.x;
      p.z = h.z;
      p.movingUntil = 0;
      p.wonRoom = false;
    } else if (stage === 'way' || stage === 'breath') {
      if (p.wonRoom === false && h.cards.pensionBook && !h.down) room.fillMana(h, h.cards.pensionBook / 100);
      p.wonRoom = true;
    }
  }
}

// Conditional costs, movement and attack rates are replicated on change only.
// All clocks and proc counters stay with the server's hero.
export function refreshPace(room, h) {
  const c = h.cards, p = h.cardState, now = room.now;
  const focus = h.statuses.has('focus');
  const hp = h.hp / h.stats.hp, mana = h.mana / h.stats.mana;
  let move = c.lostSandal ?? 0, attack = 0, cast = 0, cost = 0, recovery = 0, paidRecovery = 0;
  if (c.cisternToad && h.statuses.has('slow')) move += c.cisternToad;
  if (c.pilgrimKing && p.perfectDodge + 3 > now) move += c.pilgrimKing;
  if (c.wrongSignpost && p.dash + 2 > now) move += c.wrongSignpost;
  if (c.slippedBuoy && h.lastDodge + 2 > now) move += c.slippedBuoy;
  if (c.riderlessSledge && hp > .9) move += c.riderlessSledge;
  if (c.eavesdropper && p.raised + 5 > now) move += c.eavesdropper;
  if (c.lateSwallow && p.farHit + 2 > now) move += c.lateSwallow;
  if (c.restlessSpring && p.afterRest > now) move += c.restlessSpring;
  if (c.cloudNine && focus && p.perfectDodge >= h.statuses.get('focus').since) move += c.cloudNine;
  if (c.chamberlain && p.movingUntil > now && room.heroes.some(o => !o.gone && o.down && dist(o, h) <= 10 &&
      (o.x - h.x) * p.dx + (o.z - h.z) * p.dz > 0)) move += c.chamberlain;
  if (c.runawayUrn && p.escape > now) move += c.runawayUrn;
  if (c.otherSock && mana < .5) move += c.otherSock;
  if (c.firstAscender && focus) { move += c.firstAscender; attack += c.firstAscender; }
  if (p.trail > now) move += p.trailSpeed;
  if (c.abandonedBoot && p.hurry > now) move += c.abandonedBoot;
  if (c.shardSkater && h.shield > 0) move += c.shardSkater;
  if (c.coalheart && p.fire + 5 > now) attack += c.coalheart;
  if (c.beatenDrum && p.partyBuff + 5 > now) attack += c.beatenDrum;
  if (c.sundialShark && focus) attack += c.sundialShark;
  if (c.lateSelf && p.quickCast > now) cast += c.lateSelf;
  if (c.proofreader && mana > .5) cast += c.proofreader;
  if (c.gossip && p.buffed + 5 > now) cast += c.gossip;
  if (c.weatherVane && p.lightning + 3 > now) cast += c.weatherVane;
  if (c.archivist && p.recast > now) cast += c.archivist;
  if (c.secondHand && p.quickSpell > now) cast += c.secondHand;
  if (c.penultimate && now - p.still >= 2) cast += c.penultimate;
  if (c.ballotBox && partyNear(room, h, 6) >= 2) cost += c.ballotBox;
  if (c.emptyPurse && mana < .2) cost += c.emptyPurse;
  if (c.fingerToLips && h.statuses.has('veil')) cost += c.fingerToLips;
  if (c.drownedMetronome && p.quickRecovery > now) recovery += c.drownedMetronome;
  if (c.earlyBird && p.firstPaid) paidRecovery += c.earlyBird;
  if (c.countingFrame && p.paid % 3 === 2) paidRecovery += c.countingFrame;
  if (c.omission && now - p.idle >= 5) paidRecovery += c.omission;
  const distance = (c.pondSkater ?? 0) + (c.missingStep && p.longStep > now ? c.missingStep : 0);
  let recharge = c.altarHare ?? 0;
  if (c.lastGondola && p.dashDodge > now) recharge += c.lastGondola;
  if (c.foldingCoast && hp < .5) recharge += c.foldingCoast;
  if (c.springHeel && p.firstDodge) recharge += c.springHeel;
  if (c.doorstop && p.parry + 4 > now) recharge += c.doorstop;
  const pace = { move, attack, cast, cost, recovery, paidRecovery, distance, recharge };
  const old = h.stats.cardPace;
  if (old && Object.keys(pace).every(k => pace[k] === old[k])) return;
  h.stats = { ...h.stats, cardPace: pace };
  room.emit('cardPace', { id: h.id, pace });
}

export function tickCards(room, h, dt) {
  const c = h.cards, p = h.cardState, now = room.now;
  if (c.maybeTree && p.strong !== (h.hp > h.stats.hp / 2)) {
    p.strong = h.hp > h.stats.hp / 2;
    room.refreshStats(h);
  }
  if (c.airBubble) {
    const inside = room.fields.some(f => f.until > now && f.skill.aid.some(a => a.heal) && dist(h, f) <= f.skill.r);
    if (p.insideHeal && !inside) p.fieldHeal = now + 4;
    p.insideHeal = inside;
  }
  const dx = h.x - p.x, dz = h.z - p.z;
  if (Math.hypot(dx, dz) > .001) {
    // Position packets arrive less often than simulation ticks.
    p.dx = dx;
    p.dz = dz;
    p.movingUntil = now + .15;
    if (now - p.still >= 2) p.afterRest = now + 2;
    p.still = now;
    p.x = h.x;
    p.z = h.z;
  }
  if (p.refunds?.length) {
    p.refunds = p.refunds.filter(({ judged, cost, at }) => {
      if (now < at) return true;
      if (judged.size === 1) h.mana = Math.min(h.stats.mana, h.mana + cost * c.rubricant / 100);
      return false;
    });
  }
  refreshPace(room, h);
  let regen = c.coldCandle ?? 0;
  if (c.wallflower && now - p.still >= 3) regen += c.wallflower;
  if (c.rustedTap && ['burn', 'poison', 'bleed'].some(id => h.statuses.has(id))) regen += c.rustedTap;
  if (inCombat(room)) {
    if (c.fiveMoreMinutes && now - p.idle >= 5 && ready(p, 'idleMana', now, 12)) room.fillMana(h, c.fiveMoreMinutes / 100);
    if (c.waitingStool && now - p.still >= 4 && ready(p, 'restHeal', now, 12)) room.heal(h, h.stats.hp * c.waitingStool / 100, null, true);
    p.combat += dt;
    if (c.oldMinute && p.combat >= 30) { room.fillMana(h, c.oldMinute / 100); p.combat -= 30; }
  }
  return regen / 100;
}

export function spent(room, h, job) {
  const c = h.cards, p = h.cardState, { skill, cost } = job;
  const now = room.now;
  job.launchedAt = now;
  if (['leap', 'dash', 'blink'].includes(skill.kind)) { p.dash = now; p.dashDodge = now + 5; }
  if (skill.element === 'fire') p.fire = now;
  if (skill.kind === 'song') p.song = now;
  if (skill.castTime) p.quickCast = p.quickSpell = p.recast = 0;
  if (skill.cd) p.quickRecovery = 0;
  if (skill.power || skill.id === h.basic) {
    p.peace = now;
    if (p.counter > now && skill.id !== h.basic) { job.counter = true; p.counter = 0; }
  }
  if (!cost) return;
  p.paid++;
  p.idle = now;
  p.firstPaid = false;
  p.spending += cost;
  if (c.paymaster && p.spending >= 100) {
    h.mana = Math.min(h.stats.mana, h.mana + Math.floor(p.spending / 100) * c.paymaster);
    p.spending %= 100;
  }
  let refund = 0;
  if (c.countedSheep && skill.castTime && ++p.spells % 4 === 0) refund += c.countedSheep;
  if (c.mintmaster && p.paid % 5 === 0) refund += c.mintmaster;
  if (c.lostParcel && job.ally && job.ally !== h && skill.aid.some(a => a.grant?.length || a.shield)) refund += c.lostParcel;
  if (refund) h.mana = Math.min(h.stats.mana, h.mana + cost * refund / 100);
}

export function initCards(h, gear) {
  const c = h.stats.cards ?? cardValues(gear);
  // Supporting a teammate can set a short movement bonus even on an unsocketed hero.
  h.cardState = { x: h.x, z: h.z, paid: 0, spells: 0, spending: 0, combat: 0, still: 0, idle: 0, peace: 0, basics: 0 };
  if (!Object.keys(c).length) return;
  h.cards = c;
  h.hunt = huntBonuses(c);
  h.stats = { ...h.stats, cards: c };
}

export function buffCards(room, h, buff) {
  const c = h.cards;
  if (!c || !BUFFS[buff.id].party) return;
  const p = h.cardState;
  p.partyBuff = room.now;
  if (c.paintPot && room.standing().some(o => o !== h && o.online) && ready(p, 'paint', room.now, 15))
    room.heal(h, h.stats.hp * c.paintPot / 100, null, true);
  if (c.royalStandard && ready(p, 'standard', room.now, 20)) {
    for (const o of room.standing()) if (o.online) room.shield(o, o.stats.hp * c.royalStandard / 100, 4);
  }
}

export function recoverDodge(room, h, amount) {
  if (h.charges >= h.maxCharges || !amount) return;
  h.chargeAt = Math.max(room.now, h.chargeAt - amount);
  room.emit('cardCharge', { id: h.id, chargeAt: r3(h.chargeAt), charges: h.charges });
}

export function answerCards(room, h, kind, perfect) {
  const c = h.cards, p = h.cardState, now = room.now;
  if (!c) return;
  if (kind === 'parry') {
    p.parry = now;
    p.longStep = now + 4;
    if (c.oathkeeper && ready(p, 'oath', now, 8)) room.shield(h, h.stats.hp * c.oathkeeper / 100, 4);
    if (c.silverBell && ready(p, 'parryMana', now, 6)) room.fillMana(h, c.silverBell / 100);
    if (perfect) {
      p.counter = now + 4;
      p.perfectParry = now;
      if (c.spareStep && ready(p, 'parryStep', now, 10)) recoverDodge(room, h, c.spareStep);
    }
  } else if (perfect) {
    p.perfectDodge = now;
    p.quickCast = now + 5;
    p.quickRecovery = now + 4;
    if (c.parchedOne && ready(p, 'parched', now, 6)) room.fillMana(h, c.parchedOne / 100);
    if (c.stairWyrm && ready(p, 'wyrm', now, 5)) recoverDodge(room, h, c.stairWyrm);
  }
}

export function interruptedCards(room, h) {
  const c = h.cards, p = h.cardState;
  if (!c) return;
  if (c.archivist && ready(p, 'archive', room.now, 12)) p.recast = room.now + 5;
  if (c.deadLetter && ready(p, 'letter', room.now, 15)) room.fillMana(h, c.deadLetter / 100);
}
