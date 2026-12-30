/**
 * Hero skills for real-time combat. Times are in seconds, distances in world units. Written for skill level 1;
 * skillAt() gives a skill as it is at a higher level.
 *
 *   kind   cone | nova (around the hero) | line (forward, through everything) | dash (forward, hits along the way)
 *          leap (to the aim point) | blink (behind the enemy nearest the aim point) | shot
 *          zone (once at the aim point, after `delay`) | field (stays at the aim point for `time`, works every `every`)
 *          song (follows the hero for `time` or until the next song; works on everyone within `r`)
 *          aid (nothing but its `aid`) | passive (`mods` per level, always active, takes no slot)
 *   wind   seconds from press to release. dur includes recovery. castTime marks interruptible preparations. Channels stay interruptible until the last pulse.
 *   power  damage as a multiple of attack, split over `hits` that are `every` apart. For a field: per second.
 *   poise  how much it fills an enemy's Break bar. For a field: per second.
 *   element what kind of damage it does, which decides what it is strong and weak against: see effects.js
 *   critIf always a critical hit on an enemy with this status, or that is `broken`; or a list of them
 *   to     statuses given to every enemy it strikes. `lesser` ones do not work on bosses. An aid with an `r` of its own
 *            gives them to every enemy that near the hero, without a blow.
 *   aid    what it does for heroes, a list of { who: self|ally|allies, r, heal, shield, grant, mana, cleanse, raise }
 *            ally: the chosen hero. On-hit effects may instead choose by missing HP. r: how far help reaches.
 *            heal { power, self }: caster healing power x power, times `self` on yourself
 *            shield { power, hpPct, time, self }   grant: statuses   mana: share of maximum mana
 *            cleanse: removes harmful statuses     raise { hp, n }: revives n fallen allies with that share of HP
 *            In a zone, field or song, `r` is left out: it reaches whoever stands inside.
 *   A status is { id, time, value, power }: `value` is its strength, `power` its damage or healing per second as a share of attack or healing power.
 *
 * Growth per level: every power, heal and shield by GROWTH; every reach by REACH_STEP, as REACH says for its kind; help
 * without a reach lasts longer by LAST_STEP instead; a status value by its `up`, a status time by its `more`; other
 * numbers by `per`. At level 5 and 10 `five` and `ten` add something new: [what the player reads, change].
 * `clip` and `fx` are read only by the client.
 */
import { CLASSES } from './classes.js';
import { PER_POINT } from './jobs.js';
import { NECROMANCY } from './necromancy.js';
import { MONK } from './monk.js';
import { ARCHERY } from './archery.js';
import { haste, windEvasion } from './combat.js';
import { reactionsOf, reacts } from './effects.js';
import { BUFFS, buffLabel, skillBuff } from './buffs.js';
import { ADVANCED } from './advanced.js';
import { SUPERIOR_ROWS } from './superior.js';
import { WAY_ROWS, LOANS, LOAN_PRICE, lent } from './weave.js';
import { UNSEEN } from './unseen.js';

export const STATUSES = {
  stormCharge: { name: 'Storm charge', bad: false, desc: 'Fire and ice spells deal more damage.' },
  windWalker: { name: 'Wind Walker', party: true, bad: false, desc: 'Move faster and evade more ordinary attacks. Boss attacks bypass automatic evasion.' },
  falconPact: { name: 'Falcon pact', bad: false, desc: 'A falcon strikes with every third arrow hit.' },
  spiritOrbs: { name: 'Spirit Spheres', bad: false, desc: 'Up to five charges for Monk techniques. Gain one on every third successful basic attack or perfect defense.' },
  fury: { name: 'Fury', bad: false, desc: 'Enables Asura Strike and raises critical chance.' },
  drained: { name: 'Exhausted', bad: false, desc: 'Natural and basic attack mana recovery are suspended. Draughts and ally support still work.' },
  openGate: { name: 'Open gate', bad: false, desc: 'Asura Strike needs four spheres and releases instantly while Fury is active.' },
  wraith: { name: 'Raised', bad: false, desc: 'Fallen monsters fight for you. Each attacks a nearby enemy every 1.2 s.' },
  ...Object.fromEntries(Object.entries(BUFFS).map(([id, { name, desc }]) => [id, { name, desc, bad: false }])),
  burn: { name: 'Burn', bad: true, desc: 'Takes fire damage every second.' },
  poison: { name: 'Poison', bad: true, desc: 'Takes poison damage every second.' },
  bleed: { name: 'Bleed', bad: true, desc: 'Loses HP every second.' },
  stun: { name: 'Stun', bad: true, desc: 'Cannot move or act.', foe: 'Cannot move or act.', boss: 'Moves, turns and recovers more slowly.' },
  slow: { name: 'Slow', bad: true, desc: 'Moves and recovers more slowly.' },
  weaken: { name: 'Weaken', bad: true, desc: 'Deals less damage.' },
  sunder: { name: 'Sunder', bad: true, desc: 'Takes more damage.' },
  mark: { name: 'Mark', bad: true, desc: 'The next skill that hits does much more damage.' },
  frozen: { name: 'Frozen', bad: true, desc: 'Encased in ice.', foe: 'Cannot move or act.', boss: 'Moves, turns and recovers about half as fast.' },
  wet: { name: 'Wet', bad: true, desc: 'Soaked and slipping.', foe: 'Turns half as fast: step aside and its blow misses.', boss: 'Turns a third slower.' },
  shocked: { name: 'Shocked', bad: true, desc: 'Twitching with lightning.', foe: 'Drops what it was about to do, and blows fill its Break bar 30% faster.', boss: 'Blows fill its Break bar 30% faster.' },
  rooted: { name: 'Rooted', bad: true, desc: 'Held to the ground.', foe: 'Cannot walk, leap or charge. It still strikes whoever is near.', boss: 'Starts no leap, charge or step through shadows, and walks a third as fast.' },
  blinded: { name: 'Blinded', bad: true, desc: 'Sees nothing.', foe: 'Cannot follow you, and its blows and shots go astray.', boss: 'Cannot follow you while it aims, and misses its mark a little.' },
  silenced: { name: 'Silenced', bad: true, desc: 'Not a word comes out.', foe: 'Casts and shoots nothing.', boss: 'Casts and shoots nothing, unless it knows nothing else.' },
  cursed: { name: 'Cursed', bad: true, desc: 'Hurts itself with every blow.', foe: 'Hurts itself with every attack.', boss: 'Hurts itself with every attack.' },
  frightened: { name: 'Frightened', bad: true, desc: 'Flees the attacker and cannot act.', foe: 'Runs away and starts no attack.', boss: 'Backs away between its attacks.' },
  guard: { name: 'Guard', bad: false, desc: 'Takes less damage.' },
  aegis: { name: 'Aegis', bad: false, desc: 'The next blow does no damage.' },
  oath: { name: 'Oath', bad: false, desc: 'A warrior takes part of the damage.' },
  regen: { name: 'Regeneration', bad: false, desc: 'Recovers HP every second.' },
  focus: { name: 'Focus', bad: false, desc: 'Deals 30% more damage after a perfect dodge or parry.' },
  consecrated: { name: 'Blessed weapon', bad: false, desc: 'Weapon hits use Light when it deals more damage.' },
  might: { name: 'Might', bad: false, desc: 'Deals more damage.' },
  keen: { name: 'Keen', bad: false, desc: 'Lands critical hits more often.' },
  heat: { name: 'White heat', bad: false, desc: 'Each coal increases damage.' },
  overheat: { name: 'Five coals', bad: false, desc: 'Your next fire skill costs 8% HP. A perfect answer removes a coal.' },
  verve: { name: 'Medley', bad: false, desc: 'Deals more damage.' },
  sway: { name: 'Standing firm', bad: false, desc: 'Blows fill the Break bar faster.' },
  echo: { name: 'Second shadow', bad: false, desc: 'A shadow repeats your skills.' },
  swift: { name: 'Swift', bad: false, desc: 'Moves and acts faster.' },
  tempo: { name: 'Tempo', bad: false, desc: 'Skills are ready again sooner.' },
  flow: { name: 'Flow', bad: false, desc: 'Mana comes back faster.' },
  taunt: { name: 'Taunt', bad: false, desc: 'Enemies go for this hero.' },
  veil: { name: 'Unseen', bad: false, desc: 'No enemy sees you until you strike or are hit. Your first blow is an ambush: always critical, and stronger.' },
};

/** The order in which statuses are listed. */
export const STATUS_ORDER = Object.keys(STATUSES);
/** What a fight snapshot says about a unit in one number. Statuses come as events: see server/src/game/fight.js. */
export const UNIT_FLAG = { down: 1, broken: 2, offline: 4, wounded: 8, recovering: 16 };

export const SKILL_MAX = 10;
export const PASSIVE_MAX = 5;
export const GROWTH = 0.07;
/** Reach grows by this share of what it was at level 1: a third more at level 10. */
export const REACH_STEP = 1 / 27;
/** Which numbers of a kind are its reach, and how much of the step each takes. */
export const REACH = {
  cone: { r: 1, arc: 0.3 }, nova: { r: 1 }, line: { w: 1, range: 0.5 }, dash: { range: 0.5, w: 1 }, leap: { r: 1, range: 0.5 }, blink: { range: 1 },
  shot: { range: 1, size: 0.5, blast: 1 }, zone: { r: 1 }, field: { r: 1 }, song: { r: 1 }, aid: { r: 1 },
};
/** Help that reaches this far already reaches everyone. */
const EVERYWHERE = 24;
/** Everything measured in metres. */
const LENGTHS = ['r', 'w', 'range', 'blast', 'spreadTo'];
/** Help without a reach lasts this share longer per level. */
const LAST_STEP = 0.02;

