import { RAGE_SECONDS, RAGE_THRESHOLD, rageOf } from '@ascension/shared';
import { r3 } from './measure.js';

// Clamp even a killing blow. No surplus damage, leech or instant second kill
// from another projectile in the same tick.
export function rageFloor(f, foe) {
  return foe.boss && foe === f.boss && foe.def.ultimate && !foe.rageAt
    ? Math.ceil(foe.maxHp * RAGE_THRESHOLD) : 0;
}

export function beginRage(f, boss) {
  f.interrupt(boss);
  f.blows = f.blows.filter(b => b.foe !== boss);
  f.rings = f.rings.filter(r => r.foe !== boss);
  f.shots = f.shots.filter(s => s.by !== boss.id);
  boss.wounded = true;
  boss.poise = boss.brokenUntil = 0;
  boss.rageAt = boss.restUntil = r3(f.now + RAGE_SECONDS);
  // Pause shared raid deadlines too. An expired marker must never deal
  // retroactive damage the moment the transformation ends.
  const raid = f.raidState;
  if (raid) {
    if (raid.pulse) raid.pulse += RAGE_SECONDS;
    if (raid.next > f.now) raid.next += RAGE_SECONDS;
    for (const m of f.raidView?.markers ?? []) if (m.until) m.until += RAGE_SECONDS;
  }
  f.emit('rage', { id: boss.id, until: boss.rageAt, hp: boss.hp });
}

export function finishRage(f, boss) {
  const { heal, boost } = rageOf(f.floorId);
  boss.enraged = true;
  boss.tempo = 1 + boost / 100;
  boss.rageStartHp = boss.hp;
  boss.hp = Math.min(boss.maxHp, boss.hp + Math.round(boss.maxHp * heal / 100));
  boss.rageFullHp = boss.hp;
  boss.atk *= boss.tempo;
  if (f.raidState) f.raidState.attack *= boss.tempo;
  f.emit('enraged', { id: boss.id, hp: boss.hp });
}
