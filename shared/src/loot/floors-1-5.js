/** What is found on floors 1 to 5: [id, name, kind, leaning]. The rules, and how to add a name, stand in index.js. */
export default {
  // The Threshold
  1: [
    ['en2.sword', 'Door-bar, sharpened', 'sword', 'atk'],
    ['f1.daggers', 'Hinge and Latch', 'daggers', 'atk'],
    ['f1.staff', 'Gatepost, uprooted', 'staff', 'atk'],
    ['en2.mace', 'The heavy knocker', 'mace', 'atk'],
    ['f1.lute', 'Letterbox with strings', 'lute', 'atk'],
    ['en2.bow', 'Portcullis bow', 'bow', 'atk'],
    ['en2.grimoire', 'Names at the gate', 'grimoire', 'atk'],
    ['en2.knuckles', 'Latchbreakers', 'knuckles', 'atk'],
    ['en.gloves', 'Gate-rope gloves', 'gloves', 'crit'],
    ['en2.ring', 'Empty key ring', 'ring', 'critDmg'],
  ],
  // The Drowned Cistern
  2: [
    ['en2.helmet', 'Soup-kettle helm', 'helmet', 'mana'],
    ['en2.armor', 'Bedroll, buckled on', 'armor', 'hp'],
    ['en.boots', 'Wading boots', 'boots', 'speed'],
    ['f2.necklace', 'The plug, on its chain', 'necklace', 'def'],
    ['en2.artifact', 'Unsigned leave pass', 'artifact', 'crit'],
  ],
  // The Sunken Barracks
  3: [
    ['f3.sword', 'Sword for inspections', 'sword', 'crit'],
    ['en2.daggers', 'The cook’s pair', 'daggers', 'crit'],
    ['en2.staff', 'Sounding pole', 'staff', 'crit'],
    ['f3.mace', 'Bunk post, unscrewed', 'mace', 'crit'],
    ['en2.lute', 'Footlocker lute', 'lute', 'crit'],
    ['f3.bow', 'Sentry recurve', 'bow', 'crit'],
    ['f3.grimoire', 'Roll call of the drowned', 'grimoire', 'crit'],
    ['f3.knuckles', 'Brine wraps', 'knuckles', 'crit'],
    ['en.ring', 'Sergeant’s band', 'ring', 'crit'],
    ['en2.necklace', 'Drill whistle', 'necklace', 'hp'],
  ],
  // Colossus Court
  4: [
    ['en.helmet', 'Dented visor', 'helmet', 'hp'],
    ['en.armor', 'Barracks mail', 'armor', 'def'],
    ['en2.gloves', 'Winch-hand gauntlets', 'gloves', 'speed'],
    ['en2.boots', 'Night-watch hobnails', 'boots', 'def'],
    ['f4.artifact', 'One stone left over', 'artifact', 'critDmg'],
  ],
  // Stair of Cold Lamps
  5: [
    ['en.sword', 'Sentry’s blade', 'sword', 'atk'],
    ['en.daggers', 'Drainwater knives', 'daggers', 'atk'],
    ['en.staff', 'Lampkeeper’s staff', 'staff', 'atk'],
    ['en.mace', 'Chapel mace', 'mace', 'atk'],
    ['en.lute', 'Watchman’s lute', 'lute', 'atk'],
    ['en.bow', 'Lamplight bow', 'bow', 'atk'],
    ['en.grimoire', 'The Lampkeeper’s grimoire', 'grimoire', 'atk'],
    ['en.knuckles', 'Lamplight knuckles', 'knuckles', 'atk'],
    ['en.necklace', 'Cold-lamp pendant', 'necklace', 'mana'],
    ['en.artifact', 'Unlit wick', 'artifact', 'atk'],
  ],
};
