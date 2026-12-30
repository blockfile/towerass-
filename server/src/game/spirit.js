import { asuraPower, SPHERE_LIMIT } from '@ascension/shared';

// Ordinary buffs retain their strongest value. Charges must also be able to fall.
export function spheres(fight, h, delta) {
  const current = fight.value(h, 'spiritOrbs');
  const value = Math.max(0, Math.min(SPHERE_LIMIT, current + delta));
  if (value < current) fight.strip(h, 'spiritOrbs');
  if (value) fight.give(h, 'spiritOrbs', { value, until: fight.now + 60, h });
  return value;
}

export function onSpiritHit(fight, h, id) {
  if (id === 'palmStrike') {
    h.palmCount = ((h.palmCount ?? 0) + 1) % 3;
    if (h.palmCount) return;
    if (h.mods.tigerRhythm) fight.makeReady(h, ['risingPalm'], h.mods.tigerRhythm);
    spheres(fight, h, 1);
  } else if (id === 'risingPalm') spheres(fight, h, 1);
  else if (id === 'gateBreaker') fight.give(h, 'openGate', { until: fight.now + 2, h });
}

// Commit only on release. A cancelled cast never mutates the cached skill,
// consumes its resources or grants Last Ember.
export function releaseSpirit(fight, h, skill) {
  if (skill.spheres) spheres(fight, h, skill.spheres);
  if (skill.id === 'throwSphere') spheres(fight, h, -1);
  if (skill.id === 'fury') fight.strip(h, 'spiritOrbs');
  if (skill.id !== 'asuraStrike') return skill;
  const power = asuraPower(skill.power, h.mana, h.attrs?.int ?? 0, h.level);
  h.mana = 0;
  for (const id of ['spiritOrbs', 'openGate', 'fury']) fight.strip(h, id);
  fight.give(h, 'drained', { until: fight.now + 10, h });
  if (h.mods.lastEmber) fight.heal(h, h.stats.hp * h.mods.lastEmber);
  return { ...skill, power };
}
