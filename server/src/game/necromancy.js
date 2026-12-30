import { TICK, WRAITH, SKILLS, raisedLimit, raisedPower, attackOf } from '@ascension/shared';
import { dist, mod, r2, r3 } from './measure.js';

// Keep only the last few bodies, never the original AI, rewards or combat stats.
// Every caster can use a party kill once in their own formation.
export const necromancy = {
  rememberFallen(foe) {
    if (foe.boss) return;
    this.fallen.push({ id: foe.id, enemyId: foe.enemyId, x: r2(foe.x), z: r2(foe.z), at: r3(this.now) });
    if (this.fallen.length > WRAITH.max) this.fallen.shift();
    for (const h of this.heroes) {
      const bond = h.statuses.get('wraith');
      if (!bond || bond.until <= this.now || h.down || h.gone) continue;
      bond.raised = this.raiseFormation(h);
      this.tellStatus(h, 'wraith', bond);
    }
  },

  raiseFormation(h) {
    if (this.fallen.length) return this.fallen.slice(-raisedLimit(h));
    // The opening cast and direct stair entry both need a companion before a kill.
    const native = this.foes.find(f => !f.boss && !f.dead);
    return [{ id: 0, enemyId: native?.enemyId ?? this.floor.minions[0] }];
  },

  // Travelling between rooms shouldn't spend the remaining summon time.
  moveSummons(stage, entrance = 0) {
    if (stage === 'way' || stage === 'breath') {
      this.fallen = this.fallen.map(({ id, enemyId }) => ({ id, enemyId }));
    }
    for (const h of this.heroes) {
      const bond = h.statuses.get('wraith');
      if (!bond || bond.until <= this.now) continue;
      if ((stage === 'way' || stage === 'breath') && bond.paused == null) {
        bond.paused = this.now;
        bond.remaining = bond.until - this.now;
        bond.until = Infinity;
      } else if ((stage === 'wave' || stage === 'boss') && bond.paused != null) {
        bond.raised = this.raiseFormation(h);
        bond.since += this.now - bond.paused;
        bond.until = this.now + bond.remaining + entrance;
        delete bond.paused;
        delete bond.remaining;
      } else continue;
      this.tellStatus(h, 'wraith', bond);
    }
  },

  // Each body strikes once per cycle. Stagger the hits and share the spell's
  // damage so extra bodies help without multiplying damage by the party size.
  tendWraith(h) {
    const bond = h.statuses.get('wraith');
    if (!bond || bond.paused != null || this.result || !h.online || this.now >= bond.until || this.now < (bond.next ?? bond.since + .3)) return;
    let target;
    let best = Infinity;
    for (const foe of this.foes) {
      if (foe.dead || this.sleeping(foe)) continue;
      const distance = dist(h, foe) - foe.radius;
      if (distance > WRAITH.reach) continue;
      const priority = foe.statuses.has('cursed') ? distance - WRAITH.reach - 1 : distance;
      if (priority < best) { target = foe; best = priority; }
    }
    if (!target) return;
    const count = bond.raised.length;
    const index = (bond.turn ?? 0) % count;
    bond.turn = index + 1;
    const interval = WRAITH.interval / count;
    bond.next = Math.max(this.now - TICK, bond.next ?? this.now) + interval;
    const damage = attackOf(h.stats, SKILLS.raiseDead) * bond.value * (1 + mod(h, 'wraithPower'))
      * raisedPower(count) / count * (target.statuses.has('cursed') ? 1 + WRAITH.cursedBonus : 1) * this.force(h, target);
    this.wound(target, h, damage, { s: 'raiseDead', e: 'shadow', stat:'matk', summon: bond.raised[index].id });
  },
};
