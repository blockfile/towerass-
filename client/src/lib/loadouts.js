import {
  CLASSES, STATS, canEquip, levelToWear, cooldownReduction, totalCastReduction, heroStats, powerOf,
} from '@ascension/shared';

export const eligibleGear = hero => hero.items.filter(i => i.tradeStatus !== 'listed'
  && canEquip(CLASSES[hero.classId].weapon, i) && levelToWear(i) <= hero.level);

export function changePiece(pieces, slot, item) {
  const rest = pieces.filter(i => i.slot !== slot);
  return item ? [...rest, item] : rest;
}

export const previewPower = (hero, items) => powerOf(heroStats({ ...hero, items }));

// Compare the hero after passives, attributes and cards. Timing is expressed as a reduction.
export function compareLoadout(hero, items) {
  const next = heroStats({ ...hero, items });
  const rows = [];
  function add(name, before, after, pct = false) {
    const a = Math.round(before * 10), b = Math.round(after * 10);
    rows.push({ name, worn: a / 10, value: b / 10, delta: (b - a) / 10, pct });
  }
  add('Power', hero.power, powerOf(next));
  for (const id of ['atk', 'matk', 'hp', 'def', 'mana', 'speed', 'crit', 'critDmg']) {
    add(STATS[id].name, hero.stats[id], next[id], STATS[id].pct);
  }
  add('Cooldown cut', cooldownReduction(hero.stats) * 100, cooldownReduction(next) * 100, true);
  add('Cast time cut', totalCastReduction(hero.stats) * 100, totalCastReduction(next) * 100, true);
  return rows;
}
