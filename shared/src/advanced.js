import { FIRST_JOB } from './jobs.js';
import { SUPERIOR } from './superior.js';

// Keep the same rank costs, unlocks and save IDs when a former active becomes a passive.
// A technique uses its own ID as a modifier so progression and tooltips share one value.
function technique(id, name, emblem, rate, text) {
  return { id, name, emblem, kind: 'passive', mods: { [id]: rate }, text };
}
const effects = {
  bleed: [{ power: .14 }, 'Bleed for {to.0.power%} per second'],
  poison: [{ power: .13 }, 'Poison for {to.0.power%} per second'],
  burn: [{ power: .15 }, 'Burn for {to.0.power%} per second'],
  slow: [{ value: .21 }, 'Slow movement by {to.0.value%}'],
  weaken: [{ value: .11 }, 'Lower damage dealt by {to.0.value%}'],
  sunder: [{ value: .08 }, 'Raise damage taken by {to.0.value%}'],
  rooted: [{}, 'Root enemies'], wet: [{}, 'Soak enemies'], shocked: [{}, 'Shock enemies'],
  blinded: [{}, 'Blind enemies'], silenced: [{}, 'Silence enemies'],
  cursed: [{ value: .23 }, 'Curse enemies'], frightened: [{}, 'Frighten enemies'],
  stun: [{}, 'Stun enemies'], frozen: [{}, 'Freeze enemies'],
};
const shapes = {
  shot: [{ arrow: true, n: 1, spread: 0, range: 16, speed: 28, size: .3 }, 'with an arrow over {range} m'],
  cone: [{ r: 4.3, arc: 1.95 }, 'in a {r} m arc'],
  line: [{ range: 10, w: 2 }, 'in a {range} m line'],
  nova: [{ r: 5.2 }, 'within {r} m'],
  dash: [{ range: 5.4, w: 2 }, 'on a {range} m dash'],
  zone: [{ range: 12, r: 3.4, delay: .18 }, 'within {r} m of your aim'],
};
const boosts = {
  swift: [.14, 'speed'], guard: [.13, 'damage reduction'], tempo: [.12, 'cooldown recovery'],
  keen: [.09, 'critical chance'], might: [.1, 'damage'], sway: [.22, 'Break damage'],
};
const traits = {
  hpPct: [.012, 'HP'], defPct: [.015, 'defense'], manaPct: [.022, 'mana'],
  atkPct: [.009, 'ATK and M.ATK'], matkPct: [.014, 'M.ATK'], poise: [.028, 'Break damage'], crit: [.7, 'critical chance'],
  critDmg: [1.6, 'critical damage'], dot: [.034, 'damage over time'], healing: [.016, 'healing'],
  vsStatus: [.014, 'damage against afflicted enemies'], vsSlow: [.026, 'damage against slowed, stunned or frozen enemies'],
  vsBroken: [.035, 'damage against broken enemies'], buffTime: [.032, 'duration of buffs on allies'],
  perfectMana: [.014, 'mana restored on a perfect dodge or parry'],
};

function passive(id, name, emblem, mod) {
  const [value, effect] = traits[mod];
  const percent = mod === 'crit' || mod === 'critDmg' ? '}%' : '%}';
  return { id, name, emblem, kind: 'passive', mods: { [mod]: value }, text: '+{mods.' + mod + percent + ' ' + effect + '.' };
}

function rally(id, name, emblem, fx, buff, benefit, self = false) {
  const [value, effect] = boosts[buff];
  const heal = benefit === 'heal';
  const target = self ? { who: 'self' } : { who: 'ally', r: 8 };
  const aid = { ...target, [benefit]: heal ? { power: .65 } : { power: .74, time: 5 }, grant: [{ id: buff, time: 5, value, up: .007 }] };
  if (id === 'antitoxin') aid.cleanse = true;
  const text = (aid.cleanse ? 'Remove harmful effects from yourself. ' : '') + (self ? 'You gain ' : 'One hero within {aid.0.r} m gains ') + '{aid.0.grant.0.value%} ' + effect + ' for {aid.0.grant.0.time} s. '
    + (heal ? 'Restore {aid.0.heal.power%} of your healing power as HP.' : 'The target gains a shield worth {aid.0.shield.power%} attack for {aid.0.shield.time} s.');
  return { id, name, emblem, fx, text, kind: 'aid', clip: self ? 'guard' : 'shout', wind: .11, dur: .38,
    mana: self ? 14 : 22, cd: self ? 11 : 16, aid: [aid],
    three: ['The boost lasts 2 s longer.', s => { s.aid[0].grant[0].time += 2; }],
    five: [heal ? 'Heal 50% more below 35% HP.' : 'The shield absorbs 40% more.', s => {
      if (heal) s.aid[0].heal.low = 1.5;
      else s.aid[0].shield.power *= 1.4;
    }],
  };
}

