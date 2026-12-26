/** Floors 11 to 20: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // The Red Door
  11: {
    boss: { id: 'sunder', radius: 1.32, speed: 3.4 },
    lesser: [
      { id: 'welcomeMat', name: 'Welcome mat', hp: 1, speed: 3.6, radius: 0.75, patterns: ['snap', 'ricochet', 'dust'] },
      { id: 'illFittingKey', name: 'Ill-fitting key', hp: 1.1, speed: 2.8, radius: 0.5, patterns: ['jabs', 'jabs', 'reap'] },
    ],
  },
  // Pilgrim’s Mistake
  12: {
    boss: { id: 'pilgrimKing', radius: 0.68, speed: 3 },
    lesser: [
      { id: 'wrongSignpost', name: 'Wrong signpost', hp: 1.2, speed: 2.8, radius: 0.6, patterns: ['fork', 'fork', 'whirl'] },
      { id: 'lostSandal', name: 'Lost sandal', hp: 0.8, speed: 4.6, radius: 0.65, patterns: ['bounds', 'bounds', 'bite'] },
    ],
  },
  // Kite Graves
  13: {
    boss: { id: 'ashwing', radius: 1.26, speed: 4.6 },
    lesser: [
      { id: 'graveKite', name: 'Grave kite', hp: 0.7, speed: 4, radius: 0.6, patterns: ['dive', 'dive', 'lash'] },
      { id: 'groundedCoffin', name: 'Grounded coffin', hp: 1.4, speed: 2.6, radius: 0.85, patterns: ['snap', 'snap', 'sap'] },
    ],
  },
  // The Salt Tribunal
  14: {
    boss: { id: 'tribune', radius: 1.5, speed: 2.3 },
    lesser: [
      { id: 'peekingScales', name: 'Peeking scales', hp: 1, speed: 3.4, radius: 0.75, patterns: ['pinch', 'pinch', 'sap'] },
      { id: 'pickledJury', name: 'Pickled jury', hp: 1.3, speed: 2.2, radius: 0.85, patterns: ['stream', 'burst', 'smash'] },
    ],
  },
  // Marrow Dunes
  15: {
    boss: { id: 'marrowwyrm', radius: 1.44, speed: 3.2 },
    lesser: [
      { id: 'sandcastle', name: 'Sandcastle', hp: 1.6, speed: 2, radius: 0.85, patterns: ['glob', 'patter', 'smash'] },
      { id: 'wishbone', name: 'Wishbone', hp: 0.8, speed: 4.4, radius: 0.6, patterns: ['rend', 'rend', 'bounds'] },
    ],
  },
  // The Glass Furnace
  16: {
    boss: { id: 'glasswright', radius: 1.2, speed: 2.6 },
    lesser: [
      { id: 'hungryTongs', name: 'Hungry tongs', hp: 1.1, speed: 3.6, radius: 0.55, patterns: ['pinch', 'pinch', 'cinder'] },
      { id: 'misblownSwan', name: 'Misblown swan', hp: 0.7, speed: 4.2, radius: 0.5, patterns: ['jabs', 'jabs', 'burst'] },
    ],
  },
  // Thirst
  17: {
    boss: { id: 'parchedOne', radius: 0.69, speed: 4 },
    lesser: [
      { id: 'runawayWaterskin', name: 'Runaway waterskin', hp: 0.8, speed: 4.5, radius: 0.55, patterns: ['stream', 'stream', 'smash'] },
      { id: 'wellRope', name: 'Well rope', hp: 1.2, speed: 2.6, radius: 0.5, patterns: ['lash', 'lash', 'snap'] },
    ],
  },
  // Banner Field
  18: {
    boss: { id: 'warlordKesh', radius: 0.77, speed: 2.9 },
    lesser: [
      { id: 'beatenDrum', name: 'Beaten drum', hp: 1.4, speed: 2.4, radius: 0.6, patterns: ['ripple', 'ripple', 'smash'] },
      { id: 'tugOfWar', name: 'Tug of war', hp: 1, speed: 4, radius: 0.8, patterns: ['whirl', 'whirl', 'ricochet'] },
    ],
  },
  // The Hollow Mesa
  19: {
    boss: { id: 'mesaQueen', radius: 1.58, speed: 3.2 },
    lesser: [
      { id: 'nineHundredth', name: 'Nine hundredth daughter', hp: 0.9, speed: 4.4, radius: 0.65, patterns: ['gnaw', 'gnaw', 'ram'] },
      { id: 'organCactus', name: 'Organ cactus', hp: 1.5, speed: 2, radius: 0.7, patterns: ['burr', 'burr', 'smash'] },
    ],
  },
  // Throat of the Wastes
  20: {
    boss: { id: 'embermaw', radius: 1.61, speed: 3.6 },
    lesser: [
      { id: 'hungryTent', name: 'Hungry tent', hp: 1.4, speed: 2.2, radius: 0.75, patterns: ['snap', 'snap', 'dust'] },
      { id: 'turnedWindsock', name: 'Turned windsock', hp: 0.8, speed: 3.8, radius: 0.5, patterns: ['breath', 'breath', 'dive'] },
    ],
  },
};
