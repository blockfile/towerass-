/** Floors 90 to 100: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // The Court of Ends
  90: {
    boss: { id: 'finalVerdict', radius: 0.93, speed: 3 },
    lesser: [
      { id: 'looseEnd', name: 'Loose end', hp: 0.8, speed: 4.6, radius: 0.55, patterns: ['ricochet', 'ricochet', 'jabs'] },
      { id: 'lastCurtain', name: 'Last curtain', hp: 1.3, speed: 2.6, radius: 0.7, patterns: ['ambush', 'ambush', 'sap'] },
    ],
  },
  // The Swallowed Sun
  91: {
    boss: { id: 'sunSwallower', radius: 2.1, speed: 3.6 },
    lesser: [
      { id: 'burntToast', name: 'Burnt toast', hp: 0.94, speed: 4.4, radius: 0.41, patterns: ['ram', 'snap', 'cinder'] },
      { id: 'daylightThief', name: 'Daylight thief', hp: 0.83, speed: 4.6, radius: 0.47, patterns: ['ambush', 'dust', 'breath'] },
    ],
  },
  // The Long Fall
  92: {
    boss: { id: 'gravity', radius: 2.1, speed: 2.3 },
    lesser: [
      { id: 'fallingStar', name: 'Falling star', hp: 0.77, speed: 5, radius: 0.42, patterns: ['dive', 'burst', 'cinder'] },
      { id: 'ballAndChain', name: 'Ball and chain', hp: 1.42, speed: 2.8, radius: 0.56, patterns: ['whirl', 'reap', 'ram'] },
    ],
  },
  // The Choir Unnumbered
  93: {
    boss: { id: 'legion', radius: 1.28, speed: 3.8 },
    lesser: [
      { id: 'pitchPipe', name: 'Pitch pipe', hp: 1.04, speed: 4.2, radius: 0.38, patterns: ['breath', 'jabs', 'fork'] },
      { id: 'chorusLine', name: 'Chorus line', hp: 0.98, speed: 3.1, radius: 0.42, patterns: ['stream', 'ripple', 'burr'] },
    ],
  },
  // The Door Behind the Door
  94: {
    boss: { id: 'secondGatekeeper', radius: 1.07, speed: 2.9 },
    lesser: [
      { id: 'doorstop', name: 'Doorstop', hp: 1.25, speed: 3.2, radius: 0.59, patterns: ['ram', 'jabs', 'smash'] },
      { id: 'peephole', name: 'Peephole', hp: 0.82, speed: 4.1, radius: 0.46, patterns: ['ambush', 'fork', 'spit'] },
    ],
  },
  // The Mirror That Won
  95: {
    boss: { id: 'victorious', radius: 0.78, speed: 4 },
    lesser: [
      { id: 'shardSkater', name: 'Shard skater', hp: 0.75, speed: 5.2, radius: 0.42, patterns: ['ricochet', 'rend', 'dive'] },
      { id: 'polishingCloth', name: 'Polishing cloth', hp: 1.1, speed: 3.2, radius: 0.56, patterns: ['dust', 'sap', 'whirl'] },
    ],
  },
  // The Last Lamp
  96: {
    boss: { id: 'lastFlame', radius: 1.05, speed: 4 },
    lesser: [
      { id: 'wickWorm', name: 'Wick worm', hp: 0.87, speed: 4.5, radius: 0.38, patterns: ['bite', 'lash', 'cinder'] },
      { id: 'oilSlick', name: 'Oil slick', hp: 1.24, speed: 3.1, radius: 0.62, patterns: ['venom', 'glob', 'ram'] },
    ],
  },
  // The Architect’s Desk
  97: {
    boss: { id: 'draughtsman', radius: 1.71, speed: 3 },
    lesser: [
      { id: 'inkSpill', name: 'Ink spill', hp: 0.93, speed: 4, radius: 0.56, patterns: ['glob', 'sap', 'hop'] },
      { id: 'foldedPlan', name: 'Folded plan', hp: 1.02, speed: 3.8, radius: 0.45, patterns: ['lash', 'jabs', 'burst'] },
    ],
  },
  // The First Voice
  98: {
    boss: { id: 'firstVoice', radius: 1.5, speed: 3.2 },
    lesser: [
      { id: 'echoSeed', name: 'Echo seed', hp: 0.95, speed: 4.7, radius: 0.53, patterns: ['bite', 'bounds', 'fork'] },
      { id: 'hollowReed', name: 'Hollow reed', hp: 1.27, speed: 2.6, radius: 0.49, patterns: ['breath', 'patter', 'stream'] },
    ],
  },
  // The Step Before
  99: {
    boss: { id: 'penultimate', radius: 1.68, speed: 3 },
    lesser: [
      { id: 'bentCane', name: 'Bent cane', hp: 0.88, speed: 4.7, radius: 0.3, patterns: ['lash', 'ambush', 'ricochet'] },
      { id: 'spareStep', name: 'Spare step', hp: 1.41, speed: 2.6, radius: 0.6, patterns: ['smash', 'hop', 'dust'] },
    ],
  },
  // The Summit
  100: {
    boss: { id: 'theAscendant', radius: 1.6, speed: 3.8 },
    lesser: [
      { id: 'lastSeal', name: 'Last seal', hp: 1.09, speed: 3.8, radius: 0.44, patterns: ['burr', 'burst', 'sap'] },
      { id: 'firstStone', name: 'First stone', hp: 1.43, speed: 3.5, radius: 0.66, patterns: ['ram', 'ripple', 'snap'] },
    ],
  },
};
