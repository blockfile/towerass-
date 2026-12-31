import { buffInfo } from './inspect.js';
import { buffLabel, cardSkill, skillBuff, CLASSES, LOAN_PRICE, SKILLS, STATUSES, skillAt, spellTiming, targetedAid } from '@ascension/shared';

// Show the circumstance that activates a trait. These examples are illustrative,
// never applied to the player's build or sent to the fight simulation.
const triggers = {
  tigerRhythm: ['Third basic hit', 'Faster Rising palm', 'palmStrike'],
  lastEmber: ['Release Asura Strike', 'Recover HP', 'asuraStrike'],
  watchfulEye: ['Perfect parry with five spheres', 'Shield', 'parry'],
  broadhead: ['Quick arrow at 6 m', 'Bleed', 'quickArrow'],
  armorPunch: ['Pinning shot', 'Sunder', 'pinningShot'],
  webBolt: ['Trap hit', 'Root', 'thornSnare'],
  anchorDrop: ['Perfect parry', 'Weaken', 'earthshaker'],
  blackLunge: ['Bleeding below half HP', 'Damage', 'rend'],
  thornStitch: ['Blade vs poison', 'Bleed', 'venomBlade'],
  inkCut: ['Perfect dodge', 'Critical chance', 'shadowstep'],
  rainNeedle: ['Lightning', 'Wet and Storm charge', 'arcLightning'],
  meltwater: ['Ice vs wet or frozen', 'Shield', 'frostNova'],
  riverStone: ['Light hit', 'Heal ally', 'radiance'],
  palmSeal: ['Blunt hit within 3 m', 'Silence', 'smite'],
  brassBand: ['Switch songs', 'Shield and damage', 'hymnOfValor'],
  lowVespers: ['Sound vs fear or silence', 'Faster Last verse', 'dissonance'],
  cryptFrost: ['Soul bolt vs curse', 'Slow', 'soulBolt'],
  tombSeal: ['Shadow vs curse', 'Weaken', 'evilEye'],
  wraithPower: ['Raise a monster', 'Stronger summon attacks', 'raiseDead'],
  viperShot: ['Quick arrow', 'Poison', 'quickArrow'],
  hailLine: ['Third arrow', 'Shorter cooldowns', 'quickArrow'],
  stillBreath: ['Pinning shot', 'Mana restored', 'pinningShot'],
  whistleBolt: ['Shoot from 9 m+', 'More damage', 'quickArrow'],
  siltShot: ['Shoot a rooted foe', 'Blind', 'quickArrow'],
  foxFire: ['Trap a poisoned foe', 'More damage', 'thornSnare'],
  tailTrack: ['Perfect Dodge', 'Haste', 'roll'],
  shieldRush: ['Perfect parry', 'Shorter cooldowns', 'parry'],
  brace: ['Strike while shielded', 'More Break', 'basic'],
  barbedEdge: ['Hit a bleeding foe', 'HP restored', 'basic'],
  redWind: ['Fight below half HP', 'More damage', 'basic'],
  steep: ['Cut a poisoned foe', 'Longer poison', 'basic'],
  greenFlood: ['Apply poison', 'Longer poison', 'venomBlade'],
  smellingSalts: ['Burn a poisoned foe', 'Mana restored', 'lampOil'],
  night: ['Wait in stealth', 'Stronger ambush', 'basic'],
  mirrorFangs: ['Attack from stealth', 'Stronger ambush', 'basic'],
  hunterMoon: ['Strike a bleeding foe', 'Shorter cooldown', 'shadowstep'],
  heat: ['Cast a fire spell', 'Gain a coal', 'fireball'],
  ionPulse: ['Strong reaction', 'More Break', 'arcLightning'],
  tailwind: ['Land a cast spell', 'Haste', 'fireball'],
  iceAnvil: ['Freeze a wet foe', 'More Break', 'frostNova'],
  polarStar: ['Perfect Dodge', 'Shorter cooldowns', 'roll'],
  clearPool: ['Heal below 35% HP', 'More healing', 'mend'],
  morningMist: ['Smite a wet foe', 'Mana restored', 'smite'],
  sunStance: ['Hit with light up close', 'Shorter cooldown', 'smite'],
  sunWheel: ['Hit a cursed foe', 'More Break', 'noonfall'],
  drumRoll: ['Attack during a song', 'More Break', 'chord'],
  medley: ['Switch songs', 'More damage', 'quickstep'],
  upbeat: ['Switch songs', 'Mana restored', 'quickstep'],
  hush: ['Hit a silenced foe', 'More damage', 'basic'],
  requital: ['Perfect Dodge', 'Shorter cooldown', 'roll'],
  parryWard: ['Perfect parry', 'Shield', 'parry'],
  riposte: ['Parry', 'Counterattack', 'parry'],
  perfectHaste: ['Perfect Dodge', 'Shorter cooldowns', 'roll'],
  perfectMana: ['Perfect Dodge', 'Mana restored', 'roll'],
  beat: ['Perfect Dodge', 'Stronger songs', 'roll'],
  burnReturn: ['Hit a burning foe', 'Mana restored', 'fireball'],
  cleanWard: ['Cleanse an ally', 'Shield', 'purify'],
  overheal: ['Heal past full HP', 'Shield', 'mend'],
  songLead: ['Start a song', 'Haste', 'hymnOfValor'],
  vsBroken: ['Hit during Break', 'More damage', 'basic'],
  vsSlow: ['Hit a slowed foe', 'More damage', 'basic'],
  vsStatus: ['Hit an afflicted foe', 'More damage', 'basic'],
  healing: ['Heal an ally', 'More healing', 'mend'],
  critDmg: ['Critical hit', 'More damage', 'basic'],
  poise: ['Hit an enemy', 'More Break', 'basic'],
};
const bonuses = {
  hpPct: 'More HP', defPct: 'More defense', manaPct: 'More mana', regenMana: 'Mana recovery',
  atkPct: 'More attack', matkPct: 'More M.ATK', crit: 'Higher crit chance', speed: 'More speed',
  dot: 'Stronger damage over time', buffTime: 'Longer buffs',
};

