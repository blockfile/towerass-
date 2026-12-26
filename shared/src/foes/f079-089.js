/** Floors 79 to 89: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // The Inverted Sea
  79: {
    boss: { id: 'overtow', radius: 2.1, speed: 2.8 },
    lesser: [
      { id: 'upsideDownAnchor', name: 'Upside down anchor', hp: 1.3, speed: 2.9, radius: 0.37, patterns: ['reap', 'ram', 'lash'] },
      { id: 'airBubble', name: 'Air bubble', hp: 0.7, speed: 4.7, radius: 0.43, patterns: ['ricochet', 'burst', 'glob'] },
    ],
  },
  // The Theorem
  80: {
    boss: { id: 'proof', radius: 1.18, speed: 3 },
    lesser: [
      { id: 'unpairedBracket', name: 'Unpaired bracket', hp: 0.89, speed: 4.2, radius: 0.4, patterns: ['pinch', 'lash', 'ambush'] },
      { id: 'divisionSign', name: 'Division sign', hp: 1.09, speed: 3.4, radius: 0.5, patterns: ['ripple', 'fork', 'breath'] },
    ],
  },
  // Grandmother Dark
  81: {
    boss: { id: 'grandmother', radius: 2.03, speed: 3.2 },
    lesser: [
      { id: 'threadbareBear', name: 'Threadbare bear', hp: 1.19, speed: 4.5, radius: 0.49, patterns: ['bite', 'hop', 'rend'] },
      { id: 'knittingNest', name: 'Knitting nest', hp: 0.92, speed: 3.1, radius: 0.52, patterns: ['lash', 'venom', 'sap'] },
    ],
  },
  // The Red Silence
  82: {
    boss: { id: 'hush', radius: 0.9, speed: 4 },
    lesser: [
      { id: 'fingerToLips', name: 'Finger to lips', hp: 0.77, speed: 5.1, radius: 0.37, patterns: ['jabs', 'gnaw', 'ambush'] },
      { id: 'muffledDrum', name: 'Muffled drum', hp: 1.35, speed: 3.1, radius: 0.66, patterns: ['ripple', 'dust', 'ram'] },
    ],
  },
  // The Unborn Forest
  83: {
    boss: { id: 'maybeTree', radius: 1.63, speed: 2.2 },
    lesser: [
      { id: 'seedOfDoubt', name: 'Seed of doubt', hp: 0.88, speed: 4.4, radius: 0.49, patterns: ['hop', 'spores', 'sap'] },
      { id: 'emptyBark', name: 'Empty bark', hp: 1.3, speed: 2.9, radius: 0.55, patterns: ['burst', 'lash', 'reap'] },
    ],
  },
  // The Hunter’s Echo
  84: {
    boss: { id: 'packOfOne', radius: 1.82, speed: 4.8 },
    lesser: [
      { id: 'repeatingArrow', name: 'Repeating arrow', hp: 0.81, speed: 5.2, radius: 0.48, patterns: ['jabs', 'ricochet', 'dive'] },
      { id: 'howlHollow', name: 'Howl hollow', hp: 1.28, speed: 2.9, radius: 0.58, patterns: ['breath', 'ripple', 'burst'] },
    ],
  },
  // The Fallen Ascender
  85: {
    boss: { id: 'firstAscender', radius: 0.67, speed: 3.6 },
    lesser: [
      { id: 'trailMarker', name: 'Trail marker', hp: 1.31, speed: 2.8, radius: 0.52, patterns: ['ripple', 'ram', 'sap'] },
      { id: 'abandonedBoot', name: 'Abandoned boot', hp: 0.9, speed: 5.1, radius: 0.49, patterns: ['smash', 'bounds', 'dive'] },
    ],
  },
  // The Hungry Geometry
  86: {
    boss: { id: 'fifthCorner', radius: 1.98, speed: 2.6 },
    lesser: [
      { id: 'crookedAngle', name: 'Crooked angle', hp: 0.83, speed: 4.7, radius: 0.43, patterns: ['pinch', 'rend', 'ram'] },
      { id: 'roundingError', name: 'Rounding error', hp: 0.95, speed: 3.4, radius: 0.45, patterns: ['stream', 'burr', 'glob'] },
    ],
  },
  // Where Maps End
  87: {
    boss: { id: 'cartographer', radius: 0.74, speed: 4.8 },
    lesser: [
      { id: 'foldingCoast', name: 'Folding coast', hp: 0.82, speed: 4.3, radius: 0.44, patterns: ['fork', 'dive', 'burst'] },
      { id: 'northNeedle', name: 'North needle', hp: 1.07, speed: 3.7, radius: 0.5, patterns: ['jabs', 'whirl', 'fork'] },
    ],
  },
  // The Weeping Machine
  88: {
    boss: { id: 'sorrowEngine', radius: 2.09, speed: 3.4 },
    lesser: [
      { id: 'rustedTap', name: 'Rusted tap', hp: 0.93, speed: 3.2, radius: 0.5, patterns: ['glob', 'venom', 'patter'] },
      { id: 'springHeel', name: 'Spring heel', hp: 1.11, speed: 4.8, radius: 0.46, patterns: ['bounds', 'jabs', 'smash'] },
    ],
  },
  // The Second Moon
  89: {
    boss: { id: 'farSide', radius: 1.8, speed: 4.6 },
    lesser: [
      { id: 'smallTide', name: 'Small tide', hp: 1.14, speed: 3.8, radius: 0.61, patterns: ['ripple', 'dive', 'lash'] },
      { id: 'crescentBite', name: 'Crescent bite', hp: 0.8, speed: 4.6, radius: 0.35, patterns: ['bite', 'reap', 'bounds'] },
    ],
  },
};
