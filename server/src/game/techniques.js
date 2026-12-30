import { isBehind, isStrong } from '@ascension/shared';
import { spheres } from './spirit.js';
import { dist } from './measure.js';

// Internal recovery belongs to the hero, never to a target, projectile or hotkey.
function ready(h, id, now, wait) {
  const times = h.techniqueReady ??= {};
  if (times[id] > now) return false;
  times[id] = now + wait;
  return true;
}

const swift = (fight, h, value) => fight.grant(h, { id: 'swift', value, time: 3 }, h);

// Called after accuracy and reaction checks, before an attack consumes or adds statuses.
// The attack record is shared by the whole cast, including piercing and returning shots.
export function onContact(fight, h, foe, job) {
  if (h.down || h.gone) return;
  const m = h.mods;
  const { skill: s } = job;
  const { now } = fight;
  const first = job.struck.size === 1; // This enemy was just recorded.
  const has = id => foe.statuses.has(id);
  const apply = (id, time, value, power) => fight.grant(foe, { id, time, value, power }, h, { skill: s });
  if (first && s.arrow && h.statuses.has('falconPact')) {
    const pact = h.statuses.get('falconPact');
    pact.hits = Math.min(3, (pact.hits ?? 0) + 1);
    if (pact.hits === 3 && ready(h, 'falconBolt', now, 2)) {
      pact.hits = 0;
      job.falcon = pact.value;
      fight.emit('falcon', { id: h.id, target: foe.id });
    }
  }
  if (m.broadhead && ['quickArrow', 'twinShot'].includes(s.id) && dist(h, foe) >= 6 && ready(h, 'broadhead', now, 5))
    apply('bleed', 4, 0, m.broadhead);
  if (m.armorPunch && first && (s.id === 'pinningShot' || s.id === 'horizonShot')) apply('sunder', 4, m.armorPunch);
  if (m.webBolt && s.kind === 'field' && ready(h, 'webBolt', now, 7)) apply('rooted', m.webBolt);
  if (m.shatterRush && foe.brokenUntil > now && ready(h, 'shatterRush', now, 6)) swift(fight, h, m.shatterRush);
  if (has('poison')) {
    if (m.toxinStep && ready(h, 'toxinStep', now, 5)) fight.makeReady(h, ['venomBlade'], m.toxinStep);
    if (m.thornStitch && s.element === 'blade' && ready(h, 'thornStitch', now, 6)) apply('bleed', 4, 0, m.thornStitch);
  }
  if (m.iceFlow && has('frozen') && ready(h, 'iceFlow', now, 5)) fight.fillMana(h, m.iceFlow);
  if (m.rainNeedle && s.element === 'lightning' && ready(h, 'rainNeedle', now, 8)) {
    apply('wet', m.rainNeedle);
    fight.give(h, 'stormCharge', { value: .25, until: now + 6, h });
  }
  if (m.meltwater && s.element === 'ice' && (has('wet') || has('frozen')) && ready(h, 'meltwater', now, 8))
    fight.shield(h, h.stats.hp * m.meltwater, 5);
  if (m.riverStone && s.element === 'light' && ready(h, 'riverStone', now, 7)) {
    const patient = fight.heroes.filter(a => !a.gone && !a.down && dist(a, h) <= 9)
      .sort((a, b) => a.hp / a.stats.hp - b.hp / b.stats.hp)[0];
    if (patient) fight.heal(patient, patient.stats.hp * m.riverStone);
  }
  if (m.palmSeal && s.element === 'blunt' && dist(h, foe) <= 3 && ready(h, 'palmSeal', now, 8)) apply('silenced', m.palmSeal);
  if (m.lowVespers && s.element === 'sound' && (has('silenced') || has('frightened')) && ready(h, 'lowVespers', now, 4))
    fight.makeReady(h, ['lastVerse'], m.lowVespers);
  if (has('cursed')) {
    if (m.grimHarvest && s.id === 'soulBolt' && ready(h, 'grimHarvest', now, 5)) fight.heal(h, h.stats.hp * m.grimHarvest);
    if (m.cryptFrost && s.id === 'soulBolt' && ready(h, 'cryptFrost', now, 6)) apply('slow', 4, m.cryptFrost);
    if (m.tombSeal && s.element === 'shadow' && ready(h, 'tombSeal', now, 7)) apply('weaken', 5, m.tombSeal);
  }
  if (s.id === 'quickArrow' && first) {
    if (m.viperShot && ready(h, 'viperShot', now, 5)) {
      fight.grant(foe, { id: 'poison', time: 4, power: m.viperShot }, h, { skill: s });
    }
    if (m.hailLine) {
      h.arrowCount = ((h.arrowCount ?? 0) + 1) % 3;
      if (!h.arrowCount && ready(h, 'hailLine', now, 3)) fight.makeReady(h, ['longDraw', 'horizonShot'], m.hailLine);
    }
  }
  if (m.stillBreath && first && (s.id === 'pinningShot' || s.id === 'horizonShot')) fight.fillMana(h, m.stillBreath);
  if (m.siltShot && s.arrow && has('rooted') && ready(h, 'siltShot', now, 6)) {
    fight.grant(foe, { id: 'blinded', time: m.siltShot }, h, { skill: s });
  }
  if (m.backstepHaste && s.element === 'blade' && isBehind(foe, h.x, h.z) && ready(h, 'backstepHaste', now, 4)) {
    fight.makeReady(h, ['shadowstep'], m.backstepHaste);
  }
  if (m.burnReturn && s.element === 'fire' && has('burn') && ready(h, 'burnReturn', now, 6)) {
    fight.fillMana(h, m.burnReturn);
  }
  if (m.barbedEdge && s.element === 'blade' && has('bleed') && ready(h, 'barbedEdge', now, 4)) {
    fight.heal(h, h.stats.hp * m.barbedEdge);
  }
  if (m.smellingSalts && s.element === 'fire' && has('poison') && ready(h, 'smellingSalts', now, 5)) {
    fight.fillMana(h, m.smellingSalts);
  }
  if (m.hunterMoon && s.element === 'shadow' && has('bleed') && ready(h, 'hunterMoon', now, 4)) {
    fight.makeReady(h, ['smokeVeil'], m.hunterMoon);
  }
  if (m.tailwind && first && s.castTime && ready(h, 'tailwind', now, 6)) swift(fight, h, m.tailwind);
  if (s.element === 'light') {
    if (m.morningMist && has('wet') && ready(h, 'morningMist', now, 6)) fight.fillMana(h, m.morningMist);
    if (m.sunStance && dist(h, foe) <= 4 && ready(h, 'sunStance', now, 5)) fight.makeReady(h, ['noonfall'], m.sunStance);
  }
}

