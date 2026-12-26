/**
 * STAND-INS. The lesser enemies from before every floor had its own. They fill up floors that have fewer than two of
 * their own in f001-010.js to f090-100.js, and nothing else. When OPEN_FLOORS in ../foes.js is empty, delete this file,
 * its two uses in ../foes.js (marked STAND-IN) and client/src/three/foes/standins.js.
 */
const OLD = [
  { id: 'hollow', name: 'Hollow sentry', hp: 1.1, speed: 3.1, radius: 0.42, patterns: ['bite', 'bite', 'smash'] },
  { id: 'gloomwing', name: 'Gloomwing', hp: 0.7, speed: 4.6, radius: 0.45, patterns: ['bite', 'hop'] },
  { id: 'wolf', name: 'Echo wolf', hp: 0.9, speed: 4.8, radius: 0.55, patterns: ['bite', 'hop', 'hop'] },
  { id: 'wisp', name: 'Drowned lantern', hp: 0.7, speed: 3.2, radius: 0.4, patterns: ['spit', 'burst'] },
  { id: 'echoMoth', name: 'Echo moth', hp: 0.8, speed: 4.2, radius: 0.42, patterns: ['dust', 'dive'] },
  { id: 'redcap', name: 'Redcap', hp: 1, speed: 2.6, radius: 0.44, patterns: ['spores', 'smash'] },
  { id: 'lanternToad', name: 'Lantern toad', hp: 1.1, speed: 3.2, radius: 0.52, patterns: ['lash', 'glob', 'hop'] },
  { id: 'duneScarab', name: 'Dune scarab', hp: 1.2, speed: 3, radius: 0.66, patterns: ['bite', 'smash'] },
  { id: 'redHollow', name: 'Red pilgrim', hp: 1.1, speed: 3.4, radius: 0.42, patterns: ['bite', 'hop'] },
  { id: 'cinderBat', name: 'Cinder kite', hp: 0.7, speed: 4.8, radius: 0.45, patterns: ['bite', 'spit'] },
  { id: 'saltCrab', name: 'Salt crab', hp: 1.4, speed: 3.4, radius: 0.6, patterns: ['pinch', 'smash'] },
  { id: 'boneCrow', name: 'Bone crow', hp: 0.8, speed: 5, radius: 0.42, patterns: ['dive', 'dive', 'gnaw'] },
  { id: 'dustRat', name: 'Red dune rat', hp: 0.7, speed: 5.4, radius: 0.42, patterns: ['gnaw', 'hop'] },
  { id: 'brineOoze', name: 'Brine ooze', hp: 1.1, speed: 2.6, radius: 0.55, patterns: ['hop', 'burst'] },
  { id: 'deepWeaver', name: 'Trench crawler', hp: 1.1, speed: 4, radius: 0.6, patterns: ['bite', 'hop'] },
  { id: 'lure', name: 'Lure', hp: 0.8, speed: 3.4, radius: 0.4, patterns: ['spit', 'burst'] },
  { id: 'reefCrab', name: 'Reef crab', hp: 1.4, speed: 3.6, radius: 0.6, patterns: ['pinch', 'lash'] },
  { id: 'nacreSnail', name: 'Nacre snail', hp: 1.6, speed: 1.8, radius: 0.52, patterns: ['glob', 'burst'] },
  { id: 'anglerToad', name: 'Angler toad', hp: 1.2, speed: 3.4, radius: 0.52, patterns: ['lash', 'glob'] },
  { id: 'rimeWolf', name: 'Rime wolf', hp: 1, speed: 5, radius: 0.55, patterns: ['bite', 'hop'] },
  { id: 'frostGolem', name: 'Frost golem', hp: 1.7, speed: 2.3, radius: 0.6, patterns: ['smash', 'spit'] },
  { id: 'paleWisp', name: 'Polar light', hp: 0.8, speed: 3.6, radius: 0.4, patterns: ['burst'] },
  { id: 'rimeBoar', name: 'Rime boar', hp: 1.5, speed: 4, radius: 0.62, patterns: ['ram', 'smash'] },
  { id: 'snowMoth', name: 'Snow moth', hp: 0.9, speed: 4.4, radius: 0.42, patterns: ['dust', 'dive'] },
  { id: 'marbleGuard', name: 'Marble guard', hp: 1.3, speed: 3.4, radius: 0.42, patterns: ['bite', 'smash'] },
  { id: 'starling', name: 'Starling', hp: 0.8, speed: 5, radius: 0.45, patterns: ['hop', 'spit'] },
  { id: 'orbiter', name: 'Orbiter', hp: 1, speed: 3, radius: 0.41, patterns: ['burst', 'spit'] },
  { id: 'starTaper', name: 'Star taper', hp: 0.9, speed: 3, radius: 0.36, patterns: ['cinder', 'burst'] },
  { id: 'moonSnail', name: 'Moon snail', hp: 1.6, speed: 2, radius: 0.52, patterns: ['glob', 'burst'] },
  { id: 'courtier', name: 'Hollow courtier', hp: 1.2, speed: 3.8, radius: 0.42, patterns: ['bite', 'hop'] },
  { id: 'gilded', name: 'Gilded golem', hp: 1.8, speed: 2.5, radius: 0.6, patterns: ['smash'] },
  { id: 'hound', name: 'Royal hound', hp: 1, speed: 5.2, radius: 0.55, patterns: ['bite', 'hop', 'hop'] },
  { id: 'courtRat', name: 'Court rat', hp: 0.8, speed: 5.6, radius: 0.42, patterns: ['gnaw', 'dive'] },
  { id: 'coffer', name: 'Royal coffer', hp: 1.5, speed: 3.2, radius: 0.55, patterns: ['snap', 'burst'] },
  { id: 'oathCandle', name: 'Oath candle', hp: 1, speed: 3.2, radius: 0.36, patterns: ['cinder', 'spores'] },
  { id: 'voidling', name: 'Voidling', hp: 1.2, speed: 3.2, radius: 0.55, patterns: ['hop', 'burst'] },
  { id: 'echo', name: 'Broken echo', hp: 0.9, speed: 4, radius: 0.4, patterns: ['burst', 'spit'] },
  { id: 'stalker', name: 'Stalker', hp: 1.2, speed: 4.6, radius: 0.6, patterns: ['bite', 'hop'] },
  { id: 'wrongDoor', name: 'The wrong door', hp: 1.4, speed: 3, radius: 0.55, patterns: ['snap', 'snap', 'dive'] },
  { id: 'staticMoth', name: 'Static moth', hp: 1, speed: 4.8, radius: 0.42, patterns: ['dust', 'burst'] },
  { id: 'lateCrow', name: 'Late crow', hp: 0.9, speed: 5.4, radius: 0.42, patterns: ['dive', 'spit'] },
];
export const OLD_LESSER = Object.fromEntries(OLD.map((e) => [e.id, e]));

