/**
 * A named item carries the same build through drops, trades and enhancements.
 * The column order is also the unlock order for secondary stats.
 * Recommended classes describe the build. Only weapons restrict equipping.
 */
const rings = {
  // prefix      affinity    signature             first attribute
  en2: ['assassin', 'critDmg', 'crit'],
  en: ['warrior', 'poise', 'atk'],
  fo2: ['mage', 'cooldown', 'matk'],
  f8: ['archer', 'ranged', 'speed'],
  fo: ['cleric', 'healing', 'mana'],
  f12: ['bard', 'songRange', 'speed'],
  f14: ['assassin', 'vsStatus', 'critDmg'],
  wa: ['warrior', 'hpPct', 'def'],
  wa2: ['archer', 'perfectHaste', 'crit'],
  f20: ['necromancer', 'castSpeed', 'mana'],
  f22: ['cleric', 'overheal', 'matk'],
  ab2: ['bard', 'beat', 'mana'],
  ab: ['mage', 'matkPct', 'matk'],
  f28: ['archer', 'vsSlow', 'atk'],
  f29: ['assassin', 'speed', 'crit'],
  fr: ['warrior', 'riposte', 'def'],
  fr2: ['archer', 'ranged', 'crit'],
  f36: ['bard', 'cooldown', 'speed'],
  f38: ['assassin', 'physicalAtkPct', 'critDmg'],
  f40: ['mage', 'vsSlow', 'matk'],
  ce2: ['cleric', 'buffTime', 'mana'],
  ce: ['necromancer', 'cooldown', 'mana'],
  f45: ['monk', 'cooldown', 'atk'],
  f48: ['archer', 'speed', 'atk'],
  f50: ['cleric', 'cooldown', 'matk'],
  ki2: ['bard', 'buffTime', 'mana'],
  f54: ['cleric', 'regenMana', 'mana'],
  f56: ['warrior', 'defPct', 'hp'],
  f57: ['archer', 'critDmg', 'crit'],
  f59: ['assassin', 'dot', 'atk'],
  f62: ['mage', 'castSpeed', 'matk'],
  f64: ['monk', 'perfectHaste', 'def'],
  f66: ['archer', 'vsBroken', 'speed'],
  f68: ['bard', 'songRange', 'mana'],
  f70: ['mage', 'regenMana', 'matk'],
  f71: ['assassin', 'cooldown', 'speed'],
  ki: ['warrior', 'vsBroken', 'atk'],
  un: ['necromancer', 'matkPct', 'mana'],
  f78: ['assassin', 'dot', 'critDmg'],
  un2: ['cleric', 'healing', 'matk'],
  f82: ['bard', 'beat', 'speed'],
  f84: ['assassin', 'critDmg', 'atk'],
  f85: ['cleric', 'overheal', 'mana'],
  f87: ['archer', 'ranged', 'atk'],
  f90: ['mage', 'castSpeed', 'speed'],
  f92: ['archer', 'cooldown', 'crit'],
  f94: ['warrior', 'riposte', 'hp'],
  f96: ['cleric', 'castSpeed', 'matk'],
  f98: ['bard', 'buffTime', 'speed'],
  f99: ['mage', 'cooldown', 'speed'],
};