// Same rank budget across roles. A delayed spell has a higher ceiling than
// an instant attack. The power on a flurry is divided across every hit.
function attack(id, name, emblem, fx, kind, element, status, power, mana, cd, hits = 1, cast = 0) {
  const [geometry, area] = shapes[kind];
  const [payload, effect] = effects[status];
  const time = ({ stun: 1, frozen: 1.7, rooted: 2.3, silenced: 2.6, frightened: 2.4, blinded: 3 })[status] ?? 4;
  const text = (hits > 1 ? '{hits} hits for a total of ' : 'Deal ') + '{power%} ' + element + ' damage ' + area + '. ' + effect + ' for {to.0.time} s.';
  const clip = kind === 'shot' ? 'draw' : cast ? 'castBig' : kind === 'dash' ? 'attack' : hits > 1 ? 'flurry' : kind === 'cone' ? 'heavy' : 'cast';
  const wind = cast || (kind === 'dash' ? .08 : .16);
  return { id, name, emblem, text, kind, element, ...geometry, fx, clip, wind, dur: wind + .28 + .07 * (hits - 1),
    ...(cast && { castTime: true }), power, poise: Math.round(power * (element === 'blunt' ? 3.4 : 2)), mana, cd, hits, every: hits > 1 ? .115 : 0,
    to: [{ id: status, time, ...payload }],
    three: [kind === 'dash' ? 'Gain 0.24 s of invulnerability.' : 'Deal 35% more Break damage.', s => {
      if (kind === 'dash') s.iframes = .24;
      else s.poise *= 1.35;
    }],
    five: [cast ? 'Reduce recovery after release by 20%.' : 'Recover 4 mana on a hit, once per cast.', s => {
      if (cast) s.dur -= (s.dur - s.wind) * .2;
      else s.gain = 4;
    }],
  };
}

