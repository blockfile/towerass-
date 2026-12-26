/** Floors 31 to 40: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // First Frost
  31: {
    boss: { id: 'rimefang', radius: 1.32, speed: 4.8 },
    lesser: [
      { id: 'lastWord', name: 'Last word', hp: 0.9, speed: 3.6, radius: 0.7, patterns: ['burst', 'burst', 'hop'] },
      { id: 'lightSleeper', name: 'Light sleeper', hp: 1.1, speed: 3.4, radius: 0.6, patterns: ['burr', 'ricochet', 'gnaw'] },
    ],
  },
  // The White Census
  32: {
    boss: { id: 'censor', radius: 0.72, speed: 4 },
    lesser: [
      { id: 'countedSheep', name: 'Counted sheep', hp: 1.3, speed: 3.2, radius: 0.55, patterns: ['snap', 'ram', 'dust'] },
      { id: 'tally', name: 'Tally', hp: 0.8, speed: 4.2, radius: 0.75, patterns: ['rend', 'rend', 'fork'] },
    ],
  },
  // Icebound Fleet
  33: {
    boss: { id: 'admiralHoar', radius: 1.08, speed: 3 },
    lesser: [
      { id: 'looseCannon', name: 'Loose cannon', hp: 1.2, speed: 3.8, radius: 0.7, patterns: ['spit', 'ram', 'jabs'] },
      { id: 'tipOfTheIceberg', name: 'Tip of the iceberg', hp: 1.6, speed: 2.4, radius: 0.9, patterns: ['ambush', 'ripple', 'smash'] },
    ],
  },
  // The Mirror Lake
  34: {
    boss: { id: 'lateSelf', radius: 0.57, speed: 4 },
    lesser: [
      { id: 'pondSkater', name: 'Pond skater', hp: 0.8, speed: 4.9, radius: 0.8, patterns: ['ricochet', 'ricochet', 'rend'] },
      { id: 'vainDaffodil', name: 'Vain daffodil', hp: 1, speed: 2.4, radius: 0.6, patterns: ['stream', 'spores', 'bite'] },
    ],
  },
  // Mammoth Halls
  35: {
    boss: { id: 'hallfather', radius: 1.65, speed: 2.3 },
    lesser: [
      { id: 'cavePainting', name: 'Cave painting', hp: 1.1, speed: 4.2, radius: 0.75, patterns: ['ram', 'pinch', 'patter'] },
      { id: 'mammothFlea', name: 'Mammoth flea', hp: 0.8, speed: 4.4, radius: 0.7, patterns: ['hop', 'bounds', 'gnaw'] },
    ],
  },
  // The Quiet Avalanche
  36: {
    boss: { id: 'avalanche', radius: 1.56, speed: 2.6 },
    lesser: [
      { id: 'shushingMarmot', name: 'Shushing marmot', hp: 1.2, speed: 2.6, radius: 0.65, patterns: ['sap', 'sap', 'gnaw'] },
      { id: 'riderlessSledge', name: 'Riderless sledge', hp: 0.9, speed: 4.8, radius: 0.8, patterns: ['dive', 'dive', 'pinch'] },
    ],
  },
  // Aurora Loom
  37: {
    boss: { id: 'loomMother', radius: 1.58, speed: 3.2 },
    lesser: [
      { id: 'foxFire', name: 'Fox fire', hp: 0.8, speed: 4.8, radius: 0.65, patterns: ['cinder', 'bounds', 'whirl'] },
      { id: 'stubbornKnot', name: 'Stubborn knot', hp: 1.4, speed: 2.8, radius: 0.65, patterns: ['lash', 'smash', 'bounds'] },
    ],
  },
  // The Frozen Bell
  38: {
    boss: { id: 'bellringer', radius: 0.83, speed: 2.9 },
    lesser: [
      { id: 'fiveMoreMinutes', name: 'Five more minutes', hp: 1, speed: 3.6, radius: 0.65, patterns: ['ripple', 'ripple', 'hop'] },
      { id: 'eavesdropper', name: 'Eavesdropper', hp: 1.4, speed: 2.4, radius: 0.85, patterns: ['patter', 'patter', 'ambush'] },
    ],
  },
  // Shiverglass Peak
  39: {
    boss: { id: 'skyrend', radius: 1.75, speed: 3.6 },
    lesser: [
      { id: 'lastGondola', name: 'Last gondola', hp: 1.2, speed: 3.4, radius: 0.7, patterns: ['ram', 'smash', 'lash'] },
      { id: 'crowdedNest', name: 'Crowded nest', hp: 1.1, speed: 4.2, radius: 0.8, patterns: ['jabs', 'stream', 'gnaw'] },
    ],
  },
  // The Winter Seat
  40: {
    boss: { id: 'winterQueen', radius: 0.96, speed: 3.8 },
    lesser: [
      { id: 'oneOfAKind', name: 'One of a kind', hp: 0.8, speed: 4.2, radius: 0.65, patterns: ['burr', 'whirl', 'ricochet'] },
      { id: 'lateSwallow', name: 'Late swallow', hp: 1, speed: 4.8, radius: 0.75, patterns: ['dive', 'dive', 'smash'] },
    ],
  },
};
