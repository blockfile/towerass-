/** Floors 57 to 67: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // Hedge of Heirs
  57: {
    boss: { id: 'greenPrince', radius: 1.31, speed: 3.2 },
    lesser: [
      { id: 'gardenShears', name: 'Garden shears', hp: 0.92, speed: 4.7, radius: 0.48, patterns: ['rend', 'pinch', 'dive'] },
      { id: 'runawayUrn', name: 'Runaway urn', hp: 1.4, speed: 2.4, radius: 0.54, patterns: ['spores', 'burr', 'hop'] },
    ],
  },
  // The Whisper Council
  58: {
    boss: { id: 'eighthChair', radius: 1.26, speed: 3 },
    lesser: [
      { id: 'ballotBox', name: 'Ballot box', hp: 1.36, speed: 2.9, radius: 0.66, patterns: ['ram', 'smash', 'snap'] },
      { id: 'gossip', name: 'Gossip', hp: 0.79, speed: 4.6, radius: 0.44, patterns: ['ambush', 'stream', 'sap'] },
    ],
  },
  // The Executioner’s Garden
  59: {
    boss: { id: 'headsman', radius: 0.88, speed: 2.9 },
    lesser: [
      { id: 'thornWhip', name: 'Thorn whip', hp: 0.86, speed: 4.9, radius: 0.46, patterns: ['lash', 'venom', 'rend'] },
      { id: 'choppingBlock', name: 'Chopping block', hp: 1.51, speed: 2.3, radius: 0.63, patterns: ['smash', 'reap', 'hop'] },
    ],
  },
  // Throne of Ash
  60: {
    boss: { id: 'kingAsh', radius: 1.26, speed: 3 },
    lesser: [
      { id: 'oathCandle', name: 'Oath candle', hp: 1, speed: 3.2, radius: 0.4, patterns: ['cinder', 'spores'] },
      { id: 'coalHog', name: 'Coal hog', hp: 1.35, speed: 4.2, radius: 0.61, patterns: ['ram', 'bite', 'breath'] },
    ],
  },
  // The Queue of Ghosts
  61: {
    boss: { id: 'usher', radius: 0.78, speed: 3 },
    lesser: [
      { id: 'velvetRope', name: 'Velvet rope', hp: 1.1, speed: 3.4, radius: 0.48, patterns: ['lash', 'whirl', 'bounds'] },
      { id: 'queueJumper', name: 'Queue jumper', hp: 0.87, speed: 5.3, radius: 0.47, patterns: ['ambush', 'hop', 'gnaw'] },
    ],
  },
  // The Clockwork Nursery
  62: {
    boss: { id: 'nanny', radius: 1.56, speed: 4 },
    lesser: [
      { id: 'woodenDuck', name: 'Wooden duck', hp: 1, speed: 4.2, radius: 0.49, patterns: ['bite', 'ricochet', 'ram'] },
      { id: 'musicBox', name: 'Music box', hp: 1.3, speed: 2.6, radius: 0.57, patterns: ['ripple', 'burst', 'patter'] },
    ],
  },
  // The Painted Battle
  63: {
    boss: { id: 'brushmarshal', radius: 1.06, speed: 4 },
    lesser: [
      { id: 'paintPot', name: 'Paint pot', hp: 1.22, speed: 2.6, radius: 0.54, patterns: ['glob', 'burst', 'ripple'] },
      { id: 'toyCannon', name: 'Toy cannon', hp: 1.1, speed: 3.5, radius: 0.64, patterns: ['ram', 'spit', 'cinder'] },
    ],
  },
  // The Dovecote
  64: {
    boss: { id: 'feathered', radius: 1.53, speed: 4.6 },
    lesser: [
      { id: 'lostParcel', name: 'Lost parcel', hp: 1.2, speed: 4.8, radius: 0.59, patterns: ['hop', 'ram', 'lash'] },
      { id: 'homingSeal', name: 'Homing seal', hp: 0.8, speed: 4.2, radius: 0.4, patterns: ['dive', 'burst', 'stream'] },
    ],
  },
  // The Sleepless Ward
  65: {
    boss: { id: 'insomniac', radius: 0.81, speed: 4 },
    lesser: [
      { id: 'hotWaterBottle', name: 'Hot water bottle', hp: 1.16, speed: 3.4, radius: 0.46, patterns: ['breath', 'glob', 'hop'] },
      { id: 'bedBug', name: 'Bed bug', hp: 0.91, speed: 5.1, radius: 0.56, patterns: ['gnaw', 'ambush', 'venom'] },
    ],
  },
  // The Glass Queen’s Hall
  66: {
    boss: { id: 'glassQueen', radius: 1.08, speed: 3.8 },
    lesser: [
      { id: 'crystalSwan', name: 'Crystal swan', hp: 0.85, speed: 4.7, radius: 0.46, patterns: ['dive', 'jabs', 'fork'] },
      { id: 'chandelier', name: 'Chandelier', hp: 1.28, speed: 2.6, radius: 0.56, patterns: ['cinder', 'burr', 'whirl'] },
    ],
  },
  // The Unpaid Army
  67: {
    boss: { id: 'paymaster', radius: 1.88, speed: 2.3 },
    lesser: [
      { id: 'tinPikeman', name: 'Tin pikeman', hp: 0.89, speed: 4.7, radius: 0.4, patterns: ['jabs', 'dive', 'lash'] },
      { id: 'emptyPurse', name: 'Empty purse', hp: 1.12, speed: 3.3, radius: 0.53, patterns: ['snap', 'sap', 'glob'] },
    ],
  },
};