export const ADVANCED = {
  champion: [
    technique('tigerRhythm', 'Tiger rhythm', 'palmStrike', .12, 'When you gain a sphere from a basic strike, reduce Rising palm recovery by {mods.tigerRhythm} s.'),
    passive('spiritWell', 'Spirit well', 'gatherSpirit', 'manaPct'),
    passive('jointLock', 'Joint lock', 'bellPalm', 'poise'),
    rally('fightingSpirit', 'Fighting spirit', 'fury', 'fury', 'swift', 'shield', true),
    passive('swiftCenter', 'Clear center', 'zen', 'perfectMana'),
    attack('skyRush', 'Thunder dash', 'tigerStep', 'impact', 'dash', 'blunt', 'stun', 3, 17, 11),
    technique('lastEmber', 'Last ember', 'asuraStrike', .004, 'Recover {mods.lastEmber%} maximum HP when you release Asura Strike.'),
    passive('spiritSeal', 'Spirit seal', 'throwSphere', 'vsBroken'),
    attack('lotusFall', 'Lotus fall', 'risingPalm', 'quake', 'nova', 'blunt', 'sunder', 5, 30, 19, 3),
    passive('clenchedFist', 'Clenched fist', 'ironFists', 'atkPct'),
    passive('pressurePoint', 'Pressure points', 'palmStrike', 'critDmg'),
  ],
  ironheart: [
    technique('watchfulEye', 'Watchful eye', 'stoneStance', .009, 'A perfect parry with five spheres shields you for {mods.watchfulEye%} of maximum HP for 4 s. Once every 6 s.'),
    passive('steadyPulse', 'Steady pulse', 'quietMind', 'hpPct'),
    passive('resilience', 'Resilience', 'diamondBody', 'defPct'),
    rally('templeShelter', 'Temple shelter', 'lotusWard', 'ward', 'guard', 'shield'),
    passive('slowExhale', 'Slow exhale', 'deepBreath', 'buffTime'),
    attack('earthPalm', 'Earth palm', 'bellPalm', 'quake', 'line', 'blunt', 'rooted', 2.65, 16, 11),
    passive('innerSea', 'Inner sea', 'ironBreath', 'manaPct'),
    passive('lowGuard', 'Low guard', 'tigerStep', 'poise'),
    attack('tollingGong', 'Tolling gong', 'mountainHeart', 'quake', 'nova', 'blunt', 'weaken', 4.6, 25, 17),
    passive('emptyCup', 'Empty cup', 'gatherSpirit', 'perfectMana'),
    passive('adamantFist', 'Adamant fist', 'ironFists', 'vsSlow'),
  ],
  lich: [
    technique('cryptFrost', 'Grave frost', 'graspingHands', 0.064, 'Soul bolt slows a cursed foe by {mods.cryptFrost%} for 4 s. Once every 6 s.'),
    passive('lostPages', 'Lost pages', 'deadLetters', 'manaPct'),
    passive('reliquary', 'Reliquary', 'boneMantle', 'defPct'),
    rally('soulVessel', 'Soul vessel', 'raiseDead', 'ward', 'swift', 'shield', true),
    passive('hollowFlame', 'Hollow flame', 'phantomHost', 'dot'),
    attack('ashenRoad', 'Ashen road', 'boneLance', 'cinder', 'line', 'fire', 'burn', 3.25, 21, 12, 2),
    passive('veilPiercer', 'Veil piercer', 'soulBolt', 'vsStatus'),
    passive('unearthly', 'Unearthly', 'soulKeeper', 'perfectMana'),
    attack('starlessSky', 'Starless sky', 'phantomHost', 'phantomHost', 'zone', 'shadow', 'cursed', 5.38, 31, 18, 3, .72),
    passive('lichLore', 'Lich lore', 'deadLetters', 'matkPct'),
    passive('unquiet', 'Unquiet', 'raiseDead', 'vsBroken'),
  ],
  harbinger: [
    technique('tombSeal', 'Grave seal', 'evilEye', 0.018, 'Shadow hits weaken cursed foes by {mods.tombSeal%} for 5 s. Once every 7 s.'),
    passive('mournersVeil', 'Mourner’s veil', 'wakeBell', 'buffTime'),
    passive('graveDust', 'Grave dust', 'graveMist', 'dot'),
    passive('pallbearer', 'Pallbearer', 'graveChill', 'defPct'),
    passive('elegy', 'Elegy', 'deathKnell', 'vsSlow'),
    attack('direPortent', 'Dire portent', 'evilEye', 'hexSeal', 'line', 'shadow', 'sunder', 3, 19, 12, 2),
    rally('soulShelter', 'Soul shelter', 'wakeBell', 'ward', 'tempo', 'shield'),
    passive('graveStone', 'Gravestone', 'boneMantle', 'hpPct'),
    attack('graveTide', 'Grave tide', 'deathKnell', 'siphon', 'zone', 'shadow', 'weaken', 4.95, 27, 17, 3, .66),
    passive('darkScript', 'Dark script', 'deadLetters', 'matkPct'),
    passive('omen', 'Omen', 'lastRites', 'poise'),
  ],
  sharpshooter: [
    technique('whistleBolt', 'Wind reader', 'quickArrow', 0.02, 'Arrows deal {mods.whistleBolt%} more damage when you are at least 9 m away at impact.'),
    rally('spotter', 'Spotter', 'eagleEye', 'bless', 'keen', 'shield'),
    passive('trueNorth', 'True north', 'perfectPitch', 'critDmg'),
    technique('armorPunch', 'Bodkin point', 'broadhead', 0.016, 'Pinning shot and Beyond the horizon expose the first foe hit, increasing damage taken by {mods.armorPunch%} for 4 s.'),
    passive('sightLine', 'Sight line', 'pinningShot', 'crit'),
    technique('hailLine', 'Arrow rhythm', 'splitVolley', 0.2, 'Every third Quick arrow hit takes {mods.hailLine} s off Improve Concentration and Beyond the horizon. Once every 3 s.'),
    technique('stillBreath', 'Steady breath', 'steadyGrip', 0.01, 'Hitting with Pinning shot or Beyond the horizon restores {mods.stillBreath%} of your mana once per shot.'),
    passive('heavyString', 'Heavy string', 'twinShot', 'poise'),
    // Keep Siege arrow's five ranks and saved key. Wind Walker reaches the active party, including its caster.
    { id: 'lanceBolt', name: 'Wind Walker', kind: 'aid', emblem: 'windstep', mana: 24, cd: 24, wind: 0, dur: .28, clip: 'guard', fx: 'bless',
      text: 'For {aid.0.grant.0.time} s, you and your active party gain {aid.0.grant.0.value%} movement speed and +{aid.0.grant.0.windEvasion%} evasion against ordinary attacks. Only the faster of Swift and Wind Walker applies to movement.',
      aid: [{ who: 'party', grant: [{ id: 'windWalker', value: .12, up: .02, time: 8 }] }],
      three: ['Costs 4 less mana.', s => { s.mana -= 4; }],
      five: ['Reduce cooldown by 4 s.', s => { s.cd -= 4; }] },
    passive('rangeDrill', 'Range drill', 'quickArrow', 'atkPct'),
    passive('deadCenter', 'Dead center', 'noQuarter', 'vsBroken'),
  ],
  ranger: [
    technique('siltShot', 'Dust veil', 'pinningShot', 0.4, 'Hitting a rooted enemy with an arrow blinds them for {mods.siltShot} s. Once every 6 s.'),
    rally('fieldKit', 'Field dressing', 'mend', 'heal', 'guard', 'heal'),
    passive('leafMantle', 'Leaf mantle', 'thickSkin', 'hpPct'),
    technique('webBolt', 'Trap wire', 'thornSnare', 0.42, 'When a trap field hits, root a foe for {mods.webBolt} s. Once every 7 s.'),
    passive('sapCoat', 'Resin coating', 'viperShot', 'dot'),
    technique('foxFire', 'Venom bloom', 'briarMaze', 0.05, 'Your traps deal {mods.foxFire%} more direct damage to poisoned enemies.'),
    technique('tailTrack', 'Fresh tracks', 'windstep', 0.04, 'After a Perfect Dodge, move and act {mods.tailTrack%} faster for 3 s.'),
    passive('ambushPoint', 'Ambush point', 'opening', 'vsSlow'),
    attack('blackthorn', 'Briar ring', 'briarMaze', 'quake', 'nova', 'blade', 'rooted', 5.5, 30, 17, 1, .38),
    passive('trailRations', 'Trail rations', 'woodcraft', 'manaPct'),
    passive('hunterInstinct', 'Hunting instinct', 'pinningShot', 'vsStatus'),
  ],
  holdfast: [
    technique('anchorDrop', 'Anchor stance', 'earthshaker', 0.025, 'A perfect parry weakens enemies within 4 m by {mods.anchorDrop%} for 4 s. They take 5% more damage for 6 s. Once every 7 s.'),
    rally('ironCircle', 'Iron circle', 'oathguard', 'ward', 'guard', 'shield'),
    passive('keel', 'Stone keel', 'thickSkin', 'hpPct'),
    technique('shieldRush', 'Shield rebound', 'shieldBash', 0.4, 'A perfect parry takes {mods.shieldRush} s off Shield bash and Iron resolve.'),
    passive('adamant', 'Adamant', 'ironResolve', 'defPct'),
    attack('staticFence', 'Static fence', 'arcLightning', 'lightning', 'line', 'lightning', 'shocked', 3.25, 21, 11, 2),
    technique('brace', 'Brace', 'riposte', 0.06, 'While shielded, your hits deal {mods.brace%} more Break damage.'),
    passive('faultFinder', 'Fault finder', 'skysplitter', 'poise'),
    attack('bellTower', 'Bell tower', 'unbroken', 'skysplit', 'cone', 'blunt', 'sunder', 5.1, 29, 17, 3),
    passive('shieldTutor', 'Shield drill', 'aegis', 'perfectMana'),
    passive('siegeLore', 'Siege lore', 'skysplitter', 'vsBroken'),
  ],
  reaver: [
    technique('barbedEdge', 'Blood harvest', 'rend', 0.005, 'Hit a bleeding enemy with a blade to recover {mods.barbedEdge%} of maximum HP. Once every 4 s.'),
    technique('redWind', 'Red wind', 'battleTrance', 0.025, 'Below half HP, your direct attacks deal {mods.redWind%} more damage.'),
    passive('hotBlood', 'Hot blood', 'weaponMaster', 'atkPct'),
    technique('blackLunge', 'Blood hunt', 'shadowstep', 0.024, 'Deal {mods.blackLunge%} more damage to bleeding enemies below half HP.'),
    passive('wolfHeart', 'Wolf heart', 'thickSkin', 'hpPct'),
    attack('sawWheel', 'Saw wheel', 'whirlwind', 'whirl', 'nova', 'blade', 'bleed', 3.25, 20, 11, 3),
    rally('bloodOath', 'Blood oath', 'oathguard', 'banner', 'might', 'shield'),
    passive('lastHunt', 'Last hunt', 'noQuarter', 'vsBroken'),
    attack('gallows', 'Gallows', 'executioner', 'execute', 'line', 'shadow', 'weaken', 5.4, 30, 17, 2),
    passive('bloodScent', 'Blood scent', 'keenEdge', 'crit'),
    passive('deepWounds', 'Deep wounds', 'toxicology', 'dot'),
  ],
  plaguewright: [
    technique('thornStitch', 'Venom barbs', 'fanOfKnives', 0.04, 'Striking a poisoned foe with a blade adds a {mods.thornStitch%} bleed per second for 4 s. Once every 6 s.'),
    rally('antitoxin', 'Antitoxin', 'purify', 'purify', 'guard', 'heal', true),
    passive('distillation', 'Distillation', 'toxicology', 'dot'),
    technique('greenFlood', 'Slow venom', 'venomCloud', 0.3, 'Your poison lasts {mods.greenFlood} s longer.'),
    passive('blackVial', 'Black vial', 'deepWell', 'manaPct'),
    attack('wick', 'Burning wick', 'fireball', 'fire', 'line', 'fire', 'burn', 3.5, 21, 11, 1, .44),
    technique('smellingSalts', 'Volatile salts', 'renewal', 0.01, 'Hitting a poisoned target with fire restores {mods.smellingSalts%} of maximum mana. Once every 5 s.'),
    passive('nightshade', 'Nightshade', 'opening', 'vsStatus'),
    attack('thornRain', 'Thorn rain', 'thousandStings', 'needles', 'zone', 'poison', 'weaken', 5.1, 30, 17, 5),
    passive('alembic', 'Arcane alembic', 'kindling', 'matkPct'),
    passive('corrosive', 'Corrosive salts', 'venomBlade', 'poise'),
  ],
  duskwalker: [
    technique('inkCut', 'Vanish', 'smokeVeil', 0.034, 'After a perfect dodge gain {mods.inkCut%} critical chance for 3 s.'),
    rally('ghostWalk', 'Ghost walk', 'afterimage', 'weave', 'swift', 'shield', true),
    passive('catEyes', 'Cat eyes', 'keenEdge', 'crit'),
    technique('mirrorFangs', 'Phantom edge', 'twinFangs', 0.024, 'Your ambush hits from stealth deal {mods.mirrorFangs%} more damage.'),
    passive('hollowEdge', 'Hollow edge', 'executioner', 'critDmg'),
    attack('stolenVoice', 'Stolen voice', 'moonless', 'moonless', 'nova', 'shadow', 'silenced', 3.15, 21, 11),
    technique('hunterMoon', 'Moon trail', 'battleTrance', 0.3, 'Hitting a bleeding enemy with shadow damage takes {mods.hunterMoon} s off Smoke veil. Once every 4 s.'),
    passive('footfall', 'Quiet footfall', 'shadowstep', 'perfectMana'),
    attack('nightParade', 'Night parade', 'deathmark', 'shadow', 'line', 'shadow', 'cursed', 5.25, 29, 17, 5),
    passive('blindSpot', 'Blind spot', 'opening', 'vsStatus'),
    passive('nightArmor', 'Midnight armor', 'manaWard', 'defPct'),
  ],
  stormcaller: [
    technique('rainNeedle', 'Rainmaker', 'icelance', 0.8, 'A lightning hit drenches a foe for {mods.rainNeedle} s and boosts your fire and ice damage by 25% for 6 s. Once every 8 s.'),
    rally('staticMantle', 'Static mantle', 'manaWard', 'ward', 'tempo', 'shield', true),
    passive('capacitor', 'Capacitor', 'deepWell', 'manaPct'),
    attack('fork', 'Forked sky', 'arcLightning', 'lightning', 'zone', 'lightning', 'shocked', 2.55, 17, 8, 2, .35),
    passive('liveWire', 'Live wire', 'surge', 'perfectMana'),
    technique('ionPulse', 'Conductive air', 'arcaneBolt', 0.07, 'A strong elemental reaction adds {mods.ionPulse%} Break damage to the triggering attack.'),
    technique('tailwind', 'Tailwind', 'quickstep', 0.035, 'Land a spell with a cast time to move and act {mods.tailwind%} faster for 3 s. Once every 6 s.'),
    passive('flashpoint', 'Flashpoint', 'kindling', 'atkPct'),
    attack('sunLance', 'Sun lance', 'cataclysm', 'cataclysm', 'zone', 'fire', 'burn', 6, 33, 18, 2, .85),
    passive('stormFocus', 'Storm focus', 'arcaneBolt', 'matkPct'),
    passive('ballLightning', 'Ball lightning', 'keenEdge', 'crit'),
  ],
  winterwright: [
    technique('meltwater', 'Rime armor', 'frostNova', 0.012, 'Hitting a wet or frozen foe with ice shields {mods.meltwater%} of your HP for 5 s. Once every 8 s.'),
    rally('rimeMail', 'Rime mail', 'ironResolve', 'ward', 'guard', 'shield', true),
    passive('glacier', 'Glacier', 'manaWard', 'defPct'),
    attack('winterBreath', 'Winter breath', 'blizzard', 'blizzard', 'cone', 'ice', 'frozen', 2.5, 17, 8, 1, .35),
    passive('crystalLens', 'Crystal lens', 'coldSnap', 'vsSlow'),
    technique('iceAnvil', 'Brittle ice', 'earthshaker', 0.07, 'Ice spells deal {mods.iceAnvil%} more Break damage to wet or frozen enemies.'),
    technique('polarStar', 'Polar star', 'spellweave', 0.35, 'A Perfect Dodge takes {mods.polarStar} s off Frost nova and Mana ward.'),
    passive('snowpack', 'Snowpack', 'deepWell', 'manaPct'),
    { ...attack('fallingShelf', 'Falling shelf', 'starfall', 'starfall', 'zone', 'ice', 'frozen', 5.85, 33, 18, 3, .78),
      channel: true, delay: 0, every: .55 },
    passive('frostScript', 'Frost script', 'icelance', 'matkPct'),
    passive('permafrost', 'Permafrost', 'blizzard', 'hpPct'),
  ],
  wellkeeper: [
    technique('riverStone', 'Wellspring', 'smite', 0.012, 'Hitting with light restores {mods.riverStone%} HP to the most injured ally within 9 m, including yourself. Once every 7 s.'),
    technique('clearPool', 'Clear pool', 'mend', 0.03, 'Direct heals on a single hero below 35% HP restore {mods.clearPool%} more HP.'),
    passive('sustenance', 'Sustenance', 'gentleHands', 'healing'),
    technique('morningMist', 'Morning mist', 'radiance', 0.008, 'Hitting a wet enemy with light restores {mods.morningMist%} of maximum mana. Once every 6 s.'),
    passive('deepRoots', 'Deep roots', 'thickSkin', 'hpPct'),
    { ...attack('fountain', 'Silver fountain', 'renewal', 'spring', 'zone', 'light', 'wet', 3.2, 19, 11, 3, .42),
      channel: true, delay: 0, every: .6,
      aid: [{ who: 'allies', everyHit: true, heal: { power: .1, self: .5 } }],
      text: '{hits} pulses within {r} m deal {power%} total light damage and soak enemies for {to.0.time} s. Each pulse heals allies in the water for {aid.0.heal.power%} of your healing power.' },
    rally('lifeRaft', 'Life raft', 'aegis', 'aegis', 'swift', 'shield'),
    passive('afterglow', 'Afterglow', 'lastingLight', 'buffTime'),
    attack('hallowedRain', 'Hallowed rain', 'daybreak', 'daybreak', 'zone', 'light', 'weaken', 5.25, 29, 17, 3, .65),
    passive('sacredFont', 'Sacred font', 'sanctuary', 'matkPct'),
    passive('springTide', 'Spring tide', 'deepWell', 'manaPct'),
  ],
  dawnhammer: [
    technique('palmSeal', 'Votive seal', 'smite', 0.42, 'A close blunt hit seals a foe in silence for {mods.palmSeal} s. Once every 8 s.'),
    technique('sunStance', 'Sun stance', 'blessing', 0.4, 'Hitting with light within 4 m takes {mods.sunStance} s off Noonfall. Once every 5 s.'),
    passive('brightSteel', 'Bright steel', 'weaponMaster', 'poise'),
    attack('pilgrimFlurry', 'Pilgrim flurry', 'twinFangs', 'holy', 'cone', 'blade', 'cursed', 2.45, 16, 8, 4),
    passive('temperedSoul', 'Tempered soul', 'devotion', 'atkPct'),
    technique('sunWheel', 'Sun wheel', 'radiance', 0.06, 'Blunt hits deal {mods.sunWheel%} more Break damage against cursed enemies.'),
    rally('vigil', 'Vigil', 'oathguard', 'oath', 'sway', 'heal'),
    passive('resolve', 'Monastic resolve', 'ironResolve', 'perfectMana'),
    attack('mountainFall', 'Mountain fall', 'skysplitter', 'skysplit', 'cone', 'blunt', 'sunder', 5.5, 30, 17),
    passive('sunPrayer', 'Sun prayer', 'lastingLight', 'matkPct'),
    passive('ironBody', 'Iron body', 'thickSkin', 'defPct'),
  ],
  warsinger: [
    technique('drumRoll', 'Marching beat', 'chord', 0.05, 'While your song is playing, sound attacks deal {mods.drumRoll%} more Break damage.'),
    technique('upbeat', 'Upbeat', 'quickstep', 0.01, 'Switching to a different song restores {mods.upbeat%} of maximum mana. Once every 6 s.'),
    passive('fullLungs', 'Full lungs', 'carryingVoice', 'buffTime'),
    attack('clefCut', 'Clef cut', 'whirlwind', 'slash', 'dash', 'blade', 'bleed', 2.4, 16, 8),
    passive('warDrums', 'War drums', 'onTheBeat', 'poise'),
    technique('brassBand', 'Brass refrain', 'crescendo', 0.009, 'Switch songs to shield allies within 7 m for {mods.brassBand%} HP and raise their damage by 6% for 6 s. Once every 9 s.'),
    rally('battleChoir', 'Battle choir', 'hymnOfValor', 'anthem', 'keen', 'shield'),
    passive('stagecraft', 'Stagecraft', 'perfectPitch', 'crit'),
    attack('silverMarch', 'Silver march', 'anthem', 'knives', 'line', 'blade', 'weaken', 5.1, 30, 17, 4),
    passive('overtone', 'Overtone', 'chord', 'matkPct'),
    passive('drillMaster', 'Drill master', 'keenEdge', 'critDmg'),
  ],
  gravesinger: [
    technique('hush', 'Hush', 'lullaby', 0.025, 'Deal {mods.hush%} more direct damage to silenced or frightened enemies.'),
    technique('requital', 'Requital', 'hearthsong', 0.4, 'A perfect parry or Perfect Dodge takes {mods.requital} s off Empty chair and Requiem.'),
    passive('undertone', 'Undertone', 'heckler', 'vsStatus'),
    technique('lowVespers', 'Last toll', 'requiem', 0.2, 'Hitting a silenced or frightened enemy with sound takes {mods.lowVespers} s off Last verse. Once every 4 s.'),
    passive('stillAir', 'Still air', 'deepWell', 'manaPct'),
    attack('paleFire', 'Pale fire', 'daybreak', 'holy', 'zone', 'light', 'frightened', 3.5, 21, 11, 1, .47),
    rally('wakeSong', 'Wake song', 'dirgeOfDoubt', 'anthem', 'guard', 'shield'),
    passive('lastBreath', 'Last breath', 'shatterpoint', 'vsBroken'),
    attack('funeralBell', 'Funeral bell', 'dissonance', 'shatter', 'nova', 'sound', 'silenced', 5.65, 31, 17, 3, .6),
    passive('darkHarmony', 'Dark harmony', 'perfectPitch', 'matkPct'),
    passive('requiemEcho', 'Final echo', 'perfectPitch', 'critDmg'),
  ],
};

const ranks = [1, 3, 6, 8, 12, 16, 20, 24, 30, 2, 14];
const previous = [null, null, null, 0, 2, 3, 1, 4, 5, null, 9];
for (const [job, rows] of Object.entries(ADVANCED)) {
  rows.forEach((s, i) => {
    s.advanced = true;
    s.opens = FIRST_JOB + ranks[i];
    if (i === 5 && s.power) s.bridge = true;
    if (i === 8) s.finish = true;
    if (s.kind !== 'passive') s.stats = SUPERIOR[job].stats;
    // Branches stay independent. One rank in the earlier technique is enough.
    if (previous[i] != null) s.requires = rows[previous[i]].id;
  });
}