const list = [
  ...ARCHERY,
  ...MONK,
  ...NECROMANCY,
  // ================================================================ Warrior
  { id: 'strike', name: 'Strike', text: 'A wide swing for {power%} blade damage, {r} m far. Hits restore up to {gain} mana per second.', element: 'blade', kind: 'cone', r: 3, arc: 2.2, wind: 0.13, dur: 0.46, power: 1, poise: 1.6, gain: 5, clip: 'attack', fx: 'slash',
    five: ['Hits restore up to 7 mana per second.', (s) => { s.gain = 7; }], ten: ['Reaches further still and fills more of the Break bar.', (s) => { s.r *= 1.05; s.poise = 2.6; }] },
  // Bulwark
  { id: 'shieldBash', name: 'Shield bash', text: 'Lunge {range} m forward for {power%} blunt damage. Fills much of the Break bar and stuns for {to.0.time} s.', element: 'blunt', kind: 'dash', range: 3, w: 2.2, wind: 0.12, dur: 0.5, power: 1.6, poise: 12, mana: 14, cd: 6, to: [{ id: 'stun', time: 1.6 }], clip: 'heavy', fx: 'impact',
    five: ['Fills even more of the Break bar.', (s) => { s.poise = 17; }], ten: ['Also weakens what it hits by 6% for 5 s.', (s) => { s.to.push({ id: 'weaken', time: 5, value: 0.06 }); }] },
  { id: 'ironResolve', name: 'Iron resolve', text: 'Gain a shield worth {aid.0.shield.hpPct%} of maximum HP, take {aid.0.grant.0.value%} less damage and draw enemies to you for {aid.0.grant.0.time} s.', kind: 'aid', wind: 0.05, dur: 0.3, mana: 18, cd: 16, aid: [{ who: 'self', shield: { hpPct: 0.14, time: 6 }, grant: [{ id: 'guard', time: 6, value: 0.2, up: 0.004 }, { id: 'taunt', time: 6 }] }], clip: 'guard', fx: 'ward',
    five: ['Lasts {aid.0.shield.time} s.', (s) => { s.aid[0].shield.time = 8; for (const g of s.aid[0].grant) g.time = 8; }], ten: ['One chosen teammate takes 6% less damage too.', (s) => { s.aid.push({ who: 'ally', r: 7, others: true, grant: [{ id: 'guard', time: 8, value: 0.06 }] }); }] },
  { id: 'thickSkin', name: 'Weathered', text: '{mods.hpPct%} more HP and {mods.defPct%} more defense. A perfect parry shields {mods.parryWard%} of your HP for 3 s, once every 6 s.', kind: 'passive', mods: { hpPct: 0.02, defPct: 0.03, parryWard: .004 } },
  { id: 'oathguard', name: 'Oathguard', text: 'For {aid.0.grant.0.time} s you take {aid.0.grant.0.value%} of the damage meant for the ally you point at, up to {aid.0.r} m away.', kind: 'aid', wind: 0.08, dur: 0.35, mana: 16, cd: 14, aid: [{ who: 'ally', r: 14, others: true, grant: [{ id: 'oath', time: 8, value: 0.36, up: 0.012 }] }], clip: 'shout', fx: 'oath',
    five: ['The ally also gains a shield worth 8% of your maximum HP.', (s) => { s.aid[0].shield = { ownHpPct: 0.08, time: 8 }; }], ten: ['Lasts 12 s.', (s) => { s.aid[0].grant[0].time = 12; s.aid[0].shield.time = 12; }] },
  { id: 'earthshaker', name: 'Earthshaker', text: 'Slam the ground for {power%} blunt damage to everything within {r} m. Slows enemies by {to.0.value%} for {to.0.time} s, roots them for {to.1.time} s and stuns lesser ones.', element: 'blunt', kind: 'nova', r: 4.6, wind: 0.3, dur: 0.65, power: 2.1, poise: 13, mana: 24, cd: 11, to: [{ id: 'slow', time: 4, value: 0.25 }, { id: 'rooted', time: 2.5 }, { id: 'stun', time: 1.2, lesser: true }], clip: 'heavy', fx: 'quake',
    five: ['Reaches further still.', (s) => { s.r *= 1.08; }], ten: ['Leaves armor cracked: enemies take 8% more damage for 5 s.', (s) => { s.to.push({ id: 'sunder', time: 5, value: 0.08 }); }] },
  { id: 'riposte', name: 'Riposte', text: 'A parry strikes back for {mods.riposte%} damage.', kind: 'passive', mods: { riposte: 0.4 } },
  { id: 'unbroken', name: 'Unbroken line', text: 'One hero within {aid.0.r} m takes {aid.0.grant.0.value%} less damage for {aid.0.grant.0.time} s, and enemies turn to you.', kind: 'aid', wind: 0.2, dur: 0.55, mana: 34, cd: 36, aid: [{ who: 'ally', r: 10, grant: [{ id: 'guard', time: 7, value: 0.18, up: 0.006 }] }, { who: 'self', grant: [{ id: 'taunt', time: 7 }] }], clip: 'shout', fx: 'banner',
    five: ['Also gives a shield worth 60% of your attack.', (s) => { s.aid[0].shield = { power: 0.6, time: 7 }; }], ten: ['The next blow against the chosen hero does nothing.', (s) => { s.aid[0].grant.push({ id: 'aegis', time: 2, value: 1 }); }] },
  // Warpath
  { id: 'whirlwind', name: 'Whirlwind', text: 'Spin for {hits} hits, {power%} blade damage in total, on everything within {r} m.', critIf: 'bleed', element: 'blade', kind: 'nova', r: 3.5, wind: 0.15, dur: 0.75, power: 2.7, hits: 3, every: 0.2, poise: 6, mana: 20, cd: 7, clip: 'spin', fx: 'whirl',
    five: ['One more turn.', (s) => { s.hits = 4; s.power *= 1.12; s.dur = 0.85; }], ten: ['Reaches further still, and each turn that hits restores 1% of your HP.', (s) => { s.r *= 1.05; s.mendOnHit = 0.01; }] },
  { id: 'rend', name: 'Rend', text: 'A deep cut, {r} m far, for {power%} blade damage that bleeds for {to.0.power%} per second over {to.0.time} s.', element: 'blade', kind: 'cone', r: 3.4, arc: 1.7, wind: 0.14, dur: 0.48, power: 1.45, poise: 4, mana: 16, cd: 6, to: [{ id: 'bleed', time: 6, power: 0.32 }], clip: 'attack', fx: 'rend',
    five: ['Bleeds for 9 s.', (s) => { s.to[0].time = 9; }], ten: ['Enemies that bleed take 8% more damage for 6 s.', (s) => { s.to.push({ id: 'sunder', time: 6, value: 0.08 }); }] },
  { id: 'weaponMaster', name: 'Weapon mastery', text: '{mods.atkPct%} more ATK and M.ATK, and blows fill the Break bar {mods.poise%} faster.', kind: 'passive', mods: { atkPct: 0.03, poise: 0.05 } },
  { id: 'executioner', name: 'Executioner', text: 'Leap up to {range} m and strike everything within {r} m for {power%} blade damage, or {execute.power%} to enemies below {execute.below%} HP.', critIf: 'sunder', element: 'blade', kind: 'leap', range: 7, r: 2.6, wind: 0.42, dur: 0.75, power: 3.8, execute: { below: 0.35, power: 6.2 }, poise: 9, mana: 30, cd: 12, clip: 'leap', fx: 'execute',
    five: ['Works on enemies below 45% HP.', (s) => { s.execute.below = 0.45; }], ten: ['Killing with it makes it ready again.', (s) => { s.resetOnKill = true; }] },
  { id: 'battleTrance', name: 'Battle trance', text: 'Deal {aid.0.grant.0.value%} more damage and move {aid.0.grant.1.value%} faster for {aid.0.grant.0.time} s. The cry frightens enemies within {r} m for {to.0.time} s.', kind: 'aid', r: 4.5, wind: 0.05, dur: 0.3, mana: 20, cd: 22, to: [{ id: 'frightened', time: 2.5 }], aid: [{ who: 'self', grant: [{ id: 'might', time: 8, value: 0.18, up: 0.012 }, { id: 'swift', time: 8, value: 0.1 }] }], clip: 'shout', fx: 'fury',
    five: ['Lasts 11 s.', (s) => { for (const g of s.aid[0].grant) g.time = 11; }], ten: ['One chosen teammate deals 10% more damage too.', (s) => { s.aid.push({ who: 'ally', r: 9, others: true, grant: [{ id: 'might', time: 11, value: 0.1 }] }); }] },
  { id: 'noQuarter', name: 'No quarter', text: '{mods.vsBroken%} more damage to broken enemies. Hitting a broken foe grants {mods.shatterRush%} speed for 3 s, once every 6 s.', kind: 'passive', mods: { vsBroken: 0.08, shatterRush: .02 } },
  { id: 'skysplitter', name: 'Skysplitter', text: 'A wave of force flies {range} m ahead, {w} m wide, for {power%} blade damage and leaves enemies taking {to.0.value%} more damage for {to.0.time} s.', element: 'blade', kind: 'line', range: 12, w: 2.6, wind: 0.4, dur: 0.8, power: 7.6, poise: 16, mana: 52, cd: 24, to: [{ id: 'sunder', time: 6, value: 0.1, up: 0.005 }], clip: 'heavy', fx: 'skysplit',
    five: ['The wave is wider still.', (s) => { s.w *= 1.22; }], ten: ['Always a critical hit on a broken enemy.', (s) => { s.critIf = 'broken'; }] },

  // ================================================================ Assassin
  { id: 'twinFangs', name: 'Twin fangs', text: 'Two quick cuts, {r} m far, for {power%} blade damage in total. Hits restore up to {gain} mana per second.', element: 'blade', kind: 'cone', r: 2.5, arc: 2, wind: 0.08, dur: 0.34, power: 0.74, hits: 2, every: 0.08, poise: 1, gain: 4, clip: 'flurry', fx: 'slash',
    five: ['Hits restore up to 6 mana per second.', (s) => { s.gain = 6; }], ten: ['A third cut.', (s) => { s.hits = 3; s.power *= 1.15; }] },
  // Venom
  { id: 'venomBlade', name: 'Venom blade', text: 'Dash {range} m through enemies for {power%} blade damage and poison them for {to.0.power%} per second over {to.0.time} s.', element: 'blade', kind: 'dash', range: 5, w: 1.8, wind: 0.08, dur: 0.36, power: 1.2, poise: 3, mana: 14, cd: 5, to: [{ id: 'poison', time: 6, power: 0.36 }], clip: 'attack', fx: 'venom',
    five: ['The poison lasts 9 s.', (s) => { s.to[0].time = 9; }], ten: ['Untouchable while dashing.', (s) => { s.iframes = 0.35; }] },
  { id: 'numbingDart', name: 'Numbing dart', text: 'A dart for {power%} poison damage, {range} m far. Its target deals {to.0.value%} less damage for {to.0.time} s.', element: 'poison', kind: 'shot', n: 1, spread: 0, speed: 22, range: 12, size: 0.3, wind: 0.1, dur: 0.36, power: 1.25, poise: 3, mana: 14, cd: 8, to: [{ id: 'weaken', time: 6, value: 0.14, up: 0.004 }], clip: 'cast', fx: 'dart',
    five: ['Also slows by 20%.', (s) => { s.to.push({ id: 'slow', time: 6, value: 0.2 }); }], ten: ['Goes through everything in its way.', (s) => { s.pierce = true; }] },
  { id: 'toxicology', name: 'Toxicology', text: 'Poison, burning and bleeding do {mods.dot%} more damage. A hit on a poisoned foe takes {mods.toxinStep} s off Venom blade every 5 s.', kind: 'passive', mods: { dot: 0.08, toxinStep: .24 } },
  { id: 'venomCloud', name: 'Venom cloud', text: 'A cloud {r} m around the aim point stays for {time} s. Enemies in it take {power%} poison damage per second and are poisoned.', element: 'poison', kind: 'field', range: 10, r: 3, time: 6, every: 0.5, wind: 0.15, dur: 0.4, power: 0.42, poise: 2, mana: 24, cd: 13, to: [{ id: 'poison', time: 3, power: 0.3 }], clip: 'cast', fx: 'venomCloud',
    five: ['The cloud is larger still.', (s) => { s.r *= 1.12; }], ten: ['Enemies in it take 8% more damage.', (s) => { s.to.push({ id: 'sunder', time: 1.5, value: 0.08 }); }] },
  { id: 'rupture', name: 'Rupture', text: 'A cut, {r} m far, for {power%} blade damage that makes all remaining poison, burning and bleeding do its damage at once, plus {rupture%}. The wound itself then bleeds for {to.0.power%} per second over {to.0.time} s.', element: 'blade', kind: 'cone', r: 3, arc: 1.8, wind: 0.14, dur: 0.45, power: 2.2, rupture: 0.2, poise: 6, mana: 22, cd: 10, per: { rupture: 0.03 }, to: [{ id: 'bleed', time: 5, power: 0.1 }], clip: 'heavy', fx: 'rupture',
    five: ['Leaves a third of the poison in place.', (s) => { s.keep = 0.34; }], ten: ['Spreads the poison to enemies nearby.', (s) => { s.spreadTo = 4; }] },
  { id: 'opening', name: 'Exploit weakness', text: '{mods.vsStatus%} more damage to enemies with any harmful effect. A blade hit from behind takes {mods.backstepHaste} s off Shadowstep, once every 4 s.', kind: 'passive', mods: { vsStatus: 0.04, backstepHaste: .2 } },
  { id: 'thousandStings', name: 'Thousand stings', text: 'Throw {n} poisoned needles {range} m in every direction, {power%} poison damage each. Further needles on the same target deal {repeatPower%} of that damage. They poison for {to.0.power%} per second over {to.0.time} s.', critIf: 'weaken', element: 'poison', kind: 'shot', n: 16, repeatPower: 0.6, spread: 6.28, speed: 15, range: 9, size: 0.3, wind: 0.2, dur: 0.6, power: 0.8, poise: 1.2, mana: 40, cd: 24, to: [{ id: 'poison', time: 6, power: 0.45 }], clip: 'spin', fx: 'needles',
    five: ['The needles go through enemies.', (s) => { s.pierce = true; }], ten: ['You are untouchable while you throw.', (s) => { s.iframes = 0.6; }] },
  // Shadow
  { id: 'fanOfKnives', name: 'Fan of knives', text: 'Throw {n} knives {range} m far in a fan for {power%} blade damage each. Further knives on the same target deal {repeatPower%} of that damage. What they hit bleeds for {to.0.power%} per second over {to.0.time} s.', element: 'blade', kind: 'shot', n: 7, repeatPower: 0.7, spread: 1.05, speed: 19, range: 10, size: 0.28, wind: 0.12, dur: 0.4, power: 0.38, poise: 1, mana: 20, cd: 6, to: [{ id: 'bleed', time: 4, power: 0.1 }], clip: 'spin', fx: 'knives',
    five: ['Two more knives.', (s) => { s.n = 9; s.spread = 1.25; }], ten: ['The bleeding is twice as strong and lasts 6 s.', (s) => { Object.assign(s.to[0], { time: 6, power: s.to[0].power * 2 }); }] },
  { id: 'shadowstep', name: 'Shadowstep', text: 'Appear behind an enemy up to {range} m away for {power%} shadow damage. Untouchable for {iframes} s.', element: 'shadow', kind: 'blink', range: 10, r: 2.4, wind: 0.1, dur: 0.35, power: 1.5, iframes: 0.6, poise: 3, mana: 18, cd: 9, per: { cd: -0.2 }, clip: 'attack', fx: 'shadow',
    five: ['Your critical chance rises by 15% for 4 s.', (s) => { s.aid.push({ who: 'self', grant: [{ id: 'keen', time: 4, value: 0.15 }] }); }], ten: ['Marks the target: the next skill does 40% more damage.', (s) => { s.to.push({ id: 'mark', time: 6, value: 0.4 }); }] },
  { id: 'keenEdge', name: 'Keen edge', text: '{mods.crit} more critical chance and {mods.critDmg} more critical damage.', kind: 'passive', mods: { crit: 1.5, critDmg: 3 } },
  { id: 'smokeVeil', name: 'Smoke veil', text: 'Vanish in smoke: no enemy sees you for {aid.0.grant.0.time} s, or {aid.0.grant.0.onBoss} s with a boss there, until you strike or are hit. Your first blow is an ambush, always critical and {aid.0.grant.0.value%} stronger, more from behind. You move {aid.0.grant.1.value%} faster, and the smoke blinds enemies within {r} m for {to.0.time} s.', kind: 'aid', r: 4, wind: 0.02, dur: 0.2, iframes: 0.4, mana: 18, cd: 18, per: { cd: -0.4 }, to: [{ id: 'blinded', time: 3 }], aid: [{ who: 'self', grant: [{ id: 'veil', time: 3, more: 0.11, value: 0.5, up: 0.02 }, { id: 'swift', time: 4, value: 0.2 }] }], clip: 'roll', fx: 'smoke',
    five: ['Your critical chance rises by 40% for 4 s, also once you are seen again.', (s) => { s.aid[0].grant.push({ id: 'keen', time: 4, value: 0.4 }); }], ten: ['Dodges are ready again at once.', (s) => { s.freshDodges = true; }] },
  { id: 'deathmark', name: 'Deathmark', text: 'A single cut, {r} m far, for {power%} shadow damage. Always a critical hit on a poisoned or broken enemy.', element: 'shadow', kind: 'cone', r: 3.2, arc: 1.5, wind: 0.24, dur: 0.6, power: 3.6, critIf: ['poison', 'broken'], poise: 8, mana: 32, cd: 13, clip: 'heavy', fx: 'execute',
    five: ['The enemy then takes 8% more damage for 6 s.', (s) => { s.to.push({ id: 'sunder', time: 6, value: 0.08 }); }], ten: ['Against enemies below 30% HP it does half as much again.', (s) => { s.execute = { below: 0.3, power: s.power * 1.5 }; }] },
  { id: 'afterimage', name: 'Afterimage', text: 'A perfect dodge or parry takes {mods.perfectHaste} s off every cooldown.', kind: 'passive', mods: { perfectHaste: 0.25 } },
  { id: 'moonless', name: 'Moonless night', text: 'Strike everything within {r} m {hits} times for {power%} shadow damage in total and curse it for {to.0.time} s. Untouchable for {iframes} s.', element: 'shadow', kind: 'nova', r: 6.5, wind: 0.15, dur: 0.95, power: 6.6, hits: 5, every: 0.16, iframes: 1, poise: 14, mana: 52, cd: 26, to: [{ id: 'cursed', time: 8, value: 0.4 }], clip: 'spin', fx: 'moonless',
    five: ['Two more cuts.', (s) => { s.hits = 7; s.every = 0.12; s.power *= 1.12; }], ten: ['Ends with your critical chance 30% higher for 6 s.', (s) => { s.aid.push({ who: 'self', grant: [{ id: 'keen', time: 6, value: 0.3 }] }); }] },

  // ================================================================ Mage
  { id: 'arcaneBolt', name: 'Arcane bolt', text: 'A bolt for {power%} arcane damage, {range} m far. Hits restore up to {gain} mana per second.', element: 'arcane', kind: 'shot', n: 1, spread: 0, speed: 21, range: 13, size: 0.3, wind: 0.12, dur: 0.44, power: 0.96, poise: 1, gain: 4, clip: 'cast', fx: 'arcane',
    five: ['Hits restore up to 6 mana per second.', (s) => { s.gain = 6; }], ten: ['Goes through everything in its way.', (s) => { s.pierce = true; }] },
  // Ruin
  // Keep the original key for trained ranks, borrowed skills, bindings and saves.
  { id: 'fireball', name: 'Fire Bolt', text: 'Deals {power%} fire damage in total to the first enemy within {range} m. Hits {hits}× and burns for {to.0.power%} per second over {to.0.time} s.', element: 'fire', kind: 'shot', n: 1, spread: 0, speed: 16, range: 14, size: 0.42, bolts: true, per: { hits: 1 }, every: .1, castTime: true, wind: 0.4, dur: 0.55, power: 2, poise: 5, mana: 20, cd: 5.2, to: [{ id: 'burn', time: 4, power: 0.36 }], clip: 'cast', fx: 'fire',
    five: ['The volley deals 20% more direct damage.', (s) => { s.power *= 1.2; }], ten: ['The volley deals another 35% direct damage.', (s) => { s.power *= 1.35; }] },
  { id: 'arcLightning', name: 'Arc lightning', text: 'A bolt through everything in a line {w} m wide for {power%} lightning damage. Shocks enemies for {to.1.time} s and stuns lesser ones for {to.0.time} s.', critIf: 'burn', element: 'lightning', kind: 'line', range: 12, w: 1.3, wind: 0.14, dur: 0.42, power: 2.3, poise: 5, mana: 18, cd: 6.5, to: [{ id: 'stun', time: 0.8, lesser: true }, { id: 'shocked', time: 5 }], clip: 'cast', fx: 'lightning',
    five: ['A wider path still.', (s) => { s.w *= 1.36; }], ten: ['Strikes twice.', (s) => { s.hits = 2; s.every = 0.18; s.power *= 1.35; }] },
  { id: 'kindling', name: 'Kindling', text: '{mods.atkPct%} more ATK and M.ATK, and burning does {mods.dot%} more damage. A fire hit on a burning foe restores {mods.burnReturn%} of your mana, once every 6 s.', kind: 'passive', mods: { atkPct: 0.02, dot: 0.05, burnReturn: .005 } },
  { id: 'cinderfield', name: 'Cinderfield', text: 'The ground {r} m around the aim point burns for {time} s: {power%} fire damage per second to everything on it.', element: 'fire', kind: 'field', range: 12, r: 3, time: 6, every: 0.5, wind: 0.2, dur: 0.5, power: 0.85, poise: 2, mana: 32, cd: 13, to: [{ id: 'burn', time: 2, power: 0.2 }], clip: 'cast', fx: 'cinder',
    five: ['A larger fire still.', (s) => { s.r *= 1.12; }], ten: ['Burns for 9 s.', (s) => { s.time = 9; }] },
  { id: 'starfall', name: 'Starfall', text: 'Call stars down within {r} m of the aim point for {power%} arcane damage {delay} s after release.', element: 'arcane', kind: 'zone', range: 12, r: 3.8, castTime: true, wind: 0.8, delay: 0.1, dur: 1, power: 5.4, poise: 10, mana: 48, cd: 13, clip: 'castBig', fx: 'starfall',
    five: ['The stars fall sooner, and their weight roots enemies for 2 s.', (s) => { s.delay = 0.05; s.to.push({ id: 'rooted', time: 2 }); }], ten: ['A second, smaller wave follows.', (s) => { s.hits = 2; s.every = 0.45; s.power *= 1.3; }] },
  { id: 'surge', name: 'Arcane surge', text: 'A perfect dodge or parry restores {mods.perfectMana%} of your mana, and Focus gives {mods.focusBonus%} more damage.', kind: 'passive', mods: { perfectMana: 0.03, focusBonus: 0.04 } },
  { id: 'cataclysm', name: 'Cataclysm', text: '{delay} s after release, the sky comes down within {r} m of the aim point for {power%} fire damage.', element: 'fire', kind: 'zone', range: 13, r: 5.4, castTime: true, wind: 1.2, delay: 0.45, dur: 1.4, power: 9.4, poise: 20, mana: 80, cd: 32, to: [{ id: 'burn', time: 6, power: 0.4 }], clip: 'castBig', fx: 'cataclysm',
    five: ['Wider still.', (s) => { s.r *= 1.05; }], ten: ['Leaves the ground burning for 5 s.', (s) => { s.leaves = 'cinderfield'; s.leavesTime = 5; }] },
  // Rime
  { id: 'frostNova', name: 'Frost nova', text: 'Deal {power%} ice damage within {r} m, freeze enemies for {to.1.time} s and slow them by {to.0.value%} for {to.0.time} s.', element: 'ice', kind: 'nova', r: 5, wind: 0.18, dur: 0.5, power: 1.6, poise: 8, mana: 24, cd: 10, to: [{ id: 'slow', time: 4, value: 0.22, up: 0.008 }, { id: 'frozen', time: 2, more: 0.06 }], clip: 'castBig', fx: 'frost',
    five: ['The slow lasts 6 s.', (s) => { s.to[0].time = 6; }], ten: ['You gain a shield worth 70% attack.', (s) => { s.aid.push({ who: 'self', shield: { power: 0.7, time: 6 } }); }] },
  { id: 'manaWard', name: 'Mana ward', text: 'Recover {aid.0.mana%} of maximum mana and gain a shield worth {aid.0.shield.power%} attack for {aid.0.shield.time} s.', kind: 'aid', wind: 0.05, dur: 0.3, cd: 14, aid: [{ who: 'self', mana: 0.3, shield: { power: 1.15, time: 6 } }], clip: 'guard', fx: 'ward',
    five: ['One chosen teammate gains a shield worth {aid.1.shield.power%} attack.', (s) => { s.aid.push({ who: 'ally', r: 14, others: true, shield: { power: 0.74, time: 6 } }); }], ten: ['Their shield grows to {aid.1.shield.power%} attack.', (s) => { s.aid[1].shield.power = 0.94; }] },
  { id: 'deepWell', name: 'Deep well', text: '{mods.manaPct%} more mana, and it comes back {mods.regenMana%} faster.', kind: 'passive', mods: { manaPct: 0.05, regenMana: 0.08 } },
  { id: 'icelance', name: 'Ice lance', text: 'A lance for {power%} ice damage, {range} m far. Always a critical hit on a slowed enemy.', element: 'ice', kind: 'shot', n: 1, spread: 0, speed: 26, range: 14, size: 0.32, wind: 0.16, dur: 0.42, power: 2.2, critIf: 'slow', poise: 5, mana: 18, cd: 5.5, clip: 'cast', fx: 'lance',
    five: ['Goes through everything in its way.', (s) => { s.pierce = true; }], ten: ['Slows by 20% for 3 s.', (s) => { s.to.push({ id: 'slow', time: 3, value: 0.2 }); }] },
  { id: 'spellweave', name: 'Spellweave', text: 'For {aid.0.grant.0.time} s the skills of one hero within {aid.0.r} m are ready again {aid.0.grant.0.value%} sooner.', kind: 'aid', wind: 0.15, dur: 0.45, mana: 28, cd: 26, aid: [{ who: 'ally', r: 14, grant: [{ id: 'tempo', time: 10, value: 0.14, up: 0.004 }] }], clip: 'castBig', fx: 'weave',
    five: ['Mana comes back 60% faster too.', (s) => { s.aid[0].grant.push({ id: 'flow', time: 10, value: 0.6 }); }], ten: ['Lasts 14 s.', (s) => { for (const g of s.aid[0].grant) g.time = 14; }] },
  { id: 'coldSnap', name: 'Cold snap', text: '{mods.vsSlow%} more damage to slowed, frozen or stunned enemies. Hitting a frozen foe restores {mods.iceFlow%} mana every 5 s.', kind: 'passive', mods: { vsSlow: 0.04, iceFlow: .008 } },
  { id: 'blizzard', name: 'Blizzard', text: 'A snowstorm rages within {r} m of the aim point for {time} s: {power%} ice damage per second, and enemies in it are wet and {to.0.value%} slower.', element: 'ice', kind: 'field', range: 13, r: 5, time: 7, every: 0.5, castTime: true, wind: 1, dur: 1.2, power: 1.35, poise: 3, mana: 68, cd: 30, to: [{ id: 'slow', time: 1.5, value: 0.3 }, { id: 'wet', time: 3 }], clip: 'castBig', fx: 'blizzard',
    five: ['A wider storm still.', (s) => { s.r *= 1.06; }], ten: ['Allies inside take 15% less damage.', (s) => { s.aid.push({ who: 'allies', grant: [{ id: 'guard', time: 1.2, value: 0.15 }] }); }] },

  // ================================================================ Cleric
  { id: 'smite', name: 'Smite', text: 'A swing of light, {r} m far, for {power%} damage. Heals you a little on hit. Hits restore up to {gain} mana per second.', element: 'light', kind: 'cone', r: 3, arc: 2, wind: 0.14, dur: 0.48, power: 1.3, mendOnHit: 0.0015, poise: 1.5, gain: 5, clip: 'attack', fx: 'holy',
    five: ['Hits restore up to 7 mana per second.', (s) => { s.gain = 7; }], ten: ['Heals the most injured teammate for 3.5% of your healing power on hit.', (s) => { s.aid.push({ who: 'ally', r: 10, others: true, onHit: true, heal: { power: 0.035 } }); }] },
  // Mercy
  { id: 'mend', name: 'Mend', text: 'Heal one hero within {aid.0.r} m for {aid.0.heal.power%} of your healing power. Half as much on yourself.', kind: 'aid', wind: 0.2, dur: 0.25, mana: 22, cd: 0.5, aid: [{ who: 'ally', r: 14, heal: { power: 0.56, self: 0.5, regen: 0.1 } }], per: { cd: -0.01 }, clip: 'cast', fx: 'heal',
    five: ['Also heals 25% of your healing power over the next 5 s.', (s) => { s.aid[0].grant = [{ id: 'regen', time: 5, power: 0.05 }]; }], ten: ['Heals half as much again below 35% HP.', (s) => { s.aid[0].heal.low = 1.5; }] },
  { id: 'renewal', name: 'Renewal', text: 'The ally you point at recovers {aid.0.grant.0.total%} of your healing power in HP over {aid.0.grant.0.time} s.', kind: 'aid', wind: 0.12, dur: 0.35, mana: 16, cd: 11, aid: [{ who: 'ally', r: 14, grant: [{ id: 'regen', time: 8, power: 0.032 }] }], clip: 'cast', fx: 'renew',
    five: ['Lasts 11 s.', (s) => { s.aid[0].grant[0].time = 11; }], ten: ['Lasts 15 s.', (s) => { s.aid[0].grant[0].time = 15; }] },
  { id: 'gentleHands', name: 'Gentle hands', text: 'Your healing is {mods.healing%} stronger. Cleansing a harmful effect from a single hero shields {mods.cleanWard%} of their HP for 4 s.', kind: 'passive', mods: { healing: 0.03, cleanWard: .006 } },
  { id: 'purify', name: 'Purify', text: 'Holy water takes every harmful effect off one hero within {aid.0.r} m and heals them for {aid.0.heal.power%} of your healing power. Enemies within {r} m are wet for {to.0.time} s.', kind: 'aid', r: 5, wind: 0.12, dur: 0.4, mana: 22, cd: 26, per: { cd: -0.3 }, to: [{ id: 'wet', time: 8 }], aid: [{ who: 'ally', r: 7, cleanse: true, heal: { power: 0.08, self: 0.5 } }], clip: 'castBig', fx: 'purify',
    five: ['They take 8% less damage for 4 s.', (s) => { s.aid[0].grant = [{ id: 'guard', time: 4, value: 0.08 }]; }], ten: ['The next blow against the chosen hero does nothing.', (s) => { s.aid[0].grant.push({ id: 'aegis', time: 1.5, value: 1 }); }] },
  { id: 'sanctuary', name: 'Sanctuary', text: 'Give one hero within {aid.0.r} m a shield worth {aid.0.shield.power%} attack for {aid.0.shield.time} s, and heal them for {aid.0.grant.0.total%} of your healing power in that time. Half the shield for yourself. Nobody casts a spell so near to it: enemies within {r} m are silenced for {to.0.time} s.', kind: 'aid', r: 4.5, wind: 0.15, dur: 0.45, mana: 30, cd: 22, to: [{ id: 'silenced', time: 3 }], aid: [{ who: 'ally', r: 9, shield: { power: 0.22, time: 6, self: 0.5 }, grant: [{ id: 'regen', time: 6, power: 0.02 }] }], clip: 'guard', fx: 'ward',
    five: ['Lasts 8 s.', (s) => { s.aid[0].shield.time = 8; s.aid[0].grant[0].time = 8; }], ten: ['Restores 20% of the target’s mana.', (s) => { s.aid[0].mana = 0.2; }] },
  { id: 'overflowing', name: 'Overflowing cup', text: '{mods.overheal%} of the healing beyond full HP becomes a shield.', kind: 'passive', mods: { overheal: 0.06 } },
  { id: 'callBack', name: 'Call back', text: 'Heal one hero for {aid.1.heal.power%} of your healing power. If fallen, they rise with {aid.0.raise.hp%} HP before the heal.', kind: 'aid', castTime: true, wind: 0.6, dur: 1, mana: 50, cd: 75, per: { cd: -2 }, aid: [{ who: 'ally', r: 24, raise: { hp: 0.4, n: 1, up: 0.01 } }, { who: 'ally', r: 24, heal: { power: 0.2, self: 0.5 } }], clip: 'castBig', fx: 'callback',
    five: ['Those revived cannot be hurt for 4 s.', (s) => { s.aid[0].raise.mercy = 4; }], ten: ['The revived hero returns with 65% HP.', (s) => { s.aid[0].raise.hp = 0.65; }] },
  // Dawn
  { id: 'radiance', name: 'Radiance', text: 'Light bursts from you: {power%} damage within {r} m, and enemies are blinded for {to.0.time} s. Heals allies within {aid.0.r} m for {aid.0.heal.power%} of your healing power, half as much on yourself.', critIf: 'mark', element: 'light', kind: 'nova', r: 5, wind: 0.2, dur: 0.55, power: 1.8, poise: 5, mana: 24, cd: 8, to: [{ id: 'blinded', time: 2 }], aid: [{ who: 'allies', r: 6, heal: { power: 0.07, self: 0.5 } }], clip: 'castBig', fx: 'radiance',
    five: ['Reaches further still.', (s) => { s.r *= 1.06; s.aid[0].r *= 1.1; }], ten: ['Enemies deal 6% less damage for 4 s.', (s) => { s.to.push({ id: 'weaken', time: 4, value: 0.06 }); }] },
  { id: 'blessing', name: 'Blessing', text: 'One hero within {aid.0.r} m deals {aid.0.grant.0.value%} more damage for {aid.0.grant.0.time} s. Their weapon uses Light when stronger. Enemies within {r} m cannot bear it and are frightened for {to.0.time} s.', kind: 'aid', r: 4.5, wind: 0.12, dur: 0.4, mana: 22, cd: 16, to: [{ id: 'frightened', time: 2 }], aid: [{ who: 'ally', r: 16, grant: [{ id: 'might', time: 12, value: 0.1, up: 0.004 }, { id: 'consecrated', time: 12 }] }], clip: 'castBig', fx: 'bless',
    five: ['They also move and act 8% faster.', (s) => { s.aid[0].grant.push({ id: 'swift', time: 12, value: 0.08 }); }], ten: ['Lasts 18 s.', (s) => { for (const g of s.aid[0].grant) g.time = 18; }] },
  { id: 'devotion', name: 'Devotion', text: '{mods.hpPct%} more HP, defense, ATK and M.ATK. A perfect parry takes {mods.sacredPulse} s off Aegis and Purify.', kind: 'passive', mods: { hpPct: 0.02, defPct: 0.02, atkPct: 0.02, sacredPulse: .22 } },
  { id: 'aegis', name: 'Aegis', text: 'The next blow against the ally you point at does no damage. Waits for {aid.0.grant.0.time} s.', kind: 'aid', wind: 0.1, dur: 0.35, mana: 20, cd: 28, per: { cd: -0.2 }, aid: [{ who: 'ally', r: 16, grant: [{ id: 'aegis', time: 4, value: 1 }] }], clip: 'guard', fx: 'aegis',
    five: ['Stops two blows.', (s) => { s.aid[0].grant[0].value = 2; }], ten: ['Stops three blows.', (s) => { s.aid[0].grant[0].value = 3; }] },
  { id: 'judgement', name: 'Judgement', text: 'A blade of light strikes within {r} m of the aim point for {power%} damage {delay} s after release. Enemies deal {to.0.value%} less damage and are cursed for {to.0.time} s.', element: 'light', kind: 'zone', range: 11, r: 2.8, castTime: true, wind: 0.4, delay: 0.3, dur: 0.65, power: 3.6, poise: 11, mana: 32, cd: 12, to: [{ id: 'weaken', time: 6, value: 0.1, up: 0.003 }, { id: 'cursed', time: 6, value: 0.3 }], clip: 'castBig', fx: 'judgement',
    five: ['Strikes a wider area still.', (s) => { s.r *= 1.13; }], ten: ['Marks enemies: the next skill does 50% more damage.', (s) => { s.to.push({ id: 'mark', time: 8, value: 0.5 }); }] },
  { id: 'lastingLight', name: 'Lasting light', text: 'Everything good you give to others lasts {mods.buffTime%} longer.', kind: 'passive', mods: { buffTime: 0.06 } },
  { id: 'daybreak', name: 'Daybreak', text: 'Dawn breaks within {r} m of the aim point for {power%} damage with its light, heals allies in it for {aid.0.heal.power%} of your healing power and leaves enemies marked: the next skill does {to.0.value%} more damage.', element: 'light', kind: 'zone', range: 13, r: 4.6, castTime: true, wind: 0.6, delay: 0.3, dur: 0.85, power: 5.8, poise: 16, mana: 60, cd: 30, to: [{ id: 'mark', time: 10, value: 0.6 }], aid: [{ who: 'allies', heal: { power: 0.2, self: 0.5 } }], clip: 'castBig', fx: 'daybreak',
    five: ['Allies in it deal 12% more damage for 8 s.', (s) => { s.aid[0].grant = [{ id: 'might', time: 8, value: 0.12 }]; }], ten: ['The light stays for 5 s and keeps healing.', (s) => { s.lingers = { time: 5, heal: 0.05 }; }] },

  // ================================================================ Bard
  { id: 'chord', name: 'Struck chord', text: 'A ringing note for {power%} sound damage, {range} m far. Hits restore up to {gain} mana per second.', element: 'sound', kind: 'shot', n: 1, spread: 0, speed: 18, range: 9.5, size: 0.36, wind: 0.12, dur: 0.42, power: 1, poise: 1.4, gain: 4, clip: 'strum', fx: 'note',
    five: ['Hits restore up to 6 mana per second.', (s) => { s.gain = 6; }], ten: ['Two notes instead of one, each a little softer.', (s) => { s.n = 2; s.spread = 0.16; s.power *= 0.6; }] },
  // Hymns
  { id: 'hymnOfValor', name: 'Hymn of valor', text: 'A song that follows you for {time} s. Allies within {r} m deal {aid.0.grant.0.value%} more damage. Their hits bypass half of elemental resistance.', kind: 'song', r: 9, time: 20, wind: 0.1, dur: 0.3, mana: 16, cd: 2, aid: [{ who: 'allies', grant: [{ id: 'might', time: 1.4, value: 0.14, up: 0.008 }] }], clip: 'strum', fx: 'songValor',
    five: ['It also raises critical chance by 6%.', (s) => { s.aid[0].grant.push({ id: 'keen', time: 1.4, value: 0.06 }); }], ten: ['Heard twice as far away.', (s) => { s.r *= 2; }] },
  { id: 'quickstep', name: 'Quickstep', text: 'A song that follows you for {time} s. Allies within {r} m move and act {aid.0.grant.0.value%} faster.', kind: 'song', r: 9, time: 20, wind: 0.1, dur: 0.3, mana: 16, cd: 2, aid: [{ who: 'allies', grant: [{ id: 'swift', time: 1.4, value: 0.12, up: 0.002 }] }], clip: 'strum', fx: 'songSwift',
    five: ['Their skills are ready again 8% sooner.', (s) => { s.aid[0].grant.push({ id: 'tempo', time: 1.4, value: 0.08 }); }], ten: ['Heard twice as far away.', (s) => { s.r *= 2; }] },
  { id: 'carryingVoice', name: 'Carrying voice', text: 'Songs reach {mods.songRange} m further, and what you give to others lasts {mods.buffTime%} longer. Starting a song lets you move and act {mods.songLead%} faster for 3 s.', kind: 'passive', mods: { songRange: 0.8, buffTime: 0.04, songLead: .015 } },
  { id: 'hearthsong', name: 'Hearthsong', text: 'A song that follows you for {time} s. Allies within {r} m recover {aid.0.grant.0.power%} of your healing power in HP per second, and mana {aid.0.grant.1.value%} faster.', kind: 'song', r: 9, time: 20, wind: 0.1, dur: 0.3, mana: 18, cd: 2, aid: [{ who: 'allies', grant: [{ id: 'regen', time: 1.4, power: 0.035 }, { id: 'flow', time: 1.4, value: 0.5, up: 0.05 }] }], clip: 'strum', fx: 'songHearth',
    five: ['They take 6% less damage.', (s) => { s.aid[0].grant.push({ id: 'guard', time: 1.4, value: 0.06 }); }], ten: ['Heard twice as far away.', (s) => { s.r *= 2; }] },
  { id: 'crescendo', name: 'Crescendo', text: 'End your song. Nearby allies keep its effect for {keepSong} s. One hero within {aid.0.r} m gains a shield worth {aid.0.shield.power%} attack. You can start another song at once. The last chord frightens enemies within {r} m for {to.0.time} s.', kind: 'aid', r: 4.5, wind: 0.2, dur: 0.5, keepSong: 10, mana: 24, cd: 20, per: { keepSong: 0.4 }, to: [{ id: 'frightened', time: 2.5 }], aid: [{ who: 'ally', r: 12, shield: { power: 0.28, time: 8 } }], clip: 'strumBig', fx: 'crescendo',
    five: ['It also heals them for 15% of your healing power.', (s) => { s.aid[0].heal = { power: 0.15 }; }], ten: ['Critical chance rises by 15% for 8 s.', (s) => { s.aid[0].grant = [{ id: 'keen', time: 8, value: 0.15 }]; }] },
  { id: 'onTheBeat', name: 'On the beat', text: 'For 6 s after a perfect dodge or parry your songs are {mods.beat%} stronger. Switching songs takes {mods.reprise} s off Crescendo every 5 s.', kind: 'passive', mods: { beat: 0.07, reprise: .16 } },
  { id: 'anthem', name: 'Anthem of the climb', text: 'For {aid.0.grant.0.time} s one hero deals {aid.0.grant.0.value%} more damage, moves {aid.0.grant.1.value%} faster and has skills ready {aid.0.grant.2.value%} sooner.', kind: 'aid', wind: 0.35, dur: 0.8, mana: 50, cd: 48, aid: [{ who: 'ally', r: 24, grant: [{ id: 'might', time: 10, value: 0.2, up: 0.005 }, { id: 'swift', time: 10, value: 0.12 }, { id: 'tempo', time: 10, value: 0.2 }] }], clip: 'strumBig', fx: 'anthem',
    five: ['Lasts {aid.0.grant.0.time} s.', (s) => { for (const g of s.aid[0].grant) g.time = 13; }], ten: ['If fallen, the chosen hero rises with 25% HP first.', (s) => { s.aid.push({ who: 'ally', r: 24, raise: { hp: 0.25, n: 1 } }); }] },
  // Dirges
  { id: 'dissonance', name: 'Dissonance', text: 'A shriek of strings, {r} m far, for {power%} sound damage. Fills much of the Break bar and silences enemies for {to.0.time} s.', element: 'sound', kind: 'cone', r: 5.5, arc: 1.3, wind: 0.14, dur: 0.45, power: 1.9, poise: 10, mana: 18, cd: 6, to: [{ id: 'silenced', time: 2.5 }], clip: 'strum', fx: 'dissonance',
    five: ['Enemies are 20% slower for 3 s.', (s) => { s.to.push({ id: 'slow', time: 3, value: 0.2 }); }], ten: ['Reaches wider and further still.', (s) => { s.r *= 1.05; s.arc *= 1.28; }] },
  { id: 'lullaby', name: 'Lullaby', text: 'Notes settle within {r} m of the aim point for {power%} sound damage. Enemies fall into a stupor for {to.1.time} s and are {to.0.value%} slower for {to.0.time} s.', element: 'sound', kind: 'zone', range: 11, r: 3.2, wind: 0.15, delay: 0.4, dur: 0.5, power: 1.5, poise: 6, mana: 22, cd: 13, to: [{ id: 'slow', time: 5, value: 0.22, up: 0.01 }, { id: 'stun', time: 2.6 }], clip: 'strum', fx: 'lullaby',
    five: ['Reaches a wider area still.', (s) => { s.r *= 1.16; }], ten: ['Those it touches deal 12% less damage for 5 s.', (s) => { s.to.push({ id: 'weaken', time: 5, value: 0.12 }); }] },
  { id: 'perfectPitch', name: 'Perfect pitch', text: '{mods.atkPct%} more ATK and M.ATK and {mods.crit} more critical chance.', kind: 'passive', mods: { atkPct: 0.02, crit: 0.8 } },
  { id: 'dirgeOfDoubt', name: 'Dirge of doubt', text: 'A song that follows you for {time} s. Enemies within {r} m deal {to.0.value%} less damage.', kind: 'song', r: 9, time: 20, wind: 0.1, dur: 0.3, mana: 18, cd: 2, to: [{ id: 'weaken', time: 1.4, value: 0.1, up: 0.0025 }], clip: 'strum', fx: 'songDoubt',
    five: ['They also take 6% more damage.', (s) => { s.to.push({ id: 'sunder', time: 1.4, value: 0.06 }); }], ten: ['Heard twice as far away.', (s) => { s.r *= 2; }] },
  { id: 'shatterpoint', name: 'Shatterpoint', text: 'One piercing note, {w} m wide, through everything ahead for {power%} sound damage. Enemies are marked: the next skill does {to.0.value%} more damage.', element: 'sound', kind: 'line', range: 12, w: 1.8, wind: 0.22, dur: 0.55, power: 3.3, poise: 15, mana: 28, cd: 13, to: [{ id: 'mark', time: 8, value: 0.35, up: 0.02 }], clip: 'strumBig', fx: 'shatter',
    five: ['A wider note still.', (s) => { s.w *= 1.37; }], ten: ['Always a critical hit on a slowed enemy.', (s) => { s.critIf = 'slow'; }] },
  { id: 'heckler', name: 'Heckler', text: '{mods.vsStatus%} more damage to enemies with any harmful effect, and blows fill the Break bar {mods.poise%} faster.', kind: 'passive', mods: { vsStatus: 0.03, poise: 0.05 } },
  { id: 'requiem', name: 'Requiem', text: '{hits} waves within {r} m for {power%} sound damage in total. Enemies take {to.0.value%} more damage for {to.0.time} s.', critIf: 'mark', element: 'sound', kind: 'nova', r: 8, wind: 0.3, dur: 0.9, power: 7, hits: 5, every: 0.4, poise: 18, mana: 58, cd: 28, to: [{ id: 'sunder', time: 6, value: 0.1, up: 0.003 }], clip: 'strumBig', fx: 'requiem',
    five: ['Reaches far wider, and curses enemies for 8 s.', (s) => { s.r *= 1.2; s.to.push({ id: 'cursed', time: 8, value: 0.4 }); }], ten: ['Every wave heals allies who hear it for 6% of your healing power.', (s) => { s.aid.push({ who: 'allies', r: s.r, everyHit: true, heal: { power: 0.06 } }); }] },
];

