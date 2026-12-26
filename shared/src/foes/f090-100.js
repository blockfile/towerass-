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
    lesser: [],
  },
  // The Long Fall
  92: {
    boss: { id: 'gravity', radius: 2.1, speed: 2.3 },
    lesser: [],
  },
  // The Choir Unnumbered
  93: {
    boss: { id: 'legion', radius: 1.28, speed: 3.8 },
    lesser: [],
  },
  // The Door Behind the Door
  94: {
    boss: { id: 'secondGatekeeper', radius: 1.07, speed: 2.9 },
    lesser: [],
  },
  // The Mirror That Won
  95: {
    boss: { id: 'victorious', radius: 0.78, speed: 4 },
    lesser: [],
  },
  // The Last Lamp
  96: {
    boss: { id: 'lastFlame', radius: 1.05, speed: 4 },
    lesser: [],
  },
  // The Architect’s Desk
  97: {
    boss: { id: 'draughtsman', radius: 1.71, speed: 3 },
    lesser: [],
  },
  // The First Voice
  98: {
    boss: { id: 'firstVoice', radius: 2.1, speed: 3.2 },
    lesser: [],
  },
  // The Step Before
  99: {
    boss: { id: 'penultimate', radius: 1.68, speed: 3 },
    lesser: [],
  },
  // The Summit
  100: {
    boss: { id: 'theAscendant', radius: 1.6, speed: 3.8 },
    lesser: [],
  },
};
