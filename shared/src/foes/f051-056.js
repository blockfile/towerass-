/** Floors 51 to 56: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // The Long Carpet
  51: {
    boss: { id: 'chamberlain', radius: 0.75, speed: 4 },
    lesser: [
      { id: 'carpetSnake', name: 'Carpet snake', hp: 1.16, speed: 4.3, radius: 0.58, patterns: ['lash', 'bounds', 'rend'] },
      { id: 'silverBell', name: 'Silver bell', hp: 0.8, speed: 3.1, radius: 0.44, patterns: ['burr', 'ripple', 'dust'] },
    ],
  },
  // Hall of Petitions
  52: {
    boss: { id: 'stamper', radius: 1.68, speed: 2.6 },
    lesser: [
      { id: 'inkQuill', name: 'Ink quill', hp: 0.77, speed: 4.8, radius: 0.38, patterns: ['jabs', 'dive', 'sap'] },
      { id: 'deadLetter', name: 'Dead letter', hp: 1.35, speed: 2.8, radius: 0.65, patterns: ['snap', 'pinch', 'burst'] },
    ],
  },
  // The Dog Gallery
  53: {
    boss: { id: 'goodBoy', radius: 1.54, speed: 4.8 },
    lesser: [
      { id: 'chewedSlipper', name: 'Chewed slipper', hp: 1.1, speed: 4.6, radius: 0.51, patterns: ['gnaw', 'dive', 'hop'] },
      { id: 'prizeRibbon', name: 'Prize ribbon', hp: 0.9, speed: 3.2, radius: 0.46, patterns: ['patter', 'dust', 'lash'] },
    ],
  },
  // The Poisoned Table
  54: {
    boss: { id: 'taster', radius: 0.65, speed: 4.8 },
    lesser: [
      { id: 'sourGrape', name: 'Sour grape', hp: 0.86, speed: 3.1, radius: 0.43, patterns: ['venom', 'spores', 'burst'] },
      { id: 'sugarTongs', name: 'Sugar tongs', hp: 1.14, speed: 4.9, radius: 0.4, patterns: ['pinch', 'jabs', 'ricochet'] },
    ],
  },
  // The Mint
  55: {
    boss: { id: 'mintmaster', radius: 1.65, speed: 3.4 },
    lesser: [
      { id: 'clippedPenny', name: 'Clipped penny', hp: 0.74, speed: 5.2, radius: 0.38, patterns: ['ricochet', 'ram', 'gnaw'] },
      { id: 'countingFrame', name: 'Counting frame', hp: 1.36, speed: 2.3, radius: 0.48, patterns: ['stream', 'fork', 'smash'] },
    ],
  },
  // The Armory of Vows
  56: {
    boss: { id: 'oathkeeper', radius: 0.67, speed: 4 },
    lesser: [
      { id: 'brokenHilt', name: 'Broken hilt', hp: 0.9, speed: 4.3, radius: 0.38, patterns: ['rend', 'ambush', 'whirl'] },
      { id: 'chainGlove', name: 'Chain glove', hp: 1.29, speed: 2.7, radius: 0.67, patterns: ['jabs', 'lash', 'smash'] },
    ],
  },
};
