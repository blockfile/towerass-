import { FIRST_JOB } from './jobs.js';
import { SUPERIOR } from './superior.js';

// Each job has four attacks, two support skills and
// five passives here, in addition to its craft, chain, two ways and master.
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
  const text = (self ? 'You gain ' : 'One hero within {aid.0.r} m gains ') + '{aid.0.grant.0.value%} ' + effect + ' for {aid.0.grant.0.time} s. '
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
    five: [cast ? 'Reduce cast time by 20%.' : 'Recover 4 mana on a hit, once per cast.', s => {
      if (cast) { s.dur -= s.wind * .2; s.wind *= .8; }
      else s.gain = 4;
    }],
  };
}

export const ADVANCED = {
  sharpshooter: [
    attack('whistleBolt', 'Whistling head', 'quickArrow', 'arrow', 'shot', 'blade', 'frightened', 1.84, 12, 6),
    rally('spotter', 'Spotter', 'eagleEye', 'bless', 'keen', 'shield'),
    passive('trueNorth', 'True north', 'longDraw', 'critDmg'),
    attack('armorPunch', 'Armor punch', 'broadhead', 'arrow', 'shot', 'blade', 'sunder', 2.45, 16, 8),
    passive('sightLine', 'Sight line', 'eagleEye', 'crit'),
    attack('hailLine', 'Hail of steel', 'splitVolley', 'arrowRain', 'zone', 'blade', 'bleed', 3.3, 21, 11, 3),
    rally('stillBreath', 'Still breath', 'steadyGrip', 'ward', 'tempo', 'heal', true),
    passive('heavyString', 'Heavy string', 'twinShot', 'poise'),
    attack('lanceBolt', 'Siege arrow', 'longDraw', 'arrow', 'shot', 'blade', 'stun', 5.8, 31, 17, 1, .58),
    passive('rangeDrill', 'Range drill', 'quickArrow', 'atkPct'),
    passive('deadCenter', 'Dead center', 'broadhead', 'vsBroken'),
  ],
  ranger: [
    attack('siltShot', 'Silt shot', 'pinningShot', 'arrow', 'shot', 'blade', 'blinded', 1.8, 12, 6),
    rally('fieldKit', 'Field dressing', 'woodcraft', 'heal', 'guard', 'heal'),
    passive('leafMantle', 'Leaf mantle', 'woodcraft', 'hpPct'),
    attack('webBolt', 'Web bolt', 'thornSnare', 'arrow', 'shot', 'blade', 'slow', 2.35, 15, 8),
    passive('sapCoat', 'Resin coating', 'viperShot', 'dot'),
    attack('foxFire', 'Fox trap', 'briarMaze', 'venomCloud', 'zone', 'poison', 'poison', 3.05, 20, 11, 2),
    rally('tailTrack', 'Fresh tracks', 'windstep', 'ward', 'swift', 'shield', true),
    passive('ambushPoint', 'Ambush point', 'thornSnare', 'vsSlow'),
    attack('blackthorn', 'Blackthorn volley', 'skyfallVolley', 'arrowRain', 'zone', 'blade', 'rooted', 5.5, 30, 17, 3, .53),
    passive('trailRations', 'Trail rations', 'woodcraft', 'manaPct'),
    passive('hunterInstinct', 'Hunting instinct', 'pinningShot', 'vsStatus'),
  ],
  holdfast: [
    attack('anchorDrop', 'Anchor drop', 'earthshaker', 'quake', 'nova', 'blunt', 'rooted', 1.85, 12, 6),
    rally('ironCircle', 'Iron circle', 'oathguard', 'ward', 'guard', 'shield'),
    passive('keel', 'Stone keel', 'thickSkin', 'hpPct'),
    attack('shieldRush', 'Shield rush', 'shieldBash', 'impact', 'dash', 'blunt', 'stun', 2.35, 15, 8),
    passive('adamant', 'Adamant', 'ironResolve', 'defPct'),
    attack('staticFence', 'Static fence', 'arcLightning', 'lightning', 'line', 'lightning', 'shocked', 3.25, 21, 11, 2),
    rally('brace', 'Brace', 'riposte', 'oath', 'sway', 'shield', true),
    passive('faultFinder', 'Fault finder', 'skysplitter', 'poise'),
    attack('bellTower', 'Bell tower', 'unbroken', 'skysplit', 'cone', 'blunt', 'sunder', 5.1, 29, 17, 3),
    passive('shieldTutor', 'Shield drill', 'ironResolve', 'perfectMana'),
    passive('siegeLore', 'Siege lore', 'earthshaker', 'vsBroken'),
  ],
  reaver: [
    attack('barbedEdge', 'Barbed edge', 'rend', 'rend', 'cone', 'blade', 'bleed', 1.75, 12, 6),
    rally('redWind', 'Red wind', 'battleTrance', 'fury', 'swift', 'heal', true),
    passive('hotBlood', 'Hot blood', 'weaponMaster', 'atkPct'),
    attack('blackLunge', 'Black lunge', 'shadowstep', 'shadow', 'dash', 'shadow', 'blinded', 2.45, 16, 8),
    passive('wolfHeart', 'Wolf heart', 'thickSkin', 'hpPct'),
    attack('sawWheel', 'Saw wheel', 'whirlwind', 'whirl', 'nova', 'blade', 'bleed', 3.25, 20, 11, 3),
    rally('bloodOath', 'Blood oath', 'oathguard', 'banner', 'might', 'shield'),
    passive('lastHunt', 'Last hunt', 'noQuarter', 'vsBroken'),
    attack('gallows', 'Gallows', 'executioner', 'execute', 'line', 'shadow', 'weaken', 5.4, 30, 17, 2),
    passive('bloodScent', 'Blood scent', 'keenEdge', 'crit'),
    passive('deepWounds', 'Deep wounds', 'toxicology', 'dot'),
  ],
  plaguewright: [
    attack('thornStitch', 'Thorn stitch', 'fanOfKnives', 'knives', 'line', 'blade', 'bleed', 1.6, 11, 6, 2),
    rally('antitoxin', 'Antitoxin', 'purify', 'purify', 'guard', 'heal', true),
    passive('distillation', 'Distillation', 'toxicology', 'dot'),
    attack('greenFlood', 'Green flood', 'venomCloud', 'venomCloud', 'zone', 'poison', 'poison', 2.25, 16, 8),
    passive('blackVial', 'Black vial', 'deepWell', 'manaPct'),
    attack('wick', 'Burning wick', 'fireball', 'fire', 'line', 'fire', 'burn', 3.5, 21, 11, 1, .44),
    rally('smellingSalts', 'Smelling salts', 'renewal', 'renew', 'tempo', 'heal'),
    passive('nightshade', 'Nightshade', 'opening', 'vsStatus'),
    attack('thornRain', 'Thorn rain', 'thousandStings', 'needles', 'zone', 'poison', 'weaken', 5.1, 30, 17, 5),
    passive('alembic', 'Arcane alembic', 'kindling', 'matkPct'),
    passive('corrosive', 'Corrosive salts', 'venomBlade', 'poise'),
  ],
  duskwalker: [
    attack('inkCut', 'Ink cut', 'smokeVeil', 'smoke', 'dash', 'shadow', 'blinded', 1.8, 12, 6),
    rally('ghostWalk', 'Ghost walk', 'afterimage', 'weave', 'swift', 'shield', true),
    passive('catEyes', 'Cat eyes', 'keenEdge', 'crit'),
    attack('mirrorFangs', 'Mirror fangs', 'twinFangs', 'knives', 'cone', 'blade', 'bleed', 2.4, 16, 8, 3),
    passive('hollowEdge', 'Hollow edge', 'executioner', 'critDmg'),
    attack('stolenVoice', 'Stolen voice', 'moonless', 'moonless', 'nova', 'shadow', 'silenced', 3.15, 21, 11),
    rally('hunterMoon', 'Hunter moon', 'battleTrance', 'fury', 'keen', 'heal'),
    passive('footfall', 'Quiet footfall', 'shadowstep', 'perfectMana'),
    attack('nightParade', 'Night parade', 'deathmark', 'shadow', 'line', 'shadow', 'cursed', 5.25, 29, 17, 5),
    passive('blindSpot', 'Blind spot', 'opening', 'vsStatus'),
    passive('nightArmor', 'Midnight armor', 'smokeVeil', 'defPct'),
  ],
  stormcaller: [
    attack('rainNeedle', 'Rain needle', 'icelance', 'lance', 'line', 'ice', 'wet', 1.75, 12, 6),
    rally('staticMantle', 'Static mantle', 'manaWard', 'ward', 'tempo', 'shield', true),
    passive('capacitor', 'Capacitor', 'deepWell', 'manaPct'),
    attack('fork', 'Forked sky', 'arcLightning', 'lightning', 'zone', 'lightning', 'shocked', 2.55, 17, 8, 2, .35),
    passive('liveWire', 'Live wire', 'surge', 'perfectMana'),
    attack('ionPulse', 'Ion pulse', 'arcaneBolt', 'arcane', 'nova', 'arcane', 'rooted', 3.35, 21, 11),
    rally('tailwind', 'Tailwind', 'quickstep', 'weave', 'swift', 'shield'),
    passive('flashpoint', 'Flashpoint', 'kindling', 'atkPct'),
    attack('sunLance', 'Sun lance', 'cataclysm', 'cataclysm', 'zone', 'fire', 'burn', 6, 33, 18, 2, .85),
    passive('stormFocus', 'Storm focus', 'arcaneBolt', 'matkPct'),
    passive('ballLightning', 'Ball lightning', 'keenEdge', 'crit'),
  ],
  winterwright: [
    attack('meltwater', 'Meltwater', 'frostNova', 'frost', 'nova', 'ice', 'wet', 1.7, 12, 6),
    rally('rimeMail', 'Rime mail', 'ironResolve', 'ward', 'guard', 'shield', true),
    passive('glacier', 'Glacier', 'manaWard', 'defPct'),
    attack('winterBreath', 'Winter breath', 'blizzard', 'blizzard', 'cone', 'ice', 'frozen', 2.5, 17, 8, 1, .35),
    passive('crystalLens', 'Crystal lens', 'coldSnap', 'vsSlow'),
    attack('iceAnvil', 'Icefall', 'earthshaker', 'quake', 'zone', 'blunt', 'slow', 3.7, 22, 11, 1, .5),
    rally('polarStar', 'Polar star', 'spellweave', 'weave', 'tempo', 'shield'),
    passive('snowpack', 'Snowpack', 'deepWell', 'manaPct'),
    { ...attack('fallingShelf', 'Falling shelf', 'starfall', 'starfall', 'zone', 'ice', 'frozen', 5.85, 33, 18, 3, .78),
      channel: true, delay: 0, every: .55 },
    passive('frostScript', 'Frost script', 'icelance', 'matkPct'),
    passive('permafrost', 'Permafrost', 'coldSnap', 'hpPct'),
  ],
  wellkeeper: [
    attack('riverStone', 'River stone', 'smite', 'impact', 'line', 'blunt', 'wet', 1.65, 11, 6),
    rally('clearPool', 'Clear pool', 'mend', 'heal', 'guard', 'heal'),
    passive('sustenance', 'Sustenance', 'gentleHands', 'healing'),
    attack('morningMist', 'Morning mist', 'radiance', 'radiance', 'nova', 'light', 'blinded', 2.15, 15, 8),
    passive('deepRoots', 'Deep roots', 'thickSkin', 'hpPct'),
    { ...attack('fountain', 'Silver fountain', 'renewal', 'spring', 'zone', 'light', 'wet', 3.2, 19, 11, 3, .42),
      channel: true, delay: 0, every: .6,
      aid: [{ who: 'allies', everyHit: true, heal: { power: .1, self: .5 } }],
      text: '{hits} pulses within {r} m deal {power%} total light damage and soak enemies for {to.0.time} s. Each pulse heals allies in the water for {aid.0.heal.power%} of your healing power.' },
    rally('lifeRaft', 'Life raft', 'aegis', 'aegis', 'swift', 'shield'),
    passive('afterglow', 'Afterglow', 'lastingLight', 'buffTime'),
    attack('hallowedRain', 'Hallowed rain', 'daybreak', 'daybreak', 'zone', 'light', 'weaken', 5.25, 29, 17, 3, .65),
    passive('sacredFont', 'Sacred font', 'smite', 'matkPct'),
    passive('springTide', 'Spring tide', 'deepWell', 'manaPct'),
  ],
  dawnhammer: [
    attack('palmSeal', 'Palm seal', 'smite', 'impact', 'cone', 'blunt', 'stun', 1.75, 12, 6),
    rally('sunStance', 'Sun stance', 'blessing', 'bless', 'might', 'shield', true),
    passive('brightSteel', 'Bright steel', 'weaponMaster', 'poise'),
    attack('pilgrimFlurry', 'Pilgrim flurry', 'twinFangs', 'holy', 'cone', 'blade', 'cursed', 2.45, 16, 8, 4),
    passive('temperedSoul', 'Tempered soul', 'devotion', 'atkPct'),
    attack('sunWheel', 'Sun wheel', 'radiance', 'radiance', 'nova', 'light', 'shocked', 3.3, 21, 11),
    rally('vigil', 'Vigil', 'oathguard', 'oath', 'sway', 'heal'),
    passive('resolve', 'Monastic resolve', 'ironResolve', 'perfectMana'),
    attack('mountainFall', 'Mountain fall', 'skysplitter', 'skysplit', 'cone', 'blunt', 'sunder', 5.5, 30, 17),
    passive('sunPrayer', 'Sun prayer', 'smite', 'matkPct'),
    passive('ironBody', 'Iron body', 'thickSkin', 'defPct'),
  ],
  warsinger: [
    attack('drumRoll', 'Drum roll', 'chord', 'dissonance', 'line', 'sound', 'frightened', 1.75, 11, 6, 3),
    rally('upbeat', 'Upbeat', 'quickstep', 'crescendo', 'swift', 'heal'),
    passive('fullLungs', 'Full lungs', 'carryingVoice', 'buffTime'),
    attack('clefCut', 'Clef cut', 'whirlwind', 'slash', 'dash', 'blade', 'bleed', 2.4, 16, 8),
    passive('warDrums', 'War drums', 'onTheBeat', 'poise'),
    attack('brassBand', 'Brass band', 'crescendo', 'crescendo', 'nova', 'sound', 'stun', 3.15, 20, 11, 2),
    rally('battleChoir', 'Battle choir', 'hymnOfValor', 'anthem', 'keen', 'shield'),
    passive('stagecraft', 'Stagecraft', 'perfectPitch', 'crit'),
    attack('silverMarch', 'Silver march', 'anthem', 'knives', 'line', 'blade', 'weaken', 5.1, 30, 17, 4),
    passive('overtone', 'Overtone', 'chord', 'matkPct'),
    passive('drillMaster', 'Drill master', 'keenEdge', 'critDmg'),
  ],
  gravesinger: [
    attack('hush', 'Hush', 'lullaby', 'dissonance', 'cone', 'sound', 'silenced', 1.75, 11, 6),
    rally('requital', 'Requital', 'hearthsong', 'renew', 'tempo', 'heal', true),
    passive('undertone', 'Undertone', 'heckler', 'vsStatus'),
    attack('lowVespers', 'Low vespers', 'requiem', 'requiem', 'line', 'shadow', 'cursed', 2.3, 15, 8, 2),
    passive('stillAir', 'Still air', 'deepWell', 'manaPct'),
    attack('paleFire', 'Pale fire', 'daybreak', 'holy', 'zone', 'light', 'frightened', 3.5, 21, 11, 1, .47),
    rally('wakeSong', 'Wake song', 'dirgeOfDoubt', 'anthem', 'guard', 'shield'),
    passive('lastBreath', 'Last breath', 'shatterpoint', 'vsBroken'),
    attack('funeralBell', 'Funeral bell', 'dissonance', 'shatter', 'nova', 'sound', 'silenced', 5.65, 31, 17, 3, .6),
    passive('darkHarmony', 'Dark harmony', 'requiem', 'matkPct'),
    passive('requiemEcho', 'Final echo', 'perfectPitch', 'critDmg'),
  ],
};

const ranks = [1, 3, 6, 8, 12, 16, 20, 24, 30, 2, 14];
const previous = [null, null, null, 0, 2, 3, 1, 4, 5, null, 9];
for (const [job, rows] of Object.entries(ADVANCED)) {
  rows.forEach((s, i) => {
    s.advanced = true;
    s.opens = FIRST_JOB + ranks[i];
    if (i === 5) s.bridge = true;
    if (i === 8) s.finish = true;
    if (s.kind !== 'passive') s.stats = SUPERIOR[job].stats;
    // Branches stay independent. One rank in the earlier technique is enough.
    if (previous[i] != null) s.requires = rows[previous[i]].id;
  });
}
