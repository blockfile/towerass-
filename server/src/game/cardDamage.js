import { secondaryBonus, attackStat, BUFFS, BREAK, CRIT_CAP, critDamage } from '@ascension/shared';
import { dist } from './measure.js';
import { ready } from './cardActions.js';

const bySkill = {
  riposte: 'swornSwordfish', icelance: 'lastWord', splitVolley: 'looseCannon', fireball: 'foxFire',
  twinShot: 'orionHusk', starfall: 'stoker', arcaneBolt: 'inkQuill', thornSnare: 'greenPrince',
  briarMaze: 'greenPrince', rend: 'thornWhip', skyfallVolley: 'toyCannon', arcLightning: 'chandelier',
  fanOfKnives: 'prankJack', cinderfield: 'chimneyImp', quickArrow: 'repeatingArrow',
  shadowstep: 'crookedAngle', moonless: 'farSide', cataclysm: 'fallingStar', dissonance: 'pitchPipe',
  venomCloud: 'inkSpill', chord: 'hollowReed',
};
const byElement = { fire: 'oilCan', ice: 'rimefang', lightning: 'eelBanister', light: 'rayOfLight', blade: 'brokenHilt', shadow: 'wrongDetail' };
const areaKinds = new Set(['zone', 'field', 'nova', 'cone', 'leap', 'line', 'dash']);
const isArea = s => areaKinds.has(s.kind) || s.blast;
const keyOf = s => s.lent ?? s.id ?? s.s;

// These bonuses also apply to periodic damage and combo bursts.
export function allDamage(room, h, f) {
  const c = h.cards;
  if (!c) return 1;
  let n = f.boss ? c.gatekeeper ?? 0 : 0;
  n += h.hunt?.attacks[f.def?.race] ?? 0;
  if (f.boss) n += secondaryBonus(c, 'theAscendant');
  if (c.theAscendant && h.statuses.has('focus')) n += c.theAscendant;
  if (c.noonday && h.hp > h.stats.hp * .9) n += c.noonday;
  if (c.oysterEye && h.shield > 0) n += c.oysterEye;
  if (c.brushmarshal && [...h.statuses.keys()].some(k => BUFFS[k]?.party)) n += c.brushmarshal;
  if (c.marrowwyrm && f.hp < f.maxHp * .3) n += c.marrowwyrm;
  if (c.embermaw && f.statuses.has('burn')) n += c.embermaw;
  if (c.borneHive && f.statuses.has('poison')) n += c.borneHive;
  if (c.thornling && f.statuses.has('bleed')) n += c.thornling;
  if (c.seedOfDoubt && f.statuses.has('weaken')) n += c.seedOfDoubt;
  if (c.winterQueen && (f.statuses.has('slow') || f.statuses.has('frozen'))) n += c.winterQueen;
  if (c.levelCrossing && dist(h, f) > 5) n += c.levelCrossing;
  if (f.brokenUntil > room.now) {
    n += c.tribune ?? 0;
    if (c.kingBelow && room.now - f.breakAt < 2) n += c.kingBelow;
  }
  return 1 + n / 100;
}

// One successful cast can reach many targets over many steps. Mark the job
// so extra arrows, pulses and piercing hits never pay a trigger twice.
export function contact(room, h, job, foes) {
  const { skill, cost } = job;
  const c = h.cards, p = h.cardState, now = room.now;
  job.targetCount = job.judged.size;
  job.pulse = (job.pulse ?? 0) + 1;
  if (!job.targetCount) return;
  if (cost && c.rubricant && job.targetCount === 1 && !job.startedCards) {
    // A later projectile or pulse can change the number of distinct targets.
    let delay = 0;
    if (skill.kind === 'shot' && (skill.pierce || skill.n > 1)) delay = skill.range / skill.speed;
    else if (skill.kind === 'field') delay = Math.max(0, job.fieldEnd - now);
    else if (skill.hits > 1) delay = (skill.hits - job.pulse) * skill.every;
    if (delay > 0) (p.refunds ??= []).push({ judged: job.judged, cost, at: now + delay + .1 });
    else h.mana = Math.min(h.stats.mana, h.mana + cost * c.rubricant / 100);
  }
  if (cost && c.daylightThief && job.targetCount >= 2 && skill.element === 'light' && !job.lightRefund) {
    h.mana = Math.min(h.stats.mana, h.mana + cost * c.daylightThief / 100);
    job.lightRefund = true;
  }
  if (job.startedCards) return;
  job.startedCards = true;
  const first = foes.find(f => !f.dead && !room.sleeping(f));
  if (!first) return;
  if (skill.element === 'lightning') p.lightning = now;
  if (p.target != null && p.target !== first.id) {
    p.switched = now;
    p.opening = true;
  }
  p.target = first.id;
  if (skill.id !== h.basic) return;
  p.quickSpell = now + 2;
  p.basics++;
  job.primary = first.id;
  job.fifth = p.basics % 5 === 0;
  if (p.opening && c.footlocker && ready(p, 'locker', now, 5)) job.opening = true;
  p.opening = false;
  if (c.yardCat && p.dodgeCrit > now) { job.dodgeCrit = true; p.dodgeCrit = 0; }
  if (c.packOfOne && p.basics % 4 === 0) job.repeat = true;
  if (c.mudlark && job.fifth && ready(p, 'mud', now, 4)) room.fillMana(h, c.mudlark / 100);
}