/** Apply gear to the time left after DEX. Tempo is a live recovery rate. */
export const cooldownReduction = stats => 1 - (1 - PER_POINT.cooldown * (stats?.attrs?.dex ?? 0)) * (1 - (stats?.cooldown ?? 0));
export const cooldownSeconds = (skill, stats, tempo = 0) => skill.cd * (1 - cooldownReduction(stats)) / (1 + tempo);
// Preparation alone scales with DEX. Items and conditional card effects share
// a second cap. Even with Swift the longest spells keep a visible windup.
export const MAX_CAST_GEAR = .4;
export const MAX_CAST_DEX = .75;
export const castReduction = attrs => Math.min(MAX_CAST_DEX, Math.max(0, attrs?.dex ?? 0) / 150);
export function totalCastReduction(stats, swift = 0) {
  const gear = Math.min(MAX_CAST_GEAR, (stats.castSpeed ?? 0) + (stats.cardPace?.cast ?? 0) / 100);
  const remaining = (1 - castReduction(stats.attrs)) * (1 - gear) / (1 + swift);
  return 1 - Math.max(1 / 6, remaining);
}

// A channel commits its cost on the first pulse. DEX speeds up preparation, not the interval between pulses.
export const channelDuration = (skill) => skill.channel ? (skill.hits - 1) * skill.every : 0;