function recipient(s) {
  if (targetedAid(s) || s.hand || (s.aid.some(a => a.who === 'allies') && !s.power)) return 'ally';
  if (s.kind === 'aid' && !s.to.length && !s.again) return 'self';
  return 'enemy';
}

const cues = {
  cone: 'Strike up close', shot: 'Aim at a foe', line: 'Line up your shot', nova: 'Stand near a foe',
  leap: 'Leap to a spot', dash: 'Dash through a foe', blink: 'Aim at a foe', zone: 'Aim at the ground',
  field: 'Place a field', song: 'Play in range', aid: 'Cast on yourself',
};
const effects = {
  shot: 'Projectile hit', cone: 'Melee hit', line: 'Piercing hit', dash: 'Dash strike', blink: 'Strike from behind',
  nova: 'Area hit', zone: 'Area hit', leap: 'Landing hit', field: 'Repeated hits',
};
const special = {
  asuraStrike: 'Punch through one enemy',
  raiseDead: 'Raised monster attacks', soulSiphon: 'Drain and heal',
  jars: 'Jar placed', glassCurtain: 'Ice wall', threadOfLight: 'Linked', blackIce: 'Ice trail',
  openHand: 'Damage boost', bedrock: 'Brace', bloodPrice: 'Empowered skills', dare: 'Challenge',
  longNote: 'Slow', hangingStar: 'Star ready', stayingAxe: 'Axe planted', manaWard: 'Mana and shield',
  secondShadow: 'Echo', smokeVeil: 'Unseen', oathguard: 'Share damage',
  coldSpring: 'Wet and heal', daybreak: 'Mark and heal', fountain: 'Wet and heal', purify: 'Cleanse and heal',
};

function outcome(s, target) {
  if (s.links) {
    const oath = s.aid.find(a => a.who === 'ally').grant.find(g => g.id === 'oath');
    return Math.round(oath.value * 100) + '% redirected';
  }
  if (s.id === 'zen') return s.spheres + ' Spirit Spheres';
  if (!s.part && special[s.lent || s.id]) return special[s.lent || s.id];
  if (target !== 'enemy') {
    const aid = s.aid.filter(a => target === 'self' || a.who !== 'self');
    if (aid.some(a => a.raise)) return 'Revive';
    if (aid.some(a => a.heal)) return 'Restore HP';
    if (aid.some(a => a.shield)) return 'Shield';
    return STATUSES[aid[0]?.grant?.[0]?.id]?.name ?? 'Buff';
  }
  if (s.pierce) return 'Pierce enemies';
  if (s.n > 1 && s.arrow) return s.n + ' arrows';
  return STATUSES[s.to[0]?.id]?.name ?? (s.n > 1 ? s.n + ' projectiles' : effects[s.kind]) ?? 'Hit';
}

export function skillDemo(c, id) {
  const at = key => cardSkill(skillAt(key, c.castRanks?.[key] ?? (c.skills[key] || (SKILLS[key].lent ? LOAN_PRICE : 1))), c.stats.cards);
  const selected = at(id);
  const cast = s => {
    const target = recipient(s);
    let cue = cues[s.kind];
    if (s.kind === 'aid' && target === 'ally') cue = 'Select an ally';
    if (s.kind === 'shot' && s.castTime) cue = s.arrow ? 'Charge a shot' : 'Cast at a foe';
    if (s.channel) cue = 'Channel over a spot';
    if (s.trail) cue = 'Cast and move';
    const buff = buffInfo(s);
    const party = !!buff?.party;
    if (party && !buff.attribute) cue = 'Cast for your party';
    const result = buff?.attribute ? (party ? 'Party ' : 'Self ') + buffLabel(buff.id, buff.value) : outcome(s, target);
    return { s, target, cue, result, buff, party, wind: spellTiming(s, c.stats).wind };
  };
  if (id === 'steadyGrip') {
    const arrow = at('quickArrow');
    return [
      { ...cast(arrow), cue: 'First shot', trait: id },
      { ...cast(arrow), cue: 'Second shot', trait: id },
      { ...cast({ ...arrow, n: 2, spread: .032 }), cue: 'Third shot', trait: id, buff: skillBuff(selected), result: 'Two arrows + LUK' },
    ];
  }
  if (selected.kind === 'passive') {
    const keys = Object.keys(selected.mods);
    const trait = keys.find(k => triggers[k]);
    if (!trait) return [{ target: 'self', cue: 'Always active', result: bonuses[keys[0]], trait: keys[0] }];
    const [cue, result, action] = triggers[trait];
    const move = action === 'roll' || action === 'parry'
      ? { target: 'enemy', reaction: action }
      : cast(at(action === 'basic' ? CLASSES[c.classId].basic : action));
    return [{ ...move, trait, cue, result }];
  }
  if (selected.steps) {
    const steps = [at(selected.of), ...selected.steps.map(key => skillAt(key, selected.level))];
    return steps.map((s, i) => ({ ...cast(s), cue: i ? 'Press again' : 'First press', result: s.name }));
  }
  const first = cast(selected);
  if (selected.again) return [first, { ...cast(selected.again), cue: selected.links ? 'Select another ally' : 'Press again' }];
  return [first];
}
