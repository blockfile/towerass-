/** Floors 41 to 50: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // The Broken Meridian
  41: {
    boss: { id: 'noonday', radius: 1.13, speed: 3 },
    lesser: [
      { id: 'sundialShark', name: 'Sundial shark', hp: 1, speed: 4.6, radius: 0.75, patterns: ['bite', 'ricochet', 'reap'] },
      { id: 'secondLunch', name: 'Second lunch', hp: 1.3, speed: 2.8, radius: 0.75, patterns: ['snap', 'snap', 'glob'] },
    ],
  },
  // Garden of Small Moons
  42: {
    boss: { id: 'gardener', radius: 1.3, speed: 2.2 },
    lesser: [
      { id: 'moonMole', name: 'Moon mole', hp: 0.9, speed: 3.8, radius: 0.7, patterns: ['ambush', 'hop', 'pinch'] },
      { id: 'gardenGnome', name: 'Garden gnome', hp: 1.2, speed: 2.8, radius: 0.55, patterns: ['lash', 'lash', 'whirl'] },
    ],
  },
  // Hall of Constellations
  43: {
    boss: { id: 'orionHusk', radius: 0.8, speed: 3.6 },
    lesser: [
      { id: 'twoStarDog', name: 'Two-star dog', hp: 0.9, speed: 4.8, radius: 0.7, patterns: ['lash', 'gnaw', 'ricochet'] },
      { id: 'littleDipper', name: 'Little dipper', hp: 1.2, speed: 3, radius: 0.65, patterns: ['glob', 'glob', 'ripple'] },
    ],
  },
  // The Weightless Chapel
  44: {
    boss: { id: 'abbessNil', radius: 0.63, speed: 3.6 },
    lesser: [
      { id: 'pew', name: 'Pew', hp: 1.3, speed: 2.8, radius: 0.8, patterns: ['stream', 'spit', 'smash'] },
      { id: 'churchMouse', name: 'Church mouse', hp: 0.9, speed: 3.6, radius: 0.6, patterns: ['reap', 'smash', 'gnaw'] },
    ],
  },
  // Comet Yard
  45: {
    boss: { id: 'coalheart', radius: 1.62, speed: 2.6 },
    lesser: [
      { id: 'yardCat', name: 'Yard cat', hp: 0.9, speed: 3.8, radius: 0.6, patterns: ['jabs', 'jabs', 'cinder'] },
      { id: 'levelCrossing', name: 'Level crossing', hp: 1.3, speed: 2.6, radius: 0.6, patterns: ['lash', 'snap', 'smash'] },
    ],
  },
  // The Unfinished Star
  46: {
    boss: { id: 'stoker', radius: 1.73, speed: 2.3 },
    lesser: [
      { id: 'headstrongBarrow', name: 'Headstrong barrow', hp: 1.3, speed: 3.6, radius: 0.75, patterns: ['ram', 'glob', 'smash'] },
      { id: 'strikeAnywhere', name: 'Strike anywhere', hp: 0.8, speed: 4.4, radius: 0.65, patterns: ['cinder', 'burst', 'snap'] },
    ],
  },
  // Scriptorium of Light
  47: {
    boss: { id: 'rubricant', radius: 0.63, speed: 3.6 },
    lesser: [
      { id: 'proofreader', name: 'Proofreader', hp: 1.1, speed: 3, radius: 0.8, patterns: ['fork', 'breath', 'gnaw'] },
      { id: 'pettyRuler', name: 'Petty ruler', hp: 0.9, speed: 4, radius: 0.6, patterns: ['lash', 'jabs', 'snap'] },
    ],
  },
  // The Falling Stair
  48: {
    boss: { id: 'stairWyrm', radius: 1.8, speed: 3.2 },
    lesser: [
      { id: 'restlessSpring', name: 'Restless spring', hp: 0.9, speed: 4.4, radius: 0.65, patterns: ['bounds', 'bounds', 'whirl'] },
      { id: 'droppedPiano', name: 'Dropped piano', hp: 1.7, speed: 2.6, radius: 0.95, patterns: ['smash', 'ripple', 'stream'] },
    ],
  },
  // Choir of Wings
  49: {
    boss: { id: 'ninefold', radius: 1.04, speed: 3.8 },
    lesser: [
      { id: 'earlyBird', name: 'Early bird', hp: 0.8, speed: 5, radius: 0.55, patterns: ['ram', 'jabs', 'hop'] },
      { id: 'bagpipeGoose', name: 'Bagpipe goose', hp: 1.3, speed: 2.8, radius: 0.7, patterns: ['breath', 'ripple', 'gnaw'] },
    ],
  },
  // The Vacant Heaven
  50: {
    boss: { id: 'regentOfNothing', radius: 1.16, speed: 3.8 },
    lesser: [
      { id: 'cloudNine', name: 'Cloud nine', hp: 1.1, speed: 3.4, radius: 0.75, patterns: ['patter', 'fork', 'hop'] },
      { id: 'dustSheet', name: 'Dust sheet', hp: 1.1, speed: 3.8, radius: 0.75, patterns: ['ambush', 'snap', 'dust'] },
    ],
  },
};
