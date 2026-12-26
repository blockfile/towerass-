/** Floors 21 to 30: how big and quick each boss is, and the lesser enemies of its floor. Fields: see ../foes.js. */
export default {
  // The Tide Gate
  21: {
    boss: { id: 'tidewarden', radius: 1.1, speed: 2.9 },
    lesser: [
      { id: 'slippedBuoy', name: 'Slipped buoy', hp: 1.2, speed: 3, radius: 0.65, patterns: ['snap', 'snap', 'ripple'] },
      { id: 'insideOutUmbrella', name: 'Inside-out umbrella', hp: 0.8, speed: 4.2, radius: 0.85, patterns: ['reap', 'reap', 'lash'] },
    ],
  },
  // Lantern Trench
  22: {
    boss: { id: 'kindLight', radius: 1.12, speed: 3.6 },
    lesser: [
      { id: 'smilingShoal', name: 'Smiling shoal', hp: 0.7, speed: 4.6, radius: 0.7, patterns: ['bite', 'dive', 'stream'] },
      { id: 'beckoningHand', name: 'Beckoning hand', hp: 1.3, speed: 2.2, radius: 0.6, patterns: ['smash', 'pinch', 'fork'] },
    ],
  },
  // The Choir Below
  23: {
    boss: { id: 'cantor', radius: 0.7, speed: 3 },
    lesser: [
      { id: 'drownedMetronome', name: 'Drowned metronome', hp: 1.2, speed: 2.6, radius: 0.65, patterns: ['pinch', 'pinch', 'ripple'] },
      { id: 'squeezebox', name: 'Squeezebox', hp: 0.9, speed: 3.8, radius: 0.75, patterns: ['whirl', 'whirl', 'burst'] },
    ],
  },
  // Mudlark Market
  24: {
    boss: { id: 'mudlark', radius: 1.43, speed: 3.4 },
    lesser: [
      { id: 'somebodysTeeth', name: 'Somebody’s teeth', hp: 0.8, speed: 4.8, radius: 0.7, patterns: ['gnaw', 'snap', 'bounds'] },
      { id: 'lostLookout', name: 'Lost lookout', hp: 1.1, speed: 2.8, radius: 0.7, patterns: ['jabs', 'jabs', 'fork'] },
    ],
  },
  // The Pressure Halls
  25: {
    boss: { id: 'anvilhead', radius: 1.38, speed: 2.6 },
    lesser: [
      { id: 'needleInTheRed', name: 'Needle in the red', hp: 1.2, speed: 2.8, radius: 0.6, patterns: ['breath', 'smash', 'burst'] },
      { id: 'sorryFish', name: 'Sorry fish', hp: 1.3, speed: 3.2, radius: 0.8, patterns: ['hop', 'sap', 'gnaw'] },
    ],
  },
  // Pearl Vault
  26: {
    boss: { id: 'oysterEye', radius: 0.99, speed: 3 },
    lesser: [
      { id: 'choker', name: 'Choker', hp: 0.9, speed: 3.4, radius: 0.85, patterns: ['reap', 'reap', 'snap'] },
      { id: 'safecracker', name: 'Safecracker', hp: 1.1, speed: 4, radius: 0.6, patterns: ['pinch', 'bounds', 'whirl'] },
    ],
  },
  // The Drowned Court
  27: {
    boss: { id: 'ladyUndine', radius: 0.63, speed: 4.8 },
    lesser: [
      { id: 'loneCello', name: 'Unaccompanied cello', hp: 1, speed: 3.8, radius: 0.55, patterns: ['lash', 'lash', 'ripple'] },
      { id: 'wallflower', name: 'Wallflower', hp: 1.5, speed: 1.9, radius: 0.85, patterns: ['burst', 'burst', 'spores'] },
    ],
  },
  // Kelp Cathedral
  28: {
    boss: { id: 'kelpFather', radius: 1.23, speed: 2.2 },
    lesser: [
      { id: 'rayOfLight', name: 'Ray of light', hp: 0.7, speed: 4.4, radius: 0.75, patterns: ['fork', 'fork', 'dive'] },
      { id: 'bellHermit', name: 'Bell hermit', hp: 1.5, speed: 2.4, radius: 0.8, patterns: ['ripple', 'pinch', 'glob'] },
    ],
  },
  // The Eel Stair
  29: {
    boss: { id: 'longTeeth', radius: 1.62, speed: 3.2 },
    lesser: [
      { id: 'missingStep', name: 'Missing step', hp: 1.4, speed: 3, radius: 0.75, patterns: ['ambush', 'ambush', 'smash'] },
      { id: 'eelBanister', name: 'Eel banister', hp: 1, speed: 3.6, radius: 0.85, patterns: ['jabs', 'jabs', 'venom'] },
    ],
  },
  // Throne of the Deep
  30: {
    boss: { id: 'kingBelow', radius: 1.2, speed: 3 },
    lesser: [
      { id: 'puffedCourtier', name: 'Puffed-up courtier', hp: 0.9, speed: 3.2, radius: 0.7, patterns: ['burr', 'burr', 'hop'] },
      { id: 'swornSwordfish', name: 'Sworn swordfish', hp: 1.2, speed: 4.6, radius: 0.7, patterns: ['jabs', 'ram', 'dive'] },
    ],
  },
};
