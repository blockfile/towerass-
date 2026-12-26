/** Floors 68 to 78: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // The Laughing Gate
  68: {
    boss: { id: 'jester', radius: 0.67, speed: 4.8 },
    lesser: [
      { id: 'bananaPeel', name: 'Banana peel', hp: 0.85, speed: 4.9, radius: 0.45, patterns: ['ricochet', 'glob', 'bounds'] },
      { id: 'prankJack', name: 'Prank jack', hp: 1.24, speed: 2.9, radius: 0.56, patterns: ['hop', 'snap', 'ambush'] },
    ],
  },
  // The Broken Dynasty
  69: {
    boss: { id: 'eleventh', radius: 0.92, speed: 3.6 },
    lesser: [
      { id: 'marbleNose', name: 'Marble nose', hp: 1.06, speed: 3.9, radius: 0.48, patterns: ['ram', 'breath', 'dust'] },
      { id: 'malletMite', name: 'Mallet mite', hp: 1.29, speed: 3.3, radius: 0.67, patterns: ['smash', 'jabs', 'hop'] },
    ],
  },
  // Throne of Rain
  70: {
    boss: { id: 'kingRain', radius: 1.32, speed: 3 },
    lesser: [
      { id: 'leakyPail', name: 'Leaky pail', hp: 1.15, speed: 3.1, radius: 0.54, patterns: ['patter', 'glob', 'ripple'] },
      { id: 'weatherVane', name: 'Weather vane', hp: 0.91, speed: 4.7, radius: 0.43, patterns: ['whirl', 'jabs', 'dive'] },
    ],
  },
  // The Trophy Hall
  71: {
    boss: { id: 'huntsman', radius: 0.83, speed: 3 },
    lesser: [
      { id: 'rabbitFoot', name: 'Rabbit foot', hp: 0.92, speed: 5.2, radius: 0.4, patterns: ['bounds', 'ram', 'bite'] },
      { id: 'hungryPlaque', name: 'Hungry plaque', hp: 1.21, speed: 2.8, radius: 0.66, patterns: ['snap', 'burst', 'reap'] },
    ],
  },
  // The Sealed Archive
  72: {
    boss: { id: 'archivist', radius: 0.69, speed: 3.6 },
    lesser: [
      { id: 'blottedPage', name: 'Blotted page', hp: 0.85, speed: 4.6, radius: 0.49, patterns: ['glob', 'venom', 'dive'] },
      { id: 'paperweight', name: 'Paperweight', hp: 1.48, speed: 2.4, radius: 0.66, patterns: ['ripple', 'smash', 'fork'] },
    ],
  },
  // The Dragon’s Pension
  73: {
    boss: { id: 'duchessCinder', radius: 2.03, speed: 3.6 },
    lesser: [
      { id: 'pensionBook', name: 'Pension book', hp: 0.97, speed: 4.1, radius: 0.49, patterns: ['pinch', 'hop', 'sap'] },
      { id: 'chimneyImp', name: 'Chimney imp', hp: 1.12, speed: 3.7, radius: 0.46, patterns: ['breath', 'rend', 'cinder'] },
    ],
  },
  // The Antechamber
  74: {
    boss: { id: 'chamberKnight', radius: 0.96, speed: 2.9 },
    lesser: [
      { id: 'waitingStool', name: 'Waiting stool', hp: 1.22, speed: 3.2, radius: 0.57, patterns: ['ram', 'hop', 'pinch'] },
      { id: 'cobwebMoth', name: 'Cobweb moth', hp: 0.77, speed: 4.8, radius: 0.49, patterns: ['dust', 'spores', 'dive'] },
    ],
  },
  // Throne of Thrones
  75: {
    boss: { id: 'kingOfKings', radius: 1.5, speed: 3 },
    lesser: [
      { id: 'tributeChest', name: 'Tribute chest', hp: 1.42, speed: 3.8, radius: 0.64, patterns: ['bite', 'snap', 'ram'] },
      { id: 'royalStandard', name: 'Royal standard', hp: 0.89, speed: 3.5, radius: 0.39, patterns: ['lash', 'dust', 'fork'] },
    ],
  },
  // The Missing Floor
  76: {
    boss: { id: 'omission', radius: 1.36, speed: 3.6 },
    lesser: [
      { id: 'stairCrab', name: 'Stair crab', hp: 1.18, speed: 4.1, radius: 0.6, patterns: ['pinch', 'ricochet', 'snap'] },
      { id: 'lostDigit', name: 'Lost digit', hp: 0.84, speed: 3.4, radius: 0.4, patterns: ['fork', 'sap', 'dust'] },
    ],
  },
  // A Room, Remembered
  77: {
    boss: { id: 'wrongDetail', radius: 0.71, speed: 3.6 },
    lesser: [
      { id: 'otherSock', name: 'Other sock', hp: 0.78, speed: 5.1, radius: 0.41, patterns: ['ambush', 'gnaw', 'dive'] },
      { id: 'underBed', name: 'Under bed', hp: 1.4, speed: 2.8, radius: 0.69, patterns: ['smash', 'ambush', 'snap'] },
    ],
  },
  // The Teeth of the Hour
  78: {
    boss: { id: 'devourHour', radius: 2.04, speed: 3.2 },
    lesser: [
      { id: 'secondHand', name: 'Second hand', hp: 0.85, speed: 5.3, radius: 0.33, patterns: ['dive', 'jabs', 'bounds'] },
      { id: 'oldMinute', name: 'Old minute', hp: 1.27, speed: 2.5, radius: 0.58, patterns: ['patter', 'sap', 'stream'] },
    ],
  },
};