export function cardHit(room, h, f, skill, job = {}, sneak = 0, element = skill.element) {
  const c = h.cards, p = h.cardState, now = room.now;
  const id = keyOf(skill), basic = id === h.basic, shot = skill.kind === 'shot';
  const magic = attackStat(skill) === 'matk', range = dist(h, f);
  const ranged = !magic && (shot || skill.arrow || id === 'skyfallVolley');
  const melee = !magic && !ranged && skill.kind !== 'field';
  const broken = f.brokenUntil > now;
  let damage = (c[bySkill[id]] ?? 0) + (c[byElement[element]] ?? 0);
  if (magic) {
    damage += c.tidewarden ?? 0;
    if (skill.element === 'fire') damage += c.ashwing ?? 0;
    if (f.statuses.has('burn')) damage += c.oilSlick ?? 0;
  } else if (ranged) {
    damage += c.lampHeron ?? 0;
    if (range >= 8) damage += c.graveKite ?? 0;
    if (f.statuses.has('slow') && (skill.arrow || id === 'skyfallVolley')) damage += c.hungryPlaque ?? 0;
  } else if (melee) {
    damage += c.longTeeth ?? 0;
    if (f.statuses.has('burn')) damage += c.kingAsh ?? 0;
  }
  if (range >= 8) p.farHit = now;
  if (shot && range >= 7) damage += c.admiralHoar ?? 0;
  if (shot && range <= 4) damage += c.homingSeal ?? 0;
  if (f.statuses.has('poison')) damage += c.taster ?? 0;
  if (f.statuses.has('bleed')) damage += c.bedBug ?? 0;
  if (c.sorrowEngine) damage += c.sorrowEngine * ['bleed', 'burn', 'poison'].filter(k => f.statuses.has(k)).length;
  if (basic) {
    if (!f.boss) damage += c.cellarRat ?? 0;
    if (f.hp > .8 * f.maxHp) damage += c.mammothFlea ?? 0;
    if (job.opening && f.id === job.primary) damage += c.footlocker ?? 0;
  }
  if (f.hp < f.maxHp / 2 && element === 'fire') damage += c.duchessCinder ?? 0;
  if (element === 'fire' && magic && job.pulse === 1) damage += c.sunSwallower ?? 0;
  if ((skill.baseMana ?? skill.mana) >= 25) damage += c.regentOfNothing ?? 0;
  if (skill.castTime && skill.wind >= .5) damage += c.glassQueen ?? 0;
  if (skill.channel && now >= job.launchedAt + 1) damage += c.draughtsman ?? 0;
  if ((job.pulse === skill.hits && skill.hits > 1) || (shot && skill.n > 1 && job.pulse === skill.n)) damage += c.proof ?? 0;
  if (job.targetCount === 1 && isArea(skill)) damage += c.oneOfAKind ?? 0;
  if (sneak) damage += c.hush ?? 0;
  if ((c.fifthCorner || c.carpetSnake) && Math.sin(f.yaw) * (h.x - f.x) + Math.cos(f.yaw) * (h.z - f.z) < 0)
    damage += (c.fifthCorner ?? 0) + (magic ? 0 : c.carpetSnake ?? 0);
  if (broken) {
    if (element === 'blunt') damage += c.eleventh ?? 0;
    if (c.finalVerdict && !basic && job.run != null) {
      f.verdict ??= new Map();
      if (!f.verdict.has(h.id)) f.verdict.set(h.id, job.run);
      if (f.verdict.get(h.id) === job.run) damage += c.finalVerdict;
    }
  }
  let chance = 0, extra = 0;
  if (ranged) {
    extra += c.skyrend ?? 0;
    if (range > 7) chance += c.huntsman ?? 0;
    if (h.shield) chance += c.peephole ?? 0;
  }
  if (melee) extra += c.crescentBite ?? 0;
  if (basic) extra += c.somebodysTeeth ?? 0;
  if (f.hp < f.maxHp * .25) chance += c.graveCrow ?? 0;
  if (h.hp > h.stats.hp * .8) chance += c.peekingScales ?? 0;
  if (h.mana > h.stats.mana * .75) chance += c.roundingError ?? 0;
  if (p.perfectDodge + 3 > now) chance += c.howlback ?? 0;
  if (p.soaked + 4 > now) chance += c.crystalSwan ?? 0;
  if (p.switched + 4 > now) chance += c.northNeedle ?? 0;
  if (job.dodgeCrit) chance += c.yardCat ?? 0;
  if (f.hp < f.maxHp * .3) extra += c.headsman ?? 0;
  if (h.hp < h.stats.hp * .5) extra += c.needleInTheRed ?? 0;
  if (p.perfectDodge + 4 > now) extra += c.jester ?? 0;
  if (job.counter) extra += c.victorious ?? 0;
  return {
    multiplier: 1 + damage / 100,
    chance: Math.min(CRIT_CAP, h.stats.crit + chance),
    crit: extra ? critDamage((h.stats.rawCritDmg ?? h.stats.critDmg) + extra) : h.stats.critDmg,
    ignore: magic ? 0 : ((c.colossus ?? 0) + (broken ? c.safecracker ?? 0 : 0)) / 100,
    critIgnore: magic ? 0 : (c.glasswright ?? 0) / 100,
  };
}