const basics = new Set(Object.values(CLASSES).map(c => c.basic));
export const MAX_ATTACK_RATE = 1 / 0.14;
export const MAX_ATTACK_AGI = 99;

export function spellTiming(skill, stats, swift = 0) {
  const pace = haste(stats, swift);
  if (basics.has(skill.id) || skill.attackPaced) {
    // A repeatable skill shares its weapon's attack cycle, including the cap.
    const cycle = skill.attackPaced ? SKILLS[skill.attackPaced].dur : skill.dur;
    // Low AGI lengthens recovery. Keep the first impact responsive even at zero AGI.
    const training = Math.min(1, Math.max(0, (stats.attrs?.agi ?? 0) / MAX_ATTACK_AGI));
    const base = 0.55 * pace / cycle;
    const attackSpeed = (stats.cards?.emptyWaders ?? 0) + (stats.cardPace?.attack ?? 0);
    const rate = Math.min(MAX_ATTACK_RATE, (base + (MAX_ATTACK_RATE - base) * training ** 1.4 * (1 + swift)) * (1 + attackSpeed / 100));
    return { wind: skill.wind / Math.max(pace, rate * skill.dur), dur: 1 / rate };
  }
  if (!skill.castTime) return { wind: skill.wind / pace, dur: skill.dur / pace };
  const wind = skill.wind * (1 - totalCastReduction(stats, swift));
  return { wind, dur: wind + channelDuration(skill) + (skill.dur - skill.wind) / pace };
}