export function onPerfect(fight, h, kind) {
  const m = h.mods;
  if (h.classId === 'monk' && spheres(fight, h, 1) === 5 && kind === 'parry'
      && m.watchfulEye && ready(h, 'watchfulEye', fight.now, 6)) fight.shield(h, h.stats.hp * m.watchfulEye, 4);
  if (kind === 'parry') {
    if (m.sacredPulse) fight.makeReady(h, ['aegis', 'purify'], m.sacredPulse);
    if (m.anchorDrop && ready(h, 'anchorDrop', fight.now, 7)) {
      for (const foe of fight.foesIn({ k: 'circle', x: h.x, z: h.z, r: 4 })) {
        if (fight.sleeping(foe)) continue;
        fight.grant(foe, { id: 'weaken', value: m.anchorDrop, time: 4 }, h);
        fight.grant(foe, { id: 'sunder', value: .05, time: 6 }, h);
      }
    }
  }
  if (kind === 'dodge') {
    if (m.inkCut) fight.grant(h, { id: 'keen', value: m.inkCut, time: 3 }, h);
    if (m.tailTrack) swift(fight, h, m.tailTrack);
    if (m.polarStar) fight.makeReady(h, ['frostNova', 'manaWard'], m.polarStar);
  }
  if (kind === 'parry' && m.parryWard && ready(h, 'parryWard', fight.now, 6)) {
    fight.shield(h, h.stats.hp * m.parryWard, 3);
  }
  if (kind === 'parry' && m.shieldRush) fight.makeReady(h, ['shieldBash', 'ironResolve'], m.shieldRush);
  if (m.requital) fight.makeReady(h, ['emptyChair', 'requiem'], m.requital);
}

export function onSongStart(fight, h, switched) {
  if (switched && h.mods.reprise && ready(h, 'reprise', fight.now, 5)) fight.makeReady(h, ['crescendo'], h.mods.reprise);
  if (switched && h.mods.brassBand && ready(h, 'brassBand', fight.now, 9)) {
    for (const a of fight.heroes) if (!a.gone && !a.down && dist(a, h) <= 7) {
      fight.shield(a, a.stats.hp * h.mods.brassBand, 4);
      fight.grant(a, { id: 'might', value: .06, time: 6 }, h);
    }
  }
  if (h.mods.songLead) swift(fight, h, h.mods.songLead);
  if (switched && h.mods.upbeat && ready(h, 'upbeat', fight.now, 6)) fight.fillMana(h, h.mods.upbeat);
}

// Snapshot a condition for one enemy, so an attack cannot trigger its own setup.
export function extraBreak(fight, h, foe, skill, combo) {
  const m = h.mods;
  if (m.brace && h.shield > 0) return m.brace;
  if (m.ionPulse && combo && isStrong(combo)) return m.ionPulse;
  if (m.iceAnvil && skill.element === 'ice' && (foe.statuses.has('wet') || foe.statuses.has('frozen'))) return m.iceAnvil;
  if (m.sunWheel && skill.element === 'blunt' && foe.statuses.has('cursed')) return m.sunWheel;
  if (m.drumRoll && skill.element === 'sound' && fight.songs.some(s => s.h === h && s.until > fight.now)) return m.drumRoll;
  return 0;
}

export function extraDamage(h, foe, skill, sneak) {
  const m = h.mods;
  if (m.rainNeedle && (skill.element === 'ice' || skill.element === 'fire')) return h.statuses.get('stormCharge')?.value ?? 0;
  if (m.whistleBolt && skill.arrow && dist(h, foe) >= 9) return m.whistleBolt;
  if (m.foxFire && skill.kind === 'field' && skill.element === 'poison' && foe.statuses.has('poison')) return m.foxFire;
  if (m.blackLunge && foe.hp < foe.maxHp / 2 && foe.statuses.has('bleed')) return m.blackLunge;
  if (m.redWind && h.hp < h.stats.hp / 2) return m.redWind;
  if (m.mirrorFangs && sneak) return m.mirrorFangs;
  if (m.hush && (foe.statuses.has('frightened') || foe.statuses.has('silenced'))) return m.hush;
  return 0;
}