export function extraHit(room, h, f, job, sneak, dealt) {
  if (!job || !dealt || f.dead || room.result) return;
  if (job.repeat && job.primary === f.id) {
    job.repeat = false;
    room.wound(f, h, dealt * h.cards.packOfOne / 100, { s: job.skill.id, echo: true, final: true });
  }
  if (h.cards.lastFlame && sneak && !job.bleeding && !f.dead) {
    job.bleeding = true;
    room.give(f, 'bleed', { h, until: room.now + 4, dps: dealt * h.cards.lastFlame / 400, cardTick: true });
  }
}

export function buildBreak(room, h, f, job, n, fresh) {
  const c = h.cards, p = h.cardState, skill = job.skill;
  const id = keyOf(skill);
  let bonus = 0;
  if (id === 'shieldBash') bonus += c.tugOfWar ?? 0;
  if (id === 'earthshaker') bonus += c.malletMite ?? 0;
  if (skill.element === 'blunt') bonus += c.headstrongBarrow ?? 0;
  if (id === h.basic) bonus += (c.illFittingKey ?? 0) + (job.fifth ? c.tally ?? 0 : 0);
  if (skill.channel) bonus += c.gravity ?? 0;
  if (isArea(skill)) bonus += c.avalanche ?? 0;
  if (job.counter) bonus += c.chamberKnight ?? 0;
  if (f.hp > f.maxHp * .75) bonus += c.divisionSign ?? 0;
  if (p.meleeHit + 4 > room.now) bonus += c.choppingBlock ?? 0;
  if (attackStat(skill) === 'atk' && !['shot','field'].includes(skill.kind) && id !== 'skyfallVolley') {
    bonus += c.sunder ?? 0;
    if (dist(h, f) <= 2) bonus += c.tinPikeman ?? 0;
  }
  let flat = 0;
  if (p.firstBoss && f.boss) { p.firstBoss = false; flat += c.firstStone ?? 0; }
  if (fresh && job.targetCount >= 3 && isArea(skill)) flat += c.droppedPiano ?? 0;
  return n * (1 + bonus / 100) + flat;
}

export function onBreak(room, f, by) {
  f.breakAt = room.now;
  f.verdict?.clear();
  if (by?.cards?.looseEnd) room.fillMana(by, by.cards.looseEnd / 100);
  if (f.boss) for (const h of room.standing()) if (h.cards?.lastSeal) h.cardState.lastSeal = room.now + BREAK.time;
}

export function parryBreak(h, amount) {
  return amount * (1 + (h.cards?.chainGlove ?? 0) / 100) + (h.cards?.anvilhead ?? 0);
}
