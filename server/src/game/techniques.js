import { isBehind, isStrong } from '@ascension/shared';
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
  if (s.id === 'quickArrow' && first) {
    if (m.viperShot && ready(h, 'viperShot', now, 5)) {
      fight.grant(foe, { id: 'poison', time: 4, power: m.viperShot }, h, { skill: s });
    }
    if (m.hailLine) {
      h.arrowCount = ((h.arrowCount ?? 0) + 1) % 3;
      if (!h.arrowCount && ready(h, 'hailLine', now, 3)) fight.makeReady(h, ['longDraw', 'horizonShot'], m.hailLine);
    }
  }
  if (m.stillBreath && first && s.arrow && s.castTime) fight.fillMana(h, m.stillBreath);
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
  if (kind === 'dodge') {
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
  if (m.whistleBolt && skill.arrow && dist(h, foe) >= 9) return m.whistleBolt;
  if (m.foxFire && skill.kind === 'field' && skill.element === 'poison' && foe.statuses.has('poison')) return m.foxFire;
  if (m.redWind && h.hp < h.stats.hp / 2) return m.redWind;
  if (m.mirrorFangs && sneak) return m.mirrorFangs;
  if (m.hush && (foe.statuses.has('frightened') || foe.statuses.has('silenced'))) return m.hush;
  return 0;
}