const BASE = { mana: 0, cd: 0, gain: 0, poise: 0, hits: 1, every: 0, to: [], aid: [] };
/** Every skill at level 1. In a fight, use skillAt(id, level). */
export const SKILLS = Object.fromEntries([...list, ...SUPERIOR_ROWS, ...WAY_ROWS, ...Object.values(ADVANCED).flat()].map((s) => [s.id, { ...BASE, ...s, max: s.max ?? (s.advanced || s.kind === 'passive' ? PASSIVE_MAX : SKILL_MAX) }]));

// Preparation at the last native rank, in seconds. Keep the first rank's
// release, the recovery after release and the interval between pulses separate.
const maxCast = {
  asuraStrike: 1,
  raiseDead: 1.4, soulSiphon: 1.7, phantomHost: 4, graveMist: 1.6, deathKnell: 3,
  soulPyre: 2.2, blackProcession: 4.5, lastJudgment: 4, starlessSky: 3, graveTide: 2.5,
  fireball: 3, cinderfield: 2, starfall: 4, blizzard: 4.5, cataclysm: 5,
  cloudburst: 3, skyAnswers: 4, midwinter: 4.5, fork: .55, sunLance: 3, winterBreath: .6, fallingShelf: 3,
  skyfallVolley: 1.8, briarMaze: .9, horizonShot: 3, wildHunt: 1.5,
  blackthorn: .7,
  judgement: 1.5, daybreak: 3, callBack: .9, fountain: .7, hallowedRain: 2,
  requiem: 3, lastVerse: 3.5, paleFire: .8, funeralBell: 1.8,
  commonFever: .95, wick: .75, skysplitter: .9,
};
for (const id of Object.keys(maxCast)) SKILLS[id].castTime = true;

