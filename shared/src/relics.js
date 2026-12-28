/**
 * Relics: what each boss leaves behind, one of its own for every floor, and the powers they have.
 *
 * A power is one whole share of a mod, or half a share of two. Mods are those of passive skills (see modsOf() in build.js) and
 * mean the same here. Ordinary rings start at 60% of a share. Other unbound items gain half a share at Epic and a full share at Legendary.
 * Shares are small on purpose: a hero wears eight pieces, and with the best power for the job on every one of them all eight
 * together are worth about a tenth more damage, or a tenth more to live on.
 *
 *   share  what one whole share is worth
 *   words  what the player reads
 *   good   the classes that have a use for it; left out when everybody does
 */
const pct = (v) => `${Math.round(v * 1000) / 10}%`;

export const POWERS = {
  cooldown: { share: .05, words: v => `${pct(v)} shorter skill cooldowns` },
  castSpeed: { share: .06, words: v => `${pct(v)} shorter cast times` },
  ranged: { share: .035, words: v => `${pct(v)} more physical projectile damage`, good: ['assassin', 'archer'] },
  hpPct: { share: 0.016, words: (v) => `${pct(v)} more HP` },
  defPct: { share: 0.03, words: (v) => `${pct(v)} more defense` },
  manaPct: { share: 0.04, words: (v) => `${pct(v)} more mana` },
  atkPct: { share: 0.012, words: (v) => `${pct(v)} more ATK and M.ATK` },
  physicalAtkPct: { share: 0.012, words: (v) => `${pct(v)} more ATK`, good: ['warrior', 'assassin', 'archer'] },
  matkPct: { share: 0.012, words: (v) => `${pct(v)} more M.ATK`, good: ['mage', 'necromancer'] },
  crit: { share: 1.2, words: (v) => `${v} points more critical chance` },
  critDmg: { share: 4, words: (v) => `${v} points more critical damage` },
  speed: { share: 3, words: (v) => `${v} more speed` },
  poise: { share: 0.06, words: (v) => `blows fill the Break bar ${pct(v)} faster` },
  vsBroken: { share: 0.06, words: (v) => `${pct(v)} more damage to broken enemies` },
  vsStatus: { share: 0.016, words: (v) => `${pct(v)} more damage to enemies with any harmful effect` },
  riposte: { share: 0.16, words: (v) => `a parry strikes back for ${pct(v)} damage` },
  focusBonus: { share: 0.03, words: (v) => `Focus gives ${pct(v)} more damage` },
  perfectMana: { share: 0.02, words: (v) => `a perfect dodge or parry restores ${pct(v)} of your mana` },
  perfectHaste: { share: 0.1, words: (v) => `a perfect dodge or parry takes ${v} s off every cooldown` },
  regenMana: { share: 0.06, words: (v) => `mana comes back ${pct(v)} faster` },
  dot: { share: 0.04, words: (v) => `poison, burning and bleeding do ${pct(v)} more damage`, good: ['warrior', 'assassin', 'mage', 'archer', 'necromancer'] },
  vsSlow: { share: 0.02, words: (v) => `${pct(v)} more damage to slowed or frozen enemies`, good: ['warrior', 'assassin', 'mage', 'bard', 'archer', 'necromancer'] },
  buffTime: { share: 0.04, words: (v) => `what you give to others lasts ${pct(v)} longer`, good: ['warrior', 'mage', 'cleric', 'bard', 'necromancer'] },
  healing: { share: 0.03, words: (v) => `your healing is ${pct(v)} stronger`, good: ['cleric', 'bard'] },
  overheal: { share: 0.08, words: (v) => `${pct(v)} of the healing beyond full HP becomes a shield`, good: ['cleric', 'bard'] },
  songRange: { share: 0.8, words: (v) => `songs reach ${v} m further`, good: ['bard'] },
  beat: { share: 0.04, words: (v) => `for 6 s after a perfect dodge or parry your songs are ${pct(v)} stronger`, good: ['bard'] },
};

