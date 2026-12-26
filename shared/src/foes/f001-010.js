/** Floors 1 to 10: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // The Threshold
  1: {
    boss: { id: 'gatekeeper', radius: 0.72, speed: 2.9 },
    lesser: [
      { id: 'cellarRat', name: 'Cellar rat', hp: 0.6, speed: 5, radius: 0.5, patterns: ['gnaw', 'gnaw', 'hop'] },
      { id: 'coldCandle', name: 'Cold candle', hp: 0.75, speed: 2.6, radius: 0.48, patterns: ['cinder', 'cinder', 'gnaw'] },
    ],
  },
  // The Drowned Cistern
  2: {
    boss: { id: 'cisternHeart', radius: 1.43, speed: 2.8 },
    lesser: [
      { id: 'cisternToad', name: 'Cistern toad', hp: 1, speed: 3, radius: 0.68, patterns: ['lash', 'hop', 'hop'] },
      { id: 'drainSnail', name: 'Drain snail', hp: 1.4, speed: 1.5, radius: 0.62, patterns: ['glob', 'lash'] },
    ],
  },
  // The Sunken Barracks
  3: {
    boss: { id: 'sergeantVane', radius: 0.65, speed: 3.6 },
    lesser: [
      { id: 'footlocker', name: 'Biting footlocker', hp: 1.2, speed: 2.8, radius: 0.63, patterns: ['snap', 'hop'] },
      { id: 'barracksCrab', name: 'Barracks crab', hp: 1.3, speed: 3.2, radius: 0.68, patterns: ['pinch', 'pinch', 'smash'] },
    ],
  },
  // Colossus Court
  4: {
    boss: { id: 'colossus', radius: 1.5, speed: 2.3 },
    lesser: [
      { id: 'golem', name: 'Rubble golem', hp: 1.6, speed: 2.1, radius: 0.6, patterns: ['smash'] },
      { id: 'graveCrow', name: 'Court crow', hp: 0.75, speed: 4.6, radius: 0.42, patterns: ['dive', 'gnaw'] },
      { id: 'bellcap', name: 'Grave bellcap', hp: 0.95, speed: 2.2, radius: 0.44, patterns: ['spores', 'spores', 'hop'] },
    ],
  },
  // Stair of Cold Lamps
  5: {
    boss: { id: 'lampkeeper', radius: 0.63, speed: 3 },
    lesser: [
      { id: 'lampMoth', name: 'Lamp moth', hp: 0.7, speed: 4, radius: 0.42, patterns: ['dust', 'gnaw'] },
      { id: 'oilCan', name: 'Oil can', hp: 1.2, speed: 2.6, radius: 0.5, patterns: ['glob', 'stream', 'jabs'] },
    ],
  },
  // Weaver’s Hollow
  6: {
    boss: { id: 'broodmother', radius: 1.5, speed: 3.2 },
    lesser: [
      { id: 'weaver', name: 'Silk weaver', hp: 1, speed: 3.8, radius: 0.6, patterns: ['bite', 'spit'] },
      { id: 'thornling', name: 'Thornling', hp: 0.9, speed: 2.8, radius: 0.5, patterns: ['patter', 'patter', 'lash'] },
    ],
  },
  // The Whispering Mile
  7: {
    boss: { id: 'howlback', radius: 1.16, speed: 4.8 },
    lesser: [
      { id: 'rootboar', name: 'Rootboar', hp: 1.4, speed: 3.6, radius: 0.62, patterns: ['ram', 'ram', 'bite'] },
      { id: 'woodEar', name: 'Wood ear', hp: 1.1, speed: 2.2, radius: 0.5, patterns: ['ripple', 'ripple', 'bite'] },
    ],
  },
  // Shrine of Antlers
  8: {
    boss: { id: 'antlerPriest', radius: 0.65, speed: 3 },
    lesser: [
      { id: 'altarHare', name: 'Altar hare', hp: 0.8, speed: 4.4, radius: 0.5, patterns: ['bounds', 'bounds', 'ripple'] },
      { id: 'antlerOffering', name: 'Antler offering', hp: 1.2, speed: 2.4, radius: 0.55, patterns: ['whirl', 'burr'] },
    ],
  },
  // Where Lanterns Drown
  9: {
    boss: { id: 'lastLantern', radius: 1, speed: 3.6 },
    lesser: [
      { id: 'emptyWaders', name: 'Empty waders', hp: 1.3, speed: 2.6, radius: 0.5, patterns: ['hop', 'smash', 'glob'] },
      { id: 'lampHeron', name: 'Lamp heron', hp: 0.9, speed: 3.8, radius: 0.45, patterns: ['jabs', 'jabs', 'spit'] },
    ],
  },
  // Heart of the Eldergrove
  10: {
    boss: { id: 'eldergrove', radius: 1.3, speed: 2.2 },
    lesser: [
      { id: 'borneHive', name: 'Borne hive', hp: 1.1, speed: 2.4, radius: 0.5, patterns: ['smash', 'venom', 'venom'] },
      { id: 'ringOwl', name: 'Ring owl', hp: 0.9, speed: 4.2, radius: 0.5, patterns: ['dive', 'rend', 'rend'] },
    ],
  },
};