for (const [id, change] of Object.entries(LOANS)) {
  const { five, ten, ...row } = SKILLS[id];
  const mine = structuredClone(row);
  if (change) change(mine);
  SKILLS[lent(id)] = { ...mine, id: lent(id), lent: id, max: LOAN_PRICE };
}
// Preserve the standalone borrowed shot and all ten already-paid native ranks.
SKILLS.broadhead = { ...BASE, id: 'broadhead', name: 'Barbed fletching', kind: 'passive', max: 10,
  mods: { broadhead: .035 }, text: 'From 6 m or farther, Quick arrow and Twin shot cause bleeding for {mods.broadhead%} damage per second for 4 s. Once every 5 s.' };
for (const s of SUPERIOR_ROWS) if (s.kind === 'chain') {
  const [a, b] = s.steps.map((id) => SKILLS[id].name);
  SKILLS[s.id].text = 'After ' + SKILLS[s.of].name + ', press the same key twice to cast ' + a + ' and ' + b + ' for free.';
}
export const usesHealingPower = (s) => !!(s.wordHeal || s.lingers?.heal || s.aid.some((a) => a.heal || a.grant?.some((x) => x.id === 'regen')));

/** Only direct support follows a party choice. A single cast may both revive and help the same hero. */
export function targetedAid(skill) {
  if (skill.kind !== 'aid') return null;
  if (skill.thread) return { others: true, r: Infinity, enemy: true };
  const part = skill.aid.find((a) => a.who === 'ally' && !a.onHit);
  if (!part) return null;
  return {
    r: part.r,
    others: part.others && !skill.aid.some((a) => a.who === 'self'),
    canRaise: skill.aid.some((a) => a.raise),
  };
}