/** From the first floor to the last: [boss, name, slot, leaning, power]. */
export const RELIC_ROWS = [
  // The Forgotten Entrance
  ['gatekeeper', 'The First Key', 'artifact', 'critDmg', 'vsBroken'],
  ['cisternHeart', 'What it could not keep down', 'ring', 'crit', 'hpPct defPct'],
  ['sergeantVane', 'The forty-first helmet', 'helmet', 'hp', 'defPct riposte'],
  ['colossus', 'Headstone, worn', 'armor', 'hp', 'hpPct poise'],
  ['lampkeeper', 'Cold flame', 'necklace', 'mana', 'manaPct'],
  // Forest of Echoes
  ['broodmother', 'Cat’s cradle', 'gloves', 'crit', 'crit vsStatus'],
  ['howlback', 'The last thing it ate', 'boots', 'speed', 'speed atkPct'],
  ['antlerPriest', 'Antlers for an absent moon', 'helmet', 'mana', 'defPct regenMana'],
  ['lastLantern', 'The light you followed', 'artifact', 'crit', 'focusBonus speed'],
  ['eldergrove', 'Heart of the Eldergrove', 'armor', 'hp', 'hpPct'],
  // The Crimson Wastes
  ['sunder', 'The first crack', 'ring', 'critDmg', 'vsBroken poise'],
  ['pilgrimKing', 'The shoes he carried', 'boots', 'speed', 'speed hpPct'],
  ['ashwing', 'Kite string, cut', 'necklace', 'mana', 'regenMana speed'],
  ['tribune', 'Wig of salt', 'helmet', 'crit', 'vsStatus defPct'],
  ['marrowwyrm', 'Ribs from anywhere', 'armor', 'hp', 'hpPct critDmg'],
  ['glasswright', 'The gloves that dropped the sky', 'gloves', 'speed', 'critDmg vsBroken'],
  ['parchedOne', 'The last drop', 'ring', 'mana', 'perfectMana'],
  ['warlordKesh', 'The march after the war', 'boots', 'def', 'atkPct defPct'],
  ['mesaQueen', 'Crown with nine hundred heirs', 'helmet', 'mana', 'buffTime'],
  ['embermaw', 'Embermaw’s tooth', 'artifact', 'atk', 'atkPct'],
  // Abyssal Kingdom
  ['tidewarden', 'The sea’s collar', 'necklace', 'def', 'poise defPct'],
  ['kindLight', 'The kind light’s proposal', 'ring', 'mana', 'regenMana focusBonus'],
  ['cantor', 'Vestment of held breath', 'armor', 'def', 'songRange'],
  ['mudlark', 'The thing you lost', 'artifact', 'critDmg', 'perfectMana perfectHaste'],
  ['anvilhead', 'What the sea sat on', 'helmet', 'hp', 'hpPct riposte'],
  ['oysterEye', 'The pearl that told', 'necklace', 'mana', 'vsStatus manaPct'],
  ['ladyUndine', 'The hand she offers', 'gloves', 'speed', 'riposte speed'],
  ['kelpFather', 'Worn through at the knees', 'boots', 'hp', 'healing'],
  ['longTeeth', 'The step that moved', 'ring', 'crit', 'speed crit'],
  ['kingBelow', 'Crown of the drowned', 'helmet', 'crit', 'defPct'],
  // The Frozen Dominion
  ['rimefang', 'A name, still warm', 'artifact', 'crit', 'hpPct focusBonus'],
  ['censor', 'Eleven thousand, so far', 'gloves', 'crit', 'crit critDmg'],
  ['admiralHoar', 'Coat for the day it thaws', 'armor', 'def', 'defPct perfectMana'],
  ['lateSelf', 'The ring on your other hand', 'ring', 'critDmg', 'focusBonus critDmg'],
  ['hallfather', 'When all this was grass', 'boots', 'hp', 'hpPct vsStatus'],
  ['avalanche', 'Snow that has not landed', 'helmet', 'hp', 'poise critDmg'],
  ['loomMother', 'Loose end of the sky', 'necklace', 'mana', 'manaPct perfectHaste'],
  ['bellringer', 'The second stroke', 'artifact', 'atk', 'riposte'],
  ['skyrend', 'Scratches on the ceiling', 'gloves', 'atk', 'atkPct vsBroken'],
  ['winterQueen', 'Her favourite season', 'ring', 'crit', 'vsSlow'],
  // The Celestial Ruins
  ['noonday', 'A hat for the second noon', 'helmet', 'mana', 'focusBonus manaPct'],
  ['gardener', 'Apron full of small moons', 'armor', 'hp', 'regenMana hpPct'],
  ['orionHusk', 'Three stars from his belt', 'necklace', 'hp', 'crit'],
  ['abbessNil', 'Slippers that never touched down', 'boots', 'speed', 'speed perfectMana'],
  ['coalheart', 'Still too hot to wear', 'ring', 'critDmg', 'atkPct critDmg'],
  ['stoker', 'The lid of the star', 'artifact', 'critDmg', 'dot vsSlow'],
  ['rubricant', 'Red to the wrist', 'gloves', 'atk', 'atkPct vsStatus'],
  ['stairWyrm', 'The stair, shed', 'armor', 'def', 'defPct speed'],
  ['ninefold', 'Nine faces, one opinion', 'helmet', 'mana', 'healing buffTime'],
  ['regentOfNothing', 'Wings of the vacant heaven', 'boots', 'speed', 'speed'],
  // The Domain of Kings
  ['chamberlain', 'Black-edged invitation', 'artifact', 'crit', 'vsBroken crit'],
  ['stamper', 'Forty thousand refusals', 'armor', 'def', 'defPct vsBroken'],
  ['goodBoy', 'Collar of a very good dog', 'necklace', 'hp', 'hpPct perfectHaste'],
  ['taster', 'The taster’s last course', 'ring', 'critDmg', 'vsStatus critDmg'],
  ['mintmaster', 'Heads, every time', 'helmet', 'crit', 'crit hpPct'],
  ['oathkeeper', 'The hand he swore with', 'gloves', 'atk', 'riposte atkPct'],
  ['greenPrince', 'Christening gown, let out', 'armor', 'hp', 'hpPct perfectMana'],
  ['eighthChair', 'The vote nobody cast', 'artifact', 'atk', 'buffTime overheal'],
  ['headsman', 'An apology to your neck', 'necklace', 'def', 'critDmg defPct'],
  ['kingAsh', 'Hands of ash', 'gloves', 'crit', 'dot'],
  ['usher', 'One step a year', 'boots', 'def', 'defPct manaPct'],
  ['nanny', 'A lullaby, overwound', 'artifact', 'critDmg', 'beat'],
  ['brushmarshal', 'A victory, repainted', 'helmet', 'hp', 'atkPct focusBonus'],
  ['feathered', 'Your letter, opened', 'necklace', 'mana', 'manaPct regenMana'],
  ['insomniac', 'The eye that will not close', 'ring', 'mana', 'perfectMana crit'],
  ['glassQueen', 'Held together with gold', 'armor', 'hp', 'overheal'],
  ['paymaster', 'The fist that kept the wages', 'gloves', 'atk', 'atkPct poise'],
  ['jester', 'The same joke, twice', 'boots', 'speed', 'speed perfectHaste'],
  ['eleventh', 'The face they left him', 'helmet', 'crit', 'defPct crit'],
  ['kingRain', 'Rain, collected', 'necklace', 'mana', 'regenMana'],
  ['huntsman', 'Room for one more', 'artifact', 'crit', 'vsStatus vsBroken'],
  ['archivist', 'The wedding that never happened', 'ring', 'mana', 'manaPct critDmg'],
  ['duchessCinder', 'Evening gloves, for claws', 'gloves', 'speed', 'critDmg'],
  ['chamberKnight', 'Polished while waiting', 'armor', 'def', 'defPct perfectHaste'],
  ['kingOfKings', 'The footstool', 'boots', 'def', 'poise'],
  // The Unknown Realm
  ['omission', 'The missing link', 'necklace', 'hp', 'perfectHaste crit'],
  ['wrongDetail', 'Your cup, nearly', 'artifact', 'atk', 'manaPct perfectMana'],
  ['devourHour', 'The year it took', 'ring', 'critDmg', 'perfectHaste critDmg'],
  ['overtow', 'A hat against rising rain', 'helmet', 'mana', 'regenMana perfectMana'],
  ['proof', 'Proof that you have six fingers', 'gloves', 'crit', 'crit atkPct'],
  ['grandmother', 'Something she knitted you', 'armor', 'hp', 'healing overheal'],
  ['hush', 'Footsteps, removed', 'boots', 'speed', 'speed vsStatus'],
  ['maybeTree', 'A yes, in bud', 'necklace', 'mana', 'regenMana vsStatus'],
  ['packOfOne', 'A howl from every side', 'artifact', 'critDmg', 'songRange buffTime'],
  ['firstAscender', 'Ysolde’s warning', 'ring', 'crit', 'focusBonus'],
  ['fifthCorner', 'Tricorn with five corners', 'helmet', 'crit', 'crit riposte'],
  ['cartographer', 'The hand that drew you', 'gloves', 'speed', 'focusBonus vsStatus'],
  ['sorrowEngine', 'A tear, machined', 'necklace', 'mana', 'regenMana poise'],
  ['farSide', 'First steps on the far side', 'boots', 'speed', 'speed manaPct'],
  ['finalVerdict', 'The robe that rose for you', 'armor', 'def', 'defPct focusBonus'],
  ['sunSwallower', 'Heartburn', 'artifact', 'atk', 'regenMana atkPct'],
  ['gravity', 'Everything falls toward it', 'ring', 'crit', 'poise crit'],
  ['legion', 'Room in here for all of us', 'helmet', 'hp', 'hpPct vsBroken'],
  ['secondGatekeeper', 'The last keyhole', 'necklace', 'def', 'perfectHaste'],
  ['victorious', 'The boots that walked out', 'boots', 'speed', 'speed critDmg'],
  ['lastFlame', 'Hands around the last light', 'gloves', 'crit', 'focusBonus perfectMana'],
  ['draughtsman', 'Coat, half erased', 'armor', 'hp', 'hpPct manaPct'],
  ['firstVoice', 'The word before the echo', 'ring', 'mana', 'songRange beat'],
  ['penultimate', 'The crown he set down', 'helmet', 'hp', 'vsStatus'],
  ['theAscendant', 'What the Tower held', 'artifact', 'atk', 'atkPct hpPct'],
];

/** What a power does, in the words of the skills. */
export function powerWords(power) {
  const text = Object.entries(power).map(([mod, v]) => POWERS[mod].words(v)).join(', and ');
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}
/** The classes that have a use for every part of a power, or null when that is everybody. */
export function powerFits(power) {
  const lists = Object.keys(power).map((mod) => POWERS[mod].good).filter(Boolean);
  return lists.length ? lists.reduce((a, b) => a.filter((c) => b.includes(c))) : null;
}

/** 'speed hpPct' => { speed: 1.5, hpPct: 0.008 }. `shares` are divided among the mods. */
export function powerFrom(text, shares = 1) {
  const mods = text.split(' ');
  return Object.fromEntries(mods.map((mod) => [mod, Math.round(((POWERS[mod].share * shares) / mods.length) * 1e4) / 1e4]));
}
