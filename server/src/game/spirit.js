import { asuraPower, BODY, SPHERE_LIMIT } from '@ascension/shared';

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
  const power = asuraPower(skill.power, h.mana, h.attrs?.int ?? 0, h.level, !!fight.match);
  h.mana = 0;
  for (const id of ['spiritOrbs', 'openGate', 'fury']) fight.strip(h, id);
  fight.give(h, 'drained', { until: fight.now + (fight.match ? skill.arenaExhaustion : skill.exhaustion), h });
  if (h.mods.lastEmber) fight.heal(h, h.stats.hp * h.mods.lastEmber);
  return { ...skill, power };
}

// Only a confirmed hit can move the caster. Trace the entire body along
// the punch so a bend or gap can't turn a short dash into a shortcut.
export function punchThrough(fight, h, foe, yaw) {
  const { x, z } = h;
  const dx = foe.x - x, dz = foe.z - z;
  const d = Math.hypot(dx, dz);
  const fx = d ? dx / d : Math.sin(yaw), fz = d ? dz / d : Math.cos(yaw);
  const clear = d + foe.radius + BODY;
  // Clear broad boss silhouettes while staying within basic punch range.
  const follow = foe.boss || foe.miniboss ? 2 : .85;
  const reach = Math.min(clear + follow, fight.ground.edge(x, z, fx, fz, -BODY));
  if (reach >= clear) fight.jump(h, x + fx * reach, z + fz * reach);
  fight.emit('go', {
    at: fight.now, list: [[h.id, h.x, h.z]],
    asura: { x, z, tx: foe.x, tz: foe.z, yaw: Math.atan2(fx, fz) },
  });
}