/** The ring and the cast use the same footprint, even for a fallen hero. */
export function pointedHero(heroes, aim) {
  if (!aim) return null;
  let best = null;
  let distance = 1.6;
  for (const hero of heroes) {
    if (hero.gone) continue;
    const d = Math.hypot(hero.x - aim.x, hero.z - aim.z);
    if (d <= distance) {
      best = hero;
      distance = d;
    }
  }
  return best;
}

/** Choose once before spending mana. Never redirect an invalid selection to a different hero. */
export function resolveAid(aid, caster, heroes, allyId, aim) {
  const solo = !heroes.some((h) => h.id !== caster.id && !h.gone);
  const target = allyId != null ? heroes.find((h) => h.id === allyId)
    : solo && !aid.enemy ? caster : pointedHero(heroes, aim);
  if (allyId == null && !target) {
    if (aid.enemy) return {};
    return { problem: 'Aim at an ally or select a target' };
  }
  if (!target || target.gone || target.online === false) return { problem: 'Ally unavailable' };
  if (aid.others && caster.id === target.id) return { problem: 'Choose another ally' };
  if (target.down && !aid.canRaise) return { problem: 'That ally is down' };
  if (Math.hypot(caster.x - target.x, caster.z - target.z) > aid.r) return { problem: 'Ally out of range' };
  return { target };
}

