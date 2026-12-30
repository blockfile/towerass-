import { RARE_HEAL_CAP, RARE_TRAITS as traits } from '@ascension/shared';
import { localTarget } from './measure.js';

export function prepareRare(foe, ids, name) {
  // The same monster may also be an ordinary escort in this very pack.
  foe.def = { ...foe.def, traits: ids, name: name ?? foe.def.name };
  if (ids.includes('swift')) {
    foe.speed *= traits.swift.movement;
    foe.tempo = traits.swift.tempo;
  }
  if (ids.includes('frostbound')) foe.frostReady = new Map();
  if (ids.includes('vampiric') || ids.includes('regenerating')) {
    foe.healingLeft = Math.floor(foe.maxHp * RARE_HEAL_CAP);
    foe.nextRegen = foe.inertUntil + 1;
  }
}

function recover(room, foe, amount) {
  if (foe.dead || foe.hp <= 0 || !foe.healingLeft || foe.hp >= foe.maxHp) return;
  const n = Math.min(foe.healingLeft, foe.maxHp - foe.hp, Math.max(1, Math.round(amount)));
  foe.hp += n;
  foe.healingLeft -= n;
  room.emit('heal', { id:foe.id, by:foe.id, n });
}

export function tickRare(room, foe) {
  const ids = foe.def.traits;
  if (!foe.berserk && ids.includes('berserker') && foe.hp < foe.maxHp * traits.berserker.threshold) {
    foe.berserk = true;
    foe.atk *= traits.berserker.damage;
    foe.tempo = (foe.tempo ?? 1) * traits.berserker.tempo;
    room.emit('berserk', { id:foe.id });
  }
  if (foe.healingLeft && room.now >= foe.nextRegen && ids.includes('regenerating')) {
    foe.nextRegen = room.now + 1;
    if (room.heroes.some(h => !h.down && h.online && !h.gone && localTarget(foe,h))) {
      recover(room, foe, foe.maxHp * traits.regenerating.rate);
    }
  }
}

export function rareHitHero(room, foe, h, lost) {
  if (foe.dead || lost <= 0) return;
  const ids = foe.def.traits;
  if (ids.includes('vampiric')) {
    const { drain, limit } = traits.vampiric;
    recover(room, foe, Math.min(lost * drain, foe.maxHp * limit));
  }
  if (h.hp >= 1 && ids.includes('flameborn')) room.inflict(h, traits.flameborn.burn, foe);
}

export function frostRetaliation(room, foe, h) {
  if (foe.dead || !foe.frostReady || h.down || h.gone || room.now < (foe.frostReady.get(h.id) ?? 0)) return;
  foe.frostReady.set(h.id, room.now + traits.frostbound.cooldown);
  room.inflict(h, traits.frostbound.slow, foe);
}

export function rareDefense(foe, stat) {
  const id = stat === 'matk' ? 'arcaneShield' : 'armored';
  return foe.def.traits.includes(id) ? traits[id].factor : 1;
}