const training = {
  monk: ['mana', 'atk', 'speed', 'hp', 'def', 'cdr'],
  assassin: ['crit', 'critDmg', 'speed', 'atk', 'hp', 'def'],
  warrior: ['atk', 'def', 'hp', 'speed', 'crit', 'critDmg'],
  archer: ['atk', 'speed', 'crit', 'critDmg', 'mana', 'hp'],
  mage: ['matk', 'mana', 'cdr', 'speed', 'hp', 'def'],
  necromancer: ['matk', 'cdr', 'mana', 'speed', 'hp', 'def'],
  cleric: ['matk', 'mana', 'hp', 'cdr', 'def', 'speed', 'atk'],
  bard: ['speed', 'mana', 'matk', 'hp', 'def', 'atk'],
};
const weapons = {
  knuckles: ['monk', { atk: 'poise', crit: 'perfectMana', speed: 'regenMana' }],
  sword: ['warrior', { atk: 'poise', crit: 'vsBroken', speed: 'riposte' }],
  daggers: ['assassin', { atk: 'dot', crit: 'critDmg', speed: 'cooldown' }],
  grimoire: ['necromancer', { atk: 'matkPct', crit: 'castSpeed', speed: 'vsStatus' }],
  staff: ['mage', { atk: 'matkPct', crit: 'castSpeed', speed: 'cooldown' }],
  mace: ['cleric', { atk: 'healing', crit: 'overheal', speed: 'castSpeed' }],
  lute: ['bard', { atk: 'buffTime', crit: 'beat', speed: 'songRange' }],
  bow: ['archer', { atk: 'ranged', crit: 'critDmg', speed: 'vsSlow' }],
};
// Ordinary gear retains its original leaning, with combinations tailored to the slot.
const signatures = {
  helmet: { hp: 'hpPct', mana: 'castSpeed', crit: 'critDmg' },
  armor: { hp: 'defPct', def: 'hpPct', speed: 'speed' },
  gloves: { crit: 'critDmg', atk: 'poise', speed: 'cooldown' },
  boots: { hp: 'perfectMana', def: 'defPct', speed: 'perfectHaste' },
  necklace: { hp: 'hpPct', def: 'defPct', mana: 'regenMana' },
  artifact: { crit: 'crit', critDmg: 'vsBroken', atk: 'cooldown' },
};
const extras = {
  hp: ['def', 'mana', 'speed', 'cdr', 'hp', 'crit'],
  def: ['hp', 'speed', 'mana', 'cdr', 'crit', 'atk'],
  mana: ['matk', 'cdr', 'speed', 'hp', 'def', 'mana'],
  speed: ['crit', 'atk', 'critDmg', 'hp', 'def', 'mana'],
  crit: training.assassin, critDmg: training.assassin, atk: training.warrior,
};

// Named alternatives for slots whose ordinary patterns all grant physical attack.
const focuses = {
  'en2.gloves': 'cooldown', 'ab2.gloves': 'regenMana', 'f27.gloves': 'castSpeed',
  'fr2.gloves': 'vsSlow', 'ce2.gloves': 'castSpeed', 'f52.gloves': 'cooldown',
  'f64.gloves': 'castSpeed', 'f76.gloves': 'regenMana', 'f82.gloves': 'castSpeed',
  'f92.gloves': 'cooldown', 'un2.gloves': 'matkPct',
  'en.artifact': 'regenMana', 'f12.artifact': 'cooldown', 'f30.artifact': 'castSpeed',
  'f35.artifact': 'vsSlow', 'f42.artifact': 'regenMana', 'f47.artifact': 'matkPct',
  'f54.artifact': 'castSpeed', 'f66.artifact': 'vsBroken', 'f74.artifact': 'cooldown',
  'f80.artifact': 'castSpeed', 'f86.artifact': 'cooldown', 'f91.artifact': 'matkPct',
  'f98.artifact': 'castSpeed',
};

export function traitsOf(t) {
  if (focuses[t.id]) {
    const weights = t.slot === 'gloves' ? { matk: .86, speed: .9 } : { matk: .81, mana: .55 };
    return { affinity: 'mage', signature: focuses[t.id], order: training.mage, weights };
  }
  if (t.weapon) {
    const [affinity, powers] = weapons[t.weapon];
    return { affinity, signature: powers[t.lean], order: training[affinity] };
  }
  if (t.slot === 'ring' && !t.boss) {
    const [affinity, signature, main] = rings[t.id.split('.')[0]];
    return { affinity, signature, main, order: training[affinity] };
  }
  return { signature: signatures[t.slot]?.[t.lean], order: extras[t.lean] };
}