const tidy = (n) => Math.round(n * 1e4) / 1e4;
const cache = new Map();
/** A skill as it is at `level`: plain numbers, nothing left to work out. Do not change the result. */
export function skillAt(id, level = 1) {
  const key = `${id}:${level}`;
  if (cache.has(key)) return cache.get(key);
  const { three, five, ten, per = {}, mods, ...plain } = SKILLS[id];
  const s = structuredClone(plain);
  const n = Math.min(Math.max(1, level), s.max);
  const more = n - 1;
  s.level = n;
  if (s.castTime) {
    // A borrowed rank uses the native curve even when borrowing caps it at five.
    const source = s.lent ?? id;
    const extra = (maxCast[source] - s.wind) * more / (SKILLS[source].max - 1);
    s.wind += extra;
    s.dur += extra;
  }
  if (mods) s.mods = Object.fromEntries(Object.entries(mods).map(([k, v]) => [k, tidy(v * n)]));
  for (const [k, v] of Object.entries(per)) s[k] = tidy(s[k] + v * more);
  const grow = 1 + GROWTH * more;
  if (s.power) s.power *= grow;
  if (s.execute) s.execute.power *= grow;
  const wider = (share) => 1 + REACH_STEP * more * share;
  for (const [k, share] of Object.entries(REACH[s.kind] ?? {})) if (s[k]) s[k] *= wider(share);
  if (s.spreadTo) s.spreadTo *= wider(1);
  let reaches = !!s.r;
  const status = (x) => {
    if (x.power) x.power *= grow;
    if (x.up) x.value += x.up * more;
    if (x.more) x.time += x.more * more;
    delete x.up;
    delete x.more;
  };
  s.to.forEach(status);
  for (const a of s.aid) {
    if (a.r && a.r < EVERYWHERE) {
      a.r *= wider(1);
      reaches = true;
    }
    if (a.raise?.up) a.raise.hp += a.raise.up * more;
    for (const part of [a.heal, a.shield]) for (const k of ['power', 'hpPct']) if (part?.[k]) part[k] *= grow;
    a.grant?.forEach(status);
  }
  if (s.ends) {
    const e = s.ends = { ...BASE, id, part: true, level: n, wind: 0, dur: 0, ...s.ends, to: s.ends.to ?? [], aid: [] };
    e.power *= grow;
    e.r *= wider(1);
    e.to.forEach(status);
  }
  for (const k of ['again', 'jar', 'dare']) if (s[k]) {
    const e = s[k] = { ...BASE, wind: 0, dur: 0, ...s[k], id, part: true, level: n, to: (s[k].to ?? []), aid: [] };
    e.power *= grow; if (e.r) e.r *= wider(0.5); if (e.w) e.w *= wider(0.5); e.to.forEach(status);
  }
  if (s.stands) { const e = s.stands.answer = { ...BASE, wind: 0, dur: 0, id, part: true, level: n, ...s.stands.answer, to: [], aid: [] }; e.power *= grow; e.r *= wider(0.5); }
  for (const k of ['paid', 'thread', 'hand']) if (s[k]?.up) s[k].value += s[k].up * more;
  if (s.trail) s.trail.slow += s.trail.up * more;
  if (s.home) s.home.power *= grow;
  if (n >= 3) three?.[1](s);
  if (n >= 5) five?.[1](s);
  if (n >= 10) ten?.[1](s);
  if (s.linkWindow) {
    // New links at ranks 4, 7 and 10. Keep the split identical to the displayed whole percent.
    const ally = s.aid.find(a => a.who === 'ally');
    const oath = ally.grant.find(g => g.id === 'oath');
    oath.value = Math.round(oath.value * 100) / 100;
    s.links = 1 + Math.floor(more / 3);
    // Recasts only apply the ally effect, never another taunt or blast.
    if (s.links > 1) Object.assign(s.again, { time: s.linkWindow, links: s.links, aid: [ally] });
    else delete s.again;
  }
  if (s.kind === 'aid' && !reaches) {
    for (const a of s.aid) for (const x of [a.shield, ...(a.grant ?? [])]) if (x) x.time *= 1 + LAST_STEP * more;
  }
  for (const o of [s, ...s.aid]) for (const k of LENGTHS) if (o[k]) o[k] = Math.round(o[k] * 20) / 20;
  round(s);
  cache.set(key, s);
  return s;
}
function round(o) {
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'number') o[k] = tidy(v);
    else if (v && typeof v === 'object') round(v);
  }
}

/** `total` is what a status does over its whole time, `onBoss` how long being unseen lasts with a boss there. */
const read = (o, k) => (k === 'windEvasion' ? windEvasion(o.value) : k === 'total' ? o.power * o.time : k === 'onBoss' ? o.time * UNSEEN.boss : o?.[k]);
/** Where a text wants a number of the skill: {path} or {path%}. */
const PLACE = /\{([\w.]+)(%?)\}/g;
const valueOf = (s, path, pct) => {
  const v = path.split('.').reduce(read, s);
  if (typeof v !== 'number') throw new Error(`${s.id}: no number at ${path}`);
  const n = pct ? v * 100 : v;
  // Lengths are kept in steps of 5 cm: the text says what the table says.
  const fine = path === 'delay' || LENGTHS.includes(path.split('.').at(-1)) ? 100 : n < 10 ? 10 : 1;
  return `${Math.round(n * fine) / fine}${pct ? '%' : ''}`;
};
/**
 * What a skill does at `level`, in pieces: strings, and { now, next } for every number that depends on the level.
 * `next` is left out where the next level changes nothing.
 */
export function skillText(id, level = 1, lookup = skillAt) {
  const now = lookup(id, level);
  const next = level < now.max ? lookup(id, level + 1) : null;
  const words = SKILLS[id].text.split(/(\{[^}]+\})/).filter(Boolean).map((piece) => {
    const m = piece.match(/^\{([\w.]+)(%?)\}$/);
    if (!m) return piece;
    const out = { now: valueOf(now, m[1], m[2]) };
    if (next) {
      const then = valueOf(next, m[1], m[2]);
      if (then !== out.now) out.next = then;
    }
    return out;
  });
  const buff = skillBuff(now);
  if (buff) {
    const { name, party } = BUFFS[buff.id];
    const bonus = { now: buffLabel(buff.id, buff.value) };
    const later = next && skillBuff(next);
    if (later && later.value !== buff.value) bonus.next = buffLabel(buff.id, later.value);
    const effect = id === 'steadyGrip' ? 'Every third Quick arrow fires a second arrow and gives you'
      : party ? 'You and the entire active party gain' : 'You gain';
    words.push(' ' + (name === now.name ? '' : name + ' · ') + effect + ' ', bonus, ' for ' + buff.time + ' s.');
  }
  return words;
}
/** The same as one plain sentence. */
export const skillWords = (id, level = 1) => skillText(id, level).map((p) => (typeof p === 'string' ? p : p.now)).join('');
const REACH_NAMES = {
  cone: { r: 'Reach' }, nova: { r: 'Radius' }, line: { range: 'Length', w: 'Width' }, dash: { range: 'Distance', w: 'Width' }, leap: { range: 'Distance', r: 'Radius' }, blink: { range: 'Distance' },
  shot: { range: 'Range', blast: 'Explosion' }, zone: { r: 'Radius' }, field: { r: 'Radius' }, song: { r: 'Radius' }, aid: { r: 'Against enemies' },
};
/** How far and wide a skill reaches at `level`, in metres: [{ k, name, now, next? }]. `k` is the field of skillAt(), or 'aid' for its help. */
export function skillReach(id, level = 1) {
  const now = skillAt(id, level);
  const next = level < now.max ? skillAt(id, level + 1) : null;
  const row = (k, name, of) => of(now) && { k, name, now: of(now), ...(next && of(next) > of(now) && { next: of(next) }) };
  const help = (s) => Math.max(0, ...s.aid.map((a) => (a.r < EVERYWHERE ? a.r : 0)));
  return [...Object.entries(REACH_NAMES[now.kind] ?? {}).map(([k, name]) => row(k, name, (s) => s[k])), row('aid', 'For allies', help)].filter(Boolean);
}
/** What a skill is strong and weak against: { combos: [combo], wrong: [effect] }. Empty for whatever does not react. */
export const skillReactions = (id) => (reacts(SKILLS[id]) ? reactionsOf(SKILLS[id].element) : { combos: [], wrong: [] });

/** What milestone ranks add: [[5, words], [10, words]]. Passive skills have none. */
export const skillMilestones = (id) => [[3, SKILLS[id].three], [5, SKILLS[id].five], [10, SKILLS[id].ten]].filter(([, x]) => x).map(([level, [words]]) => [level, words.replace(PLACE, (_, path, pct) => valueOf(skillAt(id, level), path, pct))]);