const FIRST = { 5: ['gloomwing', 'hollow'], 7: ['wolf', 'echoMoth'], 8: ['redcap', 'echoMoth'], 9: ['wisp', 'lanternToad'], 10: ['redcap', 'wolf'] };
const REGION = [
  [20, ['duneScarab', 'boneCrow', 'redHollow', 'saltCrab', 'cinderBat', 'dustRat']],
  [30, ['brineOoze', 'reefCrab', 'deepWeaver', 'nacreSnail', 'lure', 'anglerToad']],
  [40, ['rimeWolf', 'frostGolem', 'snowMoth', 'paleWisp', 'rimeBoar']],
  [50, ['marbleGuard', 'starTaper', 'starling', 'moonSnail', 'orbiter']],
  [75, ['courtier', 'courtRat', 'gilded', 'oathCandle', 'hound', 'coffer']],
  [100, ['voidling', 'wrongDoor', 'echo', 'staticMoth', 'stalker', 'lateCrow']],
];
/** Who still helps out on a floor that has `own` lesser enemies of its own. */
export function oldLesserOf(floorId, own) {
  const all = REGION.find(([last]) => floorId <= last)[1];
  return (FIRST[floorId] ?? [0, 1, 3].map((step) => all[(floorId + step) % all.length])).slice(0, 3 - own);
}
